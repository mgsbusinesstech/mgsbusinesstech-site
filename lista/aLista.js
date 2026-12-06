/*
 * A LISTA DE ESPERA, AS REGRAS SEM TELA (o D38; o 1n216; a função é a `lista-de-espera` do 8hc). O bloco da página da Vera e as páginas
 * de confirmar e de sair usam estas funções; um teste em Node as executa. Nada aqui toca a página ou a rede.
 */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.ALista = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** A função pública (sem chave: `verify_jwt = false`; o CORS só deixa `content-type`). */
  var ENDERECO = 'https://pcqefjdqilaempnryqjq.supabase.co/functions/v1/lista-de-espera';
  // os mesmos da função (`aLista.ts`): o e-mail, a origem do link, o segredo, e os tamanhos
  var EMAIL = /^[^@\s\u0000-\u001f\u007f-\u009f]+@[^@\s\u0000-\u001f\u007f-\u009f]+\.[^@\s\u0000-\u001f\u007f-\u009f]+$/;
  var ORIGEM = /^[a-z0-9-]{1,40}$/;
  var SEGREDO = /^[0-9a-f]{64}$/;
  var EMAIL_ATE = 254;
  var CIDADE_ATE = 80;
  var letras = function (t) { return Array.from(t).length; };

  /** O e-mail que pode sair do celular: com o @ e o ponto, sem espaço, no tamanho. Fora disso, a L3, e nada sai. */
  function oEmailServe(email) {
    var e = String(email || '').trim().toLowerCase();
    return EMAIL.test(e) && letras(e) <= EMAIL_ATE ? e : null;
  }

  /** A origem do link (`?origem=`), só no formato que o banco aceita; fora dele, nenhuma. */
  function aOrigemDoLink(busca) {
    var m = /[?&]origem=([^&#]*)/.exec(String(busca || ''));
    var o = m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
    return ORIGEM.test(o) ? o : '';
  }

  /** O corpo de `entrar`. A armadilha `empresa` vai como veio: preenchida, a função responde igual e nada entra. */
  function oPedidoDeEntrar(email, cidade, origem, empresa) {
    var e = oEmailServe(email);
    if (!e) return null;
    var c = String(cidade || '').trim();
    if (letras(c) > CIDADE_ATE) c = Array.from(c).slice(0, CIDADE_ATE).join('');
    return { acao: 'entrar', email: e, cidade: c, origem: ORIGEM.test(origem || '') ? origem : '', empresa: String(empresa || '') };
  }

  /** O segredo do link vem no fragmento (`#…`), que não vai ao servidor do site. Fora do formato, nenhum. */
  function oSegredoDoLink(fragmento) {
    var s = String(fragmento || '').replace(/^#/, '').trim().toLowerCase();
    return SEGREDO.test(s) ? s : null;
  }

  /**
   * DEPOIS DO TOQUE EM *QUERO O AVISO*: a mesma resposta para todo mundo (a função não conta quem está, e a tela também não). 200 → L5;
   * 400 → o e-mail que a função não aceitou (L3); o resto (429, 503, sem rede) → L6.
   */
  function aTelaDoEntrar(status) {
    if (status === 200) return 'L5';
    if (status === 400) return 'L3';
    return 'L6';
  }

  /** A página de confirmar: cada resposta tem a sua tela; o 429, o 503 e a falta de rede vão à frase de tentar de novo. */
  var DO_CONFIRMAR = { confirmado: 'C2', ja_confirmado: 'C3', vencido: 'C4', invalido: 'C5' };
  function aTelaDoConfirmar(status, corpo) {
    if (status === 200 && corpo && DO_CONFIRMAR[corpo.resultado]) return DO_CONFIRMAR[corpo.resultado];
    if (status === 400) return 'C5';
    return 'L6';
  }
  var DO_SAIR = { saiu: 'S2', invalido: 'S3' };
  function aTelaDoSair(status, corpo) {
    if (status === 200 && corpo && DO_SAIR[corpo.resultado]) return DO_SAIR[corpo.resultado];
    if (status === 400) return 'S3';
    return 'L6';
  }

  /** A chamada: só `content-type` (o que o CORS deixa), sem cookie e sem referência. Devolve o status e o corpo; sem rede, status 0. */
  function pedir(corpo, buscar) {
    return (buscar || fetch)(ENDERECO, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer'
    }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (j) { return { status: r.status, corpo: j }; });
    }, function () { return { status: 0, corpo: null }; });
  }

  // voz: interface (os textos do D38, aprovados com a página em 01/12)
  var TEXTO_DA_LISTA = {
    emailRuim: 'Confira o e-mail: está faltando o @ ou o ponto.',
    semConexao: 'Não conseguimos agora. Tente de novo em alguns minutos.',
    queroOAviso: 'Quero o aviso',
    enviando: 'Enviando…',
    confiraTitulo: 'Confira o seu e-mail.',
    mandamos: 'Mandamos um link para',
    soVale: 'O aviso só vale depois que você tocar nele.',
    naoChegou: 'Não chegou em alguns minutos? Olhe no lixo eletrônico ou peça de novo.',
    mandarDeNovo: 'Mandar de novo',
    usarOutro: 'Usar outro e-mail',
    tentarDeNovo: 'Tentar de novo'
  };

  return {
    ENDERECO: ENDERECO, EMAIL_ATE: EMAIL_ATE, CIDADE_ATE: CIDADE_ATE, TEXTO_DA_LISTA: TEXTO_DA_LISTA,
    oEmailServe: oEmailServe, aOrigemDoLink: aOrigemDoLink, oPedidoDeEntrar: oPedidoDeEntrar, oSegredoDoLink: oSegredoDoLink,
    aTelaDoEntrar: aTelaDoEntrar, aTelaDoConfirmar: aTelaDoConfirmar, aTelaDoSair: aTelaDoSair, pedir: pedir
  };
});
