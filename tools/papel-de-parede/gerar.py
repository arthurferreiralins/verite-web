# -*- coding: utf-8 -*-
"""Gera os 3 papéis de parede de celular da Verité (Cofre do Colecionador).

Uso:  python tools/papel-de-parede/gerar.py
Saída em assets/img/papel-de-parede/:
  verite-ouro.jpg / verite-marmore.jpg / verite-essencia.jpg / verite-verix.jpg
                                                               (1170x2532, para baixar)
  *-mini.webp                                                  (240x519, prévia na página)

Só usa a marca oficial que já está no site (assets/img/verite-logo-full.webp e
verite-emblem.webp) e as fontes do site (Cormorant Garamond). Sem retratos nem
fotos de terceiros. O de nome "verix" usa só o BUSTO do Vérix (da cabeça à barriga, sem
as pernas nem os tênis), recortado por tools/verix/busto.py a partir da arte original.
A pasta tools/ não vai para o ar (.vercelignore).
Precisa de: numpy, opencv-python, Pillow, playwright e o Chrome instalado.
"""
import base64, pathlib, tempfile
import sys
import cv2
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "verix"))
import busto  # noqa: E402
OUT = ROOT / "assets" / "img" / "papel-de-parede"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1170, 2532
GOLD = np.array([217, 189, 133], np.float32)
DEEP = np.array([138, 106, 55], np.float32)


def b64(path, mime):
    return "data:%s;base64,%s" % (mime, base64.b64encode(pathlib.Path(path).read_bytes()).decode())


def smooth_noise(rng, scale, shape=(H, W)):
    """Ruído suave: ruído branco em baixa resolução, ampliado e borrado (nada de grade visível)."""
    h = max(2, int(shape[0] / scale)); w = max(2, int(shape[1] / scale))
    n = rng.random((h, w)).astype(np.float32)
    n = cv2.resize(n, (shape[1], shape[0]), interpolation=cv2.INTER_CUBIC)
    n = cv2.GaussianBlur(n, (0, 0), scale * 0.35)
    n -= n.min(); n /= max(n.max(), 1e-6)
    return n


def fbm(rng, base):
    tot = np.zeros((H, W), np.float32); amp = 1.0; norm = 0.0
    for o in range(4):
        tot += amp * smooth_noise(rng, base / (2 ** o)); norm += amp; amp *= 0.5
    return tot / norm


def finish(img, rng, vig=0.55, grain=2.6):
    """vinheta + grão leve; img em float 0..255 (H,W,3)"""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((xx - W / 2) / (W * 0.75)) ** 2 + ((yy - H / 2) / (H * 0.62)) ** 2)
    img = img * (1 - vig * np.clip(d, 0, 1.2) ** 2.2)[..., None]
    img += rng.normal(0, grain, (H, W, 1)).astype(np.float32)
    return np.clip(img, 0, 255).astype(np.uint8)


def bg_ouro():
    rng = np.random.default_rng(21)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    img = np.zeros((H, W, 3), np.float32); img[:] = (10, 9, 8)
    glow = np.exp(-(((xx - W / 2) / (W * .62)) ** 2 + ((yy - H * .56) / (H * .24)) ** 2))
    img += glow[..., None] * np.array([150, 98, 42], np.float32) * .55
    top = np.exp(-(((xx - W / 2) / (W * .7)) ** 2 + (yy / (H * .16)) ** 2))
    img += top[..., None] * np.array([120, 90, 45], np.float32) * .25
    for _ in range(170):  # poeira dourada
        x, y = rng.random() * W, rng.random() * H; r = .8 + rng.random() * 2.2
        a = .12 + rng.random() * .4
        cv2.circle(img, (int(x), int(y)), int(round(r)), tuple(float(c) * a for c in GOLD), -1, cv2.LINE_AA)
    return finish(img, rng)


