/* =======================================================================
   FRASCO 3D — "Meu Frasco" no Cofre de /mestres
   Usa o Three.js (assets/js/vendor/three.min.js). Os dois arquivos só são
   baixados quando a pessoa tem o pôster e a seção chega perto da tela.
   Tudo é desenhado por código: nenhum modelo 3D nem imagem de terceiros.

   window.VeriteFrasco3D.create(host, opts) -> api  (ou null, se não houver WebGL)
     api.set({design, liquid, cap, glitter, name, ml, level, auto})
     api.rebuild()      refaz o frasco com a animação "sendo feito"
     api.snapshot()     canvas 2D 1080x1350 com a foto do frasco
     api.state()        estado atual (usado nos testes)
     api.destroy()
   ======================================================================= */
(function () {
  'use strict';
  var T = window.THREE;
  if (!T) return;

  /* ---------------- utilidades ---------------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function sm(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function ease(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }
  function bounce(t) {
    t = clamp(t, 0, 1);
    var n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  }
  function V2(x, y) { return new T.Vector2(x, y); }
  function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }
  var EPS = 0.0001;

  /* ---------------- cores ---------------- */
  var LIQUIDS = {
    ouro: 0xe6b95c, rosa: 0xff6fae, oceano: 0x2fa8ff, floresta: 0x36c279,
    galaxia: 0x8f63ff, ambar: 0xe8821e, noite: 0x1b1b24
  };
  var CAPS = {
    ouro: { color: 0xd4a95a, metal: 1, rough: 0.26 },
    preto: { color: 0x141416, metal: 0.75, rough: 0.24 },
    prata: { color: 0xdadde3, metal: 1, rough: 0.2 },
    rose: { color: 0xe0a395, metal: 1, rough: 0.28 }
  };

  /* ---------------- peças de tampa ---------------- */
  function roundCap(R, h, e) {
    var p = [V2(EPS, 0), V2(R, 0)], i, a;
    for (i = 0; i <= 6; i++) { a = i / 6 * Math.PI / 2; p.push(V2(R - e + e * Math.cos(a), h - e + e * Math.sin(a))); }
    p.push(V2(EPS, h));
    return new T.LatheGeometry(p, 48);
  }
  function mesh(geo, mat, x, y, z) { var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); return m; }
  function collar(g, mat, r) { g.add(mesh(new T.CylinderGeometry(r + 0.05, r + 0.05, 0.12, 40), mat, 0, 0.02, 0)); }

  /* ---------------- coração (contorno) ---------------- */
  function heartPts(width, minY) {
    var pts = [], i, t, x, y, minx = 1e9, maxx = -1e9, miny = 1e9, k;
    for (i = 0; i < 72; i++) {
      t = i / 72 * Math.PI * 2;
      x = 16 * Math.pow(Math.sin(t), 3);
      y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push([x, y]); minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y);
    }
    k = width / (maxx - minx);
    return pts.map(function (p) { return [p[0] * k, (p[1] - miny) * k + minY]; });
  }
  function roundRectPts(w, h, r, minY) {
    var pts = [], cx = [[w / 2 - r, r + minY], [-w / 2 + r, r + minY], [-w / 2 + r, h - r + minY], [w / 2 - r, h - r + minY]], a0 = [-90, 180, 90, 0], i, j, a;
    // ordem anti-horária a partir do canto inferior direito
    var order = [[w / 2 - r, r + minY, -90], [w / 2 - r, h - r + minY, 0], [-w / 2 + r, h - r + minY, 90], [-w / 2 + r, r + minY, 180]];
    for (i = 0; i < 4; i++) {
      for (j = 0; j <= 8; j++) {
        a = (order[i][2] + j / 8 * 90) * Math.PI / 180;
        pts.push([order[i][0] + r * Math.cos(a), order[i][1] + r * Math.sin(a)]);
      }
    }
    return pts;
  }
  function shapeOf(pts) {
    var s = new T.Shape(), i;
    s.moveTo(pts[0][0], pts[0][1]);
    for (i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    s.closePath();
    return s;
  }
  function clipBelow(pts, yMax) {      // Sutherland–Hodgman: mantém y <= yMax
    var out = [], i, a, b, ain, bin, t;
    for (i = 0; i < pts.length; i++) {
      a = pts[i]; b = pts[(i + 1) % pts.length]; ain = a[1] <= yMax; bin = b[1] <= yMax;
      if (ain) out.push(a);
      if (ain !== bin) { t = (yMax - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, yMax]); }
    }
    return out;
  }
  function polyXRange(pts, y) {
    var lo = 1e9, hi = -1e9, i, a, b, t, x;
    for (i = 0; i < pts.length; i++) {
      a = pts[i]; b = pts[(i + 1) % pts.length];
      if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) { t = (y - a[1]) / (b[1] - a[1]); x = a[0] + (b[0] - a[0]) * t; lo = Math.min(lo, x); hi = Math.max(hi, x); }
    }
    return lo > hi ? [0, 0] : [lo, hi];
  }

  /* ---------------- modelos ---------------- */
  var ORDER = ['classico', 'gota', 'coracao', 'cubo', 'diamante', 'foguete', 'pantera', 'planeta', 'torre'];
  var D = {};

  D.classico = {
    kind: 'lathe', H: 1.8, wall: 0.07, tb: 0.16, fillMax: 1.32, seg: 64, label: { y: 0.7, w: 0.82, h: 0.56 },
    r: function (y) {
      var R = 0.62, nr = 0.2, rd = 0.13, v = R;
      if (y < rd) v = R - rd + Math.sqrt(Math.max(0, rd * rd - (rd - y) * (rd - y)));
      return v + (nr - R) * sm(1.12, 1.5, y);
    },
    cap: function (g, m) { collar(g, m, 0.2); g.add(mesh(roundCap(0.27, 0.5, 0.1), m, 0, 0.08, 0)); }
  };
  D.gota = {
    kind: 'lathe', H: 1.95, wall: 0.07, tb: 0.16, fillMax: 1.35, seg: 64, label: { y: 0.72, w: 0.78, h: 0.54 },
    r: function (y) {
      var R = 0.78, cy = 0.72, c = Math.sqrt(Math.max(0, R * R - (y - cy) * (y - cy))), nr = 0.17;
      return c + (nr - c) * sm(1.1, 1.7, y) * (y > cy ? 1 : 0);
    },
    cap: function (g, m) { collar(g, m, 0.17); g.add(mesh(new T.SphereGeometry(0.3, 36, 24), m, 0, 0.3, 0)); }
  };
  D.diamante = {
    kind: 'lathe', H: 1.9, wall: 0.07, tb: 0.16, fillMax: 1.3, seg: 8, rot: Math.PI / 8, flat: true, apo: Math.cos(Math.PI / 8), n: 90,
    label: { y: 0.88, w: 0.5, h: 0.34 },
    r: function (y) {
      if (y <= 0.9) return 0.36 + 0.5 * (y / 0.9);
      if (y <= 1.55) return 0.86 - 0.66 * ((y - 0.9) / 0.65);
      return 0.2;
    },
    cap: function (g, m) { collar(g, m, 0.2); var o = mesh(new T.OctahedronGeometry(0.3), m, 0, 0.42, 0); o.scale.set(1, 1.4, 1); g.add(o); }
  };
  D.foguete = {
    kind: 'lathe', H: 2.2, wall: 0.07, tb: 0.16, fillMax: 1.55, seg: 56, label: { y: 0.78, w: 0.6, h: 0.44 },
    r: function (y) {
      var R = 0.52, v = R, rd = 0.12;
      if (y < rd) v = R - rd + Math.sqrt(Math.max(0, rd * rd - (rd - y) * (rd - y)));
      return v + (0.14 - R) * Math.pow(sm(1.3, 2.2, y), 0.85);
    },
    extras: function (g, m) {
      var i, fin = new T.Shape();
      fin.moveTo(0, 1.0); fin.lineTo(0, 0.18); fin.lineTo(0.56, 0); fin.lineTo(0.56, 0.3); fin.closePath();
      var geo = new T.ExtrudeGeometry(fin, { depth: 0.06, bevelEnabled: false }); geo.translate(0, 0, -0.03);
      for (i = 0; i < 3; i++) { var f = mesh(geo, m, 0, 0, 0); f.position.x = Math.cos(i * 2.0944) * 0.44; f.position.z = -Math.sin(i * 2.0944) * 0.44; f.rotation.y = i * 2.0944; g.add(f); }
    },
    cap: function (g, m) { collar(g, m, 0.14); g.add(mesh(new T.ConeGeometry(0.2, 0.62, 28), m, 0, 0.42, 0)); }
  };
  D.pantera = {
    kind: 'lathe', H: 1.55, wall: 0.07, tb: 0.16, fillMax: 1.1, seg: 64, label: { y: 0.62, w: 0.86, h: 0.58 },
    r: function (y) {
      var R = 0.72, nr = 0.22, rd = 0.15, v = R;
      if (y < rd) v = R - rd + Math.sqrt(Math.max(0, rd * rd - (rd - y) * (rd - y)));
      return v + (nr - R) * sm(1.0, 1.32, y);
    },
    cap: function (g, m, M) {
      collar(g, m, 0.22);
      g.add(mesh(roundCap(0.34, 0.46, 0.12), m, 0, 0.08, 0));
      var i, ear, s;
      for (i = -1; i <= 1; i += 2) {
        ear = mesh(new T.ConeGeometry(0.15, 0.3, 4), m, i * 0.21, 0.62, 0); ear.rotation.z = -i * 0.22; ear.rotation.y = Math.PI / 4; g.add(ear);
      }
      var eyeL = mesh(new T.SphereGeometry(0.055, 16, 12), M.eye, -0.12, 0.34, 0.31), eyeR = mesh(new T.SphereGeometry(0.055, 16, 12), M.eye, 0.12, 0.34, 0.31);
      eyeR.scale.set(1.2, 0.22, 1);   // olho direito piscando
      g.add(eyeL); g.add(eyeR);
    }
  };
  D.planeta = {
    kind: 'lathe', H: 2.1, wall: 0.07, tb: 0.16, fillMax: 1.55, seg: 64, label: { y: 0.92, w: 0.66, h: 0.44 },
    r: function (y) {
      var R = 0.86, cy = 0.96, yy = Math.max(y, 0.17), c = Math.sqrt(Math.max(0, R * R - (yy - cy) * (yy - cy))), nr = 0.16;
      return c + (nr - c) * sm(1.45, 1.95, y) * (y > cy ? 1 : 0);
    },
    extras: function (g, m) {
      var ring = mesh(new T.TorusGeometry(1.28, 0.05, 14, 96), m, 0, 0.96, 0);
      ring.scale.set(1, 1, 0.45); ring.rotation.x = Math.PI / 2 - 0.34; ring.rotation.y = 0.0; g.add(ring);
    },
    cap: function (g, m) { collar(g, m, 0.16); g.add(mesh(new T.SphereGeometry(0.22, 32, 22), m, 0, 0.24, 0)); }
  };
  D.torre = {
    kind: 'lathe', H: 2.34, wall: 0.07, tb: 0.16, fillMax: 2.12, seg: 4, rot: Math.PI / 4, flat: true, apo: Math.SQRT1_2, n: 160,
    label: { y: 0.78, w: 0.5, h: 0.5 },
    r: function (y) {
      if (y < 1.4) return 0.62;
      if (y < 1.85) return 0.46;
      if (y < 2.2) return 0.3;
      return 0.14;
    },
    cap: function (g, m) {
      collar(g, m, 0.14);
      g.add(mesh(new T.CylinderGeometry(0.035, 0.035, 0.78, 12), m, 0, 0.45, 0));
      g.add(mesh(new T.SphereGeometry(0.085, 18, 14), m, 0, 0.86, 0));
    }
  };
  D.coracao = {
    kind: 'extrude', depth: 0.62, bv: 0.09, wall: 0.1, fillMax: 1.34, label: { y: 0.72, w: 0.6, h: 0.42 },
    pts: heartPts(1.9, 0.09), footH: 0.16,
    neckY: 1.34,
    cap: function (g, m) {
      collar(g, m, 0.14);
      var sh = shapeOf(heartPts(0.46, 0)), geo = new T.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 3 });
      geo.translate(0, 0, -0.1);
      g.add(mesh(geo, m, 0, 0.1, 0));
    },
    extras: function (g, m) { g.add(mesh(new T.CylinderGeometry(0.34, 0.42, 0.16, 40), m, 0, -0.08, 0)); }
  };
  D.cubo = {
    kind: 'extrude', depth: 1.15, bv: 0.09, wall: 0.1, fillMax: 1.32, label: { y: 0.72, w: 0.78, h: 0.54 },
    pts: roundRectPts(1.4, 1.5, 0.26, 0.09), footH: 0, neckY: 1.62,
    cap: function (g, m) { collar(g, m, 0.18); g.add(mesh(new T.BoxGeometry(0.5, 0.42, 0.5), m, 0, 0.28, 0)); }
  };
  // ajustes dos de contorno: altura total e posição da boca
  ['coracao', 'cubo'].forEach(function (k) {
    var d = D[k], mx = -1e9, mn = 1e9;
    d.pts.forEach(function (p) { mx = Math.max(mx, p[1]); mn = Math.min(mn, p[1]); });
    d.top = mx + d.bv; d.minY = mn;
    d.neckY = k === 'coracao' ? d.pts[0][1] : d.top;      // coração: no vão entre os lóbulos
    d.H = d.top;
  });
  function capBase(d) { return d.kind === 'extrude' ? d.neckY + 0.1 : d.H; }

  var NAMES = {
    classico: 'Clássico', gota: 'Gota', coracao: 'Coração', cubo: 'Cubo', diamante: 'Diamante',
    foguete: 'Foguete', pantera: 'Pantera', planeta: 'Planeta', torre: 'Torre'
  };

  /* ---------------- geometrias ---------------- */
  function latheShell(d) {
    var N = d.n || 56, pts = [V2(EPS, 0)], i, y, rIn;
    for (i = 0; i <= N; i++) { y = d.H * i / N; pts.push(V2(Math.max(d.r(y), EPS), y)); }
    rIn = Math.max(d.r(d.H) - d.wall, 0.03);
    pts.push(V2(rIn, d.H));
    for (i = N; i >= 0; i--) { y = d.H * i / N; if (y < d.tb) continue; pts.push(V2(Math.max(d.r(y) - d.wall, EPS), y)); }
    pts.push(V2(EPS, d.tb));
    var g = new T.LatheGeometry(pts, d.seg);
    if (d.rot) g.rotateY(d.rot);
    return g;
  }
  function latheLiquid(d, level) {
    var yTop = d.tb + clamp(level, 0, 1) * (d.fillMax - d.tb), pts = [V2(EPS, d.tb)], N = 36, i, y;
    for (i = 0; i <= N; i++) { y = d.tb + (yTop - d.tb) * i / N; pts.push(V2(Math.max(d.r(y) - d.wall - 0.012, EPS), y)); }
    pts.push(V2(EPS, yTop));
    var g = new T.LatheGeometry(pts, d.seg);
    if (d.rot) g.rotateY(d.rot);
    return g;
  }
  function extrudeGlass(d) {
    var g = new T.ExtrudeGeometry(shapeOf(d.pts), { depth: d.depth, bevelEnabled: true, bevelThickness: d.bv, bevelSize: d.bv, bevelSegments: 5 });
    g.translate(0, 0, -d.depth / 2);
    return g;
  }
  function extrudeLiquid(d, level) {
    var cx = 0, cy = 0, k = 0.84, inner;
    d.pts.forEach(function (p) { cx += p[0]; cy += p[1]; });
    cx /= d.pts.length; cy /= d.pts.length;
    inner = d.pts.map(function (p) { return [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]; });
    var lo = d.minY + 0.1, yTop = lo + clamp(level, 0, 1) * (d.fillMax - lo), clipped = clipBelow(inner, yTop);
    if (clipped.length < 3) return null;
    var g = new T.ExtrudeGeometry(shapeOf(clipped), { depth: d.depth * 0.5, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.03, bevelSegments: 3 });
    g.translate(0, 0, -d.depth * 0.25);
    return g;
  }
  function fillTop(d, level) {
    if (d.kind === 'lathe') return d.tb + clamp(level, 0, 1) * (d.fillMax - d.tb);
    var lo = d.minY + 0.1; return lo + clamp(level, 0, 1) * (d.fillMax - lo);
  }
  function innerHalf(d, y) {         // meia-largura interna (para o glitter)
    if (d.kind === 'lathe') return Math.max(d.r(y) - d.wall - 0.05, 0.02);
    var k = 0.84, cx = 0, cy = 0, xr;
    d.pts.forEach(function (p) { cx += p[0]; cy += p[1]; }); cy /= d.pts.length;
    xr = polyXRange(d.pts, cy + (y - cy) / k);
    return Math.max((xr[1] - xr[0]) / 2 * k * 0.85, 0.02);
  }
  function labelZ(d) {
    if (d.kind === 'lathe') return d.r(d.label.y) * (d.apo || 1) + 0.006;
    return d.depth / 2 + d.bv + 0.006;
  }

  /* ---------------- etiqueta (canvas) ---------------- */
  function labelTexture(name, ml) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 384;
    var g = c.getContext('2d'), gold = '#d9bd85', i;
    g.fillStyle = '#0c0b0a'; g.fillRect(0, 0, 512, 384);
    g.strokeStyle = gold; g.lineWidth = 6; g.strokeRect(14, 14, 484, 356);
    g.lineWidth = 2; g.strokeRect(26, 26, 460, 332);
    g.textAlign = 'center'; g.fillStyle = gold;
    g.font = '600 92px "Cormorant Garamond", Georgia, serif';
    var t = 'VERITÉ', sp = 12, w = 0, x;
    for (i = 0; i < t.length; i++) w += g.measureText(t[i]).width + sp;
    x = 256 - (w - sp) / 2; g.textAlign = 'left';
    for (i = 0; i < t.length; i++) { g.fillText(t[i], x, 138); x += g.measureText(t[i]).width + sp; }
    g.textAlign = 'center';
    g.font = '400 30px Jost, sans-serif'; g.fillText('P E R F U M E S', 256, 184);
    g.fillRect(150, 208, 212, 2);
    g.font = 'italic 500 58px "Cormorant Garamond", Georgia, serif';
    g.fillStyle = '#f4ecda'; g.fillText((name || '').trim() || 'Edição Colecionador', 256, 282, 430);
    g.font = '400 30px Jost, sans-serif'; g.fillStyle = gold; g.fillText(Math.round(ml) + ' ml', 256, 334);
    var tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
    return tex;
  }

  /* ---------------- reflexos (mapa de ambiente feito em canvas) ---------------- */
  function makeEnv(renderer) {
    try {
      var c = document.createElement('canvas'); c.width = 1024; c.height = 512;
      var g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
      gr.addColorStop(0, '#5a4936'); gr.addColorStop(0.45, '#2a2218'); gr.addColorStop(1, '#0c0a08');
      g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
      var box = function (x, y, w, h, col, a) {
        var gx = g.createLinearGradient(x, 0, x + w, 0);
        gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.25, col); gx.addColorStop(0.75, col); gx.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalAlpha = a; g.fillStyle = gx; g.fillRect(x, y, w, h); g.globalAlpha = 1;
      };
      box(20, 110, 110, 280, '#ffffff', 1); box(190, 120, 90, 260, '#ffe6bd', 0.8); box(330, 90, 150, 320, '#fff1d6', 0.95);
      box(520, 130, 90, 250, '#ffffff', 0.9); box(660, 120, 100, 260, '#ffffff', 1); box(830, 100, 140, 300, '#ffdca0', 0.9);
      g.fillStyle = 'rgba(255,236,200,.7)'; g.fillRect(0, 18, 1024, 34);
      var tex = new T.CanvasTexture(c);
      tex.mapping = T.EquirectangularReflectionMapping; tex.encoding = T.sRGBEncoding;
      var pm = new T.PMREMGenerator(renderer), rt = pm.fromEquirectangular(tex);
      pm.dispose(); tex.dispose();
      return rt.texture;
    } catch (e) { return null; }
  }
  function dotTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,230,170,.7)'); gr.addColorStop(1, 'rgba(255,220,150,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  }
  function shadowTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,.65)'); gr.addColorStop(0.6, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  }

  /* ---------------- criação ---------------- */
  function create(host, o) {
    o = o || {};
    var renderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
      if (!renderer.getContext()) return null;
    } catch (e) { return null; }
    var say = o.onStatus || function () {};
    var reduce = !!o.reduce;

    renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
    renderer.localClippingEnabled = true;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    var cv = renderer.domElement; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
    host.appendChild(cv);

    var scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 0.8, 0.1, 60);
    var env = makeEnv(renderer); if (env) scene.environment = env;
    scene.add(new T.AmbientLight(0xffffff, env ? 0.18 : 0.6));
    var key = new T.DirectionalLight(0xffe6bd, env ? 1.1 : 1.6); key.position.set(3, 5, 4); scene.add(key);
    var rim = new T.DirectionalLight(0xdfe8ff, 0.9); rim.position.set(-4, 3, -3); scene.add(rim);

    // base giratória + sombra de contato
    var table = new T.Group();
    var plate = mesh(new T.CylinderGeometry(1.28, 1.34, 0.1, 80), new T.MeshStandardMaterial({ color: lin(0x15130f), metalness: 0.7, roughness: 0.38, envMapIntensity: 0.8 }), 0, -0.05, 0);
    var rimRing = mesh(new T.TorusGeometry(1.31, 0.025, 12, 96), new T.MeshStandardMaterial({ color: lin(0xd4a95a), metalness: 1, roughness: 0.28 }), 0, -0.012, 0);
    rimRing.rotation.x = Math.PI / 2;
    var shadow = mesh(new T.PlaneGeometry(3, 3), new T.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }), 0, 0.004, 0);
    shadow.rotation.x = -Math.PI / 2;
    table.add(plate); table.add(rimRing); table.add(shadow); scene.add(table);

    var glassMat = new T.MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.02, metalness: 0, transmission: 1, transparent: true, clearcoat: 1, clearcoatRoughness: 0.02,
      envMapIntensity: 1.7, side: T.DoubleSide, depthWrite: false
    });
    var liquidMat = new T.MeshPhysicalMaterial({
      color: lin(LIQUIDS.ouro), roughness: 0.3, metalness: 0, transparent: true, opacity: 0.94, clearcoat: 0.5, clearcoatRoughness: 0.2,
      emissive: lin(LIQUIDS.ouro), emissiveIntensity: 0.12, envMapIntensity: 0.35, side: T.DoubleSide
    });
    var capMat = new T.MeshStandardMaterial({ color: lin(CAPS.ouro.color), metalness: 1, roughness: 0.26, envMapIntensity: 1.5, emissive: lin(CAPS.ouro.color), emissiveIntensity: 0.14 });
    var eyeMat = new T.MeshStandardMaterial({ color: lin(0xffb02e), emissive: lin(0xffa21a), emissiveIntensity: 0.9, roughness: 0.3 });
    var plane = new T.Plane(new T.Vector3(0, -1, 0), 99);
    glassMat.clippingPlanes = [plane];
    var glassFlat = glassMat.clone(); glassFlat.flatShading = true; glassFlat.clippingPlanes = [plane];

    var dotTex = dotTexture();
    var st = {
      design: 'classico', liquid: 'ouro', cap: 'ouro', glitter: false, name: '', ml: 50, level: 1, auto: !reduce
    };
    var bottle = new T.Group(), parts = null;   // parts: {d, glass, liquid, capG, extras, label, glitter}
    scene.add(bottle);

    var yaw = 0.5, pitch = 0.16, vel = 0, spin = 0, drag = null, lastInteract = -99;
    function wall() { return performance.now() / 1000; }   // relógio real (o giro sozinho espera 2,5 s sem toque)
    var lvl = 1, lvlTarget = 1, anim = null, dirty = true, running = false, visible = true, destroyed = false;
    var scaleS = 1, dist = 7.4, clock = new T.Clock(), tNow = 0;
    var glitterData = null;

    function bottleScale(ml) { return clamp(Math.pow(ml / 50, 0.36), 0.62, 1.2); }

    function disposeParts() {
      if (!parts) return;
      bottle.traverse(function (n) {
        if (n.geometry) n.geometry.dispose();
        if (n.material && n.material.map && n.material !== liquidMat) n.material.map.dispose();
        if (n.material && (n.userData.own)) n.material.dispose();
      });
      while (bottle.children.length) bottle.remove(bottle.children[0]);
      parts = null; glitterData = null;
    }

    function setLiquidGeo() {
      if (!parts) return;
      var d = parts.d, g = d.kind === 'lathe' ? (lvl > 0.012 ? latheLiquid(d, lvl) : null) : (lvl > 0.012 ? extrudeLiquid(d, lvl) : null);
      if (parts.liquid.geometry) parts.liquid.geometry.dispose();
      parts.liquid.geometry = g || new T.BufferGeometry();
      parts.liquid.visible = !!g;
    }

    function setLabel() {
      if (!parts) return;
      var m = parts.label.material;
      if (m.map) m.map.dispose();
      m.map = labelTexture(st.name, st.ml); m.needsUpdate = true; dirty = true;
    }

    function makeGlitter(d) {
      var n = 150, pos = new Float32Array(n * 3), data = [], i, geo = new T.BufferGeometry();
      for (i = 0; i < n; i++) data.push({ a: Math.random() * 6.283, u: Math.random(), rr: Math.random(), s: 0.15 + Math.random() * 0.5, ph: Math.random() * 6.283 });
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      var pts = new T.Points(geo, new T.PointsMaterial({
        map: dotTex, color: lin(0xfff0c8), size: 0.09, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending
      }));
      pts.frustumCulled = false; pts.renderOrder = 3; pts.userData.own = true;
      glitterData = data;
      return pts;
    }
    function updateGlitter(t) {
      if (!parts || !parts.glitter || !glitterData) return;
      var d = parts.d, p = parts.glitter.geometry.attributes.position, top = fillTop(d, lvl), bot = d.kind === 'lathe' ? d.tb : d.minY + 0.1, i, e, y, h, a;
      parts.glitter.visible = lvl > 0.03;
      for (i = 0; i < glitterData.length; i++) {
        e = glitterData[i];
        y = bot + 0.04 + e.u * Math.max(top - bot - 0.1, 0.02);
        h = innerHalf(d, y);
        if (d.kind === 'lathe') {
          a = e.a + t * e.s;
          p.setXYZ(i, Math.cos(a) * h * Math.sqrt(e.rr), y, Math.sin(a) * h * Math.sqrt(e.rr));
        } else {
          a = e.a + t * e.s * 0.7;
          p.setXYZ(i, Math.sin(a) * h * (0.3 + 0.7 * e.rr), y, Math.cos(a * 1.3 + e.ph) * d.depth * 0.18 * e.rr);
        }
      }
      p.needsUpdate = true;
    }

    function applyColors() {
      var c = LIQUIDS[st.liquid] || LIQUIDS.ouro, cp = CAPS[st.cap] || CAPS.ouro;
      liquidMat.color.copy(lin(c)); liquidMat.emissive.copy(lin(c));
      capMat.color.copy(lin(cp.color)); capMat.emissive.copy(lin(cp.color)); capMat.metalness = cp.metal; capMat.roughness = cp.rough;
      dirty = true;
    }

    function build() {
      disposeParts();
      var d = D[st.design] || D.classico, glass, liquid, capG = new T.Group(), extras = new T.Group(), label, glitter;
      scaleS = bottleScale(st.ml);
      glass = new T.Mesh(d.kind === 'lathe' ? latheShell(d) : extrudeGlass(d), glassMat);
      if (d.flat) glass.material = glassFlat;   // facetas bem marcadas
      glass.renderOrder = 2;
      liquid = new T.Mesh(new T.BufferGeometry(), liquidMat); liquid.renderOrder = 1;
      var foot = d.footH || 0;
      if (d.extras) d.extras(extras, capMat, { eye: eyeMat });
      d.cap(capG, capMat, { eye: eyeMat });
      capG.position.y = capBase(d);
      label = new T.Mesh(new T.PlaneGeometry(d.label.w, d.label.h), new T.MeshStandardMaterial({ roughness: 0.55, metalness: 0.1, transparent: true, side: T.FrontSide }));
      label.userData.own = true; label.position.set(0, d.label.y, labelZ(d)); label.renderOrder = 4;
      glitter = makeGlitter(d);
      var inner = new T.Group();
      inner.add(glass); inner.add(liquid); inner.add(capG); inner.add(extras); inner.add(label); inner.add(glitter);
      inner.position.y = foot;                       // coração fica sobre um pezinho
      bottle.add(inner);
      if (d.kind === 'extrude' && d.neckY) {         // pescoço do coração/cubo
        var neck = mesh(new T.CylinderGeometry(0.14, 0.17, 0.3, 36), glassMat, 0, d.neckY - 0.02, 0); neck.renderOrder = 2; inner.add(neck);
      }
      bottle.scale.setScalar(scaleS);
      parts = { d: d, glass: glass, liquid: liquid, capG: capG, extras: extras, label: label, glitter: glitter, inner: inner, foot: foot };
      setLabel(); applyColors(); setLiquidGeo();
      fitShadow();
      dirty = true;
    }
    function fitShadow() {
      if (!parts) return;
      var d = parts.d;
      shadow.scale.setScalar(scaleS * (d.kind === 'extrude' ? 0.85 : Math.min(1.15, Math.max(d.r(0.6), 0.5) * 1.8)));
    }

    function totalH() { return (parts ? (parts.d.H + 0.7 + parts.foot) : 2.6) * scaleS; }

    function startBuild() {
      var dur = reduce ? 0 : 3.4;
      lvl = 0; setLiquidGeo();
      anim = { t: 0, dur: dur, phase: -1 };
      if (reduce) { finishBuild(); return; }
      parts.capG.visible = false; parts.label.visible = false; parts.extras.visible = false;
      plane.constant = 0.001;
      say('Soprando o vidro…');
    }
    function finishBuild() {
      anim = null; plane.constant = 99; lvl = lvlTarget; setLiquidGeo();
      if (parts) { parts.capG.visible = true; parts.label.visible = true; parts.extras.visible = true; parts.capG.position.y = capBase(parts.d); parts.label.material.opacity = 1; parts.inner.position.y = parts.foot; }
      spin = 0; dirty = true;
      say('Pronto! Arraste para girar o frasco.');
    }
    function stepBuild(dt) {
      anim.t += dt;
      var t = anim.t, d = parts.d, H = d.H + parts.foot, s = scaleS;
      // 1) vidro sobe (0 → 1,5 s)
      plane.constant = ease(t / 1.5) * (H + 0.05) * s + 0.001;
      // giro rápido que vai desacelerando
      spin = (1 - ease(t / anim.dur)) * Math.PI * 4;
      // 2) enche (1,3 → 2,3 s)
      if (t > 1.3) {
        if (anim.phase < 1) { anim.phase = 1; say('Enchendo de perfume…'); }
        lvl = ease((t - 1.3) / 1.0) * lvlTarget; setLiquidGeo();
      }
      // 3) tampa cai com quique (2,1 → 2,9 s)
      if (t > 2.1) {
        if (anim.phase < 2) { anim.phase = 2; say('Colocando a tampa…'); parts.capG.visible = true; parts.extras.visible = true; }
        var k = bounce((t - 2.1) / 0.8), base = capBase(d);
        parts.capG.position.y = base + (1 - k) * 2.2;
      }
      // 4) etiqueta aparece (2,7 → 3,2 s)
      if (t > 2.7) { parts.label.visible = true; parts.label.material.opacity = clamp((t - 2.7) / 0.5, 0, 1); }
      else parts.label.visible = false;
      dirty = true;
      if (t >= anim.dur) finishBuild();
    }

    /* ---------------- laço de desenho ---------------- */
    function resize() {
      var w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
      dist = (w / h < 0.9 ? 7.4 : 6.6);
      dirty = true;
    }
    function frame() {
      if (destroyed) return;
      requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      var raw = clock.getDelta(), dt = Math.min(raw, 0.12), dta = Math.min(raw, 0.4); tNow += dt;
      var moving = false;
      if (anim) { stepBuild(dta); moving = true; }
      if (drag) moving = true;
      if (Math.abs(vel) > 0.01 && !drag) { yaw += vel * dt; vel *= Math.exp(-3.2 * dt); moving = true; if (Math.abs(vel) < 0.01) vel = 0; }
      if (st.auto && !drag && !anim && wall() - lastInteract > 2.5) { yaw += 0.45 * dt; moving = true; }
      if (Math.abs(lvl - lvlTarget) > 0.002 && !anim) { lvl += (lvlTarget - lvl) * (1 - Math.exp(-5 * dta)); setLiquidGeo(); moving = true; }
      else if (!anim && lvl !== lvlTarget) { lvl = lvlTarget; setLiquidGeo(); moving = true; }
      if (parts) { if (st.glitter) { updateGlitter(tNow); moving = true; } else parts.glitter.visible = false; }
      if (!moving && !dirty) return;
      dirty = false;
      bottle.rotation.y = yaw + spin;
      var ty = Math.max(totalH() * 0.46, 0.9);
      cam.position.set(0, ty + dist * Math.sin(pitch), dist * Math.cos(pitch));
      cam.lookAt(0, ty, 0);
      renderer.render(scene, cam);
    }

    /* ---------------- entrada (mouse, toque, teclado) ---------------- */
    function down(e) {
      drag = { x: e.clientX, y: e.clientY, t: performance.now() }; vel = 0; lastInteract = wall();
      try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      host.classList.add('is-drag');
      if (o.onTouch) o.onTouch();
    }
    function move(e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now(), dtm = Math.max(now - drag.t, 8);
      yaw += dx * 0.012; vel = clamp(dx * 0.012 / (dtm / 1000), -9, 9);
      if (e.pointerType === 'mouse') pitch = clamp(pitch + dy * 0.006, -0.1, 0.75);
      drag.x = e.clientX; drag.y = e.clientY; drag.t = now; lastInteract = wall(); dirty = true;
    }
    function up() { if (!drag) return; drag = null; lastInteract = wall(); host.classList.remove('is-drag'); }
    function onKey(e) {
      var k = e.key, used = true;
      if (k === 'ArrowLeft') yaw -= 0.26; else if (k === 'ArrowRight') yaw += 0.26;
      else if (k === 'ArrowUp') pitch = clamp(pitch + 0.08, -0.1, 0.75); else if (k === 'ArrowDown') pitch = clamp(pitch - 0.08, -0.1, 0.75);
      else used = false;
      if (used) { e.preventDefault(); lastInteract = wall(); dirty = true; if (o.onTouch) o.onTouch(); }
    }
    host.addEventListener('pointerdown', down); host.addEventListener('pointermove', move);
    host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up); host.addEventListener('keydown', onKey);

    var ro = window.ResizeObserver ? new ResizeObserver(resize) : null; if (ro) ro.observe(host); else window.addEventListener('resize', resize);
    var io = window.IntersectionObserver ? new IntersectionObserver(function (en) { visible = !!(en[0] && en[0].isIntersecting); if (visible) { dirty = true; clock.getDelta(); } }, { threshold: 0.01 }) : null;
    if (io) io.observe(host);

    /* ---------------- API ---------------- */
    var api = {
      set: function (p) {
        var rebuildNeeded = false, relabel = false;
        if (p.design && D[p.design] && p.design !== st.design) { st.design = p.design; rebuildNeeded = true; }
        if (p.liquid && LIQUIDS[p.liquid]) st.liquid = p.liquid;
        if (p.cap && CAPS[p.cap]) st.cap = p.cap;
        if (typeof p.glitter === 'boolean') st.glitter = p.glitter;
        if (typeof p.name === 'string' && p.name !== st.name) { st.name = p.name; relabel = true; }
        if (typeof p.ml === 'number' && isFinite(p.ml) && Math.abs(p.ml - st.ml) > 0.01) {
          st.ml = p.ml; relabel = true;
          var ns = bottleScale(st.ml);
          if (parts && Math.abs(ns - scaleS) > 0.001) { scaleS = ns; bottle.scale.setScalar(scaleS); fitShadow(); }
        }
        if (typeof p.level === 'number' && isFinite(p.level)) { st.level = clamp(p.level, 0, 1); lvlTarget = Math.max(st.level, 0.04); }
        if (typeof p.auto === 'boolean') st.auto = p.auto;
        if (typeof p.yaw === 'number') { yaw = p.yaw; vel = 0; }
        if (typeof p.pitch === 'number') pitch = clamp(p.pitch, -0.1, 0.75);
        if (rebuildNeeded) { build(); startBuild(); }
        else if (parts) { applyColors(); if (relabel) setLabel(); }
        dirty = true;
      },
      rebuild: function () { build(); startBuild(); },
      snapshot: function () {
        dirty = true; bottle.rotation.y = yaw + spin;
        var ty = Math.max(totalH() * 0.46, 0.9);
        cam.position.set(0, ty + dist * Math.sin(pitch), dist * Math.cos(pitch)); cam.lookAt(0, ty, 0);
        renderer.render(scene, cam);
        var c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
        var g = c.getContext('2d'), gr = g.createRadialGradient(540, 560, 60, 540, 600, 820);
        gr.addColorStop(0, '#3a2d1a'); gr.addColorStop(0.55, '#14100b'); gr.addColorStop(1, '#070605');
        g.fillStyle = gr; g.fillRect(0, 0, 1080, 1350);
        g.strokeStyle = 'rgba(217,189,133,.55)'; g.lineWidth = 3; g.strokeRect(34, 34, 1012, 1282);
        g.drawImage(cv, 0, 70, 1080, 1210);
        g.textAlign = 'center'; g.fillStyle = '#d9bd85'; g.font = '500 30px Jost, sans-serif';
        g.fillText('M E U   F R A S C O', 540, 112);
        g.fillStyle = '#f4ecda'; g.font = 'italic 500 58px "Cormorant Garamond", Georgia, serif';
        g.fillText((st.name || '').trim() || NAMES[st.design], 540, 1226, 900);
        g.fillStyle = '#9c947f'; g.font = '300 24px Jost, sans-serif';
        g.fillText('Brincadeira da Verité  ·  veriteperfumes.com.br/mestres', 540, 1280);
        return c;
      },
      state: function () { return { design: st.design, liquid: st.liquid, cap: st.cap, glitter: st.glitter, name: st.name, ml: st.ml, level: lvl, yaw: yaw, pitch: pitch, scale: scaleS, building: !!anim, auto: st.auto, canvas: [cv.width, cv.height], mem: { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs ? renderer.info.programs.length : 0 } }; },
      designs: ORDER.slice(), names: NAMES,
      destroy: function () { destroyed = true; if (ro) ro.disconnect(); if (io) io.disconnect(); disposeParts(); renderer.dispose(); if (cv.parentNode) cv.parentNode.removeChild(cv); }
    };

    host._frasco3d = api;
    resize();
    build();
    requestAnimationFrame(frame);
    return api;
  }

  window.VeriteFrasco3D = { create: create, designs: ORDER, names: NAMES, liquids: Object.keys(LIQUIDS), caps: Object.keys(CAPS) };
})();
