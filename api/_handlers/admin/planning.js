/**
 * Planejamento 2027 — metas, tarefas, financeiro, projetos/produtos/campanhas,
 * decisões e histórico de alterações. Uma única rota (/api/admin/planning)
 * atende todos os recursos pelo parâmetro ?resource=, porque o plano gratuito
 * da Vercel limita o projeto a 12 funções (ver api/admin/[...slug].js).
 *
 *   GET    ?resource=bundle&year=2027      tudo do ano (metas, tarefas, financeiro, itens, decisões)
 *   GET    ?resource=history&limit&offset&entity&q   histórico paginado
 *   POST   ?resource=goal|task|item|decision          cria
 *   PUT    ?resource=goal|task|item|decision&id=      edita (só os campos enviados)
 *   DELETE ?resource=goal|task|item|decision&id=      exclui
 *   PUT    ?resource=finance                          grava um mês (month 0 = meta do ano inteiro)
 *   POST   ?resource=import                           importa um plano em JSON (valida tudo antes de gravar)
 *
 * As tabelas são novas e criadas aqui mesmo, com CREATE TABLE IF NOT EXISTS
 * (idempotente; não toca em nenhuma tabela existente). O mesmo SQL está em
 * db/schema.sql para quem preferir aplicar à mão.
 */
const { sql } = require('../../_lib/db');
const { requireAdminSession } = require('../../_lib/auth');
const { readJsonBody } = require('../../_lib/readBody');
const { logActivity } = require('../../_lib/activity');

/* ------------------------------------------------------------------ */
/* Constantes                                                          */
/* ------------------------------------------------------------------ */
const DEFAULT_YEAR = 2027;
const STATUSES = ['pendente', 'em_andamento', 'concluida'];
const STATUS_LABEL = { pendente: 'Pendente', em_andamento: 'Em andamento', concluida: 'Concluída' };
const PRIORITIES = ['baixa', 'media', 'alta'];
const PRIORITY_LABEL = { baixa: 'Baixa', media: 'Média', alta: 'Alta' };
const KINDS = ['projeto', 'produto', 'campanha'];
const KIND_LABEL = { projeto: 'Projeto', produto: 'Produto', campanha: 'Campanha' };
const OWNERS = ['', 'arthur', 'chatgpt', 'claude'];
const OWNER_LABEL = { '': 'Sem responsável', arthur: 'Arthur Lins', chatgpt: 'ChatGPT', claude: 'Claude' };
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MAX_NUM = 99999999999; // cabe em NUMERIC(14,2)
const IMPORT_MAX = 300; // por tipo

class Invalid extends Error {}
const bad = (msg) => { throw new Invalid(msg); };

/* ------------------------------------------------------------------ */
/* Esquema (criado sob demanda, idempotente)                            */
/* ------------------------------------------------------------------ */
let schemaPromise = null;

async function createSchema() {
  await sql`CREATE TABLE IF NOT EXISTS plan_items (
    id SERIAL PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('projeto','produto','campanha')),
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','em_andamento','concluida')),
    start_date DATE,
    end_date DATE,
    budget NUMERIC(14,2),
    spent NUMERIC(14,2) NOT NULL DEFAULT 0,
    owner TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS plan_goals (
    id SERIAL PRIMARY KEY,
    year INTEGER NOT NULL DEFAULT 2027,
    month INTEGER CHECK (month BETWEEN 1 AND 12),
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    target_value NUMERIC(14,2),
    current_value NUMERIC(14,2) NOT NULL DEFAULT 0,
    unit TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','em_andamento','concluida')),
    owner TEXT NOT NULL DEFAULT '',
    item_id INTEGER REFERENCES plan_items(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS idx_plan_goals_year_month ON plan_goals (year, month)`;
  await sql`CREATE TABLE IF NOT EXISTS plan_tasks (
    id SERIAL PRIMARY KEY,
    year INTEGER NOT NULL DEFAULT 2027,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','em_andamento','concluida')),
    priority TEXT NOT NULL DEFAULT 'media' CHECK (priority IN ('baixa','media','alta')),
    due_date DATE,
    owner TEXT NOT NULL DEFAULT '',
    goal_id INTEGER REFERENCES plan_goals(id) ON DELETE SET NULL,
    item_id INTEGER REFERENCES plan_items(id) ON DELETE SET NULL,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS idx_plan_tasks_year_month ON plan_tasks (year, month)`;
  await sql`CREATE TABLE IF NOT EXISTS plan_finance (
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 0 AND 12),
    revenue_goal NUMERIC(14,2),
    revenue_actual NUMERIC(14,2),
    cost_budget NUMERIC(14,2),
    cost_actual NUMERIC(14,2),
    notes TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (year, month)
  )`;
  await sql`CREATE TABLE IF NOT EXISTS plan_decisions (
    id SERIAL PRIMARY KEY,
    decided_at DATE NOT NULL DEFAULT CURRENT_DATE,
    title TEXT NOT NULL,
    decision TEXT NOT NULL,
    rationale TEXT NOT NULL DEFAULT '',
    decided_by TEXT NOT NULL DEFAULT 'arthur',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS plan_history (
    id SERIAL PRIMARY KEY,
    entity_type TEXT NOT NULL,
    entity_id INTEGER,
    action TEXT NOT NULL,
    summary TEXT NOT NULL,
    changes JSONB,
    admin_email TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS idx_plan_history_created ON plan_history (id DESC)`;
}

