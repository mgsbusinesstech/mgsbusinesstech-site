/*
 * AS PÁGINAS DE CONFIRMAR E DE SAIR (o D38, C1 a C5 e S1 a S3; o 1n216). O segredo vem no fragmento (`#…`), que o navegador não manda
 * ao servidor do site; a página o lê, tira da barra de endereço e o guarda só na memória.
 *  - CONFIRMAR age sozinho ao abrir (C1 → C2): a pessoa acabou de pedir.
 *  - SAIR pergunta antes (S1) e só chama a função no toque de *Sair da lista*: os filtros de e-mail das empresas abrem os links sozinhos.
 */
(function () {
  'use strict';
  var L = window.ALista;
  var T = L.TEXTO_DA_LISTA;
  var lugar = document.getElementById('c');
  var qual = document.body.getAttribute('data-pagina');
  if (!L || !lugar || (qual !== 'confirmar' && qual !== 'sair')) return;

  var segredo = L.oSegredoDoLink(location.hash);
  // o segredo sai da barra (e do histórico desta aba): quem olhar a tela depois não o copia
  if (location.hash && window.history && history.replaceState) history.replaceState(null, '', location.pathname);

  var NS = 'http://www.w3.org/2000/svg';
  var DESENHOS = {
    ok: [['path', { d: 'M5 12.5l4.5 4.5L19 7.5' }]],
    relogio: [['circle', { cx: '12', cy: '12', r: '8.5' }], ['path', { d: 'M12 7.5V12l3 2' }]],
    quebrado: [['path', { d: 'M9.5 14.5l5-5M8 11l-2 2a3.5 3.5 0 0 0 5 5l2-2M16 13l2-2a3.5 3.5 0 0 0-5-5l-2 2' }]],
    sair: [['path', { d: 'M14 5h4.5v14H14M10 8l-4 4 4 4M6 12h9' }]],
    alerta: [['circle', { cx: '12', cy: '12', r: '9' }], ['path', { d: 'M12 7.5v5.5M12 16.3v.2' }]]
  };
  function icone(nome) {
    var s = document.createElementNS(NS, 'svg');
    [['width', '26'], ['height', '26'], ['viewBox', '0 0 24 24'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round'], ['aria-hidden', 'true']]
      .forEach(function (a) { s.setAttribute(a[0], a[1]); });
    DESENHOS[nome].forEach(function (p) {
      var e = document.createElementNS(NS, p[0]);
      Object.keys(p[1]).forEach(function (k) { e.setAttribute(k, p[1][k]); });
      s.appendChild(e);
    });
    return s;
  }
  function el(tag, atributos, filhos) {
    var e = document.createElement(tag);
    Object.keys(atributos || {}).forEach(function (k) {
      if (k === 'texto') e.textContent = atributos[k];
      else if (k === 'classe') e.className = atributos[k];
      else e.setAttribute(k, atributos[k]);
    });
    (filhos || []).forEach(function (f) { if (f) e.appendChild(typeof f === 'string' ? document.createTextNode(f) : f); });
    return e;
  }
  /** Uma tela: o ícone, o título, as frases e as ações (`[texto, href | função, principal]`). */
  function tela(o) {
    while (lugar.firstChild) lugar.removeChild(lugar.firstChild);
    var acoes = (o.acoes || []).map(function (a) {
      var classe = 'vbtn ' + (a[2] ? 'pri' : 'vid');
      if (typeof a[1] === 'string') return el('a', { classe: classe, href: a[1], texto: a[0] });
      var b = el('button', { classe: classe, type: 'button', texto: a[0] });
      b.addEventListener('click', a[1]);
      return b;
    });
    var quadro = el('span', { classe: 'vqd' + (o.tom ? ' ' + o.tom : '') }, [o.girando ? el('i', { classe: 'spin', 'aria-hidden': 'true' }) : icone(o.icone)]);
    lugar.appendChild(el('div', { classe: 'vok', role: o.alerta ? 'alert' : 'status' }, [quadro, el('b', { texto: o.titulo })]
      .concat((o.frases || []).map(function (f) { return el('p', { texto: f }); }))
      .concat(acoes.length ? [el('div', { classe: 'vacoes2' }, acoes)] : [])));
  }

  // voz: interface (os textos do protótipo do D38)
  var TELAS = {
    C1: { girando: true, titulo: 'Conferindo o link…' },
    C2: { icone: 'ok', titulo: 'Pronto, você está na lista.', frases: ['Vamos avisar neste e-mail no dia em que a Vera chegar às lojas.', 'Para sair, use o link no fim de qualquer e-mail nosso.'], acoes: [['Ver o que a Vera faz', '/usevera/#funcoes', true]] },
    C3: { icone: 'ok', titulo: 'Você já está na lista.', frases: ['Este e-mail já estava confirmado. Não precisa fazer mais nada.'], acoes: [['Ver o que a Vera faz', '/usevera/#funcoes', true]] },
    C4: { icone: 'relogio', tom: 'am', titulo: 'Este link venceu.', frases: ['Por segurança, o link de confirmar vale por pouco tempo. Peça um novo e toque nele logo que chegar.'], acoes: [['Pedir um link novo', '/usevera/#lista', true]] },
    C5: { icone: 'quebrado', tom: 'gr', titulo: 'Este link não funciona.', frases: ['Ele pode ter sido trocado por um mais novo, ou ter sido copiado pela metade. Use o último e-mail que mandamos, ou peça de novo.'], acoes: [['Pedir de novo', '/usevera/#lista', true]] },
    S2: { icone: 'ok', titulo: 'Pronto, você saiu da lista.', frases: ['Apagamos o seu e-mail e não vamos mandar mais nada sobre o lançamento.', 'Se mudar de ideia, é só entrar de novo.'], acoes: [['Entrar de novo', '/usevera/#lista', false]] },
    S3: { icone: 'quebrado', tom: 'gr', titulo: 'Este link não funciona.', frases: ['Ele pode ter sido copiado pela metade. Use o link no fim de qualquer e-mail nosso. Se o e-mail já saiu da lista, não há mais nada a fazer.'], acoes: [['Ir para a página da Vera', '/usevera/', false]] }
  };
  function mostrar(id) { tela(TELAS[id]); }
  function semConexao(deNovo) {
    tela({ icone: 'alerta', tom: 'am', alerta: true, titulo: T.semConexao, acoes: [[T.tentarDeNovo, deNovo, true]] });
  }

  if (qual === 'confirmar') {
    var confirmar = function () {
      mostrar('C1');
      L.pedir({ acao: 'confirmar', segredo: segredo }).then(function (r) {
        var id = L.aTelaDoConfirmar(r.status, r.corpo);
        if (id === 'L6') semConexao(confirmar);
        else mostrar(id);
      });
    };
    if (!segredo) mostrar('C5');
    else confirmar();
    return;
  }

  // SAIR: a pergunta primeiro; a função só no toque
  var sair;
  var pergunta = function () {
    tela({ icone: 'sair', tom: 'gr', titulo: 'Sair da lista de espera?', frases: ['Você deixa de receber o aviso do lançamento. O seu e-mail é apagado da lista.'], acoes: [['Sair da lista', sair, true], ['Ficar na lista', '/usevera/', false]] });
  };
  sair = function () {
    tela({ girando: true, titulo: 'Saindo da lista…' });
    L.pedir({ acao: 'sair', segredo: segredo }).then(function (r) {
      var id = L.aTelaDoSair(r.status, r.corpo);
      if (id === 'L6') semConexao(pergunta);
      else mostrar(id);
    });
  };
  if (!segredo) mostrar('S3');
  else pergunta();
})();
