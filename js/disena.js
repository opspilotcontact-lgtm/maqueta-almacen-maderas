/* Jurado Olmo · interfaz de «Diseña tu mueble» */
(function () {
  'use strict';
  const { MATERIALES, CANTOS, TARIFA, despiezar, presupuestar, optimizar, csv, eur } = window.JOMotor;
  const D = window.JODibujo;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const form = $('#cfg');
  if (!form) return;

  const PLANTILLAS = {
    estanteria: { ancho: 800, alto: 1800, fondo: 320, baldas: 4, divisiones: 0, trasera: 'dm3', zocalo: true },
    armario: { ancho: 1000, alto: 2000, fondo: 580, baldas: 4, divisiones: 0, puertas: 'auto', trasera: 'dm3', zocalo: true },
    cajonera: { ancho: 500, alto: 800, fondo: 450, cajones: 4, divisiones: 0, trasera: 'dm3', zocalo: true },
    piezas: {},
  };
  let lista = [
    { nombre: 'Encimera', n: 1, l: 1600, a: 600, cantos: [1, 0, 1, 1] },
    { nombre: 'Balda', n: 3, l: 780, a: 280, cantos: [1, 0, 0, 0] },
  ];

  function leer() {
    const f = new FormData(form);
    const cfg = {
      tipo: f.get('tipo'), ancho: +f.get('ancho'), alto: +f.get('alto'), fondo: +f.get('fondo'),
      baldas: +f.get('baldas'), divisiones: +f.get('divisiones'), puertas: f.get('puertas'), cajones: +f.get('cajones'),
      material: f.get('material'), canto: f.get('canto'), cantoTodos: f.get('cantoTodos') === 'on',
      trasera: f.get('trasera'), zocalo: f.get('base') === 'zocalo', patas: f.get('base') === 'patas',
      entrega: f.get('entrega'), montaje: f.get('montaje'), lista,
    };
    // el contrachapado se deja visto o con chapa; la melamina, PVC
    const m = MATERIALES[cfg.material];
    if (m.canto === 'visto' && cfg.canto.startsWith('pvc')) cfg.canto = 'chapa';
    if (m.canto === 'ninguno') cfg.canto = 'no';
    return cfg;
  }

  function visibilidad(tipo) {
    $$('[data-solo]').forEach((el) => { el.hidden = !el.dataset.solo.split(' ').includes(tipo); });
    $$('[data-no]').forEach((el) => { el.hidden = el.dataset.no.split(' ').includes(tipo); });
  }

  function aplicarPlantilla(tipo) {
    const p = PLANTILLAS[tipo];
    Object.entries(p).forEach(([k, v]) => {
      if (k === 'zocalo') { form.base.value = v ? 'zocalo' : 'nada'; return; }
      const el = form.elements[k]; if (!el) return;
      if (el instanceof RadioNodeList) el.value = v; else el.value = v;
      const r = $(`input[type=range][data-par="${k}"]`); if (r) r.value = v;
    });
  }

  // ---- tabla «Tus piezas» ----
  function pintarLista() {
    const tb = $('#lista tbody');
    tb.innerHTML = lista.map((p, i) => `<tr>
      <td><input aria-label="Nombre" value="${p.nombre}" data-i="${i}" data-k="nombre"></td>
      <td><input aria-label="Cantidad" type="number" min="1" max="99" value="${p.n}" data-i="${i}" data-k="n"></td>
      <td><input aria-label="Largo (veta)" type="number" min="50" max="2420" value="${p.l}" data-i="${i}" data-k="l"></td>
      <td><input aria-label="Ancho" type="number" min="30" max="1200" value="${p.a}" data-i="${i}" data-k="a"></td>
      <td class="cantos-ed">${['L1', 'L2', 'A1', 'A2'].map((c, j) => `<label title="Canto ${c}"><input type="checkbox" data-i="${i}" data-c="${j}" ${p.cantos[j] ? 'checked' : ''}><span>${c}</span></label>`).join('')}</td>
      <td><button type="button" class="quitar" data-i="${i}" aria-label="Quitar pieza">×</button></td></tr>`).join('');
  }
  $('#lista')?.addEventListener('input', (e) => {
    const t = e.target, i = +t.dataset.i; if (Number.isNaN(i)) return;
    if (t.dataset.c !== undefined) lista[i].cantos[+t.dataset.c] = t.checked ? 1 : 0;
    else lista[i][t.dataset.k] = t.type === 'number' ? +t.value : t.value;
    actualizar();
  });
  $('#lista')?.addEventListener('click', (e) => {
    if (e.target.matches('.quitar')) { lista.splice(+e.target.dataset.i, 1); pintarLista(); actualizar(); }
  });
  $('#anadir')?.addEventListener('click', () => { lista.push({ nombre: 'Pieza', n: 1, l: 600, a: 400, cantos: [1, 0, 0, 0] }); pintarLista(); actualizar(); });

  // ---- render ----
  let ultimo = null;
  function actualizar() {
    const cfg = leer();
    visibilidad(cfg.tipo);
    const res = despiezar(cfg);
    const pre = presupuestar(cfg, res);
    const opt = optimizar(res);
    ultimo = { cfg, res, pre, opt };

    // dibujo
    const svg = $('#dibujo');
    if (cfg.tipo === 'piezas') { svg.hidden = true; $('#sin-dibujo').hidden = false; }
    else { svg.hidden = false; $('#sin-dibujo').hidden = true; D.mueble(svg, cfg, res, { sinFrentes: $('#sinFrentes').checked }); }
    $('#verFrentes').hidden = !['armario', 'cajonera'].includes(cfg.tipo);

    // avisos
    $('#avisos').innerHTML = res.avisos.map((a) => `<li>${a}</li>`).join('');
    $('#avisos').hidden = !res.avisos.length;

    // precio
    $$('.js-total').forEach((el) => { el.textContent = eur(pre.total); });
    $('#base').textContent = `${eur(pre.base)} + ${eur(pre.iva)} de IVA`;
    $('#desglose').innerHTML = pre.lineas.map((l) => `<tr><th scope="row">${l.concepto}<small>${l.detalle}</small></th><td class="num">${eur(l.eur)}</td></tr>`).join('');
    const titulo = cfg.tipo === 'piezas' ? `${pre.nPiezas} piezas a medida` : `${$('input[name=tipo]:checked').dataset.nombre} de ${cfg.ancho} × ${cfg.alto} × ${cfg.fondo} mm`;
    $$('.js-titulo').forEach((el) => { el.textContent = titulo; });
    $('#resumen-mat').textContent = `${MATERIALES[cfg.material].nombre} ${MATERIALES[cfg.material].e} mm · ${CANTOS[cfg.canto].nombre}`;

    // taller: tabla
    $('#despiece tbody').innerHTML = res.piezas.map((p) => {
      const mat = p.mat === 'trasera' ? 'DM blanco' : MATERIALES[p.mat].nombre;
      return `<tr data-ref="${p.ref}"><td>${p.ref}</td><td>${p.nombre}</td><td class="num">${p.n}</td><td class="num">${p.l}</td><td class="num">${p.a}</td><td class="num">${p.e}</td><td>${mat}</td><td>${cantoMini(p.cantos)}</td><td>${p.mec.join('<br>') || '—'}</td></tr>`;
    }).join('');
    $('#t-piezas').textContent = pre.nPiezas;
    $('#t-canto').textContent = pre.mlCanto.toFixed(1).replace('.', ',') + ' m';
    $('#t-tableros').textContent = opt.reduce((s, g) => s + g.tableros.length, 0);
    D.tableros($('#tableros'), opt);
    // etiquetas de pieza
    $('#etiquetas').innerHTML = res.piezas.map((p) => `<div class="etiqueta et-pieza"><b>JURADO OLMO · ${p.ref}</b><span>${p.nombre} × ${p.n}</span><span class="num">${p.l} × ${p.a} × ${p.e} mm</span>${cantoMini(p.cantos, true)}<span class="barra"></span></div>`).join('');

    // estado en la URL (compartir el diseño)
    const q = new URLSearchParams();
    ['tipo', 'ancho', 'alto', 'fondo', 'baldas', 'divisiones', 'puertas', 'cajones', 'material', 'canto', 'trasera', 'entrega', 'montaje'].forEach((k) => q.set(k, cfg[k]));
    q.set('base', form.base.value);
    if (cfg.tipo === 'piezas') q.set('lista', JSON.stringify(lista));
    history.replaceState(null, '', '?' + q.toString());
  }

  function cantoMini(c, grande) {
    // rectángulo con el canto marcado en los lados que lo llevan (L1 abajo, L2 arriba, A1 izq., A2 der.)
    const s = grande ? 'cm g' : 'cm';
    const lado = (v) => v ? '4px solid #8e3336' : '1px dashed #B9AD9C';
    return `<span class="${s}" role="img" aria-label="Cantos: ${['L1', 'L2', 'A1', 'A2'].filter((_, i) => c[i]).join(', ') || 'ninguno'}"><i style="border-bottom:${lado(c[0])};border-top:${lado(c[1])};border-left:${lado(c[2])};border-right:${lado(c[3])}"></i></span>`;
  }

  // ---- eventos ----
  form.addEventListener('input', (e) => {
    const t = e.target;
    if (t.type === 'range') { form.elements[t.dataset.par].value = t.value; }
    else if (t.type === 'number' && t.name) { const r = $(`input[type=range][data-par="${t.name}"]`); if (r) r.value = t.value; }
    if (t.name === 'tipo') { aplicarPlantilla(t.value); if (t.value === 'piezas') pintarLista(); }
    actualizar();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  $('#sinFrentes').addEventListener('change', actualizar);

  $$('[role=tab]').forEach((tab) => tab.addEventListener('click', () => {
    $$('[role=tab]').forEach((t) => t.setAttribute('aria-selected', t === tab));
    $$('[role=tabpanel]').forEach((p) => { p.hidden = p.id !== tab.getAttribute('aria-controls'); });
  }));

  $('#csv').addEventListener('click', () => {
    const blob = new Blob(['﻿' + csv(ultimo.cfg, ultimo.res)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `despiece-jurado-olmo-${ultimo.cfg.tipo}-${ultimo.cfg.ancho}x${ultimo.cfg.alto}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $('#imprimir').addEventListener('click', () => window.print());

  $('#pedir').addEventListener('click', () => {
    const { cfg, res, pre } = ultimo;
    const lineas = [
      'Hola, quiero presupuesto en firme de este diseño:', '',
      $('.js-titulo').textContent, $('#resumen-mat').textContent,
      `Precio orientativo de la web: ${eur(pre.total)} IVA incluido`, '', 'Despiece:',
      ...res.piezas.map((p) => `${p.ref} ${p.nombre} × ${p.n}: ${p.l} × ${p.a} × ${p.e} mm`),
      '', `Diseño: ${location.href}`,
    ];
    location.href = `mailto:maderas@juradoolmo.es?subject=${encodeURIComponent('Presupuesto: ' + $('.js-titulo').textContent)}&body=${encodeURIComponent(lineas.join('\n'))}`;
  });
  $('#copiar').addEventListener('click', async (e) => {
    try { await navigator.clipboard.writeText(location.href); e.target.textContent = 'Enlace copiado'; } catch { e.target.textContent = 'Copia la dirección de arriba'; }
    setTimeout(() => { e.target.textContent = 'Copiar enlace del diseño'; }, 2500);
  });

  // resaltar pieza al pasar por la tabla
  $('#despiece').addEventListener('mouseover', (e) => {
    const tr = e.target.closest('tr[data-ref]'); $$('.pz.on, [data-ref].on').forEach((x) => x.classList.remove('on'));
    if (tr) $$(`#dibujo [data-ref="${tr.dataset.ref}"], #tableros [data-ref="${tr.dataset.ref}"]`).forEach((x) => x.classList.add('on'));
  });

  // ---- arranque: estado desde la URL ----
  const q = new URLSearchParams(location.search);
  if (q.has('tipo')) {
    form.tipo.value = q.get('tipo');
    if (q.get('lista')) { try { lista = JSON.parse(q.get('lista')); } catch { /* lista por defecto */ } }
    ['ancho', 'alto', 'fondo', 'baldas', 'divisiones', 'puertas', 'cajones', 'material', 'canto', 'trasera', 'entrega', 'montaje', 'base'].forEach((k) => {
      if (q.has(k) && form.elements[k]) form.elements[k].value = q.get(k);
      const r = $(`input[type=range][data-par="${k}"]`); if (r && q.has(k)) r.value = q.get(k);
    });
  }
  pintarLista();
  actualizar();
  // precio fijo en móvil cuando el resumen sale de pantalla
  const barra = $('#barra-precio'), caja = $('#caja-precio');
  if (barra && caja && 'IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => barra.classList.toggle('ver', !en.isIntersecting && en.boundingClientRect.top > 0)).observe(caja);
  }
})();
