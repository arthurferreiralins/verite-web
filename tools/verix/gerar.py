# -*- coding: utf-8 -*-
"""Gera o mascote visual da Verité: assets/js/verix.js + assets/img/verix/*.webp

Uso:  python tools/verix/gerar.py
  fonte/…png            arte do personagem (pantera de moletom), fundo preto
  rig.py                recorta em camadas (rabo, corpo, cabeça, pálpebra) e mede a silhueta
  verix.template.css    estilos do mascote (escopo .vx)
  verix.template.js     comportamento (olhar, reações, piscar, cochilo)
Esta pasta (tools/) não vai para o ar (.vercelignore); só o que ele gera vai.
"""
import json, pathlib, re, sys
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import rig

root = HERE.parent.parent
img_dir = root / "assets" / "img" / "verix"
if img_dir.exists():
    for f in img_dir.glob("*.webp"):
        f.unlink()
r = rig.build(img_dir)

css = (HERE / "verix.template.css").read_text(encoding="utf-8")
css = (css.replace("__ASPECT__", r["aspect"])
          .replace("__HEADX__", f"{r['head_pivot'][0]:.1f}").replace("__HEADY__", f"{r['head_pivot'][1]:.1f}")
          .replace("__TAILX__", f"{r['tail_pivot'][0]:.1f}").replace("__TAILY__", f"{r['tail_pivot'][1]:.1f}")
          .replace("__POLY__", r["poly"]))
css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
css = re.sub(r"\s+", " ", css)
css = re.sub(r"\s*([{};:,>])\s*", r"\1", css).strip()
geo = {"fx": round(r["face"][0], 1), "fy": round(r["face"][1], 1)}
js = (HERE / "verix.template.js").read_text(encoding="utf-8")
js = (js.replace("__CSS__", json.dumps(css, ensure_ascii=True))
        .replace("__FILES__", json.dumps(r["files"]))
        .replace("__GEO__", json.dumps(geo)))
out = root / "assets" / "js" / "verix.js"
out.write_text(js, encoding="utf-8", newline="\n")
tot = sum(f.stat().st_size for f in img_dir.glob("*.webp"))
print("ok", out.relative_to(root), round(out.stat().st_size / 1024, 1), "KB | imagens", len(r["files"]), round(tot / 1024, 1), "KB | silhueta", r["npts"], "pontos")
