// Rendu du monde : l'île en relief et les personnages peints dessous, les effets et les étiquettes dessinés par-dessus.
import * as THREE from './three.module.js';
import { raOf, allHexes, hexPos, hexDist, REACTIONS, ELEMENTS, SIDES, okEdge, edgeLine } from './data.js';
import { nests, fillOf, shown, toClaim } from './state.js';
import { drawBanner, icon, mix } from './art.js';
import { DECOR } from './themes.js';
import { makeSea } from './sea.js';
import { House, Drake, Walls, FIT, topOf, PITCH, clock, pxl, texture } from './sprites.js';

const TAU = Math.PI * 2, INK = '#2b1a12', HOVER = .75;
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clampN = (v, a, b) => Math.max(a, Math.min(b, v)), low = (h) => (hexDist(h, { q: 0, r: 0 }) > 3 ? -.12 : 0);

// Lieux posés sur la plage : image, panneau ouvert, place sur un écran haut puis sur un écran large, flottement [hauteur, ampleur, vitesse]
export const PLACES = [['antre', 'dragons', [-3.9, -8], [-8.7, -2.6], [-.24, 0, 0]], ['etendard', 'skin', [-1.25, -8.3], [6.6, -5.9], [-.22, 0, 0]], ['coffret', 'relics', [1.15, -8.3], [8.9, 1], [-.24, 0, 0]], ['livre', 'grimoire', [3.9, -7.9], [8.9, -2.6], [.35, .14, 1.5]], ['chantier', 'build', [-2.5, 8.5], [-8.3, 4.2], [-.24, 0, 0]], ['tableau', 'goals', [-.1, 8.3], [-9.2, .9], [-.24, 0, 0]], ['drakkar', 'raid', [2.3, 9.2], [9.3, 4.7], [-.4, .035, 1.3]]];

const EDGES = allHexes(5).flatMap(({ q, r }) => SIDES.map((_, s) => [q, r, s])).filter(okEdge).map((e) => ({ e, k: e.join(), s: e[2], ...edgeLine(e) }));
const EDGE = new Map(EDGES.map((o) => [o.k, o]));
const gap = (o, p) => { const dx = o.x2 - o.x1, dy = o.y2 - o.y1, t = clampN((p.x - o.x1) * dx + (p.y - o.y1) * dy, 0, 1); return Math.hypot(o.x1 + dx * t - p.x, o.y1 + dy * t - p.y); };

