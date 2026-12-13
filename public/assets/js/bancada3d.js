// «A Bancada» — рабочий набор lash-artist, Three.js r170, всё процедурно (canvas-текстуры, Extrude/Lathe/Tube/Instanced/RoundedBox), без внешних моделей.
// 7 частей снизу вверх: 0 Jade stone (скруглённый квадрат, нефрит с прожилками) · 1 Glue drop (Lathe-капля + блик для bloom) ·
// 2 Lash tile (акриловая плашка + InstancedMesh ресниц по C-curl) · 3 Volume fan (5 волокон из одной точки, разлёт 0→40° от скролла) ·
// 4 Isolation tweezers (2 Extrude-бранши + шарнир, хром) · 5 Lift shields (S-валики rosa + янтарная баночка без этикетки) · 6 Henna bowl & brush (пиала, паста с шумом, угловая кисть).
// Сцена: дубовый стол (canvas-древесина), стена с волнистой плиткой Copacabana (canvas), тень монстеры, кольцевая лампа = Torus emissive (bloom) как key light.
// mode 'scroll': поза = чистая функция прогресса секции (?bancada=0.45 — стоп-кадр): 0–.08 набор на столе · .08–.28 разлёт по Y + выноски ·
//   .3–.72 камера у каждой части · .74–.86 части ложатся на стол в ряд (back.out) · .86–1 кольцевая лампа вспыхивает, финал «Book on Fresha».
// mode 'idle' (about): набор на столе, медленный поворот, пружины от курсора. Mobile: без теней/postFX/transmission, меньше инстансов, DPR ≤ 1.25, своя камера-портрет.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const MB = window.MB || {};
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const span = (p, a, b) => ss((p - a) / (b - a));
const backOut = x => { x = clamp(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 5032; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function tex(w, h, paint, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); paint(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
}
const oakTex = () => tex(1024, 256, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d9a96c'); g.addColorStop(1, '#c48f52'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 140; i++) { const y = rnd() * h, a = .04 + rnd() * .12; x.strokeStyle = `rgba(${120 + rnd() * 40 | 0},${70 + rnd() * 30 | 0},30,${a})`; x.lineWidth = .6 + rnd() * 2.4;
    x.beginPath(); x.moveTo(0, y); for (let px = 0; px <= w; px += 32) x.lineTo(px, y + Math.sin(px * .006 + i) * 4 + Math.sin(px * .02 + i * 3) * 1.4); x.stroke(); }
  for (let i = 0; i < 6; i++) { const cx = rnd() * w, cy = rnd() * h; const gr = x.createRadialGradient(cx, cy, 1, cx, cy, 14); gr.addColorStop(0, 'rgba(110,60,25,.45)'); gr.addColorStop(1, 'rgba(110,60,25,0)'); x.fillStyle = gr; x.fillRect(cx - 14, cy - 8, 28, 16); }
}, [1, 1]);
const wallTex = () => tex(1024, 512, (x, w, h) => {
  // песочная стена, ниже полоса бело-коричневой волнистой плитки Copacabana, под ней белая плитка
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e2cdb4'); g.addColorStop(.55, '#ead8c3'); x.fillStyle = g; x.fillRect(0, 0, w, h * .62);
  x.fillStyle = '#ece6dd'; x.fillRect(0, h * .62, w, h * .38);
  x.strokeStyle = 'rgba(160,150,140,.35)'; x.lineWidth = 2;
  for (let px = 0; px < w; px += 46) { x.beginPath(); x.moveTo(px, h * .7); x.lineTo(px, h); x.stroke(); }
  for (let py = h * .7; py < h; py += 46) { x.beginPath(); x.moveTo(0, py); x.lineTo(w, py); x.stroke(); }
  x.fillStyle = '#f3efe8'; x.fillRect(0, h * .6, w, h * .1);
  x.strokeStyle = 'rgba(122,84,64,.75)'; x.lineWidth = 3.5;
  for (let k = 0; k < 2; k++) { x.beginPath(); const y0 = h * (.632 + k * .034);
    for (let px = 0; px <= w; px += 4) { const y = y0 + Math.sin(px / w * Math.PI * 40 + k * 1.2) * 5; px ? x.lineTo(px, y) : x.moveTo(px, y); } x.stroke(); x.lineWidth = 2; }
}, [1, 1]);
const jadeTex = () => tex(256, 256, (x, w, h) => {
  x.fillStyle = '#4fa57c'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${30 + rnd() * 80 | 0},${120 + rnd() * 80 | 0},${90 + rnd() * 50 | 0},${rnd() * .3})`; x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 2 + rnd() * 6); }
  x.strokeStyle = 'rgba(220,255,235,.35)'; x.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) { x.beginPath(); let px = rnd() * w, py = rnd() * h; x.moveTo(px, py); for (let k = 0; k < 7; k++) { px += (rnd() - .5) * 70; py += (rnd() - .5) * 70; x.lineTo(px, py); } x.stroke(); }
});
const leafTex = () => tex(512, 512, (x, w, h) => {
  x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(20,12,18,1)';
  const leaf = (cx, cy, r, a) => { x.save(); x.translate(cx, cy); x.rotate(a); x.beginPath(); x.ellipse(0, 0, r, r * .8, 0, 0, Math.PI * 2); x.fill();
    x.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 7; k++) { x.save(); x.rotate(-1.2 + k * .4); x.fillRect(r * .25, -3, r * .9, 6); x.restore(); } x.globalCompositeOperation = 'source-over'; x.restore(); };
  x.lineWidth = 6; x.strokeStyle = 'rgba(20,12,18,1)'; x.beginPath(); x.moveTo(260, 512); x.quadraticCurveTo(240, 320, 300, 180); x.stroke();
  leaf(300, 170, 95, -.5); leaf(170, 280, 80, .7); leaf(360, 320, 85, -1.1); leaf(230, 400, 60, .3);
});
const glowTex = () => tex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,240,210,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });

const std = o => new THREE.MeshStandardMaterial(o);
const phys = o => new THREE.MeshPhysicalMaterial(o);
function mesh(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; }
function rrShape(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
function lashCurve(len, curl = .35) { return new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, len * .45, len * .04), V(0, len * .82, len * curl * .45), V(0, len, len * curl)]); }

function buildKit(Q) {
  const parts = [], fanArms = [];
  const black = phys({ color: '#120d12', roughness: .28, clearcoat: .8, clearcoatRoughness: .2, sheen: .4, sheenColor: new THREE.Color('#5a3a50') });
  const chrome = phys({ color: '#dfe3e6', metalness: 1, roughness: .16, clearcoat: .6 });
  // 0 jade stone
  { const G = new THREE.Group();
    const geo = new THREE.ExtrudeGeometry(rrShape(.9, .9, .16), { depth: .14, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: Q.hi ? 4 : 2, curveSegments: Q.hi ? 10 : 5 });
    geo.center(); geo.rotateX(-Math.PI / 2);
    const m = Q.hi ? phys({ map: jadeTex(), roughness: .38, clearcoat: .35, clearcoatRoughness: .35, transmission: .2, thickness: .6, ior: 1.6, envMapIntensity: .45 }) : std({ map: jadeTex(), roughness: .3 });
    G.add(mesh(geo, m)); parts.push(G); }
  // 1 glue drop
  { const G = new THREE.Group(), pts = [];
    for (let k = 0; k <= 16; k++) { const t = k / 16, r = .16 * Math.sin(Math.PI * Math.min(1, t * 1.05)) * (1 - t * .55) + .001; pts.push(new THREE.Vector2(r, t * .22)); }
    const m = Q.hi ? phys({ color: '#ffffff', transmission: 1, thickness: .3, roughness: .02, ior: 1.5, clearcoat: 1 }) : std({ color: '#e8f2ff', roughness: .05, metalness: .1, transparent: true, opacity: .8 });
    G.add(mesh(new THREE.LatheGeometry(pts, Q.hi ? 40 : 20), m));
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#fff4dc', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.set(.32, .32, 1); sp.position.set(.04, .16, .06); G.add(sp); G.userData.sprite = sp;
    parts.push(G); }
  // 2 lash tile — акриловая плашка + ряды ресниц (InstancedMesh)
  { const G = new THREE.Group();
    const acr = Q.hi ? phys({ color: '#f6eef2', transmission: .55, thickness: .1, roughness: .12, ior: 1.49, clearcoat: 1 }) : std({ color: '#f2eef0', transparent: true, opacity: .8, roughness: .15 });
    G.add(mesh(new RoundedBoxGeometry(1.7, .05, 1.05, 3, .02), acr));
    const ROWS = Q.hi ? 6 : 4, PER = Q.hi ? 12 : 8, N = ROWS * PER;
    const tape = std({ color: '#cdbfb2', roughness: .8 });
    const lg = new THREE.TubeGeometry(lashCurve(.24, .7), 10, .0042, 5);
    const im = new THREE.InstancedMesh(lg, black, N); im.castShadow = Q.hi; im.frustumCulled = false; im.renderOrder = 2; const d0 = new THREE.Object3D(); let i = 0;
    for (let r = 0; r < ROWS; r++) {
      const z = -.38 + r * (.76 / (ROWS - 1));
      const tp = mesh(new THREE.BoxGeometry(1.4, .006, .05), tape, false); tp.position.set(0, .03, z); G.add(tp);
      for (let c = 0; c < PER; c++) { d0.position.set(-.62 + c * (1.24 / (PER - 1)), .035, z); d0.rotation.set(0, (c / (PER - 1) - .5) * .5, 0); d0.scale.setScalar(.8 + r * .08); d0.updateMatrix(); im.setMatrixAt(i++, d0.matrix); }
    }
    G.add(im); parts.push(G); }
  // 3 volume fan — 5 волокон из одной точки
  { const G = new THREE.Group(), black = phys({ color: '#120d12', roughness: .28, clearcoat: .8, clearcoatRoughness: .2 });   // свой материал: затемнение соседей не гасит ресницы плашки
    const base = mesh(new THREE.SphereGeometry(.03, 12, 10), black); G.add(base);
    for (let k = 0; k < 5; k++) { const arm = new THREE.Group(); arm.add(mesh(new THREE.TubeGeometry(lashCurve(.72, .45), 20, .0055, 6), black)); G.add(arm); fanArms.push(arm); }
    parts.push(G); }
  // 4 isolation tweezers
  { const G = new THREE.Group();
    const sh = new THREE.Shape(); sh.moveTo(0, -.05); sh.lineTo(1.3, -.012); sh.lineTo(1.36, 0); sh.lineTo(1.3, .012); sh.lineTo(0, .05); sh.lineTo(-.04, 0); sh.lineTo(0, -.05);
    const ag = new THREE.ExtrudeGeometry(sh, { depth: .025, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 2 }); ag.translate(0, 0, -.0125);
    const a1 = mesh(ag, chrome), a2 = mesh(ag, chrome); a1.rotation.y = .045; a2.rotation.y = -.045; a1.position.z = .012; a2.position.z = -.012;
    const hinge = mesh(new THREE.CylinderGeometry(.055, .055, .09, 20), chrome); hinge.rotation.x = Math.PI / 2;
    G.add(a1, a2, hinge); G.userData.arms = [a1, a2]; parts.push(G); }
  // 5 lift shields + янтарная баночка без этикетки
  { const G = new THREE.Group();
    const rosa = phys({ color: '#F2A7B8', roughness: .55, sheen: .6, sheenColor: new THREE.Color('#ffd6e0'), clearcoat: .3 });
    [-1, 1].forEach(s => { const c = new THREE.CatmullRomCurve3([V(-.32, 0, 0), V(-.14, .07 * s, .03), V(.08, -.03 * s, .05), V(.3, .06 * s, 0)]);
      const tb = mesh(new THREE.TubeGeometry(c, 30, .07, 14), rosa); tb.scale.set(1, .55, 1); tb.position.set(0, .04, s * .13); G.add(tb); });
    const amber = Q.hi ? phys({ color: '#b5611c', transmission: .55, thickness: .3, roughness: .12, ior: 1.5 }) : std({ color: '#9a5218', roughness: .2 });
    const jar = mesh(new THREE.CylinderGeometry(.11, .11, .22, 28), amber); jar.position.set(.55, .11, -.05); G.add(jar);
    const lid = mesh(new THREE.CylinderGeometry(.115, .115, .07, 28), std({ color: '#1f1320', roughness: .5 })); lid.position.set(.55, .255, -.05); G.add(lid);
    parts.push(G); }
  // 6 henna bowl & angled brush
  { const G = new THREE.Group(), pts = [];
    for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new THREE.Vector2(.12 + .2 * Math.sin(t * Math.PI / 2), t * .2)); }
    for (let k = 12; k >= 0; k--) { const t = k / 12; pts.push(new THREE.Vector2(.1 + .18 * Math.sin(t * Math.PI / 2), .02 + t * .17)); }
    G.add(mesh(new THREE.LatheGeometry(pts, Q.hi ? 48 : 24), phys({ color: '#fbf7f2', roughness: .3, clearcoat: .6, side: THREE.DoubleSide })));
    const pg = new THREE.CircleGeometry(.27, Q.hi ? 40 : 20), pp = pg.attributes.position;
    for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i); pp.setZ(i, .012 * Math.sin(x * 40) * Math.cos(y * 33) + .01 * (1 - (x * x + y * y) / .07)); }
    pg.computeVertexNormals(); pg.rotateX(-Math.PI / 2);
    const paste = mesh(pg, phys({ color: '#4a2a18', roughness: .35, clearcoat: .5 }), false); paste.position.y = .15; G.add(paste);
    const brush = new THREE.Group();
    brush.add(mesh(new THREE.CylinderGeometry(.018, .024, .9, 12).translate(0, .45, 0), std({ color: '#1f1320', roughness: .4 })));
    brush.add(mesh(new THREE.CylinderGeometry(.026, .022, .12, 14).translate(0, -.05, 0), chrome.clone()));
    const br = mesh(new THREE.BoxGeometry(.06, .07, .02), std({ color: '#3b2418', roughness: .8 })); br.position.set(.008, -.14, 0); br.rotation.z = .55; brush.add(br);
    brush.rotation.z = -1.25; brush.position.set(.38, .2, .05); G.add(brush);
    parts.push(G); }
  return { parts, fanArms };
}

export function initBancada(root, mode = 'scroll') {
  const cv = root.querySelector('.k3-cv'); if (!cv) return;
  const mob = matchMedia('(max-width: 760px)').matches || matchMedia('(pointer:coarse)').matches, RM = !!MB.RM, SCROLL = mode === 'scroll';
  const Q = { hi: !mob, dpr: Math.min(devicePixelRatio || 1, mob ? 1.25 : 1.75) };
  const loadEl = root.querySelector('.k3-load'), loadN = root.querySelector('.k3-load-n');
  const setLoad = v => { if (loadN) loadN.textContent = String(Math.round(v * 100)).padStart(3, '0'); };
  setLoad(.35);
  let Rr;
  try { Rr = new THREE.WebGLRenderer({ canvas: cv, antialias: !mob, powerPreference: 'high-performance', alpha: false }); if (!Rr.capabilities.isWebGL2) throw 0; }
  catch (e) { root.classList.add('no-gl'); return; }
  Rr.setPixelRatio(Q.dpr); Rr.toneMapping = THREE.ACESFilmicToneMapping; Rr.toneMappingExposure = .8; Rr.outputColorSpace = THREE.SRGBColorSpace;
  Rr.shadowMap.enabled = Q.hi; Rr.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene();
  S.background = tex(16, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d9c4ad'); g.addColorStop(1, '#efe2d3'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  S.fog = new THREE.Fog('#d8c5b1', 22, 44);
  const pm = new THREE.PMREMGenerator(Rr); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .55;
  const C = new THREE.PerspectiveCamera(34, 1, .05, 80);
  const hemi = new THREE.HemisphereLight('#fff6ec', '#c8a888', .75); S.add(hemi);
  const key = new THREE.DirectionalLight('#ffeedb', 2.2); key.position.set(-5, 8, 6); key.castShadow = Q.hi; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 8, bottom: -2, near: .5, far: 30 }); key.shadow.bias = -.0004; key.shadow.normalBias = .02; S.add(key);
  const rim = new THREE.DirectionalLight('#f2a7b8', 2.2); rim.position.set(5, 5, -5); S.add(rim);
  const rim2 = new THREE.DirectionalLight('#9fc4ff', 1.2); rim2.position.set(-6, 3, -4); S.add(rim2);

  // стол, стена, тень монстеры, кольцевая лампа
  const table = mesh(new THREE.BoxGeometry(11, .3, 4.4), std({ map: oakTex(), roughness: .55 }), false); table.position.set(0, -.15, .6);
  const skirt = mesh(new THREE.BoxGeometry(11, 3, .1), std({ color: '#b98a55', roughness: .7 }), false); skirt.position.set(0, -1.8, 2.75); S.add(skirt, table);   // r4: под столом нет пустоты
  const wt = wallTex(); wt.wrapS = THREE.RepeatWrapping; wt.repeat.set(2.4, 1);
  const wall = mesh(new THREE.PlaneGeometry(26, 9), std({ map: wt, color: '#e2d0bd', roughness: .95 }), false); wall.position.set(0, 2.2, -2.6); S.add(wall);
  const leaf = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), new THREE.MeshBasicMaterial({ map: leafTex(), transparent: true, opacity: .12, depthWrite: false })); leaf.position.set(3.8, 2.2, -2.58); S.add(leaf);
  const lamp = new THREE.Group(); lamp.position.set(-3.6, 0, -1.9); S.add(lamp);
  lamp.add(mesh(new THREE.CylinderGeometry(.03, .03, 2.6, 10).translate(0, 1.3, 0), std({ color: '#1f1320', roughness: .4 })));
  const ringM = new THREE.MeshStandardMaterial({ color: '#fff6ea', emissive: '#fff1dc', emissiveIntensity: 1.2 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.6, .055, 16, 72), ringM); ring.position.y = 3.0; lamp.add(ring);
  const ringL = new THREE.PointLight('#ffe9cf', 6, 12, 1.4); ringL.position.set(-3.6, 3.0, -1.4); S.add(ringL);
  const contact = mesh(new THREE.PlaneGeometry(8, 3), new THREE.MeshBasicMaterial({ map: tex(256, 128, x => { const gr = x.createRadialGradient(128, 64, 8, 128, 64, 128); gr.addColorStop(0, 'rgba(60,30,15,.28)'); gr.addColorStop(1, 'rgba(60,30,15,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 128); }), transparent: true, depthWrite: false }), false);
  contact.rotation.x = -Math.PI / 2; contact.position.set(0, .004, .5); S.add(contact);

  const rig = new THREE.Group(); S.add(rig);
  const { parts, fanArms } = buildKit(Q); parts.forEach(p => rig.add(p));
  setLoad(.7);
  parts.forEach(part => { const mats = new Map(); part.traverse(o => { if (!o.material) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!mats.has(m)) mats.set(m, { m, o: m.opacity }); }); });
    part.userData.mats = [...mats.values()]; part.userData.mats.forEach(q => { q.m.transparent = true; }); part.userData.dim = 0; });

  // позы: на столе (home) → колонна (col) → ряд (row)
  const R = (x, y, z) => new THREE.Euler(x, y, z);
  const HOME = [{ p: V(-2.3, .11, .3), r: R(0, .3, 0) }, { p: V(-2.25, .25, .32), r: R(0, 0, 0) }, { p: V(-.9, .05, .45), r: R(0, -.15, 0) }, { p: V(-.8, .09, .55), r: R(-Math.PI / 2 + .02, 0, -.9) },
    { p: V(.35, .03, .9), r: R(-Math.PI / 2, 0, .45) }, { p: V(1.45, .05, .35), r: R(0, -.4, 0) }, { p: V(2.6, 0, .4), r: R(0, .3, 0) }];
  const COLY = [.75, 1.6, 2.45, 3.35, 4.3, 5.1, 5.95];
  const COL = [R(.9, .5, 0), R(.2, 0, 0), R(.4, .25, 0), R(0, .3, 0), R(.3, .4, -.25), R(.7, -.5, .1), R(.45, .5, 0)];
  const ROW = (i, P) => ({ p: P ? V(-1.2 + (i % 4) * .8, HOME[i].p.y + (i === 1 ? -.14 : 0), 1.5 - Math.floor(i / 4) * .9) : V(-3 + i * 1.0, HOME[i].p.y + (i === 1 ? -.14 : 0), 1.25), r: HOME[i].r });
  const LEFT = [true, false, true, false, true, false, true];
  const ANCH = [V(-.45, 0, 0), V(.16, .12, 0), V(-.85, 0, 0), V(.08, .66, .2), V(-.05, 0, 0), V(.55, .2, 0), V(-.3, .15, 0)];
  const explodeAt = (p, i) => SCROLL ? span(p, .08 + i * .008, .26 + i * .008) : 0;
  const rowAt = (p, i) => SCROLL ? clamp((p - .74 - i * .012) / .1) : 0;
  const focusAt = p => (p < .3 || p >= .72) ? -1 : clamp(Math.floor((p - .3) / .06), 0, 6);
  let W = 1, H = 1;
  const port = () => W / H < .8;
  const wide = () => { const a = W / H; return a < .6 ? 1.7 : a < .8 ? 1.45 : a < 1.2 ? 1.18 : a < 1.5 ? 1.05 : 1; };
  const colPos = (i, P) => V(P ? 0 : .6, COLY[i], 0);
  function camKeys() {
    const k = wide(), P = port();
    const all = P ? { pos: V(1.6, 3.6, 17.5), look: V(0, 2.5, 0) } : { pos: V(2.6, 4.2, 13.2 * k), look: V(-.5, 3.4, 0) };
    const ks = P ? [{ p: 0, pos: V(0, 3.6, 9.6), look: V(0, -.9, 0) }, { p: .06, pos: V(.3, 3.4, 9.2), look: V(0, -.9, 0) }, { p: .14, pos: V(.8, 3.6, 12), look: V(0, .6, 0) }, { p: .28, ...all }]
      : [{ p: 0, pos: V(.8, 2.6, 7.4 * k), look: V(.2, .5, 0) }, { p: .06, pos: V(.4, 2.4, 6.9 * k), look: V(.2, .55, 0) }, { p: .14, pos: V(2, 3.2, 9.6 * k), look: V(-.2, 2, 0) }, { p: .28, ...all }];
    const DIR = [V(.5, .5, .9), V(.5, .3, .9), V(.4, .5, .9), V(.6, .2, .8), V(.5, .4, .9), V(.5, .4, .9), V(.4, .5, .9)], DIST = [3.6, 2.6, 5.6, 3.8, 4.2, 3.9, 3.8];
    for (let li = 0; li < 7; li++) { const c = colPos(li, P), a = .3 + li * .06, dir = DIR[li].clone().normalize();
      const pos = c.clone().add(dir.multiplyScalar(DIST[li] * (P ? 1.5 : 1))), look = c.clone().add(V(P ? 0 : -.55, P ? -.55 : 0, 0));
      ks.push({ p: a + .012, pos, look }, { p: a + .046, pos: pos.clone(), look: look.clone() }); }
    ks.push({ p: .74, ...all }, P ? { p: .88, pos: V(0, 3.6, 9.8), look: V(0, -.9, 0) } : { p: .88, pos: V(.6, 2.5, 8.2 * k), look: V(-.6, .55, 0) },
      P ? { p: 1, pos: V(-.8, 3.6, 10), look: V(-.4, -.8, 0) } : { p: 1, pos: V(-.4, 2.6, 8.6 * k), look: V(-1.1, .8, 0) });
    return ks;
  }
  let KEYS = [];
  function camAt(p) {
    let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++) if (p >= KEYS[i].p && p <= KEYS[i + 1].p) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = ss((p - a.p) / ((b.p - a.p) || 1));
    return { pos: a.pos.clone().lerp(b.pos, t), look: a.look.clone().lerp(b.look, t) };
  }

  let comp = null, grade = null, bloom = null;
  if (Q.hi) try {
    comp = new EffectComposer(Rr); comp.addPass(new RenderPass(S, C));
    bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), .18, .4, .97); comp.addPass(bloom);
    comp.addPass(new OutputPass());
    grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uWarm: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D tDiffuse;uniform float uTime,uWarm;uniform vec2 uRes;varying vec2 vUv;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 q=vUv-.5;q.x*=uRes.x/uRes.y;float d=length(q);
          c.rgb*=mix(.6,1.,smoothstep(1.,.2,d));c.rgb=(c.rgb-.5)*1.08+.5;
          c.rgb=mix(c.rgb,c.rgb*vec3(1.06,.98,.92),.35+uWarm*.3);
          c.rgb+=uWarm*.015*vec3(1.,.8,.55)*smoothstep(.8,.0,length(vUv-vec2(.2,.7)));
          c.rgb+=(h(vUv*uRes+uTime)-.5)*.028;gl_FragColor=c;}` });
    comp.addPass(grade);
  } catch (e) { comp = null; }
  function size() { W = cv.clientWidth || 1; H = cv.clientHeight || 1; Rr.setSize(W, H, false); C.aspect = W / H; C.updateProjectionMatrix(); if (comp) { comp.setSize(W, H); comp.setPixelRatio(Q.dpr); } if (grade) grade.uniforms.uRes.value.set(W, H); KEYS = camKeys(); }
  addEventListener('resize', size); size();
  // r3: прогрев шейдеров сразу при загрузке модуля (во время прелоадера), чтобы вход в секцию был без провиса
  try { Rr.compile(S, C); if (comp) comp.render(); else Rr.render(S, C); } catch (e) {}

  const labs = SCROLL ? [...root.querySelectorAll('.klab')] : [];
  const svg = root.querySelector('.k3-lines'), lines = [];
  if (svg) labs.forEach(() => { const l = document.createElementNS('http://www.w3.org/2000/svg', 'path'), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 4.5); svg.append(l, c); lines.push([l, c]); });
  const head = root.querySelector('.k3-head'), panel = root.querySelector('.k3-panel'), end = root.querySelector('.k3-end'), prog = [...root.querySelectorAll('.kp-sl i')];
  const kpN = root.querySelector('[data-kp-n]'), kpT = root.querySelector('[data-kp-t]'), kpD = root.querySelector('[data-kp-d]'), kpP = root.querySelector('[data-kp-p]');
  const endH = end && end.querySelector('.ff'), PART = (window.MB_CFG || {}).part || 'PART';
  const sec = root.closest('section') || root;
  const sTop = () => sec.getBoundingClientRect().top + scrollY;
  const goPart = li => { const p = .3 + (li + .5) * .06, y = sTop() + p * (sec.offsetHeight - innerHeight); MB.lenis ? MB.lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: 'smooth' }); };
  let hoverDom = -1;
  labs.forEach((b, k) => { b.addEventListener('click', () => goPart(k)); b.addEventListener('mouseenter', () => hoverDom = k); b.addEventListener('mouseleave', () => hoverDom = -1); });

  const spr = parts.map(() => ({ x: 0, v: 0 })), tilt = { x: 0, y: 0, vx: 0, vy: 0 };
  const mouse = new THREE.Vector2(9, 9), ray = new THREE.Raycaster(); let hover = -1, mx = .5, my = .5;
  root.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; mouse.set(mx * 2 - 1, -(my * 2 - 1)); });
  root.addEventListener('pointerleave', () => { mouse.set(9, 9); hover = -1; MB.cursorLabel && MB.cursorLabel(null); });
  const boxes = parts.map(() => new THREE.Box3());
  function pick() {
    if (mouse.x > 5) return -1; ray.setFromCamera(mouse, C); let best = -1, bd = 1e9; const hit = new THREE.Vector3();
    parts.forEach((l, i) => { if (!l.visible) return; boxes[i].setFromObject(l).expandByScalar(.02); if (ray.ray.intersectBox(boxes[i], hit)) { const d = hit.distanceTo(C.position); if (d < bd) { bd = d; best = i; } } });
    return best;
  }
  cv.addEventListener('click', () => { if (SCROLL && hover >= 0 && explodeAt(ps, hover) > .5 && rowAt(ps, hover) < .5) goPart(hover); else if (hover >= 0) spr[hover].v += 3; });
  root.addEventListener('touchstart', () => { parts.forEach((_, i) => spr[i].v += 1 + i * .2); }, { passive: true });

  const P0 = MB.PP; const frozen = P0 != null && SCROLL;
  function progress() { if (!SCROLL) return 0; const r = sec.getBoundingClientRect(); return clamp(-r.top / Math.max(1, sec.offsetHeight - innerHeight)); }
  let lastR = 0, ps = frozen ? +P0 : progress(), vis = true, last = performance.now(), clock = 0, lastF = -2, slowT = 0, fastT = 0, fAmt = 0, endOn = false, frames = 0;
  new IntersectionObserver(([e]) => vis = e.isIntersecting, { rootMargin: '15% 0px' }).observe(root);
  const tmp = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();

  function pose(p, dt) {
    const f = SCROLL ? focusAt(p) : -1, kf = frozen || RM ? 1 : 1 - Math.exp(-6 * dt), P = port();
    fAmt += ((f >= 0 ? 1 : 0) - fAmt) * kf;
    rig.rotation.set(0, SCROLL ? 0 : Math.sin(clock * .3) * .28, 0);
    parts.forEach((Pt, i) => {
      const e = explodeAt(p, i), r = backOut(rowAt(p, i)), h = P ? { p: V(HOME[i].p.x * .42, HOME[i].p.y, HOME[i].p.z + [-.3, -.3, .2, .2, -.1, .6, -.2][i]), r: HOME[i].r } : HOME[i], cp = colPos(i, P), rw = ROW(i, P);   // r4: на портрете набор компактнее
      Pt.userData.f = (Pt.userData.f || 0) + ((i === f ? 1 : 0) - (Pt.userData.f || 0)) * kf;
      const lift = spr[i].x + Pt.userData.f * .06;
      tmp.copy(h.p).lerp(cp, e); tmp.lerp(rw.p, r); tmp.y += lift + Math.sin(Math.PI * clamp(r)) * .5 * (1 - clamp(r));
      Pt.position.copy(tmp);
      qa.setFromEuler(h.r); qb.setFromEuler(COL[i]); qc.setFromEuler(rw.r);
      Pt.quaternion.copy(qa).slerp(qb, e).slerp(qc, clamp(r));
      if (e > .01 && r < .99) Pt.rotateY(Math.sin(clock * .5 + i) * .05 * e);
      const dim = fAmt * (1 - Pt.userData.f);
      if (Math.abs(dim - Pt.userData.dim) > .002) { Pt.userData.dim = dim; Pt.userData.mats.forEach(q => { q.m.opacity = q.o * (1 - dim); }); Pt.visible = dim < .98; }
    });
    // веер раскрывается 0 → 40° (больше при hover), пинцет чуть приоткрывается в разлёте
    const e3 = explodeAt(p, 3) * (1 - clamp(rowAt(p, 3))), spread = (SCROLL ? e3 * .7 : .45) + spr[3].x * 2;
    fanArms.forEach((a, k) => { a.rotation.set(0, 0, (k - 2) * spread * .2); a.rotation.x = (k - 2) * .04; });
    const e4 = explodeAt(p, 4) * (1 - clamp(rowAt(p, 4))); parts[4].userData.arms[0].rotation.y = .045 + e4 * .06 + spr[4].x; parts[4].userData.arms[1].rotation.y = -.045 - e4 * .06 - spr[4].x;
    parts[1].userData.sprite.material.opacity = .55 + .45 * Math.sin(clock * 2.2) * .5 + .2;
    // финал: кольцевая лампа вспыхивает
    const flare = SCROLL ? span(p, .86, .97) : .3;
    ringM.emissiveIntensity = 1.3 + flare * .9; ringL.intensity = 3.5 + flare * 1.8; key.intensity = 2.1 - flare * .6;
    if (bloom) bloom.strength = .18 + flare * .08;
    if (grade) grade.uniforms.uWarm.value = flare;
    if (SCROLL) { const c = camAt(p); C.position.copy(c.pos); C.lookAt(c.look); }
    else { const k = wide(); C.position.set(P ? 0 : 1.6, P ? 3.4 : 2.6, P ? 11.5 : 7.6 * k); C.lookAt(P ? 0 : -.9, P ? 1.2 : .6, 0); }
    return { f };
  }

  function labels(p, st) {
    if (!SCROLL) return;
    if (head) head.style.opacity = String(1 - span(p, .06, .12));
    const eo = p > .9;
    if (end && eo !== endOn) { endOn = eo; end.classList.toggle('is-on', eo); if (endH && MB.fio) MB.fio(endH, eo, !eo); }
    const show = span(p, .2, .28) * (1 - span(p, .72, .76));
    prog.forEach((s, k) => s.classList.toggle('on', st.f >= k));
    if (panel) panel.classList.toggle('is-on', st.f >= 0);
    if (st.f !== lastF) { lastF = st.f; if (st.f >= 0 && labs[st.f]) { const b = labs[st.f]; kpN.textContent = PART + ' 0' + (st.f + 1) + ' / 07'; kpT.textContent = b.querySelector('b').textContent; kpD.textContent = b.querySelectorAll('span')[1].textContent; kpP.textContent = (b.querySelector('em') || {}).textContent || ''; } }
    if (!labs.length || getComputedStyle(labs[0].parentElement).display === 'none') return;
    const pts = labs.map((_, k) => { tmp.copy(ANCH[k]); parts[k].localToWorld(tmp); tmp.project(C); return { k, x: (tmp.x * .5 + .5) * W, y: (-tmp.y * .5 + .5) * H, left: LEFT[k] }; });
    ['L', 'R'].forEach(sd => {
      const col = pts.filter(q => (sd === 'L') === q.left).sort((a, b) => a.y - b.y); let minY = 110;
      col.forEach(q => { q.ly = Math.max(minY, Math.min(H - 130, q.y - 30)); minY = q.ly + 86; });
      for (let k = col.length - 1, maxY = H - 130; k >= 0; k--) { col[k].ly = Math.min(col[k].ly, maxY); maxY = col[k].ly - 86; }
    });
    pts.forEach(q => {
      const el = labs[q.k], lx = q.left ? Math.max(16, Math.min(W * .3, q.x - 340)) : Math.min(W - 262, Math.max(W * .6, q.x + 120));
      const off = st.f >= 0 && st.f !== q.k, o = off ? 0 : show;
      const on = o > .5;   // r3: выноски непрозрачные — показ/скрытие короткой CSS-анимацией, без полупрозрачной середины
      el.style.transform = `translate(${lx.toFixed(1)}px,${q.ly.toFixed(1)}px)`; el.classList.toggle('is-on', on); el.style.pointerEvents = on ? 'auto' : 'none';
      el.classList.toggle('is-focus', st.f === q.k || hoverDom === q.k || hover === q.k);
      const [ln, c] = lines[q.k], ax = q.left ? lx + 246 : lx, ay = q.ly + 26, cx2 = (ax + q.x) / 2;
      ln.setAttribute('d', `M${ax.toFixed(1)} ${ay.toFixed(1)}C${cx2.toFixed(1)} ${ay.toFixed(1)} ${cx2.toFixed(1)} ${q.y.toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`); ln.style.opacity = on ? .9 : 0;
      c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); c.style.opacity = on ? 1 : 0;
    });
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const idle = SCROLL && Math.abs((frozen ? +P0 : progress()) - ps) < 1e-4 && hover < 0 && hoverDom < 0 && spr.every(q => Math.abs(q.v) < 1e-3) && fAmt < .01;
    if (idle && now - lastR < 32) return; lastR = now;
    const dtr = (now - last) / 1000, dt = Math.max(0, Math.min(.05, dtr)); last = now;
    if (!vis || document.hidden) return;
    if (dtr > 1 / 28 && !idle) { slowT += dtr; fastT = 0; if (slowT > 1 && Q.dpr > .9) { Q.dpr = Math.max(.9, Q.dpr - .12); Rr.setPixelRatio(Q.dpr); size(); slowT = 0; } }
    else { fastT += dtr; slowT = 0; if (fastT > 4 && Q.dpr < Math.min(devicePixelRatio || 1, mob ? 1.25 : 1.75)) { Q.dpr = Math.min(Q.dpr + .06, mob ? 1.25 : 1.75); Rr.setPixelRatio(Q.dpr); size(); fastT = 0; } }
    if (!frozen && !RM) clock += dt;
    const target = frozen ? +P0 : progress();
    ps += (target - ps) * (frozen || RM ? 1 : 1 - Math.exp(-5 * dt));
    hover = RM ? -1 : pick();
    if (hover >= 0 && MB.cursorLabel) MB.cursorLabel('part');
    parts.forEach((_, i) => { const s = spr[i], goal = (i === hover || i === hoverDom) ? .14 : 0; s.v += ((goal - s.x) * 190 - s.v * 19) * dt; s.x += s.v * dt; });
    const tx = mouse.x > 5 ? 0 : (my - .5) * .05, ty = mouse.x > 5 ? 0 : (mx - .5) * .12;
    tilt.vx += ((tx - tilt.x) * 38 - tilt.vx * 8.5) * dt; tilt.x += tilt.vx * dt; tilt.vy += ((ty - tilt.y) * 38 - tilt.vy * 8.5) * dt; tilt.y += tilt.vy * dt;
    const st = pose(ps, dt);
    if (!RM) { rig.rotation.x += tilt.x; rig.rotation.y += tilt.y; }
    labels(ps, st);
    if (grade) grade.uniforms.uTime.value = frozen ? 1 : clock;
    if (comp) comp.render(); else Rr.render(S, C);
    if (++frames === 2) { setLoad(1); if (loadEl) loadEl.classList.add('is-done'); }
  }
  requestAnimationFrame(frame);
  root.classList.add('gl-ok');
  MB.bancada = MB.bancada || []; MB.bancada.push({ mode, get p() { return ps; }, dbg: () => ({ cam: C.position.toArray().map(v => +v.toFixed(2)), parts: parts.map(l => l.position.toArray().map(v => +v.toFixed(3))) }) });
}
