/* =======================================================================
   ESCANEAR PÔSTER — botão do cabeçalho (a[data-escanear])
   Abre um "escâner" em tela cheia: câmera ao vivo que lê o QR do pôster dos
   Mestres do Perfume, ou envio de uma foto do pôster. Reconhecendo o QR da
   Verité, abre a página interativa /mestres.

   - Sem JavaScript o botão é só um link para /mestres.
   - A câmera só liga depois de um toque em "Ativar a câmera".
   - Só navega para endereços da própria Verité (nunca para QR de outro site).
   - Leitura: BarcodeDetector quando existe; senão jsQR (assets/js/vendor,
     Apache-2.0), carregado só nessa hora.
   ======================================================================= */
(function () {
  'use strict';

  var script = document.currentScript;
  var BASE = script && script.src ? new URL('./', script.src) : new URL('assets/js/', location.href);
  var ASSETS = new URL('../', BASE);                       // .../assets/
  var DEFAULT_TARGET = '/mestres';
  var MASTERS = ['avicena', 'guerlain', 'coty', 'beaux'];
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var NAMES = { avicena: 'Avicena', guerlain: 'Guerlain', coty: 'Coty', beaux: 'Beaux' };
  var pendingMaster = '';      // botão "Ver a história secreta" de qual mestre abriu o escâner
  var root = null, els = {}, stream = null, raf = 0, lastTick = 0, detector = null;
  var jsqrPromise = null, lastFocus = null, state = 'idle', lastSeen = '', lastSeenAt = 0, goTimer = 0;

  /* ---------- só aceita endereços da Verité ---------- */
  function allowedUrl(text) {
    try {
      var u = new URL(String(text).trim(), location.href);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
      var h = u.hostname.toLowerCase();
      var ok = h === location.hostname || h === 'veriteperfumes.com.br' || h === 'www.veriteperfumes.com.br';
      return ok ? u : null;
    } catch (e) { return null; }
  }

  /* ---------- montagem do diálogo (uma vez, na primeira abertura) ---------- */
  function build() {
    if (root) return;
    var css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = new URL('css/escanear.css', ASSETS).href;
    document.head.appendChild(css);

    var avatars = MASTERS.map(function (k, i) {
      return '<span class="esc-av" style="--i:' + i + '"><img alt="" width="276" height="430" data-src="' +
        new URL('img/mestres/' + k + '.webp', ASSETS).href + '"></span>';
    }).join('');

    root = document.createElement('div');
    root.className = 'esc';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'esc-title');
    root.innerHTML =
      '<div class="esc-backdrop" data-esc-close></div>' +
      '<div class="esc-card">' +
        '<button type="button" class="esc-x" data-esc-close aria-label="Fechar">' +
          '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg></button>' +
        '<p class="esc-eyebrow">Mestres do Perfume</p>' +
        '<h2 class="esc-title" id="esc-title">Escanear <em>pôster</em></h2>' +
        '<p class="esc-lead">Aponte a câmera para o QR code do pôster. Ele abre uma experiência interativa com os quatro mestres que reinventaram o perfume.</p>' +
        '<div class="esc-view" data-esc-view>' +
          '<video class="esc-video" playsinline muted></video>' +
          '<div class="esc-idle"><svg viewBox="0 0 64 64" width="54" height="54" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">' +
            '<path d="M8 22V10a2 2 0 0 1 2-2h12M42 8h12a2 2 0 0 1 2 2v12M56 42v12a2 2 0 0 1-2 2H42M22 56H10a2 2 0 0 1-2-2V42"/>' +
            '<rect x="22" y="22" width="8" height="8"/><rect x="34" y="22" width="8" height="8"/><rect x="22" y="34" width="8" height="8"/><path d="M34 34h3M40 34v3M34 40h8"/></svg>' +
            '<span>A câmera está desligada</span></div>' +
          '<div class="esc-frame" aria-hidden="true"><i></i><i></i><i></i><i></i><b class="esc-line"></b></div>' +
          '<div class="esc-ok" aria-hidden="true"><div class="esc-avs">' + avatars + '</div>' +
            '<p class="esc-ok-t">Pôster reconhecido</p></div>' +
        '</div>' +
        '<p class="esc-status" role="status" aria-live="polite" data-esc-status></p>' +
        '<div class="esc-actions">' +
          '<button type="button" class="esc-btn esc-btn-main" data-esc-start>Ativar a câmera</button>' +
          '<label class="esc-btn esc-btn-line">Enviar foto do pôster<input type="file" accept="image/*" capture="environment" data-esc-file hidden></label>' +
        '</div>' +
        '<p class="esc-foot">Não tem o pôster? <a href="' + DEFAULT_TARGET + '" data-esc-direct>Abrir os Mestres do Perfume agora</a></p>' +
      '</div>';
    document.body.appendChild(root);

    els.view = root.querySelector('[data-esc-view]');
    els.video = root.querySelector('video');
    els.status = root.querySelector('[data-esc-status]');
    els.start = root.querySelector('[data-esc-start]');
    els.file = root.querySelector('[data-esc-file]');
    els.direct = root.querySelector('[data-esc-direct]');

    root.addEventListener('click', function (e) {
      if (e.target.closest('[data-esc-close]')) close();
    });
    els.start.addEventListener('click', startCamera);
    els.file.addEventListener('change', onFile);
    document.addEventListener('keydown', onKey);
  }

  function setState(s) {
    state = s;
    els.view.setAttribute('data-state', s);        // idle | starting | scanning | found
    root.setAttribute('data-state', s);
    els.start.hidden = (s === 'scanning' || s === 'starting' || s === 'found');
  }
  function say(t, tone) {
    els.status.textContent = t || '';
    els.status.setAttribute('data-tone', tone || '');
  }

  /* ---------- abrir / fechar ---------- */
  function open(from) {
    build();
    pendingMaster = (from && from.getAttribute && from.getAttribute('data-esc-master')) || '';
    if (MASTERS.indexOf(pendingMaster) < 0) pendingMaster = '';
    lastFocus = from || document.activeElement;
    root.hidden = false;
    document.documentElement.classList.add('esc-lock');
    requestAnimationFrame(function () { root.classList.add('is-open'); });
    setState('idle');
    say('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.isSecureContext) {
      els.start.hidden = true;
      say('Este aparelho não deixa abrir a câmera por aqui. Envie uma foto do pôster ou abra direto.', 'warn');
    }
    (els.start.hidden ? root.querySelector('.esc-btn-line') : els.start).focus();
  }

  function close() {
    if (!root || root.hidden) return;
    stopCamera();
    clearTimeout(goTimer);
    root.classList.remove('is-open');
    root.hidden = true;
    document.documentElement.classList.remove('esc-lock');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  function onKey(e) {
    if (!root || root.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    var f = Array.prototype.slice.call(root.querySelectorAll('button, a[href], label.esc-btn, input:not([type=hidden])'))
      .filter(function (n) { return !n.hidden && n.offsetParent !== null && n.type !== 'file'; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- leitores de QR ---------- */
  function getDetector() {
    if (detector !== null) return Promise.resolve(detector || null);
    if (!('BarcodeDetector' in window)) { detector = false; return Promise.resolve(null); }
    return BarcodeDetector.getSupportedFormats().then(function (f) {
      detector = f.indexOf('qr_code') > -1 ? new BarcodeDetector({ formats: ['qr_code'] }) : false;
      return detector || null;
    }).catch(function () { detector = false; return null; });
  }
  function loadJsQR() {
    if (window.jsQR) return Promise.resolve(window.jsQR);
    if (jsqrPromise) return jsqrPromise;
    jsqrPromise = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = new URL('vendor/jsQR.js', BASE).href;
      s.onload = function () { window.jsQR ? res(window.jsQR) : rej(new Error('jsQR')); };
      s.onerror = function () { jsqrPromise = null; rej(new Error('jsQR')); };
      document.head.appendChild(s);
    });
    return jsqrPromise;
  }
  // devolve o texto do QR em uma imagem/vídeo/canvas, ou ''
  function decode(source, w, h) {
    return getDetector().then(function (det) {
      if (det) {
        return det.detect(source).then(function (r) { return r && r[0] ? r[0].rawValue : ''; }).catch(function () { return ''; });
      }
      return loadJsQR().then(function (jsQR) {
        var c = decode._c || (decode._c = document.createElement('canvas'));
        c.width = w; c.height = h;
        var x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(source, 0, 0, w, h);
        var d = x.getImageData(0, 0, w, h);
        var r = jsQR(d.data, w, h, { inversionAttempts: 'attemptBoth' });
        return r ? r.data : '';
      });
    });
  }

  /* ---------- câmera ---------- */
  function startCamera() {
    if (state === 'starting' || state === 'scanning') return;
    setState('starting');
    say('Pedindo permissão para usar a câmera…');
    loadAvatars();
    var tries = [
      { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
      { video: true, audio: false }
    ];
    (function attempt(i) {
      navigator.mediaDevices.getUserMedia(tries[i]).then(function (s) {
        if (root.hidden) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
        stream = s;
        els.video.srcObject = s;
        return els.video.play().then(function () {
          setState('scanning');
          say('Procurando o QR code… deixe-o inteiro dentro da moldura.');
          lastTick = 0;
          raf = requestAnimationFrame(loop);
        });
      }).catch(function (err) {
        if (i === 0 && err && (err.name === 'OverconstrainedError' || err.name === 'NotFoundError')) return attempt(1);
        cameraError(err);
      });
    })(0);
  }

  function cameraError(err) {
    stopCamera();
    setState('idle');
    els.start.hidden = false; els.start.textContent = 'Tentar de novo';
    var n = err && err.name;
    if (n === 'NotAllowedError' || n === 'SecurityError') say('A câmera não foi liberada. Libere nas configurações do navegador, ou envie uma foto do pôster.', 'warn');
    else if (n === 'NotFoundError') say('Não encontrei uma câmera neste aparelho. Envie uma foto do pôster ou abra direto.', 'warn');
    else say('Não consegui abrir a câmera agora. Envie uma foto do pôster ou abra direto.', 'warn');
  }

  function stopCamera() {
    cancelAnimationFrame(raf); raf = 0;
    if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
    if (els.video) { els.video.srcObject = null; }
  }

  function loop(ts) {
    if (state !== 'scanning') return;
    raf = requestAnimationFrame(loop);
    if (ts - lastTick < 140) return;                 // ~7 leituras por segundo bastam
    lastTick = ts;
    var v = els.video;
    if (v.readyState < 2 || !v.videoWidth) return;
    var scale = Math.min(1, 720 / v.videoWidth);
    decode(v, Math.round(v.videoWidth * scale), Math.round(v.videoHeight * scale)).then(function (text) {
      if (state === 'scanning' && text) handle(text);
    }).catch(function () {});
  }

  /* ---------- resultado ---------- */
  function handle(text) {
    var u = allowedUrl(text);
    var now = Date.now();
    if (!u) {
      if (text === lastSeen && now - lastSeenAt < 3000) return;
      lastSeen = text; lastSeenAt = now;
      say('Esse QR code não é da Verité. Procure o QR do pôster dos Mestres do Perfume.', 'warn');
      return;
    }
    found(u);
  }

  function found(u) {
    stopCamera();
    setState('found');
    loadAvatars();
    var d = new URL(u.href);
    var ehMestres = /^\/(mestres|mestres-do-perfume\.html)\/?$/.test(d.pathname);
    say(ehMestres && pendingMaster ? 'Pôster reconhecido! Abrindo a história secreta de ' + NAMES[pendingMaster] + '…' : 'Pôster reconhecido! Abrindo os Mestres do Perfume…', 'ok');
    if (navigator.vibrate) { try { navigator.vibrate(60); } catch (e) {} }
    // quem escaneou o pôster dos Mestres abre a Edição Colecionador (o cofre)
    if (ehMestres) {
      d.searchParams.set('poster', '1');
      // veio do botão "Ver a história secreta" de um mestre: cai direto nos bastidores dele
      if (pendingMaster) d.hash = 'cofre-' + pendingMaster;
    }
    var dest = d.href;
    goTimer = setTimeout(function () { location.href = dest; }, reduce ? 300 : 1500);
  }

  function loadAvatars() {
    if (!root) return;
    root.querySelectorAll('img[data-src]').forEach(function (im) { im.src = im.getAttribute('data-src'); im.removeAttribute('data-src'); });
  }

  /* ---------- foto do pôster ---------- */
  function onFile() {
    var f = els.file.files && els.file.files[0];
    els.file.value = '';
    if (!f) return;
    stopCamera();
    setState('starting');
    say('Lendo a foto…');
    loadAvatars();
    var url = URL.createObjectURL(f);
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      var widths = [2400, 1600, 1000, 3200], i = 0, W = img.naturalWidth, H = img.naturalHeight;
      (function next() {
        if (i >= widths.length) return fail();
        var w = Math.min(widths[i++], W), h = Math.round(H * w / W);
        decode(img, w, h).then(function (t) { if (t) { found2(t); } else { next(); } }).catch(next);
      })();
    };
    img.onerror = function () { URL.revokeObjectURL(url); fail(); };
    img.src = url;
    function found2(t) {
      var u = allowedUrl(t);
      if (u) found(u);
      else { setState('idle'); els.start.hidden = false; say('Achei um QR code, mas ele não é da Verité. Envie uma foto do pôster dos Mestres do Perfume.', 'warn'); }
    }
    function fail() {
      setState('idle'); els.start.hidden = false;
      say('Não achei o QR code nessa foto. Chegue mais perto e deixe o QR inteiro e bem iluminado.', 'warn');
    }
  }

  /* ---------- gatilhos ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-escanear]');
    if (!t) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;   // deixa abrir em nova aba
    e.preventDefault();
    open(t);
  });
  window.addEventListener('pagehide', stopCamera);
  if (location.hash === '#escanear') { window.addEventListener('load', function () { open(null); }); }
})();
