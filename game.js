// Dear Tomorrow, — The House Manager Game (unofficial fan game)
import * as THREE from 'three';

const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ------------------------------------------------------------ renderer / scene
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfe3f5);
scene.fog = new THREE.Fog(0xbfe3f5, 45, 95);
const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 200);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a5a, 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2d6, 2.0);
sun.position.set(14, 26, 16); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 80 });
sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);
const lamp = new THREE.PointLight(0xffc36b, 0, 40, 1.2); lamp.position.set(-3, 5, 10); scene.add(lamp);
const lamp2 = new THREE.PointLight(0xffc36b, 0, 40, 1.2); lamp2.position.set(0, 5, -11); scene.add(lamp2);

// ------------------------------------------------------------ build helpers
const mats = {};
const mat = c => mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c }));
const G = new THREE.Group(), U = new THREE.Group(), EXT = new THREE.Group();
U.position.y = 3; scene.add(G, U, EXT);
const colliders = [[], []], wallMeshes = [[], []];

function box(w, h, d, c, x, y, z, parent = G) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function solid(f, x1, z1, x2, z2) { colliders[f].push({ x1, x2, z1, z2 }); }
function wall(f, x1, z1, x2, z2, o = {}) {
  const h = o.h || 2.8, horiz = z1 === z2, a = horiz ? x1 : z1, b = horiz ? x2 : z2;
  const segs = []; let s = a;
  for (const [g1, g2] of (o.gaps || [])) { if (g1 > s) segs.push([s, g1]); s = g2; }
  if (s < b) segs.push([s, b]);
  for (const [p, q] of segs) {
    const len = q - p, geo = new THREE.BoxGeometry(horiz ? len : .2, h, horiz ? .2 : len);
    geo.translate(0, h / 2, 0);
    const m = new THREE.Mesh(geo, mat(o.c || 0xf3eee3));
    m.position.set(horiz ? (p + q) / 2 : x1, 0, horiz ? z1 : (p + q) / 2);
    m.castShadow = m.receiveShadow = true; (f ? U : G).add(m); wallMeshes[f].push(m);
    colliders[f].push(horiz ? { x1: p, x2: q, z1: z1 - .1, z2: z1 + .1 } : { x1: x1 - .1, x2: x1 + .1, z1: p, z2: q });
  }
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const bubbleTex = {};
function bubbleTexture(e) {
  return bubbleTex[e] || (bubbleTex[e] = canvasTex(128, 128, (g) => {
    g.fillStyle = '#fffdf6'; g.strokeStyle = '#2b2622'; g.lineWidth = 6;
    g.beginPath(); g.arc(64, 60, 52, 0, 7); g.fill(); g.stroke();
    g.font = '64px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 64, 66);
  }));
}
function addBubble(obj, y = 2.7) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true }));
  s.position.y = y; s.scale.set(1.1, 1.1, 1); s.visible = false; s.renderOrder = 10; obj.add(s);
  obj.userData.setBubble = e => { s.visible = !!e; if (e) { s.material.map = bubbleTexture(e); s.material.needsUpdate = true; } };
  obj.userData.bubble = s;
}

// ------------------------------------------------------------ the world
const BEIGE = 0xdccfb2, GRAY = 0x9da1a3, WOOD = 0xb07a4a, DARKWOOD = 0x7a5233;
// ground + street
box(300, .2, 340, 0xcfc8ba, 0, -.1, 40).castShadow = false;       // the city
box(26, .04, 29, 0xa9bf7c, 0, .01, -1.5).castShadow = false;       // the lawn
box(100, .06, 2, 0xd8d2c4, 0, .03, 14.2).castShadow = false;       // Tremont sidewalk (house side)
box(2, .05, 5, 0xcfc4a8, -3, .03, 10.6);                 // front path
solid(0, -28, -26.5, 28, -16.1); solid(0, -28, -16.1, -13.1, 12.9); solid(0, 13.1, -16.1, 28, 12.9); solid(0, -28, 58, 28, 70);
box(22, .05, 9, 0xd9c9a3, 0, .03, -11.2);                // garden gravel
box(2.6, .05, 24, 0xd9c9a3, -10.5, .03, -1);             // side path
// house floors
box(16, .1, 12, 0xcda577, 0, .05, 0);                     // ground floor wood
box(16.4, .16, 2.6, WOOD, 0, .08, 7.3);                   // porch deck
box(2.2, .1, .5, WOOD, -3, .05, 8.85);
// upper slab with a stair hole (x 2..7, z 0..1.5)
box(16, .12, 6, 0xd9b98c, 0, -.06, -3, U); box(10, .12, 1.5, 0xd9b98c, -3, -.06, .75, U);
box(1, .12, 1.5, 0xd9b98c, 7.5, -.06, .75, U); box(16, .12, 4.5, 0xd9b98c, 0, -.06, 3.75, U);

const STUDIO_DOORS = [[-6.6, -5.4], [-2.6, -1.4], [1.4, 2.6], [5.4, 6.6]];
// ground floor walls
wall(0, -8, 6, 8, 6, { c: BEIGE, h: 3, gaps: [[-3.7, -2.3]] });
wall(0, -8, -6, 8, -6, { c: BEIGE, h: 3 });
wall(0, -8, -6, -8, 6, { c: BEIGE, h: 3, gaps: [[-1.7, -.3]] });
wall(0, 8, -6, 8, 6, { c: BEIGE, h: 3 });
wall(0, -8, 1.5, 8, 1.5, { gaps: [[-3.7, -2.3]] });
wall(0, -8, -2, 8, -2, { gaps: STUDIO_DOORS });
for (const x of [-4, 0, 4]) wall(0, x, -6, x, -2);
wall(0, 2, 1.5, 2, 6, { gaps: [[2.9, 4.1]] });
wall(0, 2, 0, 8, 0, { h: 1, c: DARKWOOD });            // stair railing
wall(0, 7, 0, 7, 1.5);                                  // under-stair closure
// upper floor walls
wall(1, -8, 6, 8, 6, { c: GRAY }); wall(1, -8, -6, 8, -6, { c: GRAY });
wall(1, -8, -6, -8, 6, { c: GRAY }); wall(1, 8, -6, 8, 6, { c: GRAY });
wall(1, -8, 1.5, 8, 1.5, { gaps: [[-3.7, -2.3], [.5, 1.7]] });
wall(1, -8, -2, 8, -2, { gaps: [[-4.6, -3.4], [3.4, 4.6]] });
wall(1, 0, -6, 0, -2); wall(1, 0, 1.5, 0, 6);
wall(1, 2, 0, 7, 0, { h: 1, c: DARKWOOD }); wall(1, 2, 0, 2, 1.5, { h: 1, c: DARKWOOD });
// stairs
for (let i = 0; i < 10; i++) box(.5, (i + 1) * .3, 1.3, WOOD, 2.25 + i * .5, (i + 1) * .15, .75);

// exterior-only pieces (hidden when you're inside so you can see in)
{
  const roofM = mat(0x6d7377);
  for (const s of [1, -1]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(17.2, .25, 7.1), roofM);
    r.position.set(0, 6.85, s * 3.3); r.rotation.x = s * .313; r.castShadow = true; EXT.add(r);
  }
  const tri = new THREE.Shape(); tri.moveTo(-6, 0); tri.lineTo(6, 0); tri.lineTo(0, 2.05); tri.closePath();
  const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 16, bevelEnabled: false }), mat(GRAY));
  gable.rotation.y = Math.PI / 2; gable.position.set(-8, 5.8, 0); EXT.add(gable);
  box(16.8, .16, 3, 0x6d7377, 0, 3.0, 7.4, EXT);         // porch roof
  for (const x of [-8, -4.6, -1.4, 2, 5, 8]) box(.22, 2.9, .22, 0xf5f0e6, x, 1.5, 8.5, EXT);
  for (const x of [-6, -3, 0, 3, 6]) { box(1.3, 1.4, .08, 0xbfe0ee, x, 4.6, 6.12, EXT); box(1.5, .1, .14, 0xf5f0e6, x, 3.85, 6.14, EXT); }
  for (const x of [-6.2, 0, 5]) box(1.5, 1.4, .08, 0xbfe0ee, x, 1.7, 6.12, EXT);
  for (const z of [-4, 0, 4]) for (const s of [1, -1]) { box(.08, 1.4, 1.3, 0xbfe0ee, s * 8.12, 4.6, z, EXT); }
  const signTex = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#f6efe1'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b2622'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#2b2622'; g.font = 'italic 60px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Dear Tomorrow,', w / 2, h / 2 + 4);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(-3, 3.7, 8.95); EXT.add(sign);
  box(.3, 2.2, .3, 0xb5553c, 5.5, 8, -3, EXT);            // chimney
}
// porch flowers
for (let i = 0; i < 12; i++) {
  const x = -7.6 + i * 1.38; if (Math.abs(x + 3) < 1.2) continue;
  box(.5, .4, .4, 0xb5553c, x, .36, 8.35);
  for (let k = 0; k < 3; k++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(.13, 6, 5), mat(pick([0xff7a59, 0xffc93c, 0xff5fa2, 0xffffff, 0xb983ff])));
    f.position.set(x - .15 + k * .15, .68 + Math.random() * .1, 8.35); G.add(f);
  }
}
// fence + gate
function fence(x1, z1, x2, z2) {
  const horiz = z1 === z2, len = horiz ? x2 - x1 : z2 - z1;
  box(horiz ? len : .08, .1, horiz ? .08 : len, 0xfaf6ec, (x1 + x2) / 2, .75, (z1 + z2) / 2);
  for (let i = 0; i <= len; i += .5) box(.12, .9, .12, 0xfaf6ec, horiz ? x1 + i : x1, .45, horiz ? z1 : z1 + i).castShadow = false;
  solid(0, x1 - .1, z1 - .1, x2 + .1, z2 + .1);
}
fence(-13, 13, -4, 13); fence(-2, 13, 13, 13); fence(-13, -16, 13, -16); fence(-13, -16, -13, 13); fence(13, -16, 13, 13);
// palms
function palm(x, z, h = 6) {
  box(.35, h, .35, 0x8c6b4a, x, h / 2, z);
  for (let i = 0; i < 7; i++) {
    const l = box(.5, .08, 2.6, 0x4f8f4a, 0, 0, 0); const a = i / 7 * Math.PI * 2;
    l.position.set(x + Math.sin(a) * 1.1, h - .15, z + Math.cos(a) * 1.1); l.rotation.set(.45, a, 0, 'YXZ');
  }
}
palm(-11.5, 11, 7); palm(11.5, 11, 6); palm(11.5, -14, 7.5); palm(-26.5, 24.3, 8); palm(26.5, 24.3, 7); palm(-20, 78, 8); palm(22, 79, 7); palm(-27, -27.3, 7); palm(27, -27.3, 8);
// parked out front: turquoise vintage Land Rover, little white Tacoma, big white F-250
function wheels(g, xs, r, zw) { for (const x of xs) for (const z of [-zw, zw]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .28, 12), mat(0x1c1c1c)); w.rotation.x = Math.PI / 2; w.position.set(x, r, z); w.castShadow = true; g.add(w); } }
function pickup(x, len, cab, hood, sc, c) {
  const g = new THREE.Group(); g.position.set(x, 0, 16.9); scene.add(g); const w = 1.85 * sc, y = .55 * sc;
  box(len, .7 * sc, w, c, 0, y + .35 * sc, 0, g);                                   // body
  const cx = len / 2 - hood - cab / 2; box(cab, .7 * sc, w - .1, c, cx, y + 1.05 * sc, 0, g);   // cab
  box(cab - .3, .42 * sc, w - .06, 0x9fc4d6, cx, y + 1.08 * sc, 0, g); box(.08, .5 * sc, w - .3, 0x9fc4d6, cx + cab / 2, y + 1.05 * sc, 0, g);
  box(len / 2 - hood - cab + len / 2 - .2, .1, w - .3, 0x3a3a3a, (-len / 2 + cx - cab / 2) / 2, y + .72 * sc, 0, g);   // bed floor
  box(.12, .3 * sc, w - .2, 0x333333, len / 2 + .02, y + .3 * sc, 0, g); box(.12, .25 * sc, w, 0xcccccc, -len / 2 - .02, y + .1, 0, g);
  wheels(g, [len / 2 - hood * .8, -len / 2 + 1], .4 * sc, w / 2 - .05); solid(0, x - len / 2, 16, x + len / 2, 17.8); return g;
}
pickup(-9, 4.5, 1.5, 1.2, 1, 0xf7f7f4);       // Tacoma
pickup(10.2, 6.3, 2.5, 1.6, 1.3, 0xfafaf8);   // F-250
{ const g = new THREE.Group(); g.position.set(2.6, 0, 16.9); scene.add(g); const TQ = 0x38b6ad;
  box(3.9, .85, 1.7, TQ, 0, .95, 0, g); box(2.5, .8, 1.66, TQ, -.6, 1.75, 0, g); box(2.7, .12, 1.8, 0xf5f0e6, -.6, 2.2, 0, g);
  box(2.2, .4, 1.68, 0x9fc4d6, -.6, 1.8, 0, g); box(.06, .55, 1.4, 0x9fc4d6, .66, 1.75, 0, g); box(.1, .5, 1.2, 0x2b2b2b, 1.96, 1, 0, g);
  for (const z of [-.6, .6]) box(.08, .2, .2, 0xfff3b0, 1.98, 1.1, z, g);
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .22, 12), mat(0x1c1c1c)); sp.position.set(1.2, 1.5, 0); g.add(sp);
  box(.1, .2, 1.9, 0xd0d0d0, 1.98, .55, 0, g); box(2.3, .06, 1.2, 0xb07a4a, -.6, 2.3, 0, g); box(2, .1, .5, 0xf7d354, -.6, 2.4, 0, g);
  wheels(g, [1.2, -1.2], .42, .85); solid(0, .6, 16, 4.6, 17.8); }
