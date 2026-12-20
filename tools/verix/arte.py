# -*- coding: utf-8 -*-
"""Gera o SVG mestre do mascote "Vérix IA" (proposta) — preto + ouro da Verité.

Uso:  python build.py            -> escreve ../export/verix-ia.svg
Cada expressão é um grupo; a classe no <svg> escolhe qual aparece:
  e-open | e-happy | e-wink | e-think      (olhos)
  m-smile | m-talk                         (boca)
"""
import sys, pathlib

HEAD_HALF_STR = ("M 499 262 L 500 262 C 565 262 622 278 664 304 C 680 270 704 240 736 222 C 758 210 786 218 790 244 "
             "C 794 276 790 308 780 338 C 808 382 818 440 802 500 L 830 530 L 798 538 L 814 582 L 776 578 "
             "C 750 668 650 724 500 724 L 499 724 Z")
OUT = pathlib.Path(__file__).resolve().parent.parent / "export"

# --- paleta oficial do site (assets/css/style.css) -------------------------------------------
BLACK = "#0c0c0d"
GOLD = "#b18a4f"
GOLD_L = "#d9bd85"
GOLD_D = "#8a6a37"

def mirror(inner):
    """Espelha um bloco no eixo x=500."""
    return f'<g transform="translate(1000 0) scale(-1 1)">{inner}</g>'

def both(inner):
    return inner + mirror(inner)

