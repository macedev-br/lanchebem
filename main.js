(function () {
  'use strict';

  var raiz = document.documentElement;
  raiz.classList.add('com-js');

  // Mesma condição usada no style.css para ligar o hero com profundidade.
  var cinema = window.matchMedia(
    '(min-width: 900px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)'
  );

  function limitar(valor) {
    return Math.min(1, Math.max(0, valor));
  }

  function trecho(progresso, inicio, fim) {
    var t = limitar((progresso - inicio) / (fim - inicio));
    return t * t * (3 - 2 * t);
  }

  function iniciar() {
    var topo = document.querySelector('.topo');
    var hero = document.querySelector('.hero');
    var palco = document.querySelector('.hero__palco');
    var links = Array.prototype.slice.call(document.querySelectorAll('.categorias a'));
    var categorias = links.map(function (link) {
      return document.getElementById(link.hash.slice(1));
    });

    var agendado = false;
    var categoriaAtual = -1;
    var heroAtivo = false;

    function lerProgressoDoHero() {
      var percurso = hero.offsetHeight - palco.offsetHeight;
      if (percurso <= 0) return 0;
      return limitar((topo.offsetHeight - hero.getBoundingClientRect().top) / percurso);
    }

    function lerCategoria() {
      var linha = window.innerHeight * 0.4;
      var indice = -1;
      for (var i = 0; i < categorias.length; i++) {
        if (categorias[i] && categorias[i].getBoundingClientRect().top <= linha) indice = i;
      }
      var ultima = categorias[categorias.length - 1];
      if (indice !== -1 && ultima && ultima.getBoundingClientRect().bottom < topo.offsetHeight) {
        indice = -1;
      }
      return indice;
    }

    // No celular as categorias são uma faixa rolável: mantém a atual à vista.
    // Mexe só na rolagem horizontal da faixa, nunca na rolagem da página.
    function mostrarNaFaixa(link) {
      var lista = link.closest('ul');
      if (!lista || lista.scrollWidth <= lista.clientWidth) return;
      var recuo = parseFloat(window.getComputedStyle(lista).paddingLeft) || 0;
      lista.scrollLeft += link.getBoundingClientRect().left - lista.getBoundingClientRect().left - recuo;
    }

    function quadro() {
      agendado = false;

      var ligado = cinema.matches && !!hero && !!palco;
      var progresso = ligado ? lerProgressoDoHero() : 0;
      var indice = lerCategoria();

      if (ligado) {
        palco.style.setProperty('--pizza', trecho(progresso, 0.08, 0.7).toFixed(4));
        palco.style.setProperty('--texto', trecho(progresso, 0.12, 0.62).toFixed(4));
        palco.style.setProperty('--faixa', trecho(progresso, 0.4, 0.9).toFixed(4));
        heroAtivo = true;
      } else if (heroAtivo) {
        palco.style.removeProperty('--pizza');
        palco.style.removeProperty('--texto');
        palco.style.removeProperty('--faixa');
        heroAtivo = false;
      }

      if (indice !== categoriaAtual) {
        if (categoriaAtual !== -1) links[categoriaAtual].removeAttribute('aria-current');
        if (indice !== -1) {
          links[indice].setAttribute('aria-current', 'true');
          mostrarNaFaixa(links[indice]);
        }
        categoriaAtual = indice;
      }
    }

    // Relógio único: rolagem, redimensionamento e troca de preferência pedem o mesmo quadro.
    function pedirQuadro() {
      if (agendado) return;
      agendado = true;
      window.requestAnimationFrame(quadro);
    }

    window.addEventListener('scroll', pedirQuadro, { passive: true });
    window.addEventListener('resize', pedirQuadro);
    if (cinema.addEventListener) {
      cinema.addEventListener('change', pedirQuadro);
    } else if (cinema.addListener) {
      cinema.addListener(pedirQuadro);
    }

    quadro();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
