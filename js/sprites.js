// Tout ce qui est debout sur l'île : bâtiments animés, dragons articulés, fanions et particules.
import * as THREE from './three.module.js';
import { imageOf, lookOf } from './art.js';
import { ALLURES } from './allures.js';
import { view, boxOf, sizeOf, growth, rigOf, viewOf } from './dragons.js';

export const PITCH = .74; // inclinaison de la caméra
const sinP = Math.sin(PITCH), cosP = Math.cos(PITCH), loader = new THREE.TextureLoader(), texs = {};
export const clock = { value: 0 }, pxl = { value: 1 };
const ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const turn = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const texture = (n) => { const t = texs[n] ||= loader.load(`img/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const dragonTex = {};
function texOf(sp, v, pearl) {
  const k = sp + v + (pearl ? '*' : ''); if (dragonTex[k]) return dragonTex[k]; const i = view(sp, v, pearl); if (!i) return null;
  const t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return (dragonTex[k] = t);
}

// ---------- Bâtiments ----------
// Largeur, hauteur du centre de l'emprise au sol dans l'image (en largeurs), proportions : ce centre tombe au milieu de la case.
// image fixe : ruine et obstacles
const STILL = { ruine: 'ruine', ronce: 'o_ronce', souche: 'o_souche', rocher: 'o_rocher', geode: 'o_geode', livre: 'l_livre', drakkar: 'l_drakkar', antre: 'l_antre', chantier: 'l_chantier', tableau: 'l_tableau', coffret: 'l_coffret', etendard: 'l_etendard' };
export const FIT = { ruine: [1.7, .455, 1], ronce: [1.327, .276, .804], souche: [1.416, .327, .739], rocher: [1.645, .285, .726], geode: [1.489, .269, .846], livre: [2.952, .089, .62], drakkar: [3, .081, .609], antre: [2.95, .242, .872], chantier: [2.4, .197, 1.049], tableau: [1.95, .078, .782], coffret: [1.85, .24, 1.02], etendard: [1.1, .284, 1.857] }; for (const t in ALLURES) FIT[t] = ALLURES[t].fit;
/** Hauteur visible d'un bâtiment au-dessus de sa case, selon son allure. */
export const topOf = (type, lv) => { const [w, mid, ra] = FIT[type]; return (ra * (ALLURES[type]?.top[lookOf(lv) - 1] ?? 1) - mid) * w; };
// Vie des bâtiments : une petite recette par type, appliquée à l'image (tissu, remous, lueur).
const lire = 'vec4 o=texture2D(map,p,-1.);',fin='diffuseColor*=o;',P0='vec2 p=vMapUv;float t=uT+uP;',lueur=(m,c,v)=>`o.rgb+=o.a*${c}*(${m})*(.5+.5*sin(t*${v}))*(.75+.25*sin(t*${v}*2.7+p.x*9.));`;
const ORANGE='smoothstep(.12,.5,o.r-o.b)*smoothstep(.3,.8,o.r)',CYAN='smoothstep(.08,.35,o.b-o.r)*smoothstep(.3,.6,o.g)',JAUNE='smoothstep(.2,.6,o.g-o.b)*smoothstep(.45,.8,o.r)';
// toiles et bannières (rouge, bleu, violet) : elles ondulent, le bois et l'or ne bougent pas
const tissu=(z)=>`vec4 c=texture2D(map,p,-1.);float s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)),m=smoothstep(.2,.38,s)*step(c.g-c.b,.12)*${z};p+=m*vec2(sin(p.y*19.+t*3.)*.008,sin(p.x*13.-t*2.4)*.006);`;
const ANCRE={creuset:'cuve',couvoir:'toile',perchoir:'perche',obelisque:'flotte',nid:'feu'};
const FX={
 coeur:P0+lire+lueur(ORANGE,'vec3(.55,.2,.02)','2.2')+fin,
 creuset:P0+'vec2 e=(p-uA.xy)/uA.zw;float m=1.-smoothstep(.75,1.,length(e));p+=m*.012*vec2(sin(e.y*7.+t*2.6),cos(e.x*8.-t*2.1));'+lire+lueur('m','vec3(.3,.12,.3)','2.')+fin,
 couvoir:P0+tissu('step(uA.y-.1,p.y)')+lire+fin,
 puits:P0+lire+lueur(JAUNE,'vec3(.35,.25,.02)','1.8')+fin,
 coffre:P0+lire+'float b=fract(t*.22)*3.-.7;o.rgb+=o.a*.4*smoothstep(.12,.0,abs(p.x+p.y*.6-b));'+fin,
 perchoir:P0+tissu('step(p.y,uA.y-.12)')+lire+fin,
 obelisque:P0+'p.y-=smoothstep(uA.y,uA.y+.03,p.y)*(.012*sin(t*2.)-.004);'+lire+lueur(CYAN,'vec3(.1,.4,.4)','2.')+fin,
 nid:P0+lire+'float m=smoothstep(.12,.0,length((p-uA.xy)*vec2(1.,1.2)));o.rgb+=o.a*m*vec3(.5,.2,.02)*(.6+.4*sin(t*7.+sin(t*11.)));'+fin,
 ruine:P0+lire+lueur(ORANGE,'vec3(.3,.1,.0)','2.')+fin,
 ronce:P0+'p.x+=sin(p.y*5.+t*1.6)*.008*p.y;'+lire+fin,souche:P0+lire+fin,rocher:P0+lire+fin,livre:P0+'if(abs(p.x-.5)>.28)p.y+=sin(t*5.)*.1*(abs(p.x-.5)-.28);'+lire+fin,drakkar:P0+lire+fin,antre:P0+lire+fin,chantier:P0+lire+fin,tableau:P0+lire+fin,coffret:P0+lire+fin,etendard:P0+lire+fin,geode:P0+lire+lueur(CYAN,'vec3(.1,.3,.35)','1.6')+fin,
};

const quad = new THREE.PlaneGeometry(1, 1); quad.translate(0, .5, 0);
const mat = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, ...o });
const blobT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(20,14,30,.62)'); g.addColorStop(1, 'rgba(20,14,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const blobG = new THREE.PlaneGeometry(1, .8); blobG.rotateX(-Math.PI / 2);
const ringT = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), g = x.createRadialGradient(48, 48, 6, 48, 48, 47); g.addColorStop(0, 'rgba(255,255,255,.25)'); g.addColorStop(.62, 'rgba(255,255,255,.18)'); g.addColorStop(.8, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 96, 96); return new THREE.CanvasTexture(c); })();
const blob = () => { const m = new THREE.Mesh(blobG, mat({ map: blobT })); m.renderOrder = 3; return m; };

/** Un bâtiment : son image, son ombre, ses particules et son fanion éventuel. */
export class House {
  constructor(scene, type, x, z, phase, flag) {
    Object.assign(this, { scene, type, x, z, pop: 0, lv: 1, parts: [], flag: null, cloth: type === 'perchoir' ? PENNANT : flag, look: '', tier: 0, uA: { value: new THREE.Vector4() } }); const [w, mid] = FIT[type]; this.w = w; this.mid = mid;
    const M = mat({ map: STILL[type] ? texture(STILL[type]) : null });
    M.onBeforeCompile = (h) => { h.uniforms.uT = clock; h.uniforms.uP = { value: phase }; h.uniforms.uA = this.uA; h.fragmentShader = 'uniform float uT,uP;uniform vec4 uA;\n' + h.fragmentShader.replace('#include <map_fragment>', FX[type]); };
    M.customProgramCacheKey = () => type;
    this.m = new THREE.Mesh(quad, M); this.sh = blob(); this.sh.position.set(x + .06, .13, z + .05); this.sh.scale.setScalar(type === 'nid' ? 2.2 : w * 1.1);
    scene.add(this.m, this.sh); if (STILL[type]) this.#life(); else this.m.visible = this.sh.visible = false;
  }
  /** Niveau et contenu : l'image suit dès qu'elle est chargée, avec un petit rebond quand elle change. */
  state(lv, fill) {
    this.lv = lv; if (this.type === 'coffre' || this.type === 'puits') this.full = fill >= .04; const n = imageOf(this.type, lv, fill); if (n === this.look) return; const t = texture(n); if (!t.image) return;
    if (this.look) this.pop = 1; const M = this.m.material; if (!M.map) M.needsUpdate = true; M.map = t; this.look = n; this.m.visible = this.sh.visible = true;
    const k = lookOf(lv); if (k !== this.tier) { this.tier = k; this.sh.scale.setScalar(this.type === 'nid' ? 2.2 : this.w * (.88 + k * .026)); this.#life(); }
  }
  /** Points d'animation de l'allure actuelle : [u, v] dans l'image. */
  pts(n) { return ALLURES[this.type]?.pts[(this.tier || 1) - 1][n] || [[.5, .5]]; }
  spot(n) { return this.at(...this.pts(n)[0]); }
  #life() {
    for (const p of this.parts) { this.scene.remove(p); p.geometry.dispose(); p.material.dispose(); } this.parts = emitters(this); if (this.parts.length) this.scene.add(...this.parts);
    const a = this.pts(ANCRE[this.type]), [, , ra] = FIT[this.type], ru = a[1] ? a[1][0] - a[0][0] : 1; this.uA.value.set(...a[0], ru, ru * sinP / ra);
    if (this.flag) { this.scene.remove(this.flag); this.flag.geometry.dispose(); this.flag.material.dispose(); this.flag = null; }
    if (this.cloth) { const p = this.pts('flag')[0]; if (this.type === 'perchoir') this.#pennant(this.cloth, .52, .65, ...p); else if (this.type === 'etendard') this.#pennant(this.cloth, 1.75, 2.15, .5, .3); else this.#pennant(this.cloth, .62, .78, ...p); }
  }
  #pennant(map, w, h, u, v) {
    const g = new THREE.PlaneGeometry(w, h, 10, 1); g.translate(w * .385, h * .49, 0); const m = new THREE.Mesh(g, mat({ map, side: THREE.DoubleSide }));
    m.position.set(...this.at(u, v)); m.userData = { g: g.attributes.position.array.slice(), p: this.x * 2 + this.z }; this.scene.add(m); this.flag = m;
  }
  /** Position dans le monde d'un point de l'image (u, v entre 0 et 1, depuis le bas). */
  at(u, v) { const [w, mid, ra] = FIT[this.type], s = (v * ra - mid) * w; return [this.x + (u - .5) * w, s * cosP + .02, this.z - s * sinP]; }
  draw(cam, dt, t, { shake = 0, flash = 0, alpha = 1, lift = 0, light }) {
    const [w, mid, ra] = FIT[this.type], b = this.pop > 0 ? Math.sin(this.pop * Math.PI * 3) * this.pop * .1 : 0, k = this.type === 'nid' || STILL[this.type] ? 1 : .93 + this.lv * .012, m = this.m;
    this.pop = Math.max(0, this.pop - dt * 2.4); m.scale.set(w * k * (1 - b), w * ra * k * (1 + b), 1);
    m.position.set(this.x + shake, lift - mid * w * k * cosP, this.z + mid * w * k * sinP); m.quaternion.copy(cam.quaternion);
    m.renderOrder = this.type === 'nid' ? 4 : 10 + this.z; m.material.opacity = alpha; m.material.color.set(light); if (flash > 0) m.material.color.lerp(RED, flash * .55);
    for (const p of this.parts) p.visible = alpha === 1 && (!p.userData.plein || this.full);
    const f = this.flag; if (!f) return; f.quaternion.copy(cam.quaternion); f.renderOrder = m.renderOrder + .05; const P = f.geometry.attributes.position, g = f.userData.g;
    for (let i = 0; i < P.count; i++) { const X = g[i * 3], q = Math.max(0, X + .01); P.setXY(i, X - q * .08 * (1 + Math.sin(t * 4 + f.userData.p)), g[i * 3 + 1] + Math.sin(X * 11 - t * 6 + f.userData.p) * q * .16 - q * .06); } P.needsUpdate = true;
  }
  free() { for (const m of [this.m, this.sh, ...this.parts, this.flag]) if (m) { this.scene.remove(m); m.material.dispose(); if (m.geometry !== quad && m.geometry !== blobG) m.geometry.dispose(); } }
}
/** Remparts : un maillage par rangée, pour passer devant ou derrière les bâtiments sans multiplier les tracés. */
export class Walls {
  constructor(scene) {
    this.scene = scene; this.rows = []; this.sig = ''; const M = this.M = mat({ vertexColors: true });
    M.onBeforeCompile = (h) => { h.uniforms.uT = clock; h.fragmentShader = 'uniform float uT;\n' + h.fragmentShader.replace('#include <map_fragment>', 'vec2 p=vMapUv;float t=uT;' + lire + lueur(CYAN, 'vec3(.12,.1,.3)', '2.') + fin); }; M.customProgramCacheKey = () => 'mur';
    this.S = mat({ map: blobT });
  }
  /** segs : [{ x, y, x1, y1, x2, y2, s, flash, hurt }] ; tout est refait quand un mur change. */
  draw(segs, lv, light) {
    const t = segs.length && texture('r_' + lookOf(lv)); if (t && !t.image) return; const sig = lv + '|' + segs.map((e) => e.k).join('|');
    if (sig !== this.sig) {
      this.sig = sig; this.#clear(); if (!t) return; if (this.M.map !== t) { this.M.map = t; this.M.needsUpdate = true; } const rows = new Map(), posts = new Map(), at = (z) => { const k = Math.round(z * 100); let l = rows.get(k); if (!l) rows.set(k, l = []); return l; };
      for (const e of segs) { at(e.y).push({ x: e.x, z: e.y, f: e.s, e }); for (const [x, y] of [[e.x1, e.y1], [e.x2, e.y2]]) posts.set(Math.round(x * 100) + ',' + Math.round(y * 100), { x, z: y, f: 3 }); }
      for (const p of posts.values()) at(p.z + .01).push(p);
      for (const [k, l] of rows) this.rows.push(this.#mesh(l, this.M, 10 + k / 100, (q, u, v) => [q.x + u, v * cosP, q.z - v * sinP], [-.8, .8, -.45, 1.15]));
      this.rows.push(this.#mesh(segs.map((e) => ({ x: e.x, z: e.y, e, f: -1 })), this.S, 3, (q, u, v) => { const dx = q.e.x2 - q.e.x1, dz = q.e.y2 - q.e.y1; return [q.x + dx * u + dz * v + .05, .13, q.z + dz * u - dx * v + .05]; }, [-.75, .75, -.36, .36]));
    }
    this.M.color.set(light);
    for (const m of this.rows) { const C = m.geometry.attributes.color; let ch = false; m.userData.l.forEach((q, i) => { const f = q.e && q.f >= 0 ? Math.round(Math.max(q.e.flash || 0, 0) * 10) / 10 + (q.e.hurt ? 2 : 0) : 0; if (f === q.was) return; q.was = f; ch = true; const h = f >= 2 ? .72 : 1, r = f % 2 * .55; for (let j = 0; j < 4; j++) C.setXYZ(i * 4 + j, h, h * (1 - r), h * (1 - r)); }); if (ch) C.needsUpdate = true; }
  }
  #mesh(l, M, order, place, [u0, u1, v0, v1]) {
    const P = [], U = [], I = [], g = new THREE.BufferGeometry(); l.forEach((q, i) => {
      const a = q.f < 0 ? 0 : (q.f % 2) / 2, b = q.f < 0 ? 0 : q.f < 2 ? .5 : 0, w = q.f < 0 ? 1 : .5; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { P.push(...place(q, u ? u1 : u0, v ? v1 : v0)); U.push(a + u * w, b + v * w); }
      I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    });
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(P.map(() => 1), 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, M); m.renderOrder = order; m.frustumCulled = false; m.userData.l = l; this.scene.add(m); return m;
  }
  #clear() { for (const m of this.rows) { this.scene.remove(m); m.geometry.dispose(); } this.rows = []; }
}
const RED = new THREE.Color('#ff3a24');
const PENNANT = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#6b4526'; x.fillRect(6, 4, 9, 156); x.fillStyle = '#ffcf4a'; x.beginPath(); x.arc(10.5, 8, 8, 0, 7); x.fill(); const g = x.createLinearGradient(0, 18, 0, 86); g.addColorStop(0, '#f0483c'); g.addColorStop(1, '#b41f2a'); x.fillStyle = g; x.beginPath(); x.moveTo(15, 18); x.lineTo(122, 24); x.lineTo(94, 51); x.lineTo(122, 80); x.lineTo(15, 86); x.fill(); x.strokeStyle = '#ffcf4a'; x.lineWidth = 6; x.stroke(); x.fillStyle = '#ffe08a'; x.beginPath(); x.arc(52, 51, 11, 0, 7); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();

// ---------- Particules, calculées par la carte graphique ----------
// type : 0 monte, 1 scintille, 2 fumée, 3 spirale, 4 tombe, 5 bulle, 6 halo, 7 éclair, 8 flamme
const any = (a) => a[Math.random() * a.length | 0];
const RECIPES = { // [opaque, nombre, point d'ancrage, réglages]
  coeur: [[0, 14, 'feu', () => ({ up: 1.1, w: .24, life: 2.2, s: .07, c: any(['#ff8a2a', '#ffd04a', '#ff5a1a']) })], [0, 3, 'feu', () => ({ k: 6, life: 1.4, up: .1, w: .05, s: 1.1, c: '#ff6a1a' })], [1, 6, 'fumee', () => ({ k: 2, up: 1.5, w: .1, life: 4.5, s: .5, c: '#6a5a60' })]],
  creuset: [[0, 14, 'bulles', () => ({ k: 5, up: .62, w: .2, life: 2.4, s: .12, c: any(['#ff9aee', '#ffc0f4', '#c8a0ff']) })], [1, 6, 'fumee', () => ({ k: 2, up: 1, w: .14, life: 3.6, s: .42, c: '#d8a0e0' })]],
  couvoir: [[0, 2, 'oeufs', () => ({ k: 1, w: .06, life: 2.6, s: .24, c: '#fff2c0' })]],
  puits: [[0, 2, 'eclats', () => ({ k: 1, w: .07, life: 2.2, s: .26, c: '#fff0a0' })], [0, 5, 'wagon', () => ({ up: .5, w: .12, life: 2.6, s: .05, c: '#ffd84a', plein: 1 })]],
  coffre: [[0, 2, 'eclats', () => ({ k: 1, w: .05, life: 2, s: .3, c: any(['#ffffff', '#fff0a0', '#ffe27a']), plein: 1 })], [0, 5, 'dessus', () => ({ up: .5, w: .16, life: 2.8, s: .045, c: '#ffe27a', plein: 1 })]],
  obelisque: [[0, 12, 'pied', () => ({ k: 3, up: 1.25, w: .02, life: 3.4, s: .07, c: any(['#6af6ff', '#b8ffff']) })], [0, 2, 'halo', () => ({ k: 6, life: 2.6, up: 0, w: 0, s: .75, c: '#22c8d8' })]],
  perchoir: [[0, 2, 'eclat', () => ({ k: 1, w: .04, life: 3, s: .24, c: '#ffe9a0' })]],
  nid: [[0, 16, 'feu', () => ({ k: 8, up: .52, w: .09, life: .95 + Math.random() * .4, s: .36, c: any(['#ffd23a', '#ffb02a', '#ffe67a']) })], [0, 2, 'feu', () => ({ k: 6, up: 0, w: .02, life: 1, s: 1.5, c: '#c85a10' })], [0, 8, 'feu', () => ({ up: 1.1, w: .12, life: 2.4, s: .05, c: '#ffb84a' })], [1, 4, 'feu', () => ({ k: 2, up: 1.5, w: .06, life: 4.4, s: .4, c: '#8a7a78' })]],
  geode: [[0, 3, '', () => ({ k: 1, w: .4, life: 2.6, s: .24, c: '#c8f6ff' })]],
  ruine: [[0, 6, '', () => ({ up: .8, w: .35, life: 2.2, s: .06, c: '#ff8a2a' })], [1, 8, '', () => ({ k: 2, up: 1.7, w: .28, life: 3.8, s: .62, c: '#3c343a' })]],
};
function emitters(H) {
  const lot = [[], [], []], c = new THREE.Color();
  for (const [b, n, name, f] of RECIPES[H.type] || []) for (const [u, v] of H.pts(name)) { const p = H.at(u, v); for (let i = 0; i < n; i++) { const o = { k: 0, ...f() }; c.set(o.c); lot[o.plein ? 2 : b].push([[p[0] + (Math.random() - .5) * 2 * o.w, p[1], p[2] + (Math.random() - .5) * 1.4 * o.w], [o.k, o.up || 0, o.life, o.s], [c.r, c.g, c.b, Math.random()]]); } }
  return lot.map((l, b) => { if (!l.length) return null; const m = cloud(l, b === 1, 10 + H.z + (b === 1 ? .06 : .07)); m.userData.plein = b === 2; return m; }).filter(Boolean);
}
function cloud(l, solid, order) {
  const g = new THREE.BufferGeometry(); ['position', 'a', 'c'].forEach((n, i) => g.setAttribute(n, new THREE.Float32BufferAttribute(l.flatMap((e) => e[i]), i ? 4 : 3)));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { uT: clock, px: pxl },
vertexShader:`attribute vec4 a,c;uniform float uT,px;varying vec3 k;varying float T,A,F;void main(){float s=c.a,n=uT/a.z+s*17.,f=fract(n),id=floor(n)+s*91.;T=a.x;F=f;k=c.rgb;vec3 p=position;float z=a.w;A=sin(3.1416*f);
 float r1=fract(sin(id*12.98)*4375.8)-.5,r2=fract(sin(id*78.23)*4375.8)-.5;
 if(T<.5){p.y+=a.y*f;p.x+=sin(f*6.+s*40.)*.09+r1*.14;z*=1.-.5*f;}
 else if(T<1.5){A=pow(max(0.,sin(3.1416*f)),6.);z*=.6+.4*A;}
 else if(T<2.5){p.y+=a.y*f;p.x+=f*.28+sin(f*4.+s*20.)*.07;z*=.45+f;A=smoothstep(0.,.2,f)*(1.-f)*.42;}
 else if(T<3.5){float w=f*9.+s*6.283;p+=vec3(cos(w)*.36*(1.-.5*f),a.y*f,sin(w)*.36*(1.-.5*f));}
 else if(T<4.5){p.y-=a.y*f;p.x+=sin(f*7.+s*40.)*.14;p.z+=r2*.2;}
 else if(T<5.5){p.y+=a.y*f*f;p.x+=sin(f*9.+s*30.)*.04+r1*.16;z*=f<.9?.5+.5*f:1.5;A=f<.9?min(1.,f*6.):(1.-f)*8.;}
 else if(T>7.5){p.y+=a.y*f;p.x+=sin(f*7.+uT*2.+s*20.)*.05*f;z*=1.05-.75*f;A=smoothstep(0.,.12,f)*(1.-f*f);k=mix(c.rgb,vec3(1.,.25,.05),smoothstep(.25,.95,f));}
 else if(T<6.5){A=.32+.16*sin(uT*3.+s*9.);}
 else{p.x+=r1*.9;p.z+=r2*.7;A=step(.82,fract(f*3.+r1))*step(.3,f);}
 vec4 v=viewMatrix*modelMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=max(1.5,z*px/-v.z);}`,
fragmentShader:`varying vec3 k;varying float T,A,F;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),m;vec3 c=k;
 if(T>.5&&T<1.5){m=max(0.,1.-r)*(.12/(abs(q.x)+.05)*.4*max(0.,1.-abs(q.y))+.12/(abs(q.y)+.05)*.4*max(0.,1.-abs(q.x)));m=min(m,1.);}
 else if(T>1.5&&T<2.5)m=smoothstep(1.,.1,r);
 else if(T>3.5&&T<4.5){m=smoothstep(1.,.75,length(q*vec2(1.,1.+.8*abs(sin(F*14.)))));}
 else if(T>4.5&&T<5.5){m=smoothstep(1.,.85,r)*(.25+.75*smoothstep(.55,.9,r))+smoothstep(.3,.1,length(q-vec2(-.35,-.4)));}
 else if(T>7.5){m=smoothstep(1.,.0,length(q*vec2(1.25-.35*q.y,.85)));}
 else if(T>6.5){float x=q.x+.28*sin(q.y*9.+F*40.)*(1.-abs(q.y))+.12*sin(q.y*23.);m=smoothstep(.12,.02,abs(x))*step(abs(q.y),.95)+.25*max(0.,1.-r);}
 else if(T>5.5){m=max(0.,1.-r);m*=m;}
 else m=smoothstep(1.,.2,r);
 float o=m*A;if(o<.01)discard;gl_FragColor=vec4(c,o);}` }));
  m.frustumCulled = false; m.renderOrder = order; return m;
}

// ---------- Dragons : cinq vues peintes, en miroir pour huit directions, et un petit squelette ----------
const SECTORS = [['p', 1], ['d', 1], ['f', 1], ['d', -1], ['p', -1], ['q', -1], ['b', 1], ['q', 1]]; // de 45° en 45° : 0 = vers la droite, puis vers le joueur
const N = 18, V = (N + 1) ** 2, WEIGHTS = {};
function weights(o) {
  if (WEIGHTS[o.key]) return WEIGHTS[o.key]; const f = () => new Float32Array(V), W = WEIGHTS[o.key] = { a: o.a.map(f), l: f(), r: f(), t: f() };
  for (let i = 0; i < V; i++) {
    const X = (i % (N + 1)) / N - .5, Y = 1 - (i / (N + 1) | 0) / N; o.a.forEach(([s, x0, y0], k) => { W.a[k][i] = ease(0, .13, s * (X - x0)) * ease(y0 - .09, y0 + .05, Y); });
    if (o.pas === 2) { const l = ease(.3, .1, Y) * ease(.34, .24, Math.abs(X - o.c)), c = ease(-.04, .04, X - o.c); W.l[i] = l * (1 - c); W.r[i] = l * c; }
    if (o.pas === 4) { const l = ease(.32, .08, Y), c = .5 + .5 * Math.cos(X * 12.566); W.l[i] = l * c; W.r[i] = l * (1 - c); } // les pattes en diagonale bougent ensemble
    W.t[i] = o.q && !o.onde ? ease(.2, .5, -X) * (o.air ? 1 : ease(.46, .34, Y)) : 0;
  }
  return W;
}
export class Drake {
  constructor(scene, sp, k = 1) {
    this.g = new THREE.PlaneGeometry(1, 1, N, N); this.g.translate(0, .5, 0); this.base = this.g.attributes.position.array.slice();
    this.m = new THREE.Mesh(this.g, mat({ side: THREE.DoubleSide })); this.m.frustumCulled = false; this.m.visible = false; this.sh = blob(); this.scene = scene; scene.add(this.m, this.sh);
    Object.assign(this, { sp, k, x: 0, y: 0, z: 0, cap: Math.PI / 4, fly: 0, walk: 0, beat: Math.random() * 6, step: Math.random() * 6, sec: -1, seed: Math.random() * 6, lunge: 0, pop: 0, grow: 1, want: 1 });
  }
  /** Tourne vers un cap, à vitesse limitée ; renvoie l'écart restant. */
  face(a, dt, v = 4) { const e = turn(a, this.cap); this.cap += Math.max(-dt * v, Math.min(dt * v, e)); return Math.abs(e); }
  /** Niveau du dragon : il grandit sous les yeux du joueur quand il en gagne un. */
  level(lv) { const g = growth(lv); if (this.lv === undefined) this.grow = g; else if (lv > this.lv) this.pop = 1; this.lv = lv; this.want = g; }
  /** Robe nacrée : quelques éclats flottent autour du dragon. */
  shine(on) {
    on = !!on; if (on === !!this.pearl) return; this.pearl = on; if (this.glint) { this.scene.remove(this.glint); this.glint.geometry.dispose(); this.glint.material.dispose(); this.glint = null; }
    if (on) { const C = new THREE.Color(); this.glint = cloud(Array.from({ length: 9 }, (_, i) => { C.set(['#ffffff', '#ffd0f0', '#d0fff0'][i % 3]); return [[Math.cos(i * 2.4) * .42, .2 + (i * .37 % 1) * .75, .1], [1, 0, 1.8 + i % 3 * .5, .26], [C.r, C.g, C.b, i / 9]]; }), false, 30); this.scene.add(this.glint); }
  }
  /** Halo au sol : bleu pour un rare, doré pour un légendaire. */
  rare(k) { if (k === this.ra) return; this.ra = k; if (this.halo) { this.scene.remove(this.halo); this.halo.material.dispose(); this.halo = null; } if (k > 1) { this.halo = new THREE.Mesh(blobG, mat({ map: ringT, color: k > 2 ? '#ffc42e' : '#5ab8ff' })); this.halo.renderOrder = 3.5; this.scene.add(this.halo); } }
  draw(cam, dt, t, { fly = 0, walk = 0, flash = 0, light = '#fff', shadow = 1 } = {}) {
    this.fly += (fly - this.fly) * Math.min(1, dt * 6); this.walk += (walk - this.walk) * Math.min(1, dt * 8); this.lunge = Math.max(0, this.lunge - dt * 3.5); this.pop = Math.max(0, this.pop - dt * 2.4);
    const F = this.fly, G = this.walk; this.beat += dt * 6.5 * (.25 + .75 * F); this.step += dt * 7.4 * G;
    const a = ((this.cap / (Math.PI / 4)) % 8 + 8) % 8; let off = Math.abs(a - this.sec); off = Math.min(off, 8 - off); if (this.sec < 0 || off > .62) this.sec = Math.round(a) % 8;
    const [v0, mir] = SECTORS[this.sec], vol = viewOf(this.sp, v0, F > .45); let v = v0, map = vol !== v0 && texOf(this.sp, vol, this.pearl); if (map) v = vol; else map = texOf(this.sp, v0, this.pearl) || texOf(this.sp, 'd', this.pearl); const m = this.m; if (!map) return; if (m.material.map !== map) { m.material.map = map; m.material.needsUpdate = true; } m.visible = true;
    this.grow += (this.want - this.grow) * Math.min(1, dt * 3); const [w, h] = boxOf(this.sp, v), S = sizeOf(this.sp) * this.k * this.grow, o = rigOf(this.sp, v), W = weights(o), sq = Math.sin(this.pop * Math.PI * 3) * this.pop * .1; m.scale.set(w * S * mir * (1 - sq), h * S * (1 + sq), 1);
    // battement : descente rapide et ailes tendues, remontée plus lente et ailes repliées
    const c = this.beat + .45 * Math.sin(this.beat), lift = Math.sin(c), fold = Math.max(0, Math.cos(c)), rest = 1 - F, breath = Math.sin(t * 2 + this.seed), st = Math.sin(this.step);
    const ang = F * ((o.air ? .02 : -.18) + .62 * lift) - rest * (.42 + .03 * breath) + G * .05 * Math.sin(this.step * 2), len = 1 - F * .2 * fold - rest * .24, L = Math.sin(this.lunge * Math.PI);
    const lat = (o.q ? .12 : .03) * G * w, ll = Math.max(0, Math.cos(this.step)) * .12 * G, lr = Math.max(0, -Math.cos(this.step)) * .12 * G, lean = (o.q && !o.air ? -.13 : 0) * F + G * .06 * st + (o.q ? -.22 * L : 0), cp = Math.cos(lean), sp = Math.sin(lean), tail = (Math.sin(t * 2.3 + this.seed) * (.5 + .5 * rest) + G * st * .8) * .06, P = this.g.attributes.position, B = this.base;
    for (let i = 0; i < V; i++) {
      const X = B[i * 3], Y = B[i * 3 + 1], l = W.l[i], r = W.r[i], q = W.t[i]; let x = X * w, y = Y * h;
      if (Y < .32 && o.pas) y += (.32 - Y) * h * .34 * F * (1 - q);
      x += (l - r) * st * lat - (o.q ? (l + r) * .03 * F : 0); if (o.onde) { const u = Math.sin(t * (2 + 3 * F + 3 * G) + X * 8 + this.seed), k = o.onde * (.4 + .6 * Math.abs(X) * 2); y += u * k * h * (.012 + .03 * F + .02 * G) * (o.air || o.plane ? 1 : Y); x += Math.cos(t * 2 + Y * 5 + this.seed) * o.onde * w * (.012 + .02 * G) * Y; }
      y += l * ll + r * lr + q * tail + (y * .014 * breath * rest * (Y > .1 ? 1 : 0));
      for (let k = 0; k < o.a.length; k++) { const f = W.a[k][i]; if (!f) continue; const [s, , , px, py] = o.a[k], A = ang * s * f, ca = Math.cos(A), sa = Math.sin(A), e = 1 + (len - 1) * f, rx = (x - px * w) * e, ry = (y - py * h) * (1 + (e - 1) * .5); x = px * w + rx * ca - ry * sa; y = py * h + rx * sa + ry * ca; }
      const ry = y - .4 * h; P.setXY(i, (x * cp - ry * sp) / w, (x * sp + ry * cp + .4 * h) / h);
    }
    P.needsUpdate = true;
    const lx = Math.cos(this.cap) * L * .28, lz = Math.sin(this.cap) * L * .28;
    m.position.set(this.x + lx, this.y + (o.plane ? o.plane * rest * (1 + .25 * Math.sin(t * 1.7 + this.seed)) : 0) + G * .045 * Math.abs(st) * (o.onde ? 0 : 1) - F * lift * .06, this.z + lz + .22 * this.k); m.quaternion.copy(cam.quaternion); m.renderOrder = 10 + this.z + .02 + Math.max(0, this.y - .12) * (this.over ?? 1);
    m.material.color.set(light); if (flash > 0) m.material.color.lerp(RED, Math.min(1, flash) * .6);
    const hs = Math.max(0, this.y); this.sh.visible = shadow > 0; this.sh.position.set(this.x + .04, .14, this.z + .05); this.sh.scale.setScalar(S * .85 * (1 - hs * .15)); this.sh.material.opacity = Math.max(.25, 1 - hs * .4) * shadow;
    if (this.glint) { this.glint.position.copy(m.position); this.glint.scale.setScalar(S * .9); this.glint.renderOrder = m.renderOrder + .01; }
    if (this.halo) { this.halo.visible = shadow > 0; this.halo.position.set(this.x + .02, .135, this.z + .05); this.halo.scale.setScalar(S * .8); this.halo.material.opacity = (this.ra > 2 ? .75 : .5) + .2 * Math.sin(t * 2.4 + this.seed); }
  }
  free() { this.rare(0); this.shine(false); this.scene.remove(this.m, this.sh); this.g.dispose(); this.m.material.dispose(); this.sh.material.dispose(); }
}
