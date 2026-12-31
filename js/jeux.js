// Mini-jeux : la logique est pure et rejouable, le dessin et les gestes sont à part.
import { ELS, PRIMES, ELEMENTS, SPECIES, REACTIONS, rngFrom } from './data.js';
import { GAMES } from './content.js';
import { view, viewOf, boxOf, pic } from './dragons.js';
import { icon, INK } from './art.js';

/** Ce que rapporte une essence qui est la sienne : plus un dragon est pur, plus il y est sensible. */
/** Essences en jeu : les six premières, et celles du dragon choisi. */
const pool = (sp) => ELS.filter((e) => PRIMES.includes(e) || SPECIES[sp].els.includes(e));
export const own = (sp, e) => (SPECIES[sp].els.includes(e) ? 1 + 1 / SPECIES[sp].els.length : 1);

/** La Course des vents. Monde de 100 de haut ; le dragon avance tout seul, chaque battement le fait monter. */
export class Vol {
  constructor(sp, seed = 1) { Object.assign(this, { sp, rnd: rngFrom(seed), t: 0, x: 0, y: 55, v: 0, life: 3, safe: 0, score: 0, gates: [], gems: [], ev: [], over: false, next: 46, n: 0, end: 50 }); }
  get speed() { return 31 + this.t * .5; }
  tap() { if (!this.over) { this.v = 47; this.ev.push('flap'); } }
  #gate() {
    const gap = 38 - Math.min(13, this.n * .55), last = this.gates.at(-1)?.c ?? 55, c = Math.max(12 + gap / 2, Math.min(90 - gap / 2, last + (this.rnd() - .5) * 60)), e = pool(this.sp)[Math.floor(this.rnd() * pool(this.sp).length)], x = this.next;
    this.gates.push({ x, c, gap, w: 9 }); const two = this.rnd() < .5; for (let i = 0; i < 3; i++) this.gems.push({ x: x + 14 + i * 7, y: Math.max(10, Math.min(90, c + (two ? Math.sin(i * 1.6) * 9 : 0))), e }); this.next += 46 + Math.min(8, this.n * .4); this.n++;
  }
  step(dt) {
    if (this.over) return; this.t += dt; this.x += this.speed * dt; this.v -= 135 * dt; this.y += this.v * dt; if (this.safe > 0) this.safe -= dt;
    if (this.y > 97) { this.y = 97; this.v = Math.min(0, this.v); } let bad = false; if (this.y < 5) { this.y = 5; this.v = 38; bad = true; }
    while (this.next < this.x + 190 && this.next < 1e5) this.#gate();
    for (const g of this.gates) { const inX = Math.abs(g.x - this.x) < g.w / 2 + 3; if (inX && Math.abs(this.y - g.c) > g.gap / 2 - 3) bad = true; if (!g.done && g.x < this.x - 6) { g.done = true; this.score += 2; this.ev.push('gate'); } }
    if (bad && this.safe <= 0) { this.life--; this.safe = 1.6; this.ev.push('hit'); }
    for (const g of this.gems) if (!g.got && (g.x - this.x) ** 2 + (g.y - this.y) ** 2 < 56) { g.got = true; this.score += own(this.sp, g.e); this.ev.push('gem'); }
    this.gates = this.gates.filter((g) => g.x > this.x - 60); this.gems = this.gems.filter((g) => !g.got && g.x > this.x - 60);
    if (this.life <= 0 || this.t >= this.end) this.over = true;
  }
}
/** Le Festin des essences. Largeur 100, hauteur 150 ; il faut les deux essences de la réaction affichée, dans n'importe quel ordre. */
export class Festin {
  constructor(sp, seed = 1) { Object.assign(this, { sp, rnd: rngFrom(seed), t: 0, x: 50, to: 50, life: 3, safe: 0, score: 0, done: 0, items: [], ev: [], over: false, wait: .6, end: 50, have: '' }); this.#ask(); }
  #ask() { const l = Object.keys(REACTIONS).filter((k) => k !== this.ask && [...k].every((e) => pool(this.sp).includes(e))); this.ask = l[Math.floor(this.rnd() * l.length)]; this.have = ''; }
  step(dt) {
    if (this.over) return; this.t += dt; if (this.safe > 0) this.safe -= dt; const d = this.to - this.x; this.x += Math.sign(d) * Math.min(Math.abs(d), 190 * dt); this.wait -= dt;
    if (this.wait <= 0) {
      const need = [...this.ask].filter((e) => e !== this.have), good = this.rnd() < .55, e = good ? need[Math.floor(this.rnd() * need.length)] : pool(this.sp)[Math.floor(this.rnd() * pool(this.sp).length)];
      this.items.push({ x: 9 + this.rnd() * 82, y: 160, e, v: 40 + this.t * .7 + this.rnd() * 10 }); this.wait = Math.max(.5, .92 - this.t * .009);
    }
    for (const o of this.items) {
      o.y -= o.v * dt; if (o.y > 26 || o.y < 12 || Math.abs(o.x - this.x) > 9.5) continue; o.got = true;
      if (this.ask.includes(o.e) && o.e !== this.have) {
        this.pts = (this.pts || 0) + own(this.sp, o.e) / 2;
        if (this.have) { this.score += this.pts; this.pts = 0; this.done++; this.ev.push('react:' + this.ask); this.#ask(); } else { this.have = o.e; this.ev.push('gem'); }
      } else if (this.ask.includes(o.e)) this.ev.push('flap'); // en double : sans effet
      else if (this.safe <= 0) { this.life--; this.safe = 1.2; this.ev.push('hit'); }
    }
    this.items = this.items.filter((o) => !o.got && o.y > -6); if (this.life <= 0 || this.t >= this.end) this.over = true;
  }
}
export const memScore = (miss, t) => Math.max(10, Math.round(118 - Math.max(0, miss - 4) * 5 - Math.max(0, t - 45) * .6));
/** 0 rien, 1 bronze, 2 argent, 3 or. */
export const medal = (kind, score) => { const g = GAMES[kind].gold; return score >= g ? 3 : score >= g * .6 ? 2 : score >= g * .25 ? 1 : 0; };

// ---------- Dessin ----------
const PANO = { B: 'cendre', R: 'cendre', G: 'glacier', O: 'foudre', M: 'prairie', S: 'prairie', L: 'prairie', N: 'foudre' }, LINE = { cendre: .115, glacier: .24, foudre: .3, prairie: .27 };
export const backdrop = (kind, sp) => PANO[SPECIES[sp].els[0]];
function pano(x, W, H, name, shift) {
  x.fillStyle = { cendre: '#f0a07c', glacier: '#8cc4e4', foudre: '#1d1440', prairie: '#6cc6ea' }[name]; x.fillRect(0, 0, W, H); const i = pic('h_' + name); if (!i) return;
  const h = H * 1.02, w = h * i.naturalWidth / i.naturalHeight; for (let k = Math.floor(shift / w); k * w - shift < W; k++) { x.save(); x.translate(k * w - shift, 0); if (k & 1) { x.translate(w, 0); x.scale(-1, 1); } x.drawImage(i, 0, H - h, w + 1, h); x.restore(); }
}
function orb(x, e, X, Y, R, a = 1) {
  const E = ELEMENTS[e], g = x.createRadialGradient(X - R * .35, Y - R * .4, R * .1, X, Y, R); g.addColorStop(0, E.l); g.addColorStop(.55, E.c); g.addColorStop(1, E.d); x.save(); x.globalAlpha = a; x.shadowColor = E.l; x.shadowBlur = R * .8; x.fillStyle = g; x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill(); x.shadowBlur = 0; x.lineWidth = Math.max(1.5, R * .12); x.strokeStyle = 'rgba(255,255,255,.85)'; x.stroke(); icon(x, e, X, Y, R * 1.2); x.restore();
}
/** Colonne de basalte : des prismes de hauteurs inégales, éclairés de la gauche. */
function column(x, X, Y0, Y1, w, tip, seed) {
  const n = 4, k = w / n, h = Y1 - Y0; if (h <= 0) return;
  for (let j = 0; j < n; j++) { const cut = (((seed * 7 + j * 5) % 4) / 4) * w * .3, a = X - w / 2 + j * k, y0 = tip > 0 ? Y0 + cut : Y0, y1 = tip > 0 ? Y1 : Y1 - cut, g = x.createLinearGradient(a, 0, a + k, 0); g.addColorStop(0, '#9a8c86'); g.addColorStop(.35, '#6f625f'); g.addColorStop(1, '#40363a'); x.fillStyle = g; x.fillRect(a, y0, k + .5, y1 - y0); const e = tip > 0 ? y0 : y1; x.fillStyle = tip > 0 ? '#c9d870' : '#2f272b'; x.beginPath(); x.ellipse(a + k / 2, e, k / 2, k * .28, 0, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(30,18,16,.55)'; x.lineWidth = 1.5; for (let j = 1; j < 5; j++) { const y = Y0 + h * j / 5; x.beginPath(); x.moveTo(X - w / 2, y); x.lineTo(X + w / 2, y + (j % 2 ? 3 : -3)); x.stroke(); }
}
/** Dragon de profil : la moitié haute se plie avec le battement, plus fort côté ailes que côté tête. */
function flyer(x, d, X, Y, S, flap, tilt) {
  const v = viewOf(d.sp, 'p', true), i = view(d.sp, v, d.pearl); if (!i) return; const [bw, bh] = boxOf(d.sp, v), iw = i.naturalWidth || i.width, ih = i.naturalHeight || i.height, W = S, H = S * bh / bw, N = 28, m = .5;
  x.save(); x.translate(X, Y); x.rotate(tilt); x.drawImage(i, 0, ih * m, iw, ih * (1 - m), -W / 2, 0, W, H * (1 - m));
  for (let k = 0; k < N; k++) { const u = (k + .5) / N, f = 1 + flap * Math.max(0, Math.min(1, (.72 - u) / .3)), h = H * m * f; x.drawImage(i, iw * k / N, 0, iw / N, ih * m, -W / 2 + W * k / N, -h, W / N + .6, h + .6); }
  x.restore();
}
const text = (x, s, X, Y, z, c = '#fff', al = 'center') => { x.font = `400 ${z}px "Lilita One",system-ui,sans-serif`; x.textAlign = al; x.lineJoin = 'round'; x.lineWidth = z * .22; x.strokeStyle = INK; x.strokeText(s, X, Y); x.fillStyle = c; x.fillText(s, X, Y); };
const heart = (x, X, Y, s, on) => { x.save(); x.translate(X, Y); x.scale(s, s); x.beginPath(); x.moveTo(0, .9); x.bezierCurveTo(-1.6, -.2, -.9, -1.2, 0, -.4); x.bezierCurveTo(.9, -1.2, 1.6, -.2, 0, .9); x.fillStyle = on ? '#ff4a3a' : 'rgba(0,0,0,.35)'; x.fill(); x.lineWidth = .18; x.strokeStyle = '#fff'; x.stroke(); x.restore(); };

/** Joue une partie dans `root`, plein écran. Appelle `end(score)` une fois ; renvoie de quoi l'arrêter. */
export function run(kind, d, root, { sfx, end, calm, time }) {
  const c = document.createElement('canvas'); c.className = 'jeu'; c.setAttribute('aria-label', GAMES[kind].name); root.append(c); const x = c.getContext('2d'), g = new (kind === 'vol' ? Vol : Festin)(d.sp, Math.floor(Math.random() * 1e9)), pop = [], name = backdrop(kind, d.sp); if (time) g.end = time;
  let W, H, last = 0, alive = true, flap = 0, go = false, shake = 0, stop = 0; const size = () => { const r = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; c.width = W * r; c.height = H * r; x.setTransform(r, 0, 0, r, 0, 0); }; size();
  const put = (e) => { if (kind === 'festin') { const w = Math.min(W, H * .75); g.to = Math.max(8, Math.min(92, (e.clientX - (W - w) / 2) / w * 100)); } };
  const down = (e) => { e.preventDefault(); go = true; if (kind === 'vol') g.tap(); put(e); }, moveTo = (e) => { if (e.buttons || e.pointerType !== 'mouse' || go) put(e); }, keyd = (e) => { if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); go = true; if (kind === 'vol' && !e.repeat) g.tap(); } if (kind === 'festin' && /ArrowLeft|ArrowRight/.test(e.code)) { go = true; g.to = Math.max(8, Math.min(92, g.to + (e.code === 'ArrowLeft' ? -12 : 12))); } };
  c.addEventListener('pointerdown', down); c.addEventListener('pointermove', moveTo); addEventListener('keydown', keyd); addEventListener('resize', size);
  const quit = () => { if (!alive) return; alive = false; removeEventListener('keydown', keyd); removeEventListener('resize', size); c.remove(); };
  const draw = (t) => {
    x.save(); if (shake > 0 && !calm) x.translate((Math.random() - .5) * shake * 26, (Math.random() - .5) * shake * 26);
    if (kind === 'vol') {
      const u = H / 100, X = (v) => (v - g.x) * u + W * .27, Y = (v) => H - v * u; pano(x, W, H, name, g.x * u * .22);
      for (const o of g.gates) { const a = X(o.x); if (a < -90 || a > W + 90) continue; const sd = Math.round(o.x); column(x, a, -10, Y(o.c + o.gap / 2), o.w * u, -1, sd); column(x, a, Y(o.c - o.gap / 2), H + 10, o.w * u, 1, sd + 1); }
      for (const o of g.gems) orb(x, o.e, X(o.x), Y(o.y) + Math.sin(t * 4 + o.x) * 3, u * (own(g.sp, o.e) > 1 ? 2.9 : 2.3));
      if (!(g.safe > 0 && Math.sin(t * 40) > .3)) flyer(x, d, W * .27, Y(g.y), u * 17, Math.sin(flap * Math.PI) * -.85, Math.max(-.45, Math.min(.5, -g.v * .009)));
    } else {
      const w = Math.min(W, H * .75), o0 = (W - w) / 2, u = w / 100, k = H / 150, X = (v) => o0 + v * u, Y = (v) => H - v * k; pano(x, W, H, name, W * .3);
      const gr = x.createLinearGradient(0, Y(13), 0, H); ({ prairie: ['#9bd45c', '#76b43e', '#4c7f28'], glacier: ['#ffffff', '#d6ecfa', '#8dbbd8'], cendre: ['#c98a5c', '#93583a', '#5a3022'], foudre: ['#8a90b8', '#5c5f8a', '#34345c'] })[name].forEach((k, j) => gr.addColorStop([0, .25, 1][j], k)); x.fillStyle = gr; x.beginPath(); x.ellipse(W / 2, H + k * 2, W * .9, k * 14, 0, 0, 7); x.fill();
      for (const o of g.items) { x.fillStyle = 'rgba(0,0,0,.14)'; x.beginPath(); x.ellipse(X(o.x), Y(8), u * 4, u * 1.4, 0, 0, 7); x.fill(); orb(x, o.e, X(o.x), Y(o.y), u * 5.2); }
      const i = view(d.sp, 'f', d.pearl); if (i && !(g.safe > 0 && Math.sin(t * 40) > .3)) { const [bw, bh] = boxOf(d.sp, 'f'), hw = u * 27, hh = hw * bh / bw, b = Math.sin(t * 9) * Math.min(1, Math.abs(g.to - g.x) / 6) * .05; x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(X(g.x), Y(6), hw * .36, hw * .1, 0, 0, 7); x.fill(); x.save(); x.translate(X(g.x), Y(6)); x.rotate(b); x.drawImage(i, -hw / 2, -hh, hw, hh); x.restore(); }
      const R = REACTIONS[g.ask], cy = 118; x.fillStyle = 'rgba(38,24,20,.82)'; x.beginPath(); x.roundRect(W / 2 - 120, cy - 34, 240, 76, 16); x.fill(); text(x, R.name, W / 2, cy - 10, 21, R.c); [...g.ask].forEach((e, j) => orb(x, e, W / 2 + (j ? 28 : -28), cy + 18, 16, g.have === e ? .3 : 1)); text(x, '+', W / 2, cy + 25, 20);
    }
    for (const p of pop) { x.globalAlpha = Math.min(1, (1 - p.a) * 2); text(x, p.s, p.x, p.y - p.a * 50, p.z, p.c); x.globalAlpha = 1; } x.restore();
    for (let i = 0; i < 3; i++) heart(x, 30 + i * 34, 34, 12, i < g.life); text(x, String(Math.round(g.score)), W / 2, 46, 34, '#ffe27a'); text(x, `${Math.max(0, Math.ceil(g.end - g.t))} s`, W - 16, 42, 21, '#fff', 'right');
    if (!go) { const hy = H * (kind === 'vol' ? .24 : .43); text(x, kind === 'vol' ? 'Touche pour t\'envoler' : 'Glisse ton doigt', W / 2, hy, 28); text(x, `Tes essences comptent ×${own(g.sp, SPECIES[g.sp].els[0]).toFixed(2).replace('.', ',').replace(',00', '')}`, W / 2, hy + 32, 17, '#ffe27a'); }
    if (g.over) text(x, g.life > 0 ? 'Terminé !' : 'Fini !', W / 2, H * .43, 44);
  };
  const loop = (ts) => {
    if (!alive) return; if (!c.isConnected) return quit(); const dt = Math.min(.05, (ts - last) / 1e3 || 0); last = ts; if (go) { let r = dt; while (r > 0) { g.step(Math.min(r, 1 / 90)); r -= 1 / 90; } } flap = Math.max(0, flap - dt * 3.2); shake = Math.max(0, shake - dt * 2);
    for (const e of g.ev.splice(0)) { if (e === 'flap') { flap = 1; sfx('tap'); } else if (e === 'gem') sfx('coin'); else if (e === 'hit') { shake = 1; sfx('no'); navigator.vibrate?.(60); } else if (e.startsWith('react')) { const k = e.slice(6); pop.push({ s: REACTIONS[k].name + ' !', c: REACTIONS[k].c, x: W / 2, y: H * .5, z: 34, a: 0 }); sfx('cast'); } }
    for (const p of pop) p.a += dt; while (pop[0]?.a >= 1) pop.shift(); draw(ts / 1e3);
    if (g.over && (stop += dt) > 1.1) { quit(); return end(g.score); } requestAnimationFrame(loop);
  }; requestAnimationFrame(loop); return { quit, g };
}