export class World {
  constructor(gl, cv) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.fx = []; this.shake = 0; this.t = 0; this.tx = 0; this.tz = 0; this.dist = 20; this.far = 24; this.raid = false; this.slow = 0; this.n = 0;
    const R = this.R = new THREE.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: 'low-power' }); this.pr = Math.min(3, devicePixelRatio || 1); R.setPixelRatio(this.pr); R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.NoToneMapping;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(40, 1, .1, 200); this.sea = makeSea(this.scene);
    this.houses = new Map(); this.drakes = new Map(); this.homes = new Map(); this.walls = new Walls(this.scene);
    this.#island(); this.resize();
  }
  #island() {
    const S = this.scene, sun = this.sun = new THREE.DirectionalLight('#fff', 2.6); sun.position.set(-7, 11, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11 }); this.amb = new THREE.HemisphereLight('#fff', '#222', 1.1); S.add(sun, this.amb);
    const top = texture('t_herbe'), side = texture('t_terre'); for (const t of [top, side]) t.wrapS = t.wrapT = THREE.RepeatWrapping; side.repeat.set(4, 1.1);
    this.tops = [1, .93, .86].map((k) => { const m = new THREE.MeshStandardMaterial({ map: top, roughness: .95 }); m.userData.k = k; return m; }); const sideM = new THREE.MeshStandardMaterial({ map: side, roughness: 1 });
    const flat = new THREE.CircleGeometry(.93, 6); flat.rotateZ(Math.PI / 6); flat.rotateX(-Math.PI / 2); this.marks = new Map();
    for (const { q, r } of allHexes()) {
      const rim = low({ q, r }) < 0, { x, y: z } = hexPos(q, r), g = new THREE.CylinderGeometry(rim ? 1.01 : .985, rim ? 1.01 : .985, 1.5, 6), P = g.attributes.position, U = g.attributes.uv, N = g.attributes.normal;
      for (let i = 0; i < P.count; i++) if (N.getY(i) > .9) U.setXY(i, (x + P.getX(i)) * .21, (z + P.getZ(i)) * .21);
      const m = new THREE.Mesh(g, [sideM, this.tops[((q - r) % 3 + 3) % 3], sideM]); m.position.set(x, -.75 + low({ q, r }), z); m.castShadow = m.receiveShadow = true; S.add(m);
      const k = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ transparent: true, opacity: .55, depthTest: false, depthWrite: false })); k.position.set(x, .02 + low({ q, r }), z); k.renderOrder = 2; k.visible = false; S.add(k); this.marks.set(q + ',' + r, k);
    }
    const sol = new THREE.Mesh(new THREE.CircleGeometry(6.93, 6), new THREE.MeshBasicMaterial({ color: '#2b2a22' })); sol.rotation.x = -Math.PI / 2; sol.position.y = -.16; S.add(sol);
    // Zone interdite au déploiement : une seule nappe, redessinée quand un bâtiment tombe
    const c = this.banC = document.createElement('canvas'); c.width = c.height = 512; this.ban = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false, depthWrite: false })); this.ban.rotation.x = -Math.PI / 2; this.ban.position.y = .05; this.ban.renderOrder = 2; this.ban.visible = false; S.add(this.ban);
  }
  theme(k) {
    if (this.th === k) return; this.th = k; const D = DECOR[k]; this.light = '#' + new THREE.Color('#fff').lerp(new THREE.Color(D.light), .6).getHexString();
    for (const m of this.tops) m.color.set(D.tile).multiplyScalar(m.userData.k); this.sun.color.set(D.light); this.sun.intensity = 2.1 * D.sun; this.amb.color.set(D.light); this.amb.groundColor.set(D.shade); this.amb.intensity = 1.35 * D.sun; this.R.shadowMap.needsUpdate = true; this.sea.theme(k);
  }

  // ---------- Caméra ----------
  resize() {
    const w0 = this.W; this.W = innerWidth; this.H = innerHeight; const r = this.r = Math.min(2, devicePixelRatio || 1); this.cv.width = this.W * r; this.cv.height = this.H * r;
    this.R.setSize(this.W, this.H, false); this.cam.aspect = this.W / this.H; if (w0 !== this.W) this.fit(this.raid); else { this.#offset(); this.#aim(); }
  }
  #offset() { const { W, H, raid } = this; this.cam.setViewOffset(W, H, 0, -H * (W < H ? (raid ? -.03 : 50 / H) : raid ? -.105 : .055), W, H); }
  fit(raid = false) {
    this.raid = raid; const { W, H } = this, tall = W < H; this.#offset();
    this.far = this.dist = tall ? Math.min(38, raid ? 16 * H / W : Math.max(29.5, 14 * H / W)) : raid ? 27 : 20.5; this.far *= 1.12; this.tx = 0; this.tz = 0; this.#aim();
  }
  #aim() {
    this.dist = clampN(this.dist, 7, this.far); const b = this.raid ? 9 : 6; this.tx = clampN(this.tx, -b, b); this.tz = clampN(this.tz, this.raid ? -7 : -4, this.raid ? 8 : 5);
    const c = this.cam; c.position.set(this.tx, Math.sin(PITCH) * this.dist, this.tz + Math.cos(PITCH) * this.dist); c.lookAt(this.tx, 0, this.tz); c.updateMatrixWorld();
  }
  pan(dx, dy) { const f = this.dist * .73 / this.H; this.tx -= dx * f; this.tz -= dy * f * 1.3; this.#aim(); }
  /** Zoom de facteur k autour d'un point de l'écran, qui peut aussi glisser de a vers b. */
  zoom(k, a, b = a) { const p = this.toWorld(...a); this.dist = clampN(this.dist / k, 7, this.far); this.#aim(); const q = this.toWorld(...b); if (Math.abs(p.y) < 30 && Math.abs(q.y) < 30) { this.tx += p.x - q.x; this.tz += p.y - q.y; this.#aim(); } }
  toScreen(x, y, h = 0) { const v = this.v ||= new THREE.Vector3(); v.set(x, h, y).project(this.cam); return [(v.x + 1) * this.W / 2, (1 - v.y) * this.H / 2]; }
  /** Pixels par unité à cet endroit. */
  unit(x, y) { const c = this.cam.position, d = c.y * Math.sin(PITCH) + (c.z - y) * Math.cos(PITCH); return this.H / (2 * Math.tan(this.cam.fov * Math.PI / 360) * Math.max(1, d)); }
  toWorld(sx, sy) { const v = new THREE.Vector3(sx / this.W * 2 - 1, 1 - sy / this.H * 2, .5).unproject(this.cam), c = this.cam.position; v.sub(c); const k = v.y < -1e-3 ? -c.y / v.y : 99; return { x: c.x + v.x * k, y: c.z + v.z * k }; }
  hexAt(sx, sy) { const p = this.toWorld(sx, sy); let best = null, bd = 1; for (const h of allHexes()) { const c = hexPos(h.q, h.r), d = Math.hypot(c.x - p.x, c.y - p.y); if (d < bd) { bd = d; best = h; } } return best; }
  /** Bord de case le plus proche du doigt, à moins de `max` unités. */
  edgeAt(sx, sy, max = .45, only = null) { const p = this.toWorld(sx, sy); let best = null, bd = max; for (const o of EDGES) { if (only && !only.has(o.k)) continue; const d = gap(o, p); if (d < bd) { bd = d; best = o.e; } } return best; }
  /** Ce que le doigt touche au village : un bâtiment d'abord, sinon un dragon. */
  hit(S, sx, sy) {
    for (const b of [...S.buildings, ...S.obst].sort((a, c) => c.r - a.r)) {
      const p = hexPos(b.q, b.r), u = this.unit(p.x, p.y), [w, mid] = FIT[b.type], [x, y] = this.toScreen(p.x, p.y), lowY = y + Math.min(mid * w, .62) * u, k = b.type === 'nid' ? .6 : 1;
      if (Math.abs(sx - x) < Math.max(22, w * .46 * u) && sy < lowY && sy > y - Math.max(22, topOf(b.type, b.lv) * u * k)) return { b };
    }
    for (const [t, l, a, b] of PLACES) { const [X, Z] = this.W < this.H ? a : b, u = this.unit(X, Z), [w, mid, ra] = FIT[t], [x, y] = this.toScreen(X, Z); if (Math.abs(sx - x) < Math.max(26, w * .5 * u) && sy < y + Math.max(24, mid * w * u + 24) && sy > y - Math.max(26, (ra - mid) * w * u + 8)) return { l, t }; }
    for (const [id, D] of [...this.drakes].sort((a, c) => c[1].z - a[1].z)) { const u = this.unit(D.x, D.z), [x, y] = this.toScreen(D.x, D.z, D.y); if (typeof id === 'number' && Math.abs(sx - x) < u * .5 && sy < y + u * .15 && sy > y - u) return { d: id }; }
    if (S.wall?.seg.length && this.edgeAt(sx, sy + 8, .3, new Set(S.wall.seg.map(String)))) return { w: true };
    return null;
  }

  // ---------- Images debout ----------
  #scene(kind) { if (this.kind === kind) return; this.kind = kind; for (const m of [this.houses, this.drakes]) { for (const o of m.values()) o.free(); m.clear(); } this.homes.clear(); for (const m of this.marks.values()) m.visible = false; this.ban.visible = false; }
  #house(id, type, x, z, flag) {
    let H = this.houses.get(id); if (H && H.type === type && H.x === x && H.z === z && H.skin === flag) return H;
    H?.free(); let tex = null; if (flag) { tex = this.bans ||= {}; const [c, e, f] = flag.split(' '); tex = this.bans[flag] ||= (() => { const k = document.createElement('canvas'); k.width = 160; k.height = 200; const g = k.getContext('2d'); g.translate(22, 180); g.scale(1.9, 1.9); drawBanner(g, { c, e, f }, 0); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t; })(); }
    H = new House(this.scene, type, x, z, x * 1.7 + z, tex); H.skin = flag; this.houses.set(id, H); return H;
  }
  #drake(id, sp, k) { let D = this.drakes.get(id); if (D && D.sp !== sp) { D.free(); D = null; } if (!D) { D = new Drake(this.scene, sp, k); this.drakes.set(id, D); D.fresh = true; } return D; }
  #prune(map, seen) { for (const [id, o] of map) if (!seen.has(id)) { o.free(); map.delete(id); } }
  #guard(H, id, d, dt, o) { const D = this.#drake('g' + id, d.sp, .72), p = H.spot('perche'); D.x = p[0]; D.y = p[1]; D.z = p[2]; D.over = 0; D.level(d.lv); D.shine(d.pearl); if (D.look && D.lookT > 0) { D.lookT -= dt; D.face(Math.atan2(D.look.y - D.z, D.look.x - D.x), dt, 7); } else D.face(Math.PI / 2 + Math.sin(this.t * .25 + id) * .9, dt, 1.5); D.z = H.z + .02; const z = D.z; D.z = p[2]; D.draw(this.cam, dt, this.t, { ...o, light: this.light, shadow: 0 }); D.m.renderOrder = 10 + z + .04; return D; }

  // ---------- Village ----------
  /** Places autour du feu : trois dans le camp, puis les cases libres voisines. */
  #spots(b, taken) {
    const c = hexPos(b.q, b.r), out = [[-.5, .02], [.5, .02], [0, -.42]].map(([x, z]) => ({ x: c.x + x, z: c.y + z, y: .06 + low(b), in: true }));
    for (const h of allHexes()) { const d = hexDist(h, b), k = h.q + ',' + h.r; if (!d || d > 2 || taken.has(k) || (d > 1 && out.length > 7)) continue; const p = hexPos(h.q, h.r); out.push({ x: p.x, z: p.y, y: low(h), q: h.q, r: h.r }); taken.add(k); }
    return out;
  }
  #camp(S) { // recalculé seulement quand la base change
    const sig = [...S.buildings, ...S.obst].map((b) => `${b.id}${b.type}${b.q},${b.r}`).join('|'); if (sig === this.sig && this.homes.size) return; this.sig = sig; this.homes.clear();
    const taken = new Set([...S.buildings, ...S.obst].map((b) => b.q + ',' + b.r)), N = S.buildings.filter((b) => b.type === 'nid'); for (const b of N) this.homes.set(b.id, this.#spots(b, taken)); for (const D of this.drakes.values()) { D.spot = null; D.to = null; }
  }
  #roam(D, spots, dt) {
    if (!spots.includes(D.spot)) { const s = spots.filter((x) => !x.by || !this.drakes.has(x.by)); D.spot = s[Math.random() * s.length | 0] || spots[0]; D.spot.by = D.id; if (D.fresh) { D.x = D.spot.x; D.z = D.spot.z; D.y = D.spot.y; D.cap = Math.PI * (.25 + .25 * (Math.random() * 3 | 0)); D.fresh = false; D.wait = 1 + Math.random() * 6; } else this.#go(D, D.spot); }
    if (!D.to) {
      D.wait -= dt; if (D.wait <= 0 && !calm) {
        const free = spots.filter((s) => s !== D.spot && !(s.by && this.drakes.get(s.by)?.spot === s)), near = free.filter((s) => Math.hypot(s.x - D.x, s.z - D.z) < 1.9), l = near.length && Math.random() < .65 ? near : free, s = l[Math.random() * l.length | 0];
        if (s) { D.spot = s; s.by = D.id; this.#go(D, s); } else D.wait = 3;
      }
      if (D.rest !== undefined) D.face(D.rest, dt, 3); return { fly: 0, walk: 0 };
    }
    const T = D.to, e = D.face(Math.atan2(T.z - T.z0, T.x - T.x0), dt);
    if (e < .5 || T.p > 0) { T.p = Math.min(1, T.p + dt * (T.walk ? .62 : 1.5) / T.len); const s = T.walk ? T.p : T.p * T.p * (3 - 2 * T.p); D.x = T.x0 + (T.x - T.x0) * s; D.z = T.z0 + (T.z - T.z0) * s; D.y = T.y0 + (T.y - T.y0) * s + (T.walk ? 0 : Math.min(1, T.p * 4, (1 - T.p) * 4) * 1.05); }
    if (T.p >= 1) { D.to = null; D.wait = 3 + Math.random() * 6; D.rest = Math.PI * (.25 + .25 * (Math.random() * 3 | 0)); }
    return { fly: !T.walk && T.p < .93 ? 1 : 0, walk: T.walk ? 1 : 0 };
  }
  #go(D, s) { const len = Math.max(.1, Math.hypot(s.x - D.x, s.z - D.z)); D.to = { x0: D.x, z0: D.z, y0: D.y, x: s.x, z: s.z, y: s.y, len, p: 0, walk: len < 1.9 && !this.#blocked(D.x, D.z, s.x, s.z) }; }
  /** Un mur sur le trajet : le dragon l'enjambe en volant. */
  #blocked(ax, ay, bx, by) { const f = (a, b, c, d, x, y) => (c - a) * (y - b) - (d - b) * (x - a); return (this.wallL || []).some((w) => f(ax, ay, bx, by, w.x1, w.y1) * f(ax, ay, bx, by, w.x2, w.y2) < 0 && f(w.x1, w.y1, w.x2, w.y2, ax, ay) * f(w.x1, w.y1, w.x2, w.y2, bx, by) < 0); }
  /** Éclaire le territoire d'un nid pendant quelques secondes. */
  glow(id) { this.lit = { id, t: 3 }; const H = this.houses.get(id); if (H) H.pop = 1; }

  home(S, dt, ui) {
    this.#scene('home'); this.#begin(dt); this.theme(S.skin.th); const { ctx } = this, now = Date.now(), murs = ui.place?.wall, pick = murs ? null : ui.place, seen = new Set(), L = this.light;
    this.#camp(S);
    if (this.lit && (this.lit.t -= dt) <= 0) this.lit = null; const zone = this.lit && this.homes.get(this.lit.id), lb = zone && S.buildings.find((b) => b.id === this.lit.id);
    for (const { q, r } of allHexes()) {
      const m = this.marks.get(q + ',' + r), b = pick && [...S.buildings, ...S.obst].find((o) => o.q === q && o.r === r), on = zone && ((lb?.q === q && lb.r === r) || zone.some((s) => s.q === q && s.r === r)); m.visible = !!(pick || on);
      if (pick) { m.material.color.set(b ? (b.id === pick.id ? '#ffd23a' : '#e8402a') : '#d8ff7a'); m.material.opacity = b ? .6 : .42 + .1 * Math.sin(this.t * 4); } else if (on) { m.material.color.set('#ffb13a'); m.material.opacity = Math.min(1, this.lit.t) * (.4 + .12 * Math.sin(this.t * 5)); }
    }
    for (const b of S.buildings) {
      const p = hexPos(b.q, b.r), H = this.#house(b.id, b.type, p.x, p.y, b.type === 'coeur' ? `${S.skin.c} ${S.skin.e} ${S.skin.f}` : ''); H.state(b.lv, shown(S, b)); seen.add(b.id); H.draw(this.cam, dt, this.t, { alpha: b.until ? .62 : 1, light: L });
      const g = b.guard && S.dragons.find((d) => d.id === b.guard); if (g) { this.#guard(H, b.id, g, dt, {}); seen.add('g' + b.id); }
    }
    for (const o of S.obst) { const p = hexPos(o.q, o.r), H = this.#house(o.id, o.type, p.x, p.y, ''); seen.add(o.id); H.draw(this.cam, dt, this.t, { alpha: o.until ? .62 : 1, light: L, shake: o.until && !calm ? Math.sin(this.t * 40) * .015 : 0 }); }
    const free = !pick && !murs; for (const [t, , a, b, [h, amp, v]] of PLACES) { const [x, z] = this.W < this.H ? a : b, H = this.#house(t, t, x, z, t === 'etendard' ? `${S.skin.c} ${S.skin.e} ${S.skin.f}` : ''), s = calm ? 0 : Math.sin(this.t * v + x); seen.add(t); H.sh.position.y = -.16; H.draw(this.cam, dt, this.t, { light: L, lift: h + s * amp, alpha: free ? 1 : .45 }); }
    this.#prune(this.houses, seen);
    let room = 20; for (const N of nests(S)) { const spots = this.homes.get(N.b.id); for (const d of N.list.filter((x) => !x.away).slice(-Math.min(6, spots.length - 1))) { if (room-- <= 0) break; const D = this.#drake(d.id, d.sp, .86); D.id = d.id; D.level(d.lv); D.rare(d.ra); D.shine(d.pearl); seen.add(d.id); D.draw(this.cam, dt, this.t, { ...this.#roam(D, spots, dt), light: L }); } }
    const W = S.wall?.seg || []; if (this.wallOf !== W.join('|')) { this.wallOf = W.join('|'); this.wallSet = new Set(W.map(String)); this.wallL = W.map((e) => EDGE.get(e.join())); } this.walls.draw(this.wallL, S.wall?.lv || 1, L);
    this.#prune(this.drakes, seen); this.#render(); if (murs) this.#edges();
    if (!(this.t < this.dueAt)) { this.dueAt = this.t + 1; this.due = toClaim(S); } const due = free && this.due; if (due) { const [, , a, b] = PLACES.find((o) => o[0] === 'tableau'), [X, Z] = this.W < this.H ? a : b, u = this.unit(X, Z), [x, y] = this.toScreen(X, Z), yy = y - 1.25 * u - (calm ? 0 : Math.abs(Math.sin(this.t * 3)) * 4); ctx.fillStyle = '#e8402a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x + .62 * u, yy, 13, 0, TAU); ctx.fill(); ctx.stroke(); this.label(String(due), x + .62 * u, yy + 6, '#fff', 16); }
    // Travaux et bulles d'état
    for (const b of [...S.buildings, ...S.obst]) {
      const p = hexPos(b.q, b.r), z = this.unit(p.x, p.y), [x, y0] = this.toScreen(p.x, p.y), y = y0 - (b.type === 'nid' ? .95 : topOf(b.type, b.lv)) * z;
      if (b.until) { this.#bar(x, y - 12, Math.max(54, z * .9), 1 - (b.until - now) / b.total, '#ffc93a'); this.label(fmt(b.until - now), x, y - 18, '#fff', 14); continue; }
      let el = null, col = '#ffc02e'; if (b.type === 'puits' && b.pend >= 20) el = 'gem'; else if (b.type === 'nid') { const m = Object.entries(S.pend).sort((q, v) => v[1] - q[1])[0]; if (m[1] >= 4) { el = m[0]; col = ELEMENTS[el].c; } } else if (b.type === 'couvoir' && S.eggs.some((e) => e.until <= now)) { el = '!'; col = '#e8402a'; }
      if (!el || pick || murs) continue; const R = 17, yy = y - 14 + (calm ? 0 : Math.sin(this.t * 3 + b.id) * 3);
      ctx.fillStyle = 'rgba(43,26,18,.35)'; ctx.beginPath(); ctx.arc(x, yy + 3, R + 2, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff8e6'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 6, yy + R - 3); ctx.lineTo(x, yy + R + 7); ctx.lineTo(x + 6, yy + R - 3); ctx.arc(x, yy, R, 1.1, TAU + 2.04); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, yy, R - 4, 0, TAU); ctx.fill();
      if (el === 'gem') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, yy - 9); ctx.lineTo(x + 7, yy - 1); ctx.lineTo(x, yy + 9); ctx.lineTo(x - 7, yy - 1); ctx.fill(); } else if (el === '!') this.label('!', x, yy + 7, '#fff', 19); else icon(ctx, el, x, yy, 18);
    }
    this.#effects(dt); ctx.restore();
  }

  /** Bords libres à toucher pendant la pose des murs. */
  #edges() {
    const c = this.ctx, a = .5 + .15 * Math.sin(this.t * 4); c.lineCap = 'round';
    for (const o of EDGES) { const on = this.wallSet.has(o.k), k = on ? 0 : .22, [x1, y1] = this.toScreen(o.x1 + (o.x2 - o.x1) * k, o.y1 + (o.y2 - o.y1) * k), [x2, y2] = this.toScreen(o.x2 - (o.x2 - o.x1) * k, o.y2 - (o.y2 - o.y1) * k); if (on) continue; c.strokeStyle = 'rgba(43,26,18,.45)'; c.lineWidth = 7; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.strokeStyle = `rgba(232,255,150,${a})`; c.lineWidth = 4; c.stroke(); }
  }

  // ---------- Combat ----------
  battle(B, dt, ui) {
    if (this.B !== B) { this.kind = null; this.B = B; this.banN = -1; } this.#scene('battle'); this.#begin(dt); this.theme(DECOR[B.biome] ? B.biome : DECOR[B.skin?.th] ? B.skin.th : 'origine'); const { ctx } = this, seen = new Set(), L = this.light;
    const zone = B.player === 'att' && !B.script && B.army.some((a) => !a.used); this.ban.visible = zone; if (zone) this.#forbid(B);
    const own = B.player === 'def' && ui.S ? fillOf(ui.S) : 1; // en raid, les jarres ennemies se vident sous les coups
    for (const e of B.ents) {
      e.flash = Math.max(0, (e.flash || 0) - dt * 5);
      if (e.building && e.type !== 'boss') {
        const H = this.#house(e.id, e.hp > 0 ? e.type : 'ruine', e.x, e.y, e.type === 'coeur' && B.skin && e.hp > 0 ? `${B.skin.c} ${B.skin.e} ${B.skin.f}` : ''); H.state(e.lv, Math.min(e.type === 'coffre' ? own : 1, e.hp / e.max)); seen.add(e.id); H.draw(this.cam, dt, this.t, { light: L, flash: e.flash, shake: e.flash && !calm ? Math.sin(this.t * 70) * .03 : 0 });
        if (e.guard && e.hp > 0) { const D = this.#guard(H, e.id, e.guard, dt, { flash: e.flash }); D.look = e.look; D.lookT = e.lookT > 0 ? (e.lookT -= dt) : 0; if (e.strike) { D.lunge = 1; e.strike = 0; } seen.add('g' + e.id); }
      } else if (e.type === 'boss') {
        if (e.hp <= 0) { this.#house(e.id, 'ruine', e.x, e.y, '').draw(this.cam, dt, this.t, { light: L }); seen.add(e.id); continue; }
        const D = this.#drake(e.id, e.guard.sp, 2); D.x = e.x; D.z = e.y + .1; D.y = 0; seen.add(e.id); D.face(e.lookT > 0 ? Math.atan2(e.look.y - e.y, e.look.x - e.x) : Math.PI / 2, dt, 2.5); if (e.lookT > 0) e.lookT -= dt; if (e.strike) { D.lunge = 1; e.strike = 0; } D.draw(this.cam, dt, this.t, { flash: e.flash, light: L });
      } else if (e.hp > 0) {
        const D = this.#drake(e.id, e.d.sp, .92); D.level(e.d.lv); D.rare(raOf(e.d)); D.shine(e.d.pearl); seen.add(e.id); if (D.fresh) { D.x = e.x; D.z = e.y; D.fly = 1; D.cap = Math.atan2(-e.y, -e.x); D.fresh = false; }
        const vx = e.x - D.x, vz = e.y - D.z, moving = Math.hypot(vx, vz) > dt * .15; if (e.lookT > 0) { e.lookT -= dt; D.face(Math.atan2(e.look.y - e.y, e.look.x - e.x), dt, 8); } else if (moving) D.face(Math.atan2(vz, vx), dt, 8); if (e.strike) { D.lunge = 1; e.strike = 0; }
        const k = Math.min(1, dt * 14); D.x += vx * k; D.z += vz * k; D.y = HOVER; D.draw(this.cam, dt, this.t, { fly: 1, flash: e.flash, light: L });
      }
    }
    for (const w of B.walls) { w.flash = Math.max(0, (w.flash || 0) - dt * 5); w.hurt = w.hp < w.max * .5; w.k ||= w.seg.join(); w.s ??= w.seg[2]; } const up = B.walls.filter((w) => w.hp > 0); this.walls.draw(up, B.walls[0]?.lv || 1, L);
    this.#prune(this.houses, seen); this.#prune(this.drakes, seen); this.#render();
    for (const w of up) if (w.hp < w.max) { const [x, y] = this.toScreen(w.x, w.y, .62), z = this.unit(w.x, w.y); this.#bar(x, y, z * .5, w.hp / w.max, B.player === 'att' ? '#ff5a3a' : '#7ed33a'); }
    const seals = [];
    for (const e of B.ents) {
      if (e.hp <= 0) continue; const z = this.unit(e.x, e.y), boss = e.type === 'boss', D = this.drakes.get(e.id), h = boss ? 0 : e.building ? 0 : HOVER, [x, y] = this.toScreen(D && !boss ? D.x : e.x, D && !boss ? D.z : e.y, h);
      if (e.building && B.shielded(e)) { const r = z * .95, g = ctx.createRadialGradient(x, y - z * .35, r * .4, x, y - z * .35, r); g.addColorStop(0, 'rgba(120,240,255,0)'); g.addColorStop(.8, 'rgba(120,240,255,.16)'); g.addColorStop(1, 'rgba(190,255,255,.5)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - z * .35, r, 0, TAU); ctx.fill(); }
      const top = y - z * (boss ? 2.5 : e.building ? topOf(e.type, e.lv) + (e.guard ? .45 : .08) : .3 + .82 * (D?.grow || 1));
      if (boss) { this.label(e.name, x, top - 9, '#ffe08a', 17); if (e.stun > 0) this.label('Étourdi', x, top - 30, '#c8f4ff', 14); }
      if (e.captive || e.prize) { const c = e.captive ? '#d8ff9a' : '#ffd23a'; ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 3.5; ctx.shadowColor = c; ctx.shadowBlur = 10; ctx.beginPath(); ctx.ellipse(x, y, z * (.95 + .05 * Math.sin(this.t * 4)), z * .62, 0, 0, TAU); ctx.stroke(); ctx.restore(); this.label(e.captive ? 'Captif' : 'À piller', x, top - 8, c, 13); }
      if (e.seal) seals.push([e, x, top - 6, z]); else if (boss || e.hp < e.max || e.shield > 0) this.#bar(x, top, z * (boss ? 2.6 : .8), e.hp / e.max, e.side === B.player ? '#7ed33a' : '#ff5a3a', e.shield / e.max);
      let n = 0; const tag = (c, on) => { if (!on) return; ctx.fillStyle = c; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x - z * .3 + n++ * 11, top - 8, 4.5, 0, TAU); ctx.fill(); ctx.stroke(); };
      tag('#bdf0ff', e.stun > 0); tag('#ff7a1f', e.burnT > 0); tag('#ff9db0', e.vuln > 0); tag('#f2ee5a', e.haste > 0);
      if (e.markT > 0) { icon(ctx, e.mark, x + z * .34, top - 7, 17, INK); icon(ctx, e.mark, x + z * .34, top - 7, 13, ELEMENTS[e.mark].c); }
    }
    for (const a of seals.sort((a, b) => (a[0].type === 'coeur' || a[0].type === 'boss') - (b[0].type === 'coeur' || b[0].type === 'boss'))) this.#seal(...a);
    this.#effects(dt);
    if (ui.aim) { const R = REACTIONS[ui.pair]; if (R) { const p = this.toWorld(...ui.aim), [x, y] = this.toScreen(p.x, p.y), z = this.unit(p.x, p.y); ctx.strokeStyle = R.c; ctx.lineWidth = 4; ctx.setLineDash([8, 7]); ctx.beginPath(); ctx.ellipse(x, y, R.r * 1.35 * z, R.r * 1.35 * z * .68, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } }
    ctx.restore();
  }
  #forbid(B) {
    const l = B.ents.filter((e) => e.building && e.hp > 0); if (l.length === this.banN) return; this.banN = l.length; const c = this.banC, x = c.getContext('2d'), k = c.width / 26, p = (r) => { x.beginPath(); for (const e of l) { x.moveTo((e.x + 13 + r) * k, (e.y + 13) * k); x.arc((e.x + 13) * k, (e.y + 13) * k, r * k, 0, TAU); } };
    x.clearRect(0, 0, c.width, c.height); const wall = B.closed(), q = (r) => { x.beginPath(); for (const e of wall) { x.moveTo((e.x + 13 + r) * k, (e.y + 13) * k); x.arc((e.x + 13) * k, (e.y + 13) * k, r * k, 0, TAU); } };
    p(1.9); x.fillStyle = 'rgba(255,255,255,.85)'; x.fill(); q(1.05); x.fill(); q(.97); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.fill(); p(1.82); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.fill(); x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(255,60,30,.2)'; x.beginPath(); for (const [l2, r] of [[l, 1.82], [wall, .97]]) for (const e of l2) { x.moveTo((e.x + 13 + r) * k, (e.y + 13) * k); x.arc((e.x + 13) * k, (e.y + 13) * k, r * k, 0, TAU); } x.fill(); this.ban.material.map.needsUpdate = true;
  }

  // ---------- Image ----------
  #begin(dt) {
    const { ctx, r } = this; this.t += dt; ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, this.W, this.H); ctx.save(); this.#aim();
    if (this.shake > 0 && !calm) { this.shake -= dt; this.cam.position.x += (Math.random() - .5) * this.shake * .5; this.cam.position.y += (Math.random() - .5) * this.shake * .5; this.cam.updateMatrixWorld(); }
    // Téléphone à la peine : on allège un peu, sans jamais passer sous 2 points par pixel
    this.n++; this.slow += dt; if (this.slow > 2) { const f = this.n / this.slow; this.fps = f; if (f < 38 && f > 4 && this.pr > 2) { this.pr = Math.max(2, this.pr - .5); this.R.setPixelRatio(this.pr); this.R.setSize(this.W, this.H, false); } this.n = this.slow = 0; }
  }
  #render() { const t = calm ? 0 : this.t; clock.value = t; pxl.value = this.R.domElement.height / (2 * Math.tan(this.cam.fov * Math.PI / 360)); this.sea.time(t); this.R.render(this.scene, this.cam); }
  #bar(x, y, w, k, col, sh = 0) { const c = this.ctx; c.fillStyle = INK; c.beginPath(); c.roundRect(x - w / 2 - 2, y - 2, w + 4, 10, 4); c.fill(); c.fillStyle = col; c.beginPath(); c.roundRect(x - w / 2, y, Math.max(0, w * Math.min(1, k)), 6, 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - w / 2 + 1, y + 1, Math.max(0, w * Math.min(1, k) - 2), 1.6); if (sh > 0) { c.fillStyle = '#bdf6ff'; c.fillRect(x - w / 2, y, w * Math.min(1, sh), 2.5); } }
  /** Sceau d'une épreuve : anneau doré au pied du bâtiment, les deux essences à mêler et le nombre de coups restants. */
  #seal(e, x, y, z) {
    const c = this.ctx, [gx, gy] = this.toScreen(e.x, e.y), big = e.type === 'coeur' || e.type === 'boss', R = Math.max(big ? 14 : 8, z * (big ? .32 : .18)), one = e.seal.max === 1, a = calm ? 0 : this.t; c.save(); c.strokeStyle = '#ffd23a'; c.shadowColor = '#ff9a1a'; c.shadowBlur = 12; c.lineWidth = 4; c.setLineDash([z * .34, z * .16]); c.lineDashOffset = -a * 22; c.beginPath(); c.ellipse(gx, gy, z * .98, z * .64, 0, 0, TAU); c.stroke(); c.setLineDash([]); c.shadowBlur = 0;
    c.fillStyle = 'rgba(38,24,20,.86)'; c.beginPath(); c.roundRect(x - R * (one ? 2 : 2.9), y - R * 1.3, R * (one ? 4 : 5.8), R * 2.6, R * .8); c.fill(); c.lineWidth = 2; c.stroke(); [...e.seal.k].forEach((k, i) => { const X = x - R * (one ? .92 : 1.75) + i * R * 1.85; c.fillStyle = ELEMENTS[k].c; c.beginPath(); c.arc(X, y, R * .82, 0, TAU); c.fill(); icon(c, k, X, y, R * 1.05); }); if (!one) this.label('×' + e.seal.n, x + R * 1.95, y + R * .4, '#ffe27a', Math.max(13, R * .95)); c.restore();
  }
  label(txt, x, y, col = '#fff', size = 14) { const c = this.ctx; c.font = `400 ${size + 1}px "Lilita One", system-ui, sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 4; c.strokeText(txt, x, y + 1); c.fillStyle = col; c.fillText(txt, x, y); }

  absorb(B) {
    const height = (e) => (e.type === 'boss' ? 1.7 : e.type === 'perchoir' && e.guard ? 1.5 : e.building ? .8 : HOVER + .5);
    for (const v of B.events) {
      if (v.k === 'shot') { v.to.flash = 1; Object.assign(v.from, { look: { x: v.to.x, y: v.to.y }, lookT: .9, strike: 1 }); this.fx.push({ k: 'shot', x: v.from.x, y: v.from.y, h: height(v.from), to: { x: v.to.x, y: v.to.y, h: v.to.building || v.to.wall ? .4 : HOVER + .4 }, c: ELEMENTS[v.el].c, l: ELEMENTS[v.el].l, a: 0, d: .28 }); }
      else if (v.k === 'react') { const R = REACTIONS[v.id]; this.fx.push({ k: 'ring', x: v.x, y: v.y, r: v.r, c: R.c, a: 0, d: v.big ? .9 : .5, els: v.id, big: v.big }); if (v.big || this.fx.filter((f) => f.k === 'txt').length < 4) this.fx.push({ k: 'txt', x: v.x, y: v.y - 1.4, txt: R.name, c: R.c, a: 0, d: v.big ? 1.5 : .85, big: v.big }); if (v.big) this.shake = .4; }
      else if (v.k === 'die') { this.fx.push({ k: 'ring', x: v.x, y: v.y, r: v.b ? 1.6 : 1, c: '#ffffff', a: 0, d: .45, els: '' }); if (v.type === 'coeur' || v.type === 'boss') this.shake = .6; else if (v.b) this.shake = Math.max(this.shake, .18); }
      else if (v.k === 'warn') this.fx.push({ k: 'warn', x: v.x, y: v.y, r: 2.4, src: v.src, a: 0, d: v.t });
      else if (v.k === 'seal') this.fx.push({ k: 'txt', x: v.x, y: v.y - 2.6, txt: v.left ? `Sceau : encore ${v.left}` : 'Sceau brisé !', c: '#ffe27a', a: 0, d: v.left ? .9 : 1.6, big: !v.left });
      else if (v.k === 'free') this.fx.push({ k: 'txt', x: v.x, y: v.y - 2.4, txt: 'Dragon délivré !', c: '#d8ff9a', a: 0, d: 1.8, big: true });
      else if (v.k === 'break') { this.fx = this.fx.filter((f) => f.k !== 'warn'); this.fx.push({ k: 'txt', x: v.x, y: v.y - 2.4, txt: 'Attaque brisée', c: '#bdf0ff', a: 0, d: 1.4, big: true }); }
      else if (v.k === 'deploy') this.fx.push({ k: 'ring', x: v.x, y: v.y, r: 1, c: '#fff6c2', a: 0, d: .4, els: '' });
    }
    B.events.length = 0;
  }
  #effects(dt) {
    const { ctx } = this, K = .68; this.fx = this.fx.filter((f) => (f.a += dt) < f.d);
    for (const f of this.fx) {
      const u = f.a / f.d, [x, y] = this.toScreen(f.x, f.y), z = this.unit(f.x, f.y);
      if (f.k === 'shot') { // boule d'essence et sa traînée
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 5; i >= 0; i--) { const q = Math.max(0, u - i * .07), [px, py] = this.toScreen(f.x + (f.to.x - f.x) * q, f.y + (f.to.y - f.y) * q, f.h + (f.to.h - f.h) * q + Math.sin(q * Math.PI) * .25), R = z * (.2 - i * .026); ctx.globalAlpha = 1 - i * .16; ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(px, py, R, 0, TAU); ctx.fill(); if (!i) { ctx.fillStyle = f.l; ctx.beginPath(); ctx.arc(px, py, R * .6, 0, TAU); ctx.fill(); } } ctx.restore();
      } else if (f.k === 'warn') { // cercle qui se remplit : l'impact tombe quand il est plein
        if (f.src.hp <= 0) { f.a = f.d; continue; } const R = f.r * z; ctx.fillStyle = 'rgba(255,50,24,.22)'; ctx.strokeStyle = '#ff5a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, R, R * K, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,90,40,.42)'; ctx.beginPath(); ctx.ellipse(x, y, R * u, R * K * u, 0, 0, TAU); ctx.fill();
      } else if (f.k === 'ring') {
        const e = 1 - (1 - u) ** 3, R = f.r * z * e; ctx.globalAlpha = (1 - u) * .42; ctx.fillStyle = f.c; ctx.beginPath(); ctx.ellipse(x, y, R, R * K, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1 - u; ctx.strokeStyle = f.c; ctx.lineWidth = f.big ? 7 : 3; ctx.stroke();
        for (let i = 0; i < (f.els ? (f.big ? 16 : 7) : 5); i++) { const a = i * 2.4, el = f.els && f.els[i % f.els.length]; ctx.fillStyle = el ? (i % 3 ? ELEMENTS[el].c : ELEMENTS[el].l) : f.c; ctx.beginPath(); ctx.arc(x + Math.cos(a) * R * .85, y + Math.sin(a) * R * .6 - Math.sin(u * Math.PI) * z * .7, z * .12 * (1 - u * .6), 0, TAU); ctx.fill(); }
        ctx.globalAlpha = 1;
      } else { ctx.globalAlpha = Math.min(1, (1 - u) * 2.5); this.label(f.txt, x, y - z * .3 - u * 26, mix(f.c.length === 4 ? '#ffffff' : f.c, '#ffffff', .3), f.big ? 30 : 15); ctx.globalAlpha = 1; }
    }
  }
}
export const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1e3)); return s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)}` : s >= 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}` : `${s} s`; };
