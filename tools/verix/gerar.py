# -*- coding: utf-8 -*-
"""Gera assets/js/verix.js (mascote visual da Verité) a partir dos modelos desta pasta.

Uso:  python tools/verix/gerar.py
  arte.py               desenho do mascote (SVG gerado por código; versão leve para o site)
  verix.template.css    estilos do mascote (escopo .vx)
  verix.template.js     comportamento (olhar, reações, cochilo)
Esta pasta (tools/) não vai para o ar (.vercelignore); só o assets/js/verix.js gerado vai.
"""
import json, pathlib, re, sys
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import arte

root = HERE.parent.parent
svg = arte.site_svg()
css = (HERE / "verix.template.css").read_text(encoding="utf-8")
css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
css = re.sub(r"\s+", " ", css)
css = re.sub(r"\s*([{};:,>])\s*", r"\1", css).strip()
js = (HERE / "verix.template.js").read_text(encoding="utf-8")
js = js.replace("__CSS__", json.dumps(css, ensure_ascii=True)).replace("__SVG__", json.dumps(svg, ensure_ascii=True))
out = root / "assets" / "js" / "verix.js"
out.write_text(js, encoding="utf-8", newline="\n")
print("ok", out.relative_to(root), round(out.stat().st_size / 1024, 1), "KB")
