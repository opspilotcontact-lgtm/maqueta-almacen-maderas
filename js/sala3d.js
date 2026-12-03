/* Jurado Olmo · la sala en 3D de la portada.
   Una estancia abierta como maqueta: cada pieza es una familia del almacén.
   Pasar por encima la ilumina, clic (o toque + «Entrar») lleva a su categoría. */
import * as THREE from 'three';

const host = document.querySelector('.sala3d');
const chips = [...document.querySelectorAll('.sala-indice a[data-cat]')];
if (host) iniciar();

function iniciar() {
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { host.classList.add('sin3d'); return; }

  const CATS = {};
  chips.forEach((a) => { CATS[a.dataset.cat] = { nombre: a.dataset.nombre || a.textContent.trim(), href: a.getAttribute('href'), chip: a }; });

  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  const objetivo = new THREE.Vector3(0, 0.85, 0);

  // ---------- luz
  scene.add(new THREE.HemisphereLight(0xfff3e4, 0x5a2a26, 1.15));
  const sol = new THREE.DirectionalLight(0xfff1dc, 2.6);
  sol.position.set(4.5, 8, 6);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02;
  scene.add(sol);
  const relleno = new THREE.DirectionalLight(0xffe2c8, 0.55);
  relleno.position.set(-3, 3, 6);
  scene.add(relleno);

  // ---------- texturas hechas a mano en canvas
  const rnd = (a, b) => a + Math.random() * (b - a);
  function lienzo(w, h, pintar, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    pintar(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    return t;
  }
  function vetas(c, x0, y0, w, h, oscuro, n, vertical) {
    c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
    for (let i = 0; i < n; i++) {
      const base = vertical ? x0 + Math.random() * w : y0 + Math.random() * h, ph = rnd(0, 6), amp = rnd(1.5, 7);
      c.strokeStyle = oscuro; c.globalAlpha = rnd(0.05, 0.2); c.lineWidth = rnd(0.6, 2.6); c.beginPath();
      const L = vertical ? h : w;
      for (let s = 0; s <= L; s += 6) {
        const d = base + Math.sin(s * 0.011 + ph) * amp + Math.sin(s * 0.037 + ph * 2) * amp * 0.3;
        if (vertical) (s ? c.lineTo(d, y0 + s) : c.moveTo(d, y0 + s)); else (s ? c.lineTo(x0 + s, d) : c.moveTo(x0 + s, d));
      }
      c.stroke();
    }
    c.restore(); c.globalAlpha = 1;
  }
  const madera = (base, oscuro, { vertical = false, n = 70, rep } = {}) =>
    lienzo(512, 512, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); vetas(c, 0, 0, w, h, oscuro, n, vertical); }, rep);
  const moteado = (base, motas) => lienzo(256, 256, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { c.fillStyle = motas[i % motas.length]; c.globalAlpha = rnd(0.25, 0.8); c.fillRect(rnd(0, w), rnd(0, h), rnd(1, 4), rnd(1, 3)); }
    c.globalAlpha = 1;
  });
  const capas = (colores) => lienzo(64, 64, (c, w, h) => {
    const n = colores.length; colores.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, (i * h) / n, w, h / n + 1); });
  });

  // tarima: lamas de roble desfasadas, sin costura al repetir
  const texTarima = lienzo(1024, 1024, (c, w, h) => {
    const filas = 8, fh = h / filas, tonos = ['#B98A5A', '#C49464', '#AE7F50', '#C99D6E', '#B4865A'];
    for (let r = 0; r < filas; r++) {
      let x = -rnd(0, w * 0.6);
      while (x < w) {
        const L = w * rnd(0.42, 0.75), col = tonos[(Math.random() * tonos.length) | 0];
        [-w, 0, w].forEach((dx) => {
          c.fillStyle = col; c.fillRect(x + dx, r * fh, L, fh);
          vetas(c, x + dx, r * fh, L, fh, '#5B3A1E', 9, false);
          c.fillStyle = 'rgba(70,40,20,.55)'; c.fillRect(x + dx, r * fh, 2, fh);
        });
        x += L;
      }
      c.fillStyle = 'rgba(70,40,20,.6)'; c.fillRect(0, r * fh, w, 2);
    }
  }, [4.2, 3.5]);

  const texPuerta = lienzo(256, 640, (c, w, h) => {
    c.fillStyle = '#C79A68'; c.fillRect(0, 0, w, h); vetas(c, 0, 0, w, h, '#6B4426', 46, true);
    [0.24, 0.5, 0.76].forEach((p) => {
      c.fillStyle = 'rgba(60,35,18,.55)'; c.fillRect(18, h * p, w - 36, 4);
      c.fillStyle = 'rgba(255,240,220,.35)'; c.fillRect(18, h * p + 4, w - 36, 2);
    });
  });
  const texNogal = madera('#6E4A33', '#2E1B10', { vertical: true, n: 90 });
  const texRoble = madera('#C9A274', '#7A5530', { n: 60 });
  const texAbedul = madera('#E8D5B0', '#A88A5C', { n: 40 });
  const texPino = madera('#E2C08E', '#A0763F', { n: 50 });
  const texHaya = madera('#D9B48A', '#8F6A42', { n: 40 });
  const texAglo = moteado('#C9A57A', ['#8C6B45', '#E8D2AE', '#A88457', '#6E5232']);
  const texHidro = moteado('#9DB08A', ['#6E8460', '#C8D6B6', '#8DA27A']);
  const texOSB = moteado('#C8A46E', ['#9B7742', '#E3C793', '#80602F']);
  const texContra = capas(['#E8D5B0', '#B79B6C', '#E3CDA4', '#AD9061', '#E8D5B0']);
  const texCuadro = lienzo(256, 320, (c, w, h) => {
    c.fillStyle = '#EFE6D8'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#8e3336'; c.fillRect(0, h * 0.55, w, h * 0.45);
    c.fillStyle = '#FFDB00'; c.beginPath(); c.arc(w * 0.62, h * 0.42, w * 0.2, 0, 7); c.fill();
    c.fillStyle = '#5F1C22'; c.fillRect(w * 0.12, h * 0.2, 10, h * 0.6);
  });

  // ---------- materiales
  const M = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.78, metalness: 0 }, o));
  const TEX = (map, o = {}) => M(0xffffff, Object.assign({ map }, o));
  const mPared = M(0xEFE8DE, { roughness: 0.95 }), mParedCorte = M(0xD9CDBD, { roughness: 0.95 });
  const mBlanco = M(0xF7F4EE, { roughness: 0.55 }), mMetal = M(0xC9CCD0, { metalness: 0.9, roughness: 0.28 });
  const mLaton = M(0xB8955A, { metalness: 0.85, roughness: 0.35 }), mNegro = M(0x1d1a19, { roughness: 0.4 });

  // ---------- piezas
  const grupos = {}, base = new THREE.Group(); scene.add(base);
  const grupo = (cat) => { if (!grupos[cat]) { const g = new THREE.Group(); g.userData.cat = cat; grupos[cat] = g; scene.add(g); } return grupos[cat]; };
  function caja(padre, w, h, d, mat, x, y, z, o = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z);
    if (o.ry) m.rotation.y = o.ry;
    m.castShadow = o.sombra !== false; m.receiveShadow = true;
    padre.add(m); return m;
  }
  function cil(padre, rt, rb, h, mat, x, y, z, o = {}) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg || 28), mat);
    m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz;
    m.castShadow = true; m.receiveShadow = true; padre.add(m); return m;
  }
  const A = 3.35, X0 = -3, X1 = 3, Z0 = -2.5, Z1 = 2.5;

  // la estancia: losa, paredes cortadas como maqueta
  caja(base, 6.24, 0.22, 5.24, M(0x3A2A26, { roughness: 0.9 }), 0, -0.22, 0, { sombra: false });
  const pAtras = caja(base, 6.24, A, 0.12, [mPared, mPared, mParedCorte, mPared, mPared, mPared], 0, 0, Z0 - 0.06);
  const pIzq = caja(base, 0.12, A, 5.12, [mPared, mPared, mParedCorte, mPared, mPared, mPared], X0 - 0.06, 0, 0.06);
  pAtras.castShadow = pIzq.castShadow = false;

  // suelos
  const gS = grupo('suelos');
  caja(gS, 6, 0.03, 5, [M(0x8a6a4a), M(0x8a6a4a), TEX(texTarima, { roughness: 0.6 }), M(0x8a6a4a), M(0x8a6a4a), M(0x8a6a4a)], 0, 0, 0, { sombra: false });

  // puerta de paso, sus herrajes y su moldura
  const px = -0.9, pw = 0.82, ph = 2.03, pz = Z0;
  const gP = grupo('puertas');
  caja(gP, pw, ph, 0.04, [M(0xB88B5B), M(0xB88B5B), M(0xB88B5B), M(0xB88B5B), TEX(texPuerta, { roughness: 0.55 }), M(0xB88B5B)], px, 0.03, pz + 0.03);
  const gH = grupo('herrajes');
  cil(gH, 0.03, 0.03, 0.014, mMetal, px + 0.33, 1.05, pz + 0.057, { rx: Math.PI / 2 });
  caja(gH, 0.14, 0.022, 0.024, mMetal, px + 0.27, 1.04, pz + 0.075);
  [0.32, 1.05, 1.78].forEach((y) => caja(gH, 0.028, 0.11, 0.018, mLaton, px - pw / 2 + 0.01, y, pz + 0.055));
  const gM = grupo('molduras');
  caja(gM, 0.075, ph + 0.075, 0.022, mBlanco, px - pw / 2 - 0.0375, 0.03, pz + 0.011);
  caja(gM, 0.075, ph + 0.075, 0.022, mBlanco, px + pw / 2 + 0.0375, 0.03, pz + 0.011);
  caja(gM, pw + 0.15, 0.075, 0.022, mBlanco, px, ph + 0.03, pz + 0.011);
  const zx = px - pw / 2 - 0.075, zx2 = px + pw / 2 + 0.075;
  caja(gM, zx - (-2.4), 0.09, 0.016, mBlanco, (zx + -2.4) / 2, 0.03, Z0 + 0.008);
  caja(gM, 1.0 - zx2, 0.09, 0.016, mBlanco, (zx2 + 1.0) / 2, 0.03, Z0 + 0.008);
  caja(gM, 0.016, 0.09, Z1 - (-0.3), mBlanco, X0 + 0.008, 0.03, (Z1 + -0.3) / 2);

  // cocina contra la pared izquierda
  const gC = grupo('cocinas');
  const kz0 = Z0, kz1 = -0.3, kf = X0 + 0.6, kl = kz1 - kz0, kzc = (kz0 + kz1) / 2;
  const mFrente = M(0xCFC6B6, { roughness: 0.6 });
  caja(gC, 0.56, 0.1, kl, mNegro, X0 + 0.26, 0.03, kzc);
  caja(gC, 0.58, 0.72, kl, mBlanco, X0 + 0.29, 0.13, kzc);
  const mods = 4, mw = kl / mods;
  for (let i = 0; i < mods; i++) {
    const zc = kz0 + mw * (i + 0.5);
    if (i === 1) {
      caja(gC, 0.02, 0.7, mw - 0.012, M(0x2a2a2c, { roughness: 0.12, metalness: 0.3 }), kf + 0.01, 0.14, zc);
      caja(gC, 0.03, 0.018, mw * 0.7, mMetal, kf + 0.035, 0.74, zc);
    } else {
      caja(gC, 0.02, 0.7, mw - 0.012, mFrente, kf + 0.01, 0.14, zc);
      caja(gC, 0.025, 0.014, mw * 0.5, mMetal, kf + 0.03, 0.76, zc);
    }
  }
  caja(gC, 0.64, 0.045, kl + 0.02, TEX(texRoble, { roughness: 0.5 }), X0 + 0.32, 0.85, kzc);
  caja(gC, 0.44, 0.008, 0.6, mNegro, X0 + 0.3, 0.895, kz0 + mw * 1.5);
  caja(gC, 0.34, 0.7, kl, mBlanco, X0 + 0.17, 1.48, kzc);
  for (let i = 0; i < mods; i++) caja(gC, 0.02, 0.68, mw - 0.012, mFrente, X0 + 0.35, 1.49, kz0 + mw * (i + 0.5));

  // armario de puertas correderas
  const gA = grupo('armarios');
  caja(gA, 1.95, 2.28, 0.6, mBlanco, 1.975, 0.03, Z0 + 0.3);
  const mNog = TEX(texNogal, { roughness: 0.5 });
  caja(gA, 0.99, 2.21, 0.022, mNog, 1.49, 0.065, Z0 + 0.615);
  caja(gA, 0.99, 2.21, 0.022, mNog, 2.46, 0.065, Z0 + 0.64);
  caja(gA, 0.014, 0.55, 0.014, mMetal, 1.93, 0.95, Z0 + 0.635);
  caja(gA, 0.014, 0.55, 0.014, mMetal, 2.02, 0.95, Z0 + 0.66);

  // decoración: cuadro y planta
  const gD = grupo('decoracion');
  caja(gD, 0.52, 0.64, 0.035, M(0x2A1D18), 0.3, 1.25, Z0 + 0.018);
  caja(gD, 0.44, 0.56, 0.006, TEX(texCuadro, { roughness: 0.9 }), 0.3, 1.29, Z0 + 0.038);
  cil(gD, 0.15, 0.11, 0.34, M(0xB5653F, { roughness: 0.85 }), 0.4, 0.2, Z0 + 0.32);
  const mHoja = M(0x4F6B45, { roughness: 0.8, flatShading: true });
  [[0, 0.52, 0, 0.2], [0.1, 0.68, 0.05, 0.16], [-0.09, 0.66, -0.03, 0.15], [0.02, 0.83, 0, 0.12]].forEach(([dx, y, dz, r]) => {
    const h = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mHoja); h.position.set(0.4 + dx, y, Z0 + 0.32 + dz); h.castShadow = true; gD.add(h);
  });

  // cubierta: un trozo de panel sándwich sobre la esquina, cortado para ver sus capas
  const gT = grupo('cubiertas');
  const tw = 1.0, td = 3.0, tx = X0 - 0.12 + tw / 2, tz = Z0 - 0.12 + td / 2;
  caja(gT, tw, 0.025, td, TEX(texPino), tx, A, tz);
  caja(gT, tw, 0.11, td, M(0x9ED6C9, { roughness: 0.9 }), tx, A + 0.025, tz);
  caja(gT, tw, 0.022, td, TEX(texOSB), tx, A + 0.135, tz);

  // tableros apilados en su palé
  const gB = grupo('tableros');
  const bx = 0.75, bz = 0.75, mPale = M(0xC9A77A, { roughness: 0.95 });
  [-0.33, 0, 0.33].forEach((dz) => caja(gB, 1.3, 0.08, 0.1, mPale, bx, 0.03, bz + dz));
  for (let i = 0; i < 7; i++) caja(gB, 0.12, 0.022, 0.8, mPale, bx - 0.6 + i * 0.2, 0.11, bz);
  const mt = (top, canto) => [canto, canto, top, top, canto, canto];
  const mAglo = TEX(texAglo), mHid = TEX(texHidro), mMDF = M(0xA8794C, { roughness: 0.8 }), mMelB = M(0xF4F1EA, { roughness: 0.4 });
  const mMelR = TEX(texRoble, { roughness: 0.45 }), mContraC = TEX(texContra), mAbe = TEX(texAbedul), mHay = TEX(texHaya);
  const pila = [[mt(mAglo, mAglo), 0.03], [mt(mHid, mHid), 0.03], [mt(mMDF, mMDF), 0.025], [mt(mMelB, mAglo), 0.03], [mt(mMelR, mAglo), 0.03],
    [mt(mAbe, mContraC), 0.03], [mt(mHay, mHay), 0.04], [mt(mMDF, mMDF), 0.025], [mt(mMelB, mAglo), 0.03], [mt(mMelR, mMelR), 0.03]];
  pila.push(...pila.map(([m, t]) => [m, t]));
  let y = 0.132;
  pila.forEach(([mat, t]) => { caja(gB, 1.26, t, 0.78, mat, bx + rnd(-0.025, 0.025), y, bz + rnd(-0.02, 0.02), { ry: rnd(-0.025, 0.025) }); y += t; });

  // banco de trabajo (sin categoría) con herramientas, ferretería y barnices
  const mHayaB = TEX(texHaya, { roughness: 0.6 }), wx = -1.6, wz = 1.3;
  caja(base, 1.4, 0.06, 0.7, mHayaB, wx, 0.82, wz);
  [[-0.64, -0.29], [0.64, -0.29], [-0.64, 0.29], [0.64, 0.29]].forEach(([dx, dz]) => caja(base, 0.07, 0.8, 0.07, mHayaB, wx + dx, 0.03, wz + dz));
  caja(base, 1.3, 0.03, 0.6, mHayaB, wx, 0.22, wz);
  const S = 1.5, top = 0.88;
  const gHe = grupo('herramientas');
  const tal = new THREE.Group(); tal.position.set(-2.05, top, 1.12); tal.scale.setScalar(S); gHe.add(tal);
  caja(tal, 0.11, 0.06, 0.09, mNegro, 0, 0, 0);
  caja(tal, 0.055, 0.15, 0.055, M(0x2F6E8E, { roughness: 0.5 }), 0.01, 0.06, 0);
  cil(tal, 0.045, 0.045, 0.2, M(0x2F6E8E, { roughness: 0.5 }), 0.05, 0.24, 0, { rz: Math.PI / 2 });
  cil(tal, 0.022, 0.026, 0.06, mNegro, 0.18, 0.24, 0, { rz: Math.PI / 2 });
  cil(tal, 0.005, 0.005, 0.1, mMetal, 0.26, 0.24, 0, { rz: Math.PI / 2 });
  const mar = new THREE.Group(); mar.position.set(-2.0, top, 1.5); mar.rotation.y = 0.5; mar.scale.setScalar(S); gHe.add(mar);
  cil(mar, 0.014, 0.016, 0.3, M(0xB07A45), 0, 0.016, 0, { rz: Math.PI / 2 });
  caja(mar, 0.035, 0.035, 0.11, mMetal, 0.16, 0, 0);
  const gF = grupo('ferreteria');
  const caj = new THREE.Group(); caj.position.set(-1.58, top, 1.32); caj.scale.setScalar(S); gF.add(caj);
  caja(caj, 0.32, 0.05, 0.22, M(0x3D4F63, { roughness: 0.5 }), 0, 0, 0);
  const piezas = [mLaton, mMetal, mLaton, mMetal, mMetal, mLaton];
  piezas.forEach((m, i) => caja(caj, 0.085, 0.02, 0.08, m, -0.1 + (i % 3) * 0.1, 0.045, -0.05 + Math.floor(i / 3) * 0.1));
  const gV = grupo('barnices');
  const lat = new THREE.Group(); lat.position.set(-1.12, top, 1.25); lat.scale.setScalar(S); gV.add(lat);
  [[0, 0, 0x8e3336], [0.17, 0.06, 0xFFDB00]].forEach(([dx, dz, c]) => {
    cil(lat, 0.07, 0.07, 0.15, mMetal, dx, 0.075, dz);
    cil(lat, 0.0715, 0.0715, 0.08, M(c, { roughness: 0.6 }), dx, 0.07, dz);
  });
  cil(lat, 0.032, 0.035, 0.14, M(0xF3F0EA, { roughness: 0.5 }), 0.06, 0.07, 0.15);
  cil(lat, 0.004, 0.016, 0.04, M(0xE0702A), 0.06, 0.16, 0.15);

  // maquinaria: una sierra de mesa
  const gQ = grupo('maquinaria');
  const sx = 2.15, sz = 1.55, mVerde = M(0x55655C, { roughness: 0.55 });
  caja(gQ, 0.58, 0.78, 0.58, mVerde, sx, 0.03, sz);
  caja(gQ, 1.05, 0.045, 0.8, M(0xA3A8AB, { metalness: 0.6, roughness: 0.35 }), sx, 0.81, sz);
  cil(gQ, 0.15, 0.15, 0.004, M(0xD7DADC, { metalness: 0.9, roughness: 0.2 }), sx, 0.86, sz, { rz: Math.PI / 2, seg: 40 });
  caja(gQ, 0.05, 0.07, 0.8, M(0xE5B800, { roughness: 0.5 }), sx + 0.33, 0.855, sz);
  caja(gQ, 0.12, 0.08, 0.04, M(0xC0392B), sx - 0.2, 0.6, sz + 0.3);

  // ---------- materiales propios por grupo, para iluminar cada familia sola
  const mallas = [];
  Object.values(grupos).forEach((g) => g.traverse((o) => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
    o.userData.cat = g.userData.cat; mallas.push(o);
  }));
  Object.entries(grupos).forEach(([cat, g]) => {
    const caja3 = new THREE.Box3().setFromObject(g);
    g.userData.ancla = new THREE.Vector3((caja3.min.x + caja3.max.x) / 2, caja3.max.y + 0.08, (caja3.min.z + caja3.max.z) / 2);
    g.userData.lift = 0; g.userData.caida = reducir ? 0 : 1;
  });

  // ---------- cámara, giro y foco
  let az = 0.45, azObj = 0.45, azBase = 0.45, pol = 1.2, radio = 9;
  let AZ = [0.2, 0.95];
  function colocarCamara() {
    camera.position.set(objetivo.x + radio * Math.sin(pol) * Math.sin(az), objetivo.y + radio * Math.cos(pol), objetivo.z + radio * Math.sin(pol) * Math.cos(az));
    camera.lookAt(objetivo);
  }
  function medir() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const asp = w / h, ancho = asp >= 1.15 && w >= 760;
    if (ancho) {
      // la casa es el fondo: encuadre frontal, la pared del fondo hace de rótulo
      azBase = 0.45; pol = 1.22; AZ = [0.2, 0.9];
      objetivo.set(0.3, 1.55, -0.2);
      const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      radio = Math.max(10, 5.5 / (tanH * asp));
    } else {
      azBase = 0.8; pol = 1.0; AZ = [0.35, 1.3];
      objetivo.set(0, 1.0, 0);
      radio = Math.min(26, 19 * 1.16 / asp);
    }
    if (abajo === null) { azObj = azBase; }
    muro(ancho);
    camera.updateProjectionMatrix(); pedir();
  }

  // ---------- el H1 pintado en la pared del fondo, como el rótulo de la nave.
  // Es una textura de la pared: le da la luz de la sala y los muebles la tapan como a un rótulo de verdad.
  // El <h1> real sigue en el HTML (Google, lectores de pantalla); solo se oculta a la vista mientras está pintado.
  const h1 = host.querySelector('.h1-muro');
  let cartel = null, enMuro = false;
  function pintarCartel(cv) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    g.clearRect(0, 0, W, H);
    const l1 = h1.childNodes[0].textContent.trim(), l2 = h1.querySelector('span').textContent.trim();
    try { g.fontStretch = 'condensed'; } catch (e) {}
    g.textBaseline = 'alphabetic';
    let t = 250; g.font = `800 ${t}px "Roboto Flex", sans-serif`;
    const ancho = Math.max(g.measureText(l1).width, g.measureText(l2).width * 0.78);
    t = Math.floor(t * (W * 0.98) / ancho); g.font = `800 ${t}px "Roboto Flex", sans-serif`;
    g.fillStyle = '#21171A'; g.fillText(l1, 4, t * 0.86);
    g.font = `700 ${Math.round(t * 0.78)}px "Roboto Flex", sans-serif`;
    g.fillStyle = '#8e3336'; g.fillText(l2, 6, t * 0.86 + t * 0.82);
  }
  function muro(on) {
    if (!h1 || on === enMuro) return;
    enMuro = on;
    if (on && !cartel) {
      const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 470;
      pintarCartel(cv);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const anchoM = 5.5, altoM = anchoM * cv.height / cv.width;
      cartel = new THREE.Mesh(new THREE.PlaneGeometry(anchoM, altoM),
        new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      cartel.position.set(0.05, A - 0.12 - altoM / 2, Z0 + 0.01);
      cartel.renderOrder = 1;
      scene.add(cartel);
      // repintar cuando llegue la letra de la marca
      if (document.fonts && document.fonts.load) {
        document.fonts.load('800 200px "Roboto Flex"').then(() => { pintarCartel(cv); tex.needsUpdate = true; pedir(); });
      }
    }
    if (cartel) cartel.visible = on;
    h1.classList.toggle('en-muro', on);
  }

  const rotulo = host.querySelector('.sala-rotulo');
  let activo = null, fijado = false;
  function marcar(cat, fijar = false) {
    if (activo === cat && !fijar) return;
    if (activo && grupos[activo]) pintarGrupo(activo, false);
    activo = cat && grupos[cat] ? cat : null; fijado = fijar && !!activo;
    chips.forEach((a) => a.classList.toggle('activa', a.dataset.cat === activo));
    if (activo) {
      pintarGrupo(activo, true);
      const c = CATS[activo];
      rotulo.innerHTML = `<a href="${c.href}" tabindex="-1"><b>${c.nombre}</b><span>Entrar →</span></a>`;
      rotulo.hidden = false; rotulo.classList.toggle('fijo', fijado);
    } else rotulo.hidden = true;
    canvas.style.cursor = activo ? 'pointer' : 'grab';
    pedir();
  }
  function pintarGrupo(cat, on) {
    grupos[cat].traverse((o) => {
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.emissive.set(on ? 0xffc21a : 0x000000); m.emissiveIntensity = on ? 0.22 : 0; });
    });
    grupos[cat].userData.liftObj = on ? 0.06 : 0;
  }

  const ray = new THREE.Raycaster(), p2 = new THREE.Vector2();
  function tocar(ev) {
    const r = canvas.getBoundingClientRect();
    p2.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(p2, camera);
    const hit = ray.intersectObjects(mallas, false)[0];
    return hit ? hit.object.userData.cat : null;
  }
  let abajo = null, movido = false, azIni = 0, quieto = 0;
  canvas.addEventListener('pointerdown', (e) => { abajo = e.clientX; azIni = azObj; movido = false; });
  addEventListener('pointerup', () => { abajo = null; });
  canvas.addEventListener('pointermove', (e) => {
    if (abajo !== null) {
      const dx = e.clientX - abajo;
      if (Math.abs(dx) > 6) movido = true;
      if (movido) { azObj = Math.min(AZ[1], Math.max(AZ[0], azIni - dx * 0.006)); quieto = performance.now(); pedir(); }
    }
    if (e.pointerType === 'mouse' && abajo === null) marcar(tocar(e));
  });
  canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !fijado) marcar(null); });
  canvas.addEventListener('click', (e) => {
    if (movido) return;
    const cat = tocar(e);
    if (!cat) { marcar(null); return; }
    if (e.pointerType === 'mouse' || (e.pointerType === undefined && matchMedia('(hover: hover)').matches)) location.href = CATS[cat].href;
    else marcar(cat, true); // en táctil, primer toque enseña y el rótulo lleva dentro
  });
  chips.forEach((a) => {
    a.addEventListener('mouseenter', () => marcar(a.dataset.cat));
    a.addEventListener('focus', () => marcar(a.dataset.cat));
    a.addEventListener('mouseleave', () => { if (!fijado) marcar(null); });
    a.addEventListener('blur', () => { if (!fijado) marcar(null); });
  });

  // ---------- bucle: solo pinta cuando está a la vista y hay algo que mover
  let visible = true, pendiente = false;
  const t0 = performance.now();
  const orden = Object.keys(grupos);
  function pedir() { if (!pendiente && visible) { pendiente = true; requestAnimationFrame(cuadro); } }
  const v = new THREE.Vector3();
  function cuadro(t) {
    pendiente = false;
    let sigue = false;
    // vaivén suave mientras nadie toca
    if (!reducir && abajo === null && t - quieto > 2500) { azObj = azBase + Math.sin((t - t0) / 4200) * 0.07; sigue = true; }
    az += (azObj - az) * 0.12; if (Math.abs(azObj - az) > 0.0005) sigue = true;
    colocarCamara();
    orden.forEach((cat, i) => {
      const g = grupos[cat], u = g.userData;
      if (u.caida > 0) {
        const k = Math.min(1, Math.max(0, (t - t0 - 250 - i * 110) / 650));
        u.caida = 1 - k; sigue = true;
      }
      const lo = u.liftObj || 0; u.lift += (lo - u.lift) * 0.2; if (Math.abs(lo - u.lift) > 0.001) sigue = true;
      const e = 1 - u.caida, rebote = 1 - Math.pow(1 - e, 3);
      g.position.y = (1 - rebote) * 1.6 + u.lift;
      g.visible = u.caida < 0.999;
    });
    renderer.render(scene, camera);
    if (activo) {
      v.copy(grupos[activo].userData.ancla); v.y += grupos[activo].position.y; v.project(camera);
      rotulo.style.transform = `translate(${((v.x + 1) / 2) * host.clientWidth}px, ${((1 - v.y) / 2) * host.clientHeight}px) translate(-50%, -100%)`;
    }
    if (sigue) pedir();
  }
  new ResizeObserver(medir).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) pedir(); }).observe(host);
  host.classList.add('lista');
  medir();
}