// garden: beds, shed, hammock, tables, string lights
function bed(x, z, w, d) {
  box(w, .35, d, DARKWOOD, x, .18, z); box(w - .2, .1, d - .2, 0x5b4030, x, .36, z);
  for (let i = 0; i < w * d * 2.2; i++) {
    const p = new THREE.Mesh(new THREE.ConeGeometry(.16, rand(.3, .7), 5), mat(pick([0x4f8f4a, 0x6fae5a, 0x3f7a4a])));
    p.position.set(x + rand(-w / 2 + .3, w / 2 - .3), .6, z + rand(-d / 2 + .3, d / 2 - .3)); G.add(p);
    if (Math.random() < .4) { const f = new THREE.Mesh(new THREE.SphereGeometry(.09, 5, 4), mat(pick([0xff7a59, 0xffc93c, 0xff5fa2]))); f.position.copy(p.position); f.position.y += .32; G.add(f); }
  }
}
bed(-5, -13, 4, 1.6); bed(-9.5, -13.5, 1.6, 3); bed(1.5, -14.3, 4.5, 1.4);
box(3, 2.4, 2.4, 0x8fa58a, 10.2, 1.2, -13.6); box(3.4, .2, 2.8, 0x6d7377, 10.2, 2.5, -13.6); box(.9, 1.8, .08, DARKWOOD, 10.2, .9, -12.36);
solid(0, 8.7, -14.8, 11.7, -12.4);
box(.15, 1.5, .15, DARKWOOD, 5.5, .75, -8); box(.15, 1.5, .15, DARKWOOD, 8.7, .75, -8); box(3.1, .08, .9, 0xf2a65a, 7.1, .8, -8); // hammock
for (const x of [-2, 3]) { box(2, .1, 1, WOOD, x, .8, -9.5); box(.15, .8, .8, WOOD, x - .7, .4, -9.5); box(.15, .8, .8, WOOD, x + .7, .4, -9.5); }
const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff1b8 });
function stringLights(x1, z1, x2, z2, y = 3) {
  box(.1, y, .1, DARKWOOD, x1, y / 2, z1); box(.1, y, .1, DARKWOOD, x2, y / 2, z2);
  for (let i = 0; i <= 12; i++) { const t = i / 12, b = new THREE.Mesh(new THREE.SphereGeometry(.09, 6, 5), bulbMat);
    b.position.set(x1 + (x2 - x1) * t, y - Math.sin(t * Math.PI) * .5, z1 + (z2 - z1) * t); scene.add(b); }
}
stringLights(-12, 12.5, 12, 9); stringLights(-12, 9, 12, 12.5); stringLights(-11, -7, 11, -15); stringLights(-11, -15, 11, -7);

// interiors
const interact = [];   // {pos, floor, label(), act(), r}
const stock = { towels: 3, cord: 3, paint: 3 };
function station(name, emoji, item, x, z, f, build) {
  build(f ? U : G);
  interact.push({ pos: new THREE.Vector3(x, 0, z), floor: f, r: 1.7,
    label: () => inv.includes(item) ? null : stock[item] === 0 ? `${emoji} ${name}: OUT (restock at Ace Hardware)` : `Grab ${emoji} ${name}` + (item in stock ? ` (${stock[item]} left)` : ''),
    act: () => { if (stock[item] === 0) return toast(pick(['Empty. Ace Hardware is around the block on Coast Hwy.', 'Nothing left but a single zip tie. Ace run?', 'Out. The house consumes supplies like a hungry, hungry art whale.']));
      if (inv.length >= 3) return toast('Hands full! Ryder is not an octopus.'); if (item in stock) stock[item]--; inv.push(item); sfx(660, .08); drawInv(); } });
}
const ITEMS = {
  coffee: ['☕', 'coffee', 'café'], pancake: ['🥞', 'pancakes', 'café griddle'], herbs: ['🌿', 'garden tea herbs', 'garden bed'],
  cord: ['🔌', 'an extension cord', 'garden shed'], paint: ['🎨', 'paint', 'upstairs commons'], yarn: ['🧶', 'yarn', 'shop'],
  towels: ['🧻', 'paper towels', 'hall closet'],
};
const NEEDABLE = Object.keys(ITEMS); ITEMS.tikka = ['🍛', 'tikka masala', 'Ticca Tikka'];
// café
box(4.6, 1, .8, 0x7fa39a, 5.3, .5, 2.1); box(4.8, .08, 1, 0xf3eee3, 5.3, 1.04, 2.1); solid(0, 3, 1.6, 7.6, 2.5);
station('coffee', '☕', 'coffee', 6.6, 3, 0, g => { box(.6, .6, .5, 0xc8553d, 6.6, 1.38, 2.1, g); box(.2, .3, .2, 0x333333, 6.6, 1.8, 2.1, g); });
station('pancakes', '🥞', 'pancake', 4.2, 3, 0, g => { box(.9, .1, .6, 0x333333, 4.2, 1.13, 2.1, g);
  for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .05, 10), mat(0xe2a95b)); p.position.set(4.2, 1.21 + i * .05, 2.1); g.add(p); } });
for (const [x, z] of [[4, 4.8], [6.4, 4.8]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .08, 12), mat(WOOD)); t.position.set(x, .8, z); G.add(t); box(.1, .8, .1, DARKWOOD, x, .4, z); }
// shop
box(2.4, .9, 1, WOOD, -5.5, .45, 2.4); box(.5, .35, .4, 0x333333, -6, 1.08, 2.4);  // counter + register
station('yarn', '🧶', 'yarn', -7, 5, 0, g => { box(.9, .5, .9, 0xc9a66b, -7.3, .25, 5.3, g);
  for (const [dx, dz, c] of [[-.2, -.2, 0xff5fa2], [.2, 0, 0x5fb3a8], [0, .25, 0xffc93c]]) { const y = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), mat(c)); y.position.set(-7.3 + dx, .62, 5.3 + dz); g.add(y); } });
box(1.2, 1.6, .5, WOOD, .9, .8, 5.6); box(.9, .25, .4, 0xff7a59, .9, 1.1, 5.6); box(.9, .25, .4, 0x5fb3a8, .9, .6, 5.6);
// hall closet (paper towels) + side door mat
station('paper towels', '🧻', 'towels', 7.2, -1, 0, g => { box(.8, 1.8, .6, WOOD, 7.5, .9, -1.55, g);
  for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, .3, 10), mat(0xffffff)); p.position.set(7.2 + i * .28, 1.95, -1.55); g.add(p); } });
// upstairs commons
station('paint', '🎨', 'paint', 5.5, 4.8, 1, g => { box(2.4, 1.6, .5, WOOD, 5.5, .8, 5.6, g);
  for (let i = 0; i < 6; i++) box(.25, .3, .25, pick([0xc8553d, 0x3b6fb5, 0xffc93c, 0x6f8f5f, 0xff5fa2]), 4.6 + i * .36, 1.75, 5.6, g); });
// upstairs NW: Un Mar de Colores base camp
{ const tex = canvasTex(512, 256, (g, w, h) => { ['#ff7a59', '#ffc93c', '#6fbf73', '#2fa3b8', '#3b6fb5', '#9b72cf'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * h / 6, w, h / 6 + 1); });
    g.fillStyle = '#fffdf6'; g.font = 'bold 54px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('UN MAR', w / 2, h / 2 - 34); g.fillText('DE COLORES', w / 2, h / 2 + 34); });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1), new THREE.MeshLambertMaterial({ map: tex })); rug.rotation.x = -Math.PI / 2; rug.position.set(-4, .02, -3.8); rug.receiveShadow = true; U.add(rug);
  [0xff7a59, 0xffc93c, 0x6fbf73, 0x2fa3b8, 0x9b72cf, 0xff5fa2].forEach((c, i) => { const b = box(.5, 2.2, .08, c, -7.2 + i * .62, 1.1, -5.7, U); b.rotation.x = .14; });
  box(1.8, .06, .06, DARKWOOD, -1.2, 1.5, -5.6, U); for (let i = 0; i < 4; i++) box(.34, 1, .1, i % 2 ? 0x1c2b3a : 0x24364a, -1.85 + i * .44, .98, -5.6, U);   // wetsuits
  box(1, .5, .7, 0x2fa3b8, -7.3, .25, -2.7, U); box(.9, .12, .6, 0xffc93c, -7.3, .56, -2.7, U); }
// upstairs NE: the small coffee roaster
{ const drum = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 1.2, 14), mat(0xb5653a)); drum.rotation.z = Math.PI / 2; drum.position.set(6.4, 1.25, -5.1); drum.castShadow = true; U.add(drum);
  box(1.4, .7, .9, 0x3a3a3a, 6.4, .35, -5.1, U); const hop = new THREE.Mesh(new THREE.ConeGeometry(.35, .5, 10), mat(0x8a8a8a)); hop.rotation.x = Math.PI; hop.position.set(6.4, 2.05, -5.1); U.add(hop);
  box(.12, 1.2, .12, 0x8a8a8a, 7.3, 2.1, -5.5, U);
  for (const [x, z] of [[1, -5.3], [1.8, -5.2], [1.3, -4.5]]) box(.7, .5, .55, 0xc9a66b, x, .25, z, U);
  box(2, .08, .6, WOOD, 3.6, .9, -5.5, U); for (let i = 0; i < 5; i++) box(.22, .34, .16, pick([0xc8553d, 0x2f6f73, 0xe2a93b]), 2.9 + i * .36, 1.11, -5.5, U); }
// upstairs SW: Brandon's recording studio
const speakers = [];
{ box(.8, .08, 2.8, WOOD, -7.4, .8, 3.8, U); box(.7, .8, .1, DARKWOOD, -7.4, .4, 2.5, U); box(.7, .8, .1, DARKWOOD, -7.4, .4, 5.1, U);
  box(.42, .08, 1.5, 0xf2f2f2, -7.25, .88, 3.8, U); for (let i = 0; i < 7; i++) box(.24, .05, .08, 0x111111, -7.33, .93, 3.2 + i * .2, U);
  box(.06, .6, 1, 0x1a1a2e, -7.75, 1.35, 3.8, U); box(.02, .5, .9, 0x4fd1ff, -7.71, 1.35, 3.8, U);
  for (const z of [2.75, 4.85]) { const sp = box(.4, .6, .4, 0x1c1c1c, -7.5, 1.14, z, U); box(.03, .26, .26, 0xff7a3c, .21, 0, 0, sp); speakers.push(sp); }
  box(2.6, .02, 2.2, 0x7b2d43, -5.6, .11, 3.8, U).castShadow = false;
  box(.5, .5, .14, 0xd9813a, -1, .55, 5.6, U); box(.1, 1, .06, 0x4a3323, -1, 1.25, 5.6, U);            // guitar
  box(.9, .4, .5, 0x222222, -3.6, .2, 5.5, U); for (let i = 0; i < 4; i++) box(.16, .04, .16, [0xff5fa2, 0xffc93c, 0x4fd1ff, 0x6fbf73][i], -3.9 + i * .2, .42, 5.5, U); }
// upstairs SE: shared studio
box(1.6, .08, .7, WOOD, 2.2, .8, 4.9, U); box(.1, .8, .6, DARKWOOD, 1.5, .4, 4.9, U); box(.1, .8, .6, DARKWOOD, 2.9, .4, 4.9, U); box(.7, .05, .4, 0x8a4b2a, 2.2, .86, 4.9, U);
box(1.6, .02, 1.6, 0x111111, 6.6, .11, 2.9, U).castShadow = false;
// garden stations
station('tea herbs', '🌿', 'herbs', -5, -11.6, 0, () => {});
station('extension cord', '🔌', 'cord', 10.2, -11.6, 0, () => {});

// ------------------------------------------------------------ the neighborhood
// Laid out from OpenStreetMap: house on the east side of S Tremont facing the Transit Center, Burger King next door,
// Ace Hardware behind on Coast Hwy, then Cleveland St, the tracks, Pacific St and the ocean out front. Distances are compressed.
const ASPH = 0x55585c, WALK = 0xd8d2c4; let daily = {};
function textTex(text, bg, fg) { return canvasTex(512, 128, (g, w, h) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  let size = 76; do { size -= 4; g.font = `bold ${size}px Georgia, serif`; } while (g.measureText(text).width > w - 36 && size > 16);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3); }); }
function label(text, x, y, z, w, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: textTex(text, o.bg, o.fg || '#ffffff'), transparent: !o.bg }));
  m.position.set(x, y, z); if (o.flat) m.rotation.set(-Math.PI / 2, 0, o.rot || 0); else m.rotation.y = o.rot || 0; scene.add(m); return m;
}
function road(x1, z1, x2, z2, name, rot = 0) { box(x2 - x1, .06, z2 - z1, ASPH, (x1 + x2) / 2, 0, (z1 + z2) / 2).castShadow = false;
  if (name) label(name, (x1 + x2) / 2 + (rot ? 0 : 16), .05, (z1 + z2) / 2 + (rot ? 8 : 0), 9, { flat: true, rot: rot || (z1 > 24 ? Math.PI : 0), fg: '#b9bcc0' }); }