# ------------------------------------------------------------------------------------------
DEFS = f"""
<defs>
  <!-- metal dourado -->
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#f6e7b8"/><stop offset=".32" stop-color="{GOLD_L}"/>
    <stop offset=".68" stop-color="{GOLD}"/><stop offset="1" stop-color="{GOLD_D}"/>
  </linearGradient>
  <linearGradient id="goldV" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f6e7b8"/><stop offset=".45" stop-color="{GOLD_L}"/><stop offset="1" stop-color="{GOLD}"/>
  </linearGradient>
  <linearGradient id="goldH" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="{GOLD_D}"/><stop offset=".5" stop-color="#f1dba2"/><stop offset="1" stop-color="{GOLD_D}"/>
  </linearGradient>

  <!-- pelo preto: luz de cima, borda mais escura -->
  <radialGradient id="fur" gradientUnits="userSpaceOnUse" cx="500" cy="400" r="400">
    <stop offset="0" stop-color="#303036"/><stop offset=".5" stop-color="#1b1b1f"/><stop offset="1" stop-color="#0b0b0c"/>
  </radialGradient>
  <radialGradient id="muzzle" gradientUnits="userSpaceOnUse" cx="500" cy="585" r="120">
    <stop offset="0" stop-color="#2f2f35"/><stop offset="1" stop-color="#1a1a1e"/>
  </radialGradient>
  <linearGradient id="earIn" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#7a5a30"/><stop offset="1" stop-color="#2a1c0e"/>
  </linearGradient>
  <linearGradient id="rim" gradientUnits="userSpaceOnUse" x1="0" y1="200" x2="0" y2="730">
    <stop offset="0" stop-color="{GOLD_L}" stop-opacity=".95"/><stop offset=".4" stop-color="{GOLD}" stop-opacity=".6"/>
    <stop offset=".75" stop-color="{GOLD}" stop-opacity=".38"/><stop offset="1" stop-color="{GOLD_D}" stop-opacity=".25"/>
  </linearGradient>
  <linearGradient id="whisk" gradientUnits="userSpaceOnUse" x1="430" y1="0" x2="150" y2="0">
    <stop offset="0" stop-color="{GOLD_L}" stop-opacity=".95"/><stop offset="1" stop-color="{GOLD_L}" stop-opacity=".15"/>
  </linearGradient>
  <linearGradient id="cloth" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#232327"/><stop offset=".55" stop-color="#131315"/><stop offset="1" stop-color="#0a0a0b"/>
  </linearGradient>
  <linearGradient id="collar" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2a2a2f"/><stop offset="1" stop-color="#111113"/>
  </linearGradient>

  <!-- olho -->
  <radialGradient id="iris" cx=".40" cy=".36" r=".78">
    <stop offset="0" stop-color="#fff0bf"/><stop offset=".28" stop-color="#f0d9a0"/>
    <stop offset=".62" stop-color="{GOLD}"/><stop offset="1" stop-color="#5e4620"/>
  </radialGradient>
  <linearGradient id="lidShade" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".5" stop-color="#000" stop-opacity="0"/>
  </linearGradient>
  <clipPath id="headClip"><path d="HEADHALF"/><path transform="translate(1000 0) scale(-1 1)" d="HEADHALF"/></clipPath>
  <clipPath id="eyeClip"><path id="eyeShape" d="M -64 -2 C -54 -38 -16 -52 16 -46 C 46 -40 62 -18 60 12 C 50 40 16 54 -18 50 C -46 46 -60 26 -64 -2 Z"/></clipPath>

  <!-- brilho -->
  <radialGradient id="halo" cx="500" cy="470" r="470" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="{GOLD_L}" stop-opacity=".20"/><stop offset=".6" stop-color="{GOLD}" stop-opacity=".06"/><stop offset="1" stop-color="{GOLD}" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="wispG" gradientUnits="userSpaceOnUse" x1="0" y1="890" x2="0" y2="420">
    <stop offset="0" stop-color="{GOLD_L}" stop-opacity="0"/><stop offset=".3" stop-color="#f6e7b8" stop-opacity=".95"/>
    <stop offset=".75" stop-color="{GOLD_L}" stop-opacity=".7"/><stop offset="1" stop-color="{GOLD_L}" stop-opacity="0"/>
  </linearGradient>
  <filter id="glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>

  <!-- estrela de 4 pontas (o ✦ da marca), centrada em 0,0, raio 1 -->
  <path id="star" d="M 0 -1 C .06 -.34 .34 -.06 1 0 C .34 .06 .06 .34 0 1 C -.06 .34 -.34 .06 -1 0 C -.34 -.06 -.06 -.34 0 -1 Z"/>

  <!-- emblema V + voluta de perfume (logo real), centrado em 0,0, ~100 de largura -->
  <g id="vmark">
    <path d="M -46 -44 L -3 -44 L -3 -40.5 L -9 -40.5 L 13 33 L 6 47 L -36 -40.5 L -46 -40.5 Z"/>
    <path d="M 21 -44 L 48 -44 L 48 -40.5 L 41 -40.5 L 14 34 L 11 31 L 33 -40.5 L 21 -40.5 Z"/>
    <path d="M 15 -36 C 3 -18 26 -8 22 10 C 20 21 14 29 12 40 C 19 29 31 19 29 6 C 27 -9 6 -16 15 -36 Z"/>
  </g>
</defs>
"""

DEFS = DEFS.replace("HEADHALF", HEAD_HALF_STR)

# ------------------------------------------------------------------------------------------
# fundo: halo + voluta de perfume + brilhos
# ------------------------------------------------------------------------------------------
BACK = f"""
<g id="back">
  <ellipse cx="500" cy="500" rx="470" ry="470" fill="url(#halo)"/>
  <!-- voluta (mesma curva em S do logo) -->
  <g class="wisp">
    <path d="M 868 884 C 810 806 914 728 892 642 C 874 574 826 542 858 428 C 842 542 886 578 908 642 C 936 726 838 806 868 884 Z" fill="{GOLD_L}" opacity=".5" filter="url(#glow)"/>
    <path d="M 868 884 C 810 806 914 728 892 642 C 874 574 826 542 858 428 C 842 542 886 578 908 642 C 936 726 838 806 868 884 Z" fill="url(#wispG)"/>
    <path d="M 836 722 C 808 672 868 632 852 574 C 880 628 818 668 836 722 Z" fill="url(#wispG)" opacity=".8"/>
  </g>
  <g class="spark s1" fill="{GOLD_L}"><use href="#star" transform="translate(884 318) scale(22)"/></g>
  <g class="spark s2" fill="{GOLD_L}"><use href="#star" transform="translate(938 470) scale(11)"/></g>
  <g class="spark s3" fill="{GOLD}"><use href="#star" transform="translate(806 262) scale(8)"/></g>
  <g class="spark s2" fill="{GOLD_L}"><use href="#star" transform="translate(112 392) scale(17)"/></g>
  <g class="spark s3" fill="{GOLD}"><use href="#star" transform="translate(150 292) scale(9)"/></g>
  <g class="spark s1" fill="{GOLD}"><use href="#star" transform="translate(84 520) scale(8)"/></g>
</g>
"""

