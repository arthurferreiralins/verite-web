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
  var CSS = ".vx{position:fixed;left:0;bottom:0;z-index:450;width:var(--vx-w,164px);aspect-ratio:880/830;pointer-events:none;contain:layout;transition:transform .7s cubic-bezier(.2,.8,.2,1),opacity .5s ease;opacity:0;}.vx.vx-on{opacity:1}.vx.vx-enter{animation:vx-enter 1s cubic-bezier(.2,1.25,.4,1) both}.vx.vx-low{transform:translateY(34%)}.vx.vx-sleep{transform:translateY(15%)}.vx.vx-hide{transform:translateY(110%);opacity:0!important}.vx-in{width:100%;height:100%;will-change:transform}.vx svg{display:block;width:100%;height:100%;overflow:visible;pointer-events:none}.vx .headg,.vx .bodyg{pointer-events:visiblePainted}.vx-hop{animation:vx-hop .6s cubic-bezier(.3,1.6,.5,1)}@keyframes vx-hop{0%{translate:0 0}35%{translate:0 -16px}100%{translate:0 0}}@keyframes vx-enter{from{transform:translateY(105%)}to{transform:translateY(0)}}@media (min-width:1024px){.vx{--vx-w:176px}}@media (max-width:640px){.vx{--vx-w:112px}}@media (max-height:460px){.vx{display:none}}@media print{.vx{display:none}}@media (prefers-reduced-motion:reduce){.vx,.vx.vx-low,.vx.vx-sleep{transition:none}.vx.vx-enter,.vx-hop{animation:none}}";
  var SVG = "<svg focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"90 170 880 830\" class=\"e-open m-smile anim\" aria-hidden=\"true\" ><style>\n  .eyeset,.mset,.think-bubble{display:none}\n  svg.e-open .show-open, svg.e-happy .show-happy, svg.e-wink .show-wink, svg.e-think .show-think, svg.e-sleep .show-sleep{display:inline}\n  svg.m-smile .show-smile, svg.m-talk .show-talk{display:inline}\n  svg.e-think .think-bubble{display:inline}\n  svg.e-think .pupilL{transform:translate(-13px,-15px)} svg.e-think .pupilR{transform:translate(13px,-15px)}\n  svg.e-think .show-think .eyeBlink{}\n  /* animacoes: o HTML liga adicionando a classe anim no elemento raiz */\n  .anim .eyeBlink{transform-box:fill-box;transform-origin:center;animation:blink 5.2s infinite}\n  .anim .pulse{transform-box:fill-box;transform-origin:center;animation:pulse 3.2s ease-in-out infinite}\n  .anim .wisp{animation:drift 7s ease-in-out infinite}\n  .anim .spark{transform-box:fill-box;transform-origin:center;animation:tw 3.6s ease-in-out infinite}\n  .anim .spark.s2{animation-delay:-1.2s} .anim .spark.s3{animation-delay:-2.4s}\n  .anim .headg{animation:breathe 5.5s ease-in-out infinite}\n  @keyframes blink{0%,91%,100%{transform:scaleY(1)}94.5%{transform:scaleY(.07)}}\n  @keyframes pulse{0%,100%{transform:scale(1);opacity:.92}50%{transform:scale(1.14);opacity:1}}\n  @keyframes drift{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}\n  @keyframes tw{0%,100%{transform:scale(1);opacity:.55}50%{transform:scale(1.45);opacity:1}}\n  @keyframes breathe{0%,100%{translate:0 0}50%{translate:0 -6px}}\n  @media (prefers-reduced-motion:reduce){.anim *{animation:none!important}}\n</style><defs><!-- metal dourado --><linearGradient id=\"gold\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#f6e7b8\"/><stop offset=\".32\" stop-color=\"#d9bd85\"/><stop offset=\".68\" stop-color=\"#b18a4f\"/><stop offset=\"1\" stop-color=\"#8a6a37\"/></linearGradient><linearGradient id=\"goldV\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#f6e7b8\"/><stop offset=\".45\" stop-color=\"#d9bd85\"/><stop offset=\"1\" stop-color=\"#b18a4f\"/></linearGradient><linearGradient id=\"goldH\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#8a6a37\"/><stop offset=\".5\" stop-color=\"#f1dba2\"/><stop offset=\"1\" stop-color=\"#8a6a37\"/></linearGradient><!-- pelo preto: luz de cima, borda mais escura --><radialGradient id=\"fur\" gradientUnits=\"userSpaceOnUse\" cx=\"500\" cy=\"400\" r=\"400\"><stop offset=\"0\" stop-color=\"#303036\"/><stop offset=\".5\" stop-color=\"#1b1b1f\"/><stop offset=\"1\" stop-color=\"#0b0b0c\"/></radialGradient><radialGradient id=\"muzzle\" gradientUnits=\"userSpaceOnUse\" cx=\"500\" cy=\"585\" r=\"120\"><stop offset=\"0\" stop-color=\"#2f2f35\"/><stop offset=\"1\" stop-color=\"#1a1a1e\"/></radialGradient><linearGradient id=\"earIn\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#7a5a30\"/><stop offset=\"1\" stop-color=\"#2a1c0e\"/></linearGradient><linearGradient id=\"rim\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"200\" x2=\"0\" y2=\"730\"><stop offset=\"0\" stop-color=\"#d9bd85\" stop-opacity=\".95\"/><stop offset=\".4\" stop-color=\"#b18a4f\" stop-opacity=\".6\"/><stop offset=\".75\" stop-color=\"#b18a4f\" stop-opacity=\".38\"/><stop offset=\"1\" stop-color=\"#8a6a37\" stop-opacity=\".25\"/></linearGradient><linearGradient id=\"whisk\" gradientUnits=\"userSpaceOnUse\" x1=\"430\" y1=\"0\" x2=\"150\" y2=\"0\"><stop offset=\"0\" stop-color=\"#d9bd85\" stop-opacity=\".95\"/><stop offset=\"1\" stop-color=\"#d9bd85\" stop-opacity=\".15\"/></linearGradient><linearGradient id=\"cloth\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#232327\"/><stop offset=\".55\" stop-color=\"#131315\"/><stop offset=\"1\" stop-color=\"#0a0a0b\"/></linearGradient><linearGradient id=\"collar\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#2a2a2f\"/><stop offset=\"1\" stop-color=\"#111113\"/></linearGradient><!-- olho --><radialGradient id=\"iris\" cx=\".40\" cy=\".36\" r=\".78\"><stop offset=\"0\" stop-color=\"#fff0bf\"/><stop offset=\".28\" stop-color=\"#f0d9a0\"/><stop offset=\".62\" stop-color=\"#b18a4f\"/><stop offset=\"1\" stop-color=\"#5e4620\"/></radialGradient><linearGradient id=\"lidShade\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#000\" stop-opacity=\".45\"/><stop offset=\".5\" stop-color=\"#000\" stop-opacity=\"0\"/></linearGradient><clipPath id=\"headClip\"><path d=\"M 499 262 L 500 262 C 565 262 622 278 664 304 C 680 270 704 240 736 222 C 758 210 786 218 790 244 C 794 276 790 308 780 338 C 808 382 818 440 802 500 L 830 530 L 798 538 L 814 582 L 776 578 C 750 668 650 724 500 724 L 499 724 Z\"/><path transform=\"translate(1000 0) scale(-1 1)\" d=\"M 499 262 L 500 262 C 565 262 622 278 664 304 C 680 270 704 240 736 222 C 758 210 786 218 790 244 C 794 276 790 308 780 338 C 808 382 818 440 802 500 L 830 530 L 798 538 L 814 582 L 776 578 C 750 668 650 724 500 724 L 499 724 Z\"/></clipPath><clipPath id=\"eyeClip\"><path id=\"eyeShape\" d=\"M -64 -2 C -54 -38 -16 -52 16 -46 C 46 -40 62 -18 60 12 C 50 40 16 54 -18 50 C -46 46 -60 26 -64 -2 Z\"/></clipPath><!-- brilho --><radialGradient id=\"halo\" cx=\"500\" cy=\"470\" r=\"470\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#d9bd85\" stop-opacity=\".20\"/><stop offset=\".6\" stop-color=\"#b18a4f\" stop-opacity=\".06\"/><stop offset=\"1\" stop-color=\"#b18a4f\" stop-opacity=\"0\"/></radialGradient><linearGradient id=\"wispG\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"890\" x2=\"0\" y2=\"420\"><stop offset=\"0\" stop-color=\"#d9bd85\" stop-opacity=\"0\"/><stop offset=\".3\" stop-color=\"#f6e7b8\" stop-opacity=\".95\"/><stop offset=\".75\" stop-color=\"#d9bd85\" stop-opacity=\".7\"/><stop offset=\"1\" stop-color=\"#d9bd85\" stop-opacity=\"0\"/></linearGradient><!-- estrela de 4 pontas (o \u2726 da marca), centrada em 0,0, raio 1 --><path id=\"star\" d=\"M 0 -1 C .06 -.34 .34 -.06 1 0 C .34 .06 .06 .34 0 1 C -.06 .34 -.34 .06 -1 0 C -.34 -.06 -.06 -.34 0 -1 Z\"/><!-- emblema V + voluta de perfume (logo real), centrado em 0,0, ~100 de largura --><g id=\"vmark\"><path d=\"M -46 -44 L -3 -44 L -3 -40.5 L -9 -40.5 L 13 33 L 6 47 L -36 -40.5 L -46 -40.5 Z\"/><path d=\"M 21 -44 L 48 -44 L 48 -40.5 L 41 -40.5 L 14 34 L 11 31 L 33 -40.5 L 21 -40.5 Z\"/><path d=\"M 15 -36 C 3 -18 26 -8 22 10 C 20 21 14 29 12 40 C 19 29 31 19 29 6 C 27 -9 6 -16 15 -36 Z\"/></g><radialGradient id=\"rg-fff\"><stop offset=\"0\" stop-color=\"#fff\"/><stop offset=\".5\" stop-color=\"#fff\" stop-opacity=\".45\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\"0\"/></radialGradient><radialGradient id=\"rg-000\"><stop offset=\"0\" stop-color=\"#000\"/><stop offset=\".5\" stop-color=\"#000\" stop-opacity=\".45\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\"0\"/></radialGradient><radialGradient id=\"rg-b18a4f\"><stop offset=\"0\" stop-color=\"#b18a4f\"/><stop offset=\".5\" stop-color=\"#b18a4f\" stop-opacity=\".45\"/><stop offset=\"1\" stop-color=\"#b18a4f\" stop-opacity=\"0\"/></radialGradient><radialGradient id=\"rg-d9bd85\"><stop offset=\"0\" stop-color=\"#d9bd85\"/><stop offset=\".5\" stop-color=\"#d9bd85\" stop-opacity=\".45\"/><stop offset=\"1\" stop-color=\"#d9bd85\" stop-opacity=\"0\"/></radialGradient></defs><g id=\"back\"><ellipse cx=\"500\" cy=\"500\" rx=\"470\" ry=\"470\" fill=\"url(#halo)\"/><!-- voluta (mesma curva em S do logo) --><g class=\"wisp\"><path d=\"M 868 884 C 810 806 914 728 892 642 C 874 574 826 542 858 428 C 842 542 886 578 908 642 C 936 726 838 806 868 884 Z\" fill=\"url(#wispG)\"/><path d=\"M 836 722 C 808 672 868 632 852 574 C 880 628 818 668 836 722 Z\" fill=\"url(#wispG)\" opacity=\".8\"/></g><g class=\"spark s1\" fill=\"#d9bd85\"><use href=\"#star\" transform=\"translate(884 318) scale(22)\"/></g><g class=\"spark s2\" fill=\"#d9bd85\"><use href=\"#star\" transform=\"translate(938 470) scale(11)\"/></g><g class=\"spark s3\" fill=\"#b18a4f\"><use href=\"#star\" transform=\"translate(806 262) scale(8)\"/></g><g class=\"spark s2\" fill=\"#d9bd85\"><use href=\"#star\" transform=\"translate(112 392) scale(17)\"/></g><g class=\"spark s3\" fill=\"#b18a4f\"><use href=\"#star\" transform=\"translate(150 292) scale(9)\"/></g><g class=\"spark s1\" fill=\"#b18a4f\"><use href=\"#star\" transform=\"translate(84 520) scale(8)\"/></g></g><g id=\"body\" class=\"bodyg\"><path d=\"M 500 735 L 585 735 C 640 742 702 758 760 790 C 822 824 856 906 862 1000 L 500 1000 Z\" fill=\"url(#cloth)\"/><path d=\"M 500 735 L 415 735 C 360 742 298 758 240 790 C 178 824 144 906 138 1000 L 500 1000 Z\" fill=\"url(#cloth)\"/><path d=\"M 585 735 C 640 742 702 758 760 790 C 822 824 856 906 862 1000\" fill=\"none\" stroke=\"#b18a4f\" stroke-opacity=\".42\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M 415 735 C 360 742 298 758 240 790 C 178 824 144 906 138 1000\" fill=\"none\" stroke=\"#b18a4f\" stroke-opacity=\".42\" stroke-width=\"3\" stroke-linecap=\"round\"/><!-- friso dourado ao longo do ombro --><path d=\"M 668 768 C 730 790 786 836 806 920\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"5\" stroke-linecap=\"round\"/><path d=\"M 332 768 C 270 790 214 836 194 920\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"5\" stroke-linecap=\"round\"/><path d=\"M 684 784 C 742 806 792 850 810 930\" fill=\"none\" stroke=\"#b18a4f\" stroke-opacity=\".45\" stroke-width=\"2\" stroke-linecap=\"round\"/><path d=\"M 316 784 C 258 806 208 850 190 930\" fill=\"none\" stroke=\"#b18a4f\" stroke-opacity=\".45\" stroke-width=\"2\" stroke-linecap=\"round\"/><!-- gola alta --><ellipse cx=\"500\" cy=\"768\" rx=\"180\" ry=\"68\" fill=\"url(#collar)\"/><ellipse cx=\"500\" cy=\"756\" rx=\"130\" ry=\"44\" fill=\"#050506\"/><!-- pesco\u00e7o --><path d=\"M 412 690 L 588 690 L 630 756 A 130 44 0 0 1 370 756 Z\" fill=\"url(#fur)\"/><path d=\"M 412 690 L 588 690 L 630 756 A 130 44 0 0 1 370 756 Z\" fill=\"#000\" opacity=\".28\"/><!-- borda frontal da gola --><path d=\"M 320 768 A 180 68 0 0 0 680 768 L 630 756 A 130 44 0 0 1 370 756 Z\" fill=\"url(#collar)\"/><path d=\"M 320 768 A 180 68 0 0 0 680 768\" fill=\"none\" stroke=\"url(#goldH)\" stroke-width=\"4\"/><path d=\"M 370 756 A 130 44 0 0 0 630 756\" fill=\"none\" stroke=\"#b18a4f\" stroke-opacity=\".7\" stroke-width=\"2.4\"/><!-- corrente --><path d=\"M 380 768 C 378 880 456 884 494 826\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"5\" stroke-dasharray=\"8 3.2\" stroke-linecap=\"round\"/><path d=\"M 620 768 C 622 880 544 884 506 826\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"5\" stroke-dasharray=\"8 3.2\" stroke-linecap=\"round\"/><!-- medalh\u00e3o --><g id=\"medal\" transform=\"translate(500 908)\"><rect x=\"-10\" y=\"-86\" width=\"20\" height=\"18\" rx=\"8\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"5.5\"/><circle r=\"72\" fill=\"url(#gold)\"/><circle r=\"64\" fill=\"#0b0b0c\"/><circle r=\"64\" fill=\"none\" stroke=\"#8a6a37\" stroke-width=\"1.5\"/><circle r=\"57\" fill=\"none\" stroke=\"#b18a4f\" stroke-opacity=\".5\" stroke-width=\"1\"/><use href=\"#vmark\" fill=\"url(#goldV)\" transform=\"translate(0 3) scale(.72)\"/></g><!-- sombra do queixo sobre a gola --><ellipse cx=\"500\" cy=\"728\" rx=\"217.5\" ry=\"44.8\" fill=\"url(#rg-000)\" opacity=\"0.65\"/></g><g id=\"head\" class=\"headg\"><path d=\"M 499 262 L 500 262 C 565 262 622 278 664 304 C 680 270 704 240 736 222 C 758 210 786 218 790 244 C 794 276 790 308 780 338 C 808 382 818 440 802 500 L 830 530 L 798 538 L 814 582 L 776 578 C 750 668 650 724 500 724 L 499 724 Z\" fill=\"url(#fur)\"/><path d=\"M 682 288 C 694 264 712 244 736 234 C 754 228 770 236 774 252 C 776 272 772 294 764 316 C 734 310 706 302 682 288 Z\" fill=\"url(#earIn)\"/><path d=\"M 682 288 C 694 264 712 244 736 234 C 754 228 770 236 774 252\" fill=\"none\" stroke=\"#b18a4f\" stroke-opacity=\".55\" stroke-width=\"2\"/><!-- tufos de pelo nas bochechas --><path d=\"M 770 470 C 786 482 794 498 796 514\" fill=\"none\" stroke=\"#3a3a41\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".7\"/><path d=\"M 752 506 C 770 520 780 538 782 556\" fill=\"none\" stroke=\"#3a3a41\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".6\"/><path d=\"M 700 330 C 716 342 722 356 724 372\" fill=\"none\" stroke=\"#3a3a41\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".55\"/><path d=\"M 672 318 C 684 330 688 342 690 356\" fill=\"none\" stroke=\"#3a3a41\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".45\"/><g transform=\"translate(1000 0) scale(-1 1)\"><path d=\"M 499 262 L 500 262 C 565 262 622 278 664 304 C 680 270 704 240 736 222 C 758 210 786 218 790 244 C 794 276 790 308 780 338 C 808 382 818 440 802 500 L 830 530 L 798 538 L 814 582 L 776 578 C 750 668 650 724 500 724 L 499 724 Z\" fill=\"url(#fur)\"/><path d=\"M 682 288 C 694 264 712 244 736 234 C 754 228 770 236 774 252 C 776 272 772 294 764 316 C 734 310 706 302 682 288 Z\" fill=\"url(#earIn)\"/><path d=\"M 682 288 C 694 264 712 244 736 234 C 754 228 770 236 774 252\" fill=\"none\" stroke=\"#b18a4f\" stroke-opacity=\".55\" stroke-width=\"2\"/><!-- tufos de pelo nas bochechas --><path d=\"M 770 470 C 786 482 794 498 796 514\" fill=\"none\" stroke=\"#3a3a41\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".7\"/><path d=\"M 752 506 C 770 520 780 538 782 556\" fill=\"none\" stroke=\"#3a3a41\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".6\"/><path d=\"M 700 330 C 716 342 722 356 724 372\" fill=\"none\" stroke=\"#3a3a41\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".55\"/><path d=\"M 672 318 C 684 330 688 342 690 356\" fill=\"none\" stroke=\"#3a3a41\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".45\"/></g><g clip-path=\"url(#headClip)\"><ellipse cx=\"500\" cy=\"296\" rx=\"246.5\" ry=\"48\" fill=\"url(#rg-fff)\" opacity=\"0.065\"/><ellipse cx=\"500\" cy=\"700\" rx=\"333.5\" ry=\"96\" fill=\"url(#rg-000)\" opacity=\"0.455\"/><ellipse cx=\"404\" cy=\"548\" rx=\"101.5\" ry=\"22.4\" fill=\"url(#rg-000)\" opacity=\"0.39\"/><ellipse cx=\"596\" cy=\"548\" rx=\"101.5\" ry=\"22.4\" fill=\"url(#rg-000)\" opacity=\"0.39\"/><path d=\"M 818 470 C 812 548 784 618 716 672 C 770 660 806 606 818 552 Z\" fill=\"#000\" opacity=\".30\"/><path d=\"M 182 470 C 188 548 216 618 284 672 C 230 660 194 606 182 552 Z\" fill=\"#000\" opacity=\".30\"/></g><path d=\"M 500 262 C 565 262 622 278 664 304 C 680 270 704 240 736 222 C 758 210 786 218 790 244 C 794 276 790 308 780 338 C 808 382 818 440 802 500 L 830 530 L 798 538 L 814 582 L 776 578 C 750 668 650 724 500 724\"\n        fill=\"none\" stroke=\"url(#rim)\" stroke-width=\"3.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(1000 0) scale(-1 1)\"><path d=\"M 500 262 C 565 262 622 278 664 304 C 680 270 704 240 736 222 C 758 210 786 218 790 244 C 794 276 790 308 780 338 C 808 382 818 440 802 500 L 830 530 L 798 538 L 814 582 L 776 578 C 750 668 650 724 500 724\"\n        fill=\"none\" stroke=\"url(#rim)\" stroke-width=\"3.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><path d=\"M 781 258 C 806 260 808 294 782 300\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"8\" stroke-linecap=\"round\"/><path d=\"M 781 258 C 806 260 808 294 782 300\" fill=\"none\" stroke=\"#fff6d4\" stroke-opacity=\".5\" stroke-width=\"2\" stroke-linecap=\"round\" transform=\"translate(-1 -1)\"/><ellipse cx=\"458\" cy=\"606\" rx=\"68\" ry=\"52\" fill=\"url(#muzzle)\"/><g transform=\"translate(1000 0) scale(-1 1)\"><ellipse cx=\"458\" cy=\"606\" rx=\"68\" ry=\"52\" fill=\"url(#muzzle)\"/></g><ellipse cx=\"500\" cy=\"688\" rx=\"62\" ry=\"30\" fill=\"#18181b\"/><path d=\"M 462 556 C 462 540 538 540 538 556 C 538 574 516 594 500 596 C 484 594 462 574 462 556 Z\" fill=\"#2a2024\"/><path d=\"M 462 556 C 462 540 538 540 538 556 C 538 574 516 594 500 596 C 484 594 462 574 462 556 Z\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"3\"/><ellipse cx=\"488\" cy=\"553\" rx=\"14\" ry=\"5.5\" fill=\"#fff3cf\" opacity=\".5\" transform=\"rotate(-8 490 550)\"/><g fill=\"none\" stroke=\"url(#whisk)\" stroke-width=\"2.4\" stroke-linecap=\"round\"><path d=\"M 424 600 C 350 580 262 582 168 606\"/><path d=\"M 424 616 C 350 616 270 636 190 674\"/><path d=\"M 430 584 C 372 558 300 546 214 546\"/></g><g fill=\"#b18a4f\"><circle cx=\"440\" cy=\"592\" r=\"3.2\"/><circle cx=\"452\" cy=\"604\" r=\"3.2\"/><circle cx=\"437\" cy=\"607\" r=\"3.2\"/></g><g transform=\"translate(1000 0) scale(-1 1)\"><g fill=\"none\" stroke=\"url(#whisk)\" stroke-width=\"2.4\" stroke-linecap=\"round\"><path d=\"M 424 600 C 350 580 262 582 168 606\"/><path d=\"M 424 616 C 350 616 270 636 190 674\"/><path d=\"M 430 584 C 372 558 300 546 214 546\"/></g><g fill=\"#b18a4f\"><circle cx=\"440\" cy=\"592\" r=\"3.2\"/><circle cx=\"452\" cy=\"604\" r=\"3.2\"/><circle cx=\"437\" cy=\"607\" r=\"3.2\"/></g></g><path d=\"M 338 422 C 370 384 432 372 482 394 C 434 390 384 402 338 422 Z\" fill=\"url(#gold)\"/><g transform=\"translate(1000 0) scale(-1 1)\"><path d=\"M 338 422 C 370 384 432 372 482 394 C 434 390 384 402 338 422 Z\" fill=\"url(#gold)\"/></g><g id=\"eyes\"><g class=\"eyeset show-open\"><g transform=\"translate(408 484) scale(1.08)\"><g class=\"eyeBlink\"><ellipse cx=\"0\" cy=\"2\" rx=\"107.3\" ry=\"96\" fill=\"url(#rg-b18a4f)\" opacity=\"0.286\"/><path d=\"M -64 -2 C -54 -38 -16 -52 16 -46 C 46 -40 62 -18 60 12 C 50 40 16 54 -18 50 C -46 46 -60 26 -64 -2 Z\" fill=\"#0a0a0b\"/><g clip-path=\"url(#eyeClip)\"><rect x=\"-70\" y=\"-56\" width=\"136\" height=\"112\" fill=\"url(#iris)\"/><g class=\"pupil pupilL\"><ellipse cx=\"3\" cy=\"3\" rx=\"21\" ry=\"31\" fill=\"#070708\"/><ellipse cx=\"3\" cy=\"3\" rx=\"26\" ry=\"36\" fill=\"none\" stroke=\"#3b2a10\" stroke-width=\"3\" opacity=\".5\"/></g><rect x=\"-70\" y=\"-56\" width=\"136\" height=\"58\" fill=\"url(#lidShade)\"/><use href=\"#star\" fill=\"#fffbe9\" transform=\"translate(-17 -19) scale(18)\"/><circle cx=\"24\" cy=\"22\" r=\"6\" fill=\"#fffbe9\" opacity=\".85\"/></g><path d=\"M -64 -2 C -54 -38 -16 -52 16 -46 C 38 -42 52 -30 57 -14\" fill=\"none\" stroke=\"#060607\" stroke-width=\"6\" stroke-linecap=\"round\"/><path d=\"M -64 -2 C -76 -8 -86 -18 -94 -34\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"4\" stroke-linecap=\"round\"/></g></g><g transform=\"translate(1000 0) scale(-1 1) translate(408 484) scale(1.08)\"><g class=\"eyeBlink\"><ellipse cx=\"0\" cy=\"2\" rx=\"107.3\" ry=\"96\" fill=\"url(#rg-b18a4f)\" opacity=\"0.286\"/><path d=\"M -64 -2 C -54 -38 -16 -52 16 -46 C 46 -40 62 -18 60 12 C 50 40 16 54 -18 50 C -46 46 -60 26 -64 -2 Z\" fill=\"#0a0a0b\"/><g clip-path=\"url(#eyeClip)\"><rect x=\"-70\" y=\"-56\" width=\"136\" height=\"112\" fill=\"url(#iris)\"/><g class=\"pupil pupilR\"><ellipse cx=\"3\" cy=\"3\" rx=\"21\" ry=\"31\" fill=\"#070708\"/><ellipse cx=\"3\" cy=\"3\" rx=\"26\" ry=\"36\" fill=\"none\" stroke=\"#3b2a10\" stroke-width=\"3\" opacity=\".5\"/></g><rect x=\"-70\" y=\"-56\" width=\"136\" height=\"58\" fill=\"url(#lidShade)\"/><use href=\"#star\" fill=\"#fffbe9\" transform=\"translate(-17 -19) scale(18)\"/><circle cx=\"24\" cy=\"22\" r=\"6\" fill=\"#fffbe9\" opacity=\".85\"/></g><path d=\"M -64 -2 C -54 -38 -16 -52 16 -46 C 38 -42 52 -30 57 -14\" fill=\"none\" stroke=\"#060607\" stroke-width=\"6\" stroke-linecap=\"round\"/><path d=\"M -64 -2 C -76 -8 -86 -18 -94 -34\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"4\" stroke-linecap=\"round\"/></g></g></g><g class=\"eyeset show-happy\"><g transform=\"translate(408 484) scale(1.08)\"><path d=\"M -56 16 C -34 -26 30 -30 54 14\" fill=\"none\" stroke=\"#060607\" stroke-width=\"16\" stroke-linecap=\"round\"/><path d=\"M -56 16 C -34 -26 30 -30 54 14\" fill=\"none\" stroke=\"url(#goldV)\" stroke-width=\"9\" stroke-linecap=\"round\"/><path d=\"M -64 12 C -76 6 -86 -4 -94 -20\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"4\" stroke-linecap=\"round\"/></g><g transform=\"translate(1000 0) scale(-1 1) translate(408 484) scale(1.08)\"><path d=\"M -56 16 C -34 -26 30 -30 54 14\" fill=\"none\" stroke=\"#060607\" stroke-width=\"16\" stroke-linecap=\"round\"/><path d=\"M -56 16 C -34 -26 30 -30 54 14\" fill=\"none\" stroke=\"url(#goldV)\" stroke-width=\"9\" stroke-linecap=\"round\"/><path d=\"M -64 12 C -76 6 -86 -4 -94 -20\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"4\" stroke-linecap=\"round\"/></g></g><g class=\"eyeset show-wink\"><g transform=\"translate(408 484) scale(1.08)\"><g class=\"eyeBlink\"><ellipse cx=\"0\" cy=\"2\" rx=\"107.3\" ry=\"96\" fill=\"url(#rg-b18a4f)\" opacity=\"0.286\"/><path d=\"M -64 -2 C -54 -38 -16 -52 16 -46 C 46 -40 62 -18 60 12 C 50 40 16 54 -18 50 C -46 46 -60 26 -64 -2 Z\" fill=\"#0a0a0b\"/><g clip-path=\"url(#eyeClip)\"><rect x=\"-70\" y=\"-56\" width=\"136\" height=\"112\" fill=\"url(#iris)\"/><g class=\"pupil pupilL\"><ellipse cx=\"3\" cy=\"3\" rx=\"21\" ry=\"31\" fill=\"#070708\"/><ellipse cx=\"3\" cy=\"3\" rx=\"26\" ry=\"36\" fill=\"none\" stroke=\"#3b2a10\" stroke-width=\"3\" opacity=\".5\"/></g><rect x=\"-70\" y=\"-56\" width=\"136\" height=\"58\" fill=\"url(#lidShade)\"/><use href=\"#star\" fill=\"#fffbe9\" transform=\"translate(-17 -19) scale(18)\"/><circle cx=\"24\" cy=\"22\" r=\"6\" fill=\"#fffbe9\" opacity=\".85\"/></g><path d=\"M -64 -2 C -54 -38 -16 -52 16 -46 C 38 -42 52 -30 57 -14\" fill=\"none\" stroke=\"#060607\" stroke-width=\"6\" stroke-linecap=\"round\"/><path d=\"M -64 -2 C -76 -8 -86 -18 -94 -34\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"4\" stroke-linecap=\"round\"/></g></g><g transform=\"translate(1000 0) scale(-1 1) translate(408 484) scale(1.08)\"><path d=\"M -56 16 C -34 -26 30 -30 54 14\" fill=\"none\" stroke=\"#060607\" stroke-width=\"16\" stroke-linecap=\"round\"/><path d=\"M -56 16 C -34 -26 30 -30 54 14\" fill=\"none\" stroke=\"url(#goldV)\" stroke-width=\"9\" stroke-linecap=\"round\"/><path d=\"M -64 12 C -76 6 -86 -4 -94 -20\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"4\" stroke-linecap=\"round\"/></g></g><g class=\"eyeset show-think\"><g transform=\"translate(408 484) scale(1.08)\"><g class=\"eyeBlink\"><ellipse cx=\"0\" cy=\"2\" rx=\"107.3\" ry=\"96\" fill=\"url(#rg-b18a4f)\" opacity=\"0.286\"/><path d=\"M -64 -2 C -54 -38 -16 -52 16 -46 C 46 -40 62 -18 60 12 C 50 40 16 54 -18 50 C -46 46 -60 26 -64 -2 Z\" fill=\"#0a0a0b\"/><g clip-path=\"url(#eyeClip)\"><rect x=\"-70\" y=\"-56\" width=\"136\" height=\"112\" fill=\"url(#iris)\"/><g class=\"pupil pupilL\"><ellipse cx=\"3\" cy=\"3\" rx=\"21\" ry=\"31\" fill=\"#070708\"/><ellipse cx=\"3\" cy=\"3\" rx=\"26\" ry=\"36\" fill=\"none\" stroke=\"#3b2a10\" stroke-width=\"3\" opacity=\".5\"/></g><rect x=\"-70\" y=\"-56\" width=\"136\" height=\"58\" fill=\"url(#lidShade)\"/><use href=\"#star\" fill=\"#fffbe9\" transform=\"translate(-17 -19) scale(18)\"/><circle cx=\"24\" cy=\"22\" r=\"6\" fill=\"#fffbe9\" opacity=\".85\"/></g><path d=\"M -64 -2 C -54 -38 -16 -52 16 -46 C 38 -42 52 -30 57 -14\" fill=\"none\" stroke=\"#060607\" stroke-width=\"6\" stroke-linecap=\"round\"/><path d=\"M -64 -2 C -76 -8 -86 -18 -94 -34\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"4\" stroke-linecap=\"round\"/></g></g><g transform=\"translate(1000 0) scale(-1 1) translate(408 484) scale(1.08)\"><g class=\"eyeBlink\"><ellipse cx=\"0\" cy=\"2\" rx=\"107.3\" ry=\"96\" fill=\"url(#rg-b18a4f)\" opacity=\"0.286\"/><path d=\"M -64 -2 C -54 -38 -16 -52 16 -46 C 46 -40 62 -18 60 12 C 50 40 16 54 -18 50 C -46 46 -60 26 -64 -2 Z\" fill=\"#0a0a0b\"/><g clip-path=\"url(#eyeClip)\"><rect x=\"-70\" y=\"-56\" width=\"136\" height=\"112\" fill=\"url(#iris)\"/><g class=\"pupil pupilR\"><ellipse cx=\"3\" cy=\"3\" rx=\"21\" ry=\"31\" fill=\"#070708\"/><ellipse cx=\"3\" cy=\"3\" rx=\"26\" ry=\"36\" fill=\"none\" stroke=\"#3b2a10\" stroke-width=\"3\" opacity=\".5\"/></g><rect x=\"-70\" y=\"-56\" width=\"136\" height=\"58\" fill=\"url(#lidShade)\"/><use href=\"#star\" fill=\"#fffbe9\" transform=\"translate(-17 -19) scale(18)\"/><circle cx=\"24\" cy=\"22\" r=\"6\" fill=\"#fffbe9\" opacity=\".85\"/></g><path d=\"M -64 -2 C -54 -38 -16 -52 16 -46 C 38 -42 52 -30 57 -14\" fill=\"none\" stroke=\"#060607\" stroke-width=\"6\" stroke-linecap=\"round\"/><path d=\"M -64 -2 C -76 -8 -86 -18 -94 -34\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"4\" stroke-linecap=\"round\"/></g></g></g><g class=\"eyeset show-sleep\"><g transform=\"translate(408 484) scale(1.08)\"><path d=\"M -58 4 C -36 34 28 38 56 6\" fill=\"none\" stroke=\"#060607\" stroke-width=\"14\" stroke-linecap=\"round\"/><path d=\"M -58 4 C -36 34 28 38 56 6\" fill=\"none\" stroke=\"#b18a4f\" stroke-width=\"5\" stroke-linecap=\"round\"/><path d=\"M -62 2 C -76 -4 -86 -14 -94 -30\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"4\" stroke-linecap=\"round\"/></g><g transform=\"translate(1000 0) scale(-1 1) translate(408 484) scale(1.08)\"><path d=\"M -58 4 C -36 34 28 38 56 6\" fill=\"none\" stroke=\"#060607\" stroke-width=\"14\" stroke-linecap=\"round\"/><path d=\"M -58 4 C -36 34 28 38 56 6\" fill=\"none\" stroke=\"#b18a4f\" stroke-width=\"5\" stroke-linecap=\"round\"/><path d=\"M -62 2 C -76 -4 -86 -14 -94 -30\" fill=\"none\" stroke=\"url(#gold)\" stroke-width=\"4\" stroke-linecap=\"round\"/></g></g></g><g id=\"mouth\"><g class=\"mset show-smile\"><path d=\"M 500 596 L 500 612\" fill=\"none\" stroke=\"#8a6a37\" stroke-width=\"4\" stroke-linecap=\"round\"/><path d=\"M 500 612 C 496 636 460 642 432 620\" fill=\"none\" stroke=\"#8a6a37\" stroke-width=\"4.5\" stroke-linecap=\"round\"/><path d=\"M 500 612 C 504 636 540 642 568 620\" fill=\"none\" stroke=\"#8a6a37\" stroke-width=\"4.5\" stroke-linecap=\"round\"/></g><g class=\"mset show-talk\"><path d=\"M 500 596 L 500 610\" fill=\"none\" stroke=\"#8a6a37\" stroke-width=\"4\" stroke-linecap=\"round\"/><path d=\"M 446 618 C 462 610 484 610 500 612 C 516 610 538 610 554 618 C 550 658 526 676 500 676 C 474 676 450 658 446 618 Z\" fill=\"#2a0e12\" stroke=\"#8a6a37\" stroke-width=\"4\" stroke-linejoin=\"round\"/><path d=\"M 472 660 C 484 647 516 647 528 660 C 516 672 484 672 472 660 Z\" fill=\"#8a4a3c\"/><path d=\"M 462 618 L 538 618\" stroke=\"#f3e9d0\" stroke-width=\"5\" stroke-linecap=\"round\" opacity=\".92\"/></g></g><g id=\"foreStar\" class=\"pulse\"><circle cx=\"500\" cy=\"338\" r=\"48\" fill=\"url(#rg-d9bd85)\" opacity=\".5\"/><use href=\"#star\" fill=\"url(#goldV)\" transform=\"translate(500 338) scale(29)\"/><circle cx=\"500\" cy=\"338\" r=\"3.4\" fill=\"#fffbe9\"/></g></g></svg>";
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