road(-60, 15.3, 60, 23.3, 'S TREMONT ST'); road(-60, -35, 60, -27, 'S COAST HWY'); road(-60, 44, 60, 50, 'S CLEVELAND ST'); road(-60, 70, 60, 76, 'S PACIFIC ST');
road(-36, -27, -28, 15.3, 'TOPEKA ST', Math.PI / 2); road(-36, 23.3, -28, 44); road(-36, 50, -28, 70);
road(30, -27, 38, 15.3, 'MICHIGAN AVE', Math.PI / 2); road(30, 23.3, 38, 44); road(30, 50, 38, 70);
for (let x = -57; x < 60; x += 6) { box(2.4, .02, .2, 0xf3e9a0, x, .05, 19.3); box(2.4, .02, .2, 0xf3e9a0, x, .05, -31); }
box(120, .06, 1.6, WALK, 0, .03, 24.2).castShadow = false; box(120, .06, 1.4, WALK, 0, .03, -26.4).castShadow = false; box(120, .06, 1.2, WALK, 0, .03, -35.6).castShadow = false;
// shops
function shop(x1, x2, zc, d, color, name, o = {}) {
  const w = x2 - x1, x = (x1 + x2) / 2, f = o.front ?? 1, h = o.h ?? 5, sw = Math.min(w - 1.5, 8.5);
  box(w - .3, h, d, color, x, h / 2, zc, scene); box(w - .1, .25, d + .2, 0xf5f0e6, x, h + .12, zc, scene);
  for (const sgn of [1, -1]) label(name, x, h - 1.25, zc + sgn * (d / 2 + .05), sw, { bg: o.bg || '#fffdf6', fg: o.fg || '#2b2622', rot: sgn > 0 ? 0 : Math.PI });
  label(name, x, h + .27, zc, sw, { flat: true, bg: o.bg || '#fffdf6', fg: o.fg || '#2b2622', rot: o.flip ? Math.PI : 0 });
  box(w * .7, .12, 1.1, o.awn ?? 0xc8553d, x, 2.55, zc + f * (d / 2 + .55), scene); box(1.1, 2, .1, 0x3a2a1a, x, 1, zc + f * (d / 2 + .04), scene);
  for (const dx of [-w * .28, w * .28]) box(w * .2, 1.2, .08, 0xbfe0ee, x + dx, 1.5, zc + f * (d / 2 + .04), scene);
  if (o.act) interact.push({ pos: new THREE.Vector3(x, 0, zc + f * (d / 2 + 1.4)), floor: 0, r: 2.6, label: o.label, act: o.act });
}
const tab = n => { overhead += n; sfx(500, .08); };   // shops put it on the house tab: it gets added to today's bills
const once = (key, fn, no) => () => { if (daily[key]) return toast(no); daily[key] = true; fn(); };
// near side of Coast Hwy (their backs face the house; Ace is really right behind it)
shop(6, 28, -21.5, 9, 0xb5332e, 'ACE HARDWARE', { front: -1, h: 4, bg: '#b5332e', fg: '#ffffff', awn: 0xf5f0e6, label: () => 'Restock house supplies at Ace Hardware (+$30 to bills)',
  act: () => { stock.towels = stock.cord = stock.paint = 4; tab(30); toast(pick(['Ace is the place. Paper towels, cords and paint restocked. They asked if you want the punch card. You have nine punch cards.', 'Restocked. The guy in the red vest knew exactly what aisle. He always knows.', 'Restocked! You also bought a tape measure you did not need.'])); } });
shop(-14, 6, -21.5, 9, 0x7fa39a, 'THE THRIFTY PELICAN', { front: -1, h: 4, bg: '#2f6f73', fg: '#fffdf6', label: () => 'Buy a mystery painting at The Thrifty Pelican (+$15 to bills)',
  act: () => { if (paintings.length >= 8) return toast('The shop walls at home are full. The pelican understands.'); const t = pick(['Clown, Disappointed', 'Sad Boat (Signed "Dennis")', 'Hotel Lobby No. 9', 'Dogs Playing Pickleball', 'Mystery Aunt in Oil', 'Velvet Sunset, Slightly Damp']);
    tab(15); hangPainting(t, 0x7fa39a); toast(`You bought "${t}." It's hanging in the house shop now. Somebody will love it. Probably.`); } });
shop(-28, -14, -21.5, 9, 0x9a9da3, 'DEFINITELY NOT A FRONT LLC', { front: -1, h: 4, bg: '#3a3a3a', fg: '#d8d2c4', awn: 0x3a3a3a, label: () => 'Knock on Definitely Not A Front LLC',
  act: () => toast(pick(['A slot opens. "We\'re closed." It is 2 PM. "We\'re always closed." The slot closes.', 'A voice says "we sell... lamps." There are no lamps.', 'Someone slides a business card under the door. It is blank on both sides.'])) });
// far side of Coast Hwy (storefronts face you)
shop(-40, -26, -40.5, 9, 0xe08a2e, 'TICCA TIKKA', { bg: '#7a1f1f', fg: '#ffd9a0', awn: 0x7a1f1f, label: () => 'Get tikka masala to go 🍛 (+$12 to bills)',
  act: () => { if (inv.length >= 3) return toast('Hands full. The naan will have to wait.'); inv.push('tikka'); drawInv(); tab(12); toast(pick(['Tikka masala acquired. Any artist will drop everything for this, whatever they asked for.', 'It smells incredible. You will need all your strength to actually deliver it.'])); } });
shop(-26, -12, -40.5, 9, 0x8e6bbf, "MERCURY'S RETROGRADE CRYSTALS", { bg: '#3a2a55', fg: '#e8d8ff', awn: 0x3a2a55, label: () => 'Get your aura realigned (+$20 to bills)',
  act: once('crystal', () => { tab(20); addVibes(10); toast('A woman named Moonbeam waves a rock at you. Annoyingly, it works. Vibes up.'); }, 'Moonbeam says your aura is "at capacity" and to come back tomorrow.') });
shop(-12, 4, -40.5, 9, 0x4fb3a8, "SEÑOR SEAGULL'S FISH TACOS", { bg: '#fffdf6', fg: '#1f6f66', awn: 0xffc93c, label: () => 'Eat a fish taco (+$8 to bills, speed boost)',
  act: () => { tab(8); player.boost = 25; toast(pick(['Fish taco consumed. Ryder moves with the urgency of a man who has eaten a fish taco.', 'The cook is a seagull in a tiny hat. You do not ask. The taco is perfect.'])); } });
shop(4, 18, -40.5, 9, 0x2b2b2b, 'SUNBURN TATTOO', { bg: '#111111', fg: '#ff7a59', awn: 0xff7a59, label: () => 'Peek into Sunburn Tattoo',
  act: () => toast(pick(['Flash special today: a clipboard, $40. You consider it for too long.', 'The artist offers to tattoo "RENT IS DUE" on your knuckles. That\'s nine letters. He has a plan.', 'Someone is getting Charlie\'s face on their calf. It\'s actually really good.'])) });
shop(18, 30, -40.5, 9, 0xc9b458, 'YE OLDE VAPE & KOMBUCHA', { bg: '#55524a', fg: '#fffdf6', label: () => 'Ask what Ye Olde Vape & Kombucha sells',
  act: () => toast(pick(['"Both. At the same time. It\'s one product." You leave.', 'Today\'s flavor is "Marine Layer." It tastes like a cold towel.'])) });
shop(30, 42, -40.5, 9, 0x5a7fb5, 'SURF LAWYER', { bg: '#fffdf6', fg: '#1e3a8a', awn: 0x1e3a8a, label: () => 'Read the Surf Lawyer window',
  act: () => toast(pick(['"WIPED OUT? YOU MAY BE ENTITLED TO NOTHING. CALL ANYWAY."', '"Dropped in on? We sue waves." There is a photo of a man in a suit holding a longboard.'])) });
// ocean-side row, facing the tracks
shop(-28, -10, 64, 12, 0xf2a65a, 'WAX POETIC SURF SHOP', { front: -1, flip: true, bg: '#fffdf6', fg: '#c8553d', label: () => 'Buy surf wax (+$10 to bills, fresh stoke)',
  act: once('wax', () => { tab(10); surfCount = 0; toast('Coconut wax. The guy at the counter says "yewww" and means it. Your next waves hit like the first.'); }, 'You already waxed today. Any more and the board becomes a candle.') });
shop(-10, 8, 64, 12, 0x6fbf73, 'KELP YOURSELF JUICE BAR', { front: -1, flip: true, bg: '#2f6f3a', fg: '#fffdf6', awn: 0x2f6f3a, label: () => 'Buy a round of juices for the artists (+$20 to bills)',
  act: once('juice', () => { tab(20); ARTISTS.forEach(a => a.mood = clamp(a.mood + 18, 0, 100)); toast('Nine green juices. They taste like a lawn, but the artists are thrilled. Everyone\'s mood is up.'); }, 'They\'re out of kelp. "The ocean is restocking."') });
shop(8, 28, 64, 12, 0xff9fb8, 'HOT DOG ON A LEASH PET BAKERY', { front: -1, flip: true, bg: '#fffdf6', fg: '#c8553d', awn: 0xff5fa2, label: () => 'Buy treats for Charlie and Truffles (+$6 to bills)',
  act: once('treat', () => { tab(6); addVibes(5); dogCool = truffCool = 0; toast('Two peanut butter "pupcakes." Somehow Charlie and Truffles already know.'); }, 'The baker says two treats a day is the legal limit for good boys.') });
// Burger King next door (really), a neighbor on the other side, and filler buildings
box(13, 4, 14, 0xd9c2a0, 20.6, 2, -4, scene); box(13.4, .5, 14.4, 0x1e5fa8, 20.6, 4.2, -4, scene); label('BURGER KING', 20.6, 3, 3.06, 8, { bg: '#f5e7c8', fg: '#c8452e' }); label('BURGER KING', 20.6, 4.47, -4, 8, { flat: true, bg: '#f5e7c8', fg: '#c8452e' });
box(13, .04, 7, 0x6a6d70, 20.6, .02, 8.5).castShadow = false; for (let i = 0; i < 4; i++) box(.12, .02, 4, 0xffffff, 16 + i * 3, .05, 9);
interact.push({ pos: new THREE.Vector3(20.6, 0, 14.2), floor: 0, r: 2.2, label: () => 'Try the Burger King bathroom',
  act: () => toast(pick(['The code is on the receipt. You have no receipt. This is how they get you.', 'Locked. A sign says "CUSTOMERS ONLY." Charlie looks at you like he knows.'])) });
function house(x, z, w, d, c) { box(w, 3.2, d, c, x, 1.6, z); const r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * .78, 2.2, 4), mat(0x6d7377)); r.rotation.y = Math.PI / 4; r.position.set(x, 4.3, z); r.castShadow = true; scene.add(r); box(1, 1.8, .1, DARKWOOD, x, .9, z + d / 2 + .03); }
box(14.6, .04, 29, 0xa9bf7c, -20.6, .01, -1.5).castShadow = false; house(-20.6, 0, 10, 10, 0xa8cfd6);
for (const [x1, x2] of [[-52, -36.4], [38.4, 54]]) for (const [z1, z2] of [[-26, 13], [25, 43.5], [50.5, 69.5]]) { let z = z1; while (z < z2 - 3) { const d = Math.min(rand(7, 12), z2 - z), hh = rand(3.5, 7);
  box(x2 - x1, hh, d - .4, pick([0xf2c9a0, 0xe8dca0, 0xd9a9a0, 0xa8cfd6, 0xc9d6a8, 0xe6e0d4]), (x1 + x2) / 2, hh / 2, z + d / 2, scene); box(x2 - x1 + .2, .2, d - .2, 0xf5f0e6, (x1 + x2) / 2, hh + .1, z + d / 2, scene); z += d; } }
// Oceanside Transit Center (across Tremont, really)
box(56, .05, 19, 0xbdb7aa, 0, .03, 34.5).castShadow = false;
box(22, .3, 5, 0x2f6f73, -8, 4, 40.5, scene); for (const x of [-18, -8, 2]) box(.3, 4, .3, 0xf5f0e6, x, 2, 40.5, scene);
label('OCEANSIDE TRANSIT CENTER', -8, 4.6, 38, 14, { bg: '#2f6f73', fg: '#fffdf6', rot: Math.PI }); label('OCEANSIDE TRANSIT CENTER', -8, 4.17, 40.5, 14, { flat: true, bg: '#2f6f73', fg: '#fffdf6', rot: Math.PI });
function bus(x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); box(9, 2.6, 2.5, 0xf5f5f2, 0, 1.75, 0, g); box(9.02, .5, 2.52, 0x2fa3b8, 0, 1, 0, g); box(8, .9, 2.54, 0x33475b, 0, 2.2, 0, g);
  wheels(g, [-3, 3], .45, 1.15); solid(0, x - 4.6, z - 1.4, x + 4.6, z + 1.4); }
for (const [x, z] of [[-17, 30], [14, 34]]) { box(4, .15, 1.6, 0x2f6f73, x, 2.5, z + 5, scene); box(.15, 2.5, .15, 0x888888, x - 1.8, 1.25, z + 5, scene); box(.15, 2.5, .15, 0x888888, x + 1.8, 1.25, z + 5, scene); box(3, .12, .5, WOOD, x, .5, z + 5, scene); }
bus(-15, 28.5); bus(12, 28.5);
interact.push({ pos: new THREE.Vector3(-17, 0, 35), floor: 0, r: 2, label: () => 'Wait for the bus',
  act: () => toast(pick(['The 101 is "arriving." It has been "arriving" since Tuesday.', 'A man on the bench tells you his whole life story. You are now late and also his emergency contact.', 'You wait eleven seconds, feel productive, and leave.'])) });
