/* Jurado Olmo · home: aparición de piezas, la fresa que graba el medallón y el configurador en pequeño */
(function () {
  'use strict';
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // piezas que salen al entrar en pantalla
  const sale = document.querySelectorAll('.sale, .nave-foto');
  if ('IntersectionObserver' in window && !reducir) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    sale.forEach((el) => io.observe(el));
  } else sale.forEach((el) => el.classList.add('visto'));

  // la pila: la carretilla deja cada material, de abajo arriba
  const pila = document.querySelector('.pila');
  if (pila) {
    const capas = [...pila.querySelectorAll('.capa')];
    capas.forEach((c, i) => c.style.setProperty('--i', capas.length - 1 - i));
    requestAnimationFrame(() => requestAnimationFrame(() => pila.classList.add('cargada')));
  }

  // la fresa del CNC graba el medallón cuando entra en pantalla
  const firma = document.querySelector('.pieza-firma');
  if (firma && !reducir && 'IntersectionObserver' in window) {
    const tab = firma.querySelector('.firma-tablero');
    firma.classList.add('anima');
    const io2 = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io2.disconnect();
      firma.style.setProperty('--ancho', tab.getBoundingClientRect().width + 'px');
      setTimeout(() => firma.classList.add('corre'), 250);
    }, { threshold: 0.45 });
    io2.observe(firma);
  }

  // configurador en pequeño: mismo motor que la página completa
  const M = window.JOMotor, D = window.JODibujo;
  const svg = document.getElementById('mini-dibujo');
  if (!M || !D || !svg) return;
  const ancho = document.getElementById('m-ancho'), alto = document.getElementById('m-alto');
  const total = document.getElementById('mini-total'), detalle = document.getElementById('mini-detalle'), ir = document.getElementById('mini-ir');
  function pintar() {
    const material = document.querySelector('input[name="m-mat"]:checked').value;
    const mat = M.MATERIALES[material];
    const cfg = {
      tipo: 'estanteria', ancho: +ancho.value, alto: +alto.value, fondo: 320, baldas: Math.max(1, Math.round(+alto.value / 380) - 1),
      divisiones: +ancho.value > 1000 ? 1 : 0, puertas: '0', cajones: 0, material,
      canto: mat.canto === 'visto' ? 'chapa' : (mat.canto === 'ninguno' ? 'no' : 'pvc-1'), cantoTodos: false,
      trasera: 'dm3', zocalo: true, patas: false, entrega: 'recoger', montaje: 'kit', lista: [],
    };
    const res = M.despiezar(cfg), pre = M.presupuestar(cfg, res), opt = M.optimizar(res);
    D.mueble(svg, cfg, res);
    ancho.nextElementSibling.textContent = `${cfg.ancho} mm`;
    alto.nextElementSibling.textContent = `${cfg.alto} mm`;
    total.textContent = M.eur(pre.total);
    const nTab = opt.reduce((s, g) => s + g.tableros.length, 0);
    detalle.textContent = `${pre.nPiezas} piezas · ${pre.mlCanto.toFixed(1).replace('.', ',')} m de canto · ${nTab} tablero${nTab !== 1 ? 's' : ''}`;
    ir.href = `disena-tu-mueble/?tipo=estanteria&ancho=${cfg.ancho}&alto=${cfg.alto}&fondo=320&baldas=${cfg.baldas}&divisiones=${cfg.divisiones}&material=${material}&canto=${cfg.canto}&trasera=dm3&base=zocalo&entrega=recoger&montaje=kit`;
  }
  document.getElementById('mini').addEventListener('input', pintar);
  pintar();
})();

/* selector de tableros: pestañas accesibles (flechas, Inicio, Fin) */
(function () {
  const lista = document.querySelector('.pila-cantos');
  if (!lista) return;
  const tabs = [...lista.querySelectorAll('[role=tab]')];
  function elegir(t, foco) {
    tabs.forEach((x) => {
      const on = x === t;
      x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
    });
    if (foco) t.focus();
  }
  elegir(tabs[0]);
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => elegir(t));
    t.addEventListener('keydown', (e) => {
      const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (k) { e.preventDefault(); elegir(tabs[(i + k + tabs.length) % tabs.length], true); }
      if (e.key === 'Home') { e.preventDefault(); elegir(tabs[0], true); }
      if (e.key === 'End') { e.preventDefault(); elegir(tabs[tabs.length - 1], true); }
    });
  });
})();
