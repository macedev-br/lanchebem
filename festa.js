/* Datas festivas. O index.html decide pela data se liga; aqui entram o gorro, as luzes, a neve e as frases. */
(function () {
  'use strict';
  var raiz = document.documentElement;
  if (raiz.dataset.festa !== 'natal') return;
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function calmo() { return raiz.dataset.movimento === 'menos'; }

  /* Gorro: o mascote oficial, sem alteração, com o gorro por cima. */
  [['mascote', 691], ['logo', 330]].forEach(function (p) {
    $$('img[src="assets/img/' + p[0] + '.webp"]').forEach(function (img) {
      img.setAttribute('height', p[1]);
      img.src = 'assets/img/' + p[0] + '-natal.webp';
    });
  });

  document.querySelector('#titulo-hero span').innerHTML = 'Feliz <br>Natal!';
  var frase = document.createElement('p');
  frase.className = 'rodape__festa';
  frase.textContent = 'A Lanche Bem deseja um feliz Natal para você e sua família.';
  document.querySelector('.rodape .largura').prepend(frase);

  /* Pisca-pisca */
  var CORES = ['#E3261B', '#1E8A46', '#2F7FE0', '#FFFFFF'];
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
  $$('.hero, .historia').forEach(luzes);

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
  if ('ResizeObserver' in window && 'IntersectionObserver' in window) {
    neve(document.querySelector('.hero'), innerWidth < 700 ? 34 : 70);
    neve(document.querySelector('.espera'), innerWidth < 700 ? 22 : 45);
  }
})();
