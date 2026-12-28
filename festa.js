/* Datas festivas. O index.html decide pela data se liga; aqui entram o gorro, as luzes, a neve e as frases. */
(function () {
  'use strict';
  var raiz = document.documentElement;
  var festa = raiz.dataset.festa;
  if (!festa) return;
  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function calmo() { return raiz.dataset.movimento === 'menos'; }

  /* Gorro ou chapéu: o mascote oficial, sem alteração, com o enfeite por cima. */
  [['mascote', 691], ['logo', 330]].forEach(function (p) {
    $$('img[src="assets/img/' + p[0] + '.webp"]').forEach(function (img) {
      img.setAttribute('height', p[1]);
      img.src = 'assets/img/' + p[0] + '-' + festa + '.webp';
    });
  });

  /* A frase da tampa muda na tela; o título de verdade continua para leitor de tela e busca. */
  var tampa = document.createElement('span'), titulo = $('#titulo-hero span');
  titulo.className = 'oculto';
  tampa.setAttribute('aria-hidden', 'true');
  titulo.after(tampa);
  var frase = document.createElement('p');
  frase.className = 'rodape__festa';
  $('.rodape .largura').prepend(frase);

  /* Pisca-pisca */
  var CORES = festa === 'natal' ? ['#E3261B', '#1E8A46', '#2F7FE0', '#FFFFFF'] : ['#FFC42E', '#FFFFFF', '#E3261B', '#FFFFFF'];
  function luzes(onde) {
    var d = document.createElement('div'), h = '', n = 0;
    d.className = 'pisca';
    d.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < Math.ceil(Math.max(screen.width, innerWidth, 1600) * 1.2 / 144); i++) {
      h += '<svg viewBox="0 0 144 38"><path d="M0 2Q72 30 144 2"/>';
      [[22, 9], [58, 15], [94, 14], [128, 7]].forEach(function (p) {
        var c = CORES[n++ % 4];
        h += '<g style="--luz:' + c + '"><rect x="' + (p[0] - 3) + '" y="' + p[1] + '" width="6" height="5" rx="1"/><ellipse cx="' + p[0] + '" cy="' + (p[1] + 11) + '" rx="4.6" ry="7" fill="' + c + '"/></g>';
      });
      h += '</svg>';
    }
    d.innerHTML = h;
    onde.prepend(d);
  }

  /* Neve: poucos flocos, só no começo e no joguinho, nunca sobre o cardápio. Para fora da tela e com menos movimento. */
  function neve(onde, quantos) {
    var tela = document.createElement('canvas'), c = tela.getContext('2d'), L = 0, A = 0, flocos = [], visivel = false, quadro = 0, antes = 0;
    tela.className = 'neve';
    tela.setAttribute('aria-hidden', 'true');
    onde.appendChild(tela);
    for (var i = 0; i < quantos; i++) { var t = Math.random(); flocos.push({ x: Math.random(), y: Math.random(), r: 1.3 + t * 2.4, v: 16 + t * 26, f: Math.random() * 6.3 }); }
    function mede() {
      var k = Math.min(2, devicePixelRatio || 1);
      L = onde.clientWidth; A = onde.clientHeight;
      tela.width = L * k; tela.height = A * k;
      c.setTransform(k, 0, 0, k, 0, 0);
      pinta(0);
    }
    function pinta(dt) {
      c.clearRect(0, 0, L, A);
      c.fillStyle = '#FFFFFF';
      c.beginPath();
      flocos.forEach(function (f) {
        f.y += f.v * dt / (A || 1); f.f += dt * .8;
        if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); }
        var x = f.x * L + Math.sin(f.f) * 9, y = f.y * A;
        c.moveTo(x + f.r, y);
        c.arc(x, y, f.r, 0, 6.3);
      });
      c.fill();
    }
    function roda(t) {
      quadro = 0;
      if (!visivel || calmo() || raiz.dataset.contraste) return;
      pinta(Math.min(.05, (t - antes) / 1000));
      antes = t;
      quadro = requestAnimationFrame(roda);
    }
    function liga() { if (!quadro) { antes = performance.now(); quadro = requestAnimationFrame(roda); } }
    mede();
    new ResizeObserver(mede).observe(onde);
    new IntersectionObserver(function (v) { visivel = v[0].isIntersecting; if (visivel) liga(); }).observe(onde);
    new MutationObserver(liga).observe(raiz, { attributes: true, attributeFilter: ['data-movimento', 'data-contraste'] });
  }
  var observa = 'ResizeObserver' in window && 'IntersectionObserver' in window, pequeno = innerWidth < 700;
  luzes($('.historia'));

  if (festa === 'natal') {
    luzes($('.hero'));
    tampa.innerHTML = 'Feliz <br>Natal!';
    frase.textContent = 'A Lanche Bem deseja um feliz Natal para você e sua família.';
    if (observa) { neve($('.hero'), pequeno ? 34 : 70); neve($('.espera'), pequeno ? 22 : 45); }
    return;
  }

  /* ---------- Ano Novo ---------- */

  /* Bandeirinhas com a frase, uma letra em cada. As que sobram dos lados ficam lisas. */
  var varal = document.createElement('div');
  varal.className = 'bandeiras';
  varal.setAttribute('role', 'img');
  varal.setAttribute('aria-label', 'Feliz ano novo');
  $('.hero').prepend(varal);
  function pendura() {
    var L = varal.clientWidth, letras = 'FELIZ ANO NOVO', deitado = $('.hero__acoes').getBoundingClientRect().top < $('.cena').getBoundingClientRect().bottom - 40,
      dupla = getComputedStyle($('.hero__frase')).display !== 'none', lado = L > 600 && (dupla || deitado), u = Math.min(44, L / (lado ? 29 : 14.6)), h = u * 1.22, barriga = Math.min(26, L * .03);
    /* Com a caixa ao lado do texto, as letras ficam em cima do texto e a tampa não cobre nenhuma. */
    var meio = !lado ? L / 2 : Math.max(7.3 * u, L * .27), antes = Math.ceil(meio / u - 7) + 1, n = 15 + antes + Math.ceil((L - meio) / u - 7);
    if (lado && !dupla) { meio = L - meio; antes = Math.ceil(meio / u - 7) + 1; n = 15 + antes + Math.ceil((L - meio) / u - 7); }
    var CORES = [['#FFC42E', '#0B0B0B'], ['#E3261B', '#FFF6E0'], ['#FFF6E0', '#0B0B0B']];
    function altura(x) { var t = x / L * 2 - 1; return 3 + barriga * (1 - t * t); }
    var s = '<svg width="' + L + '" height="' + Math.ceil(h + barriga + 10) + '" aria-hidden="true">', fio = 'M0 ' + altura(0);
    for (var k = 1; k <= 24; k++) fio += 'L' + (L * k / 24).toFixed(1) + ' ' + altura(L * k / 24).toFixed(1);
    for (var i = 0; i < n; i++) {
      var x = meio + (i - antes - 6.5) * u, letra = letras[i - antes] || ' ', cor = CORES[i % 3], a = u * .44;
      var giro = Math.atan((altura(x + 1) - altura(x - 1)) / 2) * 57.3;
      s += '<g transform="translate(' + x.toFixed(1) + ' ' + altura(x).toFixed(1) + ') rotate(' + giro.toFixed(1) + ')"><path d="M' + -a + ' 0H' + a + 'V' + h + 'L0 ' + h * .8 + 'L' + -a + ' ' + h + 'Z" fill="' + cor[0] + '"/>';
      if (letra !== ' ') s += '<text y="' + (h * .7).toFixed(1) + '" font-size="' + (u * .74).toFixed(1) + '" fill="' + cor[1] + '">' + letra + '</text>';
      s += '</g>';
    }
    varal.innerHTML = s + '<path d="' + fio + '" fill="none" stroke="#FFF6E0" stroke-width="2"/></svg>';
  }
  pendura();
  if (observa) new ResizeObserver(pendura).observe($('.hero'));

  /* Contagem até a meia-noite de Parelhas. Na virada a página troca sozinha. */
  var VIRADA = Date.UTC(2027, 0, 1, 3), virou = false;
  function dois(n) { return (n < 10 ? '0' : '') + n; }
  function conta() {
    var falta = Math.ceil((VIRADA - Date.now()) / 1000), texto;
    if (falta <= 0 || /[?&]fase=2027/.test(location.search)) {
      virou = true;
      raiz.dataset.fase = '2027';
      tampa.innerHTML = 'Feliz <b>2027!</b>';
      frase.textContent = 'Feliz 2027! A Lanche Bem deseja um ano cheio de coisa boa para você e sua família.';
      return;
    }
    var dias = Math.ceil(falta / 86400);
    if (falta > 86400) texto = 'Faltam <b>' + dias + ' dias</b>para 2027';
    else texto = 'Faltam <b class="relogio">' + dois(Math.floor(falta / 3600)) + ':' + dois(Math.floor(falta / 60) % 60) + ':' + dois(falta % 60) + '</b>para 2027';
    if (tampa.innerHTML !== texto) tampa.innerHTML = texto;
    setTimeout(conta, 1000 - Date.now() % 1000);
  }
  frase.textContent = 'Obrigado por 2026. A Lanche Bem deseja um feliz ano novo para você e sua família.';
  conta();

  /* Fogos e papel dourado, atrás da caixa e dos textos. */
  function fogos(onde, quantos, livre) {
    var tela = document.createElement('canvas'), c = tela.getContext('2d'), L = 0, A = 0, papel = [], faiscas = [], visivel = false, quadro = 0, antes = 0, espera = .4;
    var CORES = ['#FFC42E', '#FFE9A8', '#FF6A3D', '#FFFFFF'];
    tela.className = 'fogos';
    tela.setAttribute('aria-hidden', 'true');
    onde.appendChild(tela);
    for (var i = 0; i < quantos; i++) papel.push({ x: Math.random(), y: Math.random(), l: 3 + Math.random() * 4, v: 14 + Math.random() * 22, f: Math.random() * 6.3, c: CORES[i % 4] });
    function estoura(x, y, forca) {
      var cor = CORES[Math.floor(Math.random() * 4)], n = 34;
      for (var i = 0; i < n; i++) { var a = i / n * 6.283, v = forca * (i % 2 ? 1 : .62); faiscas.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: 1.3 + Math.random() * .5, c: cor }); }
    }
    function sorteia() { var z = livre(); estoura(L * (z[0] + Math.random() * (z[2] - z[0])), A * (z[1] + Math.random() * (z[3] - z[1])), Math.min(L, 900) * (.14 + Math.random() * .1)); }
    function mede() {
      var k = Math.min(2, devicePixelRatio || 1);
      L = onde.clientWidth; A = onde.clientHeight;
      tela.width = L * k; tela.height = A * k;
      c.setTransform(k, 0, 0, k, 0, 0);
      pinta(0);
    }
    function pinta(dt) {
      c.clearRect(0, 0, L, A);
      papel.forEach(function (p) {
        p.y += p.v * dt / (A || 1); p.f += dt * 1.8;
        if (p.y > 1.02) { p.y = -.02; p.x = Math.random(); }
        /* O papel some perto dos textos. */
        var z = livre(), perto = Math.min(p.x - z[0], z[2] - p.x, p.y - z[1], z[3] - p.y);
        if (perto < -.1) return;
        c.globalAlpha = .85 * Math.min(1, (perto + .1) * 10);
        c.fillStyle = p.c;
        var g = Math.abs(Math.cos(p.f));
        c.fillRect(p.x * L + Math.sin(p.f * .5) * 10, p.y * A, p.l * (.25 + .75 * g), p.l * .7);
      });
      c.lineWidth = 2; c.lineCap = 'round';
      faiscas = faiscas.filter(function (f) { return f.t < f.d; });
      faiscas.forEach(function (f) {
        var freio = Math.pow(.18, dt);
        f.t += dt; f.vx *= freio; f.vy = f.vy * freio + 46 * dt;
        f.x += f.vx * dt; f.y += f.vy * dt;
        c.globalAlpha = Math.max(0, 1 - f.t / f.d);
        c.strokeStyle = f.c;
        c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - f.vx * .09, f.y - f.vy * .09); c.stroke();
      });
      c.globalAlpha = 1;
    }
    function roda(t) {
      quadro = 0;
      if (!visivel || calmo() || raiz.dataset.contraste) return;
      var dt = Math.min(.05, (t - antes) / 1000);
      antes = t;
      if ((espera -= dt) <= 0) { sorteia(); espera = virou ? .5 + Math.random() * .6 : 2 + Math.random() * 1.6; }
      pinta(dt);
      quadro = requestAnimationFrame(roda);
    }
    function liga() { if (!quadro) { antes = performance.now(); quadro = requestAnimationFrame(roda); } }
    mede();
    new ResizeObserver(mede).observe(onde);
    new IntersectionObserver(function (v) { visivel = v[0].isIntersecting; if (visivel) liga(); }).observe(onde);
    new MutationObserver(liga).observe(raiz, { attributes: true, attributeFilter: ['data-movimento', 'data-contraste'] });
  }
  /* Área livre de cada parte: esquerda, topo, direita e fundo, de 0 a 1. */
  function largo() { return innerWidth > innerHeight && innerWidth >= 640; }
  if (observa) {
    fogos($('.hero'), pequeno ? 26 : 56, function () { return largo() ? [.05, .1, .95, .36] : [.05, .1, .95, .62]; });
    fogos($('.espera'), pequeno ? 30 : 50, function () { return largo() ? [.6, .12, .97, .7] : [.05, .62, .95, .85]; });
  }
})();