# ------------------------------------------------------------------------------------------
# corpo (busto): jaqueta preta com gola alta, frisos dourados, corrente e medalhão com o V
# ------------------------------------------------------------------------------------------
shoulder = ("M 500 735 L 585 735 C 640 742 702 758 760 790 C 822 824 856 906 862 1000 L 500 1000 Z")
BODY = f"""
<g id="body" class="bodyg">
  <path d="{shoulder}" fill="url(#cloth)"/>
  <path d="M 500 735 L 415 735 C 360 742 298 758 240 790 C 178 824 144 906 138 1000 L 500 1000 Z" fill="url(#cloth)"/>
  <path d="M 585 735 C 640 742 702 758 760 790 C 822 824 856 906 862 1000" fill="none" stroke="{GOLD}" stroke-opacity=".42" stroke-width="3" stroke-linecap="round"/>
  <path d="M 415 735 C 360 742 298 758 240 790 C 178 824 144 906 138 1000" fill="none" stroke="{GOLD}" stroke-opacity=".42" stroke-width="3" stroke-linecap="round"/>
  <!-- friso dourado ao longo do ombro -->
  <path d="M 668 768 C 730 790 786 836 806 920" fill="none" stroke="url(#gold)" stroke-width="5" stroke-linecap="round"/>
  <path d="M 332 768 C 270 790 214 836 194 920" fill="none" stroke="url(#gold)" stroke-width="5" stroke-linecap="round"/>
  <path d="M 684 784 C 742 806 792 850 810 930" fill="none" stroke="{GOLD}" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>
  <path d="M 316 784 C 258 806 208 850 190 930" fill="none" stroke="{GOLD}" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>

  <!-- gola alta -->
  <ellipse cx="500" cy="768" rx="180" ry="68" fill="url(#collar)"/>
  <ellipse cx="500" cy="756" rx="130" ry="44" fill="#050506"/>
  <!-- pescoço -->
  <path d="M 412 690 L 588 690 L 630 756 A 130 44 0 0 1 370 756 Z" fill="url(#fur)"/>
  <path d="M 412 690 L 588 690 L 630 756 A 130 44 0 0 1 370 756 Z" fill="#000" opacity=".28"/>
  <!-- borda frontal da gola -->
  <path d="M 320 768 A 180 68 0 0 0 680 768 L 630 756 A 130 44 0 0 1 370 756 Z" fill="url(#collar)"/>
  <path d="M 320 768 A 180 68 0 0 0 680 768" fill="none" stroke="url(#goldH)" stroke-width="4"/>
  <path d="M 370 756 A 130 44 0 0 0 630 756" fill="none" stroke="{GOLD}" stroke-opacity=".7" stroke-width="2.4"/>

  <!-- corrente -->
  <path d="M 380 768 C 378 880 456 884 494 826" fill="none" stroke="url(#gold)" stroke-width="5" stroke-dasharray="8 3.2" stroke-linecap="round"/>
  <path d="M 620 768 C 622 880 544 884 506 826" fill="none" stroke="url(#gold)" stroke-width="5" stroke-dasharray="8 3.2" stroke-linecap="round"/>
  <!-- medalhão -->
  <g id="medal" transform="translate(500 908)">
    <rect x="-10" y="-86" width="20" height="18" rx="8" fill="none" stroke="url(#gold)" stroke-width="5.5"/>
    <circle r="72" fill="url(#gold)"/>
    <circle r="64" fill="#0b0b0c"/>
    <circle r="64" fill="none" stroke="{GOLD_D}" stroke-width="1.5"/>
    <circle r="57" fill="none" stroke="{GOLD}" stroke-opacity=".5" stroke-width="1"/>
    <use href="#vmark" fill="url(#goldV)" transform="translate(0 3) scale(.72)"/>
  </g>
  <!-- sombra do queixo sobre a gola -->
  <ellipse cx="500" cy="728" rx="150" ry="28" fill="#000" opacity=".5" filter="url(#soft)"/>
</g>
"""

