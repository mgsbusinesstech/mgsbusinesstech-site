/*
 * O BLOCO DA LISTA DE ESPERA NA PÁGINA DA VERA (o D38; o 1n216). As telas L2 a L6: o formulário, o e-mail com erro (nada sai do
 * celular), enviando (um toque só), *Confira o seu e-mail* (a mesma resposta para todo mundo) e sem conexão (o que foi escrito fica).
 * O texto que a pessoa escreveu nunca vira HTML: tudo é montado com createElement e textContent.
 */
(function () {
  'use strict';
  var L = window.ALista;
  var T = L.TEXTO_DA_LISTA;
  var lugar = document.getElementById('vform');
  if (!L || !lugar) return;

  var NS = 'http://www.w3.org/2000/svg';
  function icone(tamanho, traco, partes) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('width', tamanho); s.setAttribute('height', tamanho); s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', traco);
    s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
    partes.forEach(function (p) {
      var e = document.createElementNS(NS, p[0]);
      Object.keys(p[1]).forEach(function (k) { e.setAttribute(k, p[1][k]); });
      s.appendChild(e);
    });
    return s;
  }
  var alerta = function () { return icone('18', '2.2', [['circle', { cx: '12', cy: '12', r: '9' }], ['path', { d: 'M12 7.5v5.5M12 16.3v.2' }]]); };
  var carta = function () { return icone('26', '2', [['rect', { x: '3.5', y: '5.5', width: '17', height: '13', rx: '2.5' }], ['path', { d: 'M4 7l8 6 8-6' }]]); };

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

  // o que a pessoa escreveu fica entre as telas (L3 e L6 mostram de volta)
  var estado = { email: '', cidade: '', enviando: false };

  function formulario(o) {
    o = o || {};
    while (lugar.firstChild) lugar.removeChild(lugar.firstChild);
    var email = el('input', { id: 'em', type: 'email', inputmode: 'email', autocomplete: 'email', placeholder: 'voce@exemplo.com', maxlength: String(L.EMAIL_ATE) });
    email.value = estado.email;
    if (o.ruim) { email.className = 'ruim'; email.setAttribute('aria-invalid', 'true'); email.setAttribute('aria-describedby', 'em-m'); }
    var cidade = el('input', { id: 'cd', type: 'text', autocomplete: 'address-level2', placeholder: 'Ex.: Campo Alegre', maxlength: String(L.CIDADE_ATE) });
    cidade.value = estado.cidade;
    // a armadilha: fora da tela, sem foco pelo teclado, escondida do leitor de tela
    var empresa = el('input', { tabindex: '-1', autocomplete: 'off', name: 'empresa' });
    var botao = el('button', { classe: 'vbtn pri', type: 'button' });
    if (o.enviando) {
      botao.disabled = true;
      botao.appendChild(el('i', { classe: 'spin', 'aria-hidden': 'true' }));
      botao.appendChild(document.createTextNode(T.enviando));
    } else botao.textContent = T.queroOAviso;
    var politica = el('a', { href: '/privacidade/', texto: 'Política de Privacidade' });
    lugar.appendChild(el('label', { for: 'em' }, ['Seu e-mail', email]));
    if (o.ruim) lugar.appendChild(el('span', { classe: 'vmsg', id: 'em-m' }, [alerta(), T.emailRuim]));
    lugar.appendChild(el('label', { for: 'cd' }, [el('span', {}, ['Sua cidade ', el('small', { texto: '(se quiser)' })]), cidade]));
    lugar.appendChild(el('div', { classe: 'arm', 'aria-hidden': 'true' }, [el('label', {}, ['Empresa', empresa])]));
    if (o.rede) lugar.appendChild(el('span', { classe: 'vmsg rede', role: 'alert' }, [alerta(), T.semConexao]));
    lugar.appendChild(botao);
    lugar.appendChild(el('p', { classe: 'vlinha' }, ['O e-mail serve só para este aviso. Você sai quando quiser, pelo link do próprio e-mail. ', politica]));

    var enviar = function () {
      if (estado.enviando) return;
      estado.email = email.value;
      estado.cidade = cidade.value;
      var corpo = L.oPedidoDeEntrar(email.value, cidade.value, L.aOrigemDoLink(location.search), empresa.value);
      if (!corpo) { formulario({ ruim: true }); document.getElementById('em').focus(); return; }
      mandar(corpo);
    };
    botao.addEventListener('click', enviar);
    [email, cidade].forEach(function (i) { i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); enviar(); } }); });
  }

  function mandar(corpo) {
    estado.enviando = true;
    formulario({ enviando: true });
    L.pedir(corpo).then(function (r) {
      estado.enviando = false;
      var tela = L.aTelaDoEntrar(r.status);
      if (tela === 'L5') confira(corpo);
      else if (tela === 'L3') formulario({ ruim: true });
      else formulario({ rede: true });
    });
  }

  function confira(corpo) {
    while (lugar.firstChild) lugar.removeChild(lugar.firstChild);
    var titulo = el('b', {}, ['Confira o seu ', el('span', { classe: 'nowrap', texto: 'e-mail' }), '.']);
    var deNovo = el('button', { classe: 'vbtn vid', type: 'button', texto: T.mandarDeNovo });
    var outro = el('button', { classe: 'vbtn vid', type: 'button', texto: T.usarOutro });
    deNovo.addEventListener('click', function () { if (!estado.enviando) mandar(corpo); });
    outro.addEventListener('click', function () { estado.email = ''; estado.cidade = ''; formulario(); document.getElementById('em').focus(); });
    lugar.appendChild(el('div', { classe: 'vok', role: 'status' }, [
      el('span', { classe: 'vqd' }, [carta()]),
      titulo,
      el('p', {}, [T.mandamos, el('br'), el('strong', { texto: corpo.email })]),
      el('p', { texto: T.soVale }),
      el('p', { texto: T.naoChegou }),
      el('div', { classe: 'vacoes2' }, [deNovo, outro])
    ]));
  }

  formulario();
})();
