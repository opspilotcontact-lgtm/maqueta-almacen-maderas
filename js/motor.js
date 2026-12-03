/* Jurado Olmo · motor del configurador (sin dependencias)
   mueble → piezas (despiece) → precio → tableros (nesting) → CSV de taller.
   Unidades: mm. TARIFA DE EJEMPLO: no son precios de Jurado Olmo. */
(function (global) {
  'use strict';

  const TABLERO = { largo: 2440, ancho: 1220, sanea: 10, sierra: 4 };

  // €/m² de ejemplo (a sustituir por su tarifa). veta:true = no se gira en el nesting
  const MATERIALES = {
    'mel-blanco-16': { nombre: 'Melamina blanca', e: 16, eur: 9.5, veta: false, color: '#F3F1EC', lado: '#DAD6CE', canto: 'pvc' },
    'mel-blanco-19': { nombre: 'Melamina blanca', e: 19, eur: 11.2, veta: false, color: '#F3F1EC', lado: '#DAD6CE', canto: 'pvc' },
    'mel-roble-19':  { nombre: 'Melamina roble natural', e: 19, eur: 13.9, veta: true, color: '#C9A47A', lado: '#A9845C', canto: 'pvc' },
    'mel-grafito-19':{ nombre: 'Melamina grafito', e: 19, eur: 13.9, veta: false, color: '#5A5856', lado: '#444240', canto: 'pvc' },
    'ply-abedul-18': { nombre: 'Contrachapado abedul', e: 18, eur: 38, veta: true, color: '#E6D1A8', lado: '#CDB283', canto: 'visto' },
    'dm-19':         { nombre: 'DM crudo (para lacar)', e: 19, eur: 12.4, veta: false, color: '#B79A76', lado: '#9F8261', canto: 'ninguno' },
    'pino-18':       { nombre: 'Pino alistonado', e: 18, eur: 26, veta: true, color: '#E5C38D', lado: '#C9A46B', canto: 'ninguno' },
  };
  const TRASERA = { nombre: 'DM blanco', e: 3, eur: 4.2, veta: false, color: '#EDEAE4', lado: '#D9D4CB' };

  const CANTOS = {
    'pvc-04': { nombre: 'PVC 0,4 mm', eur: 0.55 },
    'pvc-1':  { nombre: 'PVC 1 mm', eur: 0.85 },
    'pvc-2':  { nombre: 'PVC 2 mm', eur: 1.35 },
    'chapa':  { nombre: 'Chapa natural', eur: 1.25 },
    'no':     { nombre: 'Sin canto', eur: 0 },
  };

  const TARIFA = {
    corte: 0.9,          // € por pieza
    canteadoMl: 0.5,     // € por metro lineal de canteado (mano de obra)
    mecanizado: 0.6,     // € por taladro / cazoleta CNC
    bisagra: 2.1, guia: 9.5, tirador: 3.4, pata: 1.3, union: 0.35,
    merma: 0.12,         // sobre m² de piezas (antes de optimizar)
    montaje: { fijo: 30, pieza: 2.5 },
    entrega: { recoger: 0, pedroches: 15, cordoba: 35 },
    iva: 0.21,
  };

  const LIMITES = {
    ancho: [300, 2400], alto: [300, 2400], fondo: [200, 650],
    balda: { 16: 700, 18: 850, 19: 850 },   // luz recomendada sin combar (mm)
  };

  const r1 = (n) => Math.round(n * 100) / 100;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- 1 · despiece ---------- */
  // pieza: {nombre, n, l (largo, sentido de veta), a (ancho), e, mat, cantos:[L1,L2,A1,A2], mec:[], pos:[{x,y,z,w,h,d}]}
  function despiezar(cfg) {
    const m = MATERIALES[cfg.material];
    const e = m.e;
    const W = clamp(cfg.ancho, ...LIMITES.ancho), H = clamp(cfg.alto, ...LIMITES.alto), D = clamp(cfg.fondo, ...LIMITES.fondo);
    const zocalo = cfg.zocalo ? 70 : 0;
    const traseraEncastrada = cfg.trasera === 'dm3';
    const retr = traseraEncastrada ? 10 : 0;            // galce de la trasera
    const piezas = [];
    const avisos = [];
    const cf = cfg.canto === 'no' ? 0 : 1;               // ¿hay canto?
    const todos = cfg.cantoTodos;
    const add = (p) => piezas.push(Object.assign({ mec: [], pos: [], mat: cfg.material, e }, p));

    if (cfg.tipo === 'piezas') {
      (cfg.lista || []).forEach((p, i) => {
        if (!p.l || !p.a) return;
        add({ nombre: p.nombre || `Pieza ${i + 1}`, n: p.n || 1, l: p.l, a: p.a, cantos: p.cantos || [0, 0, 0, 0] });
      });
    } else {
      const altoCuerpo = H - zocalo;
      const interiorW = W - 2 * e;
      const fondoInt = D - retr;
      // costados (veta en vertical)
      add({ nombre: 'Costado', n: 2, l: H, a: D, cantos: [cf, todos ? cf : 0, todos ? cf : 0, todos ? cf : 0],
        mec: cfg.baldas > 0 ? [`Agujeros sistema 32 para ${cfg.baldas} balda${cfg.baldas > 1 ? 's' : ''}`] : [],
        pos: [{ x: 0, y: 0, z: 0, w: e, h: H, d: D }, { x: W - e, y: 0, z: 0, w: e, h: H, d: D }] });
      add({ nombre: 'Techo', n: 1, l: interiorW, a: D, cantos: [cf, 0, 0, 0], pos: [{ x: e, y: H - e, z: 0, w: interiorW, h: e, d: D }] });
      add({ nombre: 'Suelo', n: 1, l: interiorW, a: D, cantos: [cf, 0, 0, 0], pos: [{ x: e, y: zocalo, z: 0, w: interiorW, h: e, d: D }] });
      if (zocalo) add({ nombre: 'Zócalo', n: 1, l: interiorW, a: zocalo, cantos: [0, 0, 0, 0], pos: [{ x: e, y: 0, z: 20, w: interiorW, h: zocalo, d: e }] });

      // divisiones verticales (reparten el ancho)
      const div = clamp(cfg.divisiones | 0, 0, 3);
      const huecos = div + 1;
      const luz = (interiorW - div * e) / huecos;
      const altoInt = altoCuerpo - 2 * e;
      if (div) {
        const pos = [];
        for (let i = 1; i <= div; i++) pos.push({ x: e + i * luz + (i - 1) * e, y: zocalo + e, z: 0, w: e, h: altoInt, d: fondoInt });
        add({ nombre: 'División', n: div, l: altoInt, a: fondoInt, cantos: [cf, 0, 0, 0], pos });
      }
      const maxLuz = LIMITES.balda[e] || 850;
      if (luz > maxLuz && (cfg.baldas > 0 || cfg.tipo === 'estanteria')) {
        avisos.push(`Cada hueco mide ${Math.round(luz)} mm de luz: una balda de ${e} mm puede combarse con peso por encima de ${maxLuz} mm. Te proponemos ${Math.ceil(interiorW / maxLuz) - 1} división${Math.ceil(interiorW / maxLuz) - 1 > 1 ? 'es' : ''} o subir a 25 mm.`);
      }

      // cajones (solo cajonera): frentes + cajas
      if (cfg.tipo === 'cajonera') {
        const nc = clamp(cfg.cajones | 0, 1, 6);
        const hFrente = (altoCuerpo - 3 * (nc + 1)) / nc;
        const hCaja = Math.max(60, Math.round(hFrente - 40));
        const fondoCaja = Math.floor((fondoInt - 20) / 50) * 50; // guías de 50 en 50
        const anchoCaja = interiorW - 26;                        // guías de 13 mm por lado
        const posF = [], posC = [];
        for (let i = 0; i < nc; i++) {
          const y = zocalo + 3 + i * (hFrente + 3);
          posF.push({ x: 2, y, z: -e, w: W - 4, h: hFrente, d: e });
          posC.push({ x: e + 13, y: y + 15, z: 10, w: anchoCaja, h: hCaja, d: fondoCaja });
        }
        add({ nombre: 'Frente de cajón', n: nc, l: W - 4, a: Math.round(hFrente), cantos: [cf, cf, cf, cf], mec: ['Taladro de tirador'], pos: posF, frente: true });
        add({ nombre: 'Lateral de cajón', n: nc * 2, l: fondoCaja, a: hCaja, e: 16, mat: 'mel-blanco-16', cantos: [1, 0, 0, 0], caja: true });
        add({ nombre: 'Frontal y trasera de caja', n: nc * 2, l: anchoCaja - 32, a: hCaja, e: 16, mat: 'mel-blanco-16', cantos: [1, 0, 0, 0], caja: true, pos: posC });
        add({ nombre: 'Fondo de cajón', n: nc, l: anchoCaja - 20, a: fondoCaja - 10, e: 3, mat: 'trasera', cantos: [0, 0, 0, 0], caja: true });
        piezas.herrajes = { guias: nc, tiradores: nc };
      } else {
        // baldas en cada hueco
        const nb = clamp(cfg.baldas | 0, 0, 8);
        if (nb) {
          const pos = [];
          for (let h = 0; h < huecos; h++) {
            const x0 = e + h * (luz + e);
            for (let i = 1; i <= nb; i++) pos.push({ x: x0, y: zocalo + e + (altoInt / (nb + 1)) * i - e / 2, z: 20, w: luz - 2, h: e, d: fondoInt - 20 });
          }
          add({ nombre: 'Balda', n: nb * huecos, l: Math.round(luz - 2), a: fondoInt - 20, cantos: [cf, 0, 0, 0], pos });
        }
        // puertas (armario)
        if (cfg.tipo === 'armario') {
          const np = cfg.puertas === 'auto' ? (W <= 600 ? 1 : W <= 1200 ? 2 : 2 * huecos) : +cfg.puertas;
          if (np > 0) {
            const hp = altoCuerpo - 4, wp = (W - 3 * (np + 1)) / np;
            const pos = [];
            for (let i = 0; i < np; i++) pos.push({ x: 3 + i * (wp + 3), y: zocalo + 2, z: -e, w: wp, h: hp, d: e });
            const bis = hp <= 900 ? 2 : hp <= 1600 ? 3 : hp <= 2000 ? 4 : 5;
            add({ nombre: 'Puerta', n: np, l: Math.round(hp), a: Math.round(wp), cantos: [cf, cf, cf, cf], mec: [`${bis} cazoletas Ø35 por puerta`, 'Taladro de tirador'], pos, frente: true });
            piezas.herrajes = { bisagras: np * bis, tiradores: np };
            if (hp > 2200) avisos.push('Una puerta de más de 2,2 m tiende a alabearse: mejor partirla en dos o meter un perfil antialabeo.');
            if (wp > 600) avisos.push(`Cada puerta mide ${Math.round(wp)} mm de ancho: por encima de 600 mm conviene una más.`);
          }
        }
      }
      // trasera
      if (cfg.trasera === 'dm3') {
        add({ nombre: 'Trasera', n: 1, l: H - zocalo - 2 * e + 16, a: W - 2 * e + 16, e: 3, mat: 'trasera', cantos: [0, 0, 0, 0],
          pos: [{ x: e - 8, y: zocalo + e - 8, z: D - retr, w: W - 2 * e + 16, h: H - zocalo - 2 * e + 16, d: 3 }] });
      }
      piezas.herrajes = Object.assign({ patas: zocalo ? 0 : (cfg.patas ? 4 : 0) }, piezas.herrajes || {});
    }

    // validar contra el tablero
    piezas.forEach((p) => {
      const mat = p.mat === 'trasera' ? TRASERA : MATERIALES[p.mat];
      const maxL = TABLERO.largo - 2 * TABLERO.sanea, maxA = TABLERO.ancho - 2 * TABLERO.sanea;
      const cabe = (p.l <= maxL && p.a <= maxA) || (!mat.veta && p.a <= maxL && p.l <= maxA);
      if (!cabe) avisos.push(`«${p.nombre}» (${p.l} × ${p.a}) no sale de un tablero de ${TABLERO.largo} × ${TABLERO.ancho}: hay que partirla o unirla.`);
    });
    piezas.forEach((p, i) => { p.ref = 'P' + String(i + 1).padStart(2, '0'); });
    return { piezas, avisos, dims: { W, H, D } };
  }

  /* ---------- 2 · precio ---------- */
  function presupuestar(cfg, res) {
    const lineas = [];
    const porMat = {};
    let mlCanto = 0, nPiezas = 0, nMec = 0, uniones = 0;
    res.piezas.forEach((p) => {
      const area = (p.l * p.a * p.n) / 1e6;
      porMat[p.mat] = (porMat[p.mat] || 0) + area;
      const [L1, L2, A1, A2] = p.cantos;
      mlCanto += ((L1 + L2) * p.l + (A1 + A2) * p.a) * p.n / 1000;
      nPiezas += p.n;
      p.mec.forEach((txt) => {
        const m = txt.match(/^(\d+) cazoletas/); nMec += (m ? +m[1] : (txt.startsWith('Agujeros') ? 10 : 1)) * p.n;
      });
      if (!p.frente && !p.caja && p.nombre !== 'Trasera') uniones += p.n * 4;
    });
    Object.entries(porMat).forEach(([k, m2]) => {
      const mat = k === 'trasera' ? TRASERA : MATERIALES[k];
      const m2c = m2 * (1 + TARIFA.merma);
      lineas.push({ concepto: `${mat.nombre} ${mat.e} mm`, detalle: `${m2c.toFixed(2).replace('.', ',')} m² con merma`, eur: r1(m2c * mat.eur) });
    });
    const canto = CANTOS[cfg.canto] || CANTOS.no;
    if (mlCanto > 0 && canto.eur > 0) lineas.push({ concepto: `Canto ${canto.nombre} y canteado`, detalle: `${mlCanto.toFixed(1).replace('.', ',')} m lineales`, eur: r1(mlCanto * (canto.eur + TARIFA.canteadoMl)) });
    lineas.push({ concepto: 'Corte en seccionadora', detalle: `${nPiezas} piezas`, eur: r1(nPiezas * TARIFA.corte) });
    if (nMec) lineas.push({ concepto: 'Mecanizado CNC', detalle: `${nMec} taladros y cazoletas`, eur: r1(nMec * TARIFA.mecanizado) });
    const h = res.piezas.herrajes || {};
    let herr = 0; const hd = [];
    if (h.bisagras) { herr += h.bisagras * TARIFA.bisagra; hd.push(`${h.bisagras} bisagras`); }
    if (h.guias) { herr += h.guias * TARIFA.guia; hd.push(`${h.guias} pares de guías`); }
    if (h.tiradores) { herr += h.tiradores * TARIFA.tirador; hd.push(`${h.tiradores} tiradores`); }
    if (h.patas) { herr += h.patas * TARIFA.pata; hd.push(`${h.patas} patas`); }
    if (uniones) { herr += uniones * TARIFA.union; hd.push(`${uniones} uniones`); }
    if (herr) lineas.push({ concepto: 'Herrajes y tornillería', detalle: hd.join(' · '), eur: r1(herr) });
    if (cfg.montaje === 'montado') lineas.push({ concepto: 'Montaje en taller', detalle: 'listo para colocar', eur: r1(TARIFA.montaje.fijo + nPiezas * TARIFA.montaje.pieza) });
    const ent = TARIFA.entrega[cfg.entrega] || 0;
    if (ent) lineas.push({ concepto: 'Reparto', detalle: cfg.entrega === 'cordoba' ? 'Córdoba capital' : 'Pozoblanco y Los Pedroches', eur: ent });
    const base = r1(lineas.reduce((s, l) => s + l.eur, 0));
    const iva = r1(base * TARIFA.iva);
    return { lineas, base, iva, total: r1(base + iva), mlCanto, nPiezas };
  }

  /* ---------- 3 · nesting (guillotina por franjas, con sierra y saneado) ---------- */
  function optimizar(res) {
    const grupos = {};
    res.piezas.forEach((p) => {
      for (let i = 0; i < p.n; i++) (grupos[p.mat] = grupos[p.mat] || []).push({ ref: p.ref, l: p.l, a: p.a, nombre: p.nombre });
    });
    const S = TABLERO.sierra, U = TABLERO.largo - 2 * TABLERO.sanea, V = TABLERO.ancho - 2 * TABLERO.sanea;
    const salida = [];
    Object.entries(grupos).forEach(([k, lista]) => {
      const mat = k === 'trasera' ? TRASERA : MATERIALES[k];
      // orientar: largo de la pieza a lo largo del tablero; sin veta, la mejor orientación
      const base = lista.map((it) => {
        let L = it.l, A = it.a, girada = false;
        if (!mat.veta && (A > L) && A <= U) { [L, A] = [A, L]; girada = true; }
        if (L > U && !mat.veta && L <= V) { [L, A] = [A, L]; girada = !girada; }
        return Object.assign({}, it, { L, A, girada });
      });
      const ordenes = [
        (a, b) => b.A - a.A || b.L - a.L,
        (a, b) => b.L - a.L || b.A - a.A,
        (a, b) => b.L * b.A - a.L * a.A,
      ];
      let mejor = null;
      ordenes.forEach((cmp) => {
        const items = base.map((it) => Object.assign({}, it)).sort(cmp);
        const tabs = colocar(items);
        const libre = tabs.length ? Math.min(...tabs.map((t) => t.altoUsado)) : 0;
        if (!mejor || tabs.length < mejor.tabs.length || (tabs.length === mejor.tabs.length && libre < mejor.libre)) mejor = { tabs, items, libre };
      });
      const { tabs: tableros, items } = mejor;
      const areaP = items.filter((i) => !i.noCabe).reduce((s, i) => s + i.L * i.A, 0);
      const aprov = tableros.length ? areaP / (tableros.length * TABLERO.largo * TABLERO.ancho) : 0;
      salida.push({ mat: k, nombre: `${mat.nombre} ${mat.e} mm`, veta: mat.veta, color: mat.color, tableros, aprov });
    });
    return salida;

    function colocar(items) {
      const tableros = [];
      items.forEach((it) => {
        if (it.L > U || it.A > V) { it.noCabe = true; return; }
        let hecho = false;
        for (const t of tableros) {
          for (const f of t.franjas) {
            if (it.A <= f.alto && f.usado + it.L <= U) { it.x = f.usado; it.y = f.y; f.usado += it.L + S; t.piezas.push(it); hecho = true; break; }
          }
          if (hecho) break;
          if (t.altoUsado + it.A <= V) {
            const f = { y: t.altoUsado, alto: it.A, usado: it.L + S };
            it.x = 0; it.y = f.y; t.franjas.push(f); t.altoUsado += it.A + S; t.piezas.push(it); hecho = true; break;
          }
        }
        if (!hecho) {
          const t = { franjas: [{ y: 0, alto: it.A, usado: it.L + S }], altoUsado: it.A + S, piezas: [] };
          it.x = 0; it.y = 0; t.piezas.push(it); tableros.push(t);
        }
      });
      return tableros;
    }
  }

  /* ---------- 4 · CSV de taller (separador ; para Excel en español) ---------- */
  function csv(cfg, res) {
    const cab = ['Ref', 'Pieza', 'Cantidad', 'Largo', 'Ancho', 'Espesor', 'Material', 'Veta', 'Canto L1', 'Canto L2', 'Canto A1', 'Canto A2', 'Tipo de canto', 'Mecanizados'];
    const canto = CANTOS[cfg.canto] || CANTOS.no;
    const filas = res.piezas.map((p) => {
      const mat = p.mat === 'trasera' ? TRASERA : MATERIALES[p.mat];
      return [p.ref, p.nombre, p.n, p.l, p.a, p.e, mat.nombre, mat.veta ? 'Sí, al largo' : 'No', ...p.cantos.map((c) => (c ? 1 : 0)), p.cantos.some(Boolean) ? canto.nombre : '', p.mec.join(' | ')];
    });
    return [cab, ...filas].map((f) => f.map((c) => {
      const s = String(c); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(';')).join('\r\n');
  }

  const eur = (n) => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });

  global.JOMotor = { MATERIALES, CANTOS, TARIFA, TABLERO, LIMITES, TRASERA, despiezar, presupuestar, optimizar, csv, eur };
})(window);