# ------------------------------------------------------------------------------------------
# cabeça
# ------------------------------------------------------------------------------------------
HEAD_HALF = ("M 499 262 L 500 262 C 565 262 622 278 664 304 C 680 270 704 240 736 222 C 758 210 786 218 790 244 "
             "C 794 276 790 308 780 338 C 808 382 818 440 802 500 L 830 530 L 798 538 L 814 582 L 776 578 "
             "C 750 668 650 724 500 724 L 499 724 Z")

EAR_IN = ("M 682 288 C 694 264 712 244 736 234 C 754 228 770 236 774 252 C 776 272 772 294 764 316 "
          "C 734 310 706 302 682 288 Z")

head_fill = f"""
  <path d="{HEAD_HALF}" fill="url(#fur)"/>
  <path d="{EAR_IN}" fill="url(#earIn)"/>
  <path d="M 682 288 C 694 264 712 244 736 234 C 754 228 770 236 774 252" fill="none" stroke="{GOLD}" stroke-opacity=".55" stroke-width="2"/>
  <!-- tufos de pelo nas bochechas -->
  <path d="M 770 470 C 786 482 794 498 796 514" fill="none" stroke="#3a3a41" stroke-width="3" stroke-linecap="round" opacity=".7"/>
  <path d="M 752 506 C 770 520 780 538 782 556" fill="none" stroke="#3a3a41" stroke-width="3" stroke-linecap="round" opacity=".6"/>
  <path d="M 700 330 C 716 342 722 356 724 372" fill="none" stroke="#3a3a41" stroke-width="3" stroke-linecap="round" opacity=".55"/>
  <path d="M 672 318 C 684 330 688 342 690 356" fill="none" stroke="#3a3a41" stroke-width="3" stroke-linecap="round" opacity=".45"/>
"""
HEAD_BASE = both(head_fill)

# reflexo de luz dourado contornando toda a silhueta
RIM = both(f"""
  <path d="M 500 262 C 565 262 622 278 664 304 C 680 270 704 240 736 222 C 758 210 786 218 790 244 C 794 276 790 308 780 338 C 808 382 818 440 802 500 L 830 530 L 798 538 L 814 582 L 776 578 C 750 668 650 724 500 724"
        fill="none" stroke="url(#rim)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
""")

# argola dourada na orelha (herdada do Vérix atual) — só no lado direito do espectador
EARRING = f"""
  <path d="M 781 258 C 806 260 808 294 782 300" fill="none" stroke="url(#gold)" stroke-width="8" stroke-linecap="round"/>
  <path d="M 781 258 C 806 260 808 294 782 300" fill="none" stroke="#fff6d4" stroke-opacity=".5" stroke-width="2" stroke-linecap="round" transform="translate(-1 -1)"/>
"""

# focinho
MUZZLE = both(f"""
  <ellipse cx="458" cy="606" rx="68" ry="52" fill="url(#muzzle)"/>
""") + f"""
  <ellipse cx="500" cy="688" rx="62" ry="30" fill="#18181b"/>
  <path d="M 462 556 C 462 540 538 540 538 556 C 538 574 516 594 500 596 C 484 594 462 574 462 556 Z" fill="#2a2024"/>
  <path d="M 462 556 C 462 540 538 540 538 556 C 538 574 516 594 500 596 C 484 594 462 574 462 556 Z" fill="none" stroke="url(#gold)" stroke-width="3"/>
  <ellipse cx="488" cy="553" rx="14" ry="5.5" fill="#fff3cf" opacity=".5" transform="rotate(-8 490 550)"/>
"""

