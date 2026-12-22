/* =====================================================================
   VERIX IA: conversa com o mascote (estilo mensageiro).
   - roda no navegador: sem servidor, sem IA paga, sem limite de mensagens
   - memória (nome, perfil e conversa) só no localStorage deste aparelho
   - sobre a loja, só afirma o que o site já publica: sem preço, prazo ou data
   - perguntas gerais vão para a Wikipédia (só o assunto)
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
  function vazia() { return { nome: '', perfil: null, gosto: '', hist: [], diario: [], lembretes: [], duvidas: [], recorde: 0, voz: false, piper: false, claro: false, querido: '' }; }
  var mem = vazia();
  function carregar() {
    try {
      var m = JSON.parse(win.localStorage.getItem(CHAVE) || 'null');
      if (m && typeof m === 'object') {
        mem.nome = typeof m.nome === 'string' ? m.nome : '';
        mem.gosto = typeof m.gosto === 'string' ? m.gosto : '';
        mem.perfil = m.perfil && m.perfil.familia ? m.perfil : null;
        mem.hist = Array.isArray(m.hist) ? m.hist.slice(-MAX_HIST) : [];
        ['diario', 'lembretes', 'duvidas'].forEach(function (k) { mem[k] = Array.isArray(m[k]) ? m[k].slice(-20) : []; });
        mem.recorde = Number(m.recorde) || 0;
        mem.voz = m.voz === true;
        mem.piper = m.piper === true;
        mem.claro = m.claro === true;
        mem.querido = typeof m.querido === 'string' ? m.querido : '';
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
  var MENU = ['Descobrir meu perfil', 'Perfume do dia', 'Jogo do cheiro', 'Diário de perfume', 'Lembrete de presente', 'Ajuda com presente', 'Avise-me do lançamento', 'Meu cartão', 'Conhecer o site', 'Os perfumes', 'Entrega e troca', 'Dicas de perfume', 'Falar com a equipe'];
  function link(rotulo, href) { return { rotulo: rotulo, href: href }; }
  function zapLink(msg) { return link('Abrir no WhatsApp', 'https://wa.me/' + ZAP + '?text=' + encodeURIComponent(msg)); }

  /* ---------- avise-me, guia do site e cartão do perfil ---------- */
  var AVISOS = { 'Doréa': '/perfume-dorea.html', 'Feminino': '/perfume-feminino.html', 'Masculino': '/perfume-masculino.html', 'Kit': '/perfume-kit.html' };
  function aviseMe(qual) {
    if (!Object.prototype.hasOwnProperty.call(AVISOS, qual)) { fluxo = { tipo: 'avise' }; return r('De qual perfume você quer ser avisado?', Object.keys(AVISOS)); }
    mem.querido = qual;
    return r('Na página do ' + (qual === 'Kit' ? 'Kit Verité' : 'Verité ' + qual) + ' tem o “Avise-me”. O cadastro é feito lá, não aqui na conversa.', ['Outro perfume', 'Menu'], [link('Abrir o Avise-me', AVISOS[qual])]);
  }
  var GUIA = [
    [['meu frasco', 'montar frasco', 'montar um frasco', 'montar o frasco'], 'Em “Meu Frasco” você monta um frasco em 3D.', 'Montar meu frasco', '/mestres#meu-frasco'],
    [['passaporte'], 'No Passaporte do Nariz você conquista 8 selos.', 'Abrir o Passaporte', '/mestres#passaporte'],
    [['cofre'], 'O Cofre do Colecionador fica em Mestres do Perfume.', 'Abrir o Cofre', '/mestres#cofre'],
    [['mestres', 'poster'], 'Mestres do Perfume conta sobre quem cria perfumes e tem experimentos.', 'Conhecer os Mestres', '/mestres'],
    [['guia de fragr'], 'O Guia de Fragrâncias explica famílias, notas e cuidados.', 'Abrir o Guia', '/guia-de-fragrancias.html'],
    [['central de ajuda'], 'A Central de Ajuda reúne as respostas do site.', 'Abrir a Central', '/central']
  ];
  var PASSEIO = ['Montar meu frasco', 'Passaporte do Nariz', 'Cofre', 'Mestres', 'Guia de Fragrâncias', 'Central de Ajuda'];
  function cofreAberto() { try { return win.localStorage.getItem('verite_mestres_poster') === '1'; } catch (e) { return false; } }
  function guia(t) {
    for (var i = 0; i < GUIA.length; i++) if (tem(t, GUIA[i][0])) {
      /* frasco, passaporte e cofre ficam dentro do Cofre, que só abre com o pôster */
      var trancado = /#(meu-frasco|passaporte|cofre)$/.test(GUIA[i][3]) && !cofreAberto();
      return r(GUIA[i][1] + (trancado ? '\nEle fica no Cofre do Colecionador, que abre para quem tem o pôster dos Mestres: é só escanear.' : ''), ['Conhecer o site', 'Menu'],
        [link(trancado ? 'Ver o Cofre' : GUIA[i][2], trancado ? '/mestres#cofre' : GUIA[i][3])]);
    }
    if (tem(t, ['conhecer o site', 'guia do site', 'o que tem no site'])) return r('Para onde você quer ir?', PASSEIO);
    return null;
  }
  function meuCartao() {
    if (!mem.perfil) { var q = comecarQuiz(); q.texto = 'Para o cartão eu preciso do seu perfil.\n' + q.texto; return q; }
    var c = r('Pronto, este é o seu cartão. ✦', ['Menu']);
    c.cartao = { nome: mem.nome, familia: mem.perfil.familia, intensidade: mem.perfil.intensidade, ocasiao: mem.perfil.ocasiao };
    return c;
  }
  function desenharCartao(d, pai) {
    var quadro = el('canvas', '', null); quadro.width = 720; quadro.height = 900;
    var g = quadro.getContext && quadro.getContext('2d');
    if (!g) return;
    var caixa = el('div', 'vxia-cartao', pai), img = el('img', '', caixa), baixar = el('a', 'vxia-link', caixa, 'Salvar cartão');
    img.alt = 'Cartão do perfil: ' + d.familia + ', ' + d.intensidade + ', ' + d.ocasiao;
    var pantera = new win.Image();
    function pintar() {
      var fundo = g.createLinearGradient(0, 0, 720, 900); fundo.addColorStop(0, '#1d1b17'); fundo.addColorStop(1, '#0b0b0c');
      g.fillStyle = fundo; g.fillRect(0, 0, 720, 900);
      g.strokeStyle = '#d9bd85'; g.lineWidth = 3; g.strokeRect(30, 30, 660, 840);
      g.textAlign = 'center';
      function escreve(txt, y, tam, cor) { g.fillStyle = cor; g.font = tam + 'px Georgia, serif'; g.fillText(txt, 360, y, 600); }
      escreve('VERITÉ', 110, 46, '#d9bd85');
      if (pantera.naturalWidth) {
        g.save(); g.beginPath(); g.arc(360, 300, 140, 0, Math.PI * 2); g.clip();
        g.drawImage(pantera, 220, 160, 280, 280); g.restore();
        g.beginPath(); g.arc(360, 300, 142, 0, Math.PI * 2); g.stroke();
      }
      escreve(d.nome ? 'Perfil de ' + d.nome : 'Meu perfil de perfume', 530, 32, '#f3efe6');
      escreve(d.familia, 640, 86, '#f1e3bf');
      escreve(d.intensidade + ' · ' + d.ocasiao, 710, 34, '#cfc8b8');
      escreve('veriteperfumes.com.br', 830, 26, '#bdb6a6');
      img.src = quadro.toDataURL('image/png');
      baixar.href = img.src; baixar.download = 'meu-perfil-verite.png';
    }
    img.onload = function () { corpo.scrollTop = corpo.scrollHeight; };
    pantera.onload = pintar; pantera.onerror = pintar; pantera.src = FOTO;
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
    falhou.falhou = true;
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

  /* ---------- jogo, diário, perfume do dia, lembretes e perguntas sem resposta ---------- */
  var PISTAS = {
    'Floral': ['Sou delicada e marcante.', 'Combino com primavera e encontros.', 'Lembro rosa, jasmim e lírio.'],
    'Amadeirada': ['Sou elegante, serena e atemporal.', 'Combino com trabalho e dias mais frescos.', 'Lembro cedro e sândalo.'],
    'Cítrica': ['Dou energia na hora.', 'Sou ótima para o calor.', 'Lembro limão, laranja e bergamota.'],
    'Oriental': ['Sou intensa e deixo rastro longo.', 'Combino com noite e eventos.', 'Tenho resinas, especiarias e âmbar.'],
    'Doce': ['Sou macia e acolhedora.', 'Também me chamam de gourmand.', 'Lembro baunilha e caramelo.'],
    'Aromática': ['Passo ideia de limpeza e calma.', 'Tenho um frescor de ervas.', 'Lembro lavanda, alecrim e sálvia.']
  };
  var JOGAR = Object.keys(PISTAS).concat(['Outra pista', 'Sair']);
  function rodada(pontos, n, antes) {
    var usadas = fluxo && fluxo.usadas || [];
    var resta = Object.keys(PISTAS).filter(function (k) { return usadas.indexOf(k) < 0; });
    var alvo = sorte(resta);
    fluxo = { tipo: 'jogo', alvo: alvo, pista: 0, pontos: pontos, n: n, usadas: usadas.concat([alvo]) };
    return r((antes ? antes + '\n\n' : 'Jogo do cheiro: adivinhe a família. São 3 rodadas, e quanto menos pistas, mais pontos.\n\n') + 'Rodada ' + n + ' de 3\nPista: ' + PISTAS[alvo][0], JOGAR);
  }
  function jogar(t) {
    if (tem(t, ['outra pista'])) {
      if (fluxo.pista < 2) fluxo.pista++;
      return r('Pista: ' + PISTAS[fluxo.alvo][fluxo.pista], JOGAR);
    }
    var op = escolha(t, Object.keys(PISTAS));
    if (!op) return null;
    var certo = op === fluxo.alvo, ganho = certo ? 3 - fluxo.pista : 0, total = fluxo.pontos + ganho;
    var fala = certo ? 'Acertou! +' + ganho + (ganho === 1 ? ' ponto.' : ' pontos.') : 'Não foi dessa vez. Era ' + fluxo.alvo + '.';
    if (fluxo.n < 3) return rodada(total, fluxo.n + 1, fala);
    var novoRecorde = total > mem.recorde;
    if (novoRecorde) mem.recorde = total;
    fluxo = null;
    return r(fala + '\n\nFim de jogo: ' + total + ' de 9 pontos.' + (novoRecorde ? ' Novo recorde! ✦' : ' Seu recorde: ' + mem.recorde + '.'), ['Jogo do cheiro', 'Menu']);
  }

  function diaCurto(ms) { return new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); }
  function verDiario() {
    if (!mem.diario.length) return r('Seu diário ainda está vazio.', ['Anotar perfume', 'Menu']);
    return r('Seu diário de perfume:\n' + mem.diario.slice(-7).reverse().map(function (d) { return '• ' + diaCurto(d.quando) + ': ' + d.texto; }).join('\n'), ['Anotar perfume', 'Menu']);
  }
  function anotar() {
    fluxo = { tipo: 'diario' };
    return r('Qual perfume você usou hoje? Escolha ou escreva o nome.', ['Verité Feminino', 'Verité Masculino', 'Verité Doréa', 'Cancelar']);
  }

  function perfumeDoDia(clima) {
    var h = new Date().getHours();
    var turno = h < 12 ? 'manhã' : h < 18 ? 'tarde' : 'noite';
    var fam = turno === 'noite' ? { Calor: 'Floral', Ameno: 'Oriental', Frio: 'Doce' }[clima] : { Calor: 'Cítrica', Ameno: 'Aromática', Frio: 'Amadeirada' }[clima];
    return r('Sugestão para esta ' + turno + ', com tempo ' + (clima === 'Calor' ? 'quente' : clima.toLowerCase()) + ': família ' + fam + '.\n' + FAMILIAS[fam].txt, ['Diário de perfume', 'Menu']);
  }

  function faltam(l) {
    var agora = new Date(), base = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    var alvo = new Date(agora.getFullYear(), l.mes - 1, l.dia);
    if (alvo < base) alvo.setFullYear(alvo.getFullYear() + 1);
    return Math.round((alvo - base) / 86400000);
  }
  function quando(n) { return n === 0 ? 'é hoje' : n === 1 ? 'é amanhã' : 'faltam ' + n + ' dias'; }
  function lembreteProximo() {
    var perto = mem.lembretes.filter(function (l) { return faltam(l) <= 7; }).sort(function (a, b) { return faltam(a) - faltam(b); })[0];
    return perto ? 'Lembrete: aniversário de ' + perto.quem + ', ' + quando(faltam(perto)) + '.' : '';
  }
  function verLembretes() {
    var l = mem.lembretes.slice().sort(function (a, b) { return faltam(a) - faltam(b); });
    var txt = l.length ? 'Seus lembretes:\n' + l.map(function (x) { return '• ' + x.quem + ', ' + ('0' + x.dia).slice(-2) + '/' + ('0' + x.mes).slice(-2) + ' (' + quando(faltam(x)) + ')'; }).join('\n') : 'Você ainda não tem lembretes.';
    return r(txt + '\nEu aviso quando você abrir o site nos 7 dias antes da data.', ['Novo lembrete', 'Menu']);
  }

  function guardarDuvida(texto) {
    var d = String(texto).slice(0, 120);
    if (mem.duvidas.indexOf(d) < 0) { mem.duvidas.push(d); mem.duvidas = mem.duvidas.slice(-20); salvar(); }
  }
  function verDuvidas() {
    if (!mem.duvidas.length) return r('Não há perguntas sem resposta guardadas.', ['Menu']);
    var l = mem.duvidas.map(function (d) { return '• ' + d; }).join('\n');
    return r('Perguntas que eu não soube responder:\n' + l + '\nSe quiser, envie para a equipe me ensinar.', ['Menu'], [zapLink('Olá! Perguntas que o Verix IA não soube responder:\n' + l)]);
  }

  /* ---------- voz: Piper (baixa uma vez, se a pessoa quiser) ou a voz do aparelho ---------- */
  var podeSintese = !!(win.speechSynthesis && win.SpeechSynthesisUtterance);
  var Audio_ = win.AudioContext || win.webkitAudioContext;
  var podePiper = !!(win.Worker && win.WebAssembly && Audio_);
  var podeFalar = podeSintese || podePiper;
  var ctx = null, fonte = null, operario = null, pedido = 0, textoPedido = '', prazoVoz = 0, piperFalhou = false;

  function liberarSom() {                       /* precisa nascer de um toque (iPhone) */
    if (!podePiper) return;
    if (!ctx) ctx = new Audio_();
    if (ctx.state === 'suspended') ctx.resume();
  }
  function calar() {
    pedido++; clearTimeout(prazoVoz); aviso('');
    if (fonte) { try { fonte.stop(); } catch (e) { } fonte = null; }
    if (podeSintese) win.speechSynthesis.cancel();
  }
  function aviso(t) {
    if (!painel) return;
    var n = painel.querySelector('.vxia-voz-aviso');
    n.textContent = t; n.hidden = !t;
  }
  function vozDoAparelho(texto) {
    if (!podeSintese) return;
    var f = new win.SpeechSynthesisUtterance(texto);
    f.lang = 'pt-BR';
    win.speechSynthesis.speak(f);
  }
  function falhaPiper() {
    piperFalhou = true; clearTimeout(prazoVoz);
    if (operario) { operario.terminate(); operario = null; }
    aviso('A voz Piper não funcionou aqui. Usando a voz do aparelho.');
    setTimeout(function () { aviso(''); }, 5000);
    if (mem.voz) vozDoAparelho(textoPedido);
  }
  function vigiar() { clearTimeout(prazoVoz); prazoVoz = setTimeout(falhaPiper, 90000); }
  function chegou(e) {
    var d = e.data;
    if (d.id !== pedido) return;
    if (d.erro) return falhaPiper();
    if (d.parte != null) { vigiar(); return aviso('Baixando a voz Piper: ' + d.parte + '%'); }
    clearTimeout(prazoVoz); aviso('');
    ctx.decodeAudioData(d.audio, function (som) {
      if (d.id !== pedido || !mem.voz || painel.hidden) return;
      fonte = ctx.createBufferSource(); fonte.buffer = som; fonte.connect(ctx.destination); fonte.start();
    }, falhaPiper);
  }
  function falar(texto) {
    if (!podeFalar || !mem.voz || painel.hidden) return;
    calar();
    textoPedido = texto.replace(/[✦♥•✓]|[\uD800-\uDFFF]/g, ' ').slice(0, 600);
    if (!mem.piper || !podePiper || piperFalhou) return vozDoAparelho(textoPedido);
    liberarSom();
    try {
      if (!operario) {
        operario = new win.Worker(BASE + 'js/verix-piper.js', { type: 'module' });
        operario.onmessage = chegou;
        operario.onerror = falhaPiper;
      }
      aviso('Preparando a voz…');
      vigiar();
      operario.postMessage({ id: pedido, texto: textoPedido });
    } catch (e) { falhaPiper(); }
  }
  var botaoVoz = null;
  function ligarVoz(ligada, piper) {
    mem.voz = ligada;
    if (piper != null) mem.piper = piper;
    salvar();
    if (botaoVoz) { botaoVoz.textContent = ligada ? '🔊' : '🔈'; botaoVoz.setAttribute('aria-pressed', String(ligada)); }
    if (!ligada) calar();
  }
  var OFERTA = 'Posso falar com a voz Piper. Na primeira vez ela baixa cerca de 90 MB, então prefira o wi-fi. A voz é criada no seu aparelho.';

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
    return r('Vamos lá! São três perguntas.\n' + PERGUNTAS[0].p, PERGUNTAS[0].o);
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
        ['Meu cartão', 'Avise-me do lançamento', 'Os perfumes', 'Menu']);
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

    if (fluxo.tipo === 'avise') {
      var qual = escolha(t, Object.keys(AVISOS));
      if (!qual) return null;
      fluxo = null;
      return aviseMe(qual);
    }
    if (fluxo.tipo === 'jogo') return jogar(t);

    if (fluxo.tipo === 'diario') {
      fluxo = null;
      mem.diario.push({ quando: Date.now(), texto: bruto.slice(0, 60) });
      mem.diario = mem.diario.slice(-20);
      return r('Anotado no seu diário. ✦', ['Ver diário', 'Menu']);
    }
    if (fluxo.tipo === 'clima') {
      var clima = escolha(t, ['Calor', 'Ameno', 'Frio']);
      if (!clima) return null;
      fluxo = null;
      return perfumeDoDia(clima);
    }
    if (fluxo.tipo === 'lembrete') {
      if (!fluxo.quem) { fluxo.quem = bruto.slice(0, 30); return r('Qual é a data do aniversário? Escreva dia/mês, por exemplo 15/03.', ['Cancelar']); }
      var d = /^\s*(\d{1,2})\s*[\/.-]\s*(\d{1,2})\s*$/.exec(bruto);
      var dia = d && +d[1], mes = d && +d[2];
      if (!d || mes < 1 || mes > 12 || dia < 1 || dia > new Date(2024, mes, 0).getDate()) return r('Não entendi a data. Escreva assim: 15/03.', ['Cancelar']);
      mem.lembretes.push({ quem: fluxo.quem, dia: dia, mes: mes });
      mem.lembretes = mem.lembretes.slice(-20);
      fluxo = null;
      return verLembretes();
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
    var falou = escolha(t, Object.keys(AVISOS).slice(0, 3)) || (exato(t, ['kit']) || tem(t, ['kit verite']) ? 'Kit' : '');
    if (falou) mem.querido = falou;
    if (tem(t, ['outro perfume'])) return aviseMe('');
    if (tem(t, ['avise', 'me avisa', 'quero ser avisad', 'lista de espera'])) return aviseMe(falou || mem.querido);
    if (tem(t, ['meu cartao', 'cartao do perfil', 'cartao do meu perfil']) && t.indexOf('clube') < 0 && t.indexOf('cred') < 0) return meuCartao();
    var lugar = guia(t);
    if (lugar) return lugar;
    if (tem(t, ['apagar memoria', 'esquece tudo', 'esqueca tudo', 'limpar conversa'])) { apagar(); return null; }

    if (tem(t, ['jogo', 'jogar', 'adivinh'])) { fluxo = null; return rodada(0, 1); }
    if (tem(t, ['anotar'])) return anotar();
    if (tem(t, ['diario de perfume', 'meu diario', 'ver diario'])) return verDiario();
    if (tem(t, ['perfume do dia', 'o que usar hoje', 'qual usar hoje'])) { fluxo = { tipo: 'clima' }; return r('Como está o tempo aí?', ['Calor', 'Ameno', 'Frio']); }
    if (tem(t, ['novo lembrete'])) { fluxo = { tipo: 'lembrete' }; return r('De quem é o aniversário?', ['Cancelar']); }
    if (tem(t, ['lembrete', 'me lembra do aniversario'])) return verLembretes();
    if (tem(t, ['sem resposta', 'ensinar'])) return verDuvidas();
    if (tem(t, ['baixar voz piper'])) { liberarSom(); piperFalhou = false; ligarVoz(true, true); return r('Pronto, vou falar com a voz Piper. Na primeira vez pode demorar um pouco.', ['Menu']); }
    if (tem(t, ['voz do aparelho'])) { ligarVoz(true, false); return r('Certo, vou usar a voz do seu aparelho.', ['Menu']); }
    if (tem(t, ['piper'])) return r(OFERTA, ['Baixar voz Piper', 'Voz do aparelho']);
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
      return r('Ótimo. Para quem é o presente?', ['Para ela', 'Para ele', 'Para mim', 'Ainda não sei']);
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
    if (tem(t, ['lancamento', 'lanca', 'quando chega', 'quando vai', 'quando sai', 'estoque', 'disponivel'])) return r('Ainda não temos data definida. As novidades saem aqui no site e no Instagram @verite.perfumes.', ['Avise-me do lançamento', 'Os perfumes', 'Menu']);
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
    if (tem(t, ['piada', 'me faz rir'])) return r(sorte(['Por que a pantera usa perfume? Para não ser só “mais um bicho no pedaço”.', 'Meu perfume favorito? O “Miau de Parfum”. Brincadeira, sou uma pantera séria.']), ['Curiosidade', 'Menu']);
    if (tem(t, ['os perfumes', 'perfumes', 'catalogo', 'colecao', 'dorea', 'feminino', 'masculino', 'kit', 'frasco', 'produtos'])) return r(FRASCOS, ['Ajuda com presente', 'Descobrir meu perfil'], [link('Ver os perfumes', '/produtos.html')]);
    if (tem(t, ['instagram', 'insta', 'rede social'])) return r('Nosso Instagram é @verite.perfumes.', ['Menu'], [link('Abrir Instagram', 'https://www.instagram.com/verite.perfumes/')]);
    if (tem(t, ['privacidade', 'meus dados', 'lgpd'])) return r('A conversa fica guardada só no seu aparelho. Em perguntas gerais, o assunto é enviado à Wikipédia para pesquisar. Você pode apagar quando quiser.', ['Menu'], [link('Política de Privacidade', '/privacidade.html')]);
    if (tem(t, ['verite', 'a marca', 'quem somos', 'empresa'])) return r('A VERITÉ é uma casa de perfumaria: um perfume é mais do que um aroma, é uma forma de expressar quem você é.', ['Os perfumes', 'Menu'], [link('Sobre a Verité', '/sobre.html')]);
    if (tem(t, ['quem e voce', 'quem e vc', 'voce e um robo', 'vc e um robo', 'voce e uma ia', 'vc e uma ia', 'e humano'])) return r('Sou o Vérix, o mascote da Verité. Aqui sou um assistente automático, não uma pessoa. Para falar com gente de verdade, chame a equipe.', ['Falar com a equipe', 'Menu']);
    if (tem(t, ['o que voce faz', 'o que vc faz', 'ajuda', 'menu', 'opcoes'])) return r('Eu posso:\n• descobrir seu perfil de perfume\n• ajudar com presente\n• explicar famílias, notas e cuidados\n• tirar dúvidas de pedido, entrega e troca\n• ver seu carrinho e favoritos\n• lembrar seu nome e seu gosto\n• montar a mensagem para a equipe\n• jogar o Jogo do cheiro\n• guardar seu diário de perfume e lembretes de presente\n• sugerir o perfume do dia\n• mostrar “perguntas sem resposta”\n• ler as respostas em voz alta (🔈)\n• levar você ao “Avise-me” de um perfume\n• mostrar as partes do site\n• criar o cartão do seu perfil\n• contar curiosidades\n• fazer contas\n• pesquisar outros assuntos na Wikipédia', MENU);
    if (tem(t, ['obrigad', 'valeu', 'brigad'])) return r('De nada' + nomeVirgula() + '! Estou por aqui. ✦', ['Menu']);
    if (tem(t, ['tchau', 'ate mais', 'ate logo', 'falou'])) return r('Até logo' + nomeVirgula() + '! Volte sempre.');
    if (tem(t, ['tudo bem', 'tudo bom', 'como vai', 'como voce esta'])) return r('Tudo ótimo! E você' + nomeVirgula() + '? Em que posso ajudar?', MENU);
    if (exato(t, ['oi', 'ola', 'eai', 'opa', 'hey']) || tem(t, ['bom dia', 'boa tarde', 'boa noite', 'oii', 'olaa'])) return r('Oi' + nomeVirgula() + '! Em que posso ajudar?', MENU);

    var outra = pesquisa(bruto);
    if (outra) { outra.original = bruto; return outra; }
    guardarDuvida(bruto);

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

  var SUGESTOES = [['Qual perfume combina comigo?', 'Descobrir meu perfil'], ['Sugira um perfume para hoje', 'Perfume do dia'], ['Vamos jogar?', 'Jogo do cheiro'], ['Me ajude com um presente', 'Ajuda com presente']];
  function boasVindas() {                        /* cabeçalho da conversa: não entra na memória */
    var b = el('div', 'vxia-ola', corpo);
    var anel = el('span', 'vxia-anel', b); foto('', anel);
    el('strong', '', b, 'Pergunte ao Verix IA');
    var g = el('div', 'vxia-cartoes', b);
    SUGESTOES.forEach(function (x) {
      var c = el('button', '', g, x[0]); c.type = 'button';
      c.addEventListener('click', function () { enviar(x[1]); });
    });
  }
  var botao, painel = null, corpo, chipsBox, campo, convite, digitando, fila = 0, pintado = false;

  function hora(ms) {
    var d = new Date(ms);
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }
  function hrefSeguro(h) { return /^(https:\/\/(wa\.me|www\.instagram\.com|pt\.wikipedia\.org)\/|\/(?!\/))/.test(String(h)); }
  function bolha(msg) {
    var b = el('div', 'vxia-msg ' + (msg.eu ? 'eu' : 'ele'), corpo);
    el('p', '', b, msg.texto);
    (msg.links || []).forEach(function (l) {
      if (!l || !hrefSeguro(l.href)) return;
      var a = el('a', 'vxia-link', b, l.rotulo);
      a.href = l.href;
      if (/^https/.test(l.href)) { a.target = '_blank'; a.rel = 'noopener'; }
      else a.addEventListener('click', function () { fechar(); });
    });
    if (msg.cartao && msg.cartao.familia) desenharCartao(msg.cartao, b);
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
      registrar({ eu: false, texto: resp.texto, links: resp.links, cartao: resp.cartao });
      falar(resp.texto);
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
    buscar(resp.busca, function (achado) {
      if (achado.falhou && resp.original) guardarDuvida(resp.original);
      if (minha === fila) responder(achado);
    });
  }
  function saudar() {
    var texto = mem.nome
      ? 'Olá, ' + mem.nome + '! Que bom ter você de volta. ✦ Como posso ajudar?'
      : 'Olá! Sou o Vérix, assistente virtual da Verité.\nPosso indicar perfumes, tirar dúvidas sobre pedidos e chamar a equipe. Se quiser, diga “meu nome é …”.';
    var aviso = lembreteProximo();
    if (aviso) texto += '\n\n' + aviso;
    responder(r(texto, MENU));
  }
  function pintarTema() {
    if (!painel) return;
    painel.classList.toggle('claro', mem.claro);
    var b = painel.querySelector('.vxia-tema');
    if (b) { b.textContent = mem.claro ? '☾' : '☀'; b.setAttribute('aria-label', mem.claro ? 'Usar modo escuro' : 'Usar modo claro'); }
  }
  function apagar() {
    mem = vazia();
    pintarTema();
    calar();
    fluxo = null; fila++;
    try { win.localStorage.removeItem(CHAVE); } catch (e) { }
    corpo.textContent = ''; digitando.hidden = true; chips([]);
    boasVindas();
    responder(r('Pronto, apaguei a conversa e tudo o que eu lembrava. Vamos começar de novo?', MENU));
  }

  function abrir() {
    if (!pintado) {
      pintado = true;
      boasVindas();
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
    calar();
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
    foto('', el('span', 'vxia-anel', botao));
    el('span', 'vxia-rotulo', botao, 'Pergunte ao Verix IA');

    convite = el('button', 'vxia-convite', raiz, 'Olá! Sou o Vérix. Posso ajudar?');
    convite.type = 'button'; convite.hidden = true;

    painel = el('div', 'vxia-painel', raiz);
    painel.id = 'vxia-painel'; painel.hidden = true; painel.tabIndex = -1;
    painel.setAttribute('role', 'dialog');
    painel.setAttribute('aria-label', 'Conversa com o Verix IA');

    var topo = el('div', 'vxia-topo', painel);
    foto('', el('span', 'vxia-anel', topo));
    var quem = el('div', 'vxia-quem', topo);
    var nome = el('strong', '', quem, 'Verix IA');
    var selo = el('i', 'vxia-selo', nome, '✓');
    selo.title = 'Assistente oficial da Verité';
    selo.setAttribute('role', 'img'); selo.setAttribute('aria-label', 'certificado: assistente oficial da Verité');
    el('span', '', quem, 'Assistente da Verité');
    var lixo = el('button', 'vxia-acao', topo, 'Apagar');
    lixo.type = 'button'; lixo.setAttribute('aria-label', 'Apagar conversa e memória');
    if (podeFalar) {
      botaoVoz = el('button', 'vxia-acao', topo, mem.voz ? '🔊' : '🔈');
      botaoVoz.type = 'button'; botaoVoz.setAttribute('aria-label', 'Ler as respostas em voz alta'); botaoVoz.setAttribute('aria-pressed', String(mem.voz));
      botaoVoz.addEventListener('click', function () {
        liberarSom();
        if (mem.voz) return ligarVoz(false);
        if (podePiper && !mem.piper) return responder(r(OFERTA, ['Baixar voz Piper', 'Voz do aparelho']));
        ligarVoz(true);
        var u = corpo.querySelectorAll('.vxia-msg.ele p'); if (u.length) falar(u[u.length - 1].textContent);
      });
    }
    var tema = el('button', 'vxia-acao vxia-tema', topo);
    tema.type = 'button';
    tema.addEventListener('click', function () { mem.claro = !mem.claro; salvar(); pintarTema(); });
    pintarTema();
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
    digitando = el('div', 'vxia-digitando vxia-pontos', rolagem);
    digitando.setAttribute('role', 'status'); digitando.setAttribute('aria-label', 'Vérix está digitando');
    el('i', '', digitando); el('i', '', digitando); el('i', '', digitando);
    digitando.hidden = true;
    el('div', 'vxia-digitando vxia-voz-aviso', rolagem).hidden = true;
    chipsBox = el('div', 'vxia-chips', painel);

    var form = el('form', 'vxia-form', painel);
    campo = el('input', '', form);
    campo.type = 'text'; campo.maxLength = 600; campo.autocomplete = 'off';
    campo.placeholder = 'Pergunte ao Verix IA'; campo.setAttribute('aria-label', 'Escreva sua mensagem');
    campo.setAttribute('enterkeyhint', 'send');
    var ir = el('button', '', form, '➤');
    ir.type = 'submit'; ir.setAttribute('aria-label', 'Enviar');

    botao.addEventListener('click', function () { if (painel.hidden) abrir(); else fechar(); });
    convite.addEventListener('click', abrir);
    x.addEventListener('click', function () { fechar(); botao.focus(); });
    var certeza = 0;
    lixo.addEventListener('click', function () {
      if (certeza) { clearTimeout(certeza); certeza = 0; lixo.textContent = 'Apagar'; return apagar(); }
      lixo.textContent = 'Apagar tudo?';
      certeza = setTimeout(function () { certeza = 0; lixo.textContent = 'Apagar'; }, 4000);
    });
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
        if (mem.nome) convite.textContent = 'Olá, ' + mem.nome + '. Posso ajudar?';
        if (lembreteProximo()) convite.textContent = lembreteProximo();
        convite.hidden = false;
        try { win.sessionStorage.setItem('verite-vxia', '1'); } catch (e) { }
        setTimeout(function () { convite.hidden = true; }, 9000);
      }, 2500);
    }
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', montar);
  else montar();
})();