// the tracks + the Coaster
box(140, .05, 4.5, 0x8a8072, 0, .03, 53.25).castShadow = false; for (const z of [52.6, 53.9]) box(140, .12, .12, 0x9a9a9a, 0, .1, z);
for (let x = -68; x < 70; x += 2.5) box(.4, .06, 2.2, 0x5b4030, x, .06, 53.25).castShadow = false;
const train = new THREE.Group(); train.position.set(-200, 0, 53.25); scene.add(train);
for (let i = 0; i < 4; i++) { box(16, 3.2, 2.6, 0xf5f5f2, i * 16.6 - 25, 2.1, 0, train); box(16.02, .8, 2.62, i ? 0x2f8f9f : 0x1e3a8a, i * 16.6 - 25, 1.2, 0, train); box(14, .8, 2.64, 0x33475b, i * 16.6 - 25, 2.7, 0, train); }
let trainT = 25, trainOn = false, trainWarned = false;
// the beach
box(140, .1, 17.6, 0xecd9a5, 0, .02, 84.6).castShadow = false;
const sea = new THREE.Mesh(new THREE.PlaneGeometry(260, 160), new THREE.MeshLambertMaterial({ color: 0x2fa3b8, transparent: true, opacity: .88 }));
sea.rotation.x = -Math.PI / 2; sea.position.set(0, .09, 173); scene.add(sea);
box(140, .03, 1.2, 0xf7fbfb, 0, .1, 93.4).castShadow = false;
const waves = [0, 1, 2].map(i => { const w = box(84, .9, 1.8, 0x8fdbe6, 1, .25, 104 + i * 13, scene); box(84, .25, .7, 0xffffff, 0, .45, -.5, w); w.castShadow = false; return w; });
box(3, .25, 62, WOOD, -31, 2.4, 111); for (let z = 82; z <= 142; z += 4) for (const x of [-32.2, -29.8]) box(.3, 2.5, .3, DARKWOOD, x, 1.2, z);
label('PIER', -31, 2.56, 86, 4, { flat: true, rot: Math.PI, fg: '#fffdf6' });
box(2.2, 1.6, 2.2, 0x8fd0e8, 14, 2.6, 82); box(2.8, .15, 2.8, 0xf5f0e6, 14, 3.5, 82); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(.15, 1.8, .15, 0xf5f0e6, 14 + dx, .9, 82 + dz);
for (const [x, z, c] of [[-12, 86, 0xff7a59], [6, 89, 0xffc93c], [24, 87, 0x5fb3a8], [-22, 90, 0xff5fa2]]) { box(.08, 1.9, .08, 0xffffff, x, .95, z);
  const u = new THREE.Mesh(new THREE.ConeGeometry(1.3, .5, 8), mat(c)); u.position.set(x, 2, z); u.castShadow = true; scene.add(u); box(1.8, .04, .9, c, x + .4, .1, z + 1.1); }
box(2.6, .1, .1, DARKWOOD, 0, 1.1, 79); box(.1, 1.1, .1, DARKWOOD, -1.2, .55, 79); box(.1, 1.1, .1, DARKWOOD, 1.2, .55, 79);
[0xff7a59, 0xffc93c, 0x5fb3a8, 0x9b72cf, 0xff5fa2].forEach((c, i) => { const b = box(.45, 2.1, .08, c, -1 + i * .5, 1.05, 78.8); b.rotation.x = -.18; });
label('THE STRAND', 12, .08, 77.5, 8, { flat: true, rot: Math.PI, fg: '#b59a5a' });

// ------------------------------------------------------------ characters
function makePerson(o = {}) {
  const g = new THREE.Group(), u = g.userData;
  const limb = (w, h, c, x, y) => { const geo = new THREE.BoxGeometry(w, h, w); geo.translate(0, -h / 2, 0);
    const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, 0); m.castShadow = true; g.add(m); return m; };
  u.legL = limb(.22, .8, o.pants ?? 0x3b4a6b, -.15, .8); u.legR = limb(.22, .8, o.pants ?? 0x3b4a6b, .15, .8);
  box(.62, .7, .34, o.shirt ?? 0xffffff, 0, 1.15, 0, g);
  u.armL = limb(.17, .65, o.shirt ?? 0xffffff, -.4, 1.48); u.armR = limb(.17, .65, o.shirt ?? 0xffffff, .4, 1.48);
  box(.42, .42, .4, o.skin ?? 0xe8b88f, 0, 1.73, 0, g);
  box(.46, .16, .44, o.hair ?? 0x4a3323, 0, 1.98, -.02, g);
  box(.08, .06, .02, 0x222222, -.1, 1.76, .21, g); box(.08, .06, .02, 0x222222, .1, 1.76, .21, g);
  if (o.hat) { box(.48, .14, .46, o.hat, 0, 2.06, 0, g); box(.4, .05, .25, o.hat, 0, 2.0, .3, g); }
  if (o.prop) o.prop(g);
  return g;
}
function animPerson(g, moving, t) {
  const u = g.userData, s = moving ? Math.sin(t * 11) * .7 : 0;
  u.legL.rotation.x = s; u.legR.rotation.x = -s; u.armL.rotation.x = -s * .8; if (!u.armLock) u.armR.rotation.x = s * .8;
}
function makeGull() { const g = new THREE.Group(); box(.5, .35, .7, 0xffffff, 0, .45, 0, g); box(.3, .3, .3, 0xffffff, 0, .75, .3, g);
  box(.1, .08, .25, 0xf2a01e, 0, .72, .55, g); box(.56, .1, .5, 0x9aa0a6, 0, .58, -.05, g);
  g.userData.legL = box(.06, .3, .06, 0xf2a01e, -.1, .15, 0, g); g.userData.legR = box(.06, .3, .06, 0xf2a01e, .1, .15, 0, g);
  g.userData.armL = g.userData.armR = new THREE.Object3D(); return g; }
function makeRaccoon() { const g = new THREE.Group(); box(.5, .4, .9, 0x7d7f85, 0, .4, 0, g); box(.4, .35, .35, 0x9a9da3, 0, .55, .55, g);
  box(.42, .1, .1, 0x222222, 0, .6, .7, g); for (let i = 0; i < 4; i++) box(.18, .18, .18, i % 2 ? 0x222222 : 0x9a9da3, 0, .5 + i * .05, -.5 - i * .17, g);
  g.userData.legL = box(.1, .2, .1, 0x333333, -.15, .1, .2, g); g.userData.legR = box(.1, .2, .1, 0x333333, .15, .1, .2, g);
  g.userData.armL = g.userData.armR = new THREE.Object3D(); return g; }

// Ryder
const ryder = makePerson({ shirt: 0xf6efe1, pants: 0x4a5d4a, hair: 0x6b4a2b, hat: 0xc8553d,
  prop: g => { const c = box(.3, .4, .04, 0xb07a4a, .42, 1.05, .22, g); box(.24, .3, .02, 0xffffff, 0, 0, .03, c); } });
const armBoard = box(.1, .55, 2.3, 0xffc93c, -.5, 1.1, 0, ryder), rideBoard = box(.6, .08, 2.4, 0xffc93c, 0, -.04, 0, ryder);
armBoard.visible = rideBoard.visible = false;
ryder.userData.armLock = true; ryder.userData.armR.rotation.x = -.9;
scene.add(ryder);
const player = { x: -3, z: 11, floor: 0, y: 0, boost: 0, board: false };
let riding = null, surfCount = 0;

// tenants. Brandon is real (hi Brandon); the other studio artists are fictional.
const headphones = g => { box(.5, .07, .12, 0x111111, 0, 2.1, 0, g); box(.09, .24, .22, 0x111111, -.26, 1.76, 0, g); box(.09, .24, .22, 0x111111, .26, 1.76, 0, g); };
const ARTISTS = [
  { n: 'Marisol', m: 'oil painter', shirt: 0xd9603b, hair: 0x2b1a12, rent: 90, likes: ['paint', 'towels'], studio: 0,
    chat: ['"I\'ve been painting this one nasturtium for six weeks. It keeps changing. So do I."', '"Do you think turpentine counts as a personality?"'] },
  { n: 'Juniper', m: 'fiber artist', shirt: 0x9b72cf, hair: 0xc8553d, rent: 70, likes: ['yarn', 'herbs'], studio: 1,
    chat: ['"I\'m crocheting a cozy for the whole house. I\'m on the porch."', '"Everything is a bookmark if you\'re brave enough."'] },
  { n: 'Otto', m: 'block printer', shirt: 0x2f6f73, hair: 0x888888, rent: 85, likes: ['towels', 'paint'], studio: 2,
    chat: ['"I carved the whole print backwards. On purpose. Twice."', '"Ink under the fingernails is just a manicure with intent."'] },
  { n: 'Kiki', m: 'ceramicist', shirt: 0xe2a93b, hair: 0x3a2a55, rent: 95, likes: ['towels', 'coffee'], studio: 3,
    chat: ['"This mug holds exactly one emotion."', '"I named every bowl. That one\'s Greg. Greg is not for sale."'] },
  { n: 'Beans', m: 'small-batch coffee roaster', shirt: 0x6b4a2b, hair: 0xd9a05b, rent: 80, likes: ['yarn', 'pancake'], floor: 1, x: 5, z: -4, room: 'Roastery, upstairs',
    chat: ['"I can taste colors now. Today\'s roast is a confident teal."', '"I knitted a sweater for the roaster. It was cold. Now it\'s on fire. Unrelated."', '"Smell that? First crack. Best sound in the house. Don\'t tell Brandon."'] },
  { n: 'Brandon', m: 'producer, totally vibing', shirt: 0x222831, hair: 0x3a2a1a, rent: 100, likes: ['cord', 'coffee'], floor: 1, x: -6.3, z: 3.8, face: -Math.PI / 2, sway: .3, room: 'Recording studio, upstairs', prop: headphones,
    chat: ['"Is this too much reverb? Trick question. There\'s no such thing."', '"I sampled the coffee roaster. It\'s the lead now."', '"Sorry, can\'t hear you. I mean I can. I\'m just vibing."', '"This one\'s called \'Paper Towel Shortage (Ryder\'s Theme).\'"'] },
  { n: 'Hank', m: 'leather worker', shirt: 0x8a4b2a, hair: 0x5a3a22, rent: 110, likes: ['coffee', 'cord'], floor: 1, x: 2.3, z: 3.8, room: 'Shared studio, upstairs',
    chat: ['"Made-to-measure belts. I measure the soul first, then the waist."', '"Smell that? That\'s commitment."'] },
  { n: 'Solène', m: 'performance artist', shirt: 0x111111, hair: 0xf2f2f2, rent: 60, likes: ['herbs', 'pancake'], floor: 1, x: 6.6, z: 2.9, room: 'Shared studio, upstairs',
    chat: ['"Shh. I am currently being a chair."', '"My next piece is me, not paying rent, for 40 minutes. It\'s about capitalism."'] },
];
ARTISTS.forEach(a => {
  if (a.studio != null) {
    a.floor = 0; const cx = [-6, -2, 2, 6][a.studio]; a.x = cx + .6; a.z = -4.4; a.room = `Studio ${a.studio + 1}, downstairs`;
    box(1.6, .08, .7, WOOD, cx - .8, .8, -5.4); box(.1, .8, .6, DARKWOOD, cx - 1.5, .4, -5.4); box(.1, .8, .6, DARKWOOD, cx - .1, .4, -5.4);
    box(.08, 1.5, .08, DARKWOOD, cx + 1.3, .75, -5.3); box(.9, 1, .06, 0xffffff, cx + 1.3, 1.3, -5.22); box(.6, .6, .03, a.shirt, cx + 1.3, 1.3, -5.18);
    box(1.3, .02, 1.6, a.shirt, cx, .11, -3.6).castShadow = false;
  }
  a.face ??= Math.PI; a.sway ??= 1.2;
  a.obj = makePerson({ shirt: a.shirt, hair: a.hair, pants: pick([0x3b4a6b, 0x55524a, 0x2b2622]), skin: pick([0xe8b88f, 0xc68a5e, 0x8d5a3b, 0xf2cfae]), prop: a.prop });
  a.obj.position.set(a.x, 0, a.z); (a.floor ? U : G).add(a.obj); addBubble(a.obj);
  a.need = null; a.needT = 0; a.mood = 60; a.due = 0; a.snooze = 0; a.phase = Math.random() * 9;
  interact.push({ pos: a.obj.position, get floor() { return a.floor; }, r: 1.8, label: () => artistLabel(a), act: () => artistAct(a) });
});
const brandon = ARTISTS.find(a => a.n === 'Brandon');
const booth = new THREE.Group(); booth.position.set(8, 0, 11.5); booth.visible = false; scene.add(booth);
box(2.4, .9, .8, 0x222222, 0, .45, 0, booth); box(2.4, .06, .9, 0xff5fa2, 0, .93, 0, booth);
for (const x of [-.6, .6]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .05, 16), mat(0x111111)); d.position.set(x, 1, 0); booth.add(d); }
for (const x of [-1.9, 1.9]) { box(.8, 1.6, .7, 0x1c1c1c, x, .8, 0, booth); box(.5, .5, .04, 0xff7a3c, x, 1.1, .36, booth); }