# bigodes dourados
WHISK = both("""
  <g fill="none" stroke="url(#whisk)" stroke-width="2.4" stroke-linecap="round">
    <path d="M 424 600 C 350 580 262 582 168 606"/>
    <path d="M 424 616 C 350 616 270 636 190 674"/>
    <path d="M 430 584 C 372 558 300 546 214 546"/>
  </g>
  <g fill="#b18a4f"><circle cx="440" cy="592" r="3.2"/><circle cx="452" cy="604" r="3.2"/><circle cx="437" cy="607" r="3.2"/></g>
""")

# sobrancelhas / marcas douradas
BROWS = both(f"""
  <path d="M 338 422 C 370 384 432 372 482 394 C 434 390 384 402 338 422 Z" fill="url(#gold)"/>
""")

# ✦ da testa — a "faísca" de IA, mesmo ornamento do logo
FORE_STAR = f"""
<g id="foreStar" class="pulse">
  <use href="#star" fill="{GOLD_L}" opacity=".9" filter="url(#glow)" transform="translate(500 338) scale(34)"/>
  <use href="#star" fill="url(#goldV)" transform="translate(500 338) scale(29)"/>
  <circle cx="500" cy="338" r="3.4" fill="#fffbe9"/>
</g>
"""

# --- olhos -------------------------------------------------------------------------------
def eye_open(side):
    """side: 'L' ou 'R' (R é espelhado). Grupo em coordenadas locais (0,0 = centro do olho)."""
    return f"""
    <g class="eyeBlink">
      <ellipse cx="0" cy="2" rx="74" ry="60" fill="{GOLD}" opacity=".22" filter="url(#glow)"/>
      <path d="M -64 -2 C -54 -38 -16 -52 16 -46 C 46 -40 62 -18 60 12 C 50 40 16 54 -18 50 C -46 46 -60 26 -64 -2 Z" fill="#0a0a0b"/>
      <g clip-path="url(#eyeClip)">
        <rect x="-70" y="-56" width="136" height="112" fill="url(#iris)"/>
        <g class="pupil pupil{side}">
          <ellipse cx="3" cy="3" rx="21" ry="31" fill="#070708"/>
          <ellipse cx="3" cy="3" rx="26" ry="36" fill="none" stroke="#3b2a10" stroke-width="3" opacity=".5"/>
        </g>
        <rect x="-70" y="-56" width="136" height="58" fill="url(#lidShade)"/>
        <use href="#star" fill="#fffbe9" transform="translate(-17 -19) scale(18)"/>
        <circle cx="24" cy="22" r="6" fill="#fffbe9" opacity=".85"/>
      </g>
      <path d="M -64 -2 C -54 -38 -16 -52 16 -46 C 38 -42 52 -30 57 -14" fill="none" stroke="#060607" stroke-width="6" stroke-linecap="round"/>
      <path d="M -64 -2 C -76 -8 -86 -18 -94 -34" fill="none" stroke="url(#gold)" stroke-width="4" stroke-linecap="round"/>
    </g>"""

def eye_happy():
    return f"""
    <path d="M -56 16 C -34 -26 30 -30 54 14" fill="none" stroke="#060607" stroke-width="16" stroke-linecap="round"/>
    <path d="M -56 16 C -34 -26 30 -30 54 14" fill="none" stroke="url(#goldV)" stroke-width="9" stroke-linecap="round"/>
    <path d="M -64 12 C -76 6 -86 -4 -94 -20" fill="none" stroke="url(#gold)" stroke-width="4" stroke-linecap="round"/>"""

def eye_closed():
    return f"""
    <path d="M -58 4 C -36 34 28 38 56 6" fill="none" stroke="#060607" stroke-width="14" stroke-linecap="round"/>
    <path d="M -58 4 C -36 34 28 38 56 6" fill="none" stroke="{GOLD}" stroke-width="5" stroke-linecap="round"/>
    <path d="M -62 2 C -76 -4 -86 -14 -94 -30" fill="none" stroke="url(#gold)" stroke-width="4" stroke-linecap="round"/>"""

LEFT = "translate(408 484) scale(1.08)"
RIGHT = "translate(1000 0) scale(-1 1) translate(408 484) scale(1.08)"