function ensureSchema() {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      // plan_history é a última a ser criada: se existir, tudo existe.
      const { rows } = await sql`SELECT to_regclass('public.plan_history') IS NOT NULL AS ok`;
      if (rows[0] && rows[0].ok) return;
      try { await createSchema(); }
      catch (e) {
        // duas instâncias criando ao mesmo tempo podem colidir; uma segunda tentativa resolve
        if (/duplicate key|already exists/i.test(String((e && e.message) || ''))) await createSchema(); else throw e;
      }
    })().catch((e) => { schemaPromise = null; throw e; });
  }
  return schemaPromise;
}

/* ------------------------------------------------------------------ */
/* Validação genérica por campo                                        */
/* ------------------------------------------------------------------ */
const monthName = (m) => (m == null || m === '' ? 'Ano todo' : (MONTHS[m - 1] || String(m)));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function isRealDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function coerceField(f, raw) {
  const label = f.label;
  const empty = raw === undefined || raw === null || raw === '';
  switch (f.kind) {
    case 'text': {
      if (empty) { if (f.required) bad(`${label} é obrigatório.`); return f.def != null ? f.def : ''; }
      if (typeof raw !== 'string') bad(`${label} inválido.`);
      const v = raw.trim();
      if (f.required && !v) bad(`${label} é obrigatório.`);
      if (v.length > f.max) bad(`${label} deve ter no máximo ${f.max} caracteres.`);
      return v;
    }
    case 'int': {
      if (empty) { if (f.nullable) return null; if (f.def != null) return f.def; bad(`${label} é obrigatório.`); }
      const n = Number(raw);
      if (!Number.isInteger(n) || n < f.min || n > f.max) bad(`${label} inválido.`);
      return n;
    }
    case 'num': {
      if (empty) { if (f.nullable) return null; return f.def != null ? f.def : 0; }
      const n = typeof raw === 'string' ? Number(raw.replace(',', '.')) : Number(raw);
      if (!Number.isFinite(n) || n < 0 || n > MAX_NUM) bad(`${label} deve ser um número entre 0 e ${MAX_NUM.toLocaleString('pt-BR')}.`);
      return Math.round(n * 100) / 100;
    }
    case 'date': {
      if (empty) { if (f.nullable) return null; if (f.def === 'today') return new Date().toISOString().slice(0, 10); bad(`${label} é obrigatória.`); }
      if (typeof raw !== 'string' || !isRealDate(raw)) bad(`${label} inválida (use AAAA-MM-DD).`);
      return raw;
    }
    case 'enum': {
      if (empty) return f.def;
      if (!f.values.includes(raw)) bad(`${label} inválido.`);
      return raw;
    }
    case 'ref': {
      if (empty) return null;
      const n = Number(raw);
      if (!Number.isInteger(n) || n <= 0) bad(`${label} inválido.`);
      return n;
    }
    default: return raw;
  }
}

const STATUS_FIELD = { key: 'status', col: 'status', kind: 'enum', values: STATUSES, def: 'pendente', label: 'Status', fmt: (v) => STATUS_LABEL[v] || v };
const OWNER_FIELD = { key: 'owner', col: 'owner', kind: 'enum', values: OWNERS, def: '', label: 'Responsável', fmt: (v) => OWNER_LABEL[v] || 'Sem responsável' };
const ITEM_FIELD = { key: 'itemId', col: 'item_id', kind: 'ref', ref: 'plan_items', label: 'Projeto, produto ou campanha' };

