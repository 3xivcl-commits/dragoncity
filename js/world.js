// Rendu du monde : caméra, lac, colonnes, bâtiments, dragons et effets.
import { allHexes, hexPos, REACTIONS, ELEMENTS, SPECIES, GRID_R } from './data.js';
import { drawDragon } from './dragons.js';
import { drawBuilding, drawBanner, drawPlinth, icon, INK, mix } from './art.js';
import { PAL, skyline, motes } from './themes.js';

const FLAT = .62, TAU = Math.PI * 2;
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export class World {
  constructor(cv) { this.cv = cv; this.ctx = cv.getContext('2d'); this.cam = { x: 0, y: 0, z: 50 }; this.fx = []; this.shake = 0; this.actors = new Map(); this.t = 0; this.resize(); }
  resize() {
    const r = Math.min(2, devicePixelRatio || 1); this.W = innerWidth; this.H = innerHeight;
    this.cv.width = this.W * r; this.cv.height = this.H * r; this.r = r;
  }
  fit(raid = false) {
    const span = raid ? (this.W < this.H ? 17 : 21) : GRID_R * 2 * Math.sqrt(3) + 2.6, tall = raid ? 13 : 11;
    this.cam.z = Math.max(20, Math.min(78, Math.min(this.W / span, (this.H - 210) / tall)));
    this.cam.x = 0; this.cam.y = raid ? .6 : -.1;
  }
  clamp() { const c = this.cam; c.z = Math.max(18, Math.min(120, c.z)); c.x = Math.max(-9, Math.min(9, c.x)); c.y = Math.max(-6, Math.min(6, c.y)); }
  toScreen(x, y) { const c = this.cam; return [(x - c.x) * c.z + this.W / 2, (y * FLAT - c.y) * c.z + this.H / 2]; }
  toWorld(sx, sy) { const c = this.cam; return { x: (sx - this.W / 2) / c.z + c.x, y: ((sy - this.H / 2) / c.z + c.y) / FLAT }; }
  hexAt(sx, sy) {
    const p = this.toWorld(sx, sy); let best = null, bd = 1;
    for (const h of allHexes()) { const c = hexPos(h.q, h.r), d = Math.hypot(c.x - p.x, c.y - p.y); if (d < bd) { bd = d; best = h; } }
    return best;
  }

  #backdrop(P) {
    const rn = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
    const { ctx, W, H, cam } = this, hor = Math.min(H * .34, Math.max(56, this.toScreen(0, -10.6)[1])), t = calm ? 0 : this.t;
    let g = ctx.createLinearGradient(0, 0, 0, hor); g.addColorStop(0, P.sky[0]); g.addColorStop(1, P.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, hor + 2);
    [[P.far, 118, 2, 4], [P.mid, 84, 9, 9], [P.near, 50, 5, 15]].forEach(([col, amp, seed, par], n) => { // parois du cratère, séparées par la brume
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, hor + 2);
      for (let i = 0; i <= 60; i++) { const x = (i / 60) * W, u = i * .45 + seed + cam.x * par / 60, e = Math.abs(i / 30 - 1); ctx.lineTo(x, hor - amp * Math.max(.1, .3 + e * .6 + .2 * Math.sin(u * 1.7) + .1 * Math.sin(u * 4.1) + .06 * Math.sin(u * 11 + n))); }
      ctx.lineTo(W, hor + 2); ctx.fill(); const f = ctx.createLinearGradient(0, hor - amp, 0, hor); f.addColorStop(0, `rgba(${P.fog},0)`); f.addColorStop(1, `rgba(${P.fog},.3)`); ctx.fillStyle = f; ctx.fillRect(0, hor - amp, W, amp);
    });
    skyline(ctx, P, W, hor, cam.x, t, calm);
    g = ctx.createLinearGradient(0, hor, 0, H); g.addColorStop(0, P.water[0]); g.addColorStop(.45, mix(P.water[0], P.water[1], .7)); g.addColorStop(1, P.water[1]); ctx.fillStyle = g; ctx.fillRect(0, hor, W, H - hor); ctx.lineCap = 'round';
    if (P.lava) { // croûte de lave fissurée
      const p = new Path2D(); for (let i = 0; i < 34; i++) { const v = rn(i + 500), y = hor + 8 + v * v * (H - hor), k = .3 + v; let x = ((rn(i) * W * 1.2 - cam.x * cam.z * .6) % W + W) % W, yy = y; p.moveTo(x, yy); for (let j = 0; j < 5; j++) { x += (14 + (i * 7 + j * 13) % 26) * k; yy += (((i * 5 + j * 11) % 17) - 8) * k; p.lineTo(x, yy); } }
      ctx.globalAlpha = .28 + Math.sin(t * .8) * .06; ctx.strokeStyle = '#ff5a1f'; ctx.lineWidth = 7; ctx.stroke(p); ctx.globalAlpha = .85; ctx.strokeStyle = '#ffa04a'; ctx.lineWidth = 1.6; ctx.stroke(p); ctx.globalAlpha = 1;
    } else {
      ctx.strokeStyle = 'rgba(222,196,168,.13)'; ctx.lineWidth = 1.3; ctx.beginPath();
      for (let i = 0; i < 90; i++) { const u = rn(i), v = rn(i + 500), y = hor + 5 + v * v * (H - hor), x = ((u * W * 1.2 - cam.x * cam.z * .6 + Math.sin(t * .3 + i) * 12) % W + W) % W, w = 8 + v * 34; ctx.moveTo(x - w, y); ctx.lineTo(x + w, y); } ctx.stroke();
    }
  }
  /** Brume, cendres et vignettage, par-dessus la scène. */
  #mood(P) {
    const { ctx, W, H } = this, t = calm ? 0 : this.t;
    for (let i = 0; i < 4; i++) { const x = ((i * .31 * W + t * (5 + i * 2)) % (W * 1.6)) - W * .3, y = H * (.3 + i * .17), r = W * .34; ctx.save(); ctx.translate(x, y); ctx.scale(1, .2); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${P.fog},.1)`); g.addColorStop(1, `rgba(${P.fog},0)`); ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore(); }
    motes(ctx, P, W, H, t);
    const v = ctx.createRadialGradient(W / 2, H * .48, Math.min(W, H) * .42, W / 2, H * .48, Math.hypot(W, H) * .58); v.addColorStop(0, 'rgba(8,7,11,0)'); v.addColorStop(1, 'rgba(8,7,11,.62)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
  #hex(h, P, hl) {
    const { ctx, cam: { z } } = this, p = hexPos(h.q, h.r), [x, y] = this.toScreen(p.x, p.y), R = z * .992, n = (h.q * 31 + h.r * 17 + 200) % 11, dep = z * (.62 + ((h.q * 7 + h.r * 13) & 3) * .09);
    const pt = [0, 1, 2, 3, 4, 5].map((i) => { const a = i * TAU / 6 + TAU / 12; return [x + Math.cos(a) * R, y + Math.sin(a) * R * FLAT]; });
    const face = (a, b, c) => { const g = ctx.createLinearGradient(0, y, 0, y + dep + z * .5); g.addColorStop(0, c); g.addColorStop(1, '#0e0c10'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(b[0], b[1] + dep); ctx.lineTo(a[0], a[1] + dep); ctx.fill(); ctx.strokeStyle = 'rgba(8,7,10,.45)'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 1; i < 4; i++) { const u = i / 4, fx = a[0] + (b[0] - a[0]) * u, fy = a[1] + (b[1] - a[1]) * u; ctx.moveTo(fx, fy); ctx.lineTo(fx, fy + dep * (.5 + ((n + i) % 3) * .22)); } ctx.stroke(); };
    face(pt[1], pt[2], mix(P.side, '#ffffff', .1)); face(pt[0], pt[1], mix(P.side, '#000000', .35));
    const top = hl || P.tops[(h.q * 5 + h.r * 3 + 60) % 3], g = ctx.createLinearGradient(x - R, y - R * .5, x + R, y + R * .5); g.addColorStop(0, mix(top, '#ffe2bd', .1)); g.addColorStop(1, mix(top, '#0e0c10', .3)); ctx.fillStyle = g; const q = new Path2D(); pt.forEach((o, i) => (i ? q.lineTo(...o) : q.moveTo(...o))); q.closePath(); ctx.fill(q); ctx.strokeStyle = 'rgba(12,10,14,.55)'; ctx.lineWidth = 1.2; ctx.stroke(q);
    ctx.strokeStyle = 'rgba(255,232,200,.13)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(...pt[3]); ctx.lineTo(...pt[4]); ctx.lineTo(...pt[5]); ctx.stroke();
    if (hl) return;
    ctx.strokeStyle = 'rgba(14,12,14,.34)'; ctx.lineWidth = 1.2; ctx.beginPath(); // fissures, éclats, herbes sèches
    const cx = x + (n - 5) * z * .07, cy = y + ((n * 3) % 7 - 3) * z * .06; ctx.moveTo(cx - z * .3, cy); ctx.lineTo(cx - z * .08, cy + z * .06); ctx.lineTo(cx + z * .1, cy - z * .04); ctx.lineTo(cx + z * .32, cy + z * .07); if (n % 2) { ctx.moveTo(cx - z * .08, cy + z * .06); ctx.lineTo(cx - z * .02, cy + z * .2); } ctx.stroke();
    for (let i = 0; i < 6; i++) { const a = i * 2.4 + n, d = R * (.35 + (i % 3) * .17); ctx.fillStyle = i % 2 ? 'rgba(255,235,205,.1)' : 'rgba(10,8,12,.2)'; ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d * FLAT, z * .06, z * .035); }
    if (n < 3 && P.grass) { ctx.strokeStyle = `rgba(${P.grass},.5)`; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i < 6; i++) { const gx = x + (n - 1) * z * .4 + i * z * .035, gy = y + z * .24; ctx.moveTo(gx, gy); ctx.lineTo(gx + (i - 2.5) * 1.6, gy - z * (.1 + (i % 3) * .04)); } ctx.stroke(); }
  }
  #shadow(x, y, r) { this.ctx.fillStyle = 'rgba(6,5,8,.42)'; this.ctx.beginPath(); this.ctx.ellipse(x, y, r, r * .36, 0, 0, TAU); this.ctx.fill(); }
  #bar(x, y, w, k, col, sh = 0) { const c = this.ctx; c.fillStyle = INK; c.beginPath(); c.roundRect(x - w / 2 - 2, y - 2, w + 4, 9, 4); c.fill(); c.fillStyle = col; c.fillRect(x - w / 2, y, w * Math.max(0, k), 5); if (sh > 0) { c.fillStyle = '#fff3b0'; c.fillRect(x - w / 2, y, w * Math.min(1, sh), 2); } }
  label(txt, x, y, col = '#fff', size = 14) { const c = this.ctx; c.font = `700 ${size + 1}px Cinzel, Georgia, serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 4; c.strokeText(txt, x, y); c.fillStyle = col; c.fillText(txt, x, y); }

  /** Bannière du joueur, plantée à côté de son Cœur. */
  #flag(p, skin) { const { ctx, cam: { z } } = this, [x, y] = this.toScreen(p.x, p.y), k = z * 1.5 / 100; ctx.save(); ctx.translate(x + z * .66, y + z * .3); ctx.scale(k, k); drawBanner(ctx, skin, calm ? 0 : this.t); ctx.restore(); }
  home(S, dt, ui) {
    const HOME = PAL[S.skin.th];
    this.#begin(dt); const { ctx, cam: { z } } = this, k = z * 1.5 / 100, now = Date.now();
    this.#backdrop(HOME);
    const pick = ui.place;
    const hexes = allHexes().sort((a, b) => a.r - b.r);
    for (const h of hexes) { const b = pick && S.buildings.find((o) => o.q === h.q && o.r === h.r); this.#hex(h, HOME, pick ? (b ? (b.id === pick.id ? '#b9924c' : '#7a4238') : '#75835a') : null); }
    const list = S.buildings.map((b) => ({ y: hexPos(b.q, b.r).y, b }));
    const guard = new Set(S.buildings.map((b) => b.guard));
    const shown = S.dragons.filter((d) => !guard.has(d.id)).slice(-14);
    for (const id of this.actors.keys()) if (!shown.some((d) => d.id === id)) this.actors.delete(id);
    for (const d of shown) {
      let a = this.actors.get(d.id);
      if (!a) this.actors.set(d.id, a = { x: Math.random() * 8 - 4, y: Math.random() * 8 - 4, wait: Math.random() * 4, dir: 1 });
      if (!calm) {
        if (a.wait > 0) { a.wait -= dt; if (a.wait <= 0) { const h = hexes[Math.floor(Math.random() * hexes.length)], p = hexPos(h.q, h.r); a.tx = p.x; a.ty = p.y + .55; } }
        else { const dx = a.tx - a.x, dy = a.ty - a.y, m = Math.hypot(dx, dy); if (m < .1) a.wait = 2 + Math.random() * 6; else { a.dir = dx > 0 ? 1 : -1; const v = Math.min(m, dt * 1.3) / m; a.x += dx * v; a.y += dy * v; } }
      }
      list.push({ y: a.y, a, d });
    }
    list.sort((p, q) => p.y - q.y);
    for (const o of list) {
      if (o.d) { const [x, y] = this.toScreen(o.a.x, o.a.y), up = o.a.wait > 0 ? 0 : z * .5; this.#shadow(x, y, z * .4); this.#sprite(o.d.sp, x, y - up, k * .68, o.a.dir, { fly: !!up, pearl: o.d.pearl }, o.d.id); continue; }
      const b = o.b, p = hexPos(b.q, b.r), [x, y] = this.toScreen(p.x, p.y), g = b.guard && S.dragons.find((d) => d.id === b.guard);
      this.#shadow(x, y + z * .08, z * .62);
      ctx.save(); ctx.translate(x, y + z * .12); ctx.scale(k * 1.12, k * 1.12); if (b.until) ctx.globalAlpha = .55; drawBuilding(ctx, b.type, b.lv, this.t + b.id, { guard: g }); ctx.restore(); if (b.type === 'coeur') this.#flag(p, S.skin);
      if (b.until) { this.#bar(x, y - z * 1.15, z * .9, 1 - (b.until - now) / b.total, '#c79a4b'); this.label(fmt(b.until - now), x, y - z * 1.25, '#fff', 13); }
    }
    // Bulles d'état au-dessus des bâtiments
    for (const b of S.buildings) {
      const p = hexPos(b.q, b.r), [x, y] = this.toScreen(p.x, p.y - 1.75); let el = null, col = '#a87a2e';
      if (b.type === 'puits' && b.pend >= 20) el = 'gem';
      else if (b.type === 'nid') { const m = Object.entries(S.pend).sort((q, w) => w[1] - q[1])[0]; if (m[1] >= 4) { el = m[0]; col = ELEMENTS[el].c; } }
      else if (b.type === 'couvoir' && S.eggs.some((e) => e.until <= now)) { el = '!'; col = '#8f2f22'; }
      if (!el || b.until || pick) continue;
      const yy = y + (calm ? 0 : Math.sin(this.t * 3 + b.id) * 3); ctx.fillStyle = col; ctx.strokeStyle = '#d9c39a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, yy, 14, 0, TAU); ctx.fill(); ctx.stroke();
      if (el === 'gem') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, yy - 8); ctx.lineTo(x + 6, yy - 1); ctx.lineTo(x, yy + 8); ctx.lineTo(x - 6, yy - 1); ctx.fill(); } else if (el === '!') this.label('!', x, yy + 6, '#fff', 18); else icon(ctx, el, x, yy, 17);
    }
    this.#mood(HOME); this.#effects(dt); ctx.restore();
  }

  battle(B, dt, ui) {
    this.#begin(dt); const { ctx, cam: { z } } = this, k = z * 1.5 / 100;
    const P = PAL[B.biome || B.skin?.th] || PAL.cendre; this.#backdrop(P);
    for (const h of allHexes().sort((a, b) => a.r - b.r)) this.#hex(h, P);
    if (B.player === 'att' && B.army.some((a) => !a.used)) { // zone interdite au déploiement
      ctx.fillStyle = 'rgba(200,50,30,.17)'; ctx.beginPath(); for (const e of B.ents) if (e.building && e.hp > 0) { const [x, y] = this.toScreen(e.x, e.y); ctx.moveTo(x + 1.9 * z, y); ctx.ellipse(x, y, 1.9 * z, 1.9 * z * FLAT, 0, 0, TAU); } ctx.fill('nonzero');
    }
    for (const e of [...B.ents].sort((a, b) => a.y - b.y)) {
      const [x, y] = this.toScreen(e.x, e.y); e.flash = Math.max(0, (e.flash || 0) - dt * 5);
      if (e.building) {
        this.#shadow(x, y + z * .08, z * .62);
        if (e.hp > 0 && B.shielded(e)) { ctx.fillStyle = 'rgba(143,227,214,.3)'; ctx.strokeStyle = 'rgba(230,255,250,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y - z * .3, z * .82, z * .8, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
        const boss = e.type === 'boss';
        ctx.save(); ctx.translate(x + (e.flash && !calm ? Math.sin(this.t * 70) * 2 : 0), y + z * .12); ctx.scale(k * 1.12, k * 1.12); if (boss && e.hp > 0) drawPlinth(ctx, this.t, ELEMENTS[e.els[0]].c); else drawBuilding(ctx, e.type, e.lv, this.t + e.id, { ruin: e.hp <= 0, guard: e.guard }); ctx.restore();
        if (boss && e.hp > 0) this.#sprite(e.guard.sp, x, y - z * .12, k * 1.75, 1, { hurt: e.flash * .4 }, e.id);
        if (e.type === 'coeur' && B.skin && e.hp > 0) this.#flag(e, B.skin);
      } else if (e.hp > 0) {
        this.#shadow(x, y, z * .36);
        this.#sprite(e.d.sp, x, y - z * .55, k * .74, e.dir, { fly: true, pearl: e.d.pearl, hurt: e.flash * .6 }, e.id);
      } else continue;
      if (e.hp <= 0) continue;
      const top = y - z * (e.building ? (e.type === 'boss' ? 3.3 : e.type === 'perchoir' ? 2 : 1.3) : 1.6);
      if (e.type === 'boss') { this.label(e.name, x, top - 8, '#e8c98a', 15); if (e.stun > 0) this.label('Étourdi', x, top - 28, '#bdf0ff', 13); }
      if (e.type === 'boss' || e.hp < e.max || e.shield > 0) this.#bar(x, top, z * (e.type === 'boss' ? 2.6 : .8), e.hp / e.max, e.side === B.player ? '#8fae5c' : '#b5432f', e.shield / e.max);
      let n = 0; const tag = (c, on) => { if (!on) return; ctx.fillStyle = c; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x - z * .3 + n++ * 11, top - 8, 4.5, 0, TAU); ctx.fill(); ctx.stroke(); };
      tag('#bdf0ff', e.stun > 0); tag('#ff7a1f', e.burnT > 0); tag('#ff9db0', e.vuln > 0); tag('#f2ee5a', e.haste > 0);
      if (e.markT > 0) { icon(ctx, e.mark, x + z * .34, top - 7, 16, INK); icon(ctx, e.mark, x + z * .34, top - 7, 12, ELEMENTS[e.mark].c); }
    }
    this.#mood(P); this.#effects(dt);
    if (ui.aim) { const [x, y] = ui.aim, R = REACTIONS[ui.pair]; if (R) { ctx.strokeStyle = R.c; ctx.lineWidth = 4; ctx.setLineDash([8, 7]); ctx.beginPath(); ctx.ellipse(x, y, R.r * 1.35 * z, R.r * 1.35 * z * FLAT, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } }
    ctx.restore();
  }
  #begin(dt) { const { ctx, r } = this; this.t += dt; ctx.setTransform(r, 0, 0, r, 0, 0); ctx.save(); if (this.shake > 0 && !calm) { this.shake -= dt; ctx.translate((Math.random() - .5) * this.shake * 24, (Math.random() - .5) * this.shake * 24); } }
  #sprite(sp, x, y, s, dir, o, seed) { const c = this.ctx; c.save(); c.translate(x, y); c.scale(s * dir, s); drawDragon(c, sp, this.t + seed * .7, o); c.restore(); }

  absorb(B) {
    for (const v of B.events) {
      if (v.k === 'shot') { v.to.flash = 1; this.fx.push({ k: 'shot', x: v.from.x, y: v.from.y, h: v.from.building ? 1.3 : .8, to: { x: v.to.x, y: v.to.y }, c: ELEMENTS[v.el].c, l: ELEMENTS[v.el].l, a: 0, d: .22 }); }
      else if (v.k === 'react') { const R = REACTIONS[v.id]; this.fx.push({ k: 'ring', x: v.x, y: v.y, r: v.r, c: R.c, a: 0, d: v.big ? .9 : .5, els: v.id, big: v.big }); if (v.big || this.fx.filter((f) => f.k === 'txt').length < 4) this.fx.push({ k: 'txt', x: v.x, y: v.y - 1.4, txt: R.name, c: R.c, a: 0, d: v.big ? 1.5 : .85, big: v.big }); if (v.big) this.shake = .4; }
      else if (v.k === 'die') { this.fx.push({ k: 'ring', x: v.x, y: v.y, r: v.b ? 1.6 : 1, c: '#fff', a: 0, d: .45, els: '' }); if (v.type === 'coeur' || v.type === 'boss') this.shake = .6; else if (v.b) this.shake = Math.max(this.shake, .18); }
      else if (v.k === 'warn') this.fx.push({ k: 'warn', x: v.x, y: v.y, r: 2.4, src: v.src, a: 0, d: v.t });
      else if (v.k === 'break') { this.fx = this.fx.filter((f) => f.k !== 'warn'); this.fx.push({ k: 'txt', x: v.x, y: v.y - 2.4, txt: 'Attaque brisée', c: '#bdf0ff', a: 0, d: 1.4, big: true }); }
      else if (v.k === 'deploy') this.fx.push({ k: 'ring', x: v.x, y: v.y, r: 1, c: '#fff6c2', a: 0, d: .4, els: '' });
    }
    B.events.length = 0;
  }
  pop(txt, sx, sy, c = '#ffd45e') { const p = this.toWorld(sx, sy); this.fx.push({ k: 'txt', x: p.x, y: p.y, txt, c, a: 0, d: 1.2 }); }
  #effects(dt) {
    const { ctx, cam: { z } } = this;
    this.fx = this.fx.filter((f) => (f.a += dt) < f.d);
    for (const f of this.fx) {
      const u = f.a / f.d, [x, y] = this.toScreen(f.x, f.y);
      if (f.k === 'shot') { const [tx, ty] = this.toScreen(f.to.x, f.to.y), sy = y - f.h * z * .8, px = x + (tx - x) * u, py = sy + (ty - z * .4 - sy) * u; ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(px, py, z * .15, 0, TAU); ctx.fill(); ctx.fillStyle = f.l; ctx.beginPath(); ctx.arc(px, py, z * .08, 0, TAU); ctx.fill(); }
      else if (f.k === 'warn') { // cercle qui se remplit : l'impact tombe quand il est plein
        if (f.src.hp <= 0) { f.a = f.d; continue; } const R = f.r * z; ctx.fillStyle = 'rgba(200,40,24,.22)'; ctx.strokeStyle = '#ff6a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, R, R * FLAT, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,90,50,.38)'; ctx.beginPath(); ctx.ellipse(x, y, R * u, R * FLAT * u, 0, 0, TAU); ctx.fill();
      }
      else if (f.k === 'ring') {
        const e = 1 - (1 - u) ** 3, R = f.r * z * e; ctx.globalAlpha = (1 - u) * .42; ctx.fillStyle = f.c; ctx.beginPath(); ctx.ellipse(x, y, R, R * FLAT, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1 - u; ctx.strokeStyle = f.c; ctx.lineWidth = f.big ? 7 : 3; ctx.stroke();
        for (let i = 0; i < (f.els ? (f.big ? 16 : 7) : 5); i++) { const a = i * 2.4, el = f.els && f.els[i % f.els.length]; ctx.fillStyle = el ? (i % 3 ? ELEMENTS[el].c : ELEMENTS[el].l) : f.c; ctx.beginPath(); ctx.arc(x + Math.cos(a) * R * .85, y + Math.sin(a) * R * .55 - Math.sin(u * Math.PI) * z * .7, z * .11 * (1 - u * .6), 0, TAU); ctx.fill(); }
        ctx.globalAlpha = 1;
      } else { ctx.globalAlpha = Math.min(1, (1 - u) * 2.5); this.label(f.txt, x, y - u * 26, mix(f.c.length === 4 ? '#ffffff' : f.c, '#ffffff', .3), f.big ? 28 : 14); ctx.globalAlpha = 1; }
    }
  }
}
export const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1e3)); return s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)}` : s >= 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}` : `${s} s`; };
export const speciesName = (id) => SPECIES[id].name;
