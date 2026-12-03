/* Jurado Olmo · la sala en 3D de la portada.
   Estás dentro de una estancia: cada pieza es una familia del almacén.
   Cada familia lleva su etiqueta pegada en la escena; el carrusel de debajo gira la cámara hasta ella.
   Materiales PBR (Poly Haven, CC0) con luz de entorno de interior, sin HDRI que descargar. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const host = document.querySelector('.sala3d');
const chips = [...document.querySelectorAll('.sala-indice a[data-cat]')];
const avisar = () => dispatchEvent(new Event('sala-lista'));
if (host) iniciar().catch((e) => { console.warn('sala3d', e); host.classList.add('sin3d'); avisar(); });

async function iniciar() {
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { host.classList.add('sin3d'); avisar(); return; }

  const CATS = {};
  chips.forEach((a) => { CATS[a.dataset.cat] = { nombre: a.dataset.nombre || a.textContent.trim(), corto: (a.querySelector('b') || a).textContent.trim(), href: a.getAttribute('href'), chip: a }; });

  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, 1, 0.05, 100);

  // ---------- luz: entorno de interior (reflejos y luz rebotada) + sol por la ventana + lámpara
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const sol = new THREE.DirectionalLight(0xfff0d8, 2.2);
  sol.position.set(4.5, 8, 6);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 26 });
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02; sol.shadow.radius = 4;
  scene.add(sol);
  scene.add(new THREE.HemisphereLight(0xfff3e4, 0x8a5a46, 0.35));
  const lampara = new THREE.PointLight(0xffe2bc, 5, 12, 1.6);
  lampara.position.set(0, 3.1, 1.2); scene.add(lampara);

  // ---------- texturas PBR: se cargan todas antes de montar la sala
  const carga = new THREE.TextureLoader();
  const ANISO = renderer.capabilities.getMaxAnisotropy();
  const NOMBRES = ['tarima', 'pared', 'nogal', 'roble', 'contrachapado', 'pino'];
  const IMG = {};
  await Promise.all(NOMBRES.flatMap((n) => ['col', 'nor'].map((k) =>
    carga.loadAsync(`img/pbr/${n}-${k}.webp`).then((t) => { IMG[`${n}-${k}`] = t; }))));
  const fotoNave = await carga.loadAsync('img/fotos/nave-aerea-900.webp').catch(() => null);

  function tex(nombre, rep = [1, 1], rot = 0) {
    const t = IMG[nombre].clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
    if (rot) { t.center.set(0.5, 0.5); t.rotation = rot; }
    t.anisotropy = ANISO; t.needsUpdate = true; return t;
  }
  // material PBR: color + relieve; el tinte multiplica el color para afinar el tono de cada pieza
  function PBR(nombre, { rep = [1, 1], rot = 0, rough = 0.6, tinte = 0xffffff, relieve = 0.6, metal = 0 } = {}) {
    const map = tex(`${nombre}-col`, rep, rot); map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map, normalMap: tex(`${nombre}-nor`, rep, rot), normalScale: new THREE.Vector2(relieve, relieve), roughness: rough, metalness: metal, color: tinte });
  }

  // texturas pintadas a mano que se quedan: los cantos y caras de los tableros apilados
  const rnd = (a, b) => a + Math.random() * (b - a);
  function lienzo(w, h, pintar) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    pintar(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t;
  }
  const moteado = (base, motas) => lienzo(256, 256, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { c.fillStyle = motas[i % motas.length]; c.globalAlpha = rnd(0.25, 0.8); c.fillRect(rnd(0, w), rnd(0, h), rnd(1, 4), rnd(1, 3)); }
    c.globalAlpha = 1;
  });
  const capas = (colores) => lienzo(64, 64, (c, w, h) => {
    const n = colores.length; colores.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, (i * h) / n, w, h / n + 1); });
  });

  // ---------- materiales
  const M = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.7, metalness: 0 }, o));
  const TEX = (map, o = {}) => M(0xffffff, Object.assign({ map }, o));
  const mPared = PBR('pared', { rep: [3, 2], rough: 0.95, tinte: 0xF4EEE6, relieve: 0.35 });
  const mParedL = PBR('pared', { rep: [3.5, 2], rough: 0.95, tinte: 0xF4EEE6, relieve: 0.35 });
  const mBlanco = M(0xF4F1EA, { roughness: 0.42 }), mLacado = M(0xE9E3D8, { roughness: 0.35 });
  const mMetal = M(0xC9CCD0, { metalness: 1, roughness: 0.25 }), mInox = M(0xB9BEC2, { metalness: 1, roughness: 0.38 });
  const mLaton = M(0xB8955A, { metalness: 1, roughness: 0.32 }), mNegro = M(0x1d1a19, { roughness: 0.45 });
  const mRoble = (rep = [1, 1], rot = 0) => PBR('roble', { rep, rot, rough: 0.5 });
  const mNogal = PBR('nogal', { rep: [0.35, 1], rough: 0.38, tinte: 0xE8D9CC });
  const mPino = (rep = [1, 1]) => PBR('pino', { rep, rough: 0.7 });
  const mContra = (rep = [1, 1]) => PBR('contrachapado', { rep, rough: 0.75 });

  // ---------- piezas
  const grupos = {}, base = new THREE.Group(); scene.add(base);
  const grupo = (cat) => { if (!grupos[cat]) { const g = new THREE.Group(); g.userData.cat = cat; grupos[cat] = g; scene.add(g); } return grupos[cat]; };
  // caja con canto redondeado: la arista viva a 90° es lo que más delata un render barato
  function caja(padre, w, h, d, mat, x, y, z, o = {}) {
    const minimo = Math.min(w, h, d);
    const r = o.canto ?? Math.min(0.012, minimo * 0.35);
    const geo = r > 0.0015 && Math.max(w, h, d) < 4 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y + h / 2, z);
    if (o.ry) m.rotation.y = o.ry;
    m.castShadow = o.sombra !== false; m.receiveShadow = true;
    padre.add(m); return m;
  }
  function cil(padre, rt, rb, h, mat, x, y, z, o = {}) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg || 32), mat);
    m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz;
    m.castShadow = true; m.receiveShadow = true; padre.add(m); return m;
  }
  const A = 3.6, X0 = -3, X1 = 3, Z0 = -2.5, Z1 = 4.5, ZC = (Z0 + Z1) / 2, FZ = Z1 - Z0;

  // la estancia cerrada: estás dentro, de pie junto a la entrada
  const pAtras = caja(base, 6.24, A, 0.12, mPared, 0, 0, Z0 - 0.06, { canto: 0 });
  const pIzq = caja(base, 0.12, A, FZ + 0.12, mParedL, X0 - 0.06, 0, ZC, { canto: 0 });
  const pDer = caja(base, 0.12, A, FZ + 0.12, mParedL, X1 + 0.06, 0, ZC, { canto: 0 });
  pAtras.castShadow = pIzq.castShadow = pDer.castShadow = false;
  caja(base, 0.016, 0.09, FZ, mBlanco, X1 - 0.008, 0.03, ZC, { sombra: false, canto: 0 });

  // suelos: tarima de lamas reales
  const gS = grupo('suelos');
  const mTarima = PBR('tarima', { rep: [2.6, 3], rot: Math.PI / 2, rough: 0.5, relieve: 0.8 });
  const mBajo = M(0x6a4e36);
  caja(gS, 6, 0.03, FZ, [mBajo, mBajo, mTarima, mBajo, mBajo, mBajo], 0, 0, ZC, { sombra: false, canto: 0 });

  // puerta de paso de roble con sus ranuras, herrajes y moldura
  const px = -0.9, pw = 0.82, ph = 2.03, pz = Z0;
  const gP = grupo('puertas');
  const mPuerta = mRoble([0.3, 1]);
  caja(gP, pw, ph, 0.04, mPuerta, px, 0.03, pz + 0.03);
  const mRanura = M(0x3b2614, { roughness: 0.9 });
  [0.24, 0.5, 0.76].forEach((p) => caja(gP, pw - 0.1, 0.006, 0.004, mRanura, px, 0.03 + ph * p, pz + 0.051, { sombra: false, canto: 0 }));
  const gH = grupo('herrajes');
  cil(gH, 0.028, 0.028, 0.012, mInox, px + 0.33, 1.05, pz + 0.057, { rx: Math.PI / 2 });
  caja(gH, 0.14, 0.02, 0.022, mInox, px + 0.27, 1.04, pz + 0.075);
  [0.32, 1.05, 1.78].forEach((y) => caja(gH, 0.028, 0.11, 0.016, mLaton, px - pw / 2 + 0.01, y, pz + 0.055));
  const gM = grupo('molduras');
  caja(gM, 0.075, ph + 0.075, 0.022, mLacado, px - pw / 2 - 0.0375, 0.03, pz + 0.011);
  caja(gM, 0.075, ph + 0.075, 0.022, mLacado, px + pw / 2 + 0.0375, 0.03, pz + 0.011);
  caja(gM, pw + 0.15, 0.075, 0.022, mLacado, px, ph + 0.03, pz + 0.011);
  const zx = px - pw / 2 - 0.075, zx2 = px + pw / 2 + 0.075;
  caja(gM, zx - (-2.4), 0.09, 0.016, mLacado, (zx + -2.4) / 2, 0.03, Z0 + 0.008);
  caja(gM, 1.0 - zx2, 0.09, 0.016, mLacado, (zx2 + 1.0) / 2, 0.03, Z0 + 0.008);
  caja(gM, 0.016, 0.09, Z1 - (-0.3), mLacado, X0 + 0.008, 0.03, (Z1 + -0.3) / 2);

  // cocina contra la pared izquierda: frentes lacados, encimera de roble, horno de cristal
  const gC = grupo('cocinas');
  const kz0 = Z0, kz1 = -0.3, kf = X0 + 0.6, kl = kz1 - kz0, kzc = (kz0 + kz1) / 2;
  const mFrente = M(0xD8D0C2, { roughness: 0.32 });
  caja(gC, 0.56, 0.1, kl, mNegro, X0 + 0.26, 0.03, kzc);
  caja(gC, 0.58, 0.72, kl, mBlanco, X0 + 0.29, 0.13, kzc);
  const mods = 4, mw = kl / mods;
  for (let i = 0; i < mods; i++) {
    const zc = kz0 + mw * (i + 0.5);
    if (i === 1) {
      caja(gC, 0.02, 0.7, mw - 0.012, M(0x161617, { roughness: 0.06, metalness: 0.4 }), kf + 0.01, 0.14, zc);
      caja(gC, 0.03, 0.018, mw * 0.7, mInox, kf + 0.035, 0.74, zc);
    } else {
      caja(gC, 0.02, 0.7, mw - 0.012, mFrente, kf + 0.01, 0.14, zc);
      caja(gC, 0.022, 0.012, mw * 0.5, mInox, kf + 0.03, 0.76, zc);
    }
  }
  caja(gC, 0.64, 0.04, kl + 0.02, mRoble([0.5, 2], 0), X0 + 0.32, 0.85, kzc);
  caja(gC, 0.44, 0.008, 0.6, M(0x0f0f10, { roughness: 0.08 }), X0 + 0.3, 0.892, kz0 + mw * 1.5);
  cil(gC, 0.012, 0.012, 0.32, mInox, X0 + 0.1, 1.05, kz0 + mw * 2.6);
  caja(gC, 0.34, 0.7, kl, mBlanco, X0 + 0.17, 1.48, kzc);
  for (let i = 0; i < mods; i++) caja(gC, 0.02, 0.68, mw - 0.012, mFrente, X0 + 0.35, 1.49, kz0 + mw * (i + 0.5));

  // armario de puertas correderas en nogal
  const gA = grupo('armarios');
  caja(gA, 1.95, 2.28, 0.6, mBlanco, 1.975, 0.03, Z0 + 0.3);
  caja(gA, 0.99, 2.21, 0.022, mNogal, 1.49, 0.065, Z0 + 0.615);
  caja(gA, 0.99, 2.21, 0.022, mNogal, 2.46, 0.065, Z0 + 0.64);
  caja(gA, 0.012, 0.55, 0.012, mNegro, 1.93, 0.95, Z0 + 0.635);
  caja(gA, 0.012, 0.55, 0.012, mNegro, 2.02, 0.95, Z0 + 0.66);

  // decoración: la foto de su nave enmarcada y un jarrón de cerámica con ramas secas
  const gD = grupo('decoracion');
  const fw = 0.86, fh = 0.58;
  caja(gD, fw, fh, 0.03, M(0x2A1D18, { roughness: 0.5 }), 0.3, 1.15, Z0 + 0.016);
  caja(gD, fw - 0.06, fh - 0.06, 0.004, mBlanco, 0.3, 1.18, Z0 + 0.033, { canto: 0 });
  if (fotoNave) {
    fotoNave.colorSpace = THREE.SRGBColorSpace; fotoNave.anisotropy = ANISO;
    const asp = fotoNave.image.width / fotoNave.image.height, iw = fw - 0.16, ih = Math.min(fh - 0.16, iw / asp);
    const foto = new THREE.Mesh(new THREE.PlaneGeometry(iw, ih), new THREE.MeshStandardMaterial({ map: fotoNave, roughness: 0.6 }));
    foto.position.set(0.3, 1.15 + fh / 2, Z0 + 0.037); gD.add(foto);
  }
  const perfil = [[0, 0], [0.07, 0], [0.11, 0.06], [0.12, 0.16], [0.09, 0.28], [0.05, 0.36], [0.055, 0.42], [0.05, 0.42]].map(([r, h]) => new THREE.Vector2(r, h));
  const jarron = new THREE.Mesh(new THREE.LatheGeometry(perfil, 48), M(0x9C5A3C, { roughness: 0.4 }));
  jarron.position.set(0.55, 0.03, Z0 + 0.3); jarron.castShadow = true; jarron.receiveShadow = true; gD.add(jarron);
  const mRama = M(0x5a4030, { roughness: 0.9 });
  [[-0.18, 0.05], [0.12, -0.1], [0.25, 0.12], [-0.05, 0.2], [0.02, -0.22]].forEach(([rz, rx]) => {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.006, 0.8, 6), mRama);
    r.position.set(0.55 + Math.sin(rz) * 0.4, 0.03 + 0.38 + 0.38, Z0 + 0.3 + Math.sin(rx) * 0.4);
    r.rotation.set(rx, 0, -rz); r.castShadow = true; gD.add(r);
  });

  // cubierta: el techo es panel sándwich con cara de pino, sobre vigas
  const gT = grupo('cubiertas');
  const mTecho = mPino([3, 3.5]); mTecho.color.setRGB(1.5, 1.4, 1.3); mTecho.emissive.set(0xffffff); mTecho.emissiveMap = mTecho.map; mTecho.emissiveIntensity = 0.42;
  const techo = caja(gT, 6.24, 0.03, FZ + 0.12, mTecho, 0, A, ZC, { sombra: false, canto: 0 });
  techo.castShadow = false;
  const mViga = PBR('pino', { rep: [4, 0.25], rough: 0.65 }); mViga.color.setRGB(1.4, 1.2, 1.0); mViga.emissive.set(0xffffff); mViga.emissiveMap = mViga.map; mViga.emissiveIntensity = 0.3;
  for (let z = Z0 + 1.2; z < Z1 - 3; z += 1.6) { const vg = caja(gT, 6.0, 0.2, 0.14, mViga, 0, A - 0.2, z, { canto: 0.01 }); vg.castShadow = false; }

  // tableros apilados en su palé
  const gB = grupo('tableros');
  const bx = 0.45, bz = 0.55, mPale = PBR('pino', { rep: [1, 0.2], rough: 0.9, tinte: 0xD9BC94 });
  [-0.33, 0, 0.33].forEach((dz) => caja(gB, 1.3, 0.08, 0.1, mPale, bx, 0.03, bz + dz));
  for (let i = 0; i < 7; i++) caja(gB, 0.12, 0.022, 0.8, mPale, bx - 0.6 + i * 0.2, 0.11, bz);
  const mt = (top, canto) => [canto, canto, top, top, canto, canto];
  const mAglo = TEX(moteado('#C9A57A', ['#8C6B45', '#E8D2AE', '#A88457', '#6E5232']));
  const mHid = TEX(moteado('#9DB08A', ['#6E8460', '#C8D6B6', '#8DA27A']));
  const mMDF = M(0xA8794C, { roughness: 0.8 }), mMelB = M(0xF4F1EA, { roughness: 0.35 });
  const mMelR = mRoble([1, 1]), mContraC = TEX(capas(['#E8D5B0', '#B79B6C', '#E3CDA4', '#AD9061', '#E8D5B0'])), mAbe = mContra([1, 1]);
  const pila = [[mt(mAglo, mAglo), 0.03], [mt(mHid, mHid), 0.03], [mt(mMDF, mMDF), 0.025], [mt(mMelB, mAglo), 0.03], [mt(mMelR, mAglo), 0.03],
    [mt(mAbe, mContraC), 0.03], [mt(mAbe, mContraC), 0.04], [mt(mMDF, mMDF), 0.025], [mt(mMelB, mAglo), 0.03], [mt(mMelR, mMelR), 0.03]];
  pila.push(...pila.map(([m, t]) => [m, t]));
  let y = 0.132;
  pila.forEach(([mat, t]) => { caja(gB, 1.26, t, 0.78, mat, bx + rnd(-0.02, 0.02), y, bz + rnd(-0.015, 0.015), { ry: rnd(-0.02, 0.02), canto: 0.003 }); y += t; });

  // banco de trabajo (sin categoría) con herramientas, ferretería y barnices
  const mBanco = mContra([1.2, 0.6]), wx = -1.5, wz = 0.0;
  caja(base, 1.4, 0.06, 0.7, mBanco, wx, 0.82, wz);
  [[-0.64, -0.29], [0.64, -0.29], [-0.64, 0.29], [0.64, 0.29]].forEach(([dx, dz]) => caja(base, 0.07, 0.8, 0.07, mPino([0.2, 1]), wx + dx, 0.03, wz + dz));
  caja(base, 1.3, 0.03, 0.6, mBanco, wx, 0.22, wz);
  const S = 1.5, top = 0.88;
  const gHe = grupo('herramientas');
  const mAzul = M(0x2F6E8E, { roughness: 0.4 });
  const tal = new THREE.Group(); tal.position.set(-1.95, top, -0.18); tal.scale.setScalar(S); gHe.add(tal);
  caja(tal, 0.11, 0.06, 0.09, mNegro, 0, 0, 0);
  caja(tal, 0.055, 0.15, 0.055, mAzul, 0.01, 0.06, 0);
  cil(tal, 0.045, 0.045, 0.2, mAzul, 0.05, 0.24, 0, { rz: Math.PI / 2 });
  cil(tal, 0.022, 0.026, 0.06, mNegro, 0.18, 0.24, 0, { rz: Math.PI / 2 });
  cil(tal, 0.005, 0.005, 0.1, mMetal, 0.26, 0.24, 0, { rz: Math.PI / 2 });
  const mar = new THREE.Group(); mar.position.set(-1.9, top, 0.2); mar.rotation.y = 0.5; mar.scale.setScalar(S); gHe.add(mar);
  cil(mar, 0.014, 0.016, 0.3, mRoble([0.2, 0.2]), 0, 0.016, 0, { rz: Math.PI / 2 });
  caja(mar, 0.035, 0.035, 0.11, mMetal, 0.16, 0, 0);
  const gF = grupo('ferreteria');
  const caj = new THREE.Group(); caj.position.set(-1.48, top, 0.02); caj.scale.setScalar(S); gF.add(caj);
  caja(caj, 0.32, 0.05, 0.22, M(0x3D4F63, { roughness: 0.45 }), 0, 0, 0);
  const piezas = [mLaton, mMetal, mLaton, mMetal, mMetal, mLaton];
  piezas.forEach((m, i) => caja(caj, 0.085, 0.02, 0.08, m, -0.1 + (i % 3) * 0.1, 0.045, -0.05 + Math.floor(i / 3) * 0.1));
  const gV = grupo('barnices');
  const lat = new THREE.Group(); lat.position.set(-1.02, top, -0.05); lat.scale.setScalar(S); gV.add(lat);
  [[0, 0, 0x8e3336], [0.17, 0.06, 0xC9A227]].forEach(([dx, dz, c]) => {
    cil(lat, 0.07, 0.07, 0.15, mInox, dx, 0.075, dz);
    cil(lat, 0.0715, 0.0715, 0.08, M(c, { roughness: 0.55 }), dx, 0.07, dz);
  });
  cil(lat, 0.032, 0.035, 0.14, M(0xF3F0EA, { roughness: 0.45 }), 0.06, 0.07, 0.15);
  cil(lat, 0.004, 0.016, 0.04, M(0xE0702A), 0.06, 0.16, 0.15);

  // maquinaria: una sierra de mesa
  const gQ = grupo('maquinaria');
  const sx = 2.15, sz = -0.75, mVerde = M(0x4E5D55, { roughness: 0.45, metalness: 0.2 });
  caja(gQ, 0.58, 0.78, 0.58, mVerde, sx, 0.03, sz);
  caja(gQ, 1.05, 0.045, 0.8, M(0xA3A8AB, { metalness: 1, roughness: 0.3 }), sx, 0.81, sz);
  cil(gQ, 0.15, 0.15, 0.004, M(0xD7DADC, { metalness: 1, roughness: 0.18 }), sx, 0.86, sz, { rz: Math.PI / 2, seg: 48 });
  caja(gQ, 0.05, 0.07, 0.8, M(0xE5B800, { roughness: 0.45 }), sx + 0.33, 0.855, sz);
  caja(gQ, 0.12, 0.08, 0.04, M(0xC0392B, { roughness: 0.4 }), sx - 0.2, 0.6, sz + 0.3);

  // ---------- materiales propios por grupo, para iluminar cada familia sola
  const mallas = [];
  Object.values(grupos).forEach((g) => g.traverse((o) => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
    o.userData.cat = g.userData.cat; mallas.push(o);
  }));
  // dónde va la etiqueta de cada familia (encima de la pieza, salvo las que ocupan toda la sala)
  const ANCLAS = { suelos: [-0.9, 0.03, 1.9], cubiertas: [2.1, A - 0.42, -1.3], molduras: [px - pw / 2 - 0.04, 1.55, Z0 + 0.03], herrajes: [px + 0.3, 1.2, pz + 0.08] };
  Object.entries(grupos).forEach(([cat, g]) => {
    const c3 = new THREE.Box3().setFromObject(g);
    g.userData.ancla = ANCLAS[cat] ? new THREE.Vector3(...ANCLAS[cat]) : new THREE.Vector3((c3.min.x + c3.max.x) / 2, c3.max.y + 0.06, (c3.min.z + c3.max.z) / 2);
    g.userData.caja = c3;
    g.userData.lift = 0; g.userData.caida = reducir ? 0 : 1;
  });

  // ---------- retrato de cada familia para su ficha del carrusel (un render, sin fotos inventadas)
  const RETRATO = {
    suelos: { c: [0.5, 0, 2.4], r: 1.0, dir: [0.2, 1.4, 0.8] },
    cubiertas: { c: [0, A - 0.15, 0.3], r: 1.4, dir: [0.5, -0.7, 1] },
    molduras: { c: [px, 1.0, Z0], r: 1.35, dir: [0.35, 0.2, 1] },
    herrajes: { c: [px + 0.05, 1.05, Z0], r: 0.55, dir: [0.4, 0.15, 1] },
    decoracion: { c: [0.4, 0.95, Z0], r: 0.95, dir: [0.25, 0.1, 1] },
  };
  function retratos() {
    const cam = new THREE.PerspectiveCamera(30, 4 / 3, 0.02, 50), W = 320, H = 240;
    const antes = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    scene.background = new THREE.Color(0xE6DDCF);
    const vis = new Map(); [base, ...Object.values(grupos), cartel].forEach((o) => o && vis.set(o, o.visible));
    Object.entries(grupos).forEach(([cat, g]) => {
      const ficha = CATS[cat] && CATS[cat].chip.querySelector('.ficha-foto'); if (!ficha) return;
      vis.forEach((_, o) => { o.visible = o === g; }); g.position.y = 0;
      if (cat === 'decoracion' || cat === 'molduras' || cat === 'herrajes' || cat === 'puertas') base.visible = true; // con su pared detrás
      let c, r, d;
      if (RETRATO[cat]) { c = new THREE.Vector3(...RETRATO[cat].c); r = RETRATO[cat].r; d = new THREE.Vector3(...RETRATO[cat].dir); }
      else { const s = g.userData.caja.getBoundingSphere(new THREE.Sphere()); c = s.center; r = s.radius; d = new THREE.Vector3(0.55, 0.45, 1); }
      d.normalize();
      const dist = r / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2)) * 0.92;
      cam.position.copy(c).addScaledVector(d, dist); cam.lookAt(c); cam.updateProjectionMatrix();
      renderer.render(scene, cam);
      ficha.style.backgroundImage = `url(${canvas.toDataURL('image/webp', 0.82)})`;
    });
    vis.forEach((v, o) => { o.visible = v; });
    scene.background = null; renderer.setPixelRatio(antes);
  }

  // ---------- cámara: de pie dentro de la sala; arrastrar gira la mirada
  let az = 0, azObj = 0, azBase = 0, AZ = [-0.38, 0.38];
  const ojo = new THREE.Vector3(0, 1.62, Z1 - 0.35), mira = new THREE.Vector3();
  let miraY = 1.75;
  function colocarCamara() {
    camera.position.copy(ojo);
    mira.set(ojo.x + Math.sin(az) * 8, miraY, ojo.z - Math.cos(az) * 8);
    camera.lookAt(mira);
  }
  function medir() {
    const w = host.clientWidth, h = host.clientHeight, asp = w / h, ancho = asp >= 1.15 && w >= 760;
    renderer.setSize(w, h, false); camera.aspect = asp;
    if (ancho) {
      // que entre la pared del fondo entera (6 m) con algo de las laterales
      ojo.set(0, 1.85, Z1 - 0.2); miraY = 1.3; AZ = [-0.3, 0.3];
      const dist = ojo.z - Z0, hfov = 2 * Math.atan(3.9 / dist);
      const vfov = Math.max(2 * Math.atan(Math.tan(hfov / 2) / asp), 2 * Math.atan(2.75 / dist));
      camera.fov = THREE.MathUtils.radToDeg(vfov);
    } else {
      camera.fov = 72; ojo.set(0.1, 1.5, Z1 - 0.2); miraY = 1.62; AZ = [-0.55, 0.55];
    }
    if (abajo === null && !girando) azObj = azBase;
    muro(ancho);
    camera.updateProjectionMatrix(); pedir();
  }
  // girar la mirada hasta una familia (lo usa el carrusel)
  let girando = false;
  function mirarA(cat) {
    const a = grupos[cat] && grupos[cat].userData.ancla; if (!a) return;
    azObj = Math.min(AZ[1], Math.max(AZ[0], Math.atan2(a.x - ojo.x, ojo.z - a.z)));
    girando = true; quieto = performance.now() + 4000; pedir();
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
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
      const anchoM = 5.2, altoM = anchoM * cv.height / cv.width;
      cartel = new THREE.Mesh(new THREE.PlaneGeometry(anchoM, altoM),
        new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      cartel.position.set(0, A - 0.36 - altoM / 2, Z0 + 0.01);
      cartel.renderOrder = 1;
      scene.add(cartel);
      if (document.fonts && document.fonts.load) {
        document.fonts.load('800 200px "Roboto Flex"').then(() => { pintarCartel(cv); t.needsUpdate = true; pedir(); });
      }
    }
    if (cartel) cartel.visible = on;
    h1.classList.toggle('en-muro', on);
  }

  // ---------- etiquetas pegadas a cada familia
  const capaEt = host.querySelector('.sala-etiquetas');
  const PRIORIDAD = ['tableros', 'puertas', 'cocinas', 'armarios', 'maquinaria', 'suelos', 'herramientas', 'decoracion', 'cubiertas', 'barnices', 'ferreteria', 'herrajes', 'molduras'];
  const etiquetas = {};
  if (capaEt) PRIORIDAD.forEach((cat) => {
    if (!grupos[cat] || !CATS[cat]) return;
    const a = document.createElement('a');
    a.href = CATS[cat].href; a.tabIndex = -1; a.className = 'sala-etiqueta'; a.dataset.cat = cat;
    a.textContent = CATS[cat].corto;
    a.addEventListener('mouseenter', () => marcar(cat));
    a.addEventListener('mouseleave', () => { if (!fijado) marcar(null); });
    capaEt.appendChild(a); etiquetas[cat] = { el: a, w: 0, h: 0 };
  });
  const v = new THREE.Vector3();
  function zonaH1() {
    if (!h1 || enMuro) return null;
    const hr = h1.getBoundingClientRect(), br = host.getBoundingClientRect();
    return { x0: hr.left - br.left, x1: hr.right - br.left, y0: hr.top - br.top - 6, y1: hr.bottom - br.top + 8 };
  }
  // el cartel amarillo de la familia activa: nunca encima del H1 ni fuera de la pantalla
  function colocarRotulo() {
    if (!activo) return null;
    const W = host.clientWidth, H = host.clientHeight, g = grupos[activo];
    v.copy(g.userData.ancla); v.y += g.position.y; v.project(camera);
    let x = ((v.x + 1) / 2) * W, y = ((1 - v.y) / 2) * H;
    const rw = rotulo.offsetWidth || 140, rh = rotulo.offsetHeight || 56, z = zonaH1();
    x = Math.min(W - rw / 2 - 8, Math.max(rw / 2 + 8, x));
    if (z && y - rh - 8 < z.y1 && x + rw / 2 > z.x0 && x - rw / 2 < z.x1) y = z.y1 + rh + 8;
    y = Math.min(H - 8, Math.max(rh + 8, y));
    rotulo.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    return { x0: x - rw / 2 - 6, x1: x + rw / 2 + 6, y0: y - rh - 12, y1: y + 6 };
  }
  function colocarEtiquetas(rr) {
    const W = host.clientWidth, H = host.clientHeight, puestas = [];
    const z = zonaH1(); if (z) puestas.push(z);
    if (rr) puestas.push(rr);
    PRIORIDAD.forEach((cat) => {
      const e = etiquetas[cat]; if (!e) return;
      if (!e.w) { e.w = e.el.offsetWidth; e.h = e.el.offsetHeight; }
      const g = grupos[cat];
      v.copy(g.userData.ancla); v.y += g.position.y; v.project(camera);
      const x = ((v.x + 1) / 2) * W, y = ((1 - v.y) / 2) * H;
      const r = { x0: x - e.w / 2 - 4, x1: x + e.w / 2 + 4, y0: y - e.h - 10, y1: y + 2 };
      const dentro = v.z < 1 && r.x0 > 4 && r.x1 < W - 4 && r.y0 > 4 && r.y1 < H - 4 && g.visible;
      const choca = puestas.some((p) => r.x0 < p.x1 && r.x1 > p.x0 && r.y0 < p.y1 && r.y1 > p.y0);
      const ver = dentro && !choca && activo !== cat;
      if (ver) puestas.push(r);
      e.el.classList.toggle('ver', ver);
      e.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    });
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
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
        if (m.userData.em === undefined) m.userData.em = [m.emissive.getHex(), m.emissiveIntensity];
        if (on) { m.emissive.set(0xffc21a); m.emissiveIntensity = 0.18 + (m.emissiveMap ? 0.3 : 0); } else { m.emissive.setHex(m.userData.em[0]); m.emissiveIntensity = m.userData.em[1]; }
      });
    });
    grupos[cat].userData.liftObj = on && cat !== 'suelos' && cat !== 'cubiertas' ? 0.05 : 0;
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
  canvas.addEventListener('pointerdown', (e) => { abajo = e.clientX; azIni = azObj; movido = false; girando = false; });
  addEventListener('pointerup', () => { abajo = null; });
  canvas.addEventListener('pointermove', (e) => {
    if (abajo !== null) {
      const dx = e.clientX - abajo;
      if (Math.abs(dx) > 6) movido = true;
      if (movido) { azObj = Math.min(AZ[1], Math.max(AZ[0], azIni - dx * 0.0022)); quieto = performance.now(); pedir(); }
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
    a.addEventListener('mouseenter', () => { marcar(a.dataset.cat); mirarA(a.dataset.cat); });
    a.addEventListener('focus', () => { marcar(a.dataset.cat); mirarA(a.dataset.cat); });
    a.addEventListener('mouseleave', () => { if (!fijado) marcar(null); });
    a.addEventListener('blur', () => { if (!fijado) marcar(null); });
  });

  // ---------- carrusel: la ficha centrada gira la cámara hasta su familia
  const lista = document.querySelector('.familias-carrusel .sala-indice');
  if (lista) {
    let ultima = null, tmr = 0, tocado = false;
    lista.addEventListener('pointerdown', () => { tocado = true; }, { passive: true });
    lista.addEventListener('touchstart', () => { tocado = true; }, { passive: true });
    lista.addEventListener('scroll', () => {
      if (!tocado) return;
      clearTimeout(tmr);
      tmr = setTimeout(() => {
        const r = lista.getBoundingClientRect(), cx = r.left + r.width / 2;
        let mejor = null, d = 1e9;
        chips.forEach((a) => { const b = a.getBoundingClientRect(), dd = Math.abs(b.left + b.width / 2 - cx); if (dd < d) { d = dd; mejor = a; } });
        if (mejor && mejor.dataset.cat !== ultima) {
          ultima = mejor.dataset.cat; marcar(ultima); mirarA(ultima);
          const hr = host.getBoundingClientRect();
          if (hr.bottom < innerHeight * 0.35) host.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth', block: 'start' });
        }
      }, 90);
    }, { passive: true });
  }

  // ---------- bucle: solo pinta cuando está a la vista y hay algo que mover
  let visible = true, pendiente = false;
  let t0 = performance.now();
  // la caída de piezas empieza cuando se abre el portón de la pantalla de carga
  addEventListener('carga-abierta', () => { t0 = performance.now(); if (!reducir) orden.forEach((c) => { grupos[c].userData.caida = 1; }); pedir(); });
  const orden = Object.keys(grupos);
  function pedir() { if (!pendiente && visible) { pendiente = true; requestAnimationFrame(cuadro); } }
  function cuadro(t) {
    pendiente = false;
    let sigue = false;
    // vaivén suave mientras nadie toca
    if (!reducir && abajo === null && t - quieto > 2500) { girando = false; azObj = azBase + Math.sin((t - t0) / 5200) * 0.035; sigue = true; }
    az += (azObj - az) * 0.1; if (Math.abs(azObj - az) > 0.0005) sigue = true;
    colocarCamara();
    orden.forEach((cat, i) => {
      const g = grupos[cat], u = g.userData;
      if (u.caida > 0) {
        const k = Math.min(1, Math.max(0, (t - t0 - 250 - i * 110) / 650));
        u.caida = 1 - k; sigue = true;
      }
      const lo = u.liftObj || 0; u.lift += (lo - u.lift) * 0.2; if (Math.abs(lo - u.lift) > 0.001) sigue = true;
      const e = 1 - u.caida, rebote = 1 - Math.pow(1 - e, 3);
      g.position.y = (cat === 'cubiertas' ? 0 : (1 - rebote) * 1.6) + u.lift;
      g.visible = u.caida < 0.999;
    });
    renderer.render(scene, camera);
    colocarEtiquetas(colocarRotulo());
    if (sigue) pedir();
  }
  try { retratos(); } catch (e) { console.warn('retratos', e); }
  new ResizeObserver(medir).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) pedir(); }).observe(host);
  host.classList.add('lista');
  avisar();
  medir();
}
