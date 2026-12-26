// Builds the product pictures as small 3D scenes. Used by render.js.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const S = window.SIZE || [900, 900];
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setSize(S[0], S[1]); r.setPixelRatio(1.5);
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
document.body.append(r.domElement);
const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;

const M = (c, rough = .5, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, ...o });
const white = M('#fbfaf8', .35, { clearcoat: .4, clearcoatRoughness: .3 });
const clear = M('#eef7fa', .05, { transparent: true, opacity: .28, side: THREE.DoubleSide, depthWrite: false });
const box = (w, h, d, m, rad = .04) => mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(rad, w / 2.1, h / 2.1, d / 2.1)), m);
const cyl = (a, b, h, m, open = false) => mesh(new THREE.CylinderGeometry(a, b, h, 48, 1, open), m);
function mesh(g, m) { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x; }
const G = (...k) => { const g = new THREE.Group(); g.add(...k); return g; };
const at = (o, x, y, z) => (o.position.set(x, y, z), o);
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
}
const print = (w, h, draw, px = 300) => { const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ map: tex(w * px, h * px, draw), roughness: .55 })); m.castShadow = false; return m; };
const flat = o => (o.rotation.x = -Math.PI / 2, o);
const PADS = ['#F2C230', '#E58A2B', '#D9503F', '#C2477F', '#7A5BB5', '#3E77BF', '#3FA79B', '#9AB63C'];

function carton(name, col, deep, w = 2.3, h = 2.9, d = .85) {
  const front = tex(920, 1160, (c, W, H) => {
    c.fillStyle = '#fffdf9'; c.fillRect(0, 0, W, H);
    c.fillStyle = deep; c.fillRect(0, 0, W, H * .56);
    c.fillStyle = '#fff'; c.textBaseline = 'alphabetic';
    let fs = 128, lines; const words = name.split(' ');
    for (; fs > 60; fs -= 4) {
      c.font = `700 ${fs}px Gabarito`; lines = ['']; 
      for (const q of words) { const t = (lines.at(-1) + ' ' + q).trim(); if (c.measureText(t).width > W - 130) lines.push(q); else lines[lines.length - 1] = t; }
      if (lines.length <= 4 && lines.every(l => c.measureText(l).width <= W - 130) && lines.length * fs * 1.02 < H * .46) break;
    }
    lines.filter(Boolean).forEach((l, i) => c.fillText(l, 65, 75 + fs * .8 + i * fs * 1.02));
    const n = 6, pw = (W - 130) / n; const s = [...name].reduce((a, x) => a + x.charCodeAt(0), 0);
    for (let i = 0; i < n; i++) { c.fillStyle = PADS[(i + s) % 8]; c.fillRect(65 + i * pw, H * .64, pw - 14, pw - 14); }
    c.fillStyle = '#2A1533'; c.font = '600 50px Figtree'; c.fillText('Home test kit', 65, H * .885);
    c.font = '500 34px Figtree'; c.fillText('Read the leaflet before use', 65, H * .935);
  });
  const side = M(deep, .5), top = M(deep, .5);
  const b = mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, top, new THREE.MeshPhysicalMaterial({ map: front, roughness: .45, clearcoat: .25 }), side]);
  return at(G(b), 0, h / 2, 0);
}
const tube = (rad, h, liquid, cap, fill = .55) => {
  const g = G(at(cyl(rad * .86, rad * .86, h * fill, M(liquid, .15, { transparent: true, opacity: .88 })), 0, h * fill / 2 + .03, 0), at(cyl(rad, rad, h, clear, true), 0, h / 2, 0), at(cyl(rad, rad, .04, M('#eef7fa', .1, { transparent: true, opacity: .6 })), 0, .02, 0), at(cyl(rad * 1.15, rad * 1.15, h * .2, M(cap, .4)), 0, h * 1.06, 0));
  return g;
};
const stripTex = (n, off) => (c, W, H) => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); for (let i = 0; i < n; i++) { c.fillStyle = PADS[(i + off) % 8]; const s = W * .74; c.fillRect(W * .13, H * .03 + i * s * 1.32, s, s); } };
const strips = (n, w, l) => {
  const g = new THREE.Group();
  for (let k = 0; k < 3; k++) { const s = G(at(box(w, .03, l, white, .012), 0, .015, 0), at(flat(print(w * .96, l * .97, stripTex(n, k * 2), 400)), 0, .032, 0)); s.position.set((k - 1) * w * 1.7, 0, Math.abs(k - 1) * .1); s.rotation.y = -(k - 1) * .13; g.add(s); }
  return g;
};
const swabStick = () => { const g = G(cyl(.03, .03, 1.7, white)); const t = mesh(new THREE.CapsuleGeometry(.075, .2, 8, 24), M('#ffffff', 1)); t.position.y = .92; g.add(t); g.rotation.z = Math.PI / 2; return at(G(g), 0, .08, 0); };

