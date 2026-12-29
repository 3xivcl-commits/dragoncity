// Les 8 bâtiments en vraie 3D. Chaque modèle est taillé pierre par pierre, puis fusionné par matière.
import * as T from './three.module.js';
import { ConvexGeometry } from './jsm/ConvexGeometry.js';
import { mergeGeometries } from './jsm/BufferGeometryUtils.js';
const { PI, cos, sin } = Math, TAU = PI * 2;
let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, jit = (a) => (rnd() - .5) * a;

// ---------- Matières ----------
const L = new T.TextureLoader();
const tx = (n, c = true) => { const t = L.load(`img/${n}.webp`); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (c) t.colorSpace = T.SRGBColorSpace; return t; };
const mat = (n, o) => { const t = tx(n); return new T.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.4, vertexColors: true, roughness: .92, ...o }); };
const lava = tx('m_lava');
export const M = {
  stone: mat('m_stone', { color: '#a0978d', bumpScale: 3 }), rock: mat('m_rock', { color: '#ffffff', bumpScale: 3 }), iron: mat('m_iron', { color: '#d8d0ca', metalness: .55, roughness: .5 }), wood: mat('m_wood', { color: '#ffe0c0' }),
  bronze: mat('m_bronze', { color: '#a98a6c', metalness: .7, roughness: .42 }), bone: mat('m_bone', { color: '#b9aa8c', roughness: .6 }),
  scale: mat('m_scale', { roughness: .32, metalness: .15, bumpScale: 4, side: T.DoubleSide }), moss: new T.MeshStandardMaterial({ color: '#4d5a2a', roughness: 1, vertexColors: true }),
  heart: new T.MeshStandardMaterial({ map: lava, emissiveMap: lava, emissive: '#ff8a4a', emissiveIntensity: 1.7, roughness: .3, vertexColors: true, flatShading: true }),
  lava: new T.MeshBasicMaterial({ map: lava, color: '#ffb27a', vertexColors: true }), ember: new T.MeshBasicMaterial({ color: '#ff8a2e' }), dark: new T.MeshBasicMaterial({ color: '#070508' }),
  amber: new T.MeshPhysicalMaterial({ color: '#ffa630', emissive: '#e06a08', emissiveIntensity: .9, roughness: .12, clearcoat: 1, flatShading: true, vertexColors: true }),
  teal: new T.MeshPhysicalMaterial({ color: '#4fe0d0', emissive: '#17a89a', emissiveIntensity: 1.3, roughness: .1, clearcoat: 1, flatShading: true, vertexColors: true }),
  rune: new T.MeshBasicMaterial({ color: '#5ff5e4' }),
  swirl: new T.MeshBasicMaterial({ map: tx('m_swirl'), color: '#ffffff' }),
};