const ENTITIES = {
  goal: {
    table: 'plan_goals', noun: 'Meta', fem: true,
    name: (r) => r.title,
    fields: [
      { key: 'year', col: 'year', kind: 'int', min: 2020, max: 2100, def: DEFAULT_YEAR, label: 'Ano' },
      { key: 'month', col: 'month', kind: 'int', min: 1, max: 12, nullable: true, label: 'Mês', fmt: monthName },
      { key: 'title', col: 'title', kind: 'text', max: 160, required: true, label: 'Título' },
      { key: 'description', col: 'description', kind: 'text', max: 2000, def: '', label: 'Descrição' },
      { key: 'targetValue', col: 'target_value', kind: 'num', nullable: true, label: 'Valor da meta' },
      { key: 'currentValue', col: 'current_value', kind: 'num', def: 0, label: 'Valor atual' },
      { key: 'unit', col: 'unit', kind: 'text', max: 12, def: '', label: 'Unidade' },
      STATUS_FIELD, OWNER_FIELD, ITEM_FIELD,
    ],
    select: 'id, year, month, title, description, target_value::float8 AS target_value, current_value::float8 AS current_value, unit, status, owner, item_id, created_at, updated_at',
    order: 'month NULLS FIRST, id',
    byYear: true,
  },
  task: {
    table: 'plan_tasks', noun: 'Tarefa', fem: true,
    name: (r) => r.title,
    fields: [
      { key: 'year', col: 'year', kind: 'int', min: 2020, max: 2100, def: DEFAULT_YEAR, label: 'Ano' },
      { key: 'month', col: 'month', kind: 'int', min: 1, max: 12, label: 'Mês', fmt: monthName },
      { key: 'title', col: 'title', kind: 'text', max: 160, required: true, label: 'Título' },
      { key: 'description', col: 'description', kind: 'text', max: 2000, def: '', label: 'Descrição' },
      STATUS_FIELD,
      { key: 'priority', col: 'priority', kind: 'enum', values: PRIORITIES, def: 'media', label: 'Prioridade', fmt: (v) => PRIORITY_LABEL[v] || v },
      { key: 'dueDate', col: 'due_date', kind: 'date', nullable: true, label: 'Prazo' },
      OWNER_FIELD,
      { key: 'goalId', col: 'goal_id', kind: 'ref', ref: 'plan_goals', label: 'Meta' },
      ITEM_FIELD,
    ],
    select: 'id, year, month, title, description, status, priority, due_date::text AS due_date, owner, goal_id, item_id, completed_at, created_at, updated_at',
    order: 'month, due_date NULLS LAST, id',
    byYear: true,
    computed: (v, existing) => ({
      completed_at: v.status === 'concluida' ? ((existing && existing.completed_at) || new Date()) : null,
    }),
  },
  item: {
    table: 'plan_items', noun: 'Item', fem: false,
    name: (r) => r.name,
    fields: [
      { key: 'kind', col: 'kind', kind: 'enum', values: KINDS, def: 'projeto', label: 'Tipo', fmt: (v) => KIND_LABEL[v] || v },
      { key: 'name', col: 'name', kind: 'text', max: 160, required: true, label: 'Nome' },
      { key: 'description', col: 'description', kind: 'text', max: 2000, def: '', label: 'Descrição' },
      STATUS_FIELD,
      { key: 'startDate', col: 'start_date', kind: 'date', nullable: true, label: 'Início' },
      { key: 'endDate', col: 'end_date', kind: 'date', nullable: true, label: 'Fim' },
      { key: 'budget', col: 'budget', kind: 'num', nullable: true, label: 'Orçamento' },
      { key: 'spent', col: 'spent', kind: 'num', def: 0, label: 'Gasto' },
      OWNER_FIELD,
      { key: 'notes', col: 'notes', kind: 'text', max: 2000, def: '', label: 'Observações' },
    ],
    select: 'id, kind, name, description, status, start_date::text AS start_date, end_date::text AS end_date, budget::float8 AS budget, spent::float8 AS spent, owner, notes, created_at, updated_at',
    order: 'kind, id',
    byYear: false,
    check: (v) => { if (v.startDate && v.endDate && v.endDate < v.startDate) bad('A data de fim não pode ser antes do início.'); },
  },
  decision: {
    table: 'plan_decisions', noun: 'Decisão', fem: true,
    name: (r) => r.title,
    fields: [
      { key: 'decidedAt', col: 'decided_at', kind: 'date', def: 'today', label: 'Data' },
      { key: 'title', col: 'title', kind: 'text', max: 160, required: true, label: 'Título' },
      { key: 'decision', col: 'decision', kind: 'text', max: 4000, required: true, label: 'Decisão' },
      { key: 'rationale', col: 'rationale', kind: 'text', max: 4000, def: '', label: 'Motivo' },
      { key: 'decidedBy', col: 'decided_by', kind: 'enum', values: ['arthur', 'chatgpt', 'claude'], def: 'arthur', label: 'Decidido por', fmt: (v) => OWNER_LABEL[v] || v },
    ],
    select: 'id, decided_at::text AS decided_at, title, decision, rationale, decided_by, created_at, updated_at',
    order: 'decided_at DESC, id DESC',
    byYear: false,
  },
};