EYES = f"""
<g id="eyes">
  <g class="eyeset show-open"><g transform="{LEFT}">{eye_open('L')}</g><g transform="{RIGHT}">{eye_open('R')}</g></g>
  <g class="eyeset show-happy"><g transform="{LEFT}">{eye_happy()}</g><g transform="{RIGHT}">{eye_happy()}</g></g>
  <g class="eyeset show-wink"><g transform="{LEFT}">{eye_open('L')}</g><g transform="{RIGHT}">{eye_happy()}</g></g>
  <g class="eyeset show-think"><g transform="{LEFT}">{eye_open('L')}</g><g transform="{RIGHT}">{eye_open('R')}</g></g>
  <g class="eyeset show-sleep"><g transform="{LEFT}">{eye_closed()}</g><g transform="{RIGHT}">{eye_closed()}</g></g>
</g>
"""

MOUTH = f"""
<g id="mouth">
  <g class="mset show-smile">
    <path d="M 500 596 L 500 612" fill="none" stroke="{GOLD_D}" stroke-width="4" stroke-linecap="round"/>
    <path d="M 500 612 C 496 636 460 642 432 620" fill="none" stroke="{GOLD_D}" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M 500 612 C 504 636 540 642 568 620" fill="none" stroke="{GOLD_D}" stroke-width="4.5" stroke-linecap="round"/>
  </g>
  <g class="mset show-talk">
    <path d="M 500 596 L 500 610" fill="none" stroke="{GOLD_D}" stroke-width="4" stroke-linecap="round"/>
    <path d="M 446 618 C 462 610 484 610 500 612 C 516 610 538 610 554 618 C 550 658 526 676 500 676 C 474 676 450 658 446 618 Z" fill="#2a0e12" stroke="{GOLD_D}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M 472 660 C 484 647 516 647 528 660 C 516 672 484 672 472 660 Z" fill="#8a4a3c"/>
    <path d="M 462 618 L 538 618" stroke="#f3e9d0" stroke-width="5" stroke-linecap="round" opacity=".92"/>
  </g>
</g>
"""

THINK = f"""
<g class="think-bubble" fill="{GOLD_L}">
  <circle cx="768" cy="168" r="9"/><circle cx="800" cy="140" r="12"/>
  <g transform="translate(850 92)"><rect x="-58" y="-34" width="116" height="68" rx="34" fill="#141416" stroke="{GOLD}" stroke-width="3"/>
    <circle cx="-26" cy="0" r="7"/><circle cx="0" cy="0" r="7"/><circle cx="26" cy="0" r="7"/></g>
</g>
"""

# brilho de luz do rosto (volume)
SHADE = f"""
  <g clip-path="url(#headClip)">
    <ellipse cx="500" cy="296" rx="170" ry="30" fill="#fff" opacity=".05" filter="url(#glow)"/>
    <ellipse cx="500" cy="700" rx="230" ry="60" fill="#000" opacity=".35" filter="url(#glow)"/>
    <ellipse cx="404" cy="548" rx="70" ry="14" fill="#000" opacity=".30" filter="url(#soft)"/>
    <ellipse cx="596" cy="548" rx="70" ry="14" fill="#000" opacity=".30" filter="url(#soft)"/>
    <path d="M 818 470 C 812 548 784 618 716 672 C 770 660 806 606 818 552 Z" fill="#000" opacity=".30"/>
    <path d="M 182 470 C 188 548 216 618 284 672 C 230 660 194 606 182 552 Z" fill="#000" opacity=".30"/>
  </g>
"""