// ---------- Formes de base ----------
const chamfer = (() => { const p = [], a = .5, b = .4; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) p.push(new T.Vector3(x * a, y * b, z * b), new T.Vector3(x * b, y * a, z * b), new T.Vector3(x * b, y * b, z * a)); return new ConvexGeometry(p); })();
/** Chantier : on y pose des pièces, puis on fusionne tout par matière. */
class Kit {
  constructor() { this.p = {}; this.g = new T.Group(); this.live = []; }
  add(m, geo, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, s = [1, 1, 1], tint = 1, keepUV = false } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(...s)));
    g.computeVertexNormals(); if (geo.userData.smooth) g = Object.assign(g, {});
    const P = g.attributes.position, N = g.attributes.normal, n = P.count, uv = new Float32Array(n * 2), c = new Float32Array(n * 3), k = tint * (.72 + rnd() * .5), ou = rnd(), ov = rnd();
    for (let i = 0; i < n; i++) { // projection par face, et ombre de contact vers le sol
      const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i)), q = m === 'heart' || m === 'lava' ? 1.1 : .9;
      uv[i * 2] = ou + q * (ax > ay && ax > az ? Z : X); uv[i * 2 + 1] = ov + q * (ay > ax && ay > az ? Z : Y);
      const v = m === 'heart' || m === 'lava' ? 1 : k * (.42 + .58 * Math.min(1, Math.max(0, Y / .55))); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v;
    }
    if (!keepUV) g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(c, 3)); (this.p[m] ||= []).push(g); return this;
  }
  box(m, w, h, d, x, y, z, o = {}) { return this.add(m, chamfer, x, y, z, { ...o, s: [w, h, d] }); }
  /** Assise circulaire de pierres taillées, avec ouverture facultative. */
  ring(r, y, h, n, d = .14, { gap = 0, at = 0, m = 'stone', turn = 0 } = {}) {
    for (let i = 0; i < n; i++) { const a = turn + i / n * TAU, da = Math.abs(((a - at + PI) % TAU + TAU) % TAU - PI); if (gap && da < gap) continue; this.box(m, TAU * r / n * .97, h * .96, d, sin(a) * r, y + h / 2, cos(a) * r, { ry: a + jit(.05), rx: jit(.03), rz: jit(.02) }); } return this;
  }
  rock(m, r, x, y, z, s = [1, 1, 1], d = 2) { const g = new T.IcosahedronGeometry(r, d), P = g.attributes.position, o = rnd() * 50; for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), k = 1 + .16 * sin(X * 5 / r * .6 + o) * cos(Y * 4 / r * .6 + o) + .1 * sin(Z * 9 / r * .6 + o * 2); P.setXYZ(i, X * k, Y * k, Z * k); } return this.add(m, g, x, y, z, { s, ry: rnd() * TAU }); }
  /** Colonne ou cristal à pointe cassée. */
  spike(m, r, h, x, y, z, { rx = 0, rz = 0, tip = .35, n = 6 } = {}) { const p = [], t = rnd() * TAU; for (let i = 0; i < n; i++) { const a = t + i / n * TAU; p.push(new T.Vector3(cos(a) * r, 0, sin(a) * r), new T.Vector3(cos(a) * r * .86, h * (1 - tip) * (1 + jit(.12)), sin(a) * r * .86)); } p.push(new T.Vector3(jit(r * .5), h, jit(r * .5))); return this.add(m, new ConvexGeometry(p), x, y, z, { rx, rz }); }
  tube(m, pts, r, seg = 14, n = 6, taper = 1) { const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), g = new T.TubeGeometry(c, seg, r, n); if (taper !== 1) { const P = g.attributes.position, v = new T.Vector3(); for (let i = 0; i <= seg; i++) { const o = c.getPointAt(i / seg), k = 1 + (taper - 1) * i / seg; for (let j = 0; j <= n; j++) { const q = i * (n + 1) + j; v.fromBufferAttribute(P, q).sub(o).multiplyScalar(k).add(o); P.setXYZ(q, v.x, v.y, v.z); } } } return this.add(m, g); }
  /** Socle hexagonal : dalles irrégulières, bordure et mousse. */
  base(r = .84) {
    this.add('rock', new T.CylinderGeometry(r, r * 1.05, .12, 6), 0, .06, 0, { ry: PI / 6 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, ap = r * .866 - .07; for (let j = -1; j < 2; j++) { const u = j * r * .32; this.box('stone', r * .31, .1 + rnd() * .03, .16, sin(a) * ap + cos(a) * u, .14, cos(a) * ap - sin(a) * u, { ry: a + jit(.05), rx: jit(.05) }); } }
    for (let i = 0; i < 13; i++) { const a = i * 2.4, d = .13 + .042 * i; this.box('stone', .26 + rnd() * .08, .07, .24 + rnd() * .07, cos(a) * d, .13 + jit(.015), sin(a) * d, { ry: rnd() * 3, tint: .88 }); }
    for (let i = 0; i < 9; i++) { const a = rnd() * TAU, d = r * (.5 + rnd() * .38); this.rock('moss', .035 + rnd() * .045, cos(a) * d, .17, sin(a) * d, [1.3, .45, 1.3], 1); } return this;
  }
  chain(x, z, y, n, a) { for (let i = 0; i < n; i++) this.add('iron', new T.TorusGeometry(.024, .007, 4, 7), x, y - i * .036, z, { ry: a + (i % 2) * PI / 2, s: [.8, 1.25, 1] }); return this; }
  fire(x, y, z, s = 1, c = '#ff9a3a') { this.live.push({ k: 'fire', x, y, z, s, c }); return this; }
  glow(x, y, z, s, c, a = .6) { this.live.push({ k: 'glow', x, y, z, s, c, a }); return this; }
  part(m, geo, x, y, z, fn) { const o = new T.Mesh(geo, M[m]); if (!geo.attributes.color) geo.setAttribute('color', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3)); o.position.set(x, y, z); o.castShadow = true; this.g.add(o); this.live.push({ k: 'part', o, fn, y }); return this; }
  done() { for (const [m, l] of Object.entries(this.p)) { const g = mergeGeometries(l.map((q) => { for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k); return q; })), o = new T.Mesh(g, M[m]); o.castShadow = o.receiveShadow = !/lava|ember|dark|rune/.test(m); this.g.add(o); } this.p = null; return this; }
}
const crystal = (r, h) => { const g = new T.OctahedronGeometry(r, 0); g.scale(1, h, 1); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2).map(() => rnd()), 2)); return g; };