// dogs
function makeDog(c, c2) {
  const g = new THREE.Group(), u = g.userData;
  box(.42, .42, .95, c, 0, .52, 0, g); box(.38, .38, .38, c, 0, .78, .58, g); box(.2, .16, .22, c2, 0, .7, .84, g); box(.1, .08, .06, 0x222222, 0, .76, .96, g);
  box(.1, .26, .16, c2, -.22, .78, .5, g); box(.1, .26, .16, c2, .22, .78, .5, g);
  u.tail = box(.14, .14, .5, c2, 0, .72, -.68, g);
  const leg = (x, z) => { const m = box(.11, .32, .11, c2, x, .16, z, g); return m; };
  u.legL = leg(-.14, .32); u.legR = leg(.14, .32); leg(-.14, -.32); leg(.14, -.32); u.armL = u.armR = new THREE.Object3D();
  return g;
}
// Charlie the golden retriever patrols the front yard
const dog = makeDog(0xe6b450, 0xf2cf7e), tail = dog.userData.tail;
scene.add(dog); addBubble(dog, 1.6);
let dogCool = 0;
interact.push({ pos: dog.position, floor: 0, r: 1.5, label: () => dogCool <= 0 ? 'Pet Charlie 🐕' : null,
  act: () => { dogCool = 18; addVibes(3); sfx(880, .1); toast(pick(['Charlie has been pet. He is golden in color and in spirit.', 'Charlie approves of your management style.', 'Charlie leans on your leg with his whole weight. Vibes improve measurably.', 'Charlie brings you a single flip-flop. It is not yours.'])); } });

// ------------------------------------------------------------ nav graph for NPCs (ground floor + yard)
const N = { street: [-3, 14.4], streetW: [-26, 14.4], streetE: [26, 14.4], gate: [-3, 13], yard: [-3, 10.5], yardE: [5, 10.5], yardW: [-9, 10.5], porch: [-3, 7.4],
  shop: [-3, 3.8], shopW: [-6, 4.4], shopE: [0, 4.6], cafeDoor: [1.2, 3.5], cafe: [5, 4], hall: [-3, -1], h1: [-6, -1], h2: [-2, -1], h3: [2, -1], h4: [6, -1],
  s1: [-6, -3.6], s2: [-2, -3.6], s3: [2, -3.6], s4: [6, -3.6], side: [-9.3, -1], sideM: [-10.5, -1], sideS: [-10.5, 10.5], sideN: [-10.5, -8],
  gardenW: [-5, -10.2], gardenE: [5, -10.2], gardenN: [0, -12.6] };
const EDGES = 'street-gate street-streetW street-streetE gate-yard yard-yardE yard-yardW yard-porch porch-shop shop-shopW shop-shopE shop-cafeDoor cafeDoor-cafe shop-hall hall-h1 hall-h2 h2-h3 h3-h4 h1-s1 h2-s2 h3-s3 h4-s4 h1-side side-sideM sideM-sideS sideS-yardW sideM-sideN sideN-gardenW gardenW-gardenE gardenW-gardenN gardenE-gardenN';
const ADJ = {}; for (const k in N) ADJ[k] = [];
EDGES.split(' ').forEach(e => { const [a, b] = e.split('-'); ADJ[a].push(b); ADJ[b].push(a); });
function route(a, b) {
  const prev = { [a]: null }, q = [a];
  while (q.length) { const c = q.shift(); if (c === b) break; for (const n of ADJ[c]) if (!(n in prev)) { prev[n] = c; q.push(n); } }
  const p = []; for (let c = b; c !== a && c != null; c = prev[c]) p.unshift(c); return p;
}
const PLACE = { yard: 'front yard', yardE: 'front yard', yardW: 'front yard', porch: 'porch', shop: 'shop', shopW: 'shop', shopE: 'shop', cafe: 'café',
  hall: 'hallway', h3: 'hallway', gardenW: 'garden', gardenE: 'garden', gardenN: 'garden', s2: 'Studio 2', s3: 'Studio 3' };
const PUBLIC = ['yard', 'yardE', 'yardW', 'porch', 'shop', 'shopW', 'shopE', 'cafe', 'gardenW', 'gardenE', 'gardenN'];

class Walker {
  constructor(obj, node, speed) { this.obj = obj; this.node = node; this.speed = speed; this.path = []; this.ox = rand(-.45, .45); this.oz = rand(-.45, .45);
    obj.position.set(N[node][0] + this.ox, 0, N[node][1] + this.oz); scene.add(obj); }
  goTo(n) { this.path = route(this.node, n); }
  update(dt, t) {
    const moving = this.path.length > 0;
    if (moving) {
      const [tx, tz] = N[this.path[0]], p = this.obj.position, dx = tx + this.ox - p.x, dz = tz + this.oz - p.z, d = Math.hypot(dx, dz);
      if (d < .15) this.node = this.path.shift();
      else { const s = Math.min(d, this.speed * dt); p.x += dx / d * s; p.z += dz / d * s; this.obj.rotation.y = Math.atan2(dx, dz); }
    }
    animPerson(this.obj, moving, t + this.ox * 9); return moving;
  }
}
let guests = [], troubles = [];
// the regulars: Mario (Un Mar de Colores), Guigo (always filming), Truffles (Will's dog)
const regulars = []; const ROAM = [...PUBLIC, 'hall', 'h3', 'sideM'];
function regular(obj, node, speed, inter) { const w = new Walker(obj, node, speed); w.wait = rand(1, 5); regulars.push(w); interact.push({ pos: obj.position, floor: 0, r: 1.8, ...inter }); return w; }
let umdcDue = 0, filmCool = 0, truffCool = 0;
const mario = regular(makePerson({ shirt: 0x1f9ed1, pants: 0xf2a65a, hair: 0x15100c, skin: 0xc68a5e,
  prop: g => { const b = box(.1, .5, 2.3, 0xff7a59, .52, 1.05, 0, g); box(.11, .12, 2.3, 0xffc93c, 0, 0, 0, b); } }), 'gardenW', 2.2, {
  label: () => umdcDue > 0 ? `Collect Un Mar de Colores studio money from Mario ($${umdcDue})` : 'Chat with Mario',
  act: () => { if (umdcDue > 0) { const d = umdcDue; umdcDue = 0; addCash(d); stats.rent++; return ok('Mario · Un Mar de Colores', `"Un Mar's studio money, right on time, like the tide. $${d}. Now come surf with us."`); }
    ok('Mario · Un Mar de Colores', pick(['"We\'re taking the kids out Saturday. Their first waves! You should paddle out. Bring the clipboard, it probably floats."', '"The ocean is for everybody. That\'s the whole thing. That\'s the mission."', '"Boards are on the rack at the beach. Borrow one. You look like a man who needs a wave."', '"One of the kids stood up on her first wave today. Whole beach lost it. Best day."', '"Un mar de colores. An ocean of colors. Also there\'s sand in the upstairs hallway, that\'s us, sorry."'])); } });
const guigo = regular(makePerson({ shirt: 0x2b2b2b, pants: 0x3a3a3a, hair: 0x15100c, skin: 0xd9a678,
  prop: g => { box(.5, .75, .14, 0x15100c, 0, 1.6, -.24, g); box(.14, .5, .3, 0x15100c, -.26, 1.6, -.08, g); box(.14, .5, .3, 0x15100c, .26, 1.6, -.08, g);
    box(.3, .24, .34, 0x1c1c1c, .28, 1.62, .42, g); box(.16, .16, .14, 0x4fd1ff, .28, 1.62, .64, g); g.userData.armLock = true; } }), 'yardE', 2.4, {
  label: () => filmCool <= 0 ? 'Let Guigo film you 🎥' : 'Chat with Guigo',
  act: () => { if (filmCool <= 0) { filmCool = 25; addVibes(2); }
    ok('Guigo · filming everything', pick(['"Hold on. Walk in again, but like you DON\'T know I\'m filming."', '"That was perfect. I wasn\'t recording. One more."', '"I\'m making a documentary about the paper towel shortage. It\'s a trilogy."', '"Don\'t look at the camera. Okay now look at the camera. Now look at Charlie. Beautiful."', '"I\'ve got four hours of Truffles sleeping. It\'s my best work."', '"The light in this house is unreal. Do not move that chair. Ever."'])); } });
guigo.obj.userData.armR.rotation.x = -1.45;
const truffles = regular(makeDog(0x6b4226, 0x4e2f1a), 'shop', 2.6, {
  label: () => truffCool <= 0 ? 'Pet Truffles 🐕 (Will\'s dog)' : null,
  act: () => { truffCool = 18; addVibes(3); sfx(820, .1); toast(pick(['Truffles is Will\'s dog, but emotionally, everyone\'s.', 'Truffles accepts the pets and resumes patrol.', 'Truffles sniffs the clipboard. It passes inspection.', 'Truffles has located a crumb. Truffles is thriving.'])); } });
addBubble(truffles.obj, 1.6);


// ------------------------------------------------------------ content
const EXCUSES = [
  '"I\'m between grants right now. And between the grants before those."', '"I Venmo\'d you. Spiritually."',
  '"My collector is \'circling back.\' He\'s been circling since March."', '"You can\'t talk money during a Mercury retrograde, Ryder. You know this."',
  '"I put all my cash into a kiln. Not investing. Physically."', '"What if the unpaid rent IS the art piece?"',
  '"A seagull took my wallet. I respect him too much to ask for it back."', '"I get paid in exposure. Do you take exposure?"',
  '"I spent it on a very important rock."', '"Money is a construct. So is this studio, technically. Anyway."',
];
const TITLES = ['Untitled (Seagull, Weeping)', 'Self-Portrait as a Parking Ticket', 'Tremont Street, But Emotional', 'Pier Pressure', 'Marine Layer No. 47',
  'Burrito, Deconstructed', 'Coast Highway at 3 AM (I Was Fine)', 'Study of My Roommate\'s Dishes', 'The Strand Remembers', 'Still Life With Unpaid Invoice',
  'Low Tide, High Anxiety', 'Portrait of Ryder Asking for Rent'];
const TROUBLE = [
  { id: 'guitar', e: '🎸', n: 'Acoustic Guitar Guy', look: { shirt: 0x7a9e7e, hair: 0xd9b36b }, at: ['porch', 'gardenE', 'shop'],
    line: '"Anyway, here\'s that one song everybody knows—"',
    opts: [['"Sir, this is a figure drawing class."', 'He nods solemnly and leaves to find "a more acoustic room."'], ['Request a song he doesn\'t know', 'He panics, says "uh, I gotta restring," and flees.']] },
  { id: 'crypto', e: '📈', n: 'Crypto Bro', look: { shirt: 0x1e3a8a, hair: 0x222222, hat: 0x111111 }, at: ['shop', 'cafe', 'yardE'],
    line: '"Have you considered putting the entire house on the blockchain? I\'m talking tokenized pottery."',
    opts: [['"We only accept pancakes and sincerity."', 'He checks his phone, whispers "it\'s down again," and walks into the sea.'], ['Hand him a paintbrush', 'He holds it like a live eel, then quietly leaves.']] },
  { id: 'toucher', e: '👆', n: 'The Art Toucher', look: { shirt: 0xe8c8d8, hair: 0x999999 }, at: ['shopW', 'shopE', 's2'],
    line: '"I\'m not TOUCHING it, I\'m FEELING the brushstrokes. With my hands."',
    opts: [['"Feel with your eyes, friend."', 'She gasps like it\'s the wisest thing she\'s ever heard and wanders off, transformed.'], ['Offer the petting-zoo painting', 'She pats the designated painting. Everyone wins.']] },
  { id: 'influencer', e: '🤳', n: 'Ring Light Influencer', look: { shirt: 0xff5fa2, hair: 0xf2d16b }, at: ['hall', 'porch', 'gardenN'],
    line: '"Can everyone, like, not make art for one sec? It\'s messing up my shot."',
    opts: [['"The golden hour is actually across the street."', 'She sprints. The hallway is free.'], ['Photobomb with the clipboard', 'She posts it anyway. You go mildly viral as "Clipboard Dad."']] },
  { id: 'critic', e: '🧐', n: '"My Kid Could Paint That" Guy', look: { shirt: 0xc9b458, hair: 0x6b4a2b }, at: ['shop', 'shopE', 's3'],
    line: '"Eight hundred dollars? My kid could paint that."',
    opts: [['"Great! Kids\' workshop is Saturday, $40."', 'He signs his kid up out of spite. Revenue is revenue.'], ['"But did they?"', 'He stares into the middle distance for a while, then leaves a changed man.']] },
  { id: 'code', e: '📋', n: 'Chad from Code Compliance', look: { shirt: 0xf2f2f2, hair: 0x3a2a1a, pants: 0x8a8a6a }, at: ['hall', 'yardW', 'cafe'],
    line: '"I\'m gonna need to see a permit for this... *gestures at everything* ...vibe."',
    opts: [['Show him the clipboard', 'He recognizes a fellow clipboard professional, salutes, and leaves.'], ['Offer a pancake', 'Chad eats the pancake. Chad has never been happy before. Chad leaves.']] },
  { id: 'gull', e: '🐦', n: 'A Very Confident Seagull', model: 'gull', at: ['cafe', 'yard', 'gardenW'],
    line: 'SQUAWK. (He walked in like he pays rent. He is eyeing the pancakes.)',
    opts: [['"Shoo!"', 'The seagull leaves, but slowly, to make a point.'], ['Negotiate with a single fry', 'A deal is struck. He\'ll be back. He always comes back.']] },
  { id: 'raccoon', e: '🦝', n: 'Supply Closet Raccoon', model: 'raccoon', at: ['gardenE', 'h3', 'gardenN'],
    line: '*chitters* (He is holding a glue stick and will not make eye contact.)',
    opts: [['Trade him for the glue stick', 'He accepts a pinecone in exchange. Fair market value.'], ['"We talked about this, Gary."', 'Gary leaves. Gary is not sorry.']] },
];
const EVENTS = [
  { n: 'Art Brunch & Market', prep: [['Flip the first pancakes', 4.2, 3.2], ['Set up vendor tables', 5, 10.5], ['Put out the welcome chalkboard', -4.6, 12]] },
  { n: 'Figure Drawing Night', prep: [['Set up easels in the shop', -1, 3.6], ['Wake the model (napping in the hammock)', 7.1, -9], ['Dim the lights just right', -6.5, 2.6 + .9]] },
  { n: 'Vinyl Chess Club', prep: [['Drop the needle on the record', .9, 4.8], ['Set the chess tables', -2, -8.6], ['Find the missing bishop', -9.5, -11.4]] },
  { n: 'Holiday Night Market', prep: [['Plug in the string lights', -11, 11.6], ['Build the vendor stalls', 8, 10.5], ['Find Cafe Noche', -3, 4.6]] },
];
const PARTY = { n: 'THE BIG PARTY', prep: [['Plug in every string light you own', -11, 11.6], ['Build the DJ booth', 8, 11.6], ['Hang the disco ball in the shop', -3, 4.6]] };
const PARTY_TASKS = [
  [{ l: 'Ask Brandon to DJ the big party', x: -5.1, z: 3.8, f: 1, dj: true, d: '"Say less." He was already making the setlist.' },
   { l: 'Hang the party banner on the porch', x: 3, z: 7.4, f: 0, d: 'It says "DEAR TOMORROW, PARTY TODAY." Slightly crooked. Perfect.' }],
  [{ l: 'Load the ice chest from the Land Rover', x: 2.6, z: 14.6, f: 0, d: 'The Land Rover made a noise. It always makes a noise.' },
   { l: 'Borrow folding tables from the Un Mar room', x: -4, z: -3.2, f: 1, d: 'Slightly sandy. Structurally sound.' }],
  [{ l: 'Grab the taco order from the Tacoma', x: -9, z: 14.6, f: 0, d: '200 tacos. You counted 199. Nobody saw anything.' },
   { l: 'Pick flowers for the party tables', x: 1.5, z: -13.1, f: 0, d: 'The garden forgives you.' }],
];

