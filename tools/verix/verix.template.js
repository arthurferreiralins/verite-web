/* Vérix, o mascote da Verité (só visual).
   GERADO por tools/verix/gerar.py a partir de verix.template.js, verix.template.css e arte.py.
   Não edite este arquivo à mão: edite os modelos e rode o gerador.

   O que ele faz: fica no canto inferior esquerdo, acompanha o olhar e o cursor,
   reage à rolagem, ao mouse em cima dele, a cliques e a ações do site (favoritos,
   carrinho, formulários, quiz), e cochila se a pessoa parar. Não fala, não tem
   menu e não promete nada: é decorativo (aria-hidden, sem foco de teclado). */
(function () {
  'use strict';
  if (window.__verix) return;
  window.__verix = true;

  var doc = document, win = window;
  var CSS = __CSS__;
  var SVG = __SVG__;
  var reduce = !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var STAR = 'M0 -1C.06 -.34 .34 -.06 1 0C.34 .06 .06 .34 0 1C-.06 .34 -.34 .06 -1 0C-.34 -.06 -.06 -.34 0 -1Z';
  var NS = 'http://www.w3.org/2000/svg';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function seen(set) {
    try { if (set) win.sessionStorage.setItem('verite-vx', '1'); return win.sessionStorage.getItem('verite-vx') === '1'; }
    catch (e) { return false; }
  }

  function start() {
    if (doc.querySelector('.vx') || !doc.body) return;

    var st = doc.createElement('style');
    st.id = 'vx-css';
    st.textContent = CSS;
    doc.head.appendChild(st);

    var box = doc.createElement('div');
    box.className = 'vx';
    box.setAttribute('aria-hidden', 'true');
    var inner = doc.createElement('div');
    inner.className = 'vx-in';
    inner.innerHTML = SVG;
    box.appendChild(inner);
    doc.body.appendChild(box);

    var svg = inner.querySelector('svg');
    var head = svg.querySelector('.headg');
    var body = svg.querySelector('.bodyg');
    var pupL = [].slice.call(svg.querySelectorAll('.pupilL'));
    var pupR = [].slice.call(svg.querySelectorAll('.pupilR'));
    var fx = doc.createElementNS(NS, 'g');
    svg.appendChild(fx);

    /* ---------- rosto ---------- */
    var eyes = 'e-open', mouth = 'm-smile', asleep = false, hovering = false;
    var faceT = 0, flapT = 0;
    function paint() { svg.setAttribute('class', eyes + ' ' + mouth + ' anim'); }
    function rest() {
      eyes = asleep ? 'e-sleep' : (hovering ? 'e-happy' : 'e-open');
      mouth = 'm-smile';
      paint();
    }
    function face(e, m, ms) {
      clearTimeout(faceT); clearInterval(flapT);
      eyes = e; mouth = m; paint();
      if (ms) faceT = setTimeout(rest, ms);
    }
    function giggle(ms) {            /* boca abrindo e fechando por um instante */
      clearInterval(flapT);
      if (reduce) return;
      var n = 0;
      flapT = setInterval(function () {
        mouth = (n++ % 2) ? 'm-smile' : 'm-talk'; paint();
        if (n > Math.round(ms / 150)) { clearInterval(flapT); mouth = 'm-smile'; paint(); }
      }, 150);
    }
    function hop() {
      if (reduce) return;
      inner.classList.remove('vx-hop');
      void inner.offsetWidth;
      inner.classList.add('vx-hop');
    }
    inner.addEventListener('animationend', function (ev) { if (ev.animationName === 'vx-hop') inner.classList.remove('vx-hop'); });

    function burst(n) {              /* estrelinhas ✦ da marca subindo */
      if (reduce || !svg.animate) return;
      for (var i = 0; i < n; i++) {
        var p = doc.createElementNS(NS, 'path');
        p.setAttribute('d', STAR);
        p.setAttribute('fill', i % 2 ? '#d9bd85' : '#f6e7b8');
        var x = 330 + Math.random() * 340, y = 260 + Math.random() * 120, s = 10 + Math.random() * 16;
        var dx = (Math.random() - .5) * 120, dy = -(110 + Math.random() * 120);
        fx.appendChild(p);
        (function (el) {
          var a = el.animate([
            { transform: 'translate(' + x + 'px,' + y + 'px) scale(' + (s * .3) + ')', opacity: 0 },
            { transform: 'translate(' + (x + dx * .4) + 'px,' + (y + dy * .4) + 'px) scale(' + s + ')', opacity: 1, offset: .25 },
            { transform: 'translate(' + (x + dx) + 'px,' + (y + dy) + 'px) scale(' + (s * .4) + ')', opacity: 0 }
          ], { duration: 950 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.3,1)', delay: i * 60 });
          a.onfinish = function () { if (el.parentNode) el.parentNode.removeChild(el); };
        })(p);
      }
    }

    /* ---------- olhar, cabeça e inclinação ---------- */
    var tx = 0, ty = 0, cx = 0, cy = 0, sb = 0, sbT = 0, raf = 0, relaxT = 0;
    var hx = 0, hy = 0;              /* centro do rosto na tela */
    function measure() {
      var r = svg.getBoundingClientRect(), k = r.width / 880;
      hx = r.left + (500 - 90) * k;
      hy = r.top + (480 - 170) * k;
    }
    function apply() {
      var px = cx * 22, py = cy * 13;
      for (var i = 0; i < pupL.length; i++) pupL[i].setAttribute('transform', 'translate(' + px.toFixed(1) + ' ' + py.toFixed(1) + ')');
      for (var j = 0; j < pupR.length; j++) pupR[j].setAttribute('transform', 'translate(' + (-px).toFixed(1) + ' ' + py.toFixed(1) + ')');
      head.setAttribute('transform', 'translate(' + (cx * 26).toFixed(1) + ' ' + (cy * 14).toFixed(1) + ') rotate(' + (cx * 6).toFixed(2) + ' 500 720)');
      inner.style.transform = 'translate3d(' + (cx * 12).toFixed(1) + 'px,0,0)';
    }
    function frame() {
      raf = 0;
      var ex = tx, ey = clamp(ty * .8 + sb, -1, 1);
      cx += (ex - cx) * .14; cy += (ey - cy) * .14;
      apply();
      if (Math.abs(ex - cx) > .003 || Math.abs(ey - cy) > .003) raf = win.requestAnimationFrame(frame);
    }
    function kick() { if (!raf) raf = win.requestAnimationFrame(frame); }
    function aim(x, y) {
      if (reduce) return;
      tx = clamp((x - hx) / (win.innerWidth * .5), -1, 1);
      ty = clamp((y - hy) / (win.innerHeight * .5), -1, 1);
      kick();
    }
    function relax() { tx = 0; ty = 0; kick(); }

    /* ---------- cochilo ---------- */
    var last = Date.now(), idleI = 0;
    function sleep() { asleep = true; clearTimeout(faceT); box.classList.add('vx-sleep'); rest(); if (!reduce) relax(); }
    function wake() { asleep = false; box.classList.remove('vx-sleep'); rest(); hop(); }
    function bump() { last = Date.now(); if (asleep) wake(); }
    function idleStart() {
      if (reduce || idleI) return;
      idleI = setInterval(function () { if (!doc.hidden && !asleep && Date.now() - last > 45000) sleep(); }, 5000);
    }

    /* ---------- eventos ---------- */
    var lastMove = 0;
    win.addEventListener('pointermove', function (e) {
      var t = e.timeStamp;
      if (t - lastMove < 16) return;
      lastMove = t; bump(); aim(e.clientX, e.clientY);
    }, { passive: true });
    win.addEventListener('pointerdown', function (e) {
      bump(); aim(e.clientX, e.clientY);
      if (e.pointerType === 'touch') { clearTimeout(relaxT); relaxT = setTimeout(relax, 1800); }
    }, { passive: true });
    doc.documentElement.addEventListener('mouseleave', relax);
    win.addEventListener('keydown', bump, { passive: true });

    var lastY = win.pageYOffset || 0;
    win.addEventListener('scroll', function () {
      bump();
      var y = win.pageYOffset || 0, dy = y - lastY;
      lastY = y;
      if (reduce || !dy) return;
      sb = clamp(dy / 30, -1, 1) * .9;           /* rolando para baixo, olha para baixo */
      clearTimeout(sbT); sbT = setTimeout(function () { sb = 0; kick(); }, 380);
      kick();
    }, { passive: true });
    var sbT2;
    win.addEventListener('resize', function () { clearTimeout(sbT2); sbT2 = setTimeout(measure, 120); });

    function enter() { hovering = true; if (!asleep) face('e-happy', 'm-smile', 0); }
    function leave() { hovering = false; if (!asleep) rest(); }
    var clicks = 0;
    function poke() {
      bump(); clicks++;
      var k = clicks % 3;
      if (k === 1) { face('e-wink', 'm-smile', 1700); hop(); burst(3); }
      else if (k === 2) { face('e-happy', 'm-talk', 1900); giggle(1500); hop(); burst(6); }
      else { face('e-open', 'm-talk', 1500); giggle(1200); hop(); burst(4); }
    }
    [head, body].forEach(function (g) {
      if (!g) return;
      g.addEventListener('pointerenter', enter);
      g.addEventListener('pointerleave', leave);
      g.addEventListener('click', poke);
    });

    function cheer() { bump(); face('e-happy', 'm-talk', 1800); giggle(1300); hop(); burst(5); }

    /* favoritos/carrinho (o site já avisa por VeriteToast) */
    if (typeof win.VeriteToast === 'function') {
      var orig = win.VeriteToast;
      win.VeriteToast = function (msg) {
        var r = orig.apply(this, arguments);
        if (!/^Removido/i.test(String(msg || ''))) cheer();
        return r;
      };
    }
    /* formulário enviado (o site marca o contêiner com .is-sent) */
    doc.addEventListener('submit', function (e) {
      var f = e.target;
      setTimeout(function () {
        var c = f && f.closest && (f.closest('[data-form-container]') || f.parentElement);
        if (c && c.classList.contains('is-sent')) cheer();
      }, 1500);
    }, true);
    /* resultado do quiz */
    var qr = doc.getElementById('quiz-result');
    if (qr && win.MutationObserver) {
      new MutationObserver(function () { if (!qr.hidden) cheer(); }).observe(qr, { attributes: true, attributeFilter: ['hidden'] });
    }
    /* no rodapé ele se abaixa para não cobrir links */
    var foot = doc.querySelector('footer');
    if (foot && win.IntersectionObserver) {
      new IntersectionObserver(function (es) {
        box.classList.toggle('vx-low', es[0].isIntersecting);
      }, { threshold: .12 }).observe(foot);
    }

    /* no banner da home o título fica embaixo à esquerda: ele só entra depois do banner */
    var hero = doc.querySelector('.hero-gigante');
    if (hero && win.IntersectionObserver) {
      new IntersectionObserver(function (es) {
        box.classList.toggle('vx-hide', es[0].isIntersecting);
      }, { threshold: .05 }).observe(hero);
    }

    /* ---------- entrada ---------- */
    measure(); paint(); apply();
    var first = !seen(false);
    seen(true);
    if (first && !reduce) {
      box.classList.add('vx-enter', 'vx-on');
      setTimeout(function () { box.classList.remove('vx-enter'); face('e-wink', 'm-smile', 1500); burst(4); }, 1100);
    } else {
      /* nas páginas seguintes ele já está lá, sem repetir a entrada */
      win.requestAnimationFrame(function () { box.classList.add('vx-on'); });
    }
    idleStart();
    doc.addEventListener('visibilitychange', function () { if (!doc.hidden) bump(); });
  }

  function whenIdle() {
    if (win.requestIdleCallback) win.requestIdleCallback(start, { timeout: 2500 });
    else setTimeout(start, 900);
  }
  if (doc.readyState === 'complete') whenIdle();
  else win.addEventListener('load', function () { setTimeout(whenIdle, 400); });
})();
