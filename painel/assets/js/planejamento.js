/* VERITÉ — Painel: Planejamento 2027 e Equipe Verité.
   Carregado depois de admin.js, que expõe window.VeriteAdmin (api, toasts,
   confirmação, loaders). Todo texto vindo do banco entra no DOM por
   textContent (nunca innerHTML), então nada digitado pode virar HTML. */
(function(){
  'use strict';
  var A = window.VeriteAdmin;
  if(!A) return;
  var api = A.api, showToast = A.showToast, confirmDialog = A.confirmDialog, loaders = A.loaders, setLoading = A.setLoading;

  var YEAR = 2027;
  var MONTHS = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  var MONTH_SHORT = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  var STATUS = [['pendente','Pendente'],['em_andamento','Em andamento'],['concluida','Concluída']];
  var STATUS_LABEL = { pendente:'Pendente', em_andamento:'Em andamento', concluida:'Concluída' };
  var PRIORITY = [['alta','Alta'],['media','Média'],['baixa','Baixa']];
  var PRIORITY_LABEL = { alta:'Alta', media:'Média', baixa:'Baixa' };
  var KINDS = [['projeto','Projeto'],['produto','Produto'],['campanha','Campanha']];
  var KIND_LABEL = { projeto:'Projeto', produto:'Produto', campanha:'Campanha' };
  var KIND_PLURAL = { projeto:'Projetos', produto:'Produtos', campanha:'Campanhas' };
  var OWNERS = [['','Sem responsável'],['arthur','Arthur Lins'],['chatgpt','ChatGPT'],['claude','Claude']];
  var OWNER_LABEL = { '':'Sem responsável', arthur:'Arthur Lins', chatgpt:'ChatGPT', claude:'Claude' };
  var OWNER_INITIALS = { arthur:'AL', chatgpt:'GP', claude:'CL' };
  var ENTITY_LABEL = { goal:'Meta', task:'Tarefa', item:'Projeto, produto ou campanha', decision:'Decisão', finance:'Financeiro', import:'Importação' };
  var ACTION_LABEL = { created:'Criado', updated:'Atualizado', deleted:'Excluído', imported:'Importado' };

  var state = {
    data: null, loading: false, loaded: false, error: null,
    tab: 'painel', monthOpen: null, recent: [],
    fTasks: { status:'', month:'', owner:'', q:'' },
    fGoals: { status:'', month:'', owner:'', q:'' },
    fItems: { kind:'' },
    hist: { items:[], total:0, entity:'', q:'', loading:false }
  };

  /* ============================ Helpers de DOM ============================ */
  function h(tag, props){
    var el = document.createElement(tag);
    if(props){
      Object.keys(props).forEach(function(k){
        var v = props[k];
        if(v === undefined || v === null || v === false) return;
        if(k === 'class') el.className = v;
        else if(k === 'text') el.textContent = v;
        else if(k === 'on'){ Object.keys(v).forEach(function(ev){ el.addEventListener(ev, v[ev]); }); }
        else if(k === 'attrs'){ Object.keys(v).forEach(function(a){ if(v[a] !== null && v[a] !== undefined) el.setAttribute(a, v[a]); }); }
        else if(k === 'value') el.value = v;
        else if(k === 'checked' || k === 'selected' || k === 'disabled' || k === 'hidden') el[k] = !!v;
        else el.setAttribute(k, v === true ? '' : v);
      });
    }
    for(var i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  }
  function append(el, c){
    if(c === null || c === undefined || c === false) return;
    if(Array.isArray(c)){ c.forEach(function(x){ append(el, x); }); return; }
    el.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  }
  function clear(n){ while(n.firstChild) n.removeChild(n.firstChild); }
  function $(id){ return document.getElementById(id); }

  /* ============================ Formatação ============================ */
  function money(n){
    if(n === null || n === undefined || n === '') return '—';
    try { return new Intl.NumberFormat('pt-BR', { style:'currency', currency:'BRL' }).format(Number(n)); }
    catch(e){ return 'R$ ' + n; }
  }
  function num(n){ return Number(n).toLocaleString('pt-BR'); }
  function pct(a, b){ return b > 0 ? Math.round(a / b * 100) : 0; }
  function todayStr(){
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function fmtDate(s){
    if(!s) return '—';
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    return m ? m[3] + '/' + m[2] + '/' + m[1] : s;
  }
  function fmtDateTime(iso){
    if(!iso) return '—';
    try { return new Date(iso).toLocaleString('pt-BR'); } catch(e){ return iso; }
  }
  function monthLabel(m){ return m ? MONTHS[m - 1] : 'Ano todo'; }
  function goalValue(g, v){ return g.unit === 'R$' ? money(v) : (num(v) + (g.unit ? ' ' + g.unit : '')); }

  /* ============================ Dados derivados ============================ */
  function isOverdue(t){ return t.status !== 'concluida' && !!t.dueDate && t.dueDate < todayStr(); }
  function itemById(id){ var l = state.data.items; for(var i = 0; i < l.length; i++) if(l[i].id === id) return l[i]; return null; }
  function goalById(id){ var l = state.data.goals; for(var i = 0; i < l.length; i++) if(l[i].id === id) return l[i]; return null; }
  function financeRow(m){ var l = state.data.finance; for(var i = 0; i < l.length; i++) if(l[i].month === m) return l[i]; return null; }
  function sum(list, fn){ return list.reduce(function(a, x){ var v = fn(x); return a + (typeof v === 'number' && isFinite(v) ? v : 0); }, 0); }

  function computeStats(){
    var d = state.data, t = d.tasks;
    var s = {
      total: t.length,
      done: t.filter(function(x){ return x.status === 'concluida'; }).length,
      doing: t.filter(function(x){ return x.status === 'em_andamento'; }).length,
      pending: t.filter(function(x){ return x.status === 'pendente'; }).length,
      overdue: t.filter(isOverdue).length,
      goalsTotal: d.goals.length,
      goalsDone: d.goals.filter(function(x){ return x.status === 'concluida'; }).length,
      byMonth: [], owners: {}, kinds: {}
    };
    s.progress = pct(s.done, s.total);
    for(var m = 1; m <= 12; m++){
      var tm = t.filter(function(x){ return x.month === m; });
      s.byMonth.push({ total: tm.length, done: tm.filter(function(x){ return x.status === 'concluida'; }).length });
    }
    ['arthur','chatgpt','claude',''].forEach(function(o){
      var to = t.filter(function(x){ return (x.owner || '') === o; });
      s.owners[o] = { total: to.length, done: to.filter(function(x){ return x.status === 'concluida'; }).length };
    });
    KINDS.forEach(function(k){
      var li = d.items.filter(function(x){ return x.kind === k[0]; });
      s.kinds[k[0]] = { total: li.length, done: li.filter(function(x){ return x.status === 'concluida'; }).length, doing: li.filter(function(x){ return x.status === 'em_andamento'; }).length };
    });
    var months = d.finance.filter(function(f){ return f.month >= 1; });
    var annual = financeRow(0);
    s.sumGoal = sum(months, function(f){ return f.revenueGoal; });
    s.annualGoal = annual && annual.revenueGoal != null ? annual.revenueGoal : s.sumGoal;
    s.annualIsSet = !!(annual && annual.revenueGoal != null);
    s.revenue = sum(months, function(f){ return f.revenueActual; });
    s.costBudget = sum(months, function(f){ return f.costBudget; });
    s.costActual = sum(months, function(f){ return f.costActual; });
    s.result = s.revenue - s.costActual;
    s.hasData = !!(d.goals.length || d.tasks.length || d.items.length || d.decisions.length || d.finance.length);
    return s;
  }

  /* ============================ Pequenos componentes ============================ */
  function statusChip(status){ return h('span', { class: 'plan-chip plan-chip-' + status, text: STATUS_LABEL[status] || status }); }
  function ownerTag(o){
    if(!o) return h('span', { class: 'plan-owner', text: '—' });
    return h('span', { class: 'plan-owner' }, h('i', { text: OWNER_INITIALS[o] || '?', attrs: { 'aria-hidden': 'true' } }), OWNER_LABEL[o] || o);
  }
  function bar(value, max, big, done, label){
    var p = Math.max(0, Math.min(100, pct(value, max)));
    return h('div', { class: 'plan-bar' + (big ? ' plan-bar-lg' : '') + (done || p >= 100 ? ' is-done' : ''), attrs: { role: 'progressbar', 'aria-label': label || 'Progresso', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(p) } },
      h('span', { attrs: { style: 'width:' + p + '%' } }));
  }
  function statusSelect(current, label, onChange){
    var sel = h('select', { class: 'plan-status-select plan-chip-' + current, attrs: { 'aria-label': label } });
    STATUS.forEach(function(o){ sel.appendChild(h('option', { value: o[0], text: o[1], selected: o[0] === current })); });
    sel.addEventListener('change', function(){ sel.className = 'plan-status-select plan-chip-' + sel.value; onChange(sel.value); });
    return sel;
  }
  function nextStatus(s){ return s === 'pendente' ? 'em_andamento' : (s === 'em_andamento' ? 'concluida' : 'pendente'); }
  function statusDot(type, item){
    return h('button', { type: 'button', class: 'plan-dot s-' + item.status,
      attrs: { title: 'Status: ' + STATUS_LABEL[item.status] + '. Clique para mudar.', 'aria-label': 'Mudar status de "' + (item.title || item.name) + '" (atual: ' + STATUS_LABEL[item.status] + ')' },
      on: { click: function(){ setStatus(type, item, nextStatus(item.status)); } } });
  }
  function linkBtn(text, fn, danger, label){
    return h('button', { type: 'button', class: 'plan-link' + (danger ? ' is-danger' : ''), text: text, attrs: label ? { 'aria-label': label } : null, on: { click: fn } });
  }
  function emptyNote(text){ return h('p', { class: 'plan-empty-note', text: text }); }

  /* ============================ Dados: carregar e gravar ============================ */
  function showAlert(msg){
    var a = $('plan-alert');
    if(!a) return;
    if(msg){ a.textContent = msg; a.hidden = false; } else { a.hidden = true; a.textContent = ''; }
  }

  function load(){
    state.loading = true;
    $('plan-loading').hidden = false;
    showAlert('');
    return Promise.all([
      api('/api/admin/planning?resource=bundle&year=' + YEAR),
      api('/api/admin/planning?resource=history&limit=6').catch(function(){ return { items: [] }; })
    ]).then(function(r){
      state.data = r[0]; state.recent = r[1].items || []; state.loaded = true; state.error = null;
    }).catch(function(err){
      state.error = err; state.data = null;
      showAlert(err.message || 'Não foi possível carregar o planejamento.');
    }).then(function(){
      state.loading = false;
      $('plan-loading').hidden = true;
      renderAll();
    });
  }

  function afterWrite(msg){
    if(msg) showToast(msg);
    return load();
  }
  function fail(err){ showToast((err && err.message) || 'Não foi possível salvar.', true); }

  function setStatus(type, item, status){
    if(status === item.status) return;
    api('/api/admin/planning?resource=' + type + '&id=' + item.id, { method: 'PUT', body: { status: status } })
      .then(function(){ return afterWrite('Status: ' + STATUS_LABEL[status] + '.'); })
      .catch(function(err){ fail(err); load(); });
  }
  var DELETED_MSG = { task: 'Tarefa excluída.', goal: 'Meta excluída.', item: 'Item excluído.', decision: 'Decisão excluída.' };
  function removeItem(type, item, what){
    var name = item.title || item.name;
    confirmDialog('Excluir ' + what + ' "' + name + '"? Esta ação não pode ser desfeita (fica registrada no histórico).').then(function(ok){
      if(!ok) return;
      api('/api/admin/planning?resource=' + type + '&id=' + item.id, { method: 'DELETE' })
        .then(function(){ return afterWrite(DELETED_MSG[type]); })
        .catch(fail);
    });
  }

  /* ============================ Modal de formulário ============================ */
  var modalCtx = null;
  function monthOptions(allowAll){
    var o = allowAll ? [['', 'Ano todo']] : [['', 'Escolha o mês']];
    MONTHS.forEach(function(m, i){ o.push([String(i + 1), m]); });
    return o;
  }
  function goalOptions(){
    var o = [['', '— nenhuma —']];
    state.data.goals.forEach(function(g){ o.push([String(g.id), (g.month ? MONTH_SHORT[g.month - 1] : 'Ano') + ': ' + g.title]); });
    return o;
  }
  function itemOptions(){
    var o = [['', '— nenhum —']];
    state.data.items.forEach(function(i){ o.push([String(i.id), KIND_LABEL[i.kind] + ' — ' + i.name]); });
    return o;
  }
  var FORMS = {
    task: { noun: 'tarefa', fem: true, fields: [
      { key:'title', label:'Título', type:'text', max:160, required:true, full:true },
      { key:'month', label:'Mês', type:'select', options:function(){ return monthOptions(false); }, required:true },
      { key:'dueDate', label:'Prazo', type:'date' },
      { key:'status', label:'Status', type:'select', options:STATUS },
      { key:'priority', label:'Prioridade', type:'select', options:PRIORITY },
      { key:'owner', label:'Responsável', type:'select', options:OWNERS },
      { key:'goalId', label:'Meta relacionada', type:'select', options:goalOptions },
      { key:'itemId', label:'Projeto, produto ou campanha', type:'select', options:itemOptions },
      { key:'description', label:'Descrição', type:'textarea', max:2000, full:true }
    ]},
    goal: { noun: 'meta', fem: true, fields: [
      { key:'title', label:'Título', type:'text', max:160, required:true, full:true },
      { key:'month', label:'Mês', type:'select', options:function(){ return monthOptions(true); } },
      { key:'status', label:'Status', type:'select', options:STATUS },
      { key:'targetValue', label:'Valor da meta', type:'number', hint:'Opcional. Ex.: 10000' },
      { key:'currentValue', label:'Valor atual', type:'number' },
      { key:'unit', label:'Unidade', type:'text', max:12, hint:'Ex.: R$, un, %' },
      { key:'owner', label:'Responsável', type:'select', options:OWNERS },
      { key:'itemId', label:'Projeto, produto ou campanha', type:'select', options:itemOptions, full:true },
      { key:'description', label:'Descrição', type:'textarea', max:2000, full:true }
    ]},
    item: { noun: 'item', fem: false, fields: [
      { key:'name', label:'Nome', type:'text', max:160, required:true, full:true },
      { key:'kind', label:'Tipo', type:'select', options:KINDS },
      { key:'status', label:'Status', type:'select', options:STATUS },
      { key:'startDate', label:'Início', type:'date' },
      { key:'endDate', label:'Fim', type:'date' },
      { key:'budget', label:'Orçamento (R$)', type:'number' },
      { key:'spent', label:'Gasto até agora (R$)', type:'number' },
      { key:'owner', label:'Responsável', type:'select', options:OWNERS, full:true },
      { key:'description', label:'Descrição', type:'textarea', max:2000, full:true },
      { key:'notes', label:'Observações', type:'textarea', max:2000, full:true }
    ]},
    decision: { noun: 'decisão', fem: true, fields: [
      { key:'title', label:'Título', type:'text', max:160, required:true, full:true },
      { key:'decidedAt', label:'Data', type:'date' },
      { key:'decidedBy', label:'Decidido por', type:'select', options:[['arthur','Arthur Lins'],['chatgpt','ChatGPT'],['claude','Claude']] },
      { key:'decision', label:'Decisão', type:'textarea', max:4000, required:true, full:true },
      { key:'rationale', label:'Motivo', type:'textarea', max:4000, full:true }
    ]},
    finance: { noun: 'financeiro', fem: false, fields: [
      { key:'revenueGoal', label:'Meta de faturamento (R$)', type:'number' },
      { key:'revenueActual', label:'Faturamento realizado (R$)', type:'number' },
      { key:'costBudget', label:'Orçamento de custos (R$)', type:'number' },
      { key:'costActual', label:'Custos realizados (R$)', type:'number' },
      { key:'notes', label:'Observações', type:'textarea', max:2000, full:true }
    ]}
  };
  var FORM_DEFAULTS = {
    task: { status:'pendente', priority:'media', owner:'', month:'' },
    goal: { status:'pendente', owner:'', month:'' },
    item: { kind:'projeto', status:'pendente', owner:'' },
    decision: { decidedBy:'arthur' },
    finance: {}
  };

  function fieldControl(def, value){
    var id = 'plan-f-' + def.key, c;
    var v = value === null || value === undefined ? '' : String(value);
    if(def.type === 'textarea'){
      c = h('textarea', { id: id, rows: '3', maxlength: def.max || null });
    } else if(def.type === 'select'){
      c = h('select', { id: id });
      var opts = typeof def.options === 'function' ? def.options() : def.options;
      opts.forEach(function(o){ c.appendChild(h('option', { value: o[0], text: o[1] })); });
    } else if(def.type === 'number'){
      c = h('input', { id: id, type: 'number', step: '0.01', min: '0', inputmode: 'decimal' });
    } else if(def.type === 'date'){
      c = h('input', { id: id, type: 'date' });
    } else {
      c = h('input', { id: id, type: 'text', maxlength: def.max || null, autocomplete: 'off' });
    }
    c.value = v;
    if(def.type === 'select' && c.value !== v) c.value = '';
    return c;
  }

  function openForm(type, item, defaults){
    var cfg = FORMS[type];
    var isNew = !item || item.id === undefined && type !== 'finance';
    var base = Object.assign({}, FORM_DEFAULTS[type], defaults || {}, isNew ? {} : item);
    if(type === 'decision' && isNew && !base.decidedAt) base.decidedAt = todayStr();
    var titleText;
    if(type === 'finance') titleText = 'Financeiro — ' + (item.month === 0 ? 'meta do ano ' + YEAR : MONTHS[item.month - 1] + ' de ' + YEAR);
    else titleText = (isNew ? (cfg.fem ? 'Nova ' : 'Novo ') : 'Editar ') + cfg.noun;
    $('plan-modal-title').textContent = titleText;
    var box = $('plan-modal-fields');
    clear(box);
    cfg.fields.forEach(function(def){
      var control = fieldControl(def, base[def.key]);
      box.appendChild(h('div', { class: 'field' + (def.full ? ' full' : '') },
        h('label', { for: 'plan-f-' + def.key, text: def.label + (def.required ? ' *' : '') }),
        control,
        def.hint ? h('p', { class: 'field-hint', text: def.hint }) : null));
    });
    $('plan-modal-error').hidden = true;
    modalCtx = { type: type, item: isNew ? null : item, opener: document.activeElement };
    $('plan-modal').hidden = false;
    var first = box.querySelector('input, select, textarea');
    if(first) first.focus();
  }
  function closeForm(){
    $('plan-modal').hidden = true;
    if(modalCtx && modalCtx.opener && modalCtx.opener.focus && document.contains(modalCtx.opener)) { try { modalCtx.opener.focus(); } catch(e){} }
    modalCtx = null;
  }
  function submitForm(e){
    e.preventDefault();
    if(!modalCtx) return;
    var cfg = FORMS[modalCtx.type], body = {}, errEl = $('plan-modal-error');
    for(var i = 0; i < cfg.fields.length; i++){
      var def = cfg.fields[i], val = $('plan-f-' + def.key).value;
      if(def.type !== 'textarea' && typeof val === 'string') val = val.trim();
      if(def.required && !val){
        errEl.textContent = 'Preencha o campo "' + def.label + '".'; errEl.hidden = false;
        $('plan-f-' + def.key).focus(); return;
      }
      body[def.key] = val;
    }
    var path = '/api/admin/planning?resource=' + modalCtx.type, method = 'POST';
    if(modalCtx.type === 'finance'){ method = 'PUT'; body.year = YEAR; body.month = modalCtx.item.month; }
    else if(modalCtx.item){ method = 'PUT'; path += '&id=' + modalCtx.item.id; }
    var btn = $('plan-modal-form').querySelector('button[type="submit"]');
    setLoading(btn, true);
    errEl.hidden = true;
    api(path, { method: method, body: body }).then(function(){
      var typ = modalCtx.type, wasNew = !modalCtx.item;
      closeForm();
      return afterWrite(typ === 'finance' ? 'Financeiro salvo.' : (wasNew ? (cfg.fem ? 'Criada.' : 'Criado.') : 'Alterações salvas.'));
    }).catch(function(err){
      errEl.textContent = err.message || 'Não foi possível salvar.'; errEl.hidden = false;
    }).then(function(){ setLoading(btn, false); });
  }

  /* ============================ Importação ============================ */
  var IMPORT_TEMPLATE = {
    items: [{ ref:'p1', kind:'projeto', name:'Nome do projeto', description:'', status:'pendente', startDate:'2027-01-01', endDate:'2027-03-31', budget:0, owner:'claude', notes:'' }],
    goals: [{ ref:'g1', month:1, title:'Título da meta', description:'', targetValue:0, unit:'R$', status:'pendente', owner:'arthur', itemRef:'p1' }],
    tasks: [{ month:1, title:'Título da tarefa', description:'', status:'pendente', priority:'media', dueDate:'2027-01-31', owner:'claude', goalRef:'g1', itemRef:'p1' }],
    decisions: [{ decidedAt:'2027-01-02', title:'Título da decisão', decision:'O que foi decidido', rationale:'Por quê', decidedBy:'arthur' }],
    finance: [{ month:0, revenueGoal:0, notes:'Meta de faturamento do ano' }, { month:1, revenueGoal:0, costBudget:0 }]
  };
  function importInstructions(){
    return 'Converta o plano estratégico da Verité para 2027 no formato JSON abaixo. Use somente o que está no plano, sem inventar nada. Responda apenas com o JSON.\n\n' +
      'Regras:\n' +
      '- month: número de 1 (janeiro) a 12 (dezembro). Meta sem "month" vale para o ano todo. Toda tarefa precisa de "month".\n' +
      '- status: "pendente", "em_andamento" ou "concluida". priority: "baixa", "media" ou "alta". owner: "arthur", "chatgpt", "claude" ou "".\n' +
      '- kind (em items): "projeto", "produto" ou "campanha".\n' +
      '- Datas no formato AAAA-MM-DD. Valores em reais como número, sem "R$" (ex.: 1500.50).\n' +
      '- "ref" nomeia um item ou meta; "itemRef" e "goalRef" ligam tarefas e metas a eles.\n' +
      '- finance: um objeto por mês (month 1 a 12); month 0 é a meta de faturamento do ano inteiro.\n' +
      '- Pode deixar listas vazias e omitir campos que o plano não tem.\n\nModelo:\n' +
      JSON.stringify(IMPORT_TEMPLATE, null, 2);
  }
  function openImport(){
    $('plan-import-text').value = '';
    $('plan-import-error').hidden = true; $('plan-import-copied').hidden = true;
    modalCtx = { type: 'import', opener: document.activeElement };
    $('plan-import-modal').hidden = false;
    $('plan-import-text').focus();
  }
  function closeImport(){
    $('plan-import-modal').hidden = true;
    if(modalCtx && modalCtx.opener && document.contains(modalCtx.opener)) { try { modalCtx.opener.focus(); } catch(e){} }
    modalCtx = null;
  }
  function runImport(){
    var errEl = $('plan-import-error'), text = $('plan-import-text').value.trim(), payload;
    errEl.hidden = true;
    if(!text){ errEl.textContent = 'Cole o JSON do plano.'; errEl.hidden = false; return; }
    try { payload = JSON.parse(text); } catch(e){ errEl.textContent = 'O texto não é um JSON válido: ' + e.message; errEl.hidden = false; return; }
    if(!payload || typeof payload !== 'object' || Array.isArray(payload)){ errEl.textContent = 'O JSON precisa ser um objeto com as listas items, goals, tasks, decisions e finance.'; errEl.hidden = false; return; }
    var btn = $('plan-import-go');
    setLoading(btn, true);
    api('/api/admin/planning?resource=import', { method: 'POST', body: payload }).then(function(r){
      var c = r.counts || {};
      closeImport();
      state.tab = 'painel';
      return afterWrite('Plano importado: ' + (c.tasks || 0) + ' tarefa(s), ' + (c.goals || 0) + ' meta(s), ' + (c.items || 0) + ' item(ns).').then(function(){ setTab('painel'); });
    }).catch(function(err){ errEl.textContent = err.message || 'Não foi possível importar.'; errEl.hidden = false; })
      .then(function(){ setLoading(btn, false); });
  }

  /* ============================ Tarefas e metas: componentes ============================ */
  function taskTable(rows, opts){
    opts = opts || {};
    if(!rows.length) return h('div', { class: 'table-wrap' }, h('div', { class: 'empty-state' }, h('p', { class: 'empty-title', text: 'Nenhuma tarefa aqui' }), h('p', { text: opts.emptyText || 'Crie a primeira tarefa com o botão "Nova tarefa".' })));
    var head = h('tr', null, ['Tarefa', opts.hideMonth ? null : 'Mês', 'Prazo', 'Prioridade', 'Responsável', 'Status', ''].filter(function(x){ return x !== null; }).map(function(t){ return h('th', { text: t, class: t === 'Tarefa' ? 'wrap' : '' }); }));
    var body = rows.map(function(t){
      var goal = t.goalId ? goalById(t.goalId) : null, item = t.itemId ? itemById(t.itemId) : null;
      var sub = [goal ? 'Meta: ' + goal.title : null, item ? KIND_LABEL[item.kind] + ': ' + item.name : null].filter(Boolean).join(' · ');
      var od = isOverdue(t);
      return h('tr', null,
        h('td', { class: 'wrap plan-title-cell' }, t.title, sub ? h('span', { class: 'plan-title-sub', text: sub }) : null, t.description ? h('span', { class: 'plan-title-sub', text: t.description.length > 110 ? t.description.slice(0, 107) + '…' : t.description }) : null),
        opts.hideMonth ? null : h('td', { text: MONTH_SHORT[t.month - 1] }),
        h('td', null, t.dueDate ? h('span', { class: od ? 'plan-overdue' : '', text: fmtDate(t.dueDate) + (od ? ' (atrasada)' : '') }) : '—'),
        h('td', null, h('span', { class: 'plan-chip plan-chip-' + t.priority, text: PRIORITY_LABEL[t.priority] })),
        h('td', null, ownerTag(t.owner)),
        h('td', null, statusSelect(t.status, 'Status de "' + t.title + '"', function(v){ setStatus('task', t, v); })),
        h('td', null, h('div', { class: 'plan-row-actions' },
          linkBtn('Editar', function(){ openForm('task', t); }, false, 'Editar tarefa ' + t.title),
          linkBtn('Excluir', function(){ removeItem('task', t, 'a tarefa'); }, true, 'Excluir tarefa ' + t.title))));
    });
    return h('div', { class: 'table-wrap' }, h('table', { class: 'admin-table plan-table' }, h('thead', null, head), h('tbody', null, body)));
  }

  function goalCard(g){
    var item = g.itemId ? itemById(g.itemId) : null;
    var hasTarget = g.targetValue !== null && g.targetValue > 0;
    return h('article', { class: 'plan-goal' },
      h('div', { class: 'plan-goal-top' },
        h('div', { class: 'plan-goal-title', text: g.title }),
        h('span', { class: 'plan-chip plan-chip-kind', text: monthLabel(g.month) })),
      g.description ? h('p', { class: 'plan-goal-desc', text: g.description }) : null,
      hasTarget ? h('div', null, bar(g.currentValue, g.targetValue, false, g.status === 'concluida', 'Progresso da meta ' + g.title),
        h('div', { class: 'plan-bar-meta' }, h('span', { text: goalValue(g, g.currentValue) + ' de ' + goalValue(g, g.targetValue) }), h('span', { text: pct(g.currentValue, g.targetValue) + '%' }))) : null,
      h('div', { class: 'plan-goal-meta' }, ownerTag(g.owner), item ? h('span', { text: KIND_LABEL[item.kind] + ': ' + item.name }) : null),
      h('div', { class: 'plan-goal-foot' },
        statusSelect(g.status, 'Status da meta "' + g.title + '"', function(v){ setStatus('goal', g, v); }),
        h('div', { class: 'plan-row-actions' },
          linkBtn('Editar', function(){ openForm('goal', g); }, false, 'Editar meta ' + g.title),
          linkBtn('Excluir', function(){ removeItem('goal', g, 'a meta'); }, true, 'Excluir meta ' + g.title))));
  }

  /* ============================ Painel (dashboard) ============================ */
  function renderPainel(){
    var root = $('plan-panel-painel'); clear(root);
    var d = state.data; if(!d) return;
    var s = computeStats();
    if(!s.hasData){
      root.appendChild(h('div', { class: 'plan-empty' },
        h('h2', { text: 'O planejamento de ' + YEAR + ' começa aqui' }),
        h('p', { text: 'Ainda não há metas, tarefas ou valores cadastrados. Crie a primeira meta, abra o calendário ou importe o plano em JSON (por exemplo, o que o ChatGPT preparar a partir do PDF do plano).' }),
        h('div', { class: 'plan-actions' },
          h('button', { type: 'button', class: 'btn-primary', text: 'Nova meta', on: { click: function(){ openForm('goal'); } } }),
          h('button', { type: 'button', class: 'btn-ghost', text: 'Nova tarefa', on: { click: function(){ openForm('task'); } } }),
          h('button', { type: 'button', class: 'btn-ghost', text: 'Importar plano', on: { click: openImport } }))));
    }

    root.appendChild(h('div', { class: 'plan-hero' },
      h('div', null, h('div', { class: 'plan-hero-n', text: s.progress + '%' }), h('div', { class: 'plan-hero-label', text: 'concluído' })),
      h('div', null,
        h('div', { class: 'plan-hero-title', text: 'Progresso geral do planejamento' }),
        bar(s.done, s.total, true, false, 'Progresso geral do planejamento'),
        h('div', { class: 'plan-bar-meta' },
          h('span', { text: s.done + ' de ' + s.total + ' tarefas concluídas' }),
          h('span', { text: s.goalsDone + ' de ' + s.goalsTotal + ' metas concluídas' })))));

    var cards = h('div', { class: 'stat-cards' });
    [['Concluídas', s.done, ''], ['Em andamento', s.doing, ''], ['Pendentes', s.pending, ''], ['Atrasadas', s.overdue, s.overdue ? 'stat-card-warn' : ''],
     ['Faturamento realizado', money(s.revenue), '', s.annualGoal ? pct(s.revenue, s.annualGoal) + '% da meta do ano' : 'Sem meta do ano definida']].forEach(function(c){
      cards.appendChild(h('div', { class: 'stat-card ' + c[2] }, h('div', { class: 'n', text: String(c[1]) }), h('div', { class: 'label', text: c[0] }), c[3] ? h('div', { class: 'stat-card-sub', text: c[3] }) : null));
    });
    root.appendChild(cards);

    var grid = h('div', { class: 'plan-grid-2' });

    // Tarefas por mês
    var maxT = Math.max.apply(null, s.byMonth.map(function(x){ return x.total; }).concat([1]));
    var chart = h('div', { class: 'plan-chart', attrs: { role: 'img', 'aria-label': 'Tarefas por mês: ' + s.byMonth.map(function(x, i){ return MONTH_SHORT[i] + ' ' + x.done + ' de ' + x.total; }).join(', ') } });
    s.byMonth.forEach(function(x, i){
      chart.appendChild(h('div', { class: 'plan-chart-col', attrs: { title: MONTHS[i] + ': ' + x.done + ' de ' + x.total + ' tarefas concluídas' } },
        h('div', { class: 'plan-chart-bars' },
          h('div', { class: 'plan-chart-bar is-goal', attrs: { style: 'height:' + (x.total / maxT * 100) + '%' } }),
          h('div', { class: 'plan-chart-bar is-done', attrs: { style: 'height:' + (x.done / maxT * 100) + '%' } })),
        h('div', { class: 'plan-chart-x', text: MONTH_SHORT[i] })));
    });
    grid.appendChild(h('section', { class: 'plan-card' }, h('h2', { text: 'Tarefas por mês' }), chart,
      h('div', { class: 'plan-legend' }, h('span', { class: 'is-goal', text: 'Total' }), h('span', { class: 'is-done', text: 'Concluídas' }))));

    // Faturamento por mês
    grid.appendChild(h('section', { class: 'plan-card' }, h('h2', { text: 'Faturamento: meta e realizado' }), revenueChart(),
      h('div', { class: 'plan-legend' }, h('span', { class: 'is-goal', text: 'Meta' }), h('span', { text: 'Realizado' })),
      h('p', { class: 'plan-help', text: 'Meta do ano: ' + (s.annualGoal ? money(s.annualGoal) : 'não definida') + ' · Realizado: ' + money(s.revenue) })));

    // Próximos prazos
    var upcoming = d.tasks.filter(function(t){ return t.status !== 'concluida' && t.dueDate; }).sort(function(a, b){ return a.dueDate < b.dueDate ? -1 : 1; }).slice(0, 7);
    var ul = h('ul', { class: 'plan-list' });
    upcoming.forEach(function(t){
      ul.appendChild(h('li', null,
        h('div', { class: 'plan-li-main' }, h('span', { class: 'plan-li-title', text: t.title }), h('span', { class: 'plan-li-sub', text: MONTHS[t.month - 1] + ' · ' + OWNER_LABEL[t.owner || ''] })),
        h('span', { class: isOverdue(t) ? 'plan-overdue' : '', text: fmtDate(t.dueDate) })));
    });
    grid.appendChild(h('section', { class: 'plan-card' }, h('h2', { text: 'Próximos prazos' }), upcoming.length ? ul : emptyNote('Nenhuma tarefa aberta com prazo definido.')));

    // Projetos, produtos e campanhas
    var kl = h('ul', { class: 'plan-list' });
    KINDS.forEach(function(k){
      var c = s.kinds[k[0]];
      kl.appendChild(h('li', null, h('div', { class: 'plan-li-main' }, h('span', { class: 'plan-li-title', text: KIND_PLURAL[k[0]] }), h('span', { class: 'plan-li-sub', text: c.doing + ' em andamento' })), h('span', { text: c.done + ' / ' + c.total + ' concluído(s)' })));
    });
    grid.appendChild(h('section', { class: 'plan-card' }, h('h2', { text: 'Projetos, produtos e campanhas' }), kl));

    // Responsáveis
    var ol = h('ul', { class: 'plan-list' });
    ['arthur','chatgpt','claude',''].forEach(function(o){
      var c = s.owners[o]; if(o === '' && !c.total) return;
      ol.appendChild(h('li', null, h('div', { class: 'plan-li-main' }, o ? ownerTag(o) : h('span', { class: 'plan-owner', text: 'Sem responsável' })), h('span', { text: c.done + ' / ' + c.total + ' tarefas' })));
    });
    grid.appendChild(h('section', { class: 'plan-card' }, h('h2', { text: 'Tarefas por responsável' }), ol));

    // Últimas alterações
    var rl = h('ul', { class: 'plan-list' });
    state.recent.forEach(function(r){
      rl.appendChild(h('li', null, h('div', { class: 'plan-li-main' }, h('span', { class: 'plan-li-title', text: r.summary }), h('span', { class: 'plan-li-sub', text: fmtDateTime(r.createdAt) }))));
    });
    grid.appendChild(h('section', { class: 'plan-card' }, h('h2', { text: 'Últimas alterações' }), state.recent.length ? rl : emptyNote('Nada registrado ainda.'),
      state.recent.length ? linkBtn('Ver todo o histórico', function(){ setTab('historico'); }) : null));

    root.appendChild(grid);
  }

  function revenueChart(){
    var maxV = 1, i, f;
    for(i = 1; i <= 12; i++){ f = financeRow(i); if(f){ maxV = Math.max(maxV, f.revenueGoal || 0, f.revenueActual || 0); } }
    var label = [];
    var chart = h('div', { class: 'plan-chart' });
    for(i = 1; i <= 12; i++){
      f = financeRow(i);
      var g = f && f.revenueGoal ? f.revenueGoal : 0, a = f && f.revenueActual ? f.revenueActual : 0;
      label.push(MONTH_SHORT[i - 1] + ' meta ' + money(g) + ' realizado ' + money(a));
      chart.appendChild(h('div', { class: 'plan-chart-col', attrs: { title: MONTHS[i - 1] + ' — meta ' + money(g) + ', realizado ' + money(a) } },
        h('div', { class: 'plan-chart-bars' },
          h('div', { class: 'plan-chart-bar is-goal', attrs: { style: 'height:' + (g / maxV * 100) + '%' } }),
          h('div', { class: 'plan-chart-bar', attrs: { style: 'height:' + (a / maxV * 100) + '%' } })),
        h('div', { class: 'plan-chart-x', text: MONTH_SHORT[i - 1] })));
    }
    chart.setAttribute('role', 'img');
    chart.setAttribute('aria-label', 'Faturamento por mês: ' + label.join('; '));
    return chart;
  }

  /* ============================ Calendário ============================ */
  function renderCalendario(){
    var root = $('plan-panel-calendario'); clear(root);
    var d = state.data; if(!d) return;
    if(state.monthOpen) return renderMesDetalhe(root);

    var yearGoals = d.goals.filter(function(g){ return !g.month; });
    var band = h('section', { class: 'plan-year-band' }, h('h2', { text: 'Metas do ano ' + YEAR }));
    if(yearGoals.length){
      var yl = h('ul', { class: 'plan-mini' });
      yearGoals.forEach(function(g){
        yl.appendChild(h('li', null, statusDot('goal', g), h('span', { class: 't', text: g.title }), linkBtn('Editar', function(){ openForm('goal', g); }, false, 'Editar meta ' + g.title)));
      });
      band.appendChild(yl);
    } else band.appendChild(emptyNote('Nenhuma meta para o ano todo. Metas sem mês aparecem aqui.'));
    band.appendChild(h('div', { class: 'plan-month-foot' }, h('button', { type: 'button', class: 'btn-ghost plan-btn-sm', text: '+ Meta do ano', on: { click: function(){ openForm('goal', null, { month: '' }); } } })));
    root.appendChild(band);

    root.appendChild(h('p', { class: 'plan-help', text: 'Bolinhas: vazia = pendente, metade = em andamento, cheia = concluída. Clique na bolinha para mudar o status; clique no nome do mês para ver tudo dele.' }));
    var grid = h('div', { class: 'plan-months' });
    var now = new Date(), cur = now.getFullYear() === YEAR ? now.getMonth() + 1 : 0;
    for(var m = 1; m <= 12; m++){ grid.appendChild(monthCard(m, m === cur)); }
    root.appendChild(grid);
  }

  function monthCard(m, isCurrent){
    var d = state.data;
    var tasks = d.tasks.filter(function(t){ return t.month === m; });
    var goals = d.goals.filter(function(g){ return g.month === m; });
    var done = tasks.filter(function(t){ return t.status === 'concluida'; }).length;
    var f = financeRow(m);
    var card = h('article', { class: 'plan-month' + (isCurrent ? ' is-current' : ''), attrs: { 'aria-label': MONTHS[m - 1] } });
    card.appendChild(h('div', { class: 'plan-month-head' },
      h('button', { type: 'button', class: 'plan-month-name', text: MONTHS[m - 1], attrs: { 'aria-label': 'Abrir ' + MONTHS[m - 1] }, on: { click: function(){ openMonth(m); } } }),
      h('span', { class: 'plan-month-count', text: tasks.length ? done + '/' + tasks.length + ' tarefas' : 'sem tarefas' })));
    card.appendChild(bar(done, tasks.length, false, false, 'Tarefas concluídas em ' + MONTHS[m - 1]));
    if(f && (f.revenueGoal || f.revenueActual)) card.appendChild(h('div', { class: 'plan-month-money', text: 'Meta ' + money(f.revenueGoal) + ' · Realizado ' + money(f.revenueActual) }));
    if(goals.length){
      card.appendChild(h('div', { class: 'plan-mini-title', text: 'Metas' }));
      var gl = h('ul', { class: 'plan-mini' });
      goals.slice(0, 3).forEach(function(g){ gl.appendChild(h('li', null, statusDot('goal', g), h('span', { class: 't', text: g.title, attrs: { title: g.title } }))); });
      card.appendChild(gl);
      if(goals.length > 3) card.appendChild(h('span', { class: 'plan-more', text: '+' + (goals.length - 3) + ' meta(s)' }));
    }
    if(tasks.length){
      card.appendChild(h('div', { class: 'plan-mini-title', text: 'Tarefas' }));
      var tl = h('ul', { class: 'plan-mini' });
      tasks.slice(0, 5).forEach(function(t){
        tl.appendChild(h('li', null, statusDot('task', t), h('span', { class: 't' + (isOverdue(t) ? ' plan-overdue' : ''), text: t.title, attrs: { title: t.title } })));
      });
      card.appendChild(tl);
      if(tasks.length > 5) card.appendChild(h('span', { class: 'plan-more', text: '+' + (tasks.length - 5) + ' tarefa(s)' }));
    }
    if(!goals.length && !tasks.length) card.appendChild(emptyNote('Nada planejado neste mês.'));
    card.appendChild(h('div', { class: 'plan-month-foot' },
      h('button', { type: 'button', class: 'btn-ghost plan-btn-sm', text: '+ Meta', on: { click: function(){ openForm('goal', null, { month: String(m) }); } } }),
      h('button', { type: 'button', class: 'btn-ghost plan-btn-sm', text: '+ Tarefa', on: { click: function(){ openForm('task', null, { month: String(m) }); } } }),
      h('button', { type: 'button', class: 'btn-ghost plan-btn-sm', text: 'Ver mês', on: { click: function(){ openMonth(m); } } })));
    return card;
  }

  function openMonth(m){ state.monthOpen = m; renderCalendario(); var r = $('plan-panel-calendario'); if(r && r.scrollIntoView) r.scrollIntoView({ block: 'start' }); }

  function renderMesDetalhe(root){
    var m = state.monthOpen, d = state.data;
    var tasks = d.tasks.filter(function(t){ return t.month === m; });
    var goals = d.goals.filter(function(g){ return g.month === m; });
    var done = tasks.filter(function(t){ return t.status === 'concluida'; }).length;
    var f = financeRow(m);
    var wrap = h('div', { class: 'plan-month-detail' });
    wrap.appendChild(h('button', { type: 'button', class: 'btn-ghost plan-back', text: '← Voltar ao calendário', on: { click: function(){ state.monthOpen = null; renderCalendario(); } } }));
    wrap.appendChild(h('h2', { text: MONTHS[m - 1] + ' de ' + YEAR }));
    wrap.appendChild(h('div', { class: 'plan-card', attrs: { style: 'margin-bottom:1rem' } },
      bar(done, tasks.length, true, false, 'Tarefas concluídas em ' + MONTHS[m - 1]),
      h('div', { class: 'plan-bar-meta' }, h('span', { text: done + ' de ' + tasks.length + ' tarefas concluídas' }), h('span', { text: pct(done, tasks.length) + '%' }))));
    wrap.appendChild(h('div', { class: 'plan-actions', attrs: { style: 'margin-bottom:1rem' } },
      h('button', { type: 'button', class: 'btn-primary', text: '+ Nova meta', on: { click: function(){ openForm('goal', null, { month: String(m) }); } } }),
      h('button', { type: 'button', class: 'btn-primary', text: '+ Nova tarefa', on: { click: function(){ openForm('task', null, { month: String(m) }); } } }),
      h('button', { type: 'button', class: 'btn-ghost', text: 'Financeiro do mês', on: { click: function(){ openForm('finance', { year: YEAR, month: m }, f || {}); } } })));
    if(f && (f.revenueGoal != null || f.revenueActual != null || f.costBudget != null || f.costActual != null)){
      wrap.appendChild(h('div', { class: 'plan-card', attrs: { style: 'margin-bottom:1rem' } },
        h('h3', { text: 'Financeiro do mês' }),
        h('p', { class: 'plan-help', text: 'Meta de faturamento ' + money(f.revenueGoal) + ' · Realizado ' + money(f.revenueActual) + ' · Orçamento de custos ' + money(f.costBudget) + ' · Custos realizados ' + money(f.costActual) })));
    }
    wrap.appendChild(h('h3', { text: 'Metas do mês', attrs: { style: 'margin:1rem 0 .6rem' } }));
    if(goals.length) wrap.appendChild(h('div', { class: 'plan-goal-list' }, goals.map(goalCard)));
    else wrap.appendChild(emptyNote('Nenhuma meta neste mês.'));
    wrap.appendChild(h('h3', { text: 'Tarefas do mês', attrs: { style: 'margin:1.4rem 0 .6rem' } }));
    wrap.appendChild(taskTable(tasks, { hideMonth: true, emptyText: 'Crie a primeira tarefa deste mês com o botão "+ Nova tarefa".' }));
    root.appendChild(wrap);
  }

  /* ============================ Tarefas (lista com filtros) ============================ */
  function filterBar(f, onChange, opts){
    var bar = h('div', { class: 'plan-filters' });
    function sel(key, label, options){
      var s = h('select', { attrs: { 'aria-label': label } });
      options.forEach(function(o){ s.appendChild(h('option', { value: o[0], text: o[1], selected: String(f[key]) === String(o[0]) })); });
      s.setAttribute('data-fk', key);
      s.addEventListener('change', function(){ f[key] = s.value; onChange(key); });
      return s;
    }
    bar.appendChild(sel('status', 'Filtrar por status', [['', 'Todos os status']].concat(STATUS).concat(opts.overdue ? [['atrasada', 'Atrasadas']] : [])));
    var mo = [['', 'Todos os meses']]; MONTHS.forEach(function(m, i){ mo.push([String(i + 1), m]); });
    if(opts.yearAll) mo.splice(1, 0, ['0', 'Ano todo']);
    bar.appendChild(sel('month', 'Filtrar por mês', mo));
    bar.appendChild(sel('owner', 'Filtrar por responsável', [['', 'Todos os responsáveis'], ['arthur', 'Arthur Lins'], ['chatgpt', 'ChatGPT'], ['claude', 'Claude']]));
    var q = h('input', { type: 'search', placeholder: 'Buscar por título…', value: f.q, attrs: { 'aria-label': 'Buscar por título' } });
    q.addEventListener('input', function(){ f.q = q.value; clearTimeout(q._t); q._t = setTimeout(function(){ onChange(true); }, 180); });
    bar.appendChild(q);
    bar.appendChild(h('span', { class: 'plan-spacer' }));
    bar.appendChild(h('button', { type: 'button', class: 'btn-primary', text: opts.newText, on: { click: opts.onNew } }));
    return bar;
  }
  function refocus(root, arg){
    if(arg === true){ var q = root.querySelector('input[type="search"]'); if(q){ q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
    else if(typeof arg === 'string'){ var el = root.querySelector('[data-fk="' + arg + '"]'); if(el) el.focus(); }
  }
  function applyFilters(list, f, isGoal){
    var q = f.q.trim().toLowerCase();
    return list.filter(function(x){
      if(f.status === 'atrasada'){ if(!isOverdue(x)) return false; }
      else if(f.status && x.status !== f.status) return false;
      if(f.month !== ''){ if(f.month === '0'){ if(x.month) return false; } else if(x.month !== Number(f.month)) return false; }
      if(f.owner && x.owner !== f.owner) return false;
      if(q && x.title.toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
  }

  function renderTarefas(focusArg){
    var root = $('plan-panel-tarefas'); if(!state.data) { clear(root); return; }
    clear(root);
    var rows = applyFilters(state.data.tasks, state.fTasks, false);
    root.appendChild(filterBar(state.fTasks, function(arg){ renderTarefas(arg); }, { overdue: true, newText: '+ Nova tarefa', onNew: function(){ openForm('task'); } }));
    root.appendChild(h('p', { class: 'plan-help', text: rows.length + ' de ' + state.data.tasks.length + ' tarefa(s).' }));
    root.appendChild(taskTable(rows, { emptyText: state.data.tasks.length ? 'Nenhuma tarefa com esses filtros.' : 'Crie a primeira tarefa com o botão "+ Nova tarefa".' }));
    refocus(root, focusArg);
  }

  function renderMetas(focusArg){
    var root = $('plan-panel-metas'); clear(root); if(!state.data) return;
    var rows = applyFilters(state.data.goals, state.fGoals, true);
    root.appendChild(filterBar(state.fGoals, function(arg){ renderMetas(arg); }, { yearAll: true, newText: '+ Nova meta', onNew: function(){ openForm('goal'); } }));
    root.appendChild(h('p', { class: 'plan-help', text: rows.length + ' de ' + state.data.goals.length + ' meta(s).' }));
    if(rows.length) root.appendChild(h('div', { class: 'plan-goal-list' }, rows.map(goalCard)));
    else root.appendChild(h('div', { class: 'table-wrap' }, h('div', { class: 'empty-state' }, h('p', { class: 'empty-title', text: 'Nenhuma meta aqui' }), h('p', { text: state.data.goals.length ? 'Nenhuma meta com esses filtros.' : 'Crie a primeira meta com o botão "+ Nova meta".' }))));
    refocus(root, focusArg);
  }

  /* ============================ Financeiro ============================ */
  function renderFinanceiro(){
    var root = $('plan-panel-financeiro'); clear(root); if(!state.data) return;
    var s = computeStats();
    var annual = financeRow(0);
    root.appendChild(h('div', { class: 'plan-actions', attrs: { style: 'margin-bottom:1rem' } },
      h('button', { type: 'button', class: 'btn-primary', text: 'Definir meta do ano', on: { click: function(){ openForm('finance', { year: YEAR, month: 0 }, annual || {}); } } })));
    var cards = h('div', { class: 'stat-cards', attrs: { style: 'margin-top:0' } });
    [['Meta de faturamento do ano', money(s.annualGoal), s.annualIsSet ? 'Definida manualmente' : (s.sumGoal ? 'Soma das metas mensais' : 'Ainda não definida')],
     ['Soma das metas mensais', money(s.sumGoal), s.annualGoal ? pct(s.sumGoal, s.annualGoal) + '% da meta do ano' : ''],
     ['Faturamento realizado', money(s.revenue), s.annualGoal ? pct(s.revenue, s.annualGoal) + '% da meta do ano' : ''],
     ['Custos realizados', money(s.costActual), s.costBudget ? 'Orçamento ' + money(s.costBudget) : ''],
     ['Resultado (receita − custos)', money(s.result), '']].forEach(function(c){
      cards.appendChild(h('div', { class: 'stat-card' }, h('div', { class: 'n', text: c[1], attrs: { style: 'font-size:1.6rem' } }), h('div', { class: 'label', text: c[0] }), c[2] ? h('div', { class: 'stat-card-sub', text: c[2] }) : null));
    });
    root.appendChild(cards);
    if(s.annualGoal){
      root.appendChild(h('div', { class: 'plan-card', attrs: { style: 'margin-top:1rem' } }, h('h3', { text: 'Progresso do faturamento no ano' }), bar(s.revenue, s.annualGoal, true, false, 'Progresso do faturamento no ano'),
        h('div', { class: 'plan-bar-meta' }, h('span', { text: money(s.revenue) + ' de ' + money(s.annualGoal) }), h('span', { text: pct(s.revenue, s.annualGoal) + '%' }))));
    }
    root.appendChild(h('section', { class: 'plan-card', attrs: { style: 'margin-top:1rem' } }, h('h2', { text: 'Meta e realizado por mês' }), revenueChart(),
      h('div', { class: 'plan-legend' }, h('span', { class: 'is-goal', text: 'Meta' }), h('span', { text: 'Realizado' }))));

    var head = h('tr', null, ['Mês', 'Meta de faturamento', 'Realizado', '% da meta', 'Orçamento de custos', 'Custos realizados', 'Resultado', ''].map(function(t, i){ return h('th', { text: t, class: i > 0 && i < 7 ? 'plan-num' : '' }); }));
    var body = [];
    for(var m = 1; m <= 12; m++){
      (function(m){
        var f = financeRow(m) || { month: m };
        var res = (f.revenueActual != null || f.costActual != null) ? (f.revenueActual || 0) - (f.costActual || 0) : null;
        body.push(h('tr', null,
          h('td', { text: MONTHS[m - 1] }),
          h('td', { class: 'plan-num', text: money(f.revenueGoal) }),
          h('td', { class: 'plan-num', text: money(f.revenueActual) }),
          h('td', { class: 'plan-num', text: f.revenueGoal ? pct(f.revenueActual || 0, f.revenueGoal) + '%' : '—' }),
          h('td', { class: 'plan-num', text: money(f.costBudget) }),
          h('td', { class: 'plan-num', text: money(f.costActual) }),
          h('td', { class: 'plan-num ' + (res === null ? '' : (res >= 0 ? 'plan-money-pos' : 'plan-money-neg')), text: res === null ? '—' : money(res) }),
          h('td', null, linkBtn('Editar', function(){ openForm('finance', { year: YEAR, month: m }, financeRow(m) || {}); }, false, 'Editar financeiro de ' + MONTHS[m - 1]))));
      })(m);
    }
    body.push(h('tr', { class: 'plan-total-row' },
      h('td', { text: 'Total do ano' }), h('td', { class: 'plan-num', text: money(s.sumGoal) }), h('td', { class: 'plan-num', text: money(s.revenue) }),
      h('td', { class: 'plan-num', text: s.sumGoal ? pct(s.revenue, s.sumGoal) + '%' : '—' }), h('td', { class: 'plan-num', text: money(s.costBudget) }),
      h('td', { class: 'plan-num', text: money(s.costActual) }), h('td', { class: 'plan-num ' + (s.result >= 0 ? 'plan-money-pos' : 'plan-money-neg'), text: money(s.result) }), h('td')));
    root.appendChild(h('div', { class: 'table-wrap', attrs: { style: 'margin-top:1rem' } }, h('table', { class: 'admin-table plan-table' }, h('thead', null, head), h('tbody', null, body))));
    if(annual && annual.notes) root.appendChild(h('p', { class: 'plan-help', text: 'Observações da meta do ano: ' + annual.notes }));
  }

  /* ============================ Projetos, produtos e campanhas ============================ */
  function renderProjetos(){
    var root = $('plan-panel-projetos'); clear(root); if(!state.data) return;
    var f = state.fItems, d = state.data;
    var bar1 = h('div', { class: 'plan-filters' });
    [['', 'Todos']].concat(KINDS.map(function(k){ return [k[0], KIND_PLURAL[k[0]]]; })).forEach(function(o){
      bar1.appendChild(h('button', { type: 'button', class: (f.kind === o[0] ? 'btn-primary' : 'btn-ghost') + ' plan-btn-sm', text: o[1], attrs: { 'aria-pressed': f.kind === o[0] ? 'true' : 'false' }, on: { click: function(){ f.kind = o[0]; renderProjetos(); } } }));
    });
    bar1.appendChild(h('span', { class: 'plan-spacer' }));
    bar1.appendChild(h('button', { type: 'button', class: 'btn-primary', text: '+ Novo', on: { click: function(){ openForm('item', null, f.kind ? { kind: f.kind } : {}); } } }));
    root.appendChild(bar1);
    var rows = d.items.filter(function(i){ return !f.kind || i.kind === f.kind; });
    if(!rows.length){
      root.appendChild(h('div', { class: 'table-wrap' }, h('div', { class: 'empty-state' }, h('p', { class: 'empty-title', text: 'Nada cadastrado aqui' }), h('p', { text: 'Cadastre projetos, produtos e campanhas do ano com o botão "+ Novo".' }))));
      return;
    }
    var list = h('div', { class: 'plan-item-list' });
    rows.forEach(function(it){
      var t = d.tasks.filter(function(x){ return x.itemId === it.id; }), td = t.filter(function(x){ return x.status === 'concluida'; }).length;
      var gl = d.goals.filter(function(x){ return x.itemId === it.id; }).length;
      list.appendChild(h('article', { class: 'plan-item' },
        h('div', { class: 'plan-goal-top' }, h('div', { class: 'plan-goal-title', text: it.name }), h('span', { class: 'plan-chip plan-chip-kind', text: KIND_LABEL[it.kind] })),
        it.description ? h('p', { class: 'plan-goal-desc', text: it.description }) : null,
        h('div', { class: 'plan-goal-meta' }, ownerTag(it.owner), (it.startDate || it.endDate) ? h('span', { text: fmtDate(it.startDate) + ' → ' + fmtDate(it.endDate) }) : null),
        it.budget ? h('div', null, bar(it.spent, it.budget, false, false, 'Orçamento gasto de ' + it.name), h('div', { class: 'plan-bar-meta' }, h('span', { text: 'Gasto ' + money(it.spent) + ' de ' + money(it.budget) }), h('span', { text: pct(it.spent, it.budget) + '%' }))) : (it.spent ? h('div', { class: 'plan-help', text: 'Gasto: ' + money(it.spent) }) : null),
        h('div', { class: 'plan-goal-meta' }, h('span', { text: t.length ? td + ' de ' + t.length + ' tarefas concluídas' : 'Sem tarefas ligadas' }), gl ? h('span', { text: gl + ' meta(s)' }) : null),
        it.notes ? h('p', { class: 'plan-help', text: it.notes }) : null,
        h('div', { class: 'plan-goal-foot' },
          statusSelect(it.status, 'Status de "' + it.name + '"', function(v){ setStatus('item', it, v); }),
          h('div', { class: 'plan-row-actions' },
            linkBtn('Editar', function(){ openForm('item', it); }, false, 'Editar ' + it.name),
            linkBtn('Excluir', function(){ removeItem('item', it, 'o item'); }, true, 'Excluir ' + it.name)))));
    });
    root.appendChild(list);
  }

  /* ============================ Decisões ============================ */
  function renderDecisoes(){
    var root = $('plan-panel-decisoes'); clear(root); if(!state.data) return;
    root.appendChild(h('div', { class: 'plan-filters' }, h('p', { class: 'plan-help', attrs: { style: 'margin:0' }, text: 'Registre aqui as decisões importantes e o motivo de cada uma. Elas também aparecem no histórico.' }), h('span', { class: 'plan-spacer' }),
      h('button', { type: 'button', class: 'btn-primary', text: '+ Registrar decisão', on: { click: function(){ openForm('decision'); } } })));
    var list = state.data.decisions;
    if(!list.length){
      root.appendChild(h('div', { class: 'table-wrap' }, h('div', { class: 'empty-state' }, h('p', { class: 'empty-title', text: 'Nenhuma decisão registrada' }), h('p', { text: 'Use "+ Registrar decisão" para guardar o que foi decidido e por quê.' }))));
      return;
    }
    list.forEach(function(dc){
      root.appendChild(h('article', { class: 'plan-decision' },
        h('h3', { text: dc.title }),
        h('div', { class: 'plan-decision-meta', text: fmtDate(dc.decidedAt) + ' · decidido por ' + (OWNER_LABEL[dc.decidedBy] || dc.decidedBy) }),
        h('p', { text: dc.decision }),
        dc.rationale ? h('p', { class: 'why' }, h('b', { text: 'Motivo: ' }), dc.rationale) : null,
        h('div', { class: 'plan-row-actions', attrs: { style: 'margin-top:.6rem' } },
          linkBtn('Editar', function(){ openForm('decision', dc); }, false, 'Editar decisão ' + dc.title),
          linkBtn('Excluir', function(){ removeItem('decision', dc, 'a decisão'); }, true, 'Excluir decisão ' + dc.title))));
    });
  }

  /* ============================ Histórico ============================ */
  function loadHistory(append){
    var hs = state.hist;
    hs.loading = true;
    var qs = '&limit=30&offset=' + (append ? hs.items.length : 0) + (hs.entity ? '&entity=' + encodeURIComponent(hs.entity) : '') + (hs.q ? '&q=' + encodeURIComponent(hs.q) : '');
    return api('/api/admin/planning?resource=history' + qs).then(function(r){
      hs.items = append ? hs.items.concat(r.items) : r.items; hs.total = r.total;
    }).catch(function(err){ fail(err); }).then(function(){ hs.loading = false; renderHistorico(true); });
  }
  function renderHistorico(keepFocus){
    var root = $('plan-panel-historico'); clear(root); if(!state.data) return;
    var hs = state.hist;
    var ent = h('select', { attrs: { 'aria-label': 'Filtrar por tipo' } });
    [['', 'Todos os tipos'], ['goal', 'Metas'], ['task', 'Tarefas'], ['item', 'Projetos, produtos e campanhas'], ['decision', 'Decisões'], ['finance', 'Financeiro'], ['import', 'Importações']].forEach(function(o){ ent.appendChild(h('option', { value: o[0], text: o[1], selected: hs.entity === o[0] })); });
    ent.addEventListener('change', function(){ hs.entity = ent.value; loadHistory(false); });
    var q = h('input', { type: 'search', placeholder: 'Buscar no histórico…', value: hs.q, attrs: { 'aria-label': 'Buscar no histórico' } });
    q.addEventListener('input', function(){ hs.q = q.value.trim(); clearTimeout(q._t); q._t = setTimeout(function(){ loadHistory(false); }, 300); });
    root.appendChild(h('div', { class: 'plan-filters' }, ent, q));
    root.appendChild(h('p', { class: 'plan-help', text: hs.total + ' registro(s). Todas as alterações de metas, tarefas, financeiro, projetos e decisões ficam guardadas aqui, com quem fez e quando.' }));
    if(!hs.items.length){
      root.appendChild(h('div', { class: 'table-wrap' }, h('div', { class: 'empty-state' }, h('p', { class: 'empty-title', text: hs.loading ? 'Carregando…' : 'Nenhuma alteração registrada' }), h('p', { text: hs.loading ? '' : 'Quando algo for criado, editado ou excluído, aparece aqui.' }))));
    } else {
      var ul = h('ul', { class: 'plan-hist' });
      hs.items.forEach(function(r){
        var li = h('li', null,
          h('div', { class: 'plan-hist-top' }, h('span', { class: 'plan-chip plan-act-' + r.action, text: ACTION_LABEL[r.action] || r.action }), h('span', { text: ENTITY_LABEL[r.entityType] || r.entityType }), h('span', { text: fmtDateTime(r.createdAt) }), r.adminEmail ? h('span', { text: 'por ' + r.adminEmail }) : null),
          h('div', { class: 'plan-hist-sum', text: r.summary }));
        if(r.changes && r.changes.length){
          li.appendChild(h('details', null, h('summary', { text: 'Ver o que mudou (' + r.changes.length + ')' }),
            h('ul', { class: 'plan-hist-changes' }, r.changes.map(function(c){ return h('li', { text: c.field + ': ' + c.from + ' → ' + c.to }); }))));
        }
        ul.appendChild(li);
      });
      root.appendChild(ul);
      if(hs.items.length < hs.total) root.appendChild(h('button', { type: 'button', class: 'btn-ghost', text: 'Carregar mais', on: { click: function(){ loadHistory(true); } } }));
    }
    if(keepFocus && document.activeElement === document.body && hs.q){ var qq = root.querySelector('input[type="search"]'); if(qq){ qq.focus(); qq.setSelectionRange(qq.value.length, qq.value.length); } }
  }

  /* ============================ Abas ============================ */
  var TAB_RENDER = { painel: renderPainel, calendario: renderCalendario, tarefas: renderTarefas, metas: renderMetas, financeiro: renderFinanceiro, projetos: renderProjetos, decisoes: renderDecisoes, historico: function(){ renderHistorico(); } };
  function setTab(tab){
    state.tab = tab;
    var btns = document.querySelectorAll('#plan-tabs .tab-btn');
    Array.prototype.forEach.call(btns, function(b){
      var on = b.getAttribute('data-plan-tab') === tab;
      b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-plan-panel]'), function(p){ p.hidden = p.getAttribute('data-plan-panel') !== tab; });
    if(tab === 'historico' && !state.hist.items.length && state.data) loadHistory(false);
    renderActive();
  }
  function renderActive(){ if(state.data && TAB_RENDER[state.tab]) TAB_RENDER[state.tab](); }
  function renderAll(){
    if(!state.data) Array.prototype.forEach.call(document.querySelectorAll('[data-plan-panel]'), function(p){ clear(p); });
    renderActive();
    renderEquipe();
  }

  /* ============================ Equipe Verité ============================ */
  var TEAM = [
    { id: 'arthur', initials: 'AL', name: 'Arthur Lins', role: 'Fundador', founder: true,
      desc: 'Fundador da Verité e responsável pelas decisões. Faz a comunicação entre as duas IAs.',
      tags: ['Decisões', 'Direção da marca', 'Comunicação entre as IAs'] },
    { id: 'chatgpt', initials: 'GP', name: 'ChatGPT', role: 'Estratégia e marca',
      desc: 'Integrante oficial da colaboração. Responsável pela estratégia empresarial, pelo marketing, pelo planejamento e pela identidade visual, e autor do plano estratégico que originou o Planejamento 2027.',
      tags: ['Estratégia empresarial', 'Marketing', 'Planejamento', 'Identidade visual'] },
    { id: 'claude', initials: 'CL', name: 'Claude', role: 'Tecnologia',
      desc: 'Responsável pelo desenvolvimento tecnológico, pela programação e pela implementação: site, painel administrativo e sistemas da Verité.',
      tags: ['Desenvolvimento tecnológico', 'Programação', 'Implementação'] }
  ];
  function renderEquipe(){
    var root = $('equipe-content'); if(!root) return;
    clear(root);
    root.appendChild(h('p', { class: 'team-intro', text: 'A Verité é construída em colaboração: uma pessoa que fundou a marca e decide, e duas inteligências artificiais com papéis diferentes. O plano estratégico para 2027 foi elaborado pelo ChatGPT; Arthur leva as ideias de uma IA para a outra e decide o que entra.' }));
    var grid = h('div', { class: 'team-grid' });
    TEAM.forEach(function(p){
      var d = state.data, tTotal = null, tDone = null, nDec = null;
      if(d){
        var mine = d.tasks.filter(function(t){ return t.owner === p.id; });
        tTotal = mine.length; tDone = mine.filter(function(t){ return t.status === 'concluida'; }).length;
        nDec = d.decisions.filter(function(x){ return x.decidedBy === p.id; }).length;
      }
      grid.appendChild(h('article', { class: 'team-card' + (p.founder ? ' is-founder' : ''), attrs: { 'aria-label': p.name } },
        h('div', { class: 'team-avatar', text: p.initials, attrs: { 'aria-hidden': 'true' } }),
        h('div', null, h('div', { class: 'team-name', text: p.name }), h('div', { class: 'team-role', text: p.role })),
        h('p', { class: 'team-desc', text: p.desc }),
        h('div', { class: 'team-tags' }, p.tags.map(function(t){ return h('span', { text: t }); })),
        h('div', { class: 'team-stats' },
          h('div', { class: 'team-stat' }, h('b', { text: tTotal === null ? '—' : String(tTotal) }), h('span', { text: 'Tarefas' })),
          h('div', { class: 'team-stat' }, h('b', { text: tDone === null ? '—' : String(tDone) }), h('span', { text: 'Concluídas' })),
          h('div', { class: 'team-stat' }, h('b', { text: nDec === null ? '—' : String(nDec) }), h('span', { text: 'Decisões' })))));
    });
    root.appendChild(grid);
    root.appendChild(h('section', { class: 'team-flow' },
      h('h2', { text: 'Como a colaboração funciona' }),
      h('ol', { class: 'team-steps' },
        h('li', null, h('b', { text: 'ChatGPT planeja' }), 'Elabora a estratégia, o marketing e o plano de ' + YEAR + '.'),
        h('li', null, h('b', { text: 'Arthur decide' }), 'Recebe o plano, escolhe o que fazer e registra a decisão.'),
        h('li', null, h('b', { text: 'Claude implementa' }), 'Transforma o que foi decidido em site, painel e sistemas.'),
        h('li', null, h('b', { text: 'Todos acompanham' }), 'O progresso e o histórico ficam no Planejamento ' + YEAR + '.'))));
    root.appendChild(h('div', { class: 'plan-actions' },
      h('button', { type: 'button', class: 'btn-primary', text: 'Abrir o Planejamento ' + YEAR, on: { click: function(){ window.location.hash = 'planejamento'; } } })));
  }

  /* ============================ Ligações ============================ */
  Array.prototype.forEach.call(document.querySelectorAll('#plan-tabs .tab-btn'), function(b){
    b.addEventListener('click', function(){ var t = b.getAttribute('data-plan-tab'); if(t !== 'calendario' || state.tab === 'calendario') state.monthOpen = null; setTab(b.getAttribute('data-plan-tab')); });
  });
  $('plan-refresh-btn').addEventListener('click', function(){ load().then(function(){ if(state.tab === 'historico') loadHistory(false); }); });
  $('plan-import-btn').addEventListener('click', openImport);
  $('plan-modal-form').addEventListener('submit', submitForm);
  $('plan-modal-cancel').addEventListener('click', closeForm);
  $('plan-import-cancel').addEventListener('click', closeImport);
  $('plan-import-go').addEventListener('click', runImport);
  $('plan-import-copy').addEventListener('click', function(){
    var text = importInstructions(), ok = $('plan-import-copied');
    function done(){ ok.textContent = 'Copiado. Cole no ChatGPT junto com o PDF do plano.'; ok.hidden = false; }
    if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(text).then(done).catch(function(){ $('plan-import-text').value = text; ok.textContent = 'Não foi possível copiar sozinho: o texto está na caixa abaixo, copie de lá.'; ok.hidden = false; }); }
    else { $('plan-import-text').value = text; ok.textContent = 'O texto está na caixa abaixo, copie de lá.'; ok.hidden = false; }
  });
  // fechar ao clicar fora e com Esc; prender o foco dentro do modal aberto
  ['plan-modal', 'plan-import-modal'].forEach(function(id){
    $(id).addEventListener('mousedown', function(e){ if(e.target === $(id)) { if(id === 'plan-modal') closeForm(); else closeImport(); } });
  });
  document.addEventListener('keydown', function(e){
    var open = !$('plan-modal').hidden ? $('plan-modal') : (!$('plan-import-modal').hidden ? $('plan-import-modal') : null);
    if(!open) return;
    if(e.key === 'Escape'){ e.preventDefault(); if(open.id === 'plan-modal') closeForm(); else closeImport(); return; }
    if(e.key === 'Tab'){
      var f = open.querySelectorAll('input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])');
      if(!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    }
  });

  loaders.planejamento = function(){ load().then(function(){ if(state.tab === 'historico') loadHistory(false); }); };
  loaders.equipe = function(){ if(state.loaded) renderEquipe(); load(); };
})();