// ------------------------------------------------------------ game state
let state = 'menu', day = 1, clock = 0, vibes = 70, cashToday = 0, bank = 0, overhead = 350;
const inv = []; let needTimer = 6, troubleTimer = 20, guestTimer = 3, tipTimer = 0, saleTimer = 12, uiTimer = 0;
let event = EVENTS[0], prepSpots = [], prepShown = false, eventOn = false, eventHit = false, eventOver = false;
let stats = {}; const paintings = [];
let isParty = false, partyDone = 0, partyLeft = [], partySpots = [], djBooked = false, partyScore = 0;
const DAY_LEN = 240, PREP_AT = 85, EVENT_AT = 160, EVENT_END = 230;

function addVibes(v) { vibes = clamp(vibes + v, 0, 100); }
function addCash(v) { cashToday += v; bank += v; stats.cash += v; sfx(990, .07); setTimeout(() => sfx(1320, .1), 70); }
function toast(msg) {
  const d = document.createElement('div'); d.className = 'toast card'; d.textContent = msg; $('toasts').appendChild(d);
  while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
  setTimeout(() => d.remove(), 4200);
}
let actx;
function sfx(f, dur, type = 'triangle') {
  if (!actx) return; const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.08, actx.currentTime); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + dur);
  o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
}
function drawInv() {
  for (let i = 0; i < 3; i++) $('s' + i).textContent = inv[i] ? ITEMS[inv[i]][0] : '';
  $('invhint').textContent = inv.includes('coffee') ? 'Q: drink the coffee' : ''; $('invhint').style.display = inv.includes('coffee') ? '' : 'none';
}

// dialog
let dlgChoices = [];
function dialog(name, text, choices) {
  state = 'dialog'; dlgChoices = choices;
  $('dname').textContent = name; $('dtext').textContent = text; $('choices').innerHTML = '';
  choices.forEach((c, i) => { const b = document.createElement('button'); b.textContent = `${i + 1}. ${c[0]}`; b.onclick = () => choose(i); $('choices').appendChild(b); });
  $('dialog').style.display = 'block'; $('prompt').style.display = 'none';
}
function choose(i) {
  const c = dlgChoices[i]; if (!c) return;
  $('dialog').style.display = 'none'; state = 'play'; sfx(520, .06); c[1] && c[1]();
}
const ok = (name, text, fn) => dialog(name, text, [['Okay', fn]]);

// artists
function artistLabel(a) {
  const e = a.need && ITEMS[a.need][0];
  if (a.need && inv.includes(a.need)) return `Give ${e} to ${a.n}`;
  if (a.need && inv.includes('tikka')) return `Give 🍛 tikka masala to ${a.n} instead`;
  if (a.need) return `Ask ${a.n} what's up (${e})`;
  if (a.due > 0 && a.snooze <= 0) return `Collect studio money from ${a.n} ($${a.due})`;
  return `Chat with ${a.n}`;
}
function artistAct(a) {
  const who = `${a.n} · ${a.m}`;
  const give = a.need && (inv.includes(a.need) ? a.need : inv.includes('tikka') ? 'tikka' : null);
  if (give) {
    inv.splice(inv.indexOf(give), 1); drawInv();
    a.need = null; a.mood = give === 'tikka' ? 100 : clamp(a.mood + 35, 0, 100);
    if (give === 'tikka') toast(`${a.n} has forgotten what they even asked for. Tikka masala fixes everything.`); addVibes(5); stats.needs++; sfx(784, .1); setTimeout(() => sfx(1047, .14), 90);
    toast(`${a.n}: ${pick(['"You\'re a saint, Ryder."', '"The work can continue!"', '"I was THIS close to using my shirt."', '"Bless this house and its manager."'])}`);
    return;
  }
  if (a.need) return ok(who, `"Ryder! I desperately need ${ITEMS[a.need][1]}. I think there's some in the ${ITEMS[a.need][2]}."`);
  if (a.due > 0 && a.snooze <= 0) {
    if (a.mood >= 65) { const d = a.due; a.due = 0; addCash(d); stats.rent++; return ok(who, `"Studio money! Here you go, $${d}. Worth every penny for this place."`); }
    return dialog(who, pick(EXCUSES), [
      ['"No stress. Tomorrow."', () => { a.snooze = 999; addVibes(3); a.mood = clamp(a.mood + 10, 0, 100); toast(`${a.n} owes you one. (And also $${a.due}.)`); }],
      ['"Rent is rent, my friend."', () => {
        if (Math.random() < a.mood / 100 + .3) { const d = a.due; a.due = 0; a.mood -= 15; addCash(d); stats.rent++; toast(`${a.n} sighs and hands over $${d}.`); }
        else { a.snooze = 40; addVibes(-3); a.mood -= 5; toast(`${a.n} "has to take this call." Their phone is a banana. Try again later.`); } }],
      ['"...Can you pay in art?"', () => {
        if (paintings.length >= 8) return toast('The shop walls are full. Even the bathroom has a triptych.');
        const t = pick(TITLES); a.due = 0; addVibes(2); hangPainting(t, a.shirt);
        ok(who, `"DEAL." You are now the owner of "${t}." It's hanging in the shop. Maybe someone will buy it.`); }],
    ]);
  }
  ok(who, pick(a.chat));
}
function hangPainting(title, color) {
  const i = paintings.length, tex = canvasTex(64, 64, g => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 64, 64);
    for (let k = 0; k < 9; k++) { g.fillStyle = `hsl(${rand(0, 360)},70%,${rand(40, 70)}%)`; g.beginPath(); g.arc(rand(8, 56), rand(8, 56), rand(4, 16), 0, 7); g.fill(); } });
  const m = new THREE.Mesh(new THREE.BoxGeometry(.06, .8, .8), [mat(color), new THREE.MeshLambertMaterial({ map: tex }), mat(color), mat(color), mat(color), mat(color)]);
  m.rotation.z = -.5; m.position.set(-7.75, .5, 2.2 + i * .45 + (i > 3 ? .3 : 0)); G.add(m);   // leaned against the west wall so it shows in cutaway
  paintings.push({ title, mesh: m, price: Math.round(rand(4, 40)) * 10 });
}

// troublemakers
function spawnTrouble() {
  const def = pick(TROUBLE.filter(d => !troubles.some(t => t.def === d))); if (!def) return;
  const obj = def.model === 'gull' ? makeGull() : def.model === 'raccoon' ? makeRaccoon() : makePerson({ ...def.look, skin: pick([0xe8b88f, 0xc68a5e, 0xf2cfae]) });
  addBubble(obj, def.model ? 1.7 : 2.7);
  const w = new Walker(obj, pick(['streetW', 'streetE']), def.model ? 3.4 : 2.6); w.def = def; w.target = pick(def.at); w.mode = 'arriving'; w.goTo(w.target);
  w.inter = { pos: obj.position, floor: 0, r: 2, label: () => w.mode === 'trouble' ? `Deal with ${def.n}` : null,
    act: () => dialog(def.n, def.line, def.opts.map(o => [o[0], () => ok(def.n, o[1], () => { w.mode = 'leaving'; obj.userData.setBubble(null); w.goTo(pick(['streetW', 'streetE'])); addVibes(6); stats.trouble++; if (Math.random() < .35) { addCash(20); toast('They tipped $20 on the way out?!'); } })])) };
  interact.push(w.inter); troubles.push(w);
}
function removeWalker(w, list) { scene.remove(w.obj); list.splice(list.indexOf(w), 1); if (w.inter) interact.splice(interact.indexOf(w.inter), 1); }

// event prep + party errands
function makeSpot(label, x, z, f, color, emoji, onDone) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.55, .07, 8, 24), new THREE.MeshBasicMaterial({ color }));
  ring.rotation.x = Math.PI / 2; ring.position.set(x, .15, z); (f ? U : G).add(ring); addBubble(ring, 1.4); ring.userData.setBubble(emoji);
  ring.userData.bubble.position.set(0, 0, -1.4);   // ring is rotated, so "up" is -z locally
  const spot = { label, ring, done: false };
  spot.inter = { pos: ring.position, floor: f, r: 1.6, label: () => label, act: () => { spot.done = true; removeSpot(spot); sfx(700, .1); onDone(spot); } };
  interact.push(spot.inter); return spot;
}
function removeSpot(s) { if (s.ring.parent) s.ring.parent.remove(s.ring); const i = interact.indexOf(s.inter); if (i >= 0) interact.splice(i, 1); }
function showPrep() {
  prepShown = true; toast(`⏰ ${event.n} starts at 5 PM. Time to set up!`); sfx(440, .2);
  prepSpots = event.prep.map(([label, x, z]) => makeSpot(label, x, z, 0, 0xffc93c, '✨', () => { addVibes(2);
    const left = prepSpots.filter(s => !s.done).length; toast(left ? `Done! ${left} more to set up.` : `${event.n} is READY. You're a professional.`); }));
}
function clearPrep() { prepSpots.forEach(removeSpot); prepSpots = []; }
function showPartyTasks() {
  partySpots.forEach(removeSpot);
  partySpots = partyLeft.map(t => makeSpot(t.l, t.x, t.z, t.f, 0xff5fa2, '🎉', () => {
    partyLeft.splice(partyLeft.indexOf(t), 1); partyDone++; if (t.dj) djBooked = true; addVibes(3); toast(`🎉 Party prep ${partyDone}/6. ${t.d}`); }));
}