const FINANCE_FIELDS = [
  { key: 'revenueGoal', col: 'revenue_goal', kind: 'num', nullable: true, label: 'Meta de faturamento' },
  { key: 'revenueActual', col: 'revenue_actual', kind: 'num', nullable: true, label: 'Faturamento realizado' },
  { key: 'costBudget', col: 'cost_budget', kind: 'num', nullable: true, label: 'Orçamento de custos' },
  { key: 'costActual', col: 'cost_actual', kind: 'num', nullable: true, label: 'Custos realizados' },
  { key: 'notes', col: 'notes', kind: 'text', max: 2000, def: '', label: 'Observações' },
];
const FINANCE_SELECT = 'year, month, revenue_goal::float8 AS revenue_goal, revenue_actual::float8 AS revenue_actual, cost_budget::float8 AS cost_budget, cost_actual::float8 AS cost_actual, notes, updated_at';

/* Converte uma linha do banco (colunas) em objeto camelCase para a API. */
function toApi(fields, row, extras) {
  const out = { id: row.id };
  for (const f of fields) out[f.key] = row[f.col] === undefined ? null : row[f.col];
  if (row.created_at) out.createdAt = row.created_at;
  if (row.updated_at) out.updatedAt = row.updated_at;
  if (extras) for (const k of Object.keys(extras)) out[k] = row[extras[k]] === undefined ? null : row[extras[k]];
  return out;
}
const apiEntity = (ent, row) => toApi(ent.fields, row, ent.table === 'plan_tasks' ? { completedAt: 'completed_at' } : null);
const apiFinance = (row) => ({ year: row.year, month: row.month, ...toApi(FINANCE_FIELDS, row) });

/* Valida o corpo de uma entidade. `existing` (linha da API) preenche o que não veio. */
function validateEntity(ent, body, existing, opts) {
  const values = {};
  for (const f of ent.fields) {
    if (existing && body[f.key] === undefined) { values[f.key] = existing[f.key]; continue; }
    values[f.key] = coerceField(f, body[f.key]);
  }
  if (ent.check) ent.check(values);
  return values;
}

/* ------------------------------------------------------------------ */
/* Histórico                                                            */
/* ------------------------------------------------------------------ */
function showValue(f, v) {
  if (v == null || v === '') return '—';
  if (f.fmt) return String(f.fmt(v));
  if (f.kind === 'num') return Number(v).toLocaleString('pt-BR');
  if (f.kind === 'text' && String(v).length > 60) return String(v).slice(0, 57) + '…';
  return String(v);
}

function sameValue(a, b) {
  if (a == null || a === '') return b == null || b === '';
  if (b == null || b === '') return false;
  return String(a) === String(b);
}

function diff(ent, before, after) {
  const changes = [];
  for (const f of ent.fields) {
    if (!sameValue(before[f.key], after[f.key])) {
      changes.push({ field: f.label, from: showValue(f, before[f.key]), to: showValue(f, after[f.key]) });
    }
  }
  return changes;
}

async function record(session, entityType, entityId, action, summary, changes) {
  try {
    await sql`
      INSERT INTO plan_history (entity_type, entity_id, action, summary, changes, admin_email)
      VALUES (${entityType}, ${entityId}, ${action}, ${summary}, ${changes && changes.length ? JSON.stringify(changes) : null}::jsonb, ${session.email || null})
    `;
  } catch (e) { /* o histórico nunca pode derrubar a ação que descreve */ }
  await logActivity({ action, entityType: 'planning', entityId, description: summary, adminEmail: session.email });
}

const created = (ent) => (ent.fem ? 'criada' : 'criado');
const deleted = (ent) => (ent.fem ? 'excluída' : 'excluído');
const updated = (ent) => (ent.fem ? 'atualizada' : 'atualizado');

/* ------------------------------------------------------------------ */
/* Acesso ao banco                                                      */
/* ------------------------------------------------------------------ */
async function getById(ent, id) {
  const { rows } = await sql(`SELECT ${ent.select} FROM ${ent.table} WHERE id = $1`, [id]);
  return rows[0] ? apiEntity(ent, rows[0]) : null;
}

async function checkRefs(ent, values) {
  for (const f of ent.fields) {
    if (f.kind === 'ref' && values[f.key] != null) {
      const { rows } = await sql(`SELECT 1 FROM ${f.ref} WHERE id = $1`, [values[f.key]]);
      if (!rows.length) bad(`${f.label}: registro não encontrado.`);
    }
  }
}

function writeColumns(ent, values, existingRow) {
  const cols = ent.fields.map((f) => f.col);
  const vals = ent.fields.map((f) => values[f.key]);
  if (ent.computed) {
    const extra = ent.computed(values, existingRow);
    for (const k of Object.keys(extra)) { cols.push(k); vals.push(extra[k]); }
  }
  return { cols, vals };
}

