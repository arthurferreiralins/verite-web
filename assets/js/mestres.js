/* =======================================================================
   MESTRES DO PERFUME — interações (mestres-do-perfume.html)
   JS puro, sem dependências. Sem JS a página continua legível (empilhada).
   ======================================================================= */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* Passaporte do Nariz: pede o selo (passaporte.js cuida do resto; sem ele não acontece nada) */
  function P(id) { if (window.VeritePassaporte) window.VeritePassaporte.earn(id); }

  var KEYS = ['avicena', 'guerlain', 'coty', 'beaux'];
  var NAMES = { avicena: 'Avicena', guerlain: 'Aimé Guerlain', coty: 'François Coty', beaux: 'Ernest Beaux' };

  /* ---------- abas genéricas (setas, Home/End, tabindex rotativo) ---------- */
  function tabs(list, onSelect) {
    var btns = $$('[role="tab"]', list);
    function sel(btn, focus, user) {
      btns.forEach(function (b) {
        var on = b === btn;
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
      });
      if (focus) btn.focus();
      onSelect(btn, user !== false);
    }
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { sel(b, false); });
      b.addEventListener('keydown', function (e) {
        var k = e.key, n = -1;
        if (k === 'ArrowRight' || k === 'ArrowDown') n = (i + 1) % btns.length;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') n = (i - 1 + btns.length) % btns.length;
        else if (k === 'Home') n = 0;
        else if (k === 'End') n = btns.length - 1;
        if (n > -1) { e.preventDefault(); sel(btns[n], true); }
      });
    });
    return { select: function (i, focus, user) { sel(btns[i], !!focus, user); }, buttons: btns };
  }

  /* ---------- visor dos mestres ---------- */
  var rail = $('[data-rail]');
  if (!rail) return;
  var stage = $('[data-stage]');
  var panels = $$('.mt-panel', stage);
  var curLabel = $('[data-cur]');
  var railFill = $('.mt-rail-fill', rail);
  var current = 0;

  var mainTabs = tabs(rail, function (btn, user) { show(KEYS.indexOf(btn.getAttribute('data-key')), user); });
  // só as abas dos mestres (as marcas não têm role=tab, então já ficam de fora)

  function show(i, user) {
    if (i < 0) return;
    current = i;
    panels.forEach(function (p, n) {
      var on = n === i;
      p.classList.toggle('is-on', on);
      if (on) p.removeAttribute('hidden'); else p.setAttribute('hidden', '');
    });
    if (curLabel) curLabel.textContent = String(i + 1);
    if (railFill) {
      var pct = i / (KEYS.length - 1) * 100;
      rail.style.setProperty('--p', pct + '%');
    }
    var tabBtn = mainTabs.buttons[i];
    if (tabBtn && tabBtn.scrollIntoView && user) {
      try { tabBtn.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', inline: 'center', block: 'nearest' }); } catch (e) {}
    }
    if (user && history.replaceState) history.replaceState(null, '', '#' + KEYS[i]);
  }
  function go(delta) { mainTabs.select((current + delta + KEYS.length) % KEYS.length, false, true); scrollToStage(); }
  function scrollToStage() {
    var top = rail.getBoundingClientRect().top + window.pageYOffset - 90;
    if (Math.abs(top - window.pageYOffset) > 40 && (rail.getBoundingClientRect().top < 0 || rail.getBoundingClientRect().top > window.innerHeight * .6)) {
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
    }
  }
  var prev = $('[data-prev]'), next = $('[data-next]');
  if (prev) prev.addEventListener('click', function () { go(-1); });
  if (next) next.addEventListener('click', function () { go(1); });

  // deslizar no celular
  var tx = null, ty = null;
  stage.addEventListener('touchstart', function (e) {
    if (e.target.closest('input[type="range"], .mt-chips, .mt-tier')) { tx = null; return; }
    tx = e.touches[0].clientX; ty = e.touches[0].clientY;
  }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    tx = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) go(dx < 0 ? 1 : -1);
  }, { passive: true });

  // abas internas de cada mestre
  panels.forEach(function (p) {
    var list = $('.mt-subtabs', p);
    if (!list) return;
    var subs = $$('.mt-sub', p);
    tabs(list, function (btn) {
      var id = btn.getAttribute('aria-controls');
      subs.forEach(function (s) {
        var on = s.id === id;
        s.classList.toggle('is-on', on);
        if (on) s.removeAttribute('hidden'); else s.setAttribute('hidden', '');
      });
    });
    subs.forEach(function (s, n) { if (n) s.setAttribute('hidden', ''); });
  });
  panels.forEach(function (p, n) { if (n) p.setAttribute('hidden', ''); });

  // marcos da história (1709, 1828)
  var note = $('[data-marknote]');
  var noteDefault = note ? note.textContent : '';
  $$('.mt-mark', rail).forEach(function (m) {
    var tip = $('.mt-tip', m);
    function on() { if (note && tip) { note.innerHTML = '<strong>' + $('.mt-mark-y', m).textContent + '</strong> · ' + tip.innerHTML; } $$('.mt-mark', rail).forEach(function (x) { x.classList.toggle('is-on', x === m); }); }
    function off() { if (note && !m.matches(':focus')) { note.textContent = noteDefault; } m.classList.remove('is-on'); }
    m.addEventListener('mouseenter', on); m.addEventListener('focus', on);
    m.addEventListener('mouseleave', off); m.addEventListener('blur', off);
    m.addEventListener('click', on);
  });

  // link direto (#avicena ...)
  function fromHash() {
    var h = (location.hash || '').replace('#', '');
    var i = KEYS.indexOf(h);
    if (i > -1) { mainTabs.select(i, false, false); show(i, false); }
  }
  window.addEventListener('hashchange', fromHash);
  show(0, false);
  fromHash();

  /* ======================= LABORATÓRIOS ======================= */

  /* --- Avicena: destilador --- */
  (function () {
    var svg = $('.mt-dest'); if (!svg) return;
    var range = $('#mt-heat'), out = $('#mt-heat-out'), stepEl = $('#mt-dest-step'), lvlEl = $('#mt-dest-level');
    var fill = $('.mt-fill', svg), top = $('.mt-fill-top', svg);
    var btnRun = $('[data-dest-run]'), btnReset = $('[data-dest-reset]');
    var level = 0, heat = 0, timer = null, anim = null, full = false;
    var STEPS = [
      [0, '<strong>1.</strong> As rosas esperam na água, ainda frias.'],
      [10, '<strong>2.</strong> O calor começa a subir. A água esquenta e as rosas soltam o perfume.'],
      [35, '<strong>3.</strong> A água ferve e o vapor sobe pelo tubo, levando o aroma das rosas.'],
      [55, '<strong>4.</strong> No tubo frio, o vapor vira gotas de água de rosas e pinga no frasco.']
    ];
    function paint() {
      svg.style.setProperty('--heat', (heat / 100).toFixed(3));
      out.textContent = Math.round(heat) + '%';
      range.value = Math.round(heat);
      var flow = heat >= 55 && !full;
      svg.classList.toggle('is-flow', flow);
      var txt = STEPS[0][1];
      STEPS.forEach(function (s) { if (heat >= s[0]) txt = s[1]; });
      if (full) txt = '<strong>✓</strong> Frasco cheio! É assim que a água de rosas é capturada.';
      stepEl.innerHTML = txt;
      var h = 64 * level;
      fill.setAttribute('height', h.toFixed(1)); fill.setAttribute('y', (282 - h).toFixed(1));
      top.setAttribute('y', (282 - h).toFixed(1)); top.setAttribute('opacity', level > .12 ? '.9' : '0');
      lvlEl.textContent = Math.round(level * 100) + '%';
      if (flow && !timer) timer = setInterval(tick, 250);
      if (!flow && timer) { clearInterval(timer); timer = null; }
    }
    function tick() {
      level = Math.min(1, level + ((heat - 50) / 50) * 0.02);
      if (level >= 1) { full = true; P('destilador'); }
      paint();
    }
    function animateTo(target, ms) {
      if (anim) { cancelAnimationFrame(anim); anim = null; }
      if (reduce) { heat = target; paint(); syncBtn(); return; }
      var start = heat, t0 = null;
      (function step(ts) {
        if (t0 === null) t0 = ts;
        var k = Math.min(1, (ts - t0) / ms);
        heat = start + (target - start) * k; paint();
        if (k < 1) anim = requestAnimationFrame(step); else { anim = null; syncBtn(); }
      })(performance.now());
    }
    function syncBtn() { btnRun.textContent = heat > 5 ? 'Apagar o fogo' : 'Ligar o fogo'; }
    range.addEventListener('input', function () { if (anim) { cancelAnimationFrame(anim); anim = null; } heat = +range.value; paint(); syncBtn(); });
    btnRun.addEventListener('click', function () { animateTo(heat > 5 ? 0 : 100, heat > 5 ? 1400 : 3600); btnRun.textContent = heat > 5 ? 'Ligar o fogo' : 'Apagar o fogo'; });
    btnReset.addEventListener('click', function () { level = 0; full = false; paint(); });
    paint();
  })();

  /* --- Guerlain: acorde --- */
  (function () {
    var wrap = $('.mt-lab-acorde'); if (!wrap) return;
    var chips = $$('.mt-chip', wrap), layers = $('.mt-layers', wrap), res = $('.mt-result', wrap);
    var bn = $('.mt-balance .n', wrap), bs = $('.mt-balance .s', wrap), cn = $('[data-n]', wrap), cs = $('[data-s]', wrap);
    var NS = 'http://www.w3.org/2000/svg', BOTTOM = 216, H = 21;
    chips.forEach(function (c) { c.style.setProperty('--c', c.getAttribute('data-color')); c.addEventListener('click', function () {
      c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); render(); }); });
    function render() {
      var sel = chips.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; });
      while (layers.firstChild) layers.removeChild(layers.firstChild);
      sel.forEach(function (c, i) {
        var r = document.createElementNS(NS, 'rect');
        r.setAttribute('x', 20); r.setAttribute('width', 140); r.setAttribute('height', H + 1);
        r.setAttribute('y', BOTTOM - (i + 1) * H); r.setAttribute('fill', c.getAttribute('data-color'));
        r.setAttribute('opacity', '.92'); layers.appendChild(r);
      });
      var n = sel.filter(function (c) { return c.getAttribute('data-kind') === 'n'; }).length;
      var s = sel.length - n;
      cn.textContent = n; cs.textContent = s;
      if (n >= 2 && s >= 2) P('acorde');
      var tot = n + s || 1;
      bn.style.width = (n / tot * 100) + '%'; bs.style.width = (s / tot * 100) + '%';
      if (!sel.length) { bn.style.width = '50%'; bs.style.width = '50%'; }
      var t;
      if (!sel.length) t = 'Toque em um ingrediente para começar.';
      else if (n && !s) t = 'Só natureza: lindo, mas é o jeito de fazer perfume de antes de 1889. Falta o toque do laboratório.';
      else if (s && !n) t = 'Só ciência: uma molécula sozinha cheira a pouco. O truque é misturar com a natureza.';
      else if (n >= 2 && s >= 2) t = 'Receita de mestre: dois ou mais naturais para o frescor e duas moléculas para o calor. É o espírito do Jicky!';
      else t = 'Natureza + ciência na mesma mistura: é exatamente a ideia que Aimé Guerlain levou ao Jicky.';
      res.textContent = t;
    }
    $('[data-acorde-reset]', wrap).addEventListener('click', function () { chips.forEach(function (c) { c.setAttribute('aria-pressed', 'false'); }); render(); });
    render();
  })();

  /* --- Coty: chipre --- */
  (function () {
    var wrap = $('.mt-lab-chipre'); if (!wrap) return;
    var tri = $('.mt-tri', wrap), res = $('.mt-result', wrap);
    function val(n) { var c = $('input[name="' + n + '"]:checked', wrap); return c ? c.value : null; }
    var TOPC = { bergamota: '#e6d36b', limao: '#f2e45a', neroli: '#f4c978' };
    var MIDC = { jasmim: '#f0e2c4', rosa: '#d98aa1', ylang: '#e8c15a' };
    var BASEC = { musgo: '#5f6b3a', labdano: '#6b4a2a', baunilha: '#d9b87a' };
    function render() {
      var t = val('chy-top'), m = val('chy-mid'), b = val('chy-base');
      tri.classList.toggle('has-top', !!t); tri.classList.toggle('has-mid', !!m); tri.classList.toggle('has-base', !!b);
      if (t) $('.t1', tri).style.fill = TOPC[t]; if (m) $('.t2', tri).style.fill = MIDC[m]; if (b) $('.t3', tri).style.fill = BASEC[b];
      var chy = t === 'bergamota' && (b === 'musgo' || b === 'labdano');
      tri.classList.toggle('is-chypre', !!(t && m && b && chy));
      if (!t || !m || !b) { res.textContent = 'Escolha um ingrediente em cada andar.'; return; }
      if (chy) P('chipre');
      if (chy) res.textContent = 'Isso é um chipre! Frescor de bergamota por cima e um fundo escuro de ' + (b === 'musgo' ? 'musgo de carvalho' : 'resina') + ': o desenho que Coty popularizou com o Chypre.';
      else if (b === 'baunilha') res.textContent = 'Um perfume doce e envolvente, de fundo baunilhado. Bonito, mas não é um chipre. Para o chipre clássico, tente bergamota no topo e musgo de carvalho ou lábdano no fundo.';
      else res.textContent = 'Fica leve e luminoso, mas ainda não é um chipre. Para chegar lá, tente bergamota no topo e musgo de carvalho ou lábdano no fundo.';
    }
    $$('input[type="radio"]', wrap).forEach(function (i) { i.addEventListener('change', render); });
    render();
  })();

  /* --- Beaux: aldeídos --- */
  (function () {
    var wrap = $('.mt-lab-aldeido'); if (!wrap) return;
    var range = $('#mt-ald'), out = $('#mt-ald-out'), nameEl = $('#mt-ald-name'), res = $('#mt-ald-res');
    var g = $('.mt-fizz-bubbles', wrap), NS = 'http://www.w3.org/2000/svg', N = 30, bub = [];
    for (var i = 0; i < N; i++) {
      var c = document.createElementNS(NS, 'circle');
      var r = 1.6 + Math.random() * 3.2;
      c.setAttribute('cx', (72 + Math.random() * 56).toFixed(1)); c.setAttribute('cy', (150 + Math.random() * 40).toFixed(1)); c.setAttribute('r', r.toFixed(1));
      c.style.setProperty('--d', (2.2 + Math.random() * 2.6).toFixed(2) + 's'); c.style.setProperty('--l', (-Math.random() * 4).toFixed(2) + 's');
      g.appendChild(c); bub.push(c);
    }
    var LEVELS = [
      [0, 'Floral clássico', 'Cheira a buquê de flores, como rosa e jasmim. É bonito e conhecido, o perfume do jeito de antes.'],
      [20, 'Floral com brilho', 'Um toque de luz: as flores parecem mais claras e limpas, como se alguém abrisse a janela.'],
      [45, 'Efervescente', 'Brilho de champanhe e de roupa limpa. As flores já ficam em segundo plano.'],
      [75, 'Abstrato: o jeito Nº 5', 'Já não dá para dizer &ldquo;cheira a rosa&rdquo;. É um aroma que parece uma ideia, e foi essa a virada de Beaux.']
    ];
    function render() {
      var v = +range.value; out.textContent = v + '%';
      var lv = LEVELS[0]; LEVELS.forEach(function (l) { if (v >= l[0]) lv = l; });
      nameEl.textContent = lv[1]; res.innerHTML = lv[2];
      if (v >= 75) P('aldeidos');
      var show = Math.round(v / 100 * N);
      bub.forEach(function (c, i) { c.style.display = i < show ? '' : 'none'; });
    }
    range.addEventListener('input', render); render();
  })();

  /* ======================= QUIZ ======================= */
  (function () {
    var box = $('[data-quiz]'); if (!box) return;
    var qbox = $('[data-qbox]', box), resBox = $('[data-res]', box), bar = $('.mt-quiz-progress', box);
    var Q = [
      ['Qual cheiro faz você sorrir?', [['Rosas e flores', 'avicena'], ['Baunilha e doces', 'guerlain'], ['Madeira e musgo, cheiro de mata', 'coty'], ['Roupa limpa e champanhe', 'beaux']]],
      ['Como você descreveria seu estilo?', [['Clássico e cheio de história', 'avicena'], ['Romântico e cheio de ideias', 'guerlain'], ['Ousado: gosto de ser notado', 'coty'], ['Moderno e minimalista', 'beaux']]],
      ['O que mais importa num perfume?', [['Ser puro e natural', 'avicena'], ['Misturar o antigo com o novo', 'guerlain'], ['Deixar presença por onde passa', 'coty'], ['Ser diferente de tudo', 'beaux']]]
    ];
    var R = {
      avicena: 'Curioso e raiz, você gosta do que é puro e vem da natureza. Combina com florais de rosa e com tudo o que tem história para contar.',
      guerlain: 'Romântico e inventivo, você ama misturar natureza e ciência. Combina com perfumes doces, cremosos e cheios de calor.',
      coty: 'Ousado e visionário, você gosta de estilo e de deixar presença. Combina com perfumes marcantes, de fundo profundo e elegante.',
      beaux: 'Moderno e minimalista, você aprecia o que é diferente e brilhante. Combina com perfumes limpos, luminosos e abstratos.'
    };
    var step = 0, ans = [];
    function ask() {
      resBox.hidden = true; qbox.hidden = false; bar.style.display = '';
      bar.style.setProperty('--qp', (step / Q.length * 100) + '%');
      var q = Q[step];
      qbox.innerHTML = '<p class="mt-qn">Pergunta ' + (step + 1) + ' de ' + Q.length + '</p><h3 class="mt-qt">' + q[0] + '</h3><div class="mt-qopts"></div>';
      var opts = $('.mt-qopts', qbox);
      q[1].forEach(function (o) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'mt-qopt'; b.textContent = o[0];
        b.addEventListener('click', function () { ans.push(o[1]); step++; if (step < Q.length) ask(); else done(); });
        opts.appendChild(b);
      });
    }
    function done() {
      var c = {}; ans.forEach(function (k) { c[k] = (c[k] || 0) + 1; });
      var best = ans[0]; KEYS.forEach(function (k) { if ((c[k] || 0) > (c[best] || 0)) best = k; });
      bar.style.setProperty('--qp', '100%');
      P('mestre');
      qbox.hidden = true; resBox.hidden = false;
      resBox.innerHTML = '<div class="mt-res-arch"><img src="assets/img/mestres/' + best + '.webp" width="552" height="860" alt="Retrato de ' + NAMES[best] + '"/></div>' +
        '<p class="mt-qn">Seu mestre é</p><h3 class="mt-res-t">Você é um <em>' + NAMES[best] + '</em></h3><p class="mt-res-p">' + R[best] + '</p>' +
        '<div class="mt-res-btns"><button type="button" class="mt-btn" data-go="' + best + '">Conhecer ' + NAMES[best].split(' ').pop() + '</button><a class="btn" href="produtos.html?categoria=perfumes">Ver os perfumes</a><button type="button" class="mt-btn mt-btn-ghost" data-again>Refazer</button></div>';
      $('[data-go]', resBox).addEventListener('click', function () {
        mainTabs.select(KEYS.indexOf(best), false, true);
        var t = $('#mestres-linha'); window.scrollTo({ top: t.getBoundingClientRect().top + window.pageYOffset - 60, behavior: reduce ? 'auto' : 'smooth' });
      });
      $('[data-again]', resBox).addEventListener('click', function () { step = 0; ans = []; ask(); });
    }
    ask();
  })();

  /* ======================= LENDA OU FATO? (selo do passaporte) =======================
     Abrir 3 cartões de qualquer aba "Lenda ou fato?". Os Bastidores do cofre não contam. */
  (function () {
    var opened = [];
    document.addEventListener('toggle', function (e) {
      var d = e.target;
      if (!d || !d.open || !d.classList || !d.classList.contains('mt-fact')) return;
      if (!d.closest('[id^="sp-"][id$="-d"]')) return;
      if (opened.indexOf(d) < 0) opened.push(d);
      if (opened.length >= 3) P('lenda');
    }, true);
  })();

  /* ======================= COMPARTILHAR ======================= */
  (function () {
    var b = $('[data-share]'), msg = $('[data-share-msg]'); if (!b) return;
    function say(t) { msg.textContent = t; msg.hidden = false; setTimeout(function () { msg.hidden = true; }, 4000); }
    b.addEventListener('click', function () {
      var data = { title: 'Mestres do Perfume | Verité', text: 'Quatro mentes que reinventaram o perfume. Veja e brinque!', url: location.origin + location.pathname };
      if (navigator.share) { navigator.share(data).catch(function () {}); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(data.url).then(function () { say('Link copiado!'); }, function () { say(data.url); }); }
      else say(data.url);
    });
  })();
})();

