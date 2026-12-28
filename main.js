/* Lanche Bem. Os preços moram só no index.html: aqui eles são lidos da página, nunca repetidos.
   Nada deste arquivo envia dados. A mesa fica guardada apenas no aparelho de quem abriu. */
(function () {
  'use strict';

  var raiz = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calmo = function () { return raiz.dataset.movimento === 'menos'; };

  function guarda(chave, valor) { try { localStorage.setItem('lanchebem:' + chave, JSON.stringify(valor)); } catch (e) {} }
  function busca(chave) { try { return JSON.parse(localStorage.getItem('lanchebem:' + chave)); } catch (e) { return null; } }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function icone(n) { return '<svg class="ic" aria-hidden="true"><use href="#ic-' + n + '"/></svg>'; }
  function centavos(t) { return Math.round(parseFloat(String(t).replace(/[^\d,]/g, '').replace(',', '.')) * 100); }
  function reais(c) { return 'R$\u00a0' + (c / 100).toFixed(2).replace('.', ','); }
  function curto(c) { return reais(c).replace(',00', ''); }
  function semAcento(t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  /* ---------- lê o cardápio da página ---------- */
  function separaSabores(texto) {
    return texto.split(/, | ou /).map(function (s) { s = s.trim(); return s.charAt(0).toUpperCase() + s.slice(1); });
  }
  function precoDe(id) { return centavos($('#' + id + ' .preco__valor').textContent); }

  var produtos = {};
  $$('#lista-cardapio .item').forEach(function (el) {
    if (el.hasAttribute('data-info')) return;
    var d = el.dataset;
    var precos = $$('.preco', el).filter(function (p) { return $('.preco__valor', p); });
    if (!precos.length) return;
    var p = produtos[el.id] = {
      id: el.id, el: el,
      nome: d.nome || $('.item__nome', el).textContent,
      escolha: d.escolha || '',
      borda: d.escolha === 'borda' || 'borda' in d,
      pizza: d.escolha === 'borda',
      meia: 'meio' in d,
      curto: $('.item__nome', el).textContent,
      leva: d.leva || '',
      marca: 'marca' in d,
      inclusos: +d.inclusos || 0,
      adicional: d.adicional ? precoDe(d.adicional) : 0,
      extra: d.extra ? precoDe(d.extra) : 0,
      sabores: [],
      variantes: precos.map(function (li) {
        var tam = $('.preco__tam', li);
        return { tam: tam ? tam.textContent : '', valor: centavos($('.preco__valor', li).textContent), li: li };
      })
    };
    if (p.escolha.indexOf('sabor') === 0) {
      p.sabores = separaSabores($('.item__desc', d.saboresDe ? $('#' + d.saboresDe) : el).textContent);
      if (p.marca) p.sabores.push('O que tiver');
    }
    p.variantes.forEach(function (v, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'toque';
      b.innerHTML = v.li.innerHTML + icone('mais');
      b.dataset.produto = p.id;
      b.dataset.variante = i;
      b.setAttribute('aria-label', 'Somar ' + p.nome + (v.tam ? ', ' + v.tam : '') + ', ' + reais(v.valor));
      v.li.textContent = '';
      v.li.appendChild(b);
      v.botao = b;
    });
  });

  /* A primeira borda da lista (catupiry) é a que vem se ninguém pedir outra. */
  var bordas = [];
  $$('#bordas .item').forEach(function (el) {
    var v = $('.preco__valor', el);
    $('.item__nome', el).textContent.split(' ou ').forEach(function (n) {
      bordas.push({ nome: n.charAt(0).toUpperCase() + n.slice(1), valor: v ? centavos(v.textContent) : 0 });
    });
  });
  /* Meio a meio: só pizza tradicional, só tamanho G, até 2 sabores. Vale o preço do sabor mais caro.
     A promocional também pode, com 2 dos sabores dela, e o preço não muda (l.sabor e l.sabor2). */
  var pizzas = Object.keys(produtos).filter(function (id) { return produtos[id].pizza; });
  function varianteG(p) { return p.variantes.findIndex(function (v) { return v.tam === 'G'; }); }
  function precoG(id) { var p = produtos[id]; return p.variantes[varianteG(p)].valor; }
  bordas.push({ nome: 'Sem recheio na borda', valor: 0, sem: true });
  var taxaEntrega = centavos($('#taxa-entrega').textContent);

  /* ---------- a mesa ---------- */
  var DOZE_HORAS = 12 * 3600 * 1000;
  var mesa = busca('mesa2');
  if (!mesa || !Array.isArray(mesa.itens) || Date.now() - mesa.quando > DOZE_HORAS) mesa = { itens: [], pessoas: [], onde: 'mesa', n: 1 };
  mesa.itens = mesa.itens.filter(function (l) { return produtos[l.p] && produtos[l.p].variantes[l.v] && (!l.meio || produtos[l.meio]) && (l.sabor !== undefined || produtos[l.p].escolha !== 'sabor'); });

  function proximo() { return mesa.n++; }
  function salvaMesa() { mesa.quando = Date.now(); guarda('mesa2', mesa); atualizaBarra(); }
  function unidade(l) {
    var p = produtos[l.p], t = l.meio ? Math.max(precoG(l.p), precoG(l.meio)) : p.variantes[l.v].valor;
    if (p.borda) t += bordas[l.borda || 0].valor;
    if (l.sabores) t += Math.max(0, l.sabores.length - p.inclusos) * p.adicional;
    if (l.extra) t += l.extra * p.extra;
    return t;
  }
  function valorLinha(l) { return unidade(l) * l.q; }
  function taxa() { return mesa.onde === 'entrega' && mesa.itens.length ? taxaEntrega : 0; }
  function total() { return mesa.itens.reduce(function (s, l) { return s + valorLinha(l); }, 0) + taxa(); }
  function quantos() { return mesa.itens.reduce(function (s, l) { return s + l.q; }, 0); }
  function nomeLinha(l) { if (l.meio) return 'Pizza meio a meio, G'; var p = produtos[l.p], v = p.variantes[l.v]; return p.nome + (l.sabor2 !== undefined ? ', meio a meio' : '') + (v.tam ? ', ' + v.tam : ''); }
  function detalhe(l) {
    var p = produtos[l.p], d = [];
    if (l.meio) d.push('Metade ' + p.curto.toLowerCase() + ', metade ' + produtos[l.meio].curto.toLowerCase());
    if (l.sabor2 !== undefined) d.push('Metade ' + p.sabores[l.sabor].toLowerCase() + ', metade ' + p.sabores[l.sabor2].toLowerCase());
    else if (l.sabor !== undefined) d.push(p.sabores[l.sabor] + (p.marca && l.sabor < p.sabores.length - 1 ? ', se tiver' : ''));
    if (l.sabores) d.push(l.sabores.map(function (i, n) { return n ? p.sabores[i].toLowerCase() : p.sabores[i]; }).join(', '));
    if (p.borda) { var b = bordas[l.borda || 0]; d.push(b.sem ? 'Sem recheio na borda' : 'Borda: ' + b.nome.toLowerCase()); }
    if (l.extra) d.push(l.extra + (l.extra > 1 ? ' adicionais de sabor' : ' adicional de sabor'));
    if (l.obs) d.push('Obs.: ' + l.obs);
    return d.join('. ');
  }
  function mesmaLinha(a, b) {
    var k = function (l) { return JSON.stringify([l.p, l.meio || '', l.v, l.borda || 0, l.sabor, l.sabor2, l.sabores, l.extra || 0, l.obs || '', l.quem || null, l.solta || 0]); };
    return k(a) === k(b);
  }
  function poe(l) {
    var igual = mesa.itens.filter(function (o) { return mesmaLinha(o, l); })[0];
    if (igual) { igual.q += l.q; salvaMesa(); return igual; }
    l.id = proximo();
    mesa.itens.push(l);
    salvaMesa();
    return l;
  }

  var barra = $('#mesa-barra');
  function atualizaBarra() {
    var n = quantos();
    barra.hidden = !n;
    if (n) raiz.dataset.mesa = 'sim'; else delete raiz.dataset.mesa;
    $('#barra-qtd').textContent = n ? '(' + n + ')' : '';
    $('#barra-total').textContent = reais(total());
    var conta = {};
    mesa.itens.forEach(function (l) {
      (l.meio ? [l.p, l.meio] : [l.p]).forEach(function (id) { var k = id + '/' + l.v; conta[k] = (conta[k] || 0) + (l.meio ? l.q / 2 : l.q); });
    });
    Object.keys(produtos).forEach(function (id) {
      produtos[id].variantes.forEach(function (v, i) {
        var q = conta[id + '/' + i];
        if (q) v.botao.dataset.q = (Math.floor(q) || '') + (q % 1 ? '\u00bd' : ''); else delete v.botao.dataset.q;
      });
    });
  }

  /* ---------- folhas: abrem por cima e fecham também com o botão voltar do celular ---------- */
  var pilha = [];
  var aoAbrir = {}, aoFechar = {};
  history.scrollRestoration = 'auto';
  if (history.state && (history.state.folhas || history.state.busca)) history.replaceState(null, '');

  function abre(id, troca) {
    var d = document.getElementById(id);
    if (d.open) return;
    if (troca && pilha.length) tira(pilha.pop());
    else { history.scrollRestoration = 'manual'; history.pushState({ folhas: pilha.length + 1 }, ''); }
    pilha.push(d);
    calaVoz();
    someRecado();
    if (aoAbrir[id]) aoAbrir[id]();
    d.showModal();
  }
  function tira(d) { if (d.open) d.close(); if (aoFechar[d.id]) aoFechar[d.id](); }
  var depois = null, aoVoltar = function () {};
  function fecha(fim) { if (pilha.length) { depois = fim || null; history.back(); } else if (fim) fim(); }
  window.addEventListener('popstate', function (e) {
    var n = (e.state && e.state.folhas) || 0;
    while (pilha.length > n) tira(pilha.pop());
    if (!n && !(e.state && e.state.busca)) history.scrollRestoration = 'auto';
    aoVoltar(e.state);
    if (!depois && e.state && e.state.y !== undefined) { var y = e.state.y; setTimeout(function () { scrollTo({ top: y, behavior: 'instant' }); }, 0); }
    if (depois) { var f = depois; depois = null; setTimeout(f, 0); }
  });
  $$('dialog').forEach(function (d) {
    d.addEventListener('cancel', function (e) { e.preventDefault(); fecha(); });
    d.addEventListener('close', function () { if (pilha.indexOf(d) >= 0) fecha(); });
    d.addEventListener('mousedown', function (e) {
      if (e.target !== d) return;
      var r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) fecha();
    });
  });

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-abre]');
    if (a) { abre(a.dataset.abre, !!a.closest('dialog') && a.dataset.troca !== 'nao'); return; }
    var f = e.target.closest('[data-fecha]');
    if (f) {
      e.preventDefault();
      var alvo = f.hash && $(f.hash);
      fecha(alvo ? function () { if (location.hash === f.hash) alvo.scrollIntoView(); else { history.replaceState({ y: scrollY }, ''); location.hash = f.hash; } } : null);
      return;
    }
    var t = e.target.closest('.toque');
    if (t) toca(t);
  });

  /* ---------- recado curto depois de somar ---------- */
  var recado = $('#recado'), relogioRecado, acoesRecado = [], recadoEm = 0;
  function mostraRecado(texto, acoes) {
    clearTimeout(relogioRecado);
    acoesRecado = acoes || [];
    recado.innerHTML = '<span>' + esc(texto) + '</span>' + acoesRecado.map(function (a, i) { return '<button type="button" data-i="' + i + '">' + esc(a[0]) + '</button>'; }).join('') + '<button type="button" class="recado__fecha" aria-label="Fechar o aviso">' + icone('fechar') + '</button>';
    recadoEm = scrollY;
    (pilha[pilha.length - 1] || document.body).appendChild(recado);
    recado.hidden = false;
    relogioRecado = setTimeout(someRecado, 6000);
  }
  function someRecado() { clearTimeout(relogioRecado); recado.hidden = true; }
  recado.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var f = b.dataset.i && acoesRecado[b.dataset.i][1];
    someRecado();
    if (f) f();
  });

  /* ---------- somar ---------- */
  function toca(botao) {
    var p = produtos[botao.dataset.produto], v = +botao.dataset.variante;
    if (p.escolha) return abreOpcoes({ p: p.id, v: v, q: 1 }, null, botao);
    confirmaSoma(poe({ p: p.id, v: v, q: 1 }), 1, botao);
  }
  function confirmaSoma(l, q, botao) {
    voa(botao, reais(unidade(l) * q));
    var acoes = [['Desfazer', function () { muda(l.id, -q); }]], p = produtos[l.p];
    if (!p.escolha) acoes.unshift(['Editar', function () { abreOpcoes(l, l.id); }]);
    mostraRecado(nomeLinha(l) + (l.sabor !== undefined && l.sabor2 === undefined && !p.marca ? (p.id === 'mini-pizza' ? ', ' : ' de ') + p.sabores[l.sabor].toLowerCase() : '') + ' na mesa', acoes);
  }
  function muda(id, dif) {
    var i = mesa.itens.findIndex(function (l) { return l.id === id; });
    if (i < 0) return;
    mesa.itens[i].q += dif;
    if (mesa.itens[i].q <= 0) mesa.itens.splice(i, 1);
    salvaMesa();
  }
  function voa(botao, texto) {
    barra.classList.remove('pulou');
    if (calmo() || !botao || !botao.animate) return;
    var de = botao.getBoundingClientRect(), para = barra.getBoundingClientRect();
    var s = document.createElement('span');
    s.className = 'voa';
    s.textContent = texto;
    s.style.left = de.left + 'px';
    s.style.top = de.top + 'px';
    document.body.appendChild(s);
    var x = para.left + 40 - de.left, y = para.top - de.top;
    s.animate([
      { transform: 'none' },
      { transform: 'translate(' + x * 0.45 + 'px,' + (Math.min(0, y) - 60) + 'px) rotate(-8deg)', offset: 0.4 },
      { transform: 'translate(' + x + 'px,' + y + 'px) scale(.4)', opacity: 0.6 }
    ], { duration: 520, easing: 'cubic-bezier(.4,0,.4,1)' }).onfinish = function () { s.remove(); barra.classList.add('pulou'); };
  }

  /* ---------- folha de opções ---------- */
  var form = $('#form-opcoes'), corpoOp = $('#corpo-opcoes'), op = null;
  function pilulas(tipo, nome, lista, marcados, grade) {
    return '<div class="pilulas' + (grade ? ' pilulas--' + grade : '') + '">' + lista.map(function (o, i) {
      return '<label><input type="' + tipo + '" name="' + nome + '" value="' + i + '"' + (marcados.indexOf(i) >= 0 ? ' checked' : '') + '><span>' + o + '</span></label>';
    }).join('') + '</div>';
  }
  function abreOpcoes(l, editando, botao, soMeio) {
    var p = produtos[l.p], h = '';
    op = { p: p, editando: editando, botao: botao, q: l.q, extra: l.extra || 0, soMeio: !!soMeio, meio: !!(soMeio || l.meio || l.sabor2 !== undefined), metades: soMeio ? [] : l.meio ? [l.p, l.meio] : [l.p] };
    if (p.meia) op.metades = [l.sabor, l.sabor2].filter(function (i) { return i !== undefined; });
    $('#titulo-opcoes').textContent = soMeio ? 'Pizza G meio a meio' : p.nome;
    if (p.leva && !op.meio) h += '<p class="leva">' + esc(p.leva) + '</p>';
    if (p.variantes.length > 1 && !soMeio) h += '<fieldset class="pergunta"><legend>Tamanho</legend>' + pilulas('radio', 'v', p.variantes.map(function (v) { return esc(v.tam) + ' <b>' + curto(v.valor) + '</b>'; }), [l.v], p.variantes.length) + '</fieldset>';
    if (p.pizza || p.meia) h += '<div id="meia"></div>';
    if (p.escolha === 'sabor' && !p.meia) h += '<fieldset class="pergunta"><legend>' + (p.marca ? 'Qual refrigerante? <small>Às vezes uma marca acaba. A loja confirma se ainda tem.</small>' : 'Sabor') + '</legend>' + pilulas('radio', 'sabor', p.sabores.map(esc), l.sabor === undefined ? [] : [l.sabor], 2) + '</fieldset>';
    if (p.escolha === 'sabores') h += '<fieldset class="pergunta"><legend>Sabores <small>' + p.inclusos + ' já estão no preço. Cada sabor a mais custa ' + reais(p.adicional) + '.</small></legend>' + pilulas('checkbox', 'sabores', p.sabores.map(esc), l.sabores || [], 2) + '</fieldset>';
    if (p.borda) h += '<fieldset class="pergunta"><legend>Borda <small>A pizza já vem com ' + bordas[0].nome.toLowerCase() + '. Troque só se quiser outra.</small></legend>' + pilulas('radio', 'borda', bordas.map(function (b) { return esc(b.nome) + (b.sem ? '' : ' <b>' + (b.valor ? '+ ' + curto(b.valor) : 'grátis') + '</b>'); }), [l.borda || 0], 2) + '</fieldset>';
    if (p.extra) h += '<div class="pergunta pergunta--lado"><label id="r-extra">Adicional de sabor <small>' + reais(p.extra) + ' cada</small></label>' + passo('extra', op.extra, 'adicional') + '</div>';
    h += '<div class="pergunta"><label for="obs">Observação</label><input type="text" id="obs" maxlength="80" autocomplete="off" placeholder="' + exemplo(p) + '" value="' + esc(l.obs || '') + '"></div>';
    h += '<p class="falta" id="falta" role="alert" hidden></p>';
    corpoOp.innerHTML = h;
    $('#qtd').innerHTML = passo('q', op.q, 'unidade');
    desenhaMeia();
    contaOpcoes();
    abre('opcoes');
    corpoOp.scrollTop = 0;
  }
  /* A pizza partida ao meio mostra os 2 sabores e de onde sai o preço. */
  function tamanhoAtual() { return op.soMeio ? varianteG(op.p) : +(new FormData(form).get('v') || 0); }
  function noMeio() { return op.meio && (op.p.meia || (op.p.pizza && tamanhoAtual() === varianteG(op.p))); }
  function opcoesMeio() { return op.p.meia ? op.p.sabores.map(function (s, i) { return i; }) : pizzas; }
  function nomeMetade(x) { return op.p.meia ? op.p.sabores[x] : produtos[x].curto; }
  function desenhaMeia() {
    var m = $('#meia');
    if (!m) return;
    corpoOp.appendChild($('#falta')); /* o aviso pode ter ido para dentro do trecho que vai ser refeito */
    if (op.p.pizza && tamanhoAtual() !== varianteG(op.p)) { m.innerHTML = '<p class="leva">Quer dois sabores? O meio a meio é só no tamanho G.</p>'; return; }
    m.innerHTML = (op.soMeio ? '' : '<fieldset class="pergunta"><legend>Quantos sabores?</legend>' + pilulas('radio', 'meio', [op.p.meia ? 'Um sabor' : 'Só ' + esc(op.p.curto.toLowerCase()), 'Meio a meio'], [op.meio ? 1 : 0], 2) + '</fieldset>') +
      (op.meio ? '<fieldset class="pergunta"><legend>Escolha os 2 sabores</legend><div class="partida" id="partida"></div>' +
        pilulas('checkbox', 'metade', opcoesMeio().map(function (x) { return esc(nomeMetade(x)) + (op.p.meia ? '' : ' <b>' + curto(precoG(x)) + '</b>'); }), op.metades.map(function (x) { return opcoesMeio().indexOf(x); }), 2) + '</fieldset>'
        : op.p.meia ? '<fieldset class="pergunta"><legend>Sabor</legend>' + pilulas('radio', 'sabor', op.p.sabores.map(esc), op.metades.slice(0, 1), 2) + '</fieldset>' : '');
    desenhaPartida();
  }
  function desenhaPartida() {
    var alvo = $('#partida');
    if (!alvo) return;
    var a = op.metades[0], b = op.metades[1], temA = a !== undefined, temB = b !== undefined;
    var texto = temA ? 'Falta um sabor.' : 'Toque em 2 sabores.';
    if (temB && op.p.meia) texto = '<b>' + curto(op.p.variantes[0].valor) + '</b>Metade de cada, pelo mesmo preço.';
    else if (temB) {
      var pa = precoG(a), pb = precoG(b);
      texto = '<b>' + curto(Math.max(pa, pb)) + '</b>' + (pa === pb ? 'Os dois sabores têm o mesmo preço.' : 'Vale o preço do mais caro: ' + esc(produtos[pa > pb ? a : b].curto.toLowerCase()) + '.');
    }
    alvo.innerHTML = '<svg viewBox="0 0 200 200" aria-hidden="true"><g transform="rotate(-8 100 100)">' +
      '<path class="partida__a' + (temA ? '' : ' falta-metade') + '" d="M8 96a92 92 0 0 1 184 0z"/><path class="partida__b' + (temB ? '' : ' falta-metade') + '" d="M8 104a92 92 0 0 0 184 0z"/>' +
      '<text x="100" y="69"' + (temA ? '' : ' class="falta-texto"') + '>' + (temA ? esc(nomeMetade(a)) : 'Escolha') + '</text><text x="100" y="149"' + (temB ? '' : ' class="falta-texto"') + '>' + (temB ? esc(nomeMetade(b)) : 'Escolha') + '</text></g></svg><p aria-live="polite">' + texto + '</p>';
  }
  function trocaMetade(campo) {
    var id = opcoesMeio()[+campo.value];
    if (!campo.checked) op.metades = op.metades.filter(function (x) { return x !== id; });
    else { if (op.metades.length > 1) op.metades.pop(); op.metades.push(id); }
    $$('input[name="metade"]', corpoOp).forEach(function (c) { c.checked = op.metades.indexOf(opcoesMeio()[+c.value]) >= 0; });
    desenhaPartida();
  }
  $('#abre-meio').addEventListener('click', function () { var p = produtos[pizzas[0]]; abreOpcoes({ p: p.id, v: varianteG(p), q: 1 }, null, this, true); });
  function exemplo(p) {
    var c = p.el.closest('.categoria').id;
    if (c === 'sucos-vitaminas') return 'Ex.: sem açúcar';
    if (c === 'refrigerantes-cervejas') return 'Ex.: bem gelado';
    return p.extra ? 'Ex.: sem cebola, adicional de bacon' : 'Ex.: sem cebola';
  }
  function passo(nome, valor, oque) {
    return '<div class="passo" data-passo="' + nome + '"><button type="button" data-dif="-1" aria-label="Menos ' + oque + '">' + icone('menos') + '</button><output aria-live="polite">' + valor + '</output><button type="button" data-dif="1" aria-label="Mais ' + oque + '">' + icone('mais') + '</button></div>';
  }
  function leOpcoes() {
    var p = op.p, f = new FormData(form), l = { p: p.id, v: +(f.get('v') || 0), q: op.q };
    if (p.borda) l.borda = +f.get('borda');
    if (p.escolha === 'sabor' && f.get('sabor') !== null) l.sabor = +f.get('sabor');
    if (p.escolha === 'sabores') l.sabores = f.getAll('sabores').map(Number);
    if (op.extra) l.extra = op.extra;
    if (noMeio() && p.meia) {
      var s = op.metades.slice().sort();
      if (s.length) l.sabor = s[0];
      if (s.length > 1) l.sabor2 = s[1];
    } else if (noMeio()) {
      l.v = varianteG(p);
      var m = op.metades.slice().sort(function (a, b) { return pizzas.indexOf(a) - pizzas.indexOf(b); });
      if (m[0]) l.p = m[0];
      if (m[1]) l.meio = m[1];
    }
    var obs = $('#obs').value.trim();
    if (obs) l.obs = obs;
    return l;
  }
  function contaOpcoes() {
    var l = leOpcoes();
    $('#somar').textContent = noMeio() && op.metades.length < 2 ? 'Escolha os 2 sabores' : (op.editando ? 'Salvar ' : 'Somar ') + reais(valorLinha(l));
  }
  corpoOp.addEventListener('change', function (e) {
    var n = e.target.name;
    $('#falta').hidden = true;
    if (n === 'metade') trocaMetade(e.target);
    if (n === 'sabor' && op.p.meia) op.metades = [+e.target.value];
    if (n === 'meio') { op.meio = e.target.value === '1'; desenhaMeia(); $('input[name="meio"]:checked', corpoOp).focus({ preventScroll: true }); }
    if (n === 'v') desenhaMeia();
    contaOpcoes();
  });
  form.addEventListener('click', function (e) {
    var b = e.target.closest('[data-dif]');
    if (!b) return;
    var c = b.closest('[data-passo]'), n = c.dataset.passo;
    op[n] = Math.min(30, Math.max(n === 'q' ? 1 : 0, op[n] + +b.dataset.dif));
    $('output', c).textContent = op[n];
    contaOpcoes();
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var l = leOpcoes(), falta = '';
    if (op.p.escolha === 'sabor' && l.sabor === undefined) falta = op.p.marca ? 'Escolha o refrigerante.' : 'Escolha um sabor.';
    if (noMeio() && op.metades.length < 2) falta = op.metades.length ? 'Falta escolher o outro sabor.' : 'Escolha os 2 sabores.';
    if (op.p.escolha === 'sabores' && !l.sabores.length) falta = 'Escolha pelo menos um sabor.';
    if (falta) {
      $('#falta').textContent = falta;
      $('#falta').hidden = false;
      var onde = $('input[name="metade"]', corpoOp) || $('input[name^="sabor"]', corpoOp) || $('input', corpoOp);
      onde.closest('fieldset').appendChild($('#falta'));
      onde.closest('fieldset').scrollIntoView({ block: 'center' });
      onde.focus({ preventScroll: true });
      return;
    }
    var o = op;
    if (o.editando) {
      var velho = mesa.itens.filter(function (x) { return x.id === o.editando; })[0];
      if (velho) {
        ['borda', 'sabor', 'sabor2', 'sabores', 'extra', 'obs', 'meio'].forEach(function (k) { delete velho[k]; });
        Object.assign(velho, l);
      }
      salvaMesa();
      desenhaMesa();
      fecha();
    } else {
      var posta = poe(l);
      fecha(function () { confirmaSoma(posta, l.q, o.botao); });
    }
  });

  /* ---------- minha mesa ---------- */
  var painelP = $('#painel-pedido'), painelD = $('#painel-dividir'), peMesa = $('#pe-mesa'), aba = 'pedido';
  function nomePessoa(p) { return p.nome || 'Pessoa ' + (mesa.pessoas.indexOf(p) + 1); }
  function poePessoa() { mesa.pessoas.push({ id: proximo(), nome: '' }); }
  function comeu(l, p) { return !l.quem || l.quem.indexOf(p.id) >= 0; }

  /* Divide em centavos e entrega as sobras a quem tem a maior fração, para a soma bater com o total. */
  function divide() {
    var partes = mesa.pessoas.map(function () { return 0; }), solto = 0;
    mesa.itens.forEach(function (l) {
      var quem = mesa.pessoas.map(function (p, i) { return comeu(l, p) ? i : -1; }).filter(function (i) { return i >= 0; });
      if (!quem.length) { solto += valorLinha(l); return; }
      quem.forEach(function (i) { partes[i] += valorLinha(l) / quem.length; });
    });
    partes = partes.map(function (v) { return v + taxa() / partes.length; });
    var inteiros = partes.map(function (v) { return Math.floor(v + 1e-6); });
    var sobra = total() - solto - inteiros.reduce(function (a, b) { return a + b; }, 0);
    partes.map(function (v, i) { return [v - inteiros[i], i]; }).sort(function (a, b) { return b[0] - a[0]; })
      .slice(0, Math.max(0, Math.round(sobra))).forEach(function (x) { inteiros[x[1]]++; });
    return { valores: inteiros, solto: solto, quebrado: Math.round(sobra) > 0 };
  }

  function desenhaPessoas() {
    if (!mesa.pessoas.length) { poePessoa(); poePessoa(); }
    return '<h3 class="sub">Quem está na mesa?</h3><p>Escreva os nomes, se quiser.</p><div class="pessoas">' +
        mesa.pessoas.map(function (p, i) {
          return '<div class="pessoa"><label class="oculto" for="pes-' + p.id + '">Nome da pessoa ' + (i + 1) + '</label><input id="pes-' + p.id + '" data-pessoa="' + p.id + '" data-foco="pes-' + p.id + '" maxlength="18" autocomplete="off" placeholder="Pessoa ' + (i + 1) + '" value="' + esc(p.nome) + '">' +
            (mesa.pessoas.length > 1 ? '<button class="botao-ic" type="button" data-acao="tira-pessoa" data-id="' + p.id + '" aria-label="Tirar ' + esc(nomePessoa(p)) + '">' + icone('fechar') + '</button>' : '') + '</div>';
        }).join('') + '</div><p><button class="link" type="button" data-acao="poe-pessoa" data-foco="poe-pessoa">Mais uma pessoa</button></p>';
  }
  function poeFoco(foco) { if (foco) { var f = $('#mesa [data-foco="' + foco + '"]'); if (f) f.focus({ preventScroll: true }); } }
  function desenhaMesa() {
    var foco = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.foco : null;
    var vazia = !mesa.itens.length;
    $$('#mesa [role="tab"]').forEach(function (t) {
      var sim = t.id === 'aba-' + aba;
      t.setAttribute('aria-selected', sim);
      t.tabIndex = sim ? 0 : -1;
    });
    painelP.hidden = aba !== 'pedido';
    painelD.hidden = aba !== 'dividir';
    var nada = '<div class="vazia"><img src="assets/img/mascote' + (document.documentElement.dataset.festa ? '-' + document.documentElement.dataset.festa + '.webp" width="640" height="691' : '.webp" width="640" height="561') + '" alt=""><p><strong>A mesa está vazia</strong>Toque nos preços do cardápio e tudo aparece aqui, somado. Depois dá para marcar quem comeu o quê e ver quanto fica para cada um.</p></div>';
    if (vazia) { painelP.innerHTML = nada; painelD.innerHTML = desenhaPessoas() + '<p>Quando tiver item na mesa, aqui você marca quem comeu o quê.</p>'; poeFoco(foco); peMesa.innerHTML = '<button class="botao botao--forte botao--largo" type="button" data-acao="cardapio">Ver o cardápio</button>'; return; }

    $('#mesa-aviso').innerHTML = mesa.onde === 'mesa'
      ? '<strong>Ainda não é um pedido.</strong> Para pedir, mostre ao atendente.'
      : '<strong>Ainda não foi pedido.</strong> Só vale depois que você mandar no WhatsApp e a loja responder.';
    painelP.innerHTML = '<fieldset class="pergunta"><legend>Onde vai comer?</legend>' +
      '<div class="pilulas pilulas--3">' + [['mesa', 'Aqui'], ['retirada', 'Vou retirar'], ['entrega', 'Entrega <b>+ ' + curto(taxaEntrega) + '</b>']].map(function (o) {
        return '<label><input type="radio" name="onde" value="' + o[0] + '" data-foco="onde-' + o[0] + '"' + (mesa.onde === o[0] ? ' checked' : '') + '><span>' + o[1] + '</span></label>';
      }).join('') + '</div></fieldset><ul class="bloco">' +
      mesa.itens.map(function (l) {
        var d = detalhe(l), n = esc(nomeLinha(l));
        return '<li class="linha"><div class="linha__cima"><div><p class="linha__nome">' + n + '</p>' + (d ? '<p class="linha__desc">' + esc(d) + '</p>' : '') + '</div><span class="linha__valor">' + reais(valorLinha(l)) + '</span></div>' +
          '<div class="linha__baixo"><button class="link" type="button" data-acao="editar" data-id="' + l.id + '" data-foco="editar-' + l.id + '" aria-label="Editar ' + n + '">Editar</button><div class="passo"><button type="button" data-acao="menos" data-id="' + l.id + '" data-foco="menos-' + l.id + '" aria-label="' + (l.q > 1 ? 'Tirar um: ' : 'Tirar da mesa: ') + n + '">' + icone(l.q > 1 ? 'menos' : 'lixo') + '</button><output>' + l.q + '</output><button type="button" data-acao="mais" data-id="' + l.id + '" data-foco="mais-' + l.id + '" aria-label="Mais um: ' + n + '">' + icone('mais') + '</button></div></div></li>';
      }).join('') + '</ul>' + (mesa.onde === 'entrega' ? '<div class="bloco">' + desenhaEndereco() + '</div>' : '') + (mesa.onde === 'mesa' ? '' : '<div class="bloco">' + desenhaPagamento() + '</div>') + '<p class="limpa"><button class="link" type="button" data-acao="limpar">Limpar a mesa</button></p>';

    if (aba === 'pedido') {
      peMesa.innerHTML = '<p class="total"><span>Total' + (taxa() ? ' com entrega' : '') + '</span><b>' + reais(total()) + '</b></p>' + (mesa.onde === 'mesa'
        ? '<button class="botao botao--forte botao--largo" type="button" data-abre="comanda" data-troca="nao">Mostrar ao atendente</button>'
        : '<button class="botao botao--forte botao--largo" type="button" data-acao="whatsapp">Mandar pedido no WhatsApp</button>' + (foraDaHora() ? '<p class="fora">Agora a loja deve estar fechada. Abre de terça a domingo, a partir das 17h30.</p>' : ''));
    } else {
      painelD.innerHTML = desenhaPessoas() +
        '<h3 class="sub">Quem comeu o quê?</h3><p>Todo mundo já está marcado em tudo. Toque no nome para tirar quem não comeu.</p><ul class="bloco" id="quem"></ul><h3 class="sub">Cada um paga</h3><div id="conta"></div>';
      desenhaQuem();
      desenhaConta();
      peMesa.innerHTML = '<button class="botao botao--forte botao--largo" type="button" data-acao="copiar-divisao">Copiar a divisão</button>';
    }
    poeFoco(foco);
  }
  function rotuloTodos(l) { return l.quem ? 'Marcar todos' : 'Desmarcar todos'; }
  function semDono(l) { return '<p class="falta" data-semdono' + (l.quem && !l.quem.length ? '' : ' hidden') + '>Ninguém marcado. Quem comeu?</p>'; }
  function desenhaQuem() {
    $('#quem').innerHTML = mesa.itens.map(function (l) {
      var d = detalhe(l);
      return '<li class="linha" data-l="' + l.id + '"><div class="linha__cima"><div><p class="linha__nome">' + (l.q > 1 ? l.q + 'x ' : '') + esc(nomeLinha(l)) + '</p>' + (d ? '<p class="linha__desc">' + esc(d) + '</p>' : '') + '</div><span class="linha__valor">' + reais(valorLinha(l)) + '</span></div>' +
        '<div class="pilulas" role="group" aria-label="Quem comeu ' + esc(nomeLinha(l)) + '">' + mesa.pessoas.map(function (p) {
          return '<label><input type="checkbox" data-linha="' + l.id + '" value="' + p.id + '"' + (comeu(l, p) ? ' checked' : '') + '><span>' + esc(nomePessoa(p)) + '</span></label>';
        }).join('') + '</div><div class="linha__baixo"><button class="link" type="button" data-acao="todos" data-id="' + l.id + '">' + rotuloTodos(l) + '</button>' + (l.q > 1 ? '<button class="link" type="button" data-acao="separar" data-id="' + l.id + '">Separar um por um</button>' : '') + '</div>' + semDono(l) + '</li>';
    }).join('');
  }
  function desenhaConta() {
    var r = divide();
    $('#conta').innerHTML = '<ul class="conta" aria-live="polite">' + mesa.pessoas.map(function (p, i) { return '<li><span>' + esc(nomePessoa(p)) + '</span><b>' + reais(r.valores[i]) + '</b></li>'; }).join('') +
      '<li class="conta__total"><span>Total' + (taxa() ? ' com entrega' : '') + '</span><b>' + reais(total()) + '</b></li></ul>' +
      (r.quebrado ? '<p class="linha__desc">Os centavos que não dividem certo foram arredondados.</p>' : '') +
      (r.solto ? '<p class="falta">Falta dividir ' + reais(r.solto) + '. Tem item sem ninguém marcado.</p>' : '');
  }
  /* ---------- entrega: endereço com sugestões ---------- */
  var ENDERECOS = window.LancheBemEnderecos || { bairros: [], ruas: [] };
  var ende = busca('endereco') || { modo: 'digitar', bairro: '', rua: '', numero: '', ref: '' };
  function campoSugestao(id, rotulo, dica) {
    return '<div class="campo"><label for="e-' + id + '">' + rotulo + '</label><input type="text" id="e-' + id + '" data-ende="' + id + '" data-foco="e-' + id + '" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="l-' + id + '" autocomplete="off" maxlength="60" placeholder="' + dica + '" value="' + esc(ende[id]) + '"><ul class="sugestoes" id="l-' + id + '" role="listbox" aria-label="Sugestões de ' + rotulo.toLowerCase() + '" hidden></ul></div>';
  }
  function desenhaEndereco() {
    return '<fieldset class="pergunta entrega"><legend>Onde entregar? <small>A entrega é em Parelhas. Em povoado ou sítio, combine antes com a loja.</small></legend><div class="pilulas">' +
      [['digitar', 'Escrever o endereço'], ['zap', 'Mandar a localização no WhatsApp']].map(function (o) {
        return '<label><input type="radio" name="modo-ende" value="' + o[0] + '" data-foco="modo-' + o[0] + '"' + (ende.modo === o[0] ? ' checked' : '') + '><span>' + o[1] + '</span></label>';
      }).join('') + '</div></fieldset>' +
      (ende.modo === 'zap'
        ? '<p class="entrega__dica">O pedido vai com o recado de que você manda a localização em seguida. Na conversa, toque no clipe (ou no +) e escolha Localização.</p>'
        : '<div class="entrega__campos">' + campoSugestao('bairro', 'Bairro', 'Comece a escrever') + campoSugestao('rua', 'Rua', 'Comece a escrever') +
          '<div class="campo campo--curto"><label for="e-numero">Número</label><input type="text" id="e-numero" data-ende="numero" data-foco="e-numero" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="Ex.: 120" value="' + esc(ende.numero) + '"></div>' +
          '<div class="campo"><label for="e-ref">Complemento ou ponto de referência <small>Se precisar</small></label><input type="text" id="e-ref" data-ende="ref" data-foco="e-ref" maxlength="90" autocomplete="off" placeholder="Ex.: casa de portão azul" value="' + esc(ende.ref) + '"></div>' +
          '<p class="entrega__dica">O endereço fica guardado só neste celular.</p></div>') +
      '<p class="falta" id="falta-ende" role="alert" hidden></p>';
  }
  /* ---------- pagamento: a chave Pix nunca fica no site, a loja passa na conversa ---------- */
  var FORMAS = [['pix', 'Pix'], ['cartao', 'Cartão'], ['dinheiro', 'Dinheiro']];
  function pag() { return mesa.pag || (mesa.pag = { forma: '' }); }
  /* Cédulas que a pessoa deve ter para esse total: 49 vira 50 e 100. */
  function notas() {
    var t = total();
    return [1000, 5000, 10000].map(function (n) { return Math.ceil(t / n) * n; }).filter(function (v, i, a) { return v > t && a.indexOf(v) === i; }).sort(function (a, b) { return a - b; }).slice(-2);
  }
  function desenhaPagamento() {
    var g = pag(), h = '<fieldset class="pergunta"><legend>Como vai pagar?</legend><div class="pilulas pilulas--3">' + FORMAS.map(function (f) {
      return '<label><input type="radio" name="forma" value="' + f[0] + '" data-foco="forma-' + f[0] + '"' + (g.forma === f[0] ? ' checked' : '') + '><span>' + f[1] + '</span></label>';
    }).join('') + '</div></fieldset>';
    if (g.forma === 'pix') h += '<p class="entrega__dica">A loja passa a chave Pix na conversa do WhatsApp.</p>';
    if (g.forma === 'dinheiro') h += '<fieldset class="pergunta"><legend>Precisa de troco?</legend><div class="pilulas pilulas--3 notas">' +
      '<button type="button" data-acao="certo" data-foco="certo" aria-pressed="' + !!g.certo + '">Não preciso</button>' + notas().map(function (v) {
        return '<button type="button" data-acao="nota" data-v="' + v + '" data-foco="nota-' + v + '" aria-pressed="' + (g.valor === v) + '">Para ' + curto(v) + '</button>';
      }).join('') + '</div></fieldset><div class="campo campo--curto"><label for="pag-valor">Ou escreva o valor</label><div class="dinheiro"><span aria-hidden="true">R$</span><input type="text" id="pag-valor" data-foco="pag-valor" inputmode="decimal" maxlength="8" autocomplete="off" placeholder="100" value="' + (g.valor ? (g.valor / 100).toFixed(2).replace('.', ',').replace(',00', '') : '') + '"></div></div><div id="troco" aria-live="polite">' + textoTroco() + '</div>';
    return h + '<p class="falta" id="falta-pag" role="alert" hidden></p>';
  }
  function textoTroco() {
    var g = pag(), t = total();
    if (g.certo || g.valor === t) return '<p class="troco">Sem troco <b>' + reais(t) + '</b></p>';
    if (!g.valor) return '';
    if (g.valor < t) return '<p class="falta">Faltam ' + reais(t - g.valor) + ' para dar o total.</p>';
    return '<p class="troco">Seu troco <b>' + reais(g.valor - t) + '</b></p>';
  }
  function faltaPagar() {
    var g = pag();
    if (!g.forma) return 'Escolha como vai pagar.';
    if (g.forma !== 'dinheiro' || g.certo) return '';
    if (!g.valor) return 'Diga com quanto vai pagar, ou toque em Não preciso.';
    return g.valor < total() ? 'O valor é menor que o total.' : '';
  }
  function textoPagamento() {
    var g = pag();
    if (g.forma === 'pix') return ['*Pagamento: Pix*', 'Me mande a chave, por favor.'];
    if (g.forma === 'cartao') return ['*Pagamento: cartão*'];
    if (g.certo || g.valor === total()) return ['*Pagamento: dinheiro*', 'Valor certo, sem troco.'];
    return ['*Pagamento: dinheiro*', 'Vou pagar com ' + reais(g.valor), '*Troco: ' + reais(g.valor - total()) + '*'];
  }
  painelP.addEventListener('input', function (e) {
    if (e.target.id !== 'pag-valor') return;
    var g = pag(), v = centavos(e.target.value);
    delete g.certo;
    if (v > 0) g.valor = v; else delete g.valor;
    salvaMesa();
    $('#troco').innerHTML = textoTroco();
    $('#falta-pag').hidden = true;
    $$('.notas button', painelP).forEach(function (b) { b.setAttribute('aria-pressed', !!g.valor && +b.dataset.v === g.valor); });
  });
  function guardaEnde() { guarda('endereco', ende); }
  /* Escrita do jeito que se fala: maris acha Mariz, clovis acha Clóvis, tereza acha Teresa. */
  function somDe(t) { return semAcento(t).replace(/ç|ss/g, 's').replace(/z/g, 's').replace(/y/g, 'i').replace(/w/g, 'v').replace(/ph/g, 'f').replace(/h/g, '').replace(/ou/g, 'o').replace(/n(?=[pb])/g, 'm').replace(/([a-z])\1/g, '$1'); }
  function sugere(campo) {
    var id = campo.dataset.ende, lista = $('#l-' + id), q = semAcento(campo.value.trim()), nomes;
    if (id === 'bairro') nomes = ENDERECOS.bairros.slice();
    else {
      var doBairro = function (r) { return r.slice(1).indexOf(ende.bairro) >= 0 ? 0 : 1; };
      nomes = ENDERECOS.ruas.slice().sort(function (a, b) { return doBairro(a) - doBairro(b); }).map(function (r) { return r[0]; });
    }
    var bate = nomes.filter(function (n) { var t = somDe(n); return !q || somDe(q).split(/\s+/).every(function (p) { return t.indexOf(p) >= 0; }); });
    var exato = nomes.some(function (n) { return semAcento(n) === q; });
    var h = (id === 'rua' && !q ? bate.slice(0, 6) : bate.slice(0, 9)).map(function (n) { return '<li role="option" id="o-' + id + '-' + nomes.indexOf(n) + '" data-valor="' + esc(n) + '">' + esc(n) + '</li>'; });
    if (!exato) h.push('<li role="option" id="o-' + id + '-outro" class="sugestoes__outro" data-valor="' + esc(campo.value.trim()) + '" data-outro>' + (q ? 'Usar "' + esc(campo.value.trim()) + '"' : (id === 'bairro' ? 'Outro bairro, vou escrever' : 'Outra rua, vou escrever')) + '</li>');
    lista.innerHTML = h.join('');
    lista.hidden = exato && bate.length === 1;
    campo.setAttribute('aria-expanded', !lista.hidden);
    campo.removeAttribute('aria-activedescendant');
  }
  function fechaLista(campo) { var l = $('#l-' + campo.dataset.ende); if (l) { l.hidden = true; campo.setAttribute('aria-expanded', 'false'); campo.removeAttribute('aria-activedescendant'); } }
  function escolhe(campo, op) {
    if (op.hasAttribute('data-outro') && !op.dataset.valor) { fechaLista(campo); campo.placeholder = campo.dataset.ende === 'bairro' ? 'Escreva o bairro' : 'Escreva a rua'; campo.focus(); return; }
    campo.value = ende[campo.dataset.ende] = op.dataset.valor;
    guardaEnde();
    fechaLista(campo);
    $('#falta-ende').hidden = true;
    var prox = campo.dataset.ende === 'bairro' ? $('#e-rua') : $('#e-numero');
    if (prox && !prox.value) prox.focus(); else campo.blur();
  }
  painelP.addEventListener('focusin', function (e) { if (e.target.getAttribute('role') !== 'combobox') return; sugere(e.target); if (matchMedia('(pointer: coarse)').matches) e.target.closest('.campo').scrollIntoView({ block: 'start' }); });
  painelP.addEventListener('focusout', function (e) { if (e.target.getAttribute('role') === 'combobox') fechaLista(e.target); });
  /* Segura o foco no campo enquanto o dedo toca na sugestão. */
  painelP.addEventListener('mousedown', function (e) { if (e.target.closest('.sugestoes')) e.preventDefault(); });
  painelP.addEventListener('click', function (e) { var o = e.target.closest('.sugestoes [role="option"]'); if (o) escolhe($('input', o.closest('.campo')), o); });
  painelP.addEventListener('input', function (e) {
    var id = e.target.dataset.ende;
    if (!id) return;
    ende[id] = e.target.value.trim();
    guardaEnde();
    $('#falta-ende').hidden = true;
    if (e.target.getAttribute('role') === 'combobox') sugere(e.target);
  });
  painelP.addEventListener('keydown', function (e) {
    var c = e.target;
    if (!c.dataset || c.getAttribute('role') !== 'combobox') return;
    var lista = $('#l-' + c.dataset.ende), ops = $$('[role="option"]', lista), i = ops.findIndex(function (o) { return o.getAttribute('aria-selected') === 'true'; });
    if (e.key === 'Escape' && !lista.hidden) { e.preventDefault(); e.stopPropagation(); fechaLista(c); return; }
    if (e.key === 'Enter') { e.preventDefault(); if (!lista.hidden && ops[i]) escolhe(c, ops[i]); else c.blur(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    if (lista.hidden) { sugere(c); return; }
    if (ops[i]) ops[i].removeAttribute('aria-selected');
    i = (i + (e.key === 'ArrowDown' ? 1 : -1) + ops.length) % ops.length;
    ops[i].setAttribute('aria-selected', 'true');
    ops[i].scrollIntoView({ block: 'nearest' });
    c.setAttribute('aria-activedescendant', ops[i].id);
  });

  /* Horário de Parelhas, mesmo que o celular esteja em outro fuso. */
  function foraDaHora() {
    try {
      var p = {};
      new Intl.DateTimeFormat('en-US', { timeZone: 'America/Fortaleza', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
      var agora = +p.hour * 60 + +p.minute, fecha = { Tue: 1320, Wed: 1320, Thu: 1320, Fri: 1350, Sat: 1380, Sun: 1380 }[p.weekday];
      return !fecha || agora < 1050 || agora >= fecha;
    } catch (e) { return false; }
  }
  /* Monta o texto e abre a conversa. Quem manda é a pessoa, apertando enviar no WhatsApp. */
  function textoPedido() {
    var t = ['*Pedido pelo site*', ''];
    juntas().forEach(function (j) {
      var d = detalhe(j.l);
      t.push(j.q + 'x ' + nomeLinha(j.l) + ' - ' + reais(unidade(j.l) * j.q));
      if (d) t.push('   ' + d);
    });
    t.push('');
    if (taxa()) t.push('Taxa de entrega: ' + reais(taxa()));
    t.push('*Total: ' + reais(total()) + '*', '');
    if (mesa.onde === 'retirada') t.push('*Vou retirar na loja*');
    else if (ende.modo === 'zap') t.push('*Entrega em Parelhas*', 'Vou mandar a minha localização aqui na conversa.');
    else {
      t.push('*Entrega em Parelhas*', ende.rua + ', ' + ende.numero, 'Bairro: ' + ende.bairro);
      if (ende.ref) t.push('Referência: ' + ende.ref);
    }
    t.push('');
    t = t.concat(textoPagamento());
    return t.join('\n').replace(/\u00a0/g, ' ');
  }
  function mandaWhatsApp() {
    if (mesa.onde === 'entrega' && ende.modo !== 'zap') {
      var falta = [['bairro', 'Escolha ou escreva o bairro.'], ['rua', 'Escolha ou escreva a rua.'], ['numero', 'Falta o número da casa. Se não tiver, escreva s/n.']].filter(function (f) { return !ende[f[0]]; })[0];
      if (falta) {
        var a = $('#falta-ende');
        $('#e-' + falta[0]).focus({ preventScroll: true });
        a.textContent = falta[1];
        a.hidden = false;
        $('#e-' + falta[0]).closest('.campo').scrollIntoView({ block: 'center' });
        return;
      }
    }
    var semPagar = faltaPagar();
    if (semPagar) {
      var av = $('#falta-pag');
      av.textContent = semPagar;
      av.hidden = false;
      av.closest('.bloco').scrollIntoView({ block: 'center' });
      (pag().forma ? $('#pag-valor') : $('input[name="forma"]', painelP)).focus({ preventScroll: true });
      return;
    }
    var url = 'https://wa.me/5584999642076?text=' + encodeURIComponent(textoPedido());
    var w = window.open(url, '_blank');
    if (w) w.opener = null; else location.href = url;
  }

  aoAbrir.mesa = function () { desenhaMesa(); painelP.scrollTop = 0; };
  aoFechar.comanda = function () {};

  $('#mesa').addEventListener('click', function (e) {
    var t = e.target.closest('[role="tab"]');
    if (t) { aba = t.id.slice(4); desenhaMesa(); return; }
    var b = e.target.closest('[data-acao]');
    if (!b) return;
    var id = +b.dataset.id, l = mesa.itens.filter(function (x) { return x.id === id; })[0], antes = JSON.stringify(mesa);
    var desfaz = ['Desfazer', function () { mesa = JSON.parse(antes); salvaMesa(); desenhaMesa(); }];
    switch (b.dataset.acao) {
      case 'mais': muda(id, 1); break;
      case 'menos':
        muda(id, -1);
        if (l.q <= 0) mostraRecado(nomeLinha(l) + ' saiu da mesa', [desfaz]);
        break;
      case 'editar': abreOpcoes(l, id); return;
      case 'certo': pag().certo = true; delete pag().valor; salvaMesa(); break;
      case 'nota': pag().valor = +b.dataset.v; delete pag().certo; salvaMesa(); break;
      case 'limpar':
        if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = 'Toque de novo para tirar tudo'; return; }
        mesa.itens = []; salvaMesa(); mostraRecado('Mesa limpa', [desfaz]); break;
      case 'separar':
        var i = mesa.itens.indexOf(l), soltas = [];
        for (var k = 0; k < l.q; k++) { var c = JSON.parse(JSON.stringify(l)); c.id = proximo(); c.q = 1; c.solta = c.id; soltas.push(c); }
        mesa.itens.splice.apply(mesa.itens, [i, 1].concat(soltas));
        salvaMesa();
        break;
      case 'todos':
        if (l.quem) delete l.quem; else l.quem = [];
        salvaMesa();
        desenhaQuem();
        desenhaConta();
        $('[data-l="' + id + '"] [data-acao="todos"]').focus({ preventScroll: true });
        return;
      case 'poe-pessoa': poePessoa(); salvaMesa(); desenhaMesa(); $('.pessoa:last-child input', painelD).focus(); return;
      case 'tira-pessoa':
        mesa.pessoas = mesa.pessoas.filter(function (p) { return p.id !== id; });
        mesa.itens.forEach(function (x) { if (x.quem) x.quem = x.quem.filter(function (q) { return q !== id; }); });
        salvaMesa();
        break;
      case 'copiar-divisao':
        var r = divide();
        copia('Conta da Lanche Bem (simulação)\n' + mesa.pessoas.map(function (p, n) { return nomePessoa(p) + ': ' + reais(r.valores[n]); }).join('\n') + (r.solto ? '\nFalta dividir: ' + reais(r.solto) : '') + '\nTotal: ' + reais(total()), r.solto ? 'Copiado, mas falta dividir ' + reais(r.solto) : '');
        return;
      case 'whatsapp': mandaWhatsApp(); return;
      case 'cardapio': fecha(function () { $('#cardapio').scrollIntoView(); }); return;
    }
    desenhaMesa();
  });
  $('#mesa .abas').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    aba = aba === 'pedido' ? 'dividir' : 'pedido';
    desenhaMesa();
    $('#aba-' + aba).focus();
  });
  $('#mesa').addEventListener('change', function (e) {
    var a = e.target;
    if (a.name === 'modo-ende') { ende.modo = a.value; guardaEnde(); desenhaMesa(); return; }
    if (a.name === 'forma') { pag().forma = a.value; salvaMesa(); desenhaMesa(); $('#falta-pag').closest('.bloco').scrollIntoView({ block: 'nearest', behavior: calmo() ? 'auto' : 'smooth' }); return; }
    if (a.name === 'onde') { mesa.onde = a.value; salvaMesa(); desenhaMesa(); }
    if (a.dataset.linha) {
      var l = mesa.itens.filter(function (x) { return x.id === +a.dataset.linha; })[0];
      l.quem = $$('input[data-linha="' + l.id + '"]:checked').map(function (x) { return +x.value; });
      if (l.quem.length === mesa.pessoas.length) delete l.quem;
      var li = a.closest('.linha');
      $('[data-semdono]', li).hidden = !(l.quem && !l.quem.length);
      $('[data-acao="todos"]', li).textContent = rotuloTodos(l);
      salvaMesa();
      desenhaConta();
    }
  });
  $('#mesa').addEventListener('input', function (e) {
    if (!e.target.dataset.pessoa) return;
    mesa.pessoas.filter(function (p) { return p.id === +e.target.dataset.pessoa; })[0].nome = e.target.value.trim();
    salvaMesa();
    if (!mesa.itens.length) return;
    desenhaQuem();
    desenhaConta();
  });

  function juntas() {
    var saida = [];
    mesa.itens.forEach(function (l) {
      var k = nomeLinha(l) + '|' + detalhe(l), j = saida.filter(function (x) { return x.k === k; })[0];
      if (j) j.q += l.q; else saida.push({ k: k, q: l.q, l: l });
    });
    return saida;
  }
  var ONDE = { mesa: 'Para comer aqui', retirada: 'Para retirar', entrega: 'Para entregar' };
  aoAbrir.comanda = function () {
    var onde = ONDE[mesa.onde];
    $('#corpo-comanda').innerHTML = '<p class="comanda__onde">' + onde + '</p><ul>' +
      juntas().map(function (j) { var l = j.l, d = detalhe(l); return '<li class="item-c"><b>' + j.q + 'x</b><div><strong>' + esc(nomeLinha(l)) + '</strong>' + (d ? '<small>' + esc(d) + '</small>' : '') + '</div></li>'; }).join('') +
      (taxa() ? '<li class="item-c"><b></b><div>Taxa de entrega, ' + reais(taxa()) + '</div></li>' : '') +
      '</ul><p class="total"><span>Total</span><b>' + reais(total()) + '</b></p><p class="simulacao" style="margin:1.2rem 0 0">' +
      'Ainda não foi pedido. Confirme com o atendente.</p>';
  };
  $('#copiar').addEventListener('click', function () {
    copia('Lanche Bem (simulação, ainda não pedido)\n' + ONDE[mesa.onde] + '\n' + juntas().map(function (j) { var l = j.l, d = detalhe(l); return j.q + 'x ' + nomeLinha(l) + (d ? ' (' + d + ')' : ''); }).join('\n') + (taxa() ? '\nTaxa de entrega: ' + reais(taxa()) : '') + '\nTotal: ' + reais(total()));
  });
  function copia(texto, aviso) {
    texto = texto.replace(/\u00a0/g, ' ');
    function ok() { mostraRecado(aviso || 'Copiado'); }
    function velho() {
      var t = document.createElement('textarea');
      t.value = texto;
      (pilha[pilha.length - 1] || document.body).appendChild(t);
      t.select();
      var foi = false;
      try { foi = document.execCommand('copy'); } catch (e) {}
      t.remove();
      if (foi) ok(); else mostraRecado('Este navegador não deixou copiar');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(ok, velho); else velho();
  }

  /* ---------- ajustes ---------- */
  var ajustes = busca('ajustes') || {};
  function aplicaAjustes() {
    function liga(nome, valor) { if (valor) raiz.dataset[nome] = valor; else delete raiz.dataset[nome]; }
    var semMovimento = ajustes.calmo === undefined ? matchMedia('(prefers-reduced-motion: reduce)').matches : ajustes.calmo;
    liga('tema', ajustes.tema === 'escuro' && 'escuro');
    liga('contraste', ajustes.contraste && 'alto');
    liga('letra', ajustes.letra);
    liga('movimento', semMovimento && 'menos');
    liga('voz', ajustes.voz && 'sim');
    $$('[data-ajuste]').forEach(function (c) {
      c.checked = { tema: ajustes.tema === 'escuro', contraste: !!ajustes.contraste, calmo: semMovimento, voz: !!ajustes.voz }[c.dataset.ajuste];
    });
    $$('input[name="letra"]').forEach(function (r) { r.checked = r.value === String(ajustes.letra || 0); });
    $('meta[name="theme-color"]').content = ajustes.contraste ? '#FFFFFF' : ajustes.tema === 'escuro' ? '#15120E' : '#FFF6E0';
  }
  document.addEventListener('change', function (e) {
    var a = e.target.dataset.ajuste;
    if (a) ajustes[a] = a === 'tema' ? (e.target.checked ? 'escuro' : 'claro') : e.target.checked;
    else if (e.target.name === 'letra') ajustes.letra = +e.target.value;
    else return;
    guarda('ajustes', ajustes);
    aplicaAjustes();
    if (a === 'voz') { if (ajustes.voz) testaVoz(); else { calaVoz(); $('#voz-aviso').hidden = true; } }
    if (a === 'calmo') moveHero();
  });

  /* ---------- leitura em voz alta ---------- */
  var fala = window.speechSynthesis, falando = null;
  function vozBR() {
    var vs = fala ? fala.getVoices() : [];
    return vs.filter(function (v) { return /^pt[-_]BR/i.test(v.lang); })[0] || vs.filter(function (v) { return /^pt/i.test(v.lang); })[0];
  }
  function testaVoz() {
    var av = $('#voz-aviso');
    if (!fala) { av.textContent = 'Este navegador não tem leitura em voz alta.'; av.hidden = false; return; }
    setTimeout(function () {
      av.hidden = !!vozBR() || !fala.getVoices().length;
      av.textContent = 'Este aparelho não tem voz em português instalada. A leitura pode sair com sotaque.';
    }, 400);
  }
  function dinheiroFalado(c) {
    var r = Math.floor(c / 100), m = c % 100;
    return r + (r === 1 ? ' real' : ' reais') + (m ? ' e ' + m + ' centavos' : '');
  }
  function textoDoItem(el) {
    var t = $('.item__nome', el).textContent + '. ', d = el.dataset.leva || ($('.item__desc', el) || {}).textContent, p = produtos[el.id];
    if (d) t += d + '. ';
    if (p) t += p.variantes.map(function (v) { return ({ P: 'Pequena', M: 'Média', G: 'Grande' }[v.tam] || v.tam) + ' ' + dinheiroFalado(v.valor); }).join(', ');
    else { var v = $('.preco__valor', el); t += v ? dinheiroFalado(centavos(v.textContent)) : $('.preco', el).textContent; }
    return t;
  }
  function calaVoz() {
    if (!falando) return;
    var f = falando;
    falando = null;
    fala.cancel();
    f.botao.innerHTML = icone('som') + 'Ouvir';
    $$('.lendo').forEach(function (x) { x.classList.remove('lendo'); });
  }
  function le(botao, partes) {
    var eraEste = falando && falando.botao === botao;
    calaVoz();
    if (eraEste || !fala) return;
    var eu = falando = { botao: botao }, i = 0, voz = vozBR();
    botao.innerHTML = icone('parar') + 'Parar';
    (function segue() {
      if (falando !== eu) return;
      $$('.lendo').forEach(function (x) { x.classList.remove('lendo'); });
      if (i >= partes.length) { calaVoz(); return; }
      var parte = partes[i++], u = new SpeechSynthesisUtterance(parte.texto);
      u.lang = 'pt-BR';
      if (voz) u.voice = voz;
      u.rate = 0.95;
      u.onend = u.onerror = segue;
      if (parte.el) { parte.el.classList.add('lendo'); parte.el.scrollIntoView({ block: 'center', behavior: calmo() ? 'auto' : 'smooth' }); }
      fala.speak(u);
    })();
  }
  $$('.categoria').forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ouvir';
    b.innerHTML = icone('som') + 'Ouvir';
    b.setAttribute('aria-describedby', $('h3', c).id);
    $('.categoria__topo', c).appendChild(b);
    b.addEventListener('click', function () {
      le(b, [{ texto: $('h3', c).textContent }].concat($$('.item', c).filter(function (i) { return !i.hidden; }).map(function (i) { return { el: i, texto: textoDoItem(i) }; })));
    });
  });
  if (fala) window.addEventListener('pagehide', function () { fala.cancel(); });

  /* ---------- busca ---------- */
  var caixaBusca = $('#busca'), campo = $('#campo-busca'), abreBusca = $('#abre-busca'), avisoBusca = $('#busca-aviso');
  var VAZIAS = /^(d[eoa]s?|com|e|o|a|os|as|um|uma|no|na)$/;
  var OUTRO_NOME = { cafezinho: 'cafe', cuscus: 'cuscuz', cuzcuz: 'cuscuz', cuzcus: 'cuscuz', pepsi: 'refrigerante', sprite: 'refrigerante', fanta: 'refrigerante', cocacola: 'coca', refri: 'refrigerante', soda: 'refrigerante', latinha: 'lata', mucarela: 'mussarela', mozarela: 'mussarela', mozzarella: 'mussarela', medio: 'media', pequeno: 'pequena', promocao: 'promocion', promo: 'promocion', hamburger: 'hamburguer', burger: 'burg', queijos: 'queijo' };
  function palavras(t) { return semAcento(t).replace(/-/g, ' ').split(/[^a-z0-9]+/).filter(Boolean); }
  var alvos = $$('#lista-cardapio .item').map(function (el) {
    var c = el.closest('.categoria');
    var tamanhos = $$('.preco__tam', el).map(function (t) { return ({ P: 'pequena', M: 'media', G: 'grande' }[t.textContent]) || t.textContent; }).join(' ');
    var t = [$('.item__nome', el).textContent, el.dataset.nome || '', el.dataset.leva || '', el.dataset.escolha === 'borda' || 'meio' in el.dataset ? 'meio a meio metade dois sabores' : '', ($('.item__desc', el) || {}).textContent || '', tamanhos].join(' ');
    var g = $('h3', c).textContent + ' ' + $('.categorias a[href="#' + c.id + '"]').textContent;
    function junto(x) { return palavras(x).join(' ') + ' ' + semAcento(x).replace(/[^a-z0-9 ]/g, ''); }
    return { el: el, palavras: palavras(t + ' ' + g), texto: junto(t), geral: junto(t + ' ' + g) };
  });
  /* Aceita uma letra trocada, sobrando ou faltando em palavras de 5 letras ou mais: "calabreza". */
  function parecida(a, b) {
    if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, erros = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++erros > 1) return false;
      if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
    }
    return erros + (a.length - i) + (b.length - j) <= 1;
  }
  function filtra() {
    var digitado = campo.value.trim(), n = 0, uteis = 0;
    var q = palavras(digitado).filter(function (p) { return !VAZIAS.test(p); }).map(function (p) { return OUTRO_NOME[p] || p; });
    function procura(onde, folga) {
      n = uteis = 0;
      alvos.forEach(function (a) {
        var sim = q.every(function (p) { return a[onde].indexOf(p) >= 0 || (folga && a.palavras.some(function (w) { return parecida(p, w); })); });
        a.el.hidden = !sim;
        if (sim) { n++; if (a.el.querySelector('.toque, .promo__aviso') || !a.el.hasAttribute('data-info')) uteis++; }
      });
    }
    $('#abre-meio').hidden = !!q.length && !/meio|metade/.test(semAcento(digitado));
    procura('texto');
    if (!uteis) procura('geral');
    if (!n) procura('geral', true);
    $$('.categoria').forEach(function (c) { c.hidden = !$('.item:not([hidden])', c); });
    $('#cardapio').classList.toggle('buscando', !!q.length);
    avisoBusca.textContent = !q.length ? '' : n ? n + (n > 1 ? ' itens com ' : ' item com ') + '"' + digitado + '"' : 'Nada com "' + digitado + '". Tente só o nome ou um ingrediente, como bacon, laranja ou lata.';
    if (n && /\b(fanta|pepsi|sprite|soda)\b/.test(semAcento(digitado))) avisoBusca.textContent = 'No cardápio tem Coca-Cola e Guaraná. Outra marca, pergunte à loja.';
    else if (n && /\b(coca|cocacola|guarana)\b/.test(semAcento(digitado))) avisoBusca.textContent += '. Confirme com a loja se ainda tem.';
    if (q.length) scrollTo({ top: avisoBusca.getBoundingClientRect().top + scrollY - $('.barra').getBoundingClientRect().height - ($('.topo').getBoundingClientRect().bottom > 0 ? $('.topo').offsetHeight : 0), behavior: 'instant' });
    marcaCategoria();
  }
  var antesDaBusca = 0;
  function mostraBusca(sim) {
    if (sim) { antesDaBusca = scrollY; history.scrollRestoration = 'manual'; history.pushState({ busca: 1 }, ''); }
    caixaBusca.hidden = !sim;
    $('.barra').classList.toggle('com-busca', sim);
    abreBusca.setAttribute('aria-expanded', sim);
    if (sim) campo.focus({ preventScroll: true }); else { campo.value = ''; filtra(); }
  }
  function saiDaBusca() {
    mostraBusca(false);
    history.scrollRestoration = 'auto';
    scrollTo({ top: antesDaBusca, behavior: 'instant' });
    abreBusca.focus({ preventScroll: true });
  }
  aoVoltar = function (estado) { if (!caixaBusca.hidden && !(estado && (estado.busca || estado.folhas))) saiDaBusca(); };
  function fechaBusca() { if (history.state && history.state.busca) history.back(); else saiDaBusca(); }
  abreBusca.addEventListener('click', function () { if (caixaBusca.hidden) mostraBusca(true); else fechaBusca(); });
  $('#fecha-busca').addEventListener('click', fechaBusca);
  campo.addEventListener('input', filtra);
  campo.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); fechaBusca(); } if (e.key === 'Enter') campo.blur(); });

  /* ---------- rolagem: categoria atual e movimento da caixa ---------- */
  var links = $$('.categorias a'), trilho = $('.categorias'), atual = null;
  var secoes = links.map(function (a) { return $(a.hash); });
  links.forEach(function (a) { a.addEventListener('click', function () { if (!caixaBusca.hidden) mostraBusca(false); }); });
  function marcaCategoria() {
    var linha = $('.barra').getBoundingClientRect().bottom + 60, achou = null;
    secoes.forEach(function (s, i) { if (!s.hidden && s.getBoundingClientRect().top <= linha) achou = links[i]; });
    if ($('#cardapio').classList.contains('buscando')) achou = null;
    if ($('#lista-cardapio').getBoundingClientRect().bottom < linha) achou = null;
    if (achou === atual) return;
    if (atual) atual.removeAttribute('aria-current');
    atual = achou;
    if (!atual) return;
    atual.setAttribute('aria-current', 'true');
    trilho.scrollTo({ left: atual.offsetLeft - trilho.clientWidth / 2 + atual.offsetWidth / 2, behavior: calmo() ? 'auto' : 'smooth' });
  }

  var hero = $('.hero'), cena = $('#cena'), caixa = $('.caixa:not(.caixa--tampa)'), queijo = $('.hero__queijo');
  var giro = 0, inclina = 0, alvoGiro = 0, alvoInclina = 0, sensor = 0, arrasta = null, rodando = false;
  function moveHero() {
    if (calmo()) { cena.removeAttribute('style'); queijo.removeAttribute('style'); return; }
    var p = Math.min(1, Math.max(0, scrollY / (hero.offsetHeight * 0.85)));
    cena.style.setProperty('--dz', (giro + sensor + p * 38).toFixed(2) + 'deg');
    cena.style.setProperty('--dx', (inclina - p * 26).toFixed(2) + 'deg');
    cena.style.setProperty('--zoom', (1 + p * 0.16).toFixed(3));
    queijo.style.setProperty('--pinga', (1 + p * 0.55).toFixed(3));
  }
  function volta() {
    if (arrasta) { rodando = false; return; }
    giro += (alvoGiro - giro) * 0.09;
    inclina += (alvoInclina - inclina) * 0.09;
    moveHero();
    if (Math.abs(giro) + Math.abs(inclina) > 0.1) requestAnimationFrame(volta); else { giro = inclina = 0; rodando = false; moveHero(); }
  }
  cena.addEventListener('pointerdown', function (e) { if (calmo()) return; arrasta = { x: e.clientX, y: e.clientY, g: giro, i: inclina, andou: 0 }; });
  addEventListener('pointermove', function (e) {
    if (!arrasta) return;
    var dx = e.clientX - arrasta.x, dy = e.clientY - arrasta.y;
    arrasta.andou = Math.max(arrasta.andou, Math.abs(dx) + Math.abs(dy));
    giro = Math.max(-12, Math.min(32, arrasta.g - dx * 0.45));
    if (e.pointerType === 'mouse') inclina = Math.max(-34, Math.min(16, arrasta.i - dy * 0.25));
    moveHero();
  });
  function solta() {
    if (!arrasta) return;
    var toque = arrasta.andou < 8;
    arrasta = null;
    if (toque) { caixa.classList.remove('acena'); void caixa.offsetWidth; caixa.classList.add('acena'); }
    if (!rodando) { rodando = true; requestAnimationFrame(volta); }
  }
  addEventListener('pointerup', solta);
  addEventListener('pointercancel', solta);
  /* Inclinar o celular mexe a caixa de leve. No iPhone isso pede permissão, então lá fica só o dedo. */
  if (window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission) {
    addEventListener('deviceorientation', function (e) {
      if (e.gamma === null || calmo() || scrollY > hero.offsetHeight) return;
      sensor += (Math.max(-14, Math.min(14, -e.gamma * 0.45)) - sensor) * 0.12;
      if (!rodando && !arrasta) moveHero();
    });
  }

  var pediu = false;
  function aoRolar() {
    if (pediu) return;
    pediu = true;
    requestAnimationFrame(function () { pediu = false; marcaCategoria(); if (!recado.hidden && !pilha.length && Math.abs(scrollY - recadoEm) > 90) someRecado(); if (scrollY < hero.offsetHeight + 200) moveHero(); });
  }
  addEventListener('scroll', aoRolar, { passive: true });
  addEventListener('resize', aoRolar);

  /* ---------- 360 da frente da loja: o mapa do Google só carrega se a pessoa pedir ---------- */
  $('#abre-360').addEventListener('click', function () {
    var f = document.createElement('iframe');
    f.src = this.dataset.mapa;
    f.title = 'Vista em 360 graus da frente da Lanche Bem, no Google Street View';
    f.allowFullscreen = true;
    f.referrerPolicy = 'no-referrer-when-downgrade';
    this.replaceWith(f);
    f.focus();
  });

  /* ---------- joguinho: o arquivo só baixa quando alguém abre ---------- */
  var jogoPronto = null;
  function recordeFora() {
    var r = busca('recorde'), el = $('#recorde-fora');
    el.hidden = !r;
    if (r) el.textContent = 'Seu recorde neste celular: ' + r + (r > 1 ? ' caixas' : ' caixa');
  }
  aoAbrir.jogo = function () {
    function inicia() { window.LancheBemJogo.abre($('#jogo-area'), { calmo: calmo, busca: busca, guarda: guarda, esc: esc, pedeNomes: function () { aba = 'dividir'; abre('mesa', true); }, nomes: function () { return mesa.pessoas.filter(function (p) { return p.nome; }).map(function (p) { return p.nome; }); } }); }
    if (window.LancheBemJogo) { requestAnimationFrame(inicia); return; }
    if (jogoPronto) return;
    var s = jogoPronto = document.createElement('script');
    s.src = 'jogo.js?v=15';
    s.onload = inicia;
    s.onerror = function () { jogoPronto = null; s.remove(); $('#jogo-area').innerHTML = '<div class="jogo__tela"><h3>O jogo não carregou</h3><p>Confira a internet, feche e abra de novo.</p></div>'; };
    document.head.appendChild(s);
  };
  aoFechar.jogo = function () { if (window.LancheBemJogo) window.LancheBemJogo.fecha(); recordeFora(); };

  aplicaAjustes();
  atualizaBarra();
  recordeFora();
  marcaCategoria();
  moveHero();

  /* Fotos da história: passam sozinhas só na tela, até a pessoa mexer. Com menos movimento, ficam paradas. */
  (function () {
    var trilho = $('#fotos'), botao = $('#foto-passa');
    if (!trilho) return;
    var cartoes = $$('li', trilho), passando = !calmo(), naTela = false;
    function meio() { return trilho.scrollLeft + trilho.clientWidth / 2; }
    function atual() {
      var k = 0, menor = Infinity;
      cartoes.forEach(function (c, i) { var d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - meio()); if (d < menor) { menor = d; k = i; } });
      return k;
    }
    function vai(k) {
      var c = cartoes[(k + cartoes.length) % cartoes.length];
      trilho.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - trilho.clientWidth / 2, behavior: calmo() ? 'auto' : 'smooth' });
    }
    /* Em tela larga a rolagem encosta na ponta antes de centralizar a última foto: aí volta para o outro lado. */
    function anda(p) {
      var fim = trilho.scrollWidth - trilho.clientWidth;
      if (p > 0 && trilho.scrollLeft >= fim - 4) return vai(0);
      if (p < 0 && trilho.scrollLeft <= 4) return vai(cartoes.length - 1);
      vai(atual() + p);
    }
    function mostra() { botao.textContent = passando ? 'Parar' : 'Passar sozinho'; }
    function para() { if (passando) { passando = false; mostra(); } }
    $('#foto-antes').addEventListener('click', function () { para(); anda(-1); });
    $('#foto-depois').addEventListener('click', function () { para(); anda(1); });
    botao.addEventListener('click', function () { passando = !passando; mostra(); if (passando) anda(1); });
    ['pointerdown', 'wheel', 'keydown', 'focusin'].forEach(function (e) { trilho.addEventListener(e, para, { passive: true }); });
    var conta = $('#foto-conta');
    function numera() { conta.textContent = (atual() + 1) + ' de ' + cartoes.length; }
    trilho.addEventListener('scroll', numera, { passive: true });
    numera();

    /* Visualizador: mesma ordem das fotos, uma por tela. */
    var visor = $('#visor'), perto = $('#visor-perto'), telas = [], aberta = -1;
    function cabe(li) {
      var img = li.firstChild, w = +img.getAttribute('width'), h = +img.getAttribute('height');
      var k = Math.min(visor.clientWidth / w, visor.clientHeight / h);
      if (li.classList.contains('perto')) k = Math.max(k * 2, visor.clientHeight / h);
      img.style.width = Math.round(w * k) + 'px';
      img.style.height = Math.round(h * k) + 'px';
    }
    function amplia(li, sim, x, y) {
      li.classList.toggle('perto', sim);
      cabe(li);
      if (sim) { li.scrollLeft = (li.scrollWidth - li.clientWidth) * x; li.scrollTop = (li.scrollHeight - li.clientHeight) * y; }
      perto.textContent = sim ? 'Afastar' : 'Ampliar';
    }
    function marca(k) {
      if (k === aberta || !telas[k]) return;
      if (telas[aberta]) amplia(telas[aberta], false);
      aberta = k;
      $('#visor-conta').textContent = (k + 1) + ' de ' + telas.length;
      $('#visor-legenda').textContent = $('figcaption', cartoes[k]).textContent;
      $('#visor-antes').disabled = k === 0;
      $('#visor-depois').disabled = k === telas.length - 1;
    }
    function passa(p) {
      var k = Math.min(telas.length - 1, Math.max(0, aberta + p));
      visor.scrollTo({ left: k * visor.clientWidth, behavior: calmo() ? 'auto' : 'smooth' });
    }
    function mede() { telas.forEach(cabe); visor.scrollLeft = aberta * visor.clientWidth; }
    trilho.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      e.preventDefault();
      if (!telas.length) cartoes.forEach(function (c) {
        var li = document.createElement('li'), img = $('img', c).cloneNode();
        img.removeAttribute('loading');
        img.draggable = false;
        li.appendChild(img);
        visor.appendChild(li);
        telas.push(li);
      });
      abre('foto');
      aberta = -1;
      marca(cartoes.indexOf(a.closest('li')));
      mede();
    });
    visor.addEventListener('scroll', function () { if (aberta >= 0) marca(Math.round(visor.scrollLeft / visor.clientWidth)); }, { passive: true });
    visor.addEventListener('click', function (e) {
      if (e.target.tagName !== 'IMG') return;
      var r = e.target.getBoundingClientRect(), li = e.target.parentNode;
      amplia(li, !li.classList.contains('perto'), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    });
    perto.addEventListener('click', function () { var li = telas[aberta]; amplia(li, !li.classList.contains('perto'), .5, .5); });
    $('#visor-antes').addEventListener('click', function () { passa(-1); });
    $('#visor-depois').addEventListener('click', function () { passa(1); });
    $('#foto').addEventListener('keydown', function (e) {
      var p = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (p) { e.preventDefault(); passa(p); }
    });
    window.addEventListener('resize', function () { if ($('#foto').open) mede(); });
    aoFechar.foto = function () { var k = aberta; aberta = -1; if (telas[k]) { amplia(telas[k], false); vai(k); } };

    if ('IntersectionObserver' in window) new IntersectionObserver(function (v) { naTela = v[0].isIntersecting; }, { threshold: .5 }).observe(trilho);
    setInterval(function () { if (passando && naTela && !document.hidden && !pilha.length && !calmo()) anda(1); }, 4000);
    mostra();
  })();
})();
