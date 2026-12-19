/* =======================================================================
   MESTRES DO PERFUME — interações (mestres-do-perfume.html)
   JS puro, sem dependências. Sem JS a página continua legível (empilhada).
   ======================================================================= */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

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
      if (level >= 1) { full = true; }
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