// days
function startDay() {
  clock = 0; cashToday = 0; overhead = Math.min(350 + (day - 1) * 60, 800);
  isParty = day % 4 === 0; event = isParty ? PARTY : EVENTS[(day - 1 - Math.floor(day / 4)) % EVENTS.length];
  if (day % 4 === 1) { partyDone = 0; partyLeft = []; djBooked = false; }
  if (!isParty) partyLeft.push(...PARTY_TASKS[day % 4 - 1]); else partyLeft = [];
  daily = {}; showPartyTasks(); umdcDue += 120; surfCount = 0; riding = null; player.board = false;
  booth.visible = false;
  if (brandon.dj) { brandon.dj = false; brandon.floor = 1; U.add(brandon.obj); brandon.obj.position.set(brandon.x, 0, brandon.z); }
  stats = { cash: 0, needs: 0, missed: 0, trouble: 0, rent: 0, sold: 0, waves: 0 };
  needTimer = 6; troubleTimer = day === 1 ? 26 : 14; guestTimer = 3; prepShown = eventOn = eventHit = eventOver = false; clearPrep();
  [...guests].forEach(g => removeWalker(g, guests)); [...troubles].forEach(t => removeWalker(t, troubles));
  ARTISTS.forEach(a => { a.due += a.rent; a.need = null; a.snooze = 0; a.mood = clamp(a.mood, 45, 80); a.obj.userData.setBubble(null); });
  inv.length = 0; drawInv(); Object.assign(player, { x: -3, z: 11, floor: 0, y: 0, boost: 0 });
  state = 'play'; $('hud').style.display = 'block';
  toast(isParty ? `Day ${day}. TONIGHT IS THE BIG PARTY. Bills due: $${overhead}.` : `Day ${day}. Tonight: ${event.n}. Bills due: $${overhead}.`);
  if (day === 1) { setTimeout(() => toast('Tip: artists pay their studio money happily right after you help them.'), 5000);
    setTimeout(() => toast('🎉 The Big Party is in 3 days. Pink rings are party prep.'), 10000);
    setTimeout(() => toast('🏄 The ocean is straight out the front gate, past the Transit Center and the tracks. Surfing restores vibes.'), 15000);
    setTimeout(() => toast('🛠️ Supplies run out. Ace Hardware and more shops are around the block on Coast Hwy. Check the map.'), 20000); }
}
function endDay() {
  state = 'summary'; const paid = cashToday >= overhead;
  addVibes(paid ? 10 : -25);
  const over = vibes <= 0;
  $('sumtitle').textContent = over ? 'The vibes have left the building.' : `Day ${day} — closed up`;
  $('sumsub').textContent = over ? `You made it ${day} day${day > 1 ? 's' : ''}` : (paid ? 'Bills paid. The house lives on.' : 'Short on bills. The landlord sent a strongly worded postcard.');
  $('sumbody').innerHTML = `<ul>
    <li>Collected today: <b>$${cashToday}</b> of $${overhead} bills ${paid ? '✅ (+10 vibes)' : '❌ (−25 vibes)'}</li>
    <li>Artists helped: <b>${stats.needs}</b> · left hanging: <b>${stats.missed}</b></li>
    <li>Studio money collected from <b>${stats.rent}</b> of ${ARTISTS.length + 1} tenants</li>
    <li>Troublemakers handled: <b>${stats.trouble}</b></li>
    <li>Paintings sold: <b>${stats.sold}</b> · Waves ridden: <b>${stats.waves}</b></li>
    <li>${event.n}: <b>${isParty ? (partyScore >= 8 ? 'LEGENDARY. People will lie about having been there.' : partyScore >= 5 ? 'a great night. Somebody cried, in a good way.' : partyScore >= 2 ? 'fine! It was fine. There were tacos.' : 'mostly just you, Charlie, and one speaker.') + ` (${partyScore}/9)` : eventHit ? 'a legendary night' : 'a little awkward, honestly'}</b></li>
    <li>House bank, all time: <b>$${bank}</b> · Vibes: <b>${Math.round(vibes)}%</b></li></ul>`;
  $('nextbtn').textContent = over ? 'Try again' : `Start day ${day + 1}`;
  $('summary').style.display = 'flex'; $('hud').style.display = 'none';
  $('nextbtn').onclick = () => { $('summary').style.display = 'none';
    if (over) { day = 1; vibes = 70; bank = 0; umdcDue = 0; stock.towels = stock.cord = stock.paint = 3; ARTISTS.forEach(a => { a.due = 0; a.mood = 60; }); paintings.forEach(p => G.remove(p.mesh)); paintings.length = 0; } else day++;
    startDay(); };
}
function gameOver() { endDay(); }

// ------------------------------------------------------------ input
const keys = {};
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); keys[k] = true;
  if (state === 'dialog') { if ('123'.includes(k)) choose(+k - 1); else if ((k === 'e' || k === 'enter' || k === ' ') && dlgChoices.length === 1) choose(0); return; }
  if (state !== 'play') return;
  if (k === 'e' || k === ' ' || k === 'enter') doInteract();
  if (k === 'q' && inv.includes('coffee')) { inv.splice(inv.indexOf('coffee'), 1); drawInv(); player.boost = 12; sfx(300, .2, 'sawtooth');
    toast(pick(['Ryder drinks the coffee. ZOOM. (It was technically for an artist.)', 'Caffeinated. The clipboard trembles with purpose.'])); }
  if ([' ', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
});
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
let current = null;
function doInteract() { if (current) current.act(); }
// touch
const joy = { x: 0, z: 0 };
{ const j = $('joy'), st = $('stick');
  const mv = e => { const r = j.getBoundingClientRect(), t = e.touches[0]; let dx = (t.clientX - r.left - 60) / 50, dz = (t.clientY - r.top - 60) / 50;
    const d = Math.hypot(dx, dz); if (d > 1) { dx /= d; dz /= d; } joy.x = dx; joy.z = dz; st.style.transform = `translate(${dx * 35}px,${dz * 35}px)`; e.preventDefault(); };
  j.addEventListener('touchstart', mv, { passive: false }); j.addEventListener('touchmove', mv, { passive: false });
  j.addEventListener('touchend', () => { joy.x = joy.z = 0; st.style.transform = ''; });
  $('actbtn').addEventListener('touchstart', e => { e.preventDefault(); if (state === 'play') doInteract(); }, { passive: false });
}
$('startbtn').onclick = () => { $('menu').style.display = 'none'; try { actx = new (window.AudioContext || window.webkitAudioContext)(); startMusic(); } catch { } startDay(); };

// ------------------------------------------------------------ surf + music
const catchable = () => player.board && !riding && player.z > 94.5 ? waves.find(w => Math.abs(w.position.z - .6 - player.z) < 1.6) : null;
interact.push({ pos: player, floor: 0, r: 1, label: () => catchable() ? 'Pop up! 🏄' : null, act: () => { riding = catchable(); sfx(523, .12); } });
interact.push({ pos: new THREE.Vector3(0, 0, 80.2), floor: 0, r: 2.4, label: () => player.board ? 'Put the board back' : 'Borrow a surfboard 🏄 (Un Mar says it\'s cool)',
  act: () => { player.board = !player.board; sfx(660, .08); if (player.board) toast('Paddle out past the foam, wait for a wave, and hit E to pop up.'); } });
let musicGain, musicStep = 0, musicVol = 0;
function note(f, dur, type, vol, f2) {
  const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(musicGain); o.start(t); o.stop(t + dur);
}
const SCALE = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3], BASS = [55, 55, 65.4, 49];
function startMusic() {
  musicGain = actx.createGain(); musicGain.gain.value = 0; musicGain.connect(actx.destination);
  setInterval(() => { const s = musicStep++ % 64; if (musicVol < .01) return;
    if (s % 4 === 0) note(130, .22, 'sine', .5, 40);
    if (s % 4 === 2) note(7000, .03, 'square', .04);
    if (s % 8 === 4) note(190, .1, 'triangle', .2, 120);
    if ([0, 3, 6].includes(s % 8)) note(BASS[Math.floor(s / 16)], .2, 'sawtooth', .14);
    if (Math.random() < .55) note(pick(SCALE) * (Math.random() < .2 ? 2 : 1), .25, 'triangle', .09);
  }, 125);
}
function updateMusic() {
  if (!musicGain) return; let v = 0; const b = brandon.obj.position;
  if (state === 'play' || state === 'dialog') {
    if (brandon.dj) v = clamp(1.2 - Math.hypot(player.x - b.x, player.z - b.z) / 30, .15, 1);
    else if (player.floor === 1) v = clamp(1.1 - Math.hypot(player.x - b.x, player.z - b.z) / 11, .12, 1) * .8;
    else if (Math.abs(player.x) < 8 && Math.abs(player.z) < 6) v = .1;
  }
  musicVol = v; musicGain.gain.setTargetAtTime(v, actx.currentTime, .15);
}

// ------------------------------------------------------------ simulation
function collide(p, r, list) {
  for (const c of list) {
    const cx = clamp(p.x, c.x1, c.x2), cz = clamp(p.z, c.z1, c.z2), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
    else { const l = p.x - c.x1, rr = c.x2 - p.x, t = p.z - c.z1, b = c.z2 - p.z, m = Math.min(l, rr, t, b);
      if (m === l) p.x = c.x1 - r; else if (m === rr) p.x = c.x2 + r; else if (m === t) p.z = c.z1 - r; else p.z = c.z2 + r; }
  }
}
const onStairs = p => p.x > 2 && p.x < 7 && p.z > 0 && p.z < 1.5;
let moving = false, T = 0, camYaw = 0, yawT = 0, ctrlYaw = 0;
function updatePlayer(dt) {
  let mx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + joy.x;
  let mz = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0) + joy.z;
  const m = Math.hypot(mx, mz); moving = m > .1; if (!moving) ctrlYaw = yawT;
  if (moving) {
    if (m > 1) { mx /= m; mz /= m; }
    { const c = Math.cos(ctrlYaw), sn = Math.sin(ctrlYaw); [mx, mz] = [mx * c + mz * sn, -mx * sn + mz * c]; }
    const wet = player.z > 93.5;
    const sp = riding ? 4 : wet ? 3.4 : (player.boost > 0 ? 8.5 : 5.4) * (onStairs(player) ? .7 : 1);
    // sub-step so thin walls can't be tunneled
    for (let i = 0; i < 2; i++) { player.x += mx * sp * dt / 2; player.z += mz * sp * dt / 2; collide(player, .35, colliders[player.floor]); }
    player.x = clamp(player.x, -35.6, 37.6); player.z = clamp(player.z, -34.8, player.board ? 120 : 93);
    ryder.rotation.y = Math.atan2(mx, mz);
  }
  if (onStairs(player)) { player.y = (player.x - 2) / 5 * 3; player.floor = player.y > 1.5 ? 1 : 0; } else player.y = player.floor * 3;
  player.boost -= dt;
  // surfing
  const wet = player.z > 93.5; let sy = 0;
  if (player.board && player.z < 71) { player.board = false; toast('Ryder walks the board back to the rack like a responsible adult. (Teleportation is a management skill.)'); }
  if (riding) { player.z = riding.position.z - .9; sy = .75; ryder.rotation.y = Math.PI + Math.sin(T * 3) * .25;
    if (player.z <= 94.6) { riding = null; surfCount++; stats.waves++; addVibes(Math.max(2, 9 - surfCount * 2)); sfx(784, .1); setTimeout(() => sfx(1175, .2), 100);
      toast(pick(['🏄 Clean ride. A pelican nodded at you.', '🏄 Ryder gets barreled (emotionally). Vibes restored.', '🏄 You surfed holding a clipboard. Legend.', '🏄 Somewhere, Mario felt that one.', '🏄 Party wave! Well. Party of one.'])); } }
  else if (wet) sy = .12 + Math.sin(T * 2.5) * .08;
  armBoard.visible = player.board && !wet; rideBoard.visible = player.board && wet;
  ryder.position.set(player.x, player.y + sy, player.z); animPerson(ryder, moving && !wet, T * (player.boost > 0 ? 1.5 : 1));
}
function updateSim(dt) {
  clock += dt; const evMult = eventOn ? .55 : 1;
  // artist needs
  needTimer -= dt;
  const active = ARTISTS.filter(a => a.need);
  if (needTimer <= 0) { needTimer = Math.max(6, 15 - day) * rand(.7, 1.3);
    if (active.length < Math.min(6, 2 + day)) { const a = pick(ARTISTS.filter(a => !a.need && !a.dj));
      a.need = Math.random() < .6 ? pick(a.likes) : pick(NEEDABLE); a.needT = a.needMax = Math.max(40, 75 - day * 4); sfx(587, .12); } }
  for (const a of ARTISTS) {
    a.snooze -= dt; a.mood = clamp(a.mood - dt * .12, 0, 100);
    if (a.need) { a.needT -= dt;
      if (a.needT <= 0) { toast(`${a.n} gave up waiting for ${ITEMS[a.need][1]}. The muse has left.`); a.need = null; a.mood = clamp(a.mood - 30, 0, 100); addVibes(-8); stats.missed++; sfx(180, .3, 'sawtooth'); } }
    a.obj.userData.setBubble(a.need ? ITEMS[a.need][0] : (a.due > 0 && a.snooze <= 0 ? '💵' : a === brandon ? '🎵' : null));
    a.obj.userData.bubble.scale.setScalar(a.need ? 1.1 + Math.sin(T * 6) * (a.needT < 15 ? .2 : .05) : .75);
    a.obj.rotation.y = (a.dj ? 0 : a.face) + Math.sin(T * .4 + a.phase) * (a.dj ? .3 : a.sway); a.obj.userData.armR.rotation.x = -1 + Math.sin(T * 3 + a.phase) * .4;
  }
  // troublemakers
  troubleTimer -= dt;
  if (troubleTimer <= 0) { troubleTimer = Math.max(9, 26 - day * 2) * evMult * rand(.8, 1.2); if (troubles.length < 2 + Math.floor(day / 2)) spawnTrouble(); }
  for (const t of [...troubles]) {
    const mv = t.update(dt, T);
    if (t.mode === 'arriving' && !mv) { guigo.goTo(t.target); guigo.wait = 12; t.mode = 'trouble'; t.obj.userData.setBubble(t.def.e); toast(`🚨 ${t.def.n} is causing a scene in the ${PLACE[t.target] || 'house'}!`); sfx(220, .25, 'square'); }
    else if (t.mode === 'trouble') { addVibes(-.75 * dt); t.obj.rotation.y += dt * 1.5; t.obj.userData.bubble.scale.setScalar(1.1 + Math.sin(T * 8) * .12); }
    else if (t.mode === 'leaving' && !mv) removeWalker(t, troubles);
  }
  // guests
  guestTimer -= dt;
  const want = eventOn ? (isParty ? 6 + partyScore * 2 : eventHit ? 12 : 4) : (eventOver ? 0 : 3);
  if (guestTimer <= 0) { guestTimer = eventOn ? (isParty ? .8 : 1.5) : 10;
    if (guests.length < want) { const g = new Walker(makePerson({ shirt: pick([0xff7a59, 0x5fb3a8, 0xffc93c, 0x9b72cf, 0xf2f2f2, 0x3b6fb5]), hair: pick([0x2b1a12, 0xd9a05b, 0x111111, 0xc8553d]), skin: pick([0xe8b88f, 0xc68a5e, 0x8d5a3b, 0xf2cfae]), pants: pick([0x3b4a6b, 0x55524a, 0xd8c8a8]) }), pick(['streetW', 'streetE']), rand(1.8, 2.6));
      g.wait = 0; g.goTo(pick(PUBLIC)); guests.push(g); } }
  for (const g of [...guests]) {
    const mv = g.update(dt, T);
    if (!mv) { if (g.leaving) { removeWalker(g, guests); continue; }
      if (eventOn && eventHit) g.obj.position.y = Math.abs(Math.sin(T * 6 + g.ox * 20)) * .18;   // dancing
      g.wait -= dt; if (g.wait <= 0) { g.wait = rand(3, 9); if (guests.length > want) { g.leaving = true; g.obj.position.y = 0; g.goTo(pick(['streetW', 'streetE'])); } else g.goTo(pick(PUBLIC)); } }
  }
  // event
  if (!prepShown && clock >= PREP_AT) showPrep();
  if (!eventOn && !eventOver && clock >= EVENT_AT) {
    eventOn = true; eventHit = prepSpots.every(s => s.done); clearPrep(); tipTimer = 4;
    if (isParty) {
      partyScore = partyDone + (eventHit ? 3 : 0); eventHit = partyScore >= 3; addVibes(partyScore * 2 - 4);
      if (djBooked) { brandon.dj = true; brandon.need = null; brandon.floor = 0; scene.add(brandon.obj); brandon.obj.position.set(8, 0, 10.7); booth.visible = true; }
      toast(`🎉 THE BIG PARTY IS ON. Party readiness: ${partyScore}/9.${djBooked ? ' Brandon is on the decks in the yard.' : ' Nobody booked a DJ. Someone found a bluetooth speaker.'}`);
      [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => sfx(f, .18), i * 110));
    } else if (eventHit) { addVibes(10); toast(`🎉 ${event.n} is a hit! Door donations are rolling in.`); [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => sfx(f, .15), i * 110)); }
    else { addVibes(-10); toast(`😬 ${event.n} started but nothing was set up. People are being polite about it.`); sfx(160, .4, 'sawtooth'); }
  }
  if (eventOn) { tipTimer -= dt; if (tipTimer <= 0) { tipTimer = 5; addCash(isParty ? Math.round(rand(8, 16) * (1 + partyScore * .35)) : eventHit ? Math.round(rand(12, 26)) : 4); }
    if (clock >= EVENT_END) { eventOn = false; eventOver = true; toast('Last call! Everybody out, gently.'); } }
  // paintings
  saleTimer -= dt;
  if (saleTimer <= 0) { saleTimer = 12; if (paintings.length && guests.length && Math.random() < (eventOn ? .5 : .2)) {
    const p = paintings.pop(); G.remove(p.mesh); addCash(p.price); stats.sold++; toast(`🖼️ Someone bought "${p.title}" for $${p.price}!`); } }
  // regulars
  filmCool -= dt; truffCool -= dt;
  for (const r of regulars) { if (!r.update(dt, T)) { r.wait -= dt; if (r.wait <= 0) { r.wait = rand(2, 8); r.goTo(pick(ROAM)); } } }
  truffles.obj.userData.tail.rotation.y = Math.sin(T * 10) * .5; truffles.obj.userData.setBubble(truffCool <= 0 ? '🐾' : null); truffles.obj.userData.bubble.scale.setScalar(.7);
  // waves roll in
  for (const w of waves) { w.position.z -= dt * 5.5; w.position.y = .25 + Math.sin(T * 2 + w.position.z) * .08; if (w.position.z < 94 && w !== riding) w.position.z = 134 + Math.random() * 8; }
  // the Coaster
  trainT -= dt;
  if (!trainOn && trainT <= 0 && !(player.z > 51 && player.z < 55.5)) { trainOn = true; trainWarned = false; train.position.x = -130; if (player.z > 20 && player.z < 80) { sfx(311, .7, 'sawtooth'); sfx(370, .7, 'sawtooth'); } }
  if (trainOn) { train.position.x += dt * 30; if (train.position.x > 130) { trainOn = false; trainT = rand(30, 55); }
    if (Math.abs(player.x - train.position.x) < 36 && player.z > 51.2 && player.z < 55.3) { player.z = player.z < 53.25 ? 51.2 : 55.3;
      if (!trainWarned) { trainWarned = true; toast(pick(['🚆 The Coaster waits for no property manager.', '🚆 Train! A fine moment to review the clipboard.', '🚆 You wave at the train. A child waves back. Vibes: unchanged, but nice.'])); } } }
  // Brandon vibing
  const beat = 1 - (musicStep % 4) / 4; brandon.obj.position.y = beat * .07; speakers.forEach(s => s.scale.setScalar(1 + beat * .12));
  // dog
  dogCool -= dt; const da = T * .25;
  dog.position.set(Math.sin(da) * 6 - 2, 0, 10.6 + Math.sin(da * 2.3) * 1.4); dog.rotation.y = Math.atan2(Math.cos(da) * 6, Math.cos(da * 2.3) * 3.2);
  tail.rotation.y = Math.sin(T * 12) * .6; dog.userData.setBubble(dogCool <= 0 ? '🐾' : null); dog.userData.bubble.scale.setScalar(.7);
  [...prepSpots, ...partySpots].forEach(s => { if (!s.done) s.ring.scale.setScalar(1 + Math.sin(T * 5) * .12); });
  if (vibes <= 0) gameOver(); else if (clock >= DAY_LEN) endDay();
}

