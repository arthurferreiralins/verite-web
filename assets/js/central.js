/* =====================================================================
   CENTRAL VERITÉ  (central.html)
   - busca nas respostas (tudo no navegador: nada é enviado nem guardado)
   - filtro por assunto
   - montador de mensagem para o WhatsApp (só abre o wa.me; não há servidor)
   O acordeão das perguntas é o mesmo do site (main.js, .faq-trigger).
   ===================================================================== */
(function () {
  'use strict';

  var lista = document.getElementById('central-lista');
  if (!lista) return;

  var itens = [].slice.call(lista.querySelectorAll('.faq-item'));
  var q = document.getElementById('central-q');
  var form = document.getElementById('central-busca');
  var chips = [].slice.call(document.querySelectorAll('.central-chip'));
  var contagem = document.getElementById('central-count');
  var vazio = document.getElementById('central-vazio');
  var topico = 'todos';
  var abertoPorBusca = null;

  /* ---------- texto sem acento, minúsculo ---------- */
  function norm(s) {
    s = String(s || '').toLowerCase();
    if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return s.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function radical(t) {                       /* "pedidos" → "pedido", "trocas" → "troca" */
    return t.length > 4 ? t.replace(/(es|s)$/, '') : t;
  }

  var PARADAS = ' a o as os um uma de da do das dos em no na nos nas por para com que qual quais como onde quando eu meu minha meus minhas posso pode fazer faco ser e ou se ja la ';
  var SINONIMOS = {
    zap: ['whatsapp'], whats: ['whatsapp'], insta: ['instagram'],
    cheiro: ['perfume', 'fragrancia'], aroma: ['perfume'], fragrancia: ['perfume'],
    tempo: ['prazo'], demora: ['prazo'], chega: ['entrega', 'lancamento'], chegar: ['entrega', 'lancamento'],
    devolver: ['troca'], devolucao: ['troca'], reembolso: ['troca'],
    pagar: ['pagamento'], pix: ['pagamento'], cartao: ['pagamento'], boleto: ['pagamento'],
    comprar: ['pedido'], compra: ['pedido'], encomendar: ['pedido']
  };

  function termos(texto) {
    var saida = [];
    norm(texto).split(' ').forEach(function (p) {
      if (p.length < 2 || PARADAS.indexOf(' ' + p + ' ') >= 0) return;
      var r = radical(p);
      saida.push(r);
      (SINONIMOS[r] || SINONIMOS[p] || []).forEach(function (x) { saida.push(radical(x)); });
    });
    return saida.filter(function (t, i) { return saida.indexOf(t) === i; });
  }

  /* pré-cálculo (a pergunta pesa mais que as palavras-chave, e essas mais que o corpo da resposta) */
  itens.forEach(function (it) {
    var gatilho = it.querySelector('.faq-trigger');
    it._gatilho = gatilho;
    it._p = ' ' + norm(gatilho.firstElementChild.textContent) + ' ';
    it._k = ' ' + norm(it.getAttribute('data-keys')) + ' ';
    it._r = ' ' + norm(it.querySelector('.faq-panel-inner').textContent) + ' ';
    it._i = parseInt(it.getAttribute('data-i'), 10) || 0;
  });

  function pontos(it, ts) {
    var total = 0;
    ts.forEach(function (t) {
      var w = ' ' + t;
      if (it._p.indexOf(w) >= 0) total += 3;
      else if (it._k.indexOf(w) >= 0) total += 2;
      else if (it._r.indexOf(w) >= 0) total += 1;
    });
    return total;
  }

  function nomeDoAssunto(k) {
    for (var i = 0; i < chips.length; i++) if (chips[i].getAttribute('data-topic') === k) return chips[i].textContent;
    return '';
  }
  function plural(n) { return n + (n === 1 ? ' resposta' : ' respostas'); }

  function fechar(it) {
    if (it && it.classList.contains('is-open')) it._gatilho.click();
  }

  /* ---------- aplica busca + assunto ---------- */
  function aplicar() {
    var bruto = q.value.trim();
    var ts = termos(bruto);
    var visiveis = [];

    itens.forEach(function (it) {
      var mostrar, sc = 0;
      if (ts.length) { sc = pontos(it, ts); mostrar = sc > 0; }
      else { mostrar = topico === 'todos' || it.getAttribute('data-topic') === topico; }
      it._sc = sc;
      it.hidden = !mostrar;
      if (mostrar) visiveis.push(it);
    });

    visiveis.sort(function (a, b) { return (b._sc - a._sc) || (a._i - b._i); });
    visiveis.forEach(function (it) { lista.appendChild(it); });        /* reordena sem recriar */
    itens.filter(function (it) { return it.hidden; }).forEach(function (it) { lista.appendChild(it); });

    /* com poucos resultados, já abre o primeiro; ao limpar, fecha o que a busca abriu */
    if (abertoPorBusca && (!ts.length || abertoPorBusca !== visiveis[0])) { fechar(abertoPorBusca); abertoPorBusca = null; }
    if (ts.length && visiveis.length && visiveis.length <= 2 && !visiveis[0].classList.contains('is-open')) {
      visiveis[0]._gatilho.click(); abertoPorBusca = visiveis[0];
    }

    if (ts.length) {
      contagem.textContent = visiveis.length ? plural(visiveis.length) + ' para “' + bruto + '”' : 'Nenhuma resposta para “' + bruto + '”';
    } else if (topico === 'todos') {
      contagem.textContent = plural(visiveis.length);
    } else {
      contagem.textContent = plural(visiveis.length) + ' em “' + nomeDoAssunto(topico) + '”';
    }
    vazio.hidden = !(ts.length && !visiveis.length);

    if (ts.length) marcar('todos');                                     /* buscando = assunto "Todos" */
  }

  function marcar(k) {
    chips.forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-topic') === k ? 'true' : 'false'); });
  }

  /* ---------- eventos ---------- */
  var t = 0;
  q.addEventListener('input', function () { clearTimeout(t); t = setTimeout(aplicar, 90); });
  q.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && q.value) { q.value = ''; aplicar(); }
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(t); aplicar(); });

  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      topico = c.getAttribute('data-topic');
      q.value = '';
      marcar(topico);
      aplicar();
    });
  });

  /* ---------- fale com a equipe ---------- */
  var msg = document.getElementById('central-msg');
  var sel = document.getElementById('cm-assunto');
  var campoPedido = document.getElementById('cm-pedido-campo');
  var inPedido = document.getElementById('cm-pedido');
  var texto = document.getElementById('cm-texto');
  var wa = document.getElementById('central-wa');
  var ASSUNTOS = {
    pedido: 'Pedido ou entrega', troca: 'Troca ou devolução', perfume: 'Dúvida sobre um perfume',
    clube: 'Clube Verité', lancamento: 'Lançamento e lista de espera', outro: 'Outro assunto'
  };

  function ajustaPedido() {
    campoPedido.hidden = !(sel.value === 'pedido' || sel.value === 'troca');
  }
  sel.addEventListener('change', ajustaPedido);
  ajustaPedido();

  function escolheAssunto(k) {
    if (ASSUNTOS[k]) { sel.value = k; ajustaPedido(); }
  }

  /* links "Montar a mensagem…" dentro das respostas */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="#fale-com-a-equipe"]');
    if (!a) return;
    if (a.getAttribute('data-assunto')) escolheAssunto(a.getAttribute('data-assunto'));
    if (a.getAttribute('data-from-search') && q.value.trim() && !texto.value.trim()) {
      texto.value = q.value.trim().slice(0, 600);
    }
  });

  function numeroDoWhatsApp() {
    var m = /wa\.me\/(\d+)/.exec(wa ? wa.getAttribute('href') : '');
    return m ? m[1] : '5581981553632';
  }

  msg.addEventListener('submit', function (e) {
    e.preventDefault();
    var partes = ['Olá! Vim pela Central do site da VERITÉ.', 'Assunto: ' + ASSUNTOS[sel.value]];
    var ped = inPedido.value.trim().slice(0, 40);
    if (!campoPedido.hidden && ped) partes.push('Pedido nº: ' + ped);
    var corpo = texto.value.trim().slice(0, 600);
    var saida = partes.join('\n') + (corpo ? '\n\n' + corpo : '');
    var url = 'https://wa.me/' + numeroDoWhatsApp() + '?text=' + encodeURIComponent(saida);
    var link = document.createElement('a');                       /* clique de verdade: não é barrado como pop-up */
    link.href = url; link.target = '_blank'; link.rel = 'noopener';
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  });

  /* ---------- links de fora: ?q=troca  ?assunto=troca ---------- */
  var params = {};
  (location.search || '').replace(/^\?/, '').split('&').forEach(function (kv) {
    var p = kv.split('=');
    if (p[0]) { try { params[p[0]] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); } catch (_) { /* ignora */ } }
  });
  if (params.assunto) escolheAssunto(params.assunto);
  if (params.q) q.value = params.q.slice(0, 80);
  aplicar();
})();