def bg_verix():
    """Brilho dourado atrás do Vérix + poeira; o busto sobe da parte de baixo."""
    rng = np.random.default_rng(33)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    img = np.zeros((H, W, 3), np.float32); img[:] = (10, 9, 8)
    glow = np.exp(-(((xx - W * .56) / (W * .66)) ** 2 + ((yy - H * .78) / (H * .21)) ** 2))
    img += glow[..., None] * np.array([150, 98, 42], np.float32) * .62
    top = np.exp(-(((xx - W / 2) / (W * .7)) ** 2 + (yy / (H * .14)) ** 2))
    img += top[..., None] * np.array([120, 90, 45], np.float32) * .22
    for _ in range(150):
        x, y = rng.random() * W, rng.random() * H; r = .8 + rng.random() * 2.2
        a = .12 + rng.random() * .4
        cv2.circle(img, (int(x), int(y)), int(round(r)), tuple(float(c) * a for c in GOLD), -1, cv2.LINE_AA)
    b = busto.busto_rgba()
    bw = W; bh = round(b.height * bw / b.width)
    b = b.resize((bw, bh), Image.LANCZOS)
    arr = np.asarray(b).astype(np.float32)
    y0 = H - bh - 40
    a = arr[..., 3:4] / 255.0
    img[y0:y0 + bh] = img[y0:y0 + bh] * (1 - a) + arr[..., :3] * a
    return finish(img, rng, vig=0.42)


def bg_marmore():
    """Mármore preto com veios dourados: veios longos e diagonais (turbulência moderada),
    com brilho suave em volta. Turbulência alta demais vira "mapa de curvas de nível"."""
    rng = np.random.default_rng(14)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    n = fbm(rng, 640) - 0.5
    n2 = fbm(rng, 300) - 0.5
    n3 = fbm(rng, 140) - 0.5
    img = np.zeros((H, W, 3), np.float32); img[:] = (9, 8, 7)
    img += ((fbm(rng, 420) - 0.5)[..., None] * 16)           # nuvens cinzentas do mármore
    # veios principais: bandas diagonais deformadas por ruído suave + ruído fino nas bordas
    ph = xx * 0.0046 + yy * 0.0028 + n * 4.2 + n3 * 0.55
    main = np.clip(1 - np.abs(np.sin(ph)) / 0.020, 0, 1) ** 1.5
    # veios secundários, mais finos, em outra direção
    ph2 = xx * -0.0030 + yy * 0.0052 + n2 * 3.4 + n3 * 0.5
    sec = np.clip(1 - np.abs(np.sin(ph2)) / 0.011, 0, 1) ** 1.6 * 0.6
    # só aparecem em parte do quadro (veio nasce e some, como no mármore de verdade)
    mask1 = np.clip((smooth_noise(rng, 520) - 0.38) * 3.2, 0, 1)
    mask2 = np.clip((smooth_noise(rng, 380) - 0.45) * 3.4, 0, 1)
    k = np.clip(main * (0.25 + 0.75 * mask1) + sec * mask2, 0, 1)
    tone = np.clip(0.3 + 0.7 * (n3 + 0.5), 0, 1)[..., None]
    col = DEEP * (1 - tone) + GOLD * tone
    halo = cv2.GaussianBlur(k, (0, 0), 7) * 0.5
    img += (k[..., None] * 0.95 + halo[..., None] * 0.5) * col
    return finish(img, rng, vig=0.6, grain=2.2)


def bg_essencia():
    rng = np.random.default_rng(9)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    img = np.zeros((H, W, 3), np.float32); img[:] = (9, 8, 7)
    # trama de losangos bem fina e discreta
    s = 84.0
    u = (xx + yy) / s; v = (xx - yy) / s
    lat = np.minimum(np.abs(u - np.round(u)), np.abs(v - np.round(v))) * s * .5
    line = np.clip(1 - lat / 1.3, 0, 1)
    fade = np.exp(-(((xx - W / 2) / (W * .62)) ** 2 + ((yy - H * .5) / (H * .36)) ** 2))
    img += (line * fade * 26)[..., None] * (GOLD / 255.0)
    glow = np.exp(-(((xx - W / 2) / (W * .55)) ** 2 + ((yy - H * .5) / (H * .2)) ** 2))
    img += glow[..., None] * np.array([150, 98, 42], np.float32) * .38
    return finish(img, rng, vig=0.5)


FONTS = {
    "c500i": b64(ROOT / "assets/fonts/cormorant-garamond-500-italic.woff2", "font/woff2"),
    "c500": b64(ROOT / "assets/fonts/cormorant-garamond-500.woff2", "font/woff2"),
    "j400": b64(ROOT / "assets/fonts/jost-400.woff2", "font/woff2"),
}
LOGO = b64(ROOT / "assets/img/verite-logo-full.webp", "image/webp")
EMB = b64(ROOT / "assets/img/verite-emblem.webp", "image/webp")