STYLE = """
<style>
  .eyeset,.mset,.think-bubble{display:none}
  svg.e-open .show-open, svg.e-happy .show-happy, svg.e-wink .show-wink, svg.e-think .show-think, svg.e-sleep .show-sleep{display:inline}
  svg.m-smile .show-smile, svg.m-talk .show-talk{display:inline}
  svg.e-think .think-bubble{display:inline}
  svg.e-think .pupilL{transform:translate(-13px,-15px)} svg.e-think .pupilR{transform:translate(13px,-15px)}
  svg.e-think .show-think .eyeBlink{}
  /* animacoes: o HTML liga adicionando a classe anim no elemento raiz */
  .anim .eyeBlink{transform-box:fill-box;transform-origin:center;animation:blink 5.2s infinite}
  .anim .pulse{transform-box:fill-box;transform-origin:center;animation:pulse 3.2s ease-in-out infinite}
  .anim .wisp{animation:drift 7s ease-in-out infinite}
  .anim .spark{transform-box:fill-box;transform-origin:center;animation:tw 3.6s ease-in-out infinite}
  .anim .spark.s2{animation-delay:-1.2s} .anim .spark.s3{animation-delay:-2.4s}
  .anim .headg{animation:breathe 5.5s ease-in-out infinite}
  @keyframes blink{0%,91%,100%{transform:scaleY(1)}94.5%{transform:scaleY(.07)}}
  @keyframes pulse{0%,100%{transform:scale(1);opacity:.92}50%{transform:scale(1.14);opacity:1}}
  @keyframes drift{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}
  @keyframes tw{0%,100%{transform:scale(1);opacity:.55}50%{transform:scale(1.45);opacity:1}}
  @keyframes breathe{0%,100%{translate:0 0}50%{translate:0 -6px}}
  @media (prefers-reduced-motion:reduce){.anim *{animation:none!important}}
</style>
"""

def svg(cls="e-open m-smile", anim=False, bg=None, view="0 0 1000 1000", extra_attr="", think=True):
    a = " anim" if anim else ""
    bgrect = f'<rect width="1000" height="1000" fill="{bg}"/>' if bg else ""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="{view}" class="{cls}{a}" role="img" aria-label="Vérix IA, o mascote da Verité: pantera preta com olhos dourados e o V da marca no peito" {extra_attr}>
<title>Vérix IA — mascote da Verité</title>
{STYLE}
{DEFS}
{bgrect}
{BACK}
{BODY}
<g id="head" class="headg">
  {HEAD_BASE}
  {SHADE}
  {RIM}
  {EARRING}
  {MUZZLE}
  {WHISK}
  {BROWS}
  {EYES}
  {MOUTH}
  {FORE_STAR}
  {THINK if think else ""}
</g>
</svg>
"""


import re

def scope(svg_text, uid):
    """Prefixa todos os ids (e referências) para várias cópias convivendo no mesmo HTML."""
    ids = set(re.findall(r'\bid="([^"]+)"', svg_text))
    for i in sorted(ids, key=len, reverse=True):
        svg_text = svg_text.replace(f'id="{i}"', f'id="{i}-{uid}"')
        svg_text = svg_text.replace(f'url(#{i})', f'url(#{i}-{uid})')
        svg_text = svg_text.replace(f'href="#{i}"', f'href="#{i}-{uid}"')
    return svg_text

def strip_style(svg_text):
    return re.sub(r'<style>.*?</style>', '', svg_text, flags=re.S)

def strip_title(svg_text):
    svg_text = re.sub(r'<title>.*?</title>', '', svg_text, flags=re.S)
    return re.sub(r' role="img" aria-label="[^"]*"', ' aria-hidden="true"', svg_text)

def avatar(cls="e-open m-smile", shape="circle", decor=False, anim=False):
    """Avatar: busto dentro de círculo (ou quadrado arredondado) com fundo grafite-ouro e aro dourado."""
    a = " anim" if anim else ""
    if shape == "circle":
        vb, clip = "60 120 880 880", '<circle cx="500" cy="560" r="440"/>'
        ring = f'<circle cx="500" cy="560" r="432" fill="none" stroke="url(#gold)" stroke-width="10"/><circle cx="500" cy="560" r="418" fill="none" stroke="{GOLD}" stroke-opacity=".35" stroke-width="2"/>'
        bgshape = '<circle cx="500" cy="560" r="440" fill="url(#avbg)"/>'
    else:
        vb, clip = "80 110 840 840", '<rect x="80" y="110" width="840" height="840" rx="190"/>'
        ring = f'<rect x="88" y="118" width="824" height="824" rx="182" fill="none" stroke="url(#gold)" stroke-width="10"/>'
        bgshape = '<rect x="80" y="110" width="840" height="840" rx="190" fill="url(#avbg)"/>'
    back = BACK if decor else ""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" class="{cls}{a}" role="img" aria-label="Vérix IA, avatar do mascote da Verité">
<title>Vérix IA</title>
{STYLE}
{DEFS}
<defs>
  <radialGradient id="avbg" cx="500" cy="470" r="470" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#3a3022"/><stop offset=".55" stop-color="#1a1712"/><stop offset="1" stop-color="#0c0c0d"/>
  </radialGradient>
  <clipPath id="avclip">{clip}</clipPath>
</defs>
{bgshape}
<g clip-path="url(#avclip)">
{back}
{BODY}
<g id="head" class="headg">
  {HEAD_BASE}
  {SHADE}
  {RIM}
  {EARRING}
  {MUZZLE}
  {WHISK}
  {BROWS}
  {EYES}
  {MOUTH}
  {FORE_STAR}
  {THINK if decor else ""}
</g>
</g>
{ring}
</svg>
"""


