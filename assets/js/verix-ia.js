/* =====================================================================
   VERIX IA: conversa com o mascote (estilo mensageiro).
   - roda no navegador: sem servidor, sem IA paga, sem limite de mensagens
   - memória (nome, perfil e conversa) só no localStorage deste aparelho
   - sobre a loja, só afirma o que o site já publica: sem preço, prazo ou data
   - perguntas gerais vão para a Wikipédia (só o assunto); imagens são montagens locais
   - todo texto entra por textContent (nada de HTML vindo do visitante)
   ===================================================================== */
(function () {
  'use strict';
  if (window.__verixIA) return;
  window.__verixIA = true;

  var doc = document, win = window;
  var CS = doc.currentScript;
  var BASE = (CS && CS.src) ? CS.src.replace(/js\/verix-ia\.js(\?.*)?$/, '') : '/assets/';
  var FOTO = BASE + 'img/verix-ia-foto.webp';
  var ZAP = '5581981553632';
  var CHAVE = 'verite_verix_ia';
  var MAX_HIST = 80;

  /* ---------- memória ---------- */
  var mem = { nome: '', perfil: null, gosto: '', hist: [] };
  function carregar() {
    try {
      var m = JSON.parse(win.localStorage.getItem(CHAVE) || 'null');
      if (m && typeof m === 'object') {
        mem.nome = typeof m.nome === 'string' ? m.nome : '';
        mem.gosto = typeof m.gosto === 'string' ? m.gosto : '';
        mem.perfil = m.perfil && m.perfil.familia ? m.perfil : null;
        mem.hist = Array.isArray(m.hist) ? m.hist.slice(-MAX_HIST) : [];
      }
    } catch (e) { /* sem armazenamento: segue sem memória */ }
  }
  function salvar() {
    try { win.localStorage.setItem(CHAVE, JSON.stringify(mem)); } catch (e) { }
  }
  function lista(chave) {
    try { var l = JSON.parse(win.localStorage.getItem(chave) || '[]'); return Array.isArray(l) ? l : []; }
    catch (e) { return []; }
  }

  /* ---------- texto ---------- */
  function norm(s) {
    s = String(s || '').toLowerCase();
    if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return ' ' + s.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  }
  function tem(t, palavras) {               /* casa o começo da palavra: "troca" pega "trocas" */
    for (var i = 0; i < palavras.length; i++) if (t.indexOf(' ' + palavras[i]) >= 0) return true;
    return false;
  }
  function exato(t, palavras) {
    for (var i = 0; i < palavras.length; i++) if (t.indexOf(' ' + palavras[i] + ' ') >= 0) return true;
    return false;
  }
  function sorte(a) { return a[Math.floor(Math.random() * a.length)]; }
  function nomeVirgula() { return mem.nome ? ', ' + mem.nome : ''; }

  /* ---------- o que ele sabe ---------- */
  var FAMILIAS = {
    'Floral': { chaves: ['floral', 'flor', 'jasmim', 'rosa', 'lirio'], txt: 'Floral é delicada e marcante: lembra rosa, jasmim e lírio. Costuma combinar com primavera, encontros e ocasiões especiais.' },
    'Amadeirada': { chaves: ['amadeirad', 'madeira', 'cedro', 'sandalo'], txt: 'Amadeirada é quente e profunda: cedro, sândalo e um toque de terra seca. Costuma combinar com trabalho e dias mais frescos.' },
    'Cítrica': { chaves: ['citric', 'limao', 'laranja', 'bergamota', 'fresco'], txt: 'Cítrica é fresca e luminosa: limão, laranja e bergamota. Ótima para o calor e o dia a dia.' },
    'Oriental': { chaves: ['oriental', 'ambar', 'especiari', 'incenso'], txt: 'Oriental (ou âmbar) é intensa e envolvente: resinas, especiarias e âmbar. Costuma combinar com a noite e eventos.' },
    'Doce': { chaves: ['doce', 'gourmand', 'baunilha', 'caramelo'], txt: 'Doce (gourmand) é macia e acolhedora: baunilha, caramelo e frutas maduras. Combina com noite e tempo frio.' },
    'Aromática': { chaves: ['aromatic', 'lavanda', 'alecrim', 'salvia', 'erva'], txt: 'Aromática é verde e elegante: lavanda, alecrim e sálvia. Boa para o dia a dia e o trabalho.' }
  };
  var FRASCOS = 'Os quatro da primeira coleção (todos “em breve”):\n• Verité Feminino: Eau de Parfum, 50 ml. Sofisticação sem excesso.\n• Verité Masculino: Eau de Parfum, 40 ml. Uma presença que fica.\n• Verité Doréa: Eau de Parfum, 30 ml. Única, como você.\n• Kit Verité: frascos de 30, 50 e 20 ml, para presentear ou começar a coleção.';
  var CURIOSIDADES = [
    'O nariz se acostuma com o próprio perfume. Às vezes você não sente mais, mas quem está perto sente.',
    'Um perfume tem três momentos: saída, coração e fundo. O fundo é o que fica horas depois.',
    'O mesmo perfume pode cheirar diferente em cada pele.',
    'Banheiro não é um bom lugar para guardar perfume: o vapor e a mudança de temperatura atrapalham.',
    'Testar muitos perfumes de uma vez cansa o olfato. Dois ou três por vez já está ótimo.'
  ];

  function r(texto, chips, links) { return { texto: texto, chips: chips || [], links: links || [] }; }
  var MENU = ['Descobrir meu perfil', 'Ajuda com presente', 'Os perfumes', 'Entrega e troca', 'Dicas de perfume', 'Criar imagem', 'Falar com a equipe'];
  function link(rotulo, href) { return { rotulo: rotulo, href: href }; }
  function zapLink(msg) { return link('Abrir no WhatsApp', 'https://wa.me/' + ZAP + '?text=' + encodeURIComponent(msg)); }

  /* ---------- imagens: montagem desenhada no próprio aparelho, 3 por dia ---------- */
  var LIMITE_IMG = 3, CHAVE_IMG = 'verite_verix_img';
  var CENAS = {
    'Praia': { chaves: ['praia', 'mar', 'verao'], cores: ['#6ec6ff', '#bfe9ff', '#e8cf9a'] },
    'Noite estrelada': { chaves: ['noite', 'estrela', 'lua'], cores: ['#050818', '#141d45', '#2b2350'] },
    'Flores': { chaves: ['flor', 'jardim', 'rosa'], cores: ['#3b1530', '#8a3a63', '#e7a6b8'] },
    'Floresta': { chaves: ['floresta', 'mata', 'arvore', 'natureza'], cores: ['#07180f', '#14402a', '#3f6b3a'] },
    'Pôr do sol': { chaves: ['por do sol', 'sol', 'tarde'], cores: ['#2b1650', '#d9566b', '#ffb45e'] },
    'Espaço': { chaves: ['espaco', 'planeta', 'galaxia', 'universo'], cores: ['#000004', '#1a0b33', '#06203a'] },
    'Ouro': { chaves: ['ouro', 'dourad', 'luxo', 'preto'], cores: ['#050505', '#14110a', '#4a3815'] }
  };
  var ITENS = {
    'feminino': { chaves: ['feminino'], arq: 'frasco-feminino.webp', nome: 'Verité Feminino' },
    'masculino': { chaves: ['masculino'], arq: 'frasco-verite-hero.webp', nome: 'Verité Masculino' },
    'dorea': { chaves: ['dorea'], arq: 'frasco-dorea.webp', nome: 'Verité Doréa' },
    'kit': { chaves: ['kit'], arq: 'frasco-kits.webp', nome: 'Kit Verité' },
    'verix': { chaves: ['verix', 'pantera', 'voce', 'mascote'], arq: 'verix-ia-foto.webp', nome: 'Vérix', redondo: true }
  };
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
  function usadas() {
    try { var u = JSON.parse(win.localStorage.getItem(CHAVE_IMG) || 'null'); return u && u.dia === hoje() ? u.n : 0; }
    catch (e) { return 0; }
  }
  function achar(t, grupo) { for (var k in grupo) if (tem(t, grupo[k].chaves)) return k; return ''; }
  function criarImagem(cena, item) {
    var n = usadas();
    if (n >= LIMITE_IMG) return r('Você já usou as ' + LIMITE_IMG + ' imagens de hoje. Amanhã tem mais! ✦', ['Menu']);
    try { win.localStorage.setItem(CHAVE_IMG, JSON.stringify({ dia: hoje(), n: n + 1 })); } catch (e) { }
    var resta = LIMITE_IMG - n - 1;
    var resp = r('Aqui está: ' + ITENS[item].nome + ', cenário ' + cena + '.\nRestam ' + resta + ' de ' + LIMITE_IMG + ' hoje.', ['Criar imagem', 'Menu']);
    resp.img = { cena: cena, item: item, semente: Date.now() % 100000 };
    return resp;
  }
  function pedirImagem(t) {
    if (usadas() >= LIMITE_IMG) return r('Você já usou as ' + LIMITE_IMG + ' imagens de hoje. Amanhã tem mais! ✦', ['Menu']);
    var cena = achar(t, CENAS), item = achar(t, ITENS);
    if (cena) return criarImagem(cena, item || 'verix');
    fluxo = { tipo: 'imagem', item: item || 'verix' };
    return r('Eu faço montagens com os perfumes da Verité ou comigo, o Vérix. Escolha o cenário:', Object.keys(CENAS));
  }
  function desenhar(spec, tela) {
    var c = CENAS[spec.cena], it = ITENS[spec.item];
    if (!c || !it) return;
    var W = 720, H = 900, g = tela.getContext('2d'), s = spec.semente || 1;
    tela.width = W; tela.height = H;
    function acaso() { s = (s * 9301 + 49297) % 233280; return s / 233280; }
    function bola(x, y, raio, cor) { g.fillStyle = cor; g.beginPath(); g.arc(x, y, raio, 0, 7); g.fill(); }
    var f = g.createLinearGradient(0, 0, 0, H);
    c.cores.forEach(function (cor, i) { f.addColorStop(i / (c.cores.length - 1), cor); });
    g.fillStyle = f; g.fillRect(0, 0, W, H);
    var i;
    if (spec.cena === 'Praia') {
      bola(590, 130, 70, '#fff2a8'); g.fillStyle = '#1f86b8'; g.fillRect(0, 500, W, 170);
      g.fillStyle = '#e8cf9a'; g.fillRect(0, 660, W, 240);
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 4;
      for (i = 0; i < 22; i++) { var ox = acaso() * W, oy = 520 + acaso() * 130; g.beginPath(); g.arc(ox, oy, 22, 3.6, 5.8); g.stroke(); }
    } else if (spec.cena === 'Flores') {
      for (i = 0; i < 46; i++) {
        var fx = acaso() * W, fy = acaso() * H, fr = 9 + acaso() * 18, cor = ['#ffd1dc', '#ff8fab', '#fff3f6', '#f7b267'][i % 4];
        for (var k = 0; k < 5; k++) bola(fx + Math.cos(k * 1.256) * fr, fy + Math.sin(k * 1.256) * fr, fr * .75, cor);
        bola(fx, fy, fr * .5, '#ffd34d');
      }
    } else if (spec.cena === 'Floresta') {
      for (i = 0; i < 26; i++) {
        var ax = acaso() * W, ab = 560 + i * 13, ah = 160 + acaso() * 200;
        g.fillStyle = i % 2 ? '#0d2b1c' : '#163d27';
        g.beginPath(); g.moveTo(ax, ab - ah); g.lineTo(ax + ah * .3, ab); g.lineTo(ax - ah * .3, ab); g.fill();
      }
    } else if (spec.cena === 'Pôr do sol') {
      bola(360, 560, 190, '#ffd27a'); g.fillStyle = '#2a1233'; g.fillRect(0, 660, W, 240);
    } else {
      for (i = 0; i < 160; i++) bola(acaso() * W, acaso() * H, .6 + acaso() * 2.4, spec.cena === 'Ouro' ? '#d9bd85' : '#fff');
      if (spec.cena === 'Noite estrelada') { bola(585, 135, 62, '#f5efd0'); bola(560, 118, 56, '#0d1433'); }
      if (spec.cena === 'Espaço') { bola(130, 170, 74, '#c8643c'); bola(610, 300, 34, '#5aa9c9'); }
    }
    function legenda() {
      g.textAlign = 'center'; g.fillStyle = 'rgba(8,8,9,.72)'; g.fillRect(0, H - 92, W, 92);
      g.fillStyle = '#f1e3bf'; g.font = '38px "Cormorant Garamond", Georgia, serif';
      g.fillText(it.nome, W / 2, H - 48);
      g.font = '17px Jost, sans-serif'; g.fillText('montagem feita pelo Verix IA', W / 2, H - 18);
    }
    legenda();
    var foto = new Image();
    foto.onload = function () {
      var max = it.redondo ? 420 : 560, esc = Math.min(max / foto.width, max / foto.height);
      if (it.redondo) esc = max / foto.width;
      var w = foto.width * esc, h = foto.height * esc, x = (W - w) / 2, y = H - 140 - h;
      g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 40; g.shadowOffsetY = 18;
      if (it.redondo) {
        bola(W / 2, y + h / 2, w / 2 + 8, '#d9bd85'); g.shadowColor = 'transparent';
        g.beginPath(); g.arc(W / 2, y + h / 2, w / 2, 0, 7); g.clip();
      }
      g.drawImage(foto, x, y, w, h); g.restore();
    };
    foto.src = BASE + 'img/' + it.arq;
  }

  /* ---------- contas, data e pesquisa ---------- */
  function conta(bruto) {
    var e = bruto.toLowerCase().replace(/^\s*(quanto (é|e|da|dá)|calcula|calcule)\s*/, '').replace(/[?=]+\s*$/, '')
      .replace(/vezes|x/g, '*').replace(/dividido por|÷/g, '/').replace(/mais/g, '+').replace(/menos/g, '-').replace(/,/g, '.').trim();
    if (e.length > 40 || !/^[\d\s+\-*\/().]+$/.test(e) || !/\d\s*[+\-*\/]\s*[\d(]/.test(e) || /\*\*|\/\//.test(e)) return null;
    try {
      var v = Function('"use strict";return (' + e + ')')();
      if (!isFinite(v)) return r('Essa conta não tem resultado (não dá para dividir por zero).', ['Menu']);
      return r('Dá ' + String(Math.round(v * 1e6) / 1e6).replace('.', ',') + '. 🧮', ['Menu']);
    } catch (err) { return null; }
  }
  var IMPROPRIO = /\b(sex|porn|nud|pelad|erotic|prostitu|estupr|suicid|se matar|me matar|automutil|drog|cocain|maconha|bomba|arma de fogo|assassin|tortur|palavrao|mort[oa]s\b|cadaver|massacr|genital|penis|vagina)/;
  var CAPITAIS = { brasil: 'Brasília', franca: 'Paris', portugal: 'Lisboa', espanha: 'Madri', italia: 'Roma', alemanha: 'Berlim', inglaterra: 'Londres', 'reino unido': 'Londres', 'estados unidos': 'Washington', argentina: 'Buenos Aires', chile: 'Santiago', uruguai: 'Montevidéu', paraguai: 'Assunção', peru: 'Lima', colombia: 'Bogotá', mexico: 'Cidade do México', canada: 'Ottawa', japao: 'Tóquio', china: 'Pequim', russia: 'Moscou', egito: 'Cairo', pernambuco: 'Recife', paraiba: 'João Pessoa', alagoas: 'Maceió', ceara: 'Fortaleza', bahia: 'Salvador' };
  var SOLTAS = ' o a os as um uma de da do das dos e em no na que foi e funciona funcionam existe existem surgiu surgem descoberto descoberta inventado criado significa ';
  function palavras(x) {
    return norm(x).split(' ').filter(function (w) { return w && SOLTAS.indexOf(' ' + w + ' ') < 0; });
  }
  /* só aceita o artigo cujo título tem a ver com a pergunta */
  function combina(titulo, termo) {
    var a = palavras(titulo.replace(/\(.*?\)/g, '')), b = palavras(termo);
    if (!a.length || !b.length) return false;
    var tituloNaPergunta = a.every(function (w) { return b.indexOf(w) >= 0; }) && a.length * 2 >= b.length;
    var perguntaNoTitulo = b.every(function (w) { return a.indexOf(w) >= 0; }) && a.length <= b.length + 1;
    return tituloNaPergunta || perguntaNoTitulo;
  }
  function pesquisa(bruto) {
    var t = norm(bruto);
    if (/(me matar|se matar|suicid|automutil|me cortar|quero morrer)/.test(t)) return r('Sinto muito que você esteja assim. Fale agora com um adulto de confiança. No Brasil, o CVV atende de graça no telefone 188, a qualquer hora. Em perigo imediato, ligue 192.', ['Menu']);
    if (IMPROPRIO.test(t)) return r('Sobre esse assunto eu não falo. Posso ajudar com outra coisa?', ['Menu']);
    if (/^ (por que|porque|pq) /.test(t)) return r('Perguntas com “por que” eu ainda não sei explicar. Pergunte assim: “o que é …” ou “quem foi …”.', ['Menu']);
    var termo = bruto.replace(/^\s*(me )?(pesquis\w*( sobre)?|fala sobre|fale sobre|explica(r)?|o que (é|e|são|sao|foi|significa)|quem (é|e|foi)|onde (fica|é|e)|qual (é |e )?|como |quando |por ?que )\s*/i, '')
      .replace(/^(o|a|os|as|um|uma)\s+/i, '').replace(/[?!.]+$/, '').trim().slice(0, 120);
    var cap = /capital (?:da |do |de )?(.+)$/.exec(norm(termo).trim());
    if (cap && CAPITAIS[cap[1]]) return r('A capital é ' + CAPITAIS[cap[1]] + '.', ['Menu']);
    termo = termo.split(/\s+/).filter(function (w) { return SOLTAS.indexOf(' ' + norm(w).trim() + ' ') < 0; }).join(' ') || termo;
    if (termo.length < 2 || /@|\d{6,}/.test(termo)) return null;
    var resp = r('', []);
    resp.busca = termo;
    return resp;
  }
  function buscar(termo, pronto) {
    var falhou = r('Não achei uma resposta para isso. Tente com outras palavras.', ['Menu'], [zapLink('Olá! Tenho uma dúvida: ' + termo)]);
    if (!win.fetch) return pronto(falhou);
    var acabou = false;
    function fim(x) { if (!acabou) { acabou = true; clearTimeout(prazo); pronto(x); } }
    var prazo = setTimeout(function () { fim(falhou); }, 8000);
    win.fetch('https://pt.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=8&exlimit=8&prop=extracts&exintro=1&explaintext=1&exsentences=3&gsrsearch=' + encodeURIComponent(termo), { referrerPolicy: 'no-referrer', credentials: 'omit' })
      .then(function (x) { return x.json(); })
      .then(function (d) {
        var pags = d && d.query && d.query.pages, p = pags && Object.keys(pags).map(function (k) { return pags[k]; })
          .sort(function (x, y) { return x.index - y.index; })
          .filter(function (x) { return x.extract && combina(x.title, termo); })[0];
        if (!p || !p.extract) return fim(falhou);
        if (IMPROPRIO.test(norm(p.title + ' ' + p.extract))) return fim(r('Esse resultado não é um assunto para o chat da loja.', ['Menu']));
        var txt = p.extract.trim();
        if (txt.length > 480) txt = txt.slice(0, 480).replace(/\s+\S*$/, '') + '…';
        fim(r('Pesquisei na Wikipédia e achei “' + p.title + '”:\n' + txt, ['Menu'], [link('Ler mais', 'https://pt.wikipedia.org/?curid=' + p.pageid)]));
      })
      .catch(function () { fim(falhou); });
  }

  /* ---------- conversas com passos ---------- */
  var fluxo = null;
  var PERGUNTAS = [
    { k: 'familia', p: 'Qual cheiro combina mais com você?', o: ['Floral', 'Amadeirada', 'Cítrica', 'Oriental', 'Doce', 'Aromática'] },
    { k: 'intensidade', p: 'Qual intensidade você prefere?', o: ['Leve', 'Moderada', 'Intensa'] },
    { k: 'ocasiao', p: 'Em qual ocasião vai usar?', o: ['Dia a dia', 'Trabalho', 'Noite', 'Ocasiões especiais'] }
  ];
  function escolha(t, opcoes) {
    for (var i = 0; i < opcoes.length; i++) if (t.indexOf(norm(opcoes[i])) >= 0) return opcoes[i];
    return '';
  }
  function comecarQuiz() {
    fluxo = { tipo: 'quiz', passo: 0, resp: {} };
    return r('Bora! São três perguntas.\n' + PERGUNTAS[0].p, PERGUNTAS[0].o);
  }
  function seguirFluxo(bruto, t) {
    if (exato(t, ['cancelar', 'sair', 'parar', 'voltar', 'menu'])) { fluxo = null; return r('Tudo bem! O que você quer fazer?', MENU); }

    if (fluxo.tipo === 'quiz') {
      var q = PERGUNTAS[fluxo.passo];
      var op = escolha(t, q.o);
      if (!op) return null;
      fluxo.resp[q.k] = op;
      fluxo.passo++;
      if (fluxo.passo < PERGUNTAS.length) return r(PERGUNTAS[fluxo.passo].p, PERGUNTAS[fluxo.passo].o);
      mem.perfil = fluxo.resp; mem.gosto = fluxo.resp.familia; fluxo = null;
      return r('Seu perfil Verité' + nomeVirgula() + ': ' + mem.perfil.familia + ', ' + mem.perfil.intensidade.toLowerCase() + ', para ' + mem.perfil.ocasiao.toLowerCase() + '. ✦\n' + FAMILIAS[mem.perfil.familia].txt + '\nGuardei na memória. As fragrâncias estão a caminho.',
        ['Os perfumes', 'Ajuda com presente', 'Menu'], [link('Avise-me quando chegar', '/index.html#lancamento')]);
    }

    if (fluxo.tipo === 'presente') {
      if (fluxo.passo === 0) {
        var quem = escolha(t, ['Para ela', 'Para ele', 'Para mim', 'Ainda não sei']);
        if (!quem) return null;
        fluxo = null;
        var dica = {
          'Para ela': 'Para ela, olhe o Verité Feminino (50 ml) ou o Doréa (30 ml).',
          'Para ele': 'Para ele, olhe o Verité Masculino (40 ml).',
          'Para mim': 'Para você, vale fazer o teste de perfil antes de escolher.',
          'Ainda não sei': 'Na dúvida, o Kit Verité (30, 50 e 20 ml) foi pensado para presentear.'
        }[quem];
        return r(dica + '\nOs perfumes ainda estão “em breve”.', ['Descobrir meu perfil', 'Menu'], [link('Ver os perfumes', '/produtos.html')]);
      }
    }

    if (fluxo.tipo === 'imagem') {
      var cena = achar(t, CENAS);
      if (!cena) return null;
      var item = achar(t, ITENS) || fluxo.item; fluxo = null;
      return criarImagem(cena, item);
    }

    if (fluxo.tipo === 'mensagem') {
      fluxo = null;
      var msg = 'Olá! Vim pelo Verix IA, no site da VERITÉ.' + (mem.nome ? ' Meu nome é ' + mem.nome + '.' : '') + '\n\n' + bruto.slice(0, 600);
      return r('Mensagem pronta. Ela só é enviada quando você tocar em enviar no WhatsApp.', ['Menu'], [zapLink(msg)]);
    }
    return null;
  }

  /* ---------- o cérebro ---------- */
  function pensar(bruto) {
    var t = norm(bruto);

    if (fluxo) {
      var passo = seguirFluxo(bruto, t);
      if (passo) return passo;
      /* não era uma resposta do passo: sai dele e trata como pergunta nova */
      fluxo = null;
    }

    var m = /(?:meu nome (?:é|e)|me chamo|pode me chamar de)\s+([A-Za-zÀ-ÿ]{2,20})/i.exec(bruto);
    if (m) {
      mem.nome = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
      return r('Prazer, ' + mem.nome + '! Vou lembrar de você neste aparelho. ✦', MENU);
    }
    if (tem(t, ['qual meu nome', 'qual e meu nome', 'qual e o meu nome', 'sabe meu nome', 'lembra de mim'])) {
      return r(mem.nome ? 'Claro! Você é ' + mem.nome + '.' : 'Ainda não sei. Escreva “meu nome é …” que eu guardo.', ['O que você lembra?']);
    }
    if (tem(t, ['o que voce lembra', 'o que vc lembra', 'sua memoria', 'memoria'])) {
      var l = [];
      if (mem.nome) l.push('• Seu nome: ' + mem.nome);
      if (mem.perfil) l.push('• Seu perfil: ' + mem.perfil.familia + ', ' + mem.perfil.intensidade + ', ' + mem.perfil.ocasiao);
      else if (mem.gosto) l.push('• Você gosta de: ' + mem.gosto);
      return r((l.length ? 'Eu lembro disto:\n' + l.join('\n') : 'Ainda não sei nada sobre você.') + '\nTudo fica só neste aparelho. Para apagar, toque em “Apagar” lá em cima.', ['Menu']);
    }
    if (tem(t, ['apagar memoria', 'esquece tudo', 'esqueca tudo', 'limpar conversa'])) { apagar(); return null; }

    if (/ (imagem|imagens|desenho|desenha|desenhe|figura|foto|wallpaper) /.test(t)) return pedirImagem(t);
    var c = conta(bruto);
    if (c) return c;
    if (tem(t, ['que dia e hoje', 'qual a data', 'data de hoje'])) return r('Hoje é ' + new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '.', ['Menu']);
    if (tem(t, ['que horas'])) return r('Agora são ' + hora(Date.now()) + ' no seu aparelho.', ['Menu']);
    var geral = /^\s*(quem |o que (é|e|são|sao|foi|significa) |onde fica |me fala sobre |fale sobre |pesquis)/i.test(bruto);
    if (geral && !tem(t, ['voce', 'vc', 'verite', 'verix', 'perfume', 'clube', 'frete', 'troca', 'entrega', 'pedido', 'familia', 'nota', 'parfum', 'toilette', 'cologne', 'olfativ'])) {
      var g = pesquisa(bruto);
      if (g) return g;
    }

    if (tem(t, ['descobrir meu', 'quiz', 'teste de perfil', 'qual perfume combina', 'combina comigo', 'me indica', 'me recomenda', 'recomend', 'indicar', 'escolher'])) return comecarQuiz();
    if (tem(t, ['presente', 'presentear', 'aniversario', 'namorad', 'minha mae', 'meu pai', 'natal'])) {
      fluxo = { tipo: 'presente', passo: 0 };
      return r('Que legal! Para quem é o presente?', ['Para ela', 'Para ele', 'Para mim', 'Ainda não sei']);
    }
    if (tem(t, ['falar com a equipe', 'atendente', 'humano', 'pessoa de verdade', 'montar mensagem', 'falar com alguem', 'whats', 'zap'])) {
      fluxo = { tipo: 'mensagem' };
      return r('Escreva aqui o que você precisa, que eu monto a mensagem para a equipe.', ['Cancelar'], [link('Abrir o WhatsApp direto', 'https://wa.me/' + ZAP)]);
    }

    if (tem(t, ['meu carrinho', 'carrinho', 'sacola'])) {
      var n = lista('verite_cart').reduce(function (a, i) { return a + (i && i.qty || 0); }, 0);
      return r(n ? 'Você tem ' + n + (n === 1 ? ' item' : ' itens') + ' no carrinho.' : 'Seu carrinho está vazio por enquanto.', ['Como faço um pedido?'], [link('Ver carrinho', '/carrinho.html')]);
    }
    if (tem(t, ['favorit'])) {
      var f = lista('verite_favorites').length;
      return r(f ? 'Você tem ' + f + (f === 1 ? ' favorito' : ' favoritos') + ' neste aparelho.' : 'Toque no ♥ de um perfume para guardar aqui.', ['Menu'], [link('Ver favoritos', '/favoritos.html')]);
    }

    if (tem(t, ['entrega e troca'])) return r('Sobre o que você quer saber?', ['Entrega', 'Frete e prazo', 'Troca', 'Pagamento', 'Como faço um pedido?']);
    if (tem(t, ['troca', 'trocar', 'devolv', 'devoluc', 'reembolso', 'defeito', 'arrepend'])) return r('A troca é pedida pelo WhatsApp em até 7 dias após o recebimento, com o pedido lacrado e sem uso. Informe o número do pedido e o motivo.', ['Falar com a equipe', 'Menu'], [link('Página de Trocas', '/trocas.html')]);
    if (tem(t, ['frete', 'prazo', 'demora', 'quanto tempo leva'])) return r('Ainda não há prazo nem valor de frete fixos. A equipe informa os dois para o seu endereço, antes de qualquer cobrança.', ['Falar com a equipe', 'Menu']);
    if (tem(t, ['pagamento', 'pagar', 'pix', 'cartao de cred', 'boleto', 'parcel'])) return r('O site ainda não processa pagamento sozinho. A equipe informa as formas aceitas no momento (como Pix e transferência) e confirma tudo com você.', ['Menu'], [link('Página de Pagamentos', '/pagamentos.html')]);
    if (tem(t, ['pedido', 'comprar', 'compra', 'encomend'])) return r('Você monta o carrinho no site, recebe um resumo e envia à equipe pelo WhatsApp. Ela confirma a disponibilidade, o frete e o prazo antes de cobrar.', ['Falar com a equipe', 'Menu'], [link('Ver carrinho', '/carrinho.html')]);
    if (tem(t, ['entrega', 'enviar', 'envio', 'correio', 'receber'])) return r('Depois de fechar o carrinho, a equipe confirma a disponibilidade, calcula o frete da sua região e combina o prazo com você.', ['Frete e prazo', 'Menu'], [link('Página de Entregas', '/entregas.html')]);

    if (tem(t, ['preco', 'quanto custa', 'quanto e', 'valor', 'caro', 'barato', 'desconto', 'cupom', 'promocao'])) return r('Ainda não há preços publicados. Quem é do Clube Verité pode aplicar cupons no carrinho. Entre na lista de espera para saber primeiro.', ['Clube Verité', 'Menu'], [link('Lista de espera', '/index.html#lancamento')]);
    if (tem(t, ['lancamento', 'lanca', 'quando chega', 'quando vai', 'quando sai', 'estoque', 'disponivel', 'avise', 'lista de espera'])) return r('Ainda não temos data definida. As novidades saem aqui no site e no Instagram @verite.perfumes.', ['Os perfumes', 'Menu'], [link('Avise-me', '/index.html#lancamento')]);
    if (tem(t, ['clube', 'pontos', 'membro', 'codigo'])) return r('O Clube Verité é a área de membros: cartão digital, pontos, benefícios, cupons e novidades. Dá para criar conta sem código. Quem recebe um cartão Verité ativa o código.', ['Menu'], [link('Entrar no Clube', '/clube')]);

    if (tem(t, ['durar', 'duracao', 'fixa', 'aplicar', 'borrif', 'passar o perfume', 'como usar', 'como passar'])) return r('Para durar mais:\n• passe na pele hidratada\n• use punhos, pescoço e atrás das orelhas\n• borrife a uns 15 a 20 cm\n• sem exagero: poucas borrifadas bastam', ['Como guardar', 'Menu'], [link('Guia de Fragrâncias', '/guia-de-fragrancias.html')]);
    if (tem(t, ['guardar', 'armazen', 'conservar', 'estrag', 'validade'])) return r('Guarde bem fechado, de preferência na caixa, em lugar fresco e longe do sol. Evite o banheiro.', ['Como durar mais', 'Menu']);
    if (tem(t, ['parfum', 'toilette', 'cologne', 'concentrac', 'extrait'])) return r('A diferença é a quantidade de essência (faixas aproximadas):\n• Eau de Cologne: 2% a 5%\n• Eau de Toilette: 5% a 15%\n• Eau de Parfum: 15% a 20%\n• Parfum: 20% a 40%', ['Menu']);
    if (tem(t, ['nota', 'piramide', 'saida', 'coracao', 'fundo'])) return r('Saída é a primeira impressão. Coração é o corpo do perfume. Fundo é o que fica por horas. Por isso, espere um pouco antes de decidir.', ['Famílias olfativas', 'Menu']);
    if (tem(t, ['familia', 'olfativ'])) return r('São seis famílias. Qual você quer conhecer?', Object.keys(FAMILIAS));
    for (var k in FAMILIAS) {
      if (tem(t, FAMILIAS[k].chaves)) { mem.gosto = k; return r(FAMILIAS[k].txt, ['Descobrir meu perfil', 'Famílias olfativas', 'Menu']); }
    }

    if (tem(t, ['dicas de perfume', 'dica'])) return r('Sobre o quê?', ['Como durar mais', 'Como guardar', 'Parfum ou Toilette', 'Famílias olfativas', 'Curiosidade']);
    if (tem(t, ['curiosidade', 'conta uma', 'me conta'])) return r(sorte(CURIOSIDADES), ['Curiosidade', 'Menu']);
    if (tem(t, ['piada', 'me faz rir'])) return r(sorte(['Por que a pantera usa perfume? Para não ser só “mais um bicho no pedaço”. 🐾', 'Meu perfume favorito? O “Miau de Parfum”. Brincadeira, sou uma pantera séria. 😼']), ['Curiosidade', 'Menu']);
    if (tem(t, ['os perfumes', 'perfumes', 'catalogo', 'colecao', 'dorea', 'feminino', 'masculino', 'kit', 'frasco', 'produtos'])) return r(FRASCOS, ['Ajuda com presente', 'Descobrir meu perfil'], [link('Ver os perfumes', '/produtos.html')]);
    if (tem(t, ['instagram', 'insta', 'rede social'])) return r('Nosso Instagram é @verite.perfumes.', ['Menu'], [link('Abrir Instagram', 'https://www.instagram.com/verite.perfumes/')]);
    if (tem(t, ['privacidade', 'meus dados', 'lgpd'])) return r('A conversa fica guardada só no seu aparelho. Em perguntas gerais, o assunto é enviado à Wikipédia para pesquisar. Você pode apagar quando quiser.', ['Menu'], [link('Política de Privacidade', '/privacidade.html')]);
    if (tem(t, ['mestres', 'poster', 'cofre', 'passaporte'])) return r('Em Mestres do Perfume tem experimentos, o Passaporte do Nariz e o Cofre do Colecionador.', ['Menu'], [link('Conhecer os Mestres', '/mestres')]);
    if (tem(t, ['verite', 'a marca', 'quem somos', 'empresa'])) return r('A VERITÉ é uma casa de perfumaria: um perfume é mais do que um aroma, é uma forma de expressar quem você é.', ['Os perfumes', 'Menu'], [link('Sobre a Verité', '/sobre.html')]);
    if (tem(t, ['quem e voce', 'quem e vc', 'voce e um robo', 'vc e um robo', 'voce e uma ia', 'vc e uma ia', 'e humano'])) return r('Sou o Vérix, o mascote da Verité. Aqui sou um assistente automático, não uma pessoa. Para falar com gente de verdade, chame a equipe.', ['Falar com a equipe', 'Menu']);
    if (tem(t, ['o que voce faz', 'o que vc faz', 'ajuda', 'menu', 'opcoes'])) return r('Eu posso:\n• descobrir seu perfil de perfume\n• ajudar com presente\n• explicar famílias, notas e cuidados\n• tirar dúvidas de pedido, entrega e troca\n• ver seu carrinho e favoritos\n• lembrar seu nome e seu gosto\n• montar a mensagem para a equipe\n• contar curiosidades\n• criar 3 imagens por dia\n• fazer contas\n• pesquisar outros assuntos na Wikipédia', MENU);
    if (tem(t, ['obrigad', 'valeu', 'brigad'])) return r('De nada' + nomeVirgula() + '! Estou por aqui. ✦', ['Menu']);
    if (tem(t, ['tchau', 'ate mais', 'ate logo', 'falou'])) return r('Até logo' + nomeVirgula() + '! Volte sempre. 🐾');
    if (tem(t, ['tudo bem', 'tudo bom', 'como vai', 'como voce esta'])) return r('Tudo ótimo! E você' + nomeVirgula() + '? Em que posso ajudar?', MENU);
    if (exato(t, ['oi', 'ola', 'eai', 'opa', 'hey']) || tem(t, ['bom dia', 'boa tarde', 'boa noite', 'oii', 'olaa'])) return r('Oi' + nomeVirgula() + '! Em que posso ajudar?', MENU);

    var outra = pesquisa(bruto);
    if (outra) return outra;

    return r('Essa eu ainda não sei responder. Posso mandar sua pergunta para a equipe?', ['Menu', 'Os perfumes'], [zapLink('Olá! Vim pelo Verix IA e tenho uma dúvida: ' + bruto.slice(0, 300))]);
  }

  /* ---------- tela ---------- */
  function el(tag, cls, pai, texto) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (texto != null) n.textContent = texto;
    if (pai) pai.appendChild(n);
    return n;
  }
  function foto(cls, pai) {
    var i = el('img', cls, pai);
    i.src = FOTO; i.alt = ''; i.width = 192; i.height = 192; i.decoding = 'async';
    return i;
  }

  var botao, painel, corpo, chipsBox, campo, convite, digitando, fila = 0, pintado = false;

  function hora(ms) {
    var d = new Date(ms);
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }
  function hrefSeguro(h) { return /^(https:\/\/(wa\.me|www\.instagram\.com|pt\.wikipedia\.org)\/|\/(?!\/))/.test(String(h)); }
  function bolha(msg) {
    var b = el('div', 'vxia-msg ' + (msg.eu ? 'eu' : 'ele'), corpo);
    el('p', '', b, msg.texto);
    if (msg.img && CENAS[msg.img.cena] && ITENS[msg.img.item]) {
      var tela = el('canvas', 'vxia-img', b);
      tela.setAttribute('role', 'img');
      tela.setAttribute('aria-label', ITENS[msg.img.item].nome + ', cenário ' + msg.img.cena);
      desenhar(msg.img, tela);
      var baixar = el('button', 'vxia-link vxia-baixar', b, 'Salvar imagem');
      baixar.type = 'button';
      baixar.addEventListener('click', function () {
        var a = doc.createElement('a'); a.download = 'verix-ia.png'; a.href = tela.toDataURL('image/png');
        doc.body.appendChild(a); a.click(); a.remove();
      });
    }
    (msg.links || []).forEach(function (l) {
      if (!l || !hrefSeguro(l.href)) return;
      var a = el('a', 'vxia-link', b, l.rotulo);
      a.href = l.href;
      if (/^https/.test(l.href)) { a.target = '_blank'; a.rel = 'noopener'; }
      else a.addEventListener('click', function () { fechar(); });
    });
    el('time', '', b, hora(msg.quando));
    corpo.scrollTop = corpo.scrollHeight;
  }
  function chips(l) {
    chipsBox.textContent = '';
    (l || []).forEach(function (c) {
      var b = el('button', 'vxia-chip', chipsBox, c);
      b.type = 'button';
      b.addEventListener('click', function () { enviar(c); });
    });
    corpo.scrollTop = corpo.scrollHeight;
  }
  function registrar(msg) {
    msg.quando = Date.now();
    mem.hist.push(msg);
    mem.hist = mem.hist.slice(-MAX_HIST);
    salvar();
    bolha(msg);
  }
  function responder(resp) {
    var minha = ++fila;
    digitando.hidden = false; corpo.scrollTop = corpo.scrollHeight;
    setTimeout(function () {
      if (minha === fila) digitando.hidden = true;
      registrar({ eu: false, texto: resp.texto, links: resp.links, img: resp.img });
      if (minha === fila) chips(resp.chips);
    }, Math.min(350 + resp.texto.length * 4, 1100));
  }
  function enviar(texto) {
    texto = String(texto || '').trim().slice(0, 600);
    if (!texto) return;
    chips([]);
    /* número longo (cartão, CPF, telefone) não é guardado */
    if (/(\d[\s.\-]?){11,}/.test(texto)) {
      bolha({ eu: true, texto: '••••', quando: Date.now() });
      responder(r('Por segurança, não mande números de cartão, documento ou senha aqui. Eu não guardei essa mensagem.', ['Menu']));
      return;
    }
    registrar({ eu: true, texto: texto });
    var resp = pensar(texto);
    salvar();
    if (!resp) return;
    if (!resp.busca) return responder(resp);
    var minha = ++fila;
    digitando.hidden = false; corpo.scrollTop = corpo.scrollHeight;
    buscar(resp.busca, function (achado) { if (minha === fila) responder(achado); });
  }
  function saudar() {
    var texto = mem.nome
      ? 'Que bom te ver de novo, ' + mem.nome + '! ✦' + (mem.gosto ? ' Ainda curtindo a família ' + mem.gosto + '?' : '') + ' Como posso ajudar?'
      : 'Oi! Eu sou o Vérix, da Verité. 🐾\nPosso ajudar a escolher um perfume, tirar dúvidas ou chamar a equipe. Como você se chama? (escreva “meu nome é …”)';
    responder(r(texto, MENU));
  }
  function apagar() {
    mem = { nome: '', perfil: null, gosto: '', hist: [] };
    fluxo = null; fila++;
    try { win.localStorage.removeItem(CHAVE); } catch (e) { }
    corpo.textContent = ''; digitando.hidden = true; chips([]);
    responder(r('Pronto, apaguei a conversa e tudo o que eu lembrava. Vamos começar de novo?', MENU));
  }

  function abrir() {
    if (!pintado) {
      pintado = true;
      mem.hist.forEach(bolha);
      var ult = mem.hist[mem.hist.length - 1];
      if (!ult) saudar();
      else if (Date.now() - ult.quando > 30 * 60 * 1000) saudar();
      else chips(MENU);
    }
    convite.hidden = true;
    painel.hidden = false;
    doc.documentElement.classList.add('vxia-aberto');
    botao.setAttribute('aria-expanded', 'true');
    corpo.scrollTop = corpo.scrollHeight;
    /* no celular não abre o teclado sozinho */
    if (win.matchMedia && win.matchMedia('(hover:hover)').matches) campo.focus();
    else painel.focus();
  }
  function fechar() {
    painel.hidden = true;
    doc.documentElement.classList.remove('vxia-aberto', 'vxia-tudo');
    painel.classList.remove('cheia');
    var tc = painel.querySelector('.vxia-cheia');
    tc.setAttribute('aria-pressed', 'false'); tc.setAttribute('aria-label', 'Tela cheia');
    botao.setAttribute('aria-expanded', 'false');
  }

  function montar() {
    if (!doc.body) return;
    carregar();
    var css = el('link', '', doc.head); css.rel = 'stylesheet'; css.href = BASE + 'css/verix-ia.css';
    css.onload = construir;                      /* só aparece já estilizado */
  }
  function construir() {
    var raiz = el('aside', 'vxia', doc.body);
    raiz.setAttribute('aria-label', 'Verix IA');

    botao = el('button', 'vxia-abrir', raiz);
    botao.type = 'button';
    botao.setAttribute('aria-expanded', 'false');
    botao.setAttribute('aria-controls', 'vxia-painel');
    foto('', botao);
    el('span', '', botao, 'Falar com o Vérix');

    convite = el('button', 'vxia-convite', raiz, 'Oi! Eu sou o Vérix. Posso te ajudar? 🐾');
    convite.type = 'button'; convite.hidden = true;

    painel = el('div', 'vxia-painel', raiz);
    painel.id = 'vxia-painel'; painel.hidden = true; painel.tabIndex = -1;
    painel.setAttribute('role', 'dialog');
    painel.setAttribute('aria-label', 'Conversa com o Verix IA');

    var topo = el('div', 'vxia-topo', painel);
    foto('', topo);
    var quem = el('div', 'vxia-quem', topo);
    var nome = el('strong', '', quem, 'Verix IA');
    var selo = el('i', 'vxia-selo', nome, '✓');
    selo.title = 'Assistente oficial da Verité';
    selo.setAttribute('role', 'img'); selo.setAttribute('aria-label', 'certificado: assistente oficial da Verité');
    el('span', '', quem, 'assistente automático · online');
    var lixo = el('button', 'vxia-acao', topo, 'Apagar');
    lixo.type = 'button'; lixo.setAttribute('aria-label', 'Apagar conversa e memória');
    var cheia = el('button', 'vxia-acao vxia-cheia', topo, '⛶');
    cheia.type = 'button'; cheia.setAttribute('aria-label', 'Tela cheia'); cheia.setAttribute('aria-pressed', 'false');
    cheia.addEventListener('click', function () {
      var ligada = painel.classList.toggle('cheia');
      cheia.setAttribute('aria-pressed', String(ligada));
      cheia.setAttribute('aria-label', ligada ? 'Sair da tela cheia' : 'Tela cheia');
      doc.documentElement.classList.toggle('vxia-tudo', ligada);
      corpo.scrollTop = corpo.scrollHeight;
    });
    var x = el('button', 'vxia-acao vxia-x', topo, '×');
    x.type = 'button'; x.setAttribute('aria-label', 'Fechar conversa');

    var rolagem = el('div', 'vxia-rolagem', painel);
    rolagem.setAttribute('data-lenis-prevent', '');
    corpo = el('div', 'vxia-corpo', rolagem);
    corpo.setAttribute('role', 'log');
    corpo.setAttribute('aria-live', 'polite');
    corpo.tabIndex = 0;
    corpo.setAttribute('aria-label', 'Mensagens');
    digitando = el('div', 'vxia-digitando', rolagem, 'Vérix está digitando…');
    digitando.hidden = true;
    chipsBox = el('div', 'vxia-chips', painel);

    var form = el('form', 'vxia-form', painel);
    campo = el('input', '', form);
    campo.type = 'text'; campo.maxLength = 600; campo.autocomplete = 'off';
    campo.placeholder = 'Mensagem'; campo.setAttribute('aria-label', 'Escreva sua mensagem');
    campo.setAttribute('enterkeyhint', 'send');
    var ir = el('button', '', form, '➤');
    ir.type = 'submit'; ir.setAttribute('aria-label', 'Enviar');

    botao.addEventListener('click', function () { if (painel.hidden) abrir(); else fechar(); });
    convite.addEventListener('click', abrir);
    x.addEventListener('click', function () { fechar(); botao.focus(); });
    lixo.addEventListener('click', apagar);
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var v = campo.value; campo.value = ''; enviar(v);
    });
    painel.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Escape') { fechar(); botao.focus(); }
    });

    /* o Vérix puxa conversa sozinho, uma vez por visita */
    var ja = false;
    try { ja = win.sessionStorage.getItem('verite-vxia') === '1'; } catch (e) { }
    if (!ja) {
      setTimeout(function () {
        if (!painel.hidden) return;
        if (mem.nome) convite.textContent = 'Oi de novo, ' + mem.nome + '! Precisa de ajuda? 🐾';
        convite.hidden = false;
        try { win.sessionStorage.setItem('verite-vxia', '1'); } catch (e) { }
        setTimeout(function () { convite.hidden = true; }, 9000);
      }, 2500);
    }
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', montar);
  else montar();
})();
