/* Jurado Olmo · páginas interiores: piezas que salen al entrar en pantalla */
(function () {
  'use strict';
  const sale = document.querySelectorAll('.sale');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -6% 0px' });
    sale.forEach((el) => io.observe(el));
  } else sale.forEach((el) => el.classList.add('visto'));
})();