// Each prop sits on y = 0. The second value is roughly how wide it is.
const P = {
  stick: (a) => [G(at(box(.36, .14, 1.9, white, .07), 0, .07, 0), at(flat(print(.2, .5, (c, W, H) => { c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, W, H); c.fillStyle = '#C2477F'; c.fillRect(W * .1, H * .3, W * .8, H * .07); })), 0, .143, -.1), at(box(.38, .16, .6, M(a.deep, .4), .07), 0, .08, .75)), .5],
  stick2: (a) => [G(at(box(.36, .14, 1.9, white, .07), 0, .07, 0), at(box(.38, .16, .6, M(a.deep, .4), .07), 0, .08, .75), at(flat(print(.2, .5, (c, W, H) => { c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, W, H); })), 0, .143, -.1)), .5],
  cassette: (a) => [G(at(box(.72, .16, 1.9, white, .07), 0, .08, 0), at(flat(print(.26, .62, (c, W, H) => { c.fillStyle = '#cfc8ba'; c.fillRect(0, 0, W, H); c.fillStyle = '#fbf9f4'; c.fillRect(W * .1, H * .05, W * .8, H * .9); c.fillStyle = '#C2477F'; c.fillRect(W * .1, H * .28, W * .8, H * .06); })), 0, .163, -.2), at(cyl(.13, .13, .02, M('#d8d2c6', .8)), 0, .16, .55)), .8],
  ustrips: () => [strips(7, .2, 1.9), .95],
  wstrips: () => [strips(5, .26, 1.9), 1.1],
  phcard: () => [at(flat(print(1.1, .8, (c, W, H) => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); ['#F2C230', '#C9C03A', '#8FB04A', '#4F9A6A', '#3E77BF'].forEach((q, i) => { c.fillStyle = q; c.fillRect(W * .06 + i * W * .18, H * .2, W * .16, H * .4); c.fillStyle = '#2A1533'; c.font = '600 30px Figtree'; c.fillText(['4.0', '4.5', '5.0', '6.0', '7.0'][i], W * .08 + i * W * .18, H * .82); }); })), 0, .02, 0), 1.15],
  cup: () => [G(at(cyl(.44, .36, .42, M('#F0CB55', .15, { transparent: true, opacity: .85 })), 0, .24, 0), at(cyl(.52, .38, .95, clear, true), 0, .48, 0), at(cyl(.38, .38, .05, clear), 0, .03, 0), at(mesh(new THREE.TorusGeometry(.52, .025, 12, 64), white).rotateX(Math.PI / 2), 0, .95, 0)), 1.05],
  glass: () => [G(at(cyl(.4, .35, .85, M('#BFE6F2', .05, { transparent: true, opacity: .6 })), 0, .5, 0), at(cyl(.46, .38, 1.25, clear, true), 0, .63, 0), at(cyl(.38, .38, .08, M('#dff1f6', .05, { transparent: true, opacity: .6 })), 0, .04, 0)), .95],
  swab: () => [swabStick(), 1.0],
  swabtube: (a) => [tube(.17, 1.5, '#F7F0F2', a.deep, .3), .45],
  tube: (a) => [tube(.2, 1.35, '#BFD9EE', a.deep, .5), .5],
  vial: (a) => [tube(.24, .9, '#E88FA8', a.deep, .7), .55],
  vial2: () => [tube(.24, .9, '#F0C94A', '#2A1533', .7), .55],
  dropper: (a) => [G(at(cyl(.15, .17, .6, white), 0, .3, 0), at(mesh(new THREE.ConeGeometry(.12, .4, 32), M(a.deep, .4)), 0, .78, 0)), .45],
  bottle: (a) => [G(at(cyl(.36, .36, 1.05, M('#D6EEF5', .1, { transparent: true, opacity: .75 })), 0, .53, 0), at(cyl(.2, .36, .22, M('#D6EEF5', .1, { transparent: true, opacity: .75 })), 0, 1.16, 0), at(cyl(.25, .25, .26, M(a.deep, .4)), 0, 1.38, 0), at(cyl(.365, .365, .5, white, true), 0, .5, 0)), .8],
  bottle2: (a) => { const [g] = P.bottle(a); g.scale.setScalar(.75); return [G(g), .62]; },
  bacteria: () => [G(at(cyl(.4, .4, .75, M('#8E5BB0', .15, { transparent: true, opacity: .9 })), 0, .39, 0), at(cyl(.42, .42, 1.05, clear, true), 0, .53, 0), at(cyl(.45, .45, .24, white), 0, 1.15, 0)), .95],
  lancet: (a) => { const one = c => G(at(cyl(.1, .1, .42, M(c, .4)), 0, .21, 0), at(cyl(.05, .07, .18, white), 0, .5, 0)); const x = one(a.deep), y = one('#F2C230'); y.position.set(.3, .1, .18); y.rotation.z = Math.PI / 2; return [G(x, at(G(y), 0, 0, .15)), .6]; },
  bloodcard: () => [at(flat(print(1.0, 1.3, (c, W, H) => { c.fillStyle = '#fffdf8'; c.fillRect(0, 0, W, H); c.fillStyle = '#EADFD2'; c.fillRect(0, 0, W, H * .3); c.fillStyle = '#2A1533'; c.font = '600 30px Figtree'; c.fillText('Sample card', 24, 52); c.fillRect(24, 74, W * .5, 3); for (let i = 0; i < 4; i++) { const x = W * (.3 + .4 * (i % 2)), y = H * (.5 + .27 * (i >> 1)); c.strokeStyle = '#B9AFA5'; c.setLineDash([8, 6]); c.lineWidth = 3; c.beginPath(); c.arc(x, y, 40, 0, 7); c.stroke(); if (i < 3) { c.fillStyle = '#A3172E'; c.beginPath(); c.arc(x, y, 34, 0, 7); c.fill(); } } })), 0, .02, 0), 1.05],
  mailer: (a) => { const g = G(box(1.5, 1.0, .1, M('#fffaf0', .8), .03), at(print(1.44, .94, (c, W, H) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); c.fillStyle = a.deep; c.fillRect(0, 0, W, H * .16); c.fillStyle = '#2A1533'; c.font = '600 34px Figtree'; c.fillText('Prepaid return', 28, H * .42); c.fillRect(28, H * .56, W * .45, 5); c.fillRect(28, H * .68, W * .36, 5); c.strokeStyle = '#2A1533'; c.lineWidth = 4; c.strokeRect(W * .76, H * .3, W * .17, H * .3); }), 0, 0, .052)); g.rotation.x = -.95; g.position.set(0, .33, 0); return [G(g), 1.55]; },
  envelope: (a) => { const g = flat(print(.9, 1.3, (c, W, H) => { c.fillStyle = '#f3eee4'; c.fillRect(0, 0, W, H); c.fillStyle = a.deep; c.fillRect(0, 0, W, H * .14); c.strokeStyle = '#6B4329'; c.lineWidth = 3; for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(W * .42 + i * 3, H * .3); c.bezierCurveTo(W * .3 + i * 6, H * .5, W * .7 - i * 5, H * .6, W * .45 + i * 4, H * .88); c.stroke(); } })); return [at(G(g), 0, .02, 0), .95]; },
  scissors: () => { const m = M('#c9ccd2', .2, { metalness: .9 }), o = M('#D9304F', .4); const bl = s => { const g = G(at(box(.09, .04, 1.1, m, .02), 0, 0, -.5), at(mesh(new THREE.TorusGeometry(.17, .05, 12, 40), o).rotateX(Math.PI / 2), 0, 0, .35)); g.rotation.y = s * .22; return at(g, 0, .06 + (s > 0 ? .04 : 0), 0); }; return [G(bl(1), bl(-1)), .8]; },
  meter: () => [G(at(box(.95, .24, 1.45, M('#2A1533', .35, { clearcoat: .6 }), .11), 0, .12, 0), at(flat(print(.72, .62, (c, W, H) => { c.fillStyle = '#DDE8D8'; c.fillRect(0, 0, W, H); c.fillStyle = '#2A1533'; c.font = '700 92px Gabarito'; c.textAlign = 'center'; c.fillText('--', W / 2, H * .62); c.font = '600 22px Figtree'; c.fillText('Ready', W / 2, H * .85); })), 0, .243, -.28), at(cyl(.15, .15, .05, M('#F2C230', .4)), 0, .25, .36), at(box(.16, .03, .55, white, .01), 0, .12, -.9)), 1.05],
  breath: () => { const g = G(at(box(.85, .3, 1.75, M('#2A1533', .35, { clearcoat: .6 }), .14), 0, .15, 0), at(flat(print(.6, .5, (c, W, H) => { c.fillStyle = '#CFE3F7'; c.fillRect(0, 0, W, H); c.fillStyle = '#2A1533'; c.font = '700 64px Gabarito'; c.textAlign = 'center'; c.fillText('0.00', W / 2, H * .62); })), 0, .303, -.3), at(cyl(.17, .17, .05, M('#D9304F', .4)), 0, .31, .4)); const t = cyl(.1, .1, .6, white); t.rotation.z = Math.PI / 2; g.add(at(t, .6, .17, -.65)); return [g, 1.3]; },
  canister: (a) => [G(at(cyl(.7, .7, .42, M('#d9dbdf', .28, { metalness: .85 })), 0, .21, 0), at(cyl(.62, .62, .03, M('#3b3340', .95)), 0, .43, 0), at(mesh(new THREE.TorusGeometry(.67, .04, 12, 64), M('#e9eaee', .25, { metalness: .85 })).rotateX(Math.PI / 2), 0, .43, 0)), 1.45],
  petri: () => { const g = G(at(cyl(.7, .7, .1, M('#F3DFA2', .25)), 0, .08, 0), at(cyl(.75, .75, .2, clear, true), 0, .1, 0)); [[.1, .2, .16, '#5E7F55'], [-.3, -.1, .11, '#3F5A46'], [.3, -.3, .09, '#7C8F6C'], [-.1, -.42, .06, '#e9e6da'], [-.32, .34, .08, '#5E7F55']].forEach(([x, z, s, c]) => { const b = mesh(new THREE.SphereGeometry(s, 24, 16), M(c, 1)); b.scale.y = .3; g.add(at(b, x, .13, z)); }); return [g, 1.55]; },
  lead: () => { const b = G(at(box(1.35, .14, 1.0, M('#C9D9CF', .7), .02), 0, .07, 0), at(flat(print(.5, .4, (c, W, H) => { c.fillStyle = '#C9D9CF'; c.fillRect(0, 0, W, H); c.fillStyle = '#D9304F'; c.globalAlpha = .85; c.beginPath(); c.ellipse(W / 2, H / 2, W * .36, H * .3, .3, 0, 7); c.fill(); })), .1, .143, 0)); const s = cyl(.09, .09, .95, white), t = mesh(new THREE.CapsuleGeometry(.08, .1, 8, 24), M('#D9304F', 1)); t.position.y = -.52; const w = G(s, t); w.rotation.z = -.85; w.position.set(.55, .5, .05); b.add(w); return [b, 1.5]; },
  bag: () => { const g = G(box(1.0, .1, 1.2, M('#e9f3f6', .15, { transparent: true, opacity: .5 }), .05)); g.position.y = .06; const o = G(g, at(box(.4, .12, .34, M('#A89884', 1), .03), 0, .1, .1), at(box(1.0, .06, .1, M('#D9304F', .4), .02), 0, .1, -.55)); return [o, 1.1]; },
  gloves: () => { const m = M('#7FB2E5', .55); const hand = () => { const g = G(at(box(.5, .09, .6, m, .04), 0, .05, 0), at(box(.44, .09, .4, m, .04), 0, .05, .45)); for (let i = 0; i < 4; i++) { const f = mesh(new THREE.CapsuleGeometry(.055, .32 + (i % 3 ? .1 : 0), 6, 16), m); f.rotation.x = Math.PI / 2; g.add(at(f, -.19 + i * .126, .05, -.45)); } const t = mesh(new THREE.CapsuleGeometry(.06, .22, 6, 16), m); t.rotation.set(Math.PI / 2, 0, -.7); g.add(at(t, .33, .05, -.1)); return g; }; const a = hand(), b = hand(); b.position.set(.25, .1, .1); b.rotation.y = -.5; return [G(a, b), 1.1]; },
  badge: (a) => { const g = G(box(.8, 1.1, .16, white, .07), at(cyl(.27, .27, .05, M(a.deep, .5)).rotateX(Math.PI / 2), 0, -.12, .08), at(cyl(.2, .2, .06, M('#fff6de', .9)).rotateX(Math.PI / 2), 0, -.12, .085), at(box(.3, .1, .1, M('#c9ccd2', .2, { metalness: .9 }), .03), 0, .58, 0)); g.position.y = .56; g.rotation.x = -.1; return [G(g), .95]; },
  monitor: () => { const g = G(box(1.6, 1.15, .5, white, .16), at(print(1.3, .85, (c, W, H) => { c.fillStyle = '#2A1533'; c.fillRect(0, 0, W, H); c.fillStyle = '#FFCB3D'; c.font = '700 120px Gabarito'; c.fillText('612', 30, 135); c.fillStyle = '#fff'; c.font = '500 30px Figtree'; c.fillText('CO2 ppm', 235, 130); [.3, .4, .35, .55, .7, .5, .42, .6, .45, .3].forEach((v, i) => { c.fillStyle = PADS[(i + 2) % 8]; c.fillRect(30 + i * 33, H - 20 - v * 85, 24, v * 85); }); }), 0, 0, .253)); g.position.y = .58; return [G(g), 1.75]; },
  soil: () => { const g = G(at(cyl(.62, .45, .7, M('#C96F43', .85)), 0, .35, 0), at(cyl(.68, .68, .14, M('#C96F43', .85)), 0, .68, 0), at(cyl(.6, .6, .04, M('#4A3226', 1)), 0, .74, 0)); const st = M('#4F8A3C', .6); g.add(at(cyl(.025, .03, .5, st), 0, 1, 0)); for (const s of [-1, 1]) { const l = mesh(new THREE.SphereGeometry(.2, 24, 16), st); l.scale.set(1, .18, .55); l.rotation.z = s * .5; g.add(at(l, s * .18, 1.25, 0)); } return [g, 1.4]; },
  bone: () => { const m = M('#F3E3C3', .7); const g = G(cyl(.12, .12, .8, m).rotateZ(Math.PI / 2)); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(at(mesh(new THREE.SphereGeometry(.17, 24, 24), m), x * .45, 0, z * .13)); return [at(G(at(g, 0, .17, 0)), 0, 0, 0), 1.2]; },
};