/* =======================================================================
   EDIÇÃO COLECIONADOR — quem escaneia o pôster (?poster=1) abre o cofre
   - Todo o resto da página é livre para qualquer pessoa.
   - O desbloqueio fica só neste aparelho (localStorage) e não vale prêmio:
     é um extra de conteúdo. Qualquer um que tenha o link com ?poster=1 abre.
   ======================================================================= */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var vault = $('[data-vault]');
  if (!vault) return;
  var KEY = 'verite_mestres_poster';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var param = /[?&]poster=1(&|$)/.test(location.search);
  var stored = false;
  try { stored = localStorage.getItem(KEY) === '1'; } catch (e) {}
  if (param) { try { localStorage.setItem(KEY, '1'); } catch (e) {} }
  var inited = false;
  var pickVault = null;                       // troca a aba dos Bastidores (definida em setup)
  var VK = ['avicena', 'guerlain', 'coty', 'beaux'];
  var frState = { ml: 50, level: 1 };         // Meu Frasco -> frasco 3D (tamanho e quanto ainda resta)

  function apply(on) {
    $$('[data-poster-only]').forEach(function (n) { n.hidden = !on; });
    $$('[data-public-only]').forEach(function (n) { n.hidden = on; });
    document.documentElement.classList.toggle('mt-poster', on);
    if (on && !inited) { inited = true; setup(); }
  }

  /* link direto para uma ferramenta do Cofre (#passaporte, #meu-frasco): enquanto a página assenta, a rolagem
     fica instantânea. Com o `scroll-behavior:smooth` do html, a rolagem suave do próprio navegador brigava com a
     nossa e, uma a cada duas vezes, a página ia parar no rodapé. */
  var jump = (location.hash === '#passaporte' || location.hash === '#meu-frasco') && (param || stored);
  if (jump) document.documentElement.style.scrollBehavior = 'auto';

  apply(param || stored);
  if (param && !stored) vault.classList.add('is-fresh');       // primeira vez neste aparelho: cadeado abre

  var relock = $('[data-vault-relock]');
  if (relock) relock.addEventListener('click', function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    if (history.replaceState) history.replaceState(null, '', location.pathname + location.hash);
    vault.classList.remove('is-fresh');
    apply(false);
    var t = $('#cofre'); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.pageYOffset - 80, behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ---------- "Ver a história secreta" de cada mestre ----------
     Aberto: o botão leva aos Bastidores daquele mestre. Trancado: o botão abre
     a câmera (escanear.js), que, ao reconhecer o pôster, volta aqui com
     #cofre-<mestre> e a gente cai direto na aba certa. */
  function goVault(key) {
    var i = VK.indexOf(key);
    if (i < 0 || !pickVault) return;
    pickVault(i);
    var t = $('.mt-vtabs');
    if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.pageYOffset - 110, behavior: reduce ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-cofre-go]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    goVault(a.getAttribute('data-cofre-go'));
  });
  var hashM = /^#cofre-(avicena|guerlain|coty|beaux)$/.exec(location.hash || '');
  if (hashM && (param || stored)) {
    var irAoCofre = function () { goVault(hashM[1]); };
    if (document.readyState === 'complete') irAoCofre(); else window.addEventListener('load', irAoCofre);
  }

  if (jump) {
    var mexeu = false;                                           // se a pessoa já rolou, não puxamos a página de volta
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) {
      window.addEventListener(ev, function () { mexeu = true; }, { passive: true, once: true });
    });
    var irAoPassaporte = function () {
      var t = $(location.hash);
      if (t && !mexeu) window.scrollTo({ top: t.getBoundingClientRect().top + window.pageYOffset - 90, behavior: 'auto' });
    };
    var assentou = function () {
      irAoPassaporte();
      setTimeout(irAoPassaporte, 500);                           // fontes e imagens ainda mexem uns pixels na altura
      setTimeout(function () { irAoPassaporte(); document.documentElement.style.scrollBehavior = ''; }, 1500);
    };
    if (document.readyState === 'complete') assentou(); else window.addEventListener('load', assentou);
  }

  /* ---------- montagem do cofre aberto ---------- */
  function setup() {
    /* abas dos bastidores */
    var vt = $('.mt-vtabs');
    if (vt) {
      var btns = $$('[role="tab"]', vt), panels = $$('.mt-vpanel');
      var pick = function (i, focus) {
        btns.forEach(function (b, n) { b.setAttribute('aria-selected', n === i ? 'true' : 'false'); b.tabIndex = n === i ? 0 : -1; });
        panels.forEach(function (p, n) { p.hidden = n !== i; p.classList.toggle('is-on', n === i); });
        if (focus) btns[i].focus();
      };
      pickVault = pick;
      btns.forEach(function (b, i) {
        b.addEventListener('click', function () { pick(i); });
        b.addEventListener('keydown', function (e) {
          var n = -1;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % btns.length;
          else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + btns.length) % btns.length;
          else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = btns.length - 1;
          if (n > -1) { e.preventDefault(); pick(n, true); }
        });
      });
    }
    signature();
    passport();
    frasco();
    frasco3d();
    wallpapers();
  }

  /* ---------- Passaporte do Nariz: selos + cartão "Nariz Verité" ----------
     Os selos vêm de passaporte.js (localStorage, só neste aparelho). Aqui a gente
     mostra os 8 selos, o nível e desenha o cartão em canvas para baixar/compartilhar. */
  function passport() {
    var VP = window.VeritePassaporte, box = $('[data-pp]');
    if (!VP || !box) return;
    var grid = $('[data-pp-grid]', box), lvEl = $('[data-pp-level]', box), cnt = $('[data-pp-count]', box), bar = $('[data-pp-bar]', box);
    var canvas = $('[data-pp-canvas]', box), ctx = canvas.getContext('2d');
    var nameIn = $('[data-pp-name]', box), msgEl = $('[data-pp-msg]', box), resetB = $('[data-pp-reset]', box);
    var sayEl = $('[data-pp-say-t]', box);
    var NS = 'http://www.w3.org/2000/svg', total = VP.stamps.length, tiles = {}, emblem = null, vx = null;

    VP.stamps.forEach(function (s) {
      var li = document.createElement('li'); li.className = 'mt-stamp';
      var ico = document.createElement('span'); ico.className = 'mt-stamp-ico'; ico.setAttribute('aria-hidden', 'true');
      var svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '1.7'); svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round');
      var path = document.createElementNS(NS, 'path'); path.setAttribute('d', s.icon); svg.appendChild(path); ico.appendChild(svg);
      var nm = document.createElement('strong'); nm.textContent = s.name;
      var st = document.createElement('span'); st.className = 'mt-stamp-s';
      li.appendChild(ico); li.appendChild(nm); li.appendChild(st);
      grid.appendChild(li); tiles[s.id] = { li: li, st: st };
    });

    function fmt(t) { try { return new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); } catch (e) { return ''; } }
    function spaced(text, cx, y, sp) {
      var chars = text.split(''), w = -sp, x;
      chars.forEach(function (ch) { w += ctx.measureText(ch).width + sp; });
      x = cx - w / 2; ctx.textAlign = 'left';
      chars.forEach(function (ch) { ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + sp; });
    }

    function wrapText(text, maxW) {
      var words = text.split(' '), lines = [], cur = '';
      words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
      if (cur) lines.push(cur); return lines;
    }
    /* o que o Vérix diz no balão: mostra o próximo selo que falta e a dica de como ganhar */
    function vxSay(n, got) {
      if (n >= total) return 'Nariz Verité! Você explorou tudo. ✦';
      var next = null;
      VP.stamps.some(function (s) { if (!got[s.id]) { next = s; return true; } return false; });
      if (n === 0) return 'Oi! Eu sou o Vérix. Vamos ganhar o primeiro selo? ' + next.hint;
      var f = total - n;
      return 'Boa! ' + (f === 1 ? 'Falta 1' : 'Faltam ' + f) + '. Próximo: “' + next.name + '”. ' + next.hint;
    }

    function draw() {
      var W = canvas.width, H = canvas.height, got = VP.get(), n = VP.count(), lv = VP.level(n);
      var name = (nameIn.value || '').trim() || 'Colecionador';
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0a0908'; ctx.fillRect(0, 0, W, H);
      var g = ctx.createRadialGradient(W / 2, 760, 40, W / 2, 760, 900);
      g.addColorStop(0, 'rgba(160,104,44,.45)'); g.addColorStop(1, 'rgba(160,104,44,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var g2 = ctx.createRadialGradient(W / 2, 0, 20, W / 2, 0, 560);
      g2.addColorStop(0, 'rgba(236,196,120,.28)'); g2.addColorStop(1, 'rgba(236,196,120,0)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
      var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      for (var i = 0; i < 90; i++) {
        ctx.fillStyle = 'rgba(240,206,140,' + (0.1 + rnd() * 0.3).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, 0.8 + rnd() * 2.2, 0, 6.2832); ctx.fill();
      }
      ctx.strokeStyle = '#8a6a37'; ctx.lineWidth = 2; ctx.strokeRect(36, 36, W - 72, H - 72);
      ctx.strokeStyle = 'rgba(177,138,79,.35)'; ctx.lineWidth = 1.5; ctx.strokeRect(50, 50, W - 100, H - 100);
      [[36, 36], [W - 36, 36], [36, H - 36], [W - 36, H - 36]].forEach(function (p) {
        ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#0a0908'; ctx.strokeStyle = '#b18a4f'; ctx.lineWidth = 2;
        ctx.fillRect(-9, -9, 18, 18); ctx.strokeRect(-9, -9, 18, 18); ctx.restore();
      });
      if (emblem) { var eh = 92, ew = eh * emblem.width / emblem.height; ctx.drawImage(emblem, W / 2 - ew / 2, 84, ew, eh); }
      ctx.fillStyle = '#b18a4f'; ctx.font = '400 21px Jost, sans-serif'; spaced('PASSAPORTE DO NARIZ', W / 2, 232, 9);
      // nome
      var size = 112; ctx.fillStyle = '#f4ecda';
      do { ctx.font = '600 ' + size + 'px "Cormorant Garamond", Georgia, serif'; size -= 4; } while (ctx.measureText(name).width > 860 && size > 40);
      ctx.textAlign = 'center'; ctx.fillText(name, W / 2, 346);
      ctx.fillStyle = '#d9bd85'; ctx.font = 'italic 500 50px "Cormorant Garamond", Georgia, serif'; ctx.fillText(lv.name, W / 2, 420);
      var lg = ctx.createLinearGradient(W / 2 - 220, 0, W / 2 + 220, 0);
      lg.addColorStop(0, 'rgba(177,138,79,0)'); lg.addColorStop(.5, '#d9bd85'); lg.addColorStop(1, 'rgba(177,138,79,0)');
      ctx.fillStyle = lg; ctx.fillRect(W / 2 - 220, 458, 440, 2);
      ctx.save(); ctx.translate(W / 2, 459); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#d9bd85'; ctx.fillRect(-6, -6, 12, 12); ctx.restore();
      ctx.fillStyle = '#e6ddc8'; ctx.font = '400 26px Jost, sans-serif'; ctx.fillText(n + ' de ' + total + ' selos', W / 2, 514);
      // selos: 4 colunas x 2 linhas
      var cols = 4, cw = 224, x0 = (W - cols * cw) / 2, sc = 3.4;
      VP.stamps.forEach(function (s, k) {
        var cx = x0 + (k % cols) * cw + cw / 2, cy = 628 + Math.floor(k / cols) * 250, on = !!got[s.id];
        ctx.save();
        if (on) {
          var gr = ctx.createLinearGradient(cx - 72, cy - 72, cx + 72, cy + 72);
          gr.addColorStop(0, '#f3dca3'); gr.addColorStop(.5, '#b18a4f'); gr.addColorStop(1, '#8a6a37');
          ctx.shadowColor = 'rgba(217,189,133,.45)'; ctx.shadowBlur = 26;
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, 72, 0, 6.2832); ctx.fill(); ctx.shadowBlur = 0;
          ctx.strokeStyle = 'rgba(255,240,200,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 61, 0, 6.2832); ctx.stroke();
          ctx.strokeStyle = '#1a1408';
        } else {
          ctx.setLineDash([7, 9]); ctx.strokeStyle = 'rgba(177,138,79,.5)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(cx, cy, 70, 0, 6.2832); ctx.stroke(); ctx.setLineDash([]);
          ctx.strokeStyle = 'rgba(217,189,133,.3)';
        }
        ctx.translate(cx - 12 * sc, cy - 12 * sc); ctx.scale(sc, sc);
        ctx.lineWidth = 1.7; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(new Path2D(s.icon));
        ctx.restore();
        ctx.textAlign = 'center'; ctx.fillStyle = on ? '#e6ddc8' : '#756e5d'; ctx.font = '400 23px Jost, sans-serif';
        ctx.fillText(s.short, cx, cy + 112);
      });
      // Vérix (busto) à esquerda e a frase do nível à direita
      if (vx) { var vw = 360, vh = vw * vx.height / vx.width; ctx.drawImage(vx, 56, 1262 - vh, vw, vh); }
      ctx.fillStyle = '#e9dfc7'; ctx.font = 'italic 500 40px "Cormorant Garamond", Georgia, serif'; ctx.textAlign = 'left';
      wrapText(lv.line, 560).slice(0, 3).forEach(function (ln, j) { ctx.fillText(ln, 430, 1100 + j * 48); });
      ctx.fillStyle = '#8f8772'; ctx.font = '300 19px Jost, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Brincadeira da Verité. Não vale desconto nem prêmio.', W / 2 + 120, 1246);
      ctx.fillStyle = '#d9bd85'; ctx.font = '600 30px "Cormorant Garamond", Georgia, serif'; ctx.fillText('veriteperfumes.com.br/mestres', W / 2, 1288);
    }

    function refresh() {
      var got = VP.get(), n = VP.count(), lv = VP.level(n);
      VP.stamps.forEach(function (s) {
        var t = tiles[s.id], on = !!got[s.id];
        t.li.classList.toggle('is-on', on);
        t.st.textContent = on ? 'Conquistado em ' + fmt(got[s.id]) : 'Como ganhar: ' + s.hint;
      });
      lvEl.textContent = lv.name; cnt.textContent = n + ' de ' + total + ' selos';
      var sayNow = vxSay(n, got); if (sayEl && sayEl.textContent !== sayNow) sayEl.textContent = sayNow;
      bar.style.setProperty('--p', (n / total * 100) + '%'); bar.setAttribute('aria-valuenow', String(n));
      draw();
    }

    VP.onChange(function (kind, id) {
      refresh();
      if (kind === 'earn' && tiles[id]) {
        var li = tiles[id].li; li.classList.add('is-new');
        setTimeout(function () { li.classList.remove('is-new'); }, 1600);
      }
    });

    var fontsOk = document.fonts && document.fonts.load ? Promise.all([
      document.fonts.load('600 40px "Cormorant Garamond"'), document.fonts.load('italic 500 40px "Cormorant Garamond"'),
      document.fonts.load('400 20px Jost'), document.fonts.load('300 20px Jost')
    ]).catch(function () {}) : Promise.resolve();
    var im = new Image(); im.onload = function () { emblem = im; fontsOk.then(draw); }; im.src = 'assets/img/verite-emblem.webp';
    var vim = new Image(); vim.onload = function () { vx = vim; fontsOk.then(draw); }; vim.src = 'assets/img/verix-busto.webp';
    fontsOk.then(draw);
    refresh();
    nameIn.addEventListener('input', draw);

    function say(t) { msgEl.textContent = t; msgEl.hidden = false; clearTimeout(say.t); say.t = setTimeout(function () { msgEl.hidden = true; }, 4500); }
    function slug() { return ((nameIn.value || 'colecionador').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) || 'colecionador'; }
    function blob(cb) { draw(); canvas.toBlob(cb, 'image/png'); }
    function save(b) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'nariz-verite-' + slug() + '.png';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }
    $('[data-pp-dl]', box).addEventListener('click', function () { blob(function (b) { if (b) { save(b); say('Cartão baixado! Procure na pasta de downloads.'); } }); });
    $('[data-pp-share]', box).addEventListener('click', function () {
      blob(function (b) {
        if (!b) return;
        var f = new File([b], 'nariz-verite.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [f] })) {
          navigator.share({ files: [f], title: 'Passaporte do Nariz', text: 'Olha o meu Passaporte do Nariz, da Verité!' }).catch(function () {});
        } else { save(b); say('Este aparelho não compartilha imagem direto, então baixei o cartão para você.'); }
      });
    });
    var armed = 0;
    resetB.addEventListener('click', function () {
      if (!armed) {
        resetB.textContent = 'Tem certeza? Toque de novo para zerar';
        armed = setTimeout(function () { armed = 0; resetB.textContent = 'Zerar os selos deste aparelho'; }, 4000);
        return;
      }
      clearTimeout(armed); armed = 0; resetB.textContent = 'Zerar os selos deste aparelho';
      VP.reset(); say('Selos zerados neste aparelho.');
    });
  }

  /* ---------- Meu Frasco: quanto o frasco dura + até quando o perfume fica bom ----------
     Contas simples, sem servidor. Uma borrifada tem de 0,07 a 0,14 ml conforme a válvula
     (guias falam em 350 a 800 borrifadas num frasco de 50 ml); 0,10 ml é o valor típico.
     Depois de aberto, guias de beleza falam em 1,5 a 3 anos. A embalagem sempre manda.
     Os dados ficam em localStorage (só neste aparelho). Os lembretes saem num .ics. */
  function frasco() {
    var box = $('[data-fr]'); if (!box) return;
    var mlIn = $('[data-fr-ml]', box), diaIn = $('[data-fr-dia]', box), diaOut = $('[data-fr-dia-out]', box), dataIn = $('[data-fr-data]', box);
    var big = $('[data-fr-big]', box), sub = $('[data-fr-sub]', box), verdict = $('[data-fr-verdict]', box), dates = $('[data-fr-dates]', box);
    var icsB = $('[data-fr-ics]', box), clearB = $('[data-fr-clear]', box), hint = $('[data-fr-hint]', box), msgEl = $('[data-fr-msg]', box);
    var chips = $$('[data-fr-chip]', box);
    var SK = 'verite_meu_frasco';
    var JET = { min: 0.07, typ: 0.10, max: 0.14 };   // ml por borrifada
    var OPEN_MIN = 18, OPEN_MAX = 36;                // meses depois de aberto (de 1,5 a 3 anos)
    var DAY_M = 30.44;
    var HINT_OFF = 'Escolha a data em que abriu o frasco para baixar os lembretes.';
    var HINT_ON = 'Baixa um arquivo com dois lembretes (1 ano e meio e 3 anos depois de abrir) para o calendário do seu celular.';
    var cur = null, msgT = 0;

    function num(v) { return parseFloat(String(v).replace(',', '.')); }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function parseDate(s) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null;
      var y = +m[1], mo = +m[2] - 1, d = +m[3], dt = new Date(y, mo, d);
      if (dt.getFullYear() !== y || dt.getMonth() !== mo || dt.getDate() !== d || y < 2000 || y > 2100) return null;
      return dt;
    }
    function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
    function addMonths(d, n) {
      var r = new Date(d.getFullYear(), d.getMonth() + n, 1), last = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
      r.setDate(Math.min(d.getDate(), last)); return r;
    }
    function fmtDate(d) { return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }); }
    function fmtDur(days, bare) {
      var pre = bare ? '' : 'cerca de ', n, m, y, r;
      if (days < 45) { n = Math.max(1, Math.round(days)); return pre + n + (n === 1 ? ' dia' : ' dias'); }
      m = days / DAY_M;
      if (m < 24) { n = Math.max(1, Math.round(m)); return pre + n + (n === 1 ? ' mês' : ' meses'); }
      y = Math.floor(m / 12); r = Math.round(m - y * 12);
      if (r === 12) { y += 1; r = 0; }
      return pre + y + (y === 1 ? ' ano' : ' anos') + (r ? ' e ' + r + (r === 1 ? ' mês' : ' meses') : '');
    }
    /* "de 4 a 8 meses" (junta a unidade quando é a mesma) ou "de 7 meses a 1 ano e 2 meses" */
    function range(a, b) {
      var x = fmtDur(a, true), y = fmtDur(b, true), mx = /^(\d+) (dias?|mes(?:es)?|anos?)$/.exec(x), my = /^(\d+) (dias?|mes(?:es)?|anos?)$/.exec(y);
      if (mx && my && mx[2].replace(/s$|es$/, '') === my[2].replace(/s$|es$/, '')) return mx[1] + ' a ' + y;
      return x + ' a ' + y;
    }
    function fmtSprays(n) { return (n >= 100 ? Math.round(n / 10) * 10 : Math.round(n)).toLocaleString('pt-BR'); }
    function say(t) {
      msgEl.textContent = t; msgEl.hidden = false;
      clearTimeout(msgT); msgT = setTimeout(function () { msgEl.hidden = true; }, 6000);
    }
    function li(parts, cls) {
      var el = document.createElement('li'); if (cls) el.className = cls;
      parts.forEach(function (x) {
        if (typeof x === 'string') el.appendChild(document.createTextNode(x));
        else { var b = document.createElement('strong'); b.textContent = x.b; el.appendChild(b); }
      });
      return el;
    }
    function save() {
      try { localStorage.setItem(SK, JSON.stringify({ ml: mlIn.value, dia: diaIn.value, data: dataIn.value })); } catch (e) {}
    }
    function syncChips() {
      var v = num(mlIn.value);
      chips.forEach(function (c) { c.setAttribute('aria-pressed', num(c.getAttribute('data-fr-chip')) === v ? 'true' : 'false'); });
    }

    function calc() {
      var ml = num(mlIn.value), dia = parseInt(diaIn.value, 10) || 1;
      diaOut.textContent = String(dia);
      syncChips();
      dates.textContent = ''; cur = null;
      if (!(ml >= 5 && ml <= 500)) {
        big.textContent = '—'; sub.textContent = 'Digite o tamanho do frasco em ml, de 5 a 500.'; verdict.textContent = '';
        icsB.disabled = true; hint.textContent = HINT_OFF; return;
      }
      var level = 1, sp = { min: ml / JET.max, typ: ml / JET.typ, max: ml / JET.min };
      var d = { min: sp.min / dia, typ: sp.typ / dia, max: sp.max / dia };
      big.textContent = fmtDur(d.typ);
      sub.textContent = 'São cerca de ' + fmtSprays(sp.typ) + ' borrifadas (entre ' + fmtSprays(sp.min) + ' e ' + fmtSprays(sp.max) + ', conforme a válvula). Com ' + dia + (dia === 1 ? ' borrifada' : ' borrifadas') + ' por dia, pode durar de ' + range(d.min, d.max) + '.';
      if (d.typ > OPEN_MAX * DAY_M) verdict.textContent = 'Esse frasco dura mais do que os 3 anos em que um perfume aberto costuma ficar bom. Vale borrifar mais vezes ou escolher um frasco menor da próxima vez.';
      else if (d.typ > OPEN_MIN * DAY_M) verdict.textContent = 'Dura mais de 1 ano e meio. Perto do fim, cheire antes de usar para ver se o perfume mudou.';
      else verdict.textContent = 'Dá para usar o frasco inteiro dentro do tempo em que um perfume aberto costuma ficar bom (de 1 ano e meio a 3 anos).';

      var open = parseDate(dataIn.value);
      if (!open) { icsB.disabled = true; hint.textContent = HINT_OFF; tell(ml, 1); return; }
      var end = addDays(open, Math.round(d.typ)), c18 = addMonths(open, OPEN_MIN), c36 = addMonths(open, OPEN_MAX), now = new Date();
      cur = { open: open, c18: c18, c36: c36 };
      dates.appendChild(li([open > now ? 'Abertura marcada para ' : 'Aberto em ', { b: fmtDate(open) }, '.']));
      dates.appendChild(li(['Deve acabar por volta de ', { b: fmtDate(end) }, '.']));
      var lv = open > now ? 1 : Math.max(0, Math.min(1, 1 - ((now - open) / 86400000) / d.typ));
      level = lv;
      if (open <= now) dates.appendChild(li(lv < 0.03 ? ['Pela conta, o frasco já deveria ter acabado.'] : ['Nível estimado hoje: cerca de ', { b: Math.round(lv * 100) + '%' }, ' do frasco.']));
      dates.appendChild(li(['Confira o cheiro a partir de ', { b: fmtDate(c18) }, '.']));
      dates.appendChild(li(['Se bem guardado, costuma ficar bom até cerca de ', { b: fmtDate(c36) }, '.']));
      if (now > c36) dates.appendChild(li(['Já passou de 3 anos desde que você abriu. ', { b: 'Cheire antes de usar' }, ' e veja se a cor mudou.'], 'mt-fr-warn'));
      else if (now > c18) dates.appendChild(li(['Já passou de 1 ano e meio desde que você abriu. ', { b: 'Cheire antes de usar' }, '.'], 'mt-fr-warn'));
      icsB.disabled = false; hint.textContent = HINT_ON;
      tell(ml, level);
    }
    /* avisa o frasco 3D: tamanho (ml) e quanto ainda resta (0 a 1) */
    function tell(ml, level) {
      frState.ml = ml; frState.level = level;
      try { box.dispatchEvent(new CustomEvent('verite:frasco', { bubbles: true, detail: { ml: ml, level: level } })); } catch (e) {}
    }

    function esc(t) { return String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
    function fold(line) {
      var out = [], i = 0; while (line.length - i > 60) { out.push(line.substr(i, 60)); i += 60; } out.push(line.substr(i));
      return out.join('\r\n ');
    }
    function ymd(d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }
    function buildIcs() {
      var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''), uid = Date.now();
      var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Verite Perfumes//Meu Frasco//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
      [
        [cur.c18, 'Cheire o seu perfume', 'Faz 1 ano e meio que você abriu este frasco. Cheire antes de usar e veja se a cor ou o cheiro mudaram. Vale o que está escrito na embalagem.'],
        [cur.c36, 'Perfume aberto há 3 anos', 'Faz 3 anos que você abriu este frasco. Confira cheiro e cor antes de passar na pele. Se mudou, não use.']
      ].forEach(function (e, i) {
        L.push('BEGIN:VEVENT', 'UID:' + uid + '-' + i + '@veriteperfumes.com.br', 'DTSTAMP:' + stamp,
          'DTSTART;VALUE=DATE:' + ymd(e[0]), 'DTEND;VALUE=DATE:' + ymd(addDays(e[0], 1)),
          fold('SUMMARY:' + esc(e[1])), fold('DESCRIPTION:' + esc(e[2])),
          'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Lembrete', 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT');
      });
      L.push('END:VCALENDAR');
      return L.join('\r\n') + '\r\n';
    }

    /* eventos */
    mlIn.addEventListener('input', calc);
    diaIn.addEventListener('input', calc);
    dataIn.addEventListener('input', calc);
    [mlIn, diaIn, dataIn].forEach(function (el) { el.addEventListener('change', function () { calc(); save(); }); });
    chips.forEach(function (c) {
      c.addEventListener('click', function () { mlIn.value = c.getAttribute('data-fr-chip'); calc(); save(); });
    });
    icsB.addEventListener('click', function () {
      if (!cur) return;
      var blob = new Blob([buildIcs()], { type: 'text/calendar;charset=utf-8' }), url = URL.createObjectURL(blob);
      var a = document.createElement('a'); a.href = url; a.download = 'meu-frasco-verite.ics';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      say('Pronto! Abra o arquivo para colocar os dois lembretes no seu calendário.');
    });
    clearB.addEventListener('click', function () {
      try { localStorage.removeItem(SK); } catch (e) {}
      mlIn.value = '50'; diaIn.value = '3'; dataIn.value = '';
      calc(); say('Dados apagados deste aparelho.');
    });

    /* volta o que foi guardado neste aparelho */
    try {
      var saved = JSON.parse(localStorage.getItem(SK) || 'null');
      if (saved && typeof saved === 'object') {
        if (num(saved.ml) >= 5 && num(saved.ml) <= 500) mlIn.value = String(saved.ml);
        var dd = parseInt(saved.dia, 10); if (dd >= 1 && dd <= 10) diaIn.value = String(dd);
        if (parseDate(saved.data)) dataIn.value = saved.data;
      }
    } catch (e) {}
    calc();
  }

  /* ---------- Frasco 3D (Meu Frasco): carrega o Three.js só quando a seção chega perto da tela ---------- */
  function frasco3d() {
    var root = $('[data-fr3d]'); if (!root) return;
    var view = $('[data-f3-view]', root), statusEl = $('[data-f3-status]', root), hint = $('[data-f3-hint]', root), failEl = $('[data-f3-fail]', root);
    var nameIn = $('[data-f3-name]', root), glitterIn = $('[data-f3-glitter]', root), autoIn = $('[data-f3-auto]', root), msgEl = $('[data-f3-msg]', root);
    var SK3 = 'verite_meu_frasco_3d', api = null, started = false, msgT = 0;
    autoIn.checked = !reduce;

    function radioVal(n) { var c = $('input[name="' + n + '"]:checked', root); return c ? c.value : ''; }
    function setRadio(n, v) { var r = $('input[name="' + n + '"][value="' + v + '"]', root); if (r) r.checked = true; }
    function prefs() { return { design: radioVal('f3-d'), liquid: radioVal('f3-l'), cap: radioVal('f3-c'), glitter: glitterIn.checked, name: nameIn.value, auto: autoIn.checked }; }
    function save() { try { localStorage.setItem(SK3, JSON.stringify(prefs())); } catch (e) {} }
    function say(t) { statusEl.textContent = t; }
    function flash(t) { msgEl.textContent = t; msgEl.hidden = false; clearTimeout(msgT); msgT = setTimeout(function () { msgEl.hidden = true; }, 5000); }
    function hideHint() { hint.classList.add('is-off'); }

    try {
      var sv = JSON.parse(localStorage.getItem(SK3) || 'null');
      if (sv && typeof sv === 'object') {
        if (sv.design) setRadio('f3-d', String(sv.design)); if (sv.liquid) setRadio('f3-l', String(sv.liquid)); if (sv.cap) setRadio('f3-c', String(sv.cap));
        glitterIn.checked = sv.glitter === true; if (typeof sv.auto === 'boolean') autoIn.checked = sv.auto && !reduce;
        if (typeof sv.name === 'string') nameIn.value = sv.name.slice(0, 14);
      }
    } catch (e) {}

    function giveUp() { root.classList.add('is-off'); failEl.hidden = false; statusEl.hidden = true; }
    function loadScript(src) {
      return new Promise(function (ok, no) {
        var s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = no; document.head.appendChild(s);
      });
    }
    function init() {
      api = window.VeriteFrasco3D && window.VeriteFrasco3D.create(view, { reduce: reduce, onStatus: say, onTouch: hideHint });
      if (!api) { giveUp(); return; }
      var p = prefs();
      api.set({ ml: frState.ml, level: frState.level, liquid: p.liquid, cap: p.cap, glitter: p.glitter, name: p.name, auto: p.auto });
      api.set({ design: p.design });
      api.rebuild();
    }
    function start() {
      if (started) return; started = true;
      say('Preparando o frasco em 3D…');
      (window.THREE ? Promise.resolve() : loadScript('assets/js/vendor/three.min.js'))
        .then(function () { return window.VeriteFrasco3D ? null : loadScript('assets/js/frasco3d.js'); })
        .then(function () { return document.fonts && document.fonts.ready ? document.fonts.ready : null; })
        .then(init)
        .catch(giveUp);
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        if (en.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); }
      }, { rootMargin: '400px' });
      io.observe(view);
    } else start();

    root.addEventListener('change', function (e) {
      var t = e.target, n = t && t.name;
      if (api) {
        if (n === 'f3-d') api.set({ design: t.value });
        else if (n === 'f3-l') api.set({ liquid: t.value });
        else if (n === 'f3-c') api.set({ cap: t.value });
        else if (t === glitterIn) api.set({ glitter: glitterIn.checked });
        else if (t === autoIn) api.set({ auto: autoIn.checked });
      }
      save();
    });
    nameIn.addEventListener('input', function () { if (api) api.set({ name: nameIn.value }); });
    $('[data-f3-again]', root).addEventListener('click', function () { if (api) { api.rebuild(); hideHint(); } });
    $('[data-f3-random]', root).addEventListener('click', function () {
      var pick = function (n) { var l = $$('input[name="' + n + '"]', root); return l[Math.floor(Math.random() * l.length)].value; };
      var d = pick('f3-d'), l = pick('f3-l'), c = pick('f3-c'), g = Math.random() < 0.5;
      setRadio('f3-d', d); setRadio('f3-l', l); setRadio('f3-c', c); glitterIn.checked = g;
      if (api) { api.set({ liquid: l, cap: c, glitter: g }); api.set({ design: d }); if (d === api.state().design && !api.state().building) api.rebuild(); }
      save(); hideHint();
    });
    $('[data-f3-photo]', root).addEventListener('click', function () {
      if (!api) { flash('Espere o frasco aparecer para tirar a foto.'); return; }
      api.snapshot().toBlob(function (b) {
        if (!b) { flash('Não deu para criar a foto neste aparelho.'); return; }
        var url = URL.createObjectURL(b), a = document.createElement('a');
        a.href = url; a.download = 'meu-frasco-verite.png'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
        flash('Foto salva! Se ela abrir em vez de baixar, segure o dedo sobre ela e escolha salvar.');
      }, 'image/png');
    });
    document.addEventListener('verite:frasco', function (e) { if (api && e.detail) api.set({ ml: e.detail.ml, level: e.detail.level }); });
  }

  /* ---------- Papéis de parede: só confirma o clique (o download é um link comum) ---------- */
  function wallpapers() {
    var list = $('[data-wall]'); if (!list) return;
    list.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[download]'); if (!a) return;
      var m = $('[data-wall-msg]'); if (!m) return;
      m.textContent = 'Pronto! Se a imagem abrir em vez de baixar, segure o dedo sobre ela e escolha salvar.'; m.hidden = false;
      clearTimeout(wallpapers.t); wallpapers.t = setTimeout(function () { m.hidden = true; }, 6000);
    });
  }

  /* ---------- Assinatura do Mestre: cartão desenhado em canvas ---------- */
  function signature() {
    var box = $('[data-sig]'); if (!box) return;
    var canvas = $('[data-sig-canvas]', box), ctx = canvas.getContext('2d');
    var nameIn = $('[data-sig-name]', box), ald = $('[data-sig-ald]', box), out = $('[data-sig-out]', box), msgEl = $('[data-sig-msg]', box);
    var W = canvas.width, H = canvas.height;
    var KEYS = ['avicena', 'guerlain', 'coty', 'beaux'];
    var SHOW = { avicena: 'Avicena', guerlain: 'Guerlain', coty: 'Coty', beaux: 'Beaux' };
    var imgs = {}, emblem = null;
    var BANDS = [
      [0, 'Floral clássico'], [20, 'Floral com brilho'], [45, 'Efervescente'], [75, 'Abstrato']
    ];

    function load(src) {
      return new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = src; });
    }
    function radio(n) { var c = $('input[name="' + n + '"]:checked', box); return c ? c.value : ''; }
    function band(v) { var b = BANDS[0]; BANDS.forEach(function (x) { if (v >= x[0]) b = x; }); return b[1]; }
    function spaced(text, cx, y, sp) {
      var chars = text.split(''), w = -sp, x;
      chars.forEach(function (ch) { w += ctx.measureText(ch).width + sp; });
      x = cx - w / 2; ctx.textAlign = 'left';
      chars.forEach(function (ch) { ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + sp; });
    }
    function wrap(text, maxW) {
      var words = text.split(' '), lines = [], cur = '';
      words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
      if (cur) lines.push(cur); return lines;
    }
    function arch(x, y, w, h) {
      var r = w / 2; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + r); ctx.arc(x + r, y + r, r, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath();
    }

    function draw() {
      var name = (nameIn.value || '').trim() || 'Colecionador';
      var v = +ald.value;
      var picks = { avicena: radio('sig-av'), guerlain: radio('sig-gu'), coty: radio('sig-co'), beaux: v + '% de aldeídos' };
      var heads = { avicena: 'Destilado', guerlain: 'Acorde', coty: 'Fundo', beaux: band(v) };
      out.textContent = v + '%';

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0a0908'; ctx.fillRect(0, 0, W, H);
      var g = ctx.createRadialGradient(W / 2, 560, 40, W / 2, 560, 900);
      g.addColorStop(0, 'rgba(160,104,44,.55)'); g.addColorStop(1, 'rgba(160,104,44,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var g2 = ctx.createRadialGradient(W / 2, 0, 20, W / 2, 0, 560);
      g2.addColorStop(0, 'rgba(236,196,120,.28)'); g2.addColorStop(1, 'rgba(236,196,120,0)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
      // poeira dourada (sempre igual: gerador simples e fixo)
      var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      for (var i = 0; i < 110; i++) {
        var px = rnd() * W, py = rnd() * H, pr = 0.8 + rnd() * 2.4;
        ctx.fillStyle = 'rgba(240,206,140,' + (0.1 + rnd() * 0.35).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(px, py, pr, 0, 6.2832); ctx.fill();
      }
      // molduras
      ctx.strokeStyle = '#8a6a37'; ctx.lineWidth = 2; ctx.strokeRect(36, 36, W - 72, H - 72);
      ctx.strokeStyle = 'rgba(177,138,79,.35)'; ctx.lineWidth = 1.5; ctx.strokeRect(50, 50, W - 100, H - 100);
      [[36, 36], [W - 36, 36], [36, H - 36], [W - 36, H - 36]].forEach(function (p) {
        ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#0a0908'; ctx.strokeStyle = '#b18a4f'; ctx.lineWidth = 2;
        ctx.fillRect(-9, -9, 18, 18); ctx.strokeRect(-9, -9, 18, 18); ctx.restore();
      });
      // topo
      if (emblem) { var eh = 92, ew = eh * emblem.width / emblem.height; ctx.drawImage(emblem, W / 2 - ew / 2, 84, ew, eh); }
      ctx.fillStyle = '#b18a4f'; ctx.font = '400 21px Jost, sans-serif'; spaced('MESTRES DO PERFUME', W / 2, 232, 9);
      ctx.fillStyle = '#d9bd85'; ctx.font = 'italic 500 44px "Cormorant Garamond", Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('Aprendiz de Mestre', W / 2, 298);
      // nome
      var size = 112; ctx.fillStyle = '#f4ecda';
      do { ctx.font = '600 ' + size + 'px "Cormorant Garamond", Georgia, serif'; size -= 4; } while (ctx.measureText(name).width > 860 && size > 40);
      ctx.textAlign = 'center'; ctx.fillText(name, W / 2, 410);
      // divisor
      var lg = ctx.createLinearGradient(W / 2 - 220, 0, W / 2 + 220, 0);
      lg.addColorStop(0, 'rgba(177,138,79,0)'); lg.addColorStop(.5, '#d9bd85'); lg.addColorStop(1, 'rgba(177,138,79,0)');
      ctx.fillStyle = lg; ctx.fillRect(W / 2 - 220, 446, 440, 2);
      ctx.save(); ctx.translate(W / 2, 447); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#d9bd85'; ctx.fillRect(-6, -6, 12, 12); ctx.restore();
      // quatro arcos
      var aw = 200, ah = 300, gap = 36, x0 = (W - (4 * aw + 3 * gap)) / 2, ay = 500;
      KEYS.forEach(function (k, n) {
        var x = x0 + n * (aw + gap);
        ctx.save(); arch(x - 8, ay - 8, aw + 16, ah + 8); ctx.strokeStyle = 'rgba(177,138,79,.55)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
        ctx.save(); arch(x, ay, aw, ah); ctx.clip();
        ctx.fillStyle = '#15110d'; ctx.fillRect(x, ay, aw, ah);
        var im = imgs[k];
        if (im) { var sh = im.width * ah / aw, sy = Math.max(0, (im.height - sh) * 0.12); ctx.drawImage(im, 0, sy, im.width, Math.min(sh, im.height), x, ay, aw, ah); }
        ctx.restore();
        var gr = ctx.createLinearGradient(x, ay, x + aw, ay + ah);
        gr.addColorStop(0, '#f3dca3'); gr.addColorStop(.5, '#a67f40'); gr.addColorStop(1, '#d9bd85');
        ctx.save(); arch(x, ay, aw, ah); ctx.strokeStyle = gr; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
        var cx = x + aw / 2;
        ctx.textAlign = 'center'; ctx.fillStyle = '#f4ecda'; ctx.font = '600 30px "Cormorant Garamond", Georgia, serif'; ctx.fillText(SHOW[k], cx, ay + ah + 52);
        ctx.fillStyle = '#b18a4f'; ctx.font = '400 17px Jost, sans-serif'; spaced(heads[k].toUpperCase(), cx, ay + ah + 88, 3);
        ctx.fillStyle = '#e6ddc8'; ctx.font = '400 24px Jost, sans-serif';
        wrap(picks[k], aw + 24).slice(0, 2).forEach(function (ln, j) { ctx.textAlign = 'center'; ctx.fillText(ln, cx, ay + ah + 122 + j * 30); });
      });
      // perfil
      var phrase = 'Seu perfil é ' + band(v).toLowerCase() + ': ' + picks.avicena.toLowerCase() + ' destilada, acorde de ' + picks.guerlain.toLowerCase() + ' e fundo de ' + picks.coty.toLowerCase() + '.';
      ctx.fillStyle = '#e9dfc7'; ctx.font = 'italic 500 34px "Cormorant Garamond", Georgia, serif'; ctx.textAlign = 'center';
      wrap(phrase, 800).slice(0, 3).forEach(function (ln, j) { ctx.fillText(ln, W / 2, 1060 + j * 44); });
      // rodapé
      ctx.fillStyle = '#8f8772'; ctx.font = '300 19px Jost, sans-serif'; ctx.fillText('Fórmula de brincadeira. Não é um produto da Verité.', W / 2, 1238);
      ctx.fillStyle = '#d9bd85'; ctx.font = '600 30px "Cormorant Garamond", Georgia, serif'; ctx.fillText('veriteperfumes.com.br/mestres', W / 2, 1288);
    }

    var fontsOk = document.fonts && document.fonts.load ? Promise.all([
      document.fonts.load('600 40px "Cormorant Garamond"'), document.fonts.load('italic 500 40px "Cormorant Garamond"'),
      document.fonts.load('400 20px Jost'), document.fonts.load('300 20px Jost')
    ]).catch(function () {}) : Promise.resolve();
    Promise.all([load('assets/img/verite-emblem.webp')].concat(KEYS.map(function (k) { return load('assets/img/mestres/' + k + '.webp'); }))).then(function (r) {
      emblem = r[0]; KEYS.forEach(function (k, i) { imgs[k] = r[i + 1]; });
      return fontsOk;
    }).then(draw);
    draw();
    box.addEventListener('input', draw); box.addEventListener('change', draw);

    function say(t) { msgEl.textContent = t; msgEl.hidden = false; clearTimeout(say.t); say.t = setTimeout(function () { msgEl.hidden = true; }, 4500); }
    function slug() { return ((nameIn.value || 'colecionador').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) || 'colecionador'; }
    function blob(cb) { draw(); canvas.toBlob(cb, 'image/png'); }
    function save(b) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'assinatura-do-mestre-' + slug() + '.png';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }
    $('[data-sig-dl]', box).addEventListener('click', function () { blob(function (b) { if (b) { save(b); say('Cartão baixado! Procure na pasta de downloads.'); } }); });
    $('[data-sig-share]', box).addEventListener('click', function () {
      blob(function (b) {
        if (!b) return;
        var f = new File([b], 'assinatura-do-mestre.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [f] })) {
          navigator.share({ files: [f], title: 'Assinatura do Mestre', text: 'Fiz a minha assinatura nos Mestres do Perfume, da Verité!' }).catch(function () {});
        } else { save(b); say('Este aparelho não compartilha imagem direto, então baixei o cartão para você.'); }
      });
    });
  }
})();