CSS = """
@font-face{font-family:'CG';font-style:italic;font-weight:500;src:url(%(c500i)s) format('woff2')}
@font-face{font-family:'CG';font-style:normal;font-weight:500;src:url(%(c500)s) format('woff2')}
@font-face{font-family:'Jo';font-weight:400;src:url(%(j400)s) format('woff2')}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1170px;height:2532px;overflow:hidden;background:#0a0908}
.bg{position:absolute;inset:0;background-size:cover}
.fr{position:absolute;inset:46px;border:2px solid rgba(177,138,79,.55);pointer-events:none}
.fr::after{content:"";position:absolute;inset:14px;border:1.5px solid rgba(177,138,79,.28)}
.dm{position:absolute;width:20px;height:20px;background:#0a0908;border:2px solid #b18a4f;transform:rotate(45deg)}
.c{position:absolute;left:0;right:0;text-align:center}
""" % FONTS

HTML = {
    "ouro": """
<div class=bg></div><div class=fr></div>
<i class=dm style="left:36px;top:36px"></i><i class=dm style="right:36px;top:36px"></i><i class=dm style="left:36px;bottom:36px"></i><i class=dm style="right:36px;bottom:36px"></i>
<img class=c src="%(logo)s" style="top:1180px;left:305px;width:560px;filter:drop-shadow(0 0 40px rgba(217,189,133,.28))">
<p class=c style="top:2230px;font:italic 500 46px 'CG';color:#d9bd85;letter-spacing:.02em">A verdade está na sua essência.</p>
""",
    "marmore": """
<div class=bg></div>
<img class=c src="%(emb)s" style="top:2140px;left:515px;width:140px;opacity:.9;filter:drop-shadow(0 0 22px rgba(0,0,0,.7))">
""",
    "verix": """
<div class=bg></div><div class=fr></div>
<i class=dm style="left:36px;top:36px"></i><i class=dm style="right:36px;top:36px"></i><i class=dm style="left:36px;bottom:36px"></i><i class=dm style="right:36px;bottom:36px"></i>
<img class=c src="%(logo)s" style="top:760px;left:345px;width:480px;filter:drop-shadow(0 0 40px rgba(217,189,133,.25))">
<p class=c style="top:1370px;font:italic 500 44px 'CG';color:#d9bd85;letter-spacing:.02em">A verdade está na sua essência.</p>
""",
    "essencia": """
<div class=bg></div><div class=fr></div>
<i class=dm style="left:36px;top:36px"></i><i class=dm style="right:36px;top:36px"></i><i class=dm style="left:36px;bottom:36px"></i><i class=dm style="right:36px;bottom:36px"></i>
<img class=c src="%(emb)s" style="top:790px;left:495px;width:180px;opacity:.95">
<p class=c style="top:1060px;font:italic 500 138px/1.04 'CG';color:#e3c98d;text-shadow:0 4px 40px rgba(0,0,0,.6)">A verdade<br>está na sua<br>essência.</p>
<p class=c style="top:1560px;font:400 30px 'Jo';letter-spacing:.7em;padding-left:.7em;color:#b18a4f">VERITÉ</p>
""",
}


def render(pg, name, bg_img):
    tmp = pathlib.Path(tempfile.mkdtemp())
    bgp = tmp / "bg.png"
    cv2.imwrite(str(bgp), cv2.cvtColor(bg_img, cv2.COLOR_RGB2BGR))
    body = HTML[name] % {"logo": LOGO, "emb": EMB}
    html = "<!doctype html><meta charset=utf-8><style>%s .bg{background-image:url(%s)}</style><body>%s</body>" % (
        CSS, "data:image/png;base64," + base64.b64encode(bgp.read_bytes()).decode(), body)
    pg.set_content(html, wait_until="load")
    pg.evaluate("document.fonts.ready")
    pg.wait_for_timeout(400)
    png = tmp / (name + ".png")
    pg.screenshot(path=str(png))
    im = Image.open(png).convert("RGB")
    assert im.size == (W, H), im.size
    im.save(OUT / ("verite-%s.jpg" % name), "JPEG", quality=88, optimize=True, progressive=True, subsampling=0)
    mini = im.resize((240, 519), Image.LANCZOS)
    mini.save(OUT / ("verite-%s-mini.webp" % name), "WEBP", quality=78, method=6)
    return OUT / ("verite-%s.jpg" % name)


def main():
    bgs = {"ouro": bg_ouro(), "marmore": bg_marmore(), "essencia": bg_essencia(), "verix": bg_verix()}
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome")
        pg = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
        for name, img in bgs.items():
            f = render(pg, name, img)
            print("ok", f.relative_to(ROOT), round(f.stat().st_size / 1024), "KB")
        b.close()


if __name__ == "__main__":
    main()
