/* Vérix, o mascote da Verité (só visual).
   GERADO por tools/verix/gerar.py a partir de verix.template.js, verix.template.css e rig.py.
   Não edite este arquivo à mão: edite os modelos e rode o gerador.

   O personagem vem de 4 imagens em assets/img/verix/ (rabo, corpo, cabeça, pálpebra),
   empilhadas, para a cabeça acompanhar o cursor e o rabo balançar sem redesenhar nada.
   O que ele faz: fica no canto inferior esquerdo, acompanha o cursor, reage à rolagem,
   ao mouse em cima dele, a cliques e a ações do site (favoritos, carrinho, formulários,
   quiz), pisca e cochila se a pessoa parar. Enquanto a pessoa rola a página ele solta,
   de vez em quando, um balão curto comentando a seção (poucos por página, sem repetir
   na mesma visita, nenhum em carrinho/termos/trocas). Sem menu, sem links e sem prometer
   compra: é decorativo (aria-hidden, sem foco de teclado, o balão não recebe toque). */
(function () {
  'use strict';
  if (window.__verix) return;
  window.__verix = true;

  var doc = document, win = window;
  var CS = doc.currentScript;
  var BASE = (CS && CS.src) ? CS.src.replace(/js\/verix\.js(\?.*)?$/, 'img/verix/') : '/assets/img/verix/';
  var CSS = ".vx{position:fixed;left:0;bottom:0;z-index:450;width:var(--vx-w,128px);aspect-ratio:993/1325;pointer-events:none;contain:layout;transition:transform .7s cubic-bezier(.2,.8,.2,1),opacity .5s ease,filter .9s ease;opacity:0;}.vx.vx-on{opacity:1}.vx.vx-enter{animation:vx-enter 1s cubic-bezier(.2,1.25,.4,1) both}.vx.vx-sleep{transform:translateY(7%);filter:brightness(.78)}.vx.vx-hide{transform:translateY(110%);opacity:0!important}.vx-in{position:absolute;inset:0;transform-origin:50% 100%;will-change:transform;transition:scale .25s cubic-bezier(.3,1.6,.5,1)}.vx.vx-happy .vx-in{scale:1.035}.vx-in img{position:absolute;left:0;top:0;width:100%;height:100%;display:block;max-width:none;user-select:none;-webkit-user-drag:none;pointer-events:none}.vx-t{position:absolute;inset:0;transform-origin:63.6% 66.0%;animation:vx-tail 3.6s ease-in-out infinite alternate}.vx.vx-wag .vx-t,.vx.vx-happy .vx-t{animation:vx-wag .42s ease-in-out infinite alternate}.vx-b{position:absolute;inset:0;transform-origin:50% 100%;animation:vx-breathe 4.2s ease-in-out infinite}.vx-h{position:absolute;inset:0;transform-origin:41.8% 33.2%}.vx-lid{opacity:0;transition:opacity .08s linear}.vx.vx-blink .vx-lid{opacity:1}.vx.vx-sleep .vx-lid{opacity:1;transition-duration:.7s}.vx-fx{position:absolute;inset:0;overflow:visible;pointer-events:none}.vx-st{position:absolute;width:12px;height:12px;margin:-6px 0 0 -6px;opacity:0;clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%)}.vx-hit{position:absolute;inset:0;pointer-events:auto;-webkit-tap-highlight-color:transparent;clip-path:polygon(44.0% 0.0%,39.2% 4.7%,31.1% 5.7%,22.6% 11.8%,13.8% 12.0%,11.7% 13.5%,13.3% 18.9%,20.2% 22.3%,19.4% 29.2%,23.8% 30.6%,22.9% 36.5%,16.4% 38.0%,13.3% 40.5%,12.7% 46.6%,18.7% 51.0%,29.1% 49.5%,29.2% 51.4%,25.8% 55.1%,27.6% 60.5%,22.5% 71.5%,19.1% 74.3%,20.6% 78.4%,17.7% 79.3%,15.5% 86.3%,0.0% 94.5%,0.0% 97.0%,18.3% 98.6%,35.1% 96.5%,33.4% 82.3%,37.9% 79.8%,38.4% 75.2%,41.6% 70.0%,44.2% 70.0%,49.2% 75.7%,49.9% 79.0%,57.1% 82.1%,56.8% 85.1%,59.3% 89.1%,58.4% 95.8%,62.2% 96.8%,63.3% 99.9%,67.5% 99.9%,68.4% 98.4%,81.6% 98.6%,81.5% 95.2%,73.1% 87.5%,71.4% 81.7%,67.6% 79.5%,67.7% 72.0%,80.3% 71.1%,89.7% 65.6%,93.2% 55.7%,87.7% 42.9%,89.5% 41.3%,96.0% 41.7%,99.9% 39.8%,99.9% 35.6%,94.4% 32.6%,88.3% 32.4%,82.4% 35.0%,79.2% 38.9%,78.8% 45.3%,85.2% 54.7%,84.6% 59.8%,81.0% 63.6%,76.3% 65.6%,71.2% 65.7%,63.3% 62.9%,61.3% 59.5%,65.4% 59.0%,72.8% 53.0%,73.4% 48.2%,63.5% 34.7%,63.7% 30.4%,60.7% 26.6%,54.2% 25.6%,58.2% 17.2%,52.8% 12.1%,54.5% 8.1%,49.8% 0.0%)}.vx-bub{position:absolute;left:58%;bottom:63%;width:max-content;max-width:min(212px,calc(100vw - 130px));padding:9px 13px 10px;border-radius:14px 14px 14px 4px;pointer-events:none;background:#101012;color:#f1e3bf;border:1px solid rgba(217,189,133,.6);box-shadow:0 10px 26px rgba(0,0,0,.45);font:500 13px/1.38 var(--font-sans,Jost,system-ui,sans-serif);letter-spacing:.01em;opacity:0;transform:translateY(6px) scale(.9);transform-origin:0 100%;transition:opacity .22s ease,transform .38s cubic-bezier(.2,1.4,.4,1)}.vx-bub::after{content:'';position:absolute;left:-6px;bottom:9px;width:10px;height:10px;background:#101012;border-left:1px solid rgba(217,189,133,.6);border-bottom:1px solid rgba(217,189,133,.6);transform:rotate(45deg)}.vx-bub.on{opacity:1;transform:none}.vx-hop{animation:vx-hop .62s cubic-bezier(.3,1.4,.5,1)}.vx-hop2{animation:vx-hop2 .8s cubic-bezier(.3,1.4,.5,1)}@keyframes vx-hop{0%{translate:0 0;scale:1 1}16%{translate:0 0;scale:1.05 .93}45%{translate:0 -7%;scale:.97 1.04}78%{translate:0 0;scale:1.03 .96}100%{translate:0 0;scale:1 1}}@keyframes vx-hop2{0%{translate:0 0;scale:1 1}14%{translate:0 0;scale:1.07 .9}42%{translate:0 -13%;scale:.96 1.06}74%{translate:0 0;scale:1.04 .95}100%{translate:0 0;scale:1 1}}@keyframes vx-enter{from{transform:translateY(105%)}to{transform:translateY(0)}}@keyframes vx-tail{from{rotate:-4deg}to{rotate:5deg}}@keyframes vx-wag{from{rotate:-9deg}to{rotate:11deg}}@keyframes vx-breathe{from{scale:1 1}to{scale:1.006 1.014}}@media (min-width:1024px){.vx{--vx-w:148px}}@media (max-width:640px){.vx{--vx-w:88px}.vx-bub{font-size:12px;padding:8px 11px 9px;left:52%}}@media (hover:none){.vx-hit{pointer-events:none}}@media (max-height:460px){.vx{display:none}}@media print{.vx{display:none}}@media (prefers-reduced-motion:reduce){.vx,.vx.vx-sleep{transition:none}.vx.vx-enter,.vx-hop,.vx-hop2,.vx-t,.vx-b{animation:none!important}.vx-in{transition:none}.vx-bub{transition:none;transform:none}}";
  var FILES = {"tail": "verix-rabo.d89dbbe9.webp", "body": "verix-corpo.9ee790d3.webp", "head": "verix-cabeca.24bc4933.webp", "lid": "verix-palpebra.ec99ad20.webp"};
  var GEO = {"fx": 34.7, "fy": 21.9};
  var reduce = !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function seen(set) {
    try { if (set) win.sessionStorage.setItem('verite-vx', '1'); return win.sessionStorage.getItem('verite-vx') === '1'; }
    catch (e) { return false; }
  }
  function el(tag, cls, parent) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (parent) parent.appendChild(n);
    return n;
  }

  /* ---------- o que ele comenta ----------
     Frases curtas, no tom da marca, que só dizem o que o site já mostra. O catálogo ainda
     está "em breve": nada de preço, prazo, desconto ou convite para comprar. */
  function norm(s) {                  /* minúsculas e sem acento, para casar com os títulos */
    s = String(s || '').toLowerCase();
    if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return s.replace(/\s+/g, ' ').trim();
  }
  var GENERIC = [
    'Oi! Eu sou o Vérix. Pode rolar, que eu acompanho você. ✦',
    'A verdade está na sua essência.',
    'Gostou de algum? O ♥ guarda nos favoritos.',
    'Perfume bom a gente sente antes de entender.',
    'Já viu o Clube Verité, lá no menu?'
  ];
  var CUES = {
    home: [
      [/quatro formas de presenca/, 'Quatro frascos, quatro personalidades. Qual combina com você?'],
      [/qual estilo fala a sua lingua/, 'Um quiz rapidinho para achar a sua Verité. Bora?'],
      [/^clube verite/, 'Já pensou em entrar para o Clube Verité? ✦'],
      [/seja um dos primeiros/, 'Quer ser dos primeiros a conhecer? Deixe seu e-mail aqui. ✦'],
      [/novas essencias/, 'Tem essência nova chegando. Fica de olho!'],
      [/presenteie com verite/, 'Presente bom é o que fica na memória. ✦']
    ],
    produtos: [
      [/primeira colecao/, 'A primeira coleção está chegando. Eu também estou ansioso! ✦']
    ],
    perfume: [
      [/os outros/, 'Quer conhecer os outros? Vale a olhada.']
    ],
    sobre: [
      [/nossa essencia/, 'Aqui está o que move a Verité.'],
      [/perguntas frequentes/, 'Ficou com dúvida? Muita gente começa por aqui.'],
      [/^contato/, 'Quer falar com a gente? É só chamar no WhatsApp.']
    ],
    mestres: [
      [/escolha um/, 'Escolha um mestre e faça os experimentos.'],
      [/qual mestre/, 'Qual deles combina com você? Eu já tenho um palpite. ✦'],
      [/cofre/, 'Tem o pôster? Escaneie e libere o Cofre do Colecionador.'],
      [/inspirados por quem ousou/, 'Quem ousou primeiro abriu o caminho.']
    ],
    central: [
      [/como podemos ajudar/, 'Oi! Me conta o que você procura que eu ajudo a achar. ✦'],
      [/fale com a equipe/, 'Não achou? A equipe atende pelo WhatsApp. É só montar a mensagem aqui.']
    ],
    guia: [
      [/seis jeitos de sentir/, 'Perfume também se aprende. Vem comigo.'],
      [/eau de parfum ou eau de toilette/, 'Essa dúvida é clássica! A resposta está logo abaixo.'],
      [/muda na sua pele/, 'O mesmo perfume cheira diferente em cada pele. Curioso, né?'],
      [/cinco passos/, 'Cinco passos simples. Dá para fazer com calma.'],
      [/durar mais/, 'Anota aí: as dicas desta parte fazem o perfume durar mais.'],
      [/proteja a sua fragrancia/, 'Cuidar do frasco é cuidar do perfume.'],
      [/pronto para encontrar/, 'Pronto? Agora é só encontrar a sua. ✦']
    ]
  };
  /* páginas onde ele fala; nas demais (carrinho, favoritos, termos, trocas, 404...) fica quieto */
  function pageKey() {
    var p = (win.location.pathname || '/').replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/+$/, '');
    if (p === '' || p === '/') return 'home';
    if (/\/produtos$/.test(p)) return 'produtos';
    if (/\/perfume-[a-z-]+$/.test(p)) return 'perfume';
    if (/\/sobre$/.test(p)) return 'sobre';
    if (/\/mestres-do-perfume$/.test(p)) return 'mestres';
    if (/\/guia-de-fragrancias$/.test(p)) return 'guia';
    if (/\/central$/.test(p)) return 'central';
    return '';
  }
  function said(list) {
    try {
      if (list) win.sessionStorage.setItem('verite-vx-said', JSON.stringify(list));
      return JSON.parse(win.sessionStorage.getItem('verite-vx-said') || '[]');
    } catch (e) { return []; }
  }

  function start() {
    if (doc.querySelector('.vx') || !doc.body) return;

    /* carrega e decodifica as 4 camadas antes de mostrar (sem piscar pela metade) */
    var keys = ['tail', 'body', 'head', 'lid'], imgs = {};
    Promise.all(keys.map(function (k) {
      var im = new Image();
      im.alt = ''; im.decoding = 'async'; im.draggable = false;
      im.src = BASE + FILES[k];
      imgs[k] = im;
      return im.decode ? im.decode() : new Promise(function (ok, no) { im.onload = ok; im.onerror = no; });
    })).then(build, function () { /* sem imagens, sem mascote: o site segue normal */ });

    function build() {
      if (doc.querySelector('.vx')) return;
      var st = el('style'); st.id = 'vx-css'; st.textContent = CSS; doc.head.appendChild(st);

      var box = el('div', 'vx'); box.setAttribute('aria-hidden', 'true');
      var inner = el('div', 'vx-in', box);
      var tail = el('div', 'vx-t', inner); tail.appendChild(imgs.tail);
      var torso = el('div', 'vx-b', inner); torso.appendChild(imgs.body);
      var head = el('div', 'vx-h', torso); head.appendChild(imgs.head);
      imgs.lid.className = 'vx-lid'; head.appendChild(imgs.lid);
      var fx = el('div', 'vx-fx', inner);
      var hit = el('div', 'vx-hit', inner);
      doc.body.appendChild(box);

      /* ---------- estado e reações ---------- */
      var asleep = false, hovering = false, wagT = 0, bw = 0, bh = 0;
      function measure() { bw = box.offsetWidth; bh = box.offsetHeight; }

      function hop(big) {
        if (reduce) return;
        inner.classList.remove('vx-hop', 'vx-hop2');
        void inner.offsetWidth;
        inner.classList.add(big ? 'vx-hop2' : 'vx-hop');
      }
      inner.addEventListener('animationend', function (ev) {
        if (/^vx-hop/.test(ev.animationName)) inner.classList.remove('vx-hop', 'vx-hop2');
      });
      function nod() {                 /* balança a cabeça */
        if (reduce || !head.animate) return;
        try { head.animate({ rotate: ['0deg', '-8deg', '3deg', '0deg'] }, { duration: 720, easing: 'ease-in-out' }); } catch (e) { }
      }
      function wag(ms) {               /* rabo balançando rápido */
        if (reduce) return;
        box.classList.add('vx-wag');
        clearTimeout(wagT); wagT = setTimeout(function () { box.classList.remove('vx-wag'); }, ms);
      }
      function blink(n) {
        if (reduce || asleep) return;
        var i = 0;
        (function one() {
          box.classList.add('vx-blink');
          setTimeout(function () {
            box.classList.remove('vx-blink');
            if (++i < n) setTimeout(one, 150);
          }, 120);
        })();
      }
      var blinkT = 0;
      function blinkLoop() {
        clearTimeout(blinkT);
        blinkT = setTimeout(function () {
          if (!doc.hidden && !asleep) blink(Math.random() < .2 ? 2 : 1);
          blinkLoop();
        }, 2600 + Math.random() * 3600);
      }

      function burst(n) {              /* estrelinhas ✦ da marca subindo */
        if (reduce || !fx.animate) return;
        for (var i = 0; i < n; i++) {
          var s = el('i', 'vx-st', fx);
          s.style.background = i % 2 ? '#d9bd85' : '#f6e7b8';
          s.style.left = (bw * GEO.fx / 100 + (Math.random() - .5) * bw * .5).toFixed(1) + 'px';
          s.style.top = (bh * GEO.fy / 100 + (Math.random() - .5) * bh * .1).toFixed(1) + 'px';
          var sz = .6 + Math.random() * .9;
          var dx = (Math.random() - .5) * bw * .7, dy = -(bh * .22 + Math.random() * bh * .3);
          (function (node) {
            var a = node.animate([
              { transform: 'translate(0,0) scale(' + (sz * .3) + ')', opacity: 0 },
              { transform: 'translate(' + (dx * .4) + 'px,' + (dy * .4) + 'px) scale(' + sz + ')', opacity: 1, offset: .25 },
              { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + (sz * .4) + ')', opacity: 0 }
            ], { duration: 950 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.3,1)', delay: i * 60 });
            a.onfinish = function () { if (node.parentNode) node.parentNode.removeChild(node); };
          })(s);
        }
      }


      /* ---------- balão de fala ---------- */
      var bub = el('div', 'vx-bub', box);
      var PAGE = pageKey(), spoken = said(), shown = 0, bubT = 0, gate = 0, acc = 0, retryT = 0, loose = 0, cueEls = [];
      function hideBub() { clearTimeout(bubT); bub.classList.remove('on'); }
      function talk(id, text) {
        if (!PAGE || asleep || doc.hidden || shown >= 5 || Date.now() < gate) return false;
        if (box.classList.contains('vx-hide') || spoken.indexOf(id) >= 0 || spoken.length >= 14) return false;
        spoken.push(id);
        if (id.indexOf(':') > 0 && spoken.indexOf('g0') < 0) spoken.push('g0');   /* já falou da seção: a saudação não cabe mais */
        said(spoken); shown++;
        bub.textContent = text;
        bub.classList.add('on');
        nod(); blink(1);
        var ms = 4300 + text.length * 45;
        clearTimeout(bubT); bubT = setTimeout(hideBub, ms);
        gate = Date.now() + ms + 5500;                 /* pausa entre um balão e outro */
        return true;
      }
      function talkGeneric() {                         /* frase solta: no máximo 2 por página, para sobrar vez aos comentários de seção */
        if (loose >= 2) return false;
        for (var k = 0; k < cueEls.length; k++) {      /* tem um título comentável logo à frente? então espera por ele */
          if (spoken.indexOf(cueEls[k].id) >= 0) continue;
          var r = cueEls[k].h.getBoundingClientRect();
          if (r.height > 0 && r.bottom > -200 && r.top < win.innerHeight * 1.6) return false;
        }
        for (var i = 0; i < GENERIC.length; i++) {
          if (spoken.indexOf('g' + i) < 0) { var ok = talk('g' + i, GENERIC[i]); if (ok) loose++; return ok; }
        }
        return false;
      }
      function watchCues() {                           /* comenta a seção quando o título dela chega ao meio da tela */
        var cues = CUES[PAGE];
        if (!cues || !win.IntersectionObserver) return;
        var io, pend = null;
        function inView(h) { var r = h.getBoundingClientRect(); return r.bottom > 0 && r.top < win.innerHeight * .7; }
        function retry(n) {                            /* barrado pela pausa ou por ele estar fora de cena: tenta de novo */
          clearTimeout(retryT);
          if (!pend || n > 14) return;
          retryT = setTimeout(function () {
            if (!pend) return;
            if (!inView(pend.h)) { pend = null; return; }
            if (talk(pend.id, pend.text)) { io.unobserve(pend.h); pend = null; } else retry(n + 1);
          }, Math.max(gate - Date.now(), 0) + 700);
        }
        io = new IntersectionObserver(function (es) {
          es.forEach(function (e) {
            var c = e.target.__vxcue;
            if (!e.isIntersecting || !c) return;
            var id = PAGE + ':' + c[0];
            if (spoken.indexOf(id) >= 0) { io.unobserve(e.target); return; }
            if (talk(id, c[1])) { io.unobserve(e.target); pend = null; return; }
            pend = { h: e.target, id: id, text: c[1] }; retry(0);
          });
        }, { rootMargin: '-15% 0px -45% 0px', threshold: 0 });
        [].slice.call(doc.querySelectorAll('h1,h2,h3')).forEach(function (h) {
          var tx = norm(h.textContent);
          for (var i = 0; i < cues.length; i++) {
            if (cues[i][0].test(tx)) { h.__vxcue = [String(cues[i][0]), cues[i][1]]; cueEls.push({ h: h, id: PAGE + ':' + String(cues[i][0]) }); io.observe(h); break; }
          }
        });
      }

      /* ---------- olhar, cabeça e inclinação ---------- */
      var tx = 0, ty = 0, cx = 0, cy = 0, dr = 0, sb = 0, sbT = 0, raf = 0, relaxT = 0;
      var hx = 0, hy = 0;              /* centro do rosto na tela */
      function place() {
        measure();
        hx = bw * GEO.fx / 100;
        hy = win.innerHeight - bh + bh * GEO.fy / 100;
      }
      function apply() {
        head.style.transform = 'translate(' + (cx * bw * .02).toFixed(2) + 'px,' + (cy * bw * .014).toFixed(2) + 'px) rotate(' + (cx * 4 + dr).toFixed(2) + 'deg)';
        inner.style.transform = 'translate3d(' + (Math.max(cx, 0) * bw * .03).toFixed(2) + 'px,0,0) rotate(' + (cx * 1.4).toFixed(2) + 'deg)';
      }
      function frame() {
        raf = 0;
        var ex = tx, ey = clamp(ty * .8 + sb, -1, 1), dt = asleep ? -9 : 0;
        cx += (ex - cx) * .14; cy += (ey - cy) * .14; dr += (dt - dr) * .08;
        apply();
        if (Math.abs(ex - cx) > .003 || Math.abs(ey - cy) > .003 || Math.abs(dt - dr) > .05) raf = win.requestAnimationFrame(frame);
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
      function sleep() { asleep = true; hideBub(); box.classList.remove('vx-blink', 'vx-wag'); box.classList.add('vx-sleep'); if (!reduce) { relax(); kick(); } }
      function wake() { asleep = false; box.classList.remove('vx-sleep'); kick(); hop(); nod(); }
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
        if (!dy) return;
        if (!box.classList.contains('vx-hide')) acc += Math.abs(dy);
        if (acc > 1600 && y > 350 && talkGeneric()) acc = 0;
        if (reduce) return;
        sb = clamp(dy / 30, -1, 1) * .9;           /* rolando para baixo, olha para baixo */
        clearTimeout(sbT); sbT = setTimeout(function () { sb = 0; kick(); }, 380);
        kick();
      }, { passive: true });
      var rz;
      win.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(place, 120); });

      hit.addEventListener('pointerenter', function () { hovering = true; if (!asleep) box.classList.add('vx-happy'); });
      hit.addEventListener('pointerleave', function () { hovering = false; box.classList.remove('vx-happy'); });
      var clicks = 0;
      hit.addEventListener('click', function () {
        bump(); clicks++;
        var k = clicks % 3;
        if (k === 1) { blink(2); hop(); wag(1600); burst(3); }
        else if (k === 2) { hop(true); nod(); wag(2000); burst(6); }
        else { blink(1); hop(); nod(); wag(1400); burst(4); }
      });

      function cheer() { bump(); hop(true); nod(); blink(1); wag(1800); burst(5); }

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
      /* Passaporte do Nariz: ganhou um selo (passaporte.js avisa) -> ele comemora */
      doc.addEventListener('verite:selo', function () { cheer(); });
      /* ele sai de cena onde cobriria texto: no banner da home (título embaixo à
         esquerda) e no rodapé (linha de direitos autorais) */
      var away = { hero: false, foot: false };
      function sync() { var h = away.hero || away.foot; box.classList.toggle('vx-hide', h); if (h) hideBub(); }
      function watch(node, key, thr) {
        if (!node || !win.IntersectionObserver) return;
        new IntersectionObserver(function (es) { away[key] = es[0].isIntersecting; sync(); }, { threshold: thr }).observe(node);
      }
      watch(doc.querySelector('.hero-gigante'), 'hero', .05);
      watch(doc.querySelector('footer'), 'foot', .08);

      /* ---------- entrada ---------- */
      place(); apply();
      var first = !seen(false);
      seen(true);
      if (first && !reduce) {
        box.classList.add('vx-enter', 'vx-on');
        setTimeout(function () { box.classList.remove('vx-enter'); blink(2); wag(1500); burst(4); }, 1100);
      } else {
        /* nas páginas seguintes ele já está lá, sem repetir a entrada */
        win.requestAnimationFrame(function () { box.classList.add('vx-on'); });
      }
      watchCues();
      if (!reduce) blinkLoop();
      idleStart();
      doc.addEventListener('visibilitychange', function () { if (!doc.hidden) bump(); });
    }
  }

  function whenIdle() {
    if (win.requestIdleCallback) win.requestIdleCallback(start, { timeout: 2500 });
    else setTimeout(start, 900);
  }
  if (doc.readyState === 'complete') whenIdle();
  else win.addEventListener('load', function () { setTimeout(whenIdle, 400); });
})();