async function insertEntity(ent, values) {
  const { cols, vals } = writeColumns(ent, values, null);
  const ph = vals.map((_, i) => '$' + (i + 1)).join(', ');
  const { rows } = await sql(`INSERT INTO ${ent.table} (${cols.join(', ')}) VALUES (${ph}) RETURNING ${ent.select}`, vals);
  return apiEntity(ent, rows[0]);
}

/* Vários registros num único INSERT (em lotes), devolvendo as linhas na ordem enviada.
   Usado na importação: um plano real tem centenas de linhas e cada ida ao banco custa tempo. */
async function insertMany(ent, valuesList, chunk) {
  const out = [];
  const size = chunk || 100;
  for (let i = 0; i < valuesList.length; i += size) {
    const part = valuesList.slice(i, i + size);
    let cols = null;
    const params = [];
    const tuples = part.map((values) => {
      const w = writeColumns(ent, values, null);
      cols = w.cols;
      const ph = w.vals.map((v) => { params.push(v); return '$' + params.length; });
      return '(' + ph.join(', ') + ')';
    });
    const { rows } = await sql(`INSERT INTO ${ent.table} (${cols.join(', ')}) VALUES ${tuples.join(', ')} RETURNING ${ent.select}`, params);
    if (rows.length !== part.length) throw new Error('insertMany: quantidade de linhas devolvidas diferente da enviada');
    rows.forEach((r) => out.push(apiEntity(ent, r)));
  }
  return out;
}

async function updateEntity(ent, id, values, existing) {
  const { cols, vals } = writeColumns(ent, values, existing);
  const set = cols.map((c, i) => `${c} = $${i + 1}`).join(', ');
  vals.push(id);
  const { rows } = await sql(`UPDATE ${ent.table} SET ${set}, updated_at = now() WHERE id = $${vals.length} RETURNING ${ent.select}`, vals);
  return apiEntity(ent, rows[0]);
}

function parseId(req) {
  const n = Number(req.query.id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function parseYear(req) {
  const n = Number(req.query.year);
  return Number.isInteger(n) && n >= 2020 && n <= 2100 ? n : DEFAULT_YEAR;
}

/* ------------------------------------------------------------------ */
/* Recursos                                                             */
/* ------------------------------------------------------------------ */
async function bundle(req, res) {
  const year = parseYear(req);
  const g = ENTITIES.goal, t = ENTITIES.task, i = ENTITIES.item, d = ENTITIES.decision;
  const [goals, tasks, items, decisions, finance] = await Promise.all([
    sql(`SELECT ${g.select} FROM ${g.table} WHERE year = $1 ORDER BY ${g.order}`, [year]),
    sql(`SELECT ${t.select} FROM ${t.table} WHERE year = $1 ORDER BY ${t.order}`, [year]),
    sql(`SELECT ${i.select} FROM ${i.table} ORDER BY ${i.order}`, []),
    sql(`SELECT ${d.select} FROM ${d.table} ORDER BY ${d.order}`, []),
    sql(`SELECT ${FINANCE_SELECT} FROM plan_finance WHERE year = $1 ORDER BY month`, [year]),
  ]);
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    ok: true,
    year,
    goals: goals.rows.map((r) => apiEntity(g, r)),
    tasks: tasks.rows.map((r) => apiEntity(t, r)),
    items: items.rows.map((r) => apiEntity(i, r)),
    decisions: decisions.rows.map((r) => apiEntity(d, r)),
    finance: finance.rows.map(apiFinance),
  });
}