// ---------- Les bâtiments ----------
export const BUILD = {
  coeur() {
    const k = new Kit().base(.92);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .3, h = .62 + rnd() * .5, r = .62; k.spike('rock', .12 + rnd() * .03, h, cos(a) * r, .1, sin(a) * r, { rx: sin(a) * -.16, rz: cos(a) * .16, tip: .2 }); k.spike('rock', .07, h * .5, cos(a + .22) * .72, .1, sin(a + .22) * .72, { tip: .25 }); if (i % 2 === 0) k.box('iron', .27, .05, .27, cos(a) * r * .95, .42, sin(a) * r * .95, { ry: -a }); }
    k.add('lava', new T.CylinderGeometry(.42, .42, .03, 24), 0, .19, 0); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .62; k.box('lava', .1, .04, .5, sin(a) * .6, .185, cos(a) * .6, { ry: a }); }
    const g = new T.IcosahedronGeometry(.31, 1); g.scale(1, 1.65, 1); const P = g.attributes.position, u = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { u[i * 2] = P.getX(i) + P.getZ(i) * .6; u[i * 2 + 1] = P.getY(i); } g.setAttribute('uv', new T.BufferAttribute(u, 2));
    return k.part('heart', g, 0, .82, 0, (o, t) => { o.rotation.y = t * .35; o.scale.setScalar(1 + sin(t * 2.6) * .025); }).glow(0, .8, 0, 2.1, '#ff5a1c', .75).done();
  },
  creuset() {
    const k = new Kit().base(); k.ring(.42, .14, .13, 11, .2); k.add('rock', new T.CylinderGeometry(.36, .4, .12, 14), 0, .22, 0);
    const pr = [[.02, 0], [.22, .02], [.38, .14], [.44, .32], [.4, .5], [.37, .56], [.44, .6], [.44, .65], [.36, .65], [.34, .55]].map((p) => new T.Vector2(...p)); k.add('iron', new T.LatheGeometry(pr, 26), 0, .34, 0);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4, c = cos(a), s = sin(a); k.tube('iron', [[c * .4, .98, s * .4], [c * .6, .86, s * .6], [c * .56, .5, s * .56], [c * .5, .3, s * .5], [c * .62, .17, s * .62]], .06, 14, 7, .6); for (const d of [-.3, 0, .3]) k.spike('bone', .022, .13, c * .6, .19, s * .6, { rz: -cos(a + d) * 1.45, rx: sin(a + d) * 1.45, tip: .8 }); }
    for (const [x, c] of [[-.62, '#ff8a35'], [.62, '#4fa8ff']]) { const z = .2; k.ring(.075, .12, .3, 5, .1); k.box('stone', .2, .34, .2, x, .3, z); k.add('iron', new T.CylinderGeometry(.13, .07, .1, 8), x, .52, z); k.fire(x, .56, z, .8, c); }
    const d = new T.CircleGeometry(.36, 28); d.rotateX(-PI / 2); return k.part('swirl', d, 0, .93, 0, (o, t) => { o.rotation.y = -t * .8; }).glow(0, 1.02, 0, 1.25, '#a050ff', .6).done();
  },
  couvoir() {
    const k = new Kit().base(); k.ring(.52, .14, .16, 13, .2).ring(.55, .29, .1, 12, .24, { turn: .2 }); k.add('ember', new T.CylinderGeometry(.44, .44, .02, 20), 0, .235, 0);
    for (let i = 0; i < 46; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * .42; k.rock('rock', .035 + rnd() * .03, cos(a) * d, .25, sin(a) * d, [1, .7, 1], 0); }
    [[-.19, .1, '#e07a2a', .3], [.18, .14, '#5f9a3c', -.25], [.02, -.2, '#8a55c8', .1]].forEach(([x, z, c, r]) => { const g = new T.SphereGeometry(.17, 20, 16), P = g.attributes.position, u = g.attributes.uv, C = new T.Color(c), col = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const y = P.getY(i) / .17; const q = 1 - .2 * y; P.setXYZ(i, P.getX(i) * q, P.getY(i) * 1.42, P.getZ(i) * q); const v = .7 + .5 * (y * .5 + .5); col.set([C.r * v, C.g * v, C.b * v], i * 3); u.setXY(i, u.getX(i) * 2, u.getY(i) * 1.2); } g.computeVertexNormals(); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.rotateZ(r); k.part('scale', g, x, .44, z, (o, t) => { o.rotation.z = Math.max(0, sin(t * 1.3 + x * 20) - .9) * sin(t * 30) * .5; }); });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = cos(a), s = sin(a); k.tube('iron', [[c * .64, .2, s * .64], [c * .68, .55, s * .68], [c * .5, .95, s * .5], [0, 1.13, 0]], .028, 14, 5); } for (const [r, y] of [[.675, .58], [.55, .87]]) k.add('iron', new T.TorusGeometry(r, .02, 5, 32), 0, y, 0, { rx: PI / 2 }); k.spike('iron', .06, .26, 0, 1.08, 0, { tip: .7 });
    return k.glow(0, .35, 0, 1.4, '#ff7a2a', .55).done();
  },
  nid() {
    const k = new Kit().base(); // tanière ouverte vers l'avant (+z)
    for (let i = 0; i < 30; i++) { const a = PI * .3 + i / 29 * PI * 1.4 + PI / 2, l = i % 3, r = .56 - l * .13; k.rock('rock', .21 + rnd() * .06, cos(a) * r, .22 + l * .24, sin(a) * r, [1, .95, 1], 1); } k.rock('rock', .36, 0, .86, -.12, [1.15, .62, 1.05], 2); k.rock('rock', .27, .05, .88, .16, [1.3, .55, .8], 1);
    k.add('dark', new T.SphereGeometry(.4, 16, 12), 0, .32, -.02, { s: [.95, 1.1, 1.12] });
    for (const x of [-1, 1]) { k.tube('bone', [[x * .56, .1, .52], [x * .58, .55, .5], [x * .36, .98, .44], [x * .02, 1.22, .36]], .066, 18, 7, .3); k.tube('bone', [[x * .74, .1, .1], [x * .78, .5, .08], [x * .52, .96, .04], [x * .12, 1.2, 0]], .055, 16, 7, .3); k.tube('bone', [[x * .68, .1, -.36], [x * .7, .45, -.38], [x * .46, .85, -.36], [x * .12, 1.08, -.34]], .048, 16, 7, .3); k.add('ember', new T.SphereGeometry(.03, 8, 6), x * .1, .42, .44, { s: [1.3, .7, 1] }); k.glow(x * .1, .42, .5, .26, '#ff8a2a', .8); }
    for (let i = 0; i < 7; i++) k.tube('bone', [[jit(.8), .17, .62 + jit(.2)], [jit(.8), .18, .66 + jit(.16)]], .018, 2, 5); return k.done();
  },
  puits() {
    const k = new Kit().base(); for (let i = 0; i < 4; i++) k.ring(.36, .14 + i * .11, .11, 11, .15, { turn: (i % 2) * .28 }); k.add('dark', new T.CylinderGeometry(.29, .29, .02, 18), 0, .46, 0);
    [[0, 0, .15, .62], [.15, .06, .09, .44], [-.14, .09, .1, .48], [.03, -.16, .1, .5], [-.12, -.1, .07, .34], [.14, -.12, .07, .32]].forEach(([x, z, r, h]) => k.spike('amber', r, h, x, .4, z, { rz: -x * 1.5, rx: z * 1.5, tip: .4 }));
    const leg = (x, z) => { const a = new T.Vector3(x * .58, .12, z * .58), b = new T.Vector3(x * .17, 1.42, z * .17), d = b.clone().sub(a), q = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()), 'YXZ'); a.add(b).multiplyScalar(.5); k.box('wood', .085, d.length(), .085, a.x, a.y, a.z, { rx: q.x, ry: q.y, rz: q.z }); k.box('iron', .16, .08, .16, x * .57, .19, z * .57); };
    for (const x of [-1, 1]) for (const z of [-1, 1]) leg(x, z); for (const [y, w] of [[.72, .84], [1.08, .58], [1.4, .42]]) for (const s of [-1, 1]) { k.box('wood', w, .065, .065, 0, y, s * w * .42); k.box('wood', .065, .065, w, s * w * .42, y + .04, 0); }
    k.box('iron', .44, .07, .44, 0, 1.47, 0); k.add('iron', new T.TorusGeometry(.1, .026, 6, 16), 0, 1.3, 0, { ry: .4 }); k.chain(.02, 0, 1.2, 7, 0); for (let i = 0; i < 5; i++) { const a = i * 1.5 + .4; k.spike('amber', .04, .15, cos(a) * .66, .14, sin(a) * .66, { rx: jit(.8), rz: jit(.8) }); }
    return k.glow(0, .7, 0, 1.3, '#ff9a28', .5).done();
  },
  coffre() {
    const k = new Kit().base(), D = .42; for (let i = 0; i < 6; i++) k.ring(.52 - i * .006, .14 + i * .115, .115, 14, .16, { turn: (i % 2) * .22, gap: i < 4 ? D : 0 }); k.add('dark', new T.CylinderGeometry(.45, .45, .7, 20), 0, .48, 0); k.ring(.57, .83, .13, 15, .22);
    k.box('iron', .37, .5, .06, 0, .4, .47); for (const y of [.26, .42, .56]) k.box('bronze', .39, .04, .08, 0, y, .485); for (const x of [-1, 1]) k.box('stone', .11, .54, .2, x * .24, .4, .5); k.box('stone', .62, .12, .22, 0, .72, .5); k.add('bronze', new T.TorusGeometry(.05, .014, 5, 12), .09, .42, .53);
    k.add('bronze', new T.SphereGeometry(.53, 28, 12, 0, TAU, 0, PI / 2), 0, .95, 0, { s: [1, .8, 1] }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = cos(a), s = sin(a); k.tube('iron', [[c * .55, .95, s * .55], [c * .48, 1.18, s * .48], [c * .28, 1.34, s * .28], [0, 1.4, 0]], .02, 10, 5); } k.add('iron', new T.TorusGeometry(.55, .03, 6, 32), 0, .96, 0, { rx: PI / 2 }); k.add('bronze', new T.SphereGeometry(.08, 12, 8), 0, 1.42, 0); k.spike('iron', .03, .2, 0, 1.46, 0, { tip: .8 });
    return k.glow(0, .22, .62, .6, '#ffb84a', .5).done();
  },
  perchoir() {
    const k = new Kit().base(.8); for (let i = 0; i < 10; i++) k.ring(.44 - .012 * Math.min(i, 7), .14 + i * .115, .115, 12, .15, { turn: (i % 2) * .26 }); k.add('dark', new T.CylinderGeometry(.33, .38, 1.1, 16), 0, .68, 0);
    k.ring(.46, 1.28, .09, 14, .2).ring(.52, 1.37, .1, 15, .24); k.add('stone', new T.CylinderGeometry(.5, .5, .05, 20), 0, 1.45, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; k.box('stone', .2, .19, .13, sin(a) * .55, 1.56, cos(a) * .55, { ry: a + jit(.06) }); if (i % 2) k.spike('iron', .025, .24, sin(a) * .6, 1.6, cos(a) * .6, { rx: cos(a) * .5, rz: -sin(a) * .5, tip: .8 }); }
    k.add('iron', new T.CylinderGeometry(.13, .06, .12, 9), 0, 1.54, 0).fire(0, 1.58, 0, 1.15); for (const [a, y] of [[0, .82], [2.4, .95], [4.3, .75]]) { k.box('dark', .07, .22, .04, sin(a) * .432, y, cos(a) * .432, { ry: a }); k.glow(sin(a) * .5, y, cos(a) * .5, .3, '#ff9a3a', .55); } for (const a of [.9, 1.7, 3.4, 5.4]) k.chain(sin(a) * .62, cos(a) * .62, 1.36, 11, a); return k.done();
  },
  obelisque() {
    const k = new Kit().base(.8); k.ring(.36, .14, .12, 9, .22); k.box('rock', .5, .12, .5, 0, .29, 0, { ry: .4 });
    const g = new T.CylinderGeometry(.13, .24, 1.15, 4, 5), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) + .012 * sin(P.getY(i) * 13)); k.add('rock', g, 0, .92, 0, { ry: .4 + PI / 4, tint: .62 }); k.add('rock', new T.ConeGeometry(.13, .16, 4), 0, 1.575, 0, { ry: .4 + PI / 4, tint: .62 });
    for (let f = 0; f < 4; f++) { const a = .4 + f * PI / 2; for (let i = 0; i < 6; i++) { const y = .5 + i * .16, r = .178 - i * .0165; for (let j = 0; j < 3; j++) k.add('rune', new T.BoxGeometry(j % 2 ? .012 : .05 + rnd() * .03, j % 2 ? .08 : .012, .006), sin(a) * r + cos(a) * jit(.05), y + jit(.07), cos(a) * r - sin(a) * jit(.05), { ry: a, rx: -.07, rz: jit(1.2) }); } }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; k.box('stone', .17, .38 + rnd() * .12, .1, cos(a) * .6, .32, sin(a) * .6, { ry: PI / 2 - a, rx: jit(.2), rz: jit(.16) }); k.add('rune', new T.BoxGeometry(.05, .012, .01), cos(a) * .665, .36, sin(a) * .665, { ry: PI / 2 - a, rz: .7 }); k.add('rune', new T.BoxGeometry(.012, .1, .01), cos(a) * .665, .36, sin(a) * .665, { ry: PI / 2 - a }); }
    k.part('teal', crystal(.15, 1.65), 0, 1.98, 0, (o, t, y) => { o.rotation.y = t * .9; o.position.y = y + sin(t * 1.6) * .05; }); return k.glow(0, 1.98, 0, 1.15, '#38e0d0', .7).glow(0, .95, 0, 1, '#1fb8a8', .3).done();
  },
};
const cache = {};
/** Copie d'un bâtiment : la géométrie est partagée entre les exemplaires. */
export function building(type) {
  if (!cache[type]) { seed = 7 + Object.keys(BUILD).indexOf(type) * 101; cache[type] = BUILD[type](); }
  const K = cache[type], g = new T.Group(), live = []; for (const o of K.g.children) { const l = K.live.find((x) => x.o === o), c = o.clone(); g.add(c); if (l) live.push({ ...l, o: c }); } return { g, live: [...live, ...K.live.filter((l) => l.k !== 'part')] };
}