def lite(svg_text):
    """Troca os desfoques (feGaussianBlur) por degradês radiais: visual igual, custo de pintura muito menor."""
    def ell(m):
        cx, cy, rx, ry, fill, op = m.groups()
        key = fill.lstrip('#').lower()
        return (f'<ellipse cx="{cx}" cy="{cy}" rx="{float(rx)*1.45:g}" ry="{float(ry)*1.6:g}" '
                f'fill="url(#rg-{key})" opacity="{min(1.0, float(op)*1.3):g}"/>')
    svg_text = re.sub(r'<ellipse cx="([\d.\-]+)" cy="([\d.\-]+)" rx="([\d.]+)" ry="([\d.]+)" fill="(#[0-9a-fA-F]{3,6})" opacity="([\d.]+)" filter="url\(#(?:glow|soft)\)"/>', ell, svg_text)
    # brilho da estrela da testa
    svg_text = svg_text.replace(f'<use href="#star" fill="{GOLD_L}" opacity=".9" filter="url(#glow)" transform="translate(500 338) scale(34)"/>',
                                f'<circle cx="500" cy="338" r="48" fill="url(#rg-{GOLD_L.lstrip("#")})" opacity=".5"/>')
    # cópia borrada da voluta: sai (a nítida fica)
    svg_text = re.sub(r'<path d="[^"]*" fill="' + GOLD_L + r'" opacity="\.5" filter="url\(#glow\)"/>\s*', '', svg_text)
    svg_text = re.sub(r'<filter id="(?:glow|soft)".*?</filter>\s*', '', svg_text, flags=re.S)
    grads = ''.join(
        f'<radialGradient id="rg-{c}"><stop offset="0" stop-color="#{c}"/><stop offset=".5" stop-color="#{c}" stop-opacity=".45"/><stop offset="1" stop-color="#{c}" stop-opacity="0"/></radialGradient>'
        for c in ('fff', '000', GOLD.lstrip('#').lower(), GOLD_L.lstrip('#').lower()))
    svg_text = svg_text.replace('</defs>', grads + '</defs>', 1)
    assert 'filter=' not in svg_text and '<filter' not in svg_text, 'sobrou filtro'
    return svg_text

def site_svg(view="90 170 880 830", cls="e-open m-smile"):
    """SVG do mascote para o site: leve, sem título (o botão já tem rótulo), decorativo para leitores de tela."""
    t = lite(svg(cls=cls, anim=True, think=False, view=view))
    t = strip_title(t).replace(' xmlns:xlink="http://www.w3.org/1999/xlink"', '').replace('<svg ', '<svg focusable="false" ', 1)
    return re.sub(r'>\s+<', '><', t).strip()

if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    (OUT / "verix-ia.svg").write_text(svg(), encoding="utf-8")
    print("ok", (OUT / "verix-ia.svg").stat().st_size, "bytes")
