/* Pilha de pizza: um toque solta a caixa, o que passar da borda cai. O mascote vai em cima. */
(function () {
  'use strict';
  var area, tela, ctx, op, L, A, dpr, quadro = 0, antes = 0;
  var mascote = new Image();
  mascote.src = 'assets/img/mascote' + (document.documentElement.dataset.festa ? '-' + document.documentElement.dataset.festa : '') + '.webp';

  var ALT = 26, BASE = 150, CORES = [['#F6DDAF', '#C99C5B', '#E3BE82'], ['#FFE08A', '#D79A12', '#FFC42E'], ['#FFFDF6', '#CDBB93', '#FFF6E0']];
  var caixas, sobras, atual, estado, camera, pontos, combo, brilho, queda, tremor;
  var jogadores = [], vez = 0, placar = {};

  function nova() {
    caixas = [{ x: 0, z: 0, w: BASE, d: BASE, c: 0 }];
    sobras = []; pontos = 0; combo = 0; camera = 0; brilho = 0; queda = null; tremor = 0;
    estado = 'jogando';
    lanca();
  }
  function lanca() {
    var b = caixas[caixas.length - 1], eixo = caixas.length % 2 ? 'x' : 'z';
    atual = { x: b.x, z: b.z, w: b.w, d: b.d, c: caixas.length % CORES.length, eixo: eixo, t: -1, dir: 1 };
    atual[eixo] = b[eixo] - 210;
  }
  function velocidade() { return Math.min(430, 185 + pontos * 7) * (op.calmo() ? 0.65 : 1); }

  function solta() {
    if (estado !== 'jogando') return;
    var b = caixas[caixas.length - 1], e = atual.eixo, lado = e === 'x' ? 'w' : 'd';
    var dif = atual[e] - b[e], sobra = b[lado] - Math.abs(dif), nivel = caixas.length;
    if (sobra <= 4) {
      estado = 'caindo';
      queda = { x: atual.x, z: atual.z, w: atual.w, d: atual.d, c: atual.c, y: nivel * ALT, v: 40, giro: 0, t: 0 };
      atual = null;
      if (navigator.vibrate && !op.calmo()) navigator.vibrate(90);
      return;
    }
    if (Math.abs(dif) < 7) {
      combo++;
      atual[e] = b[e];
      if (combo >= 3) atual[lado] = Math.min(BASE, atual[lado] + 8);
      brilho = 1;
      if (navigator.vibrate && !op.calmo()) navigator.vibrate(12);
    } else {
      combo = 0;
      var corte = { x: atual.x, z: atual.z, w: atual.w, d: atual.d, c: atual.c, y: nivel * ALT, v: 0 };
      corte[lado] = Math.abs(dif);
      corte[e] = b[e] + Math.sign(dif) * (b[lado] / 2 + Math.abs(dif) / 2);
      sobras.push(corte);
      atual[lado] = sobra;
      atual[e] = b[e] + dif / 2;
      tremor = 1;
    }
    caixas.push({ x: atual.x, z: atual.z, w: atual.w, d: atual.d, c: atual.c });
    pontos++;
    mostraPontos();
    lanca();
  }

  function ponto(x, y, z) { return [L / 2 + (x - z) * 0.80 * escala(), A * chao + ((x + z) * 0.42 - (y - camera)) * escala()]; }
  /* Com o painel aberto, a pilha sobe para continuar à vista. */
  var chao = 0.66;
  function escala() { return Math.min(1.35, L / 390, A / 560); }
  function face(ps, cor) {
    ctx.beginPath();
    ps.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.closePath();
    ctx.fillStyle = cor; ctx.fill(); ctx.stroke();
  }
  function bloco(b, y) {
    var x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2, t = y + ALT, c = CORES[b.c];
    ctx.strokeStyle = '#0B0B0B'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
    face([ponto(x0, y, z1), ponto(x1, y, z1), ponto(x1, t, z1), ponto(x0, t, z1)], c[2]);
    face([ponto(x1, y, z0), ponto(x1, y, z1), ponto(x1, t, z1), ponto(x1, t, z0)], c[1]);
    face([ponto(x0, t, z0), ponto(x1, t, z0), ponto(x1, t, z1), ponto(x0, t, z1)], c[0]);
    ctx.lineWidth = 1.5;
    var m = y + ALT * 0.62, a = ponto(x0, m, z1), q = ponto(x1, m, z1), r = ponto(x1, m, z0);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(q[0], q[1]); ctx.lineTo(r[0], r[1]); ctx.stroke();
  }
  function poeMascote(b, y, giro) {
    if (!mascote.naturalWidth) return;
    var p = ponto(b.x, y + ALT, b.z), l = 98 * escala(), a = l * mascote.naturalHeight / mascote.naturalWidth;
    ctx.save();
    ctx.translate(p[0], p[1] + 5);
    ctx.rotate(giro || 0);
    ctx.drawImage(mascote, -l * 0.46, -a, l, a);
    ctx.restore();
  }

  function passo(agora) {
    quadro = requestAnimationFrame(passo);
    var dt = Math.min(0.034, (agora - antes) / 1000 || 0);
    antes = agora;
    if (atual && estado === 'jogando') {
      var b = caixas[caixas.length - 1], e = atual.eixo;
      atual[e] += atual.dir * velocidade() * dt;
      if (atual[e] > b[e] + 210) { atual[e] = b[e] + 210; atual.dir = -1; }
      if (atual[e] < b[e] - 210) { atual[e] = b[e] - 210; atual.dir = 1; }
    }
    sobras.forEach(function (s) { s.v += 900 * dt; s.y -= s.v * dt; });
    sobras = sobras.filter(function (s) { return s.y > camera - 700; });
    if (queda) {
      queda.t += dt; queda.v += 900 * dt; queda.y -= queda.v * dt; queda.giro += 4 * dt;
      if (queda.t > 0.9 && estado === 'caindo') fim();
    }
    var alvo = Math.max(0, (caixas.length - 4) * ALT);
    camera += (alvo - camera) * Math.min(1, dt * 6);
    chao += ((estado === 'fim' || estado === 'espera' ? 0.4 : 0.66) - chao) * Math.min(1, dt * 7);
    brilho = Math.max(0, brilho - dt * 2.5);
    tremor = Math.max(0, tremor - dt * 5);
    pinta(agora);
  }
  function pinta(agora) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, L, A);
    if (tremor && !op.calmo()) ctx.translate(0, Math.sin(tremor * 9) * 2.5 * tremor);
    if (queda) { bloco(queda, queda.y); }
    var i0 = Math.max(0, Math.floor(camera / ALT) - 12);
    for (var i = i0; i < caixas.length; i++) bloco(caixas[i], i * ALT);
    sobras.forEach(function (s) { bloco(s, s.y); });
    if (brilho) {
      var b = caixas[caixas.length - 1], y = caixas.length * ALT, f = (1 - brilho) * 26;
      ctx.globalAlpha = brilho; ctx.strokeStyle = '#FFFDF6'; ctx.lineWidth = 5; ctx.beginPath();
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k, n) { var p = ponto(b.x + k[0] * (b.w / 2 + f), y, b.z + k[1] * (b.d / 2 + f)); if (n) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
      ctx.closePath(); ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (atual) { bloco(atual, caixas.length * ALT); poeMascote(atual, caixas.length * ALT, op.calmo() ? 0 : Math.sin(agora / 170) * 0.07 - atual.dir * 0.06); }
    if (queda) poeMascote(queda, queda.y + 14, queda.giro);
  }

  /* ---------- telas ---------- */
  var painel, marcador, abriu = 0;
  function caixasTexto(n) { return n + (n === 1 ? ' caixa' : ' caixas'); }
  function mostraPontos() { marcador.innerHTML = pontos + (combo > 1 ? '<small>Na mosca, ' + combo + ' seguidas</small>' : jogadores.length > 1 ? '<small>' + op.esc(jogadores[vez]) + '</small>' : ''); }
  function folha(html) {
    if (painel) painel.remove();
    painel = document.createElement('div');
    painel.className = 'jogo__tela';
    painel.innerHTML = html;
    area.appendChild(painel);
    abriu = estado === 'fim' ? performance.now() : -1e4;
    var b = painel.querySelector('button');
    if (b) b.focus({ preventScroll: true });
  }
  function comeca() {
    if (painel) { painel.remove(); painel = null; }
    nova();
    marcador.hidden = false;
    mostraPontos();
    tela.focus({ preventScroll: true });
    antes = performance.now();
    if (!quadro) quadro = requestAnimationFrame(passo);
  }
  /* Entre um jogador e outro a caixa espera parada, até quem pegou o celular tocar. */
  function espera() {
    nova(); estado = 'espera'; atual.x = 0; atual.z = 0;
    camera = 0;
    folha('<h3>Vez de ' + op.esc(jogadores[vez]) + '</h3><p>Pegue o celular e toque quando estiver pronto.</p><button class="botao botao--forte botao--largo" type="button" data-vai>Começar</button>');
  }
  function fim() {
    estado = 'fim';
    marcador.hidden = true;
    var recorde = op.busca('recorde') || 0, bateu = pontos > recorde;
    if (bateu) op.guarda('recorde', pontos);
    var h = '<h3>' + (pontos ? caixasTexto(pontos) + (pontos > 1 ? ' empilhadas' : ' empilhada') : 'Caiu na primeira') + '</h3>';
    if (jogadores.length > 1) {
      var eu = jogadores[vez];
      placar[eu] = Math.max(placar[eu] || 0, pontos);
      vez = (vez + 1) % jogadores.length;
      h += '<ul class="placar">' + jogadores.slice().sort(function (a, b) { return (placar[b] === undefined ? -1 : placar[b]) - (placar[a] === undefined ? -1 : placar[a]); }).map(function (n) {
        return '<li><span>' + op.esc(n) + '</span><b>' + (placar[n] === undefined ? 'não jogou' : placar[n]) + '</b></li>';
      }).join('') + '</ul>' + lider() + '<button class="botao botao--forte botao--largo" type="button" data-passa>' + (lider() ? 'Nova rodada, começa ' : 'Passe o celular para ') + op.esc(jogadores[vez]) + '</button>';
    } else {
      h += '<p>' + (bateu && pontos ? 'Recorde novo neste celular.' : 'O recorde neste celular é ' + caixasTexto(Math.max(recorde, pontos)) + '.') + '</p><button class="botao botao--forte botao--largo" type="button">Jogar de novo</button>';
    }
    folha(h);
  }
  function lider() {
    if (jogadores.some(function (n) { return placar[n] === undefined; })) return '';
    var m = Math.max.apply(null, jogadores.map(function (n) { return placar[n]; }));
    var quem = jogadores.filter(function (n) { return placar[n] === m; });
    return '<p><strong>' + (quem.length > 1 ? 'Empate entre ' + op.esc(quem.join(' e ')) : op.esc(quem[0]) + ' está ganhando') + '.</strong></p>';
  }
  function inicio() {
    marcador.hidden = true;
    var h = '<h3>Empilhe sem derrubar</h3><p>Toque na tela para soltar a caixa. O que passar da borda cai, e a próxima caixa fica menor. Acerte na mosca três vezes seguidas e ela volta a crescer.</p>';
    if (jogadores.length > 1) h += '<p>Jogam ' + op.esc(jogadores.join(', ')) + ', um de cada vez.</p>';
    folha(h + '<button class="botao botao--forte botao--largo" type="button">' + (jogadores.length > 1 ? 'Começa ' + op.esc(jogadores[vez]) : 'Começar') + '</button>' + (jogadores.length > 1 ? '' : '<button class="link" type="button" data-nomes>Pôr os nomes da mesa e jogar com placar</button>'));
  }

  function mede() {
    var r = area.getBoundingClientRect();
    L = r.width; A = r.height; dpr = Math.min(2, devicePixelRatio || 1);
    tela.width = Math.round(L * dpr); tela.height = Math.round(A * dpr);
    if (caixas) pinta(performance.now());
  }
  function abre(onde, opcoes) {
    area = onde; op = opcoes;
    if (!tela) {
      tela = document.createElement('canvas');
      tela.tabIndex = 0;
      tela.setAttribute('role', 'img');
      tela.setAttribute('aria-label', 'Área do jogo. Toque, ou aperte espaço, para soltar a caixa.');
      ctx = tela.getContext('2d');
      marcador = document.createElement('div');
      marcador.className = 'jogo__pontos';
      marcador.setAttribute('aria-live', 'off');
      area.appendChild(tela); area.appendChild(marcador);
      tela.addEventListener('pointerdown', function (e) { e.preventDefault(); solta(); });
      tela.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); solta(); } });
      area.addEventListener('click', function (e) { var b = e.target.closest('.jogo__tela button'); if (b) { if (performance.now() - abriu < 700) return; if (b.hasAttribute('data-nomes')) op.pedeNomes(); else if (b.hasAttribute('data-passa')) espera(); else comeca(); } });
      addEventListener('resize', function () { if (area.offsetParent) mede(); });
    }
    var nomes = op.nomes();
    if (nomes.join('|') !== jogadores.join('|')) { jogadores = nomes; vez = 0; placar = {}; }
    nova(); estado = 'espera'; atual.x = 0; atual.z = 0; chao = 0.4;
    mede();
    pinta(0);
    if (!mascote.complete) mascote.onload = function () { if (estado === 'espera') pinta(0); };
    inicio();
  }
  function fecha() { cancelAnimationFrame(quadro); quadro = 0; if (painel) { painel.remove(); painel = null; } }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { cancelAnimationFrame(quadro); quadro = 0; }
    else if (area && area.offsetParent && estado === 'jogando') { antes = performance.now(); quadro = requestAnimationFrame(passo); }
  });
  window.LancheBemJogo = { abre: abre, fecha: fecha, _estado: function () { return { atual: atual, topo: caixas[caixas.length - 1], pontos: pontos, estado: estado }; }, _solta: solta };
})();
