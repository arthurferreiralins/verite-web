/* =======================================================================
   PASSAPORTE DO NARIZ — guarda os selos que a pessoa ganha explorando o site.
   - Tudo fica só neste aparelho (localStorage). Nada é enviado, nada vale
     desconto ou prêmio: é uma brincadeira de aprender sobre perfume.
   - Os selos são ganhos por qualquer visitante. Quem abriu o Cofre do
     Colecionador (pôster) vê o aviso na hora e o Passaporte completo em /mestres.
   - Quem ganha um selo avisa o resto da página com o evento "verite:selo"
     (o Vérix comemora). O Cofre redesenha ao ouvir "verite:passaporte".
   - Selos que vêm de outras páginas são detectados aqui:
       home    -> resultado do quiz (#quiz-result deixa de estar hidden)
       guia    -> chegar ao fim do Guia (#guardar entra na tela)
     Os selos de /mestres são pedidos por mestres.js com VeritePassaporte.earn().
   ======================================================================= */
(function () {
  'use strict';
  if (window.VeritePassaporte) return;

  var KEY = 'verite_passaporte';
  var POSTER = 'verite_mestres_poster';

  /* ícones 24x24 (traço). O mesmo desenho serve para a tela e para o cartão (Path2D). */
  var STAMPS = [
    { id: 'guia', name: 'Guia de Fragrâncias', short: 'Guia',
      hint: 'Leia o Guia de Fragrâncias até o fim.',
      icon: 'M3 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H3z M21 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z' },
    { id: 'quiz', name: 'Quiz da Verité', short: 'Quiz',
      hint: 'Faça o quiz da página inicial e veja o seu resultado.',
      icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M9.6 9.4a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.9 M12 17h.01' },
    { id: 'destilador', name: 'Destilador de Avicena', short: 'Destilador',
      hint: 'Ligue o fogo e deixe o frasco encher de água de rosas.',
      icon: 'M12 3c3 4 6 7 6 10.5a6 6 0 0 1-12 0C6 10 9 7 12 3z' },
    { id: 'acorde', name: 'Acorde de Guerlain', short: 'Acorde',
      hint: 'Misture 2 ingredientes naturais e 2 moléculas de laboratório.',
      icon: 'M12 3l9 4.5-9 4.5-9-4.5z M3 12l9 4.5 9-4.5 M3 16.5l9 4.5 9-4.5' },
    { id: 'chipre', name: 'Chipre de Coty', short: 'Chipre',
      hint: 'Monte um chipre: bergamota no topo e musgo ou lábdano no fundo.',
      icon: 'M5 19c0-9 6-14 15-14 0 9-5 15-14 15 M5 19l8-8' },
    { id: 'aldeidos', name: 'Aldeídos de Beaux', short: 'Aldeídos',
      hint: 'Leve os aldeídos a 75% ou mais e veja o aroma virar abstrato.',
      icon: 'M8 12.5a3.5 3.5 0 1 0 .01 0 M16.5 7.5a2.3 2.3 0 1 0 .01 0 M15.5 17a1.7 1.7 0 1 0 .01 0 M9.5 5a1.3 1.3 0 1 0 .01 0' },
    { id: 'mestre', name: 'Qual mestre combina?', short: 'Seu mestre',
      hint: 'Responda às 3 perguntas e descubra o seu mestre.',
      icon: 'M6 21V10a6 6 0 0 1 12 0v11z M9.5 21v-9' },
    { id: 'lenda', name: 'Lenda ou fato?', short: 'Lenda ou fato',
      hint: 'Abra 3 cartões de “Lenda ou fato?” nos mestres.',
      icon: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M16.2 16.2L21 21' }
  ];
  var LEVELS = [
    { min: 0, name: 'Nariz Curioso', line: 'Seu nariz está começando a aprender.' },
    { min: 3, name: 'Nariz Atento', line: 'Seu nariz já reconhece o que importa.' },
    { min: 6, name: 'Nariz de Mestre', line: 'Falta pouco para o título máximo.' },
    { min: 8, name: 'Nariz Verité', line: 'Você explorou tudo. Nariz de verdade.' }
  ];

  var listeners = [];
  var cache = null;

  function read() {
    var o = {};
    try {
      var raw = window.localStorage.getItem(KEY);
      var j = raw ? JSON.parse(raw) : null;
      if (j && typeof j === 'object') {
        STAMPS.forEach(function (s) { var t = +j[s.id]; if (t > 0) o[s.id] = t; });
      }
    } catch (e) { }
    return o;
  }
  function write(o) { try { window.localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } }
  function get() { if (!cache) cache = read(); return cache; }
  function has(id) { return !!get()[id]; }
  function count() { return Object.keys(get()).length; }
  function level(n) {
    var l = LEVELS[0];
    LEVELS.forEach(function (x) { if (n >= x.min) l = x; });
    return l;
  }
  function find(id) { for (var i = 0; i < STAMPS.length; i++) if (STAMPS[i].id === id) return STAMPS[i]; return null; }
  function isPoster() {
    try { return window.localStorage.getItem(POSTER) === '1'; } catch (e) { return false; }
  }

  /* ---------- aviso (só para quem abriu o Cofre) ---------- */
  var toastEl = null, toastT = 0;
  var CSS = '.vp-toast{position:fixed;right:14px;bottom:88px;z-index:460;max-width:min(320px,calc(100vw - 130px));' +
    'padding:11px 14px 12px;border-radius:12px;background:#101012;color:#f1e3bf;border:1px solid rgba(217,189,133,.7);' +
    'box-shadow:0 12px 30px rgba(0,0,0,.5);font:500 13px/1.4 var(--font-sans,Jost,system-ui,sans-serif);' +
    'opacity:0;transform:translateY(10px);pointer-events:none;transition:opacity .25s ease,transform .35s cubic-bezier(.2,1.2,.4,1)}' +
    '.vp-toast.on{opacity:1;transform:none;pointer-events:auto}.vp-toast b{display:block;color:#d9bd85;font-weight:600;letter-spacing:.02em}' +
    '.vp-toast a{color:#f6e7b8;text-underline-offset:3px}@media (prefers-reduced-motion:reduce){.vp-toast{transition:none;transform:none}}' +
    '@media print{.vp-toast{display:none}}';
  function toast(s, n) {
    if (!document.getElementById('vp-css')) {
      var st = document.createElement('style'); st.id = 'vp-css'; st.textContent = CSS; document.head.appendChild(st);
    }
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'vp-toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    var l = level(n);
    toastEl.innerHTML = '';
    var b = document.createElement('b'); b.textContent = '✦ Novo selo: ' + s.name; toastEl.appendChild(b);
    var p = document.createElement('span'); p.textContent = n + ' de ' + STAMPS.length + ' selos · ' + l.name + '. '; toastEl.appendChild(p);
    var a = document.createElement('a');
    a.href = document.getElementById('passaporte') ? '#passaporte' : '/mestres#passaporte';
    a.textContent = 'Ver passaporte'; toastEl.appendChild(a);
    clearTimeout(toastT);
    window.requestAnimationFrame(function () { toastEl.classList.add('on'); });
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 5200);
  }

  function notify(kind, id) {
    listeners.slice().forEach(function (f) { try { f(kind, id); } catch (e) { } });
    try { document.dispatchEvent(new CustomEvent('verite:passaporte', { detail: { kind: kind, id: id } })); } catch (e) { }
  }

  function earn(id) {
    var s = find(id);
    if (!s) return false;
    var o = get();
    if (o[id]) return false;
    o[id] = Date.now();
    write(o);
    try { document.dispatchEvent(new CustomEvent('verite:selo', { detail: { id: id } })); } catch (e) { }
    if (isPoster()) toast(s, count());
    notify('earn', id);
    return true;
  }
  function reset() { cache = {}; try { window.localStorage.removeItem(KEY); } catch (e) { } notify('reset'); }

  window.addEventListener('storage', function (e) { if (e.key === KEY) { cache = null; notify('sync'); } });

  window.VeritePassaporte = {
    stamps: STAMPS, levels: LEVELS,
    get: get, has: has, count: count, level: level, earn: earn, reset: reset,
    onChange: function (f) { if (typeof f === 'function') listeners.push(f); }
  };

  /* ---------- selos que dependem de outras páginas ---------- */
  function boot() {
    /* quiz da home: o resultado aparece quando #quiz-result perde o atributo hidden */
    var qr = document.getElementById('quiz-result');
    if (qr && window.MutationObserver) {
      new MutationObserver(function () { if (!qr.hidden) earn('quiz'); }).observe(qr, { attributes: true, attributeFilter: ['hidden'] });
    }
    /* guia: leu até a última seção */
    var fim = document.getElementById('guardar');
    if (fim && window.IntersectionObserver && !has('guia')) {
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { earn('guia'); io.disconnect(); }
      }, { threshold: 0.25 });
      io.observe(fim);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