function stage() {
  const s = new THREE.Scene(); s.environment = env; s.environmentIntensity = .62;
  const k = new THREE.DirectionalLight('#fff6e8', 2.3); k.position.set(-2.2, 8, 4.2); k.castShadow = true;
  k.shadow.mapSize.set(4096, 4096); Object.assign(k.shadow.camera, { left: -8, right: 8, top: 6, bottom: -5 }); k.shadow.radius = 7; k.shadow.bias = -.0004; k.shadow.normalBias = .02;
  s.add(k); const f = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: .24, color: '#2A1533' })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; s.add(f);
  return s;
}
function kit(t) {
  const g = new THREE.Group(), a = { deep: t.deep, color: t.color };
  const big = t.props.length === 1 && ['monitor', 'breath'].includes(t.props[0]);
  const c = carton(t.short, t.color, t.deep); c.position.x = -.45; c.position.z = -.75; c.rotation.y = .24; g.add(c);
  const items = t.props.map(p => P[p](a)); const total = items.reduce((q, i) => q + i[1], 0) + (items.length - 1) * .22;
  let x = Math.min(.5, 2.1 - total / 2) - total / 2;
  items.forEach(([o, w], i) => { const h = G(o); h.position.set(x + w / 2, 0, big ? .7 : .85 + (i % 2) * .22); h.rotation.y = (i - (items.length - 1) / 2) * -.2 + .12; if (big) h.scale.setScalar(1.15); if (t.props[i] === 'swab') h.rotation.y = .75; g.add(h); x += w + .22; });
  return g;
}
window.draw = async t => {
  await document.fonts.load('700 40px Gabarito'); await document.fonts.load('600 40px Figtree');
  const s = stage(); let cam;
  if (Array.isArray(t)) {
    t.forEach(({ x, z, ry = 0, ...q }) => { const k = kit(q); k.position.set(x, 0, z); k.rotation.y = ry; s.add(k); });
    cam = new THREE.PerspectiveCamera(24, S[0] / S[1], .1, 100); cam.position.set(1.2, 4.6, 14.6); cam.lookAt(.12, 1.22, 0);
  } else { s.add(kit(t)); cam = new THREE.PerspectiveCamera(24, 1, .1, 100); cam.position.set(1.75, 4.5, 10.9); cam.lookAt(.17, 1.12, 0); }
  r.render(s, cam); return true;
};
window.ready = true;
