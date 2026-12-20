# -*- coding: utf-8 -*-
"""Recorta o personagem Verix (fonte/verix-personagem-fundo-preto.png) em camadas para o site.

Camadas (todas do mesmo tamanho, empilhadas):  rabo (atras) < corpo < cabeca < palpebra
Gera tambem a area de clique (silhueta simplificada) e as medidas que o JS/CSS usam.
Uso (chamado por gerar.py):  rig.build(pasta_saida) -> dict com nomes de arquivo e medidas
"""
import hashlib, pathlib
import numpy as np
import cv2
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

HERE = pathlib.Path(__file__).resolve().parent
SRC = HERE / "fonte" / "verix-personagem-fundo-preto.png"
SCALE = 0.34          # 1120 px de origem -> ~380 px (nitido em telas 2x com ~150 px de largura)

# --- geometria (em pixels da imagem original 1120x1346) ---
# linha de corte da cabeca: de onde o rosto encontra o capuz/peito (esquerda -> direita)
CUT_HEAD = [(150, 430), (340, 430), (385, 424), (410, 430), (440, 440), (480, 449), (520, 449),
            (560, 442), (600, 425), (640, 399), (685, 361), (705, 343), (730, 334), (820, 326)]
HEAD_PIVOT = (540, 440)
# raiz do rabo: onde ele some atras da mao/calca
TAIL_A, TAIL_B = (722, 800), (792, 948)
TAIL_SEED = (1040, 720)
EYE = dict(c=(390, 300), ax=(52, 37), ang=-18)   # olho aberto (para a palpebra)