async function history(req, res) {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
  const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
  const entity = typeof req.query.entity === 'string' && /^[a-z]+$/.test(req.query.entity) ? req.query.entity : null;
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
  const where = [];
  const params = [];
  if (entity) { params.push(entity); where.push(`entity_type = $${params.length}`); }
  if (q) { params.push('%' + q.replace(/[%_\\]/g, (c) => '\\' + c) + '%'); where.push(`summary ILIKE $${params.length}`); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const total = await sql(`SELECT count(*)::int AS n FROM plan_history ${w}`, params);
  const rows = await sql(
    `SELECT id, entity_type, entity_id, action, summary, changes, admin_email, created_at FROM plan_history ${w} ORDER BY id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    params.concat([limit, offset]));
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    ok: true,
    total: total.rows[0].n,
    items: rows.rows.map((r) => ({
      id: r.id, entityType: r.entity_type, entityId: r.entity_id, action: r.action,
      summary: r.summary, changes: r.changes || [], adminEmail: r.admin_email, createdAt: r.created_at,
    })),
  });
}

async function crud(req, res, session, ent, entityType) {
  const id = parseId(req);

  if (req.method === 'POST') {
    const body = await readJsonBody(req);
    const values = validateEntity(ent, body, null);
    await checkRefs(ent, values);
    const item = await insertEntity(ent, values);
    await record(session, entityType, item.id, 'created', `${ent.noun} ${created(ent)}: "${ent.name(item)}"`);
    res.status(201).json({ ok: true, item });
    return;
  }

  if (req.method === 'PUT') {
    if (!id) bad('ID é obrigatório.');
    const existing = await getById(ent, id);
    if (!existing) { res.status(404).json({ ok: false, error: `${ent.noun} não encontrada.` }); return; }
    const body = await readJsonBody(req);
    const values = validateEntity(ent, body, existing);
    await checkRefs(ent, values);
    const item = await updateEntity(ent, id, values, { completed_at: existing.completedAt });
    const changes = diff(ent, existing, item);
    if (changes.length) {
      const head = changes.slice(0, 3).map((c) => `${c.field.toLowerCase()}: ${c.from} → ${c.to}`).join('; ');
      const more = changes.length > 3 ? ` (+${changes.length - 3})` : '';
      await record(session, entityType, id, 'updated', `${ent.noun} "${ent.name(item)}" ${updated(ent)} — ${head}${more}`, changes);
    }
    res.status(200).json({ ok: true, item });
    return;
  }

  if (req.method === 'DELETE') {
    if (!id) bad('ID é obrigatório.');
    const existing = await getById(ent, id);
    if (!existing) { res.status(404).json({ ok: false, error: `${ent.noun} não encontrada.` }); return; }
    await sql(`DELETE FROM ${ent.table} WHERE id = $1`, [id]);
    await record(session, entityType, id, 'deleted', `${ent.noun} ${deleted(ent)}: "${ent.name(existing)}"`);
    res.status(200).json({ ok: true });
    return;
  }

  res.status(405).json({ ok: false, error: 'Método não permitido.' });
}

async function finance(req, res, session) {
  if (req.method !== 'PUT') { res.status(405).json({ ok: false, error: 'Método não permitido.' }); return; }
  const body = await readJsonBody(req);
  const year = coerceField({ kind: 'int', min: 2020, max: 2100, def: DEFAULT_YEAR, label: 'Ano' }, body.year);
  const month = coerceField({ kind: 'int', min: 0, max: 12, label: 'Mês' }, body.month === undefined ? '' : body.month);
  const { rows: oldRows } = await sql(`SELECT ${FINANCE_SELECT} FROM plan_finance WHERE year = $1 AND month = $2`, [year, month]);
  const existing = oldRows[0] ? apiFinance(oldRows[0]) : null;
  const values = {};
  for (const f of FINANCE_FIELDS) {
    values[f.key] = existing && body[f.key] === undefined ? existing[f.key] : coerceField(f, body[f.key]);
  }
  const cols = FINANCE_FIELDS.map((f) => f.col);
  const vals = FINANCE_FIELDS.map((f) => values[f.key]);
  const ph = vals.map((_, i) => '$' + (i + 3)).join(', ');
  const upd = cols.map((c) => `${c} = EXCLUDED.${c}`).join(', ');
  const { rows } = await sql(
    `INSERT INTO plan_finance (year, month, ${cols.join(', ')}) VALUES ($1, $2, ${ph})
     ON CONFLICT (year, month) DO UPDATE SET ${upd}, updated_at = now() RETURNING ${FINANCE_SELECT}`,
    [year, month].concat(vals));
  const item = apiFinance(rows[0]);
  const changes = [];
  for (const f of FINANCE_FIELDS) {
    const before = existing ? existing[f.key] : null;
    if (!sameValue(before, item[f.key])) changes.push({ field: f.label, from: showValue(f, before), to: showValue(f, item[f.key]) });
  }
  if (changes.length) {
    const where = month === 0 ? `metas do ano ${year}` : `${monthName(month)} de ${year}`;
    const head = changes.slice(0, 3).map((c) => `${c.field.toLowerCase()}: ${c.from} → ${c.to}`).join('; ');
    await record(session, 'finance', month, 'updated', `Financeiro (${where}) atualizado — ${head}${changes.length > 3 ? ` (+${changes.length - 3})` : ''}`, changes);
  }
  res.status(200).json({ ok: true, item });
}

/* Importação: valida TUDO antes de gravar qualquer coisa. */
async function importPlan(req, res, session) {
  if (req.method !== 'POST') { res.status(405).json({ ok: false, error: 'Método não permitido.' }); return; }
  const body = await readJsonBody(req);
  const lists = { items: body.items, goals: body.goals, tasks: body.tasks, decisions: body.decisions, finance: body.finance };
  let total = 0;
  for (const k of Object.keys(lists)) {
    if (lists[k] === undefined) { lists[k] = []; continue; }
    if (!Array.isArray(lists[k])) bad(`"${k}" deve ser uma lista.`);
    if (lists[k].length > IMPORT_MAX) bad(`"${k}" tem mais de ${IMPORT_MAX} registros.`);
    total += lists[k].length;
  }
  if (!total) bad('Nada para importar: o JSON não tem itens, metas, tarefas, decisões nem financeiro.');

  const where = (k, n) => `${k} nº ${n + 1}`;
  const prepared = { items: [], goals: [], tasks: [], decisions: [], finance: [] };
  const refs = new Set();
  lists.items.forEach((raw, n) => {
    try {
      if (!raw || typeof raw !== 'object') bad('registro inválido.');
      const ref = raw.ref == null ? null : String(raw.ref);
      if (ref) { if (refs.has('i:' + ref)) bad(`ref "${ref}" repetida.`); refs.add('i:' + ref); }
      prepared.items.push({ ref, values: validateEntity(ENTITIES.item, raw, null) });
    } catch (e) { if (e instanceof Invalid) bad(`${where('items', n)}: ${e.message}`); throw e; }
  });
  lists.goals.forEach((raw, n) => {
    try {
      if (!raw || typeof raw !== 'object') bad('registro inválido.');
      const ref = raw.ref == null ? null : String(raw.ref);
      if (ref) { if (refs.has('g:' + ref)) bad(`ref "${ref}" repetida.`); refs.add('g:' + ref); }
      const itemRef = raw.itemRef == null ? null : String(raw.itemRef);
      if (itemRef && !refs.has('i:' + itemRef)) bad(`itemRef "${itemRef}" não existe em "items".`);
      prepared.goals.push({ ref, itemRef, values: validateEntity(ENTITIES.goal, { ...raw, itemId: undefined }, null) });
    } catch (e) { if (e instanceof Invalid) bad(`${where('goals', n)}: ${e.message}`); throw e; }
  });
  lists.tasks.forEach((raw, n) => {
    try {
      if (!raw || typeof raw !== 'object') bad('registro inválido.');
      const itemRef = raw.itemRef == null ? null : String(raw.itemRef);
      const goalRef = raw.goalRef == null ? null : String(raw.goalRef);
      if (itemRef && !refs.has('i:' + itemRef)) bad(`itemRef "${itemRef}" não existe em "items".`);
      if (goalRef && !refs.has('g:' + goalRef)) bad(`goalRef "${goalRef}" não existe em "goals".`);
      prepared.tasks.push({ itemRef, goalRef, values: validateEntity(ENTITIES.task, { ...raw, itemId: undefined, goalId: undefined }, null) });
    } catch (e) { if (e instanceof Invalid) bad(`${where('tasks', n)}: ${e.message}`); throw e; }
  });
  lists.decisions.forEach((raw, n) => {
    try {
      if (!raw || typeof raw !== 'object') bad('registro inválido.');
      prepared.decisions.push({ values: validateEntity(ENTITIES.decision, raw, null) });
    } catch (e) { if (e instanceof Invalid) bad(`${where('decisions', n)}: ${e.message}`); throw e; }
  });
  lists.finance.forEach((raw, n) => {
    try {
      if (!raw || typeof raw !== 'object') bad('registro inválido.');
      const year = coerceField({ kind: 'int', min: 2020, max: 2100, def: DEFAULT_YEAR, label: 'Ano' }, raw.year);
      const month = coerceField({ kind: 'int', min: 0, max: 12, label: 'Mês' }, raw.month === undefined ? '' : raw.month);
      const values = {};
      for (const f of FINANCE_FIELDS) values[f.key] = coerceField(f, raw[f.key]);
      prepared.finance.push({ year, month, values });
    } catch (e) { if (e instanceof Invalid) bad(`${where('finance', n)}: ${e.message}`); throw e; }
  });

  // tudo válido: grava em lotes, na ordem das dependências. Se algo falhar no
  // meio, apaga o que já entrou (tudo ou nada, o melhor possível sem transação).
  const counts = { items: 0, goals: 0, tasks: 0, decisions: 0, finance: 0 };
  const inserted = { plan_tasks: [], plan_goals: [], plan_items: [], plan_decisions: [] };
  try {
    const itemIds = {}; const goalIds = {};
    const itemRows = prepared.items.length ? await insertMany(ENTITIES.item, prepared.items.map((x) => x.values)) : [];
    itemRows.forEach((r, i) => { inserted.plan_items.push(r.id); if (prepared.items[i].ref) itemIds[prepared.items[i].ref] = r.id; });
    counts.items = itemRows.length;

    const goalRows = prepared.goals.length
      ? await insertMany(ENTITIES.goal, prepared.goals.map((g) => ({ ...g.values, itemId: g.itemRef ? itemIds[g.itemRef] : null })))
      : [];
    goalRows.forEach((r, i) => { inserted.plan_goals.push(r.id); if (prepared.goals[i].ref) goalIds[prepared.goals[i].ref] = r.id; });
    counts.goals = goalRows.length;

    const taskRows = prepared.tasks.length
      ? await insertMany(ENTITIES.task, prepared.tasks.map((t) => ({ ...t.values, itemId: t.itemRef ? itemIds[t.itemRef] : null, goalId: t.goalRef ? goalIds[t.goalRef] : null })))
      : [];
    taskRows.forEach((r) => inserted.plan_tasks.push(r.id));
    counts.tasks = taskRows.length;

    const decRows = prepared.decisions.length ? await insertMany(ENTITIES.decision, prepared.decisions.map((d) => d.values)) : [];
    decRows.forEach((r) => inserted.plan_decisions.push(r.id));
    counts.decisions = decRows.length;

    if (prepared.finance.length) {
      const byKey = new Map(); // mês repetido no JSON: vale o último
      prepared.finance.forEach((f) => byKey.set(f.year + ':' + f.month, f));
      const rowsF = Array.from(byKey.values());
      const cols = FINANCE_FIELDS.map((c) => c.col);
      const params = [];
      const tuples = rowsF.map((f) => {
        const ph = [f.year, f.month].concat(FINANCE_FIELDS.map((c) => f.values[c.key])).map((v) => { params.push(v); return '$' + params.length; });
        return '(' + ph.join(', ') + ')';
      });
      const upd = cols.map((c) => `${c} = EXCLUDED.${c}`).join(', ');
      await sql(`INSERT INTO plan_finance (year, month, ${cols.join(', ')}) VALUES ${tuples.join(', ')} ON CONFLICT (year, month) DO UPDATE SET ${upd}, updated_at = now()`, params);
      counts.finance = rowsF.length;
    }
  } catch (e) {
    for (const table of ['plan_tasks', 'plan_goals', 'plan_items', 'plan_decisions']) {
      if (inserted[table].length) { try { await sql(`DELETE FROM ${table} WHERE id = ANY($1::int[])`, [inserted[table]]); } catch (e2) { /* melhor esforço */ } }
    }
    throw e;
  }
  const parts = [];
  if (counts.items) parts.push(`${counts.items} projeto(s)/produto(s)/campanha(s)`);
  if (counts.goals) parts.push(`${counts.goals} meta(s)`);
  if (counts.tasks) parts.push(`${counts.tasks} tarefa(s)`);
  if (counts.decisions) parts.push(`${counts.decisions} decisão(ões)`);
  if (counts.finance) parts.push(`${counts.finance} mês(es) financeiro(s)`);
  await record(session, 'import', null, 'imported', `Plano importado: ${parts.join(', ')}`);
  res.status(201).json({ ok: true, counts });
}

/* ------------------------------------------------------------------ */
/* Entrada                                                              */
/* ------------------------------------------------------------------ */
module.exports = async function handler(req, res) {
  const session = await requireAdminSession(req, res);
  if (!session) return;

  const resource = typeof req.query.resource === 'string' ? req.query.resource : '';
  try {
    await ensureSchema();

    if (req.method === 'GET') {
      if (resource === 'bundle') return await bundle(req, res);
      if (resource === 'history') return await history(req, res);
      res.status(400).json({ ok: false, error: 'Recurso inválido.' });
      return;
    }
    if (resource === 'finance') return await finance(req, res, session);
    if (resource === 'import') return await importPlan(req, res, session);
    if (ENTITIES[resource]) return await crud(req, res, session, ENTITIES[resource], resource);
    res.status(400).json({ ok: false, error: 'Recurso inválido.' });
  } catch (e) {
    if (e instanceof Invalid) { res.status(400).json({ ok: false, error: e.message }); return; }
    console.error('[planning]', e && e.message);
    const msg = String((e && e.message) || '');
    if (/does not exist|permission denied|must be owner|DATABASE_URL/i.test(msg)) {
      res.status(503).json({
        ok: false, code: 'schema',
        error: 'O banco ainda não está pronto para o Planejamento 2027 (não foi possível criar as tabelas). Aplique o bloco "Planejamento 2027" de db/schema.sql no Neon.',
      });
      return;
    }
    res.status(500).json({ ok: false, error: 'Erro ao acessar o banco de dados.' });
  }
};

module.exports._internals = { ENTITIES, coerceField, isRealDate };