function updateView(dt) {
  const inside = Math.abs(player.x) < 8.2 && player.z > -6.2 && player.z < 8.9;
  const cut = player.floor === 1 || inside || (Math.abs(player.x) < 10 && player.z < 0);
  EXT.visible = !cut; U.visible = !cut || player.floor === 1;
  wallMeshes[0].forEach(m => m.scale.y = cut && player.floor === 0 ? .42 : 1);
  wallMeshes[1].forEach(m => m.scale.y = cut ? .42 : 1);
  if (player.z > 26) yawT = Math.PI; else if (player.z < 22) yawT = 0;
  camYaw += (yawT - camYaw) * (1 - Math.exp(-dt * 3.5));
  const far = player.z > 72 || player.z < -18, h = cut ? 10 : far ? 15 : 13, d = cut ? 7.5 : far ? 14 : 12;
  const ox = Math.sin(camYaw) * d, oz = Math.cos(camYaw) * d;
  const tx = player.x, ty = player.y + 1, tz = player.z, k = 1 - Math.exp(-dt * 5);
  camera.position.x += (tx + ox - camera.position.x) * k; camera.position.y += (ty + h - camera.position.y) * k; camera.position.z += (tz + oz - camera.position.z) * k;
  camera.lookAt(camera.position.x - ox, camera.position.y - h, camera.position.z - oz);
  // day cycle
  const t = clock / DAY_LEN, night = clamp((t - .62) / .33, 0, 1);
  const sky = new THREE.Color(0xbfe3f5).lerp(new THREE.Color(0xf6b27a), clamp((t - .5) / .25, 0, 1)).lerp(new THREE.Color(0x27294f), clamp((t - .78) / .2, 0, 1));
  scene.background.copy(sky); scene.fog.color.copy(sky);
  sun.intensity = 2.0 - night * 1.5; hemi.intensity = 1.1 - night * .5; sun.color.set(0xfff2d6).lerp(new THREE.Color(0xff9a5c), night);
  sun.position.set(player.x + 14 - t * 30, 26 - night * 10, player.z + 16); sun.target.position.set(player.x, 0, player.z); lamp.intensity = lamp2.intensity = night * 60;
  if (isParty && eventOn) { lamp.color.setHSL(T * .4 % 1, 1, .6); lamp2.color.setHSL((T * .4 + .5) % 1, 1, .6); lamp.intensity = lamp2.intensity = 55; } else { lamp.color.set(0xffc36b); lamp2.color.set(0xffc36b); }
}
function updateUI() {
  const mins = 540 + clock * 3, hh = Math.floor(mins / 60), mm = Math.floor(mins % 60 / 10) * 10;
  $('time').textContent = `${(hh + 11) % 12 + 1}:${String(mm).padStart(2, '0')} ${hh >= 12 ? 'PM' : 'AM'}`;
  $('dayline').textContent = `Day ${day} · ${eventOn ? '🎉 ' + event.n + ' is on!' : eventOver ? 'Closing up' : event.n + ' at 5 PM'}` + (isParty ? '' : ` · Big Party in ${4 - day % 4}d (prep ${partyDone}/6)`);
  $('vibefill').style.width = vibes + '%'; $('money').textContent = '$' + cashToday; $('goal').textContent = `of $${overhead} bills today`;
  let h = '<h4>To do</h4>';
  troubles.filter(t => t.mode === 'trouble').forEach(t => h += `<div class="urgent">🚨 ${t.def.n} — ${PLACE[t.target] || 'house'}</div>`);
  prepSpots.filter(s => !s.done).forEach(s => h += `<div>✨ ${s.label}</div>`);
  partySpots.filter(s => !s.done).forEach(s => h += `<div>🎉 ${s.label}</div>`);
  ARTISTS.filter(a => a.need).sort((a, b) => a.needT - b.needT).forEach(a => h += `<div class="${a.needT < 15 ? 'urgent' : ''}">${ITEMS[a.need][0]} ${a.n} — ${a.room} <small>(${Math.ceil(a.needT)}s)</small></div>`);
  const owed = ARTISTS.filter(a => a.due > 0 && a.snooze <= 0).length + (umdcDue > 0 ? 1 : 0); if (owed) h += `<div>💵 Studio money to collect: ${owed}</div>`;
  if (h.length < 20) h += '<div>All quiet. Suspiciously quiet.</div>';
  $('tasks').innerHTML = h; drawMap();
}

// ------------------------------------------------------------ minimap (ocean on the left, like a real map)
const MS = 1.4, mapX = z => (120 - z) * MS, mapY = x => (x + 41) * MS;
const mapBase = document.createElement('canvas'); mapBase.width = 232; mapBase.height = 116;
{ const g = mapBase.getContext('2d'), R = (x1, z1, x2, z2, c) => { g.fillStyle = c; g.fillRect(mapX(z2), mapY(x1), (z2 - z1) * MS, (x2 - x1) * MS); };
  R(-41, -46, 42, 120, '#e6e0d4'); R(-41, 93, 42, 120, '#2fa3b8'); R(-41, 76, 42, 93, '#ecd9a5');
  for (const [z1, z2] of [[15.3, 23.3], [-35, -27], [44, 50], [70, 76]]) R(-41, z1, 42, z2, '#8a8d91');
  R(-36, -27, -28, 76, '#8a8d91'); R(30, -27, 38, 76, '#8a8d91'); R(-41, 52.3, 42, 54.2, '#5b4030');
  R(-13, -16, 13, 13, '#a9bf7c'); R(-8, -6, 8, 6, '#c8553d'); R(-28, 25, 28, 43, '#cfe0dc'); R(-28, 58, 28, 70, '#f2c9a0'); R(-28, -26, 28, -17, '#d9b9a0'); R(-40, -45, 42, -36, '#d9b9a0'); R(14, -11, 27, 3, '#e8dca0');
  R(-32.5, 82, -29.5, 120, '#b07a4a');
  g.fillStyle = '#2b2622'; g.font = 'bold 8px sans-serif'; g.textAlign = 'center';
  const V = (t, z, x) => { g.save(); g.translate(mapX(z), mapY(x)); g.rotate(-Math.PI / 2); g.fillText(t, 0, 3); g.restore(); };
  V('TREMONT', 19.3, 22); V('COAST HWY', -31, 0); V('PACIFIC', 73, 8); V('tracks', 53.2, 16); V('OCEAN', 108, 0);
  g.fillText('Transit Ctr', mapX(34), mapY(0) + 3); g.fillText('ACE', mapX(-21.5), mapY(17) + 3); g.fillText('BK', mapX(-4), mapY(20.6) + 3); g.fillText('Tikka', mapX(-40.5), mapY(-33) + 3);
  g.fillStyle = '#fffdf6'; g.fillText('HOME', mapX(0), mapY(0) + 3); }
function drawMap() {
  const g = $('map').getContext('2d'); g.drawImage(mapBase, 0, 0);
  g.fillStyle = '#ff5fa2'; partySpots.filter(s => !s.done).forEach(s => g.fillRect(mapX(s.ring.position.z) - 2, mapY(s.ring.position.x) - 2, 4, 4));
  g.fillStyle = '#111'; g.beginPath(); g.arc(mapX(player.z), mapY(player.x), 4, 0, 7); g.fill(); g.fillStyle = '#ffc93c'; g.beginPath(); g.arc(mapX(player.z), mapY(player.x), 2.5, 0, 7); g.fill();
}

// ------------------------------------------------------------ main loop
let last = performance.now();
camera.position.set(-3, 14, 23);
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
  if (state === 'play') {
    updatePlayer(dt); updateSim(dt);
    current = null; let best = 1e9;
    for (const o of interact) { if (o.floor !== player.floor) continue; const d = Math.hypot(o.pos.x - player.x, o.pos.z - player.z);
      if (d < o.r && d < best && o.label()) { best = d; current = o; } }
    const pr = $('prompt'); if (current && state === 'play') { pr.style.display = 'block'; pr.innerHTML = `<kbd>E</kbd>${current.label()}`; } else pr.style.display = 'none';
    uiTimer -= dt; if (uiTimer <= 0) { uiTimer = .2; updateUI(); }
  } else if (state === 'menu') { player.x = -3 + Math.sin(T * .2) * 6; player.z = 12; }
  updateView(dt); updateMusic();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// tiny debug hook for testing
window.__dt = { player, get state() { return state; }, skip: s => { clock += s; }, ARTISTS, inv, get vibes() { return vibes; }, get troubles() { return troubles; }, spawnTrouble, brandon, stock, get overhead() { return overhead; }, waves, regulars, set day(d) { day = d; }, startDay, get riding() { return riding; } };
