# -*- coding: utf-8 -*-
"""Recorta o BUSTO do Vérix (da cabeça até a barriga, sem as pernas e sem os tênis)
para usar no Passaporte do Nariz, no cartão e no papel de parede.

Uso:  python tools/verix/busto.py
Saída: assets/img/verix-busto.webp (640 px de largura, fundo transparente)
A arte é a mesma do mascote (fonte/verix-personagem-fundo-preto.png), sem redesenhar
nada; só corta e esmaece a parte de baixo. O papel de parede usa busto_rgba() direto.
"""
import pathlib, sys
import numpy as np
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import rig  # noqa: E402

ROOT = HERE.parent.parent
CUT = 820          # altura (px da arte original 1120x1346) onde o busto termina
FADE = 200         # o final dele vai sumindo nesses px


def busto_rgba():
    """Busto em tamanho original (1120 x CUT), RGBA, com a base esmaecida."""
    rgb = np.asarray(Image.open(rig.SRC).convert("RGB"))
    a = rig.alpha_from_black(rgb)[:CUT].copy()
    fade = np.ones(CUT, np.float32)
    fade[CUT - FADE:] = np.linspace(1, 0, FADE) ** 1.4
    a *= fade[:, None]
    out = np.dstack([rgb[:CUT], (a * 255).astype(np.uint8)])
    return Image.fromarray(out, "RGBA")


if __name__ == "__main__":
    im = busto_rgba()
    w = 640
    small = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    dest = ROOT / "assets" / "img" / "verix-busto.webp"
    small.save(dest, "WEBP", quality=86, alpha_quality=92, method=6)
    print("ok", dest.relative_to(ROOT), small.size, round(dest.stat().st_size / 1024, 1), "KB")