def alpha_from_black(rgb):
    """Fundo preto -> transparente. Flood a partir da borda (so o fundo conectado some, o pelo preto
    do personagem fica) e 2 px de erosao para tirar o halo escuro/pontilhado que a IA deixa na silhueta."""
    bgish = rgb.max(axis=2) <= 22
    lab, _ = ndi.label(bgish)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border))
    am = Image.fromarray(np.where(bg, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    am = am.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
    return np.asarray(am).astype(np.float32) / 255.0


def poly_mask(shape, pts):
    m = np.zeros(shape, np.uint8)
    cv2.fillPoly(m, [np.array(pts, np.int32)], 255)
    return m.astype(np.float32) / 255.0


def feather(m, r):
    return np.clip(cv2.GaussianBlur(m, (0, 0), r), 0, 1) if r > 0 else m


def build(out_dir):
    out_dir = pathlib.Path(out_dir); out_dir.mkdir(parents=True, exist_ok=True)
    rgb = np.asarray(Image.open(SRC).convert("RGB"))
    H, W, _ = rgb.shape
    alpha = alpha_from_black(rgb)
    sh = (H, W)

    # ---------- cabeca ----------
    top = [(150, -20), (840, -20)]
    P = poly_mask(sh, [(150, -20)] + CUT_HEAD[::-1][::-1] + [(840, -20)][::-1] if False else
                  CUT_HEAD + [(840, 326), (840, -20), (150, -20)])
    Pext = cv2.dilate(P, np.ones((29, 29), np.uint8))           # +14 px sobrepoe o corpo
    L = np.zeros(sh, np.uint8)
    cv2.polylines(L, [np.array(CUT_HEAD, np.int32)], False, 255, 41)
    band = (L > 0).astype(np.float32) * (P > 0.5)                # 20 px de rosto que ficam no corpo
    erase = np.clip(P - band, 0, 1)
    erase = feather(erase, 1.2)
    head_a = alpha * feather(Pext, 1.0)
    body_a = alpha * (1 - erase)

    # ---------- rabo ----------
    ax, ay = TAIL_A; bx, by = TAIL_B
    nrm = np.array([by - ay, -(bx - ax)], np.float32); nrm /= np.linalg.norm(nrm)   # aponta p/ o lado do rabo?
    mid = np.array([(ax + bx) / 2, (ay + by) / 2], np.float32)
    seed = np.array(TAIL_SEED, np.float32)
    if np.dot(seed - mid, nrm) < 0: nrm = -nrm
    yy, xx = np.mgrid[0:H, 0:W]
    side = ((xx - mid[0]) * nrm[0] + (yy - mid[1]) * nrm[1]) > 0
    solid = (alpha > 0.04)
    cutline = np.zeros(sh, np.uint8)
    u = (np.array(TAIL_B, np.float32) - np.array(TAIL_A, np.float32)); u /= np.linalg.norm(u)
    a2 = (np.array(TAIL_A, np.float32) - u * 40).astype(int); b2 = (np.array(TAIL_B, np.float32) + u * 60).astype(int)
    cv2.line(cutline, tuple(int(v) for v in a2), tuple(int(v) for v in b2), 255, 5)   # corte maior que o rabo: nao sobra ponte
    lab, _ = ndi.label(solid & (cutline == 0) & side)
    assert solid[TAIL_SEED[1], TAIL_SEED[0]], "TAIL_SEED fora do desenho"
    comp = lab == lab[TAIL_SEED[1], TAIL_SEED[0]]
    assert comp.sum() < 120000 and comp[500, 500] == 0, "rabo ligado ao corpo: ajustar TAIL_A/TAIL_B"
    comp = cv2.dilate(comp.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & side & solid
    tail_m = feather(comp.astype(np.float32), 0.7)
    tail_a = alpha * tail_m
    body_a = body_a * (1 - tail_m)
    # prolongamento do rabo por baixo do corpo (cor de pelo escuro), so onde ha corpo por cima
    d = -nrm                                                          # para dentro do corpo
    quad = [TAIL_A, TAIL_B, (bx + d[0] * 34, by + d[1] * 34), (ax + d[0] * 34, ay + d[1] * 34)]
    ext = poly_mask(sh, quad) * (body_a > 0.9).astype(np.float32)
    fur = np.median(rgb[comp][:, :3], axis=0)
    ext_rgb = np.empty_like(rgb, dtype=np.float32); ext_rgb[:] = fur

    # ---------- palpebra ----------
    em = np.zeros(sh, np.uint8)
    cv2.ellipse(em, EYE["c"], EYE["ax"], EYE["ang"], 0, 360, 255, -1)
    em = cv2.dilate(em, np.ones((5, 5), np.uint8))
    painted = cv2.inpaint(rgb, em, 9, cv2.INPAINT_TELEA)
    lid_rgb = painted.astype(np.float32)
    lid_a = feather((em > 0).astype(np.float32), 2.2)
    # linha do olho fechado (arco para baixo) em tom escuro quente
    ln = np.zeros(sh, np.float32)
    cx, cy = EYE["c"]
    arc = np.array([[cx + t * 44, cy + 6 + (1 - (t) ** 2) * 9 - t * 7] for t in np.linspace(-1, 1, 30)], np.int32)
    cv2.polylines(ln, [arc], False, 1.0, 4, cv2.LINE_AA)
    ln = feather(ln, 1.1)
    lid_rgb = lid_rgb * (1 - ln[..., None] * .85) + np.array([8, 6, 5], np.float32) * (ln[..., None] * .85)

    # ---------- recorte ao redor do desenho + exportacao ----------
    full_a = np.clip(np.maximum.reduce([body_a, head_a, tail_a]), 0, 1)
    ys, xs = np.where(full_a > 0.05)
    pad = 6
    x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad, W)
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad, H)
    cw, ch = x1 - x0, y1 - y0
    ow, oh = int(round(cw * SCALE)), int(round(ch * SCALE))

    def save(name, rgb_arr, a_arr):
        rgba = np.dstack([np.clip(rgb_arr, 0, 255).astype(np.uint8), (np.clip(a_arr, 0, 1) * 255).astype(np.uint8)])
        im = Image.fromarray(rgba[y0:y1, x0:x1], "RGBA").resize((ow, oh), Image.LANCZOS)
        tmp = out_dir / (name + ".webp")
        im.save(tmp, "WEBP", quality=84, alpha_quality=92, method=6)
        h = hashlib.sha1(tmp.read_bytes()).hexdigest()[:8]
        final = out_dir / f"{name}.{h}.webp"
        tmp.replace(final)
        return final.name

    rgbf = rgb.astype(np.float32)
    files = {
        "tail": save("verix-rabo", np.where(comp[..., None], rgbf, ext_rgb), np.maximum(tail_a, ext)),
        "body": save("verix-corpo", rgbf, body_a),
        "head": save("verix-cabeca", rgbf, head_a),
        "lid": save("verix-palpebra", lid_rgb, lid_a * head_a.clip(0, 1)),
    }

    # ---------- area de clique: silhueta simplificada em % ----------
    sil = (full_a[y0:y1, x0:x1] > 0.3).astype(np.uint8)
    sil = cv2.morphologyEx(sil, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
    cs, _ = cv2.findContours(sil, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    c = max(cs, key=cv2.contourArea)
    ap = cv2.approxPolyDP(c, 12.0, True)[:, 0, :]
    poly = ",".join(f"{px / cw * 100:.1f}% {py / ch * 100:.1f}%" for px, py in ap)

    def pct(p): return ((p[0] - x0) / cw * 100, (p[1] - y0) / ch * 100)
    return dict(files=files, w=ow, h=oh, aspect=f"{cw}/{ch}", poly=poly, npts=len(ap),
                head_pivot=pct(HEAD_PIVOT), tail_pivot=pct(tuple(mid)),
                face=pct((470, 290)), eye=pct(EYE["c"]), crop=(int(x0), int(y0), int(cw), int(ch)))


if __name__ == "__main__":
    import sys, json
    r = build(sys.argv[1] if len(sys.argv) > 1 else "_rig_teste")
    print(json.dumps({k: v for k, v in r.items() if k != "poly"}, indent=1)); print("poly pts:", r["npts"])
