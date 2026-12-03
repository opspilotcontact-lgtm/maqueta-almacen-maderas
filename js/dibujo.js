/* Jurado Olmo · dibujo del mueble (perspectiva caballera con cotas) y de los tableros optimizados */
(function (global) {
  'use strict';
  const M = () => global.JOMotor;
  const NS = 'http://www.w3.org/2000/svg';
  const K = 0.45, ANG = Math.PI / 5;           // fondo reducido y ángulo de la caballera
  const kx = K * Math.cos(ANG), ky = K * Math.sin(ANG);
  const P = (x, y, z) => [x + z * kx, -y - z * ky];
  const pts = (arr) => arr.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function aclarar(hex, f) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    r = Math.round(r + (255 - r) * f); g = Math.round(g + (255 - g) * f); b = Math.round(b + (255 - b) * f);
    return `rgb(${r},${g},${b})`;
  }

  // ¿A se pinta antes que B? (A detrás, a la izquierda o debajo)
  function antes(a, b) {
    if (a.z >= b.z + b.d - 0.01) return true;
    if (b.z >= a.z + a.d - 0.01) return false;
    if (a.x + a.w <= b.x + 0.01) return true;
    if (b.x + b.w <= a.x + 0.01) return false;
    if (a.y + a.h <= b.y + 0.01) return true;
    if (b.y + b.h <= a.y + 0.01) return false;
    return false;
  }
  function ordenar(cajas) {
    const n = cajas.length, deg = new Array(n).fill(0), ady = cajas.map(() => []);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && antes(cajas[i], cajas[j])) { ady[i].push(j); deg[j]++; }
    const cola = [], out = [];
    deg.forEach((d, i) => { if (!d) cola.push(i); });
    while (cola.length) { const i = cola.shift(); out.push(cajas[i]); ady[i].forEach((j) => { if (--deg[j] === 0) cola.push(j); }); }
    if (out.length < n) cajas.forEach((c) => { if (!out.includes(c)) out.push(c); });
    return out;
  }

  function mueble(svg, cfg, res, opts = {}) {
    const { MATERIALES, TRASERA } = M();
    const cajas = [];
    res.piezas.forEach((p) => {
      if (opts.sinFrentes && p.frente) return;
      const mat = p.mat === 'trasera' ? TRASERA : MATERIALES[p.mat];
      p.pos.forEach((q) => cajas.push(Object.assign({ ref: p.ref, nombre: p.nombre, mat, frente: p.frente }, q)));
    });
    const { W, H, D } = res.dims;
    const orden = ordenar(cajas);
    let g = '';
    orden.forEach((c) => {
      const { x, y, z, w, h, d, mat } = c;
      const f = [P(x, y, z), P(x + w, y, z), P(x + w, y + h, z), P(x, y + h, z)];
      const t = [P(x, y + h, z), P(x + w, y + h, z), P(x + w, y + h, z + d), P(x, y + h, z + d)];
      const r = [P(x + w, y, z), P(x + w, y, z + d), P(x + w, y + h, z + d), P(x + w, y + h, z)];
      const tono = c.frente ? mat.color : mat.color;
      g += `<g class="pz" data-ref="${c.ref}"><title>${esc(c.ref + ' · ' + c.nombre)}</title>` +
        `<polygon points="${pts(r)}" fill="${mat.lado}"/>` +
        `<polygon points="${pts(t)}" fill="${aclarar(tono, 0.28)}"/>` +
        `<polygon points="${pts(f)}" fill="${tono}"/></g>`;
      if (c.frente && w > 60 && h > 60) {
        // tirador
        const tx = x + w / 2, ty = y + h - Math.min(60, h * 0.15);
        const a = P(tx - 40, ty, z), b = P(tx + 40, ty, z);
        g += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#3a2a22" stroke-width="${Math.max(6, W / 160)}" stroke-linecap="round"/>`;
      }
    });
    // cotas
    const sw = Math.max(2, W / 400), fs = Math.max(34, Math.min(W, H) / 16);
    const sep = fs * 1.3;
    const c1 = P(0, -sep, 0), c2 = P(W, -sep, 0);
    const v1 = P(-sep, 0, 0), v2 = P(-sep, H, 0);
    const d1 = P(W + sep * 0.6, 0, 0), d2 = P(W + sep * 0.6, 0, D);
    const cota = (a, b, txt, rot) => {
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      return `<g class="cota-svg"><line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke-width="${sw}"/>` +
        `<circle cx="${a[0]}" cy="${a[1]}" r="${sw * 2.4}"/><circle cx="${b[0]}" cy="${b[1]}" r="${sw * 2.4}"/>` +
        `<text x="${mx}" y="${my}" font-size="${fs}" transform="rotate(${rot} ${mx} ${my})" dy="${rot === -90 ? -fs * 0.35 : fs * 1.05}" text-anchor="middle">${txt}</text></g>`;
    };
    g += cota(c1, c2, `${W} mm`, 0) + cota(v1, v2, `${H} mm`, -90);
    const angD = -Math.atan2(ky, kx) * 180 / Math.PI;
    g += cota(d1, d2, `${D} mm`, angD);
    // encuadre
    const xs = [], ys = [];
    [[0, 0, 0], [W, 0, 0], [0, H, 0], [W, H, D], [0, H, D], [W, 0, D]].forEach((q) => { const p = P(...q); xs.push(p[0]); ys.push(p[1]); });
    const m = fs * 2.6;
    const minX = Math.min(...xs) - m, maxX = Math.max(...xs) + m, minY = Math.min(...ys) - m * 0.6, maxY = Math.max(...ys) + m * 0.9;
    svg.setAttribute('viewBox', `${minX.toFixed(0)} ${minY.toFixed(0)} ${(maxX - minX).toFixed(0)} ${(maxY - minY).toFixed(0)}`);
    svg.innerHTML = `<g stroke="#2a1d18" stroke-opacity=".55" stroke-width="${sw * 0.7}" stroke-linejoin="round">${g}</g>`;
  }

  function tableros(cont, opt) {
    const { TABLERO } = M();
    let html = '';
    opt.forEach((grupo) => {
      html += `<div class="grupo-tab"><h4>${esc(grupo.nombre)} <span>${grupo.tableros.length} tablero${grupo.tableros.length !== 1 ? 's' : ''} de ${TABLERO.largo} × ${TABLERO.ancho} · aprovechamiento ${Math.round(grupo.aprov * 100)} %${grupo.veta ? ' · veta respetada' : ''}</span></h4>`;
      grupo.tableros.forEach((t, i) => {
        let r = '';
        t.piezas.forEach((p) => {
          const x = p.x + TABLERO.sanea, y = p.y + TABLERO.sanea;
          const fs = Math.min(110, p.A * 0.5, p.L / 2.6);
          r += `<g data-ref="${p.ref}"><rect x="${x}" y="${y}" width="${p.L}" height="${p.A}" fill="${grupo.color}" stroke="#2a1d18" stroke-width="5"/>` +
            (fs > 30 ? `<text x="${x + p.L / 2}" y="${y + p.A / 2}" font-size="${fs}" text-anchor="middle" dominant-baseline="central">${p.ref}</text>` : '') + '</g>';
        });
        html += `<figure class="tab-svg"><svg viewBox="0 0 ${TABLERO.largo} ${TABLERO.ancho}" role="img" aria-label="Tablero ${i + 1}: ${t.piezas.length} piezas">` +
          `<rect width="${TABLERO.largo}" height="${TABLERO.ancho}" fill="#F7F2EA" stroke="#2a1d18" stroke-width="6"/>` +
          (grupo.veta ? `<g stroke="#2a1d18" stroke-opacity=".12" stroke-width="3">${Array.from({ length: 11 }, (_, k) => `<line x1="0" x2="${TABLERO.largo}" y1="${(k + 1) * 100}" y2="${(k + 1) * 100}"/>`).join('')}</g>` : '') +
          r + `</svg><figcaption>Tablero ${i + 1} · ${t.piezas.length} pieza${t.piezas.length !== 1 ? 's' : ''}</figcaption></figure>`;
      });
      html += '</div>';
    });
    cont.innerHTML = html;
  }

  global.JODibujo = { mueble, tableros };
})(window);
