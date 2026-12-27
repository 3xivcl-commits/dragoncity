// Rendu du monde : caméra, lac, colonnes, bâtiments, dragons et effets.
import { allHexes, hexPos, REACTIONS, ELEMENTS, SPECIES, GRID_R } from './data.js';
import { drawDragon } from './dragons.js';
import { drawBuilding, icon, INK, mix } from './art.js';

const FLAT = .62, TAU = Math.PI * 2;
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HOME = { sky: ['#ffb08a', '#ffd9a0'], far: '#b9718c', near: '#8c4f78', water: ['#5cc7c4', '#1f7f97'], tops: ['#a9bf5a', '#9bb552', '#b7c766'], side: '#6b4a63' };
const RAID = { sky: ['#8d4a86', '#ff9a7a'], far: '#6d3a6c', near: '#4b2653', water: ['#ff9c5a', '#cf3f4a'], tops: ['#c4a08c', '#b8937f', '#cfae98'], side: '#4a2c4c' };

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
    const { ctx, W, H, cam } = this, hor = Math.min(H * .34, Math.max(40, this.toScreen(0, -10.6)[1]));
    let g = ctx.createLinearGradient(0, 0, 0, hor); g.addColorStop(0, P.sky[0]); g.addColorStop(1, P.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, hor + 2);
    for (const [col, amp, seed, par] of [[P.far, 92, 2, 6], [P.near, 58, 9, 14]]) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, hor + 2);
      for (let i = 0; i <= 26; i++) { const x = (i / 26) * W, u = i + seed + cam.x * par / 60, e = Math.abs(i / 13 - 1); ctx.lineTo(x, hor - amp * (.35 + e * .6 + .22 * Math.sin(u * 1.7) + .13 * Math.sin(u * 4.1))); }
      ctx.lineTo(W, hor + 2); ctx.fill();
    }
    g = ctx.createLinearGradient(0, hor, 0, H); g.addColorStop(0, P.water[0]); g.addColorStop(1, P.water[1]); ctx.fillStyle = g; ctx.fillRect(0, hor, W, H - hor);
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i < 46; i++) { const u = (i * 137.5) % 360 / 360, v = (i * 61.8) % 100 / 100, y = hor + 12 + v * v * (H - hor), x = ((u * W * 1.2 - cam.x * cam.z * .6 + Math.sin(this.t * .5 + i) * 10) % W + W) % W, w = 8 + v * 26; ctx.moveTo(x - w, y); ctx.lineTo(x + w, y); }
    ctx.stroke();
  }
  #hex(h, P, hl) {
    const { ctx, cam: { z } } = this, p = hexPos(h.q, h.r), [x, y] = this.toScreen(p.x, p.y), R = z * .985, dep = z * (.42 + ((h.q * 7 + h.r * 13) & 3) * .05);
    const pt = [0, 1, 2, 3, 4, 5].map((i) => { const a = i * TAU / 6 + TAU / 12; return [x + Math.cos(a) * R, y + Math.sin(a) * R * FLAT]; });
    ctx.fillStyle = P.side; ctx.beginPath(); ctx.moveTo(...pt[5]); ctx.lineTo(pt[5][0], pt[5][1] + dep); for (const i of [0, 1, 2]) ctx.lineTo(pt[i][0], pt[i][1] + dep); ctx.lineTo(pt[3][0], pt[3][1] + dep); ctx.lineTo(...pt[3]); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.moveTo(...pt[0]); ctx.lineTo(...pt[1]); ctx.lineTo(pt[1][0], pt[1][1] + dep); ctx.lineTo(pt[0][0], pt[0][1] + dep); ctx.fill();
    ctx.fillStyle = hl || P.tops[(h.q * 5 + h.r * 3 + 60) % 3]; ctx.strokeStyle = 'rgba(42,20,51,.28)'; ctx.lineWidth = 1.5; ctx.beginPath(); pt.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.closePath(); ctx.fill(); ctx.stroke();
    const n = (h.q * 31 + h.r * 17 + 200) % 7; // petites touffes
    if (!hl && n < 3) { ctx.strokeStyle = 'rgba(42,60,30,.35)'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 3; i++) { const gx = x + (n - 1) * z * .35 + i * z * .07, gy = y + z * .25; ctx.moveTo(gx, gy); ctx.lineTo(gx + (i - 1) * 2, gy - z * .12); } ctx.stroke(); }
  }
  #shadow(x, y, r) { this.ctx.fillStyle = 'rgba(42,20,51,.24)'; this.ctx.beginPath(); this.ctx.ellipse(x, y, r, r * .36, 0, 0, TAU); this.ctx.fill(); }
  #bar(x, y, w, k, col, sh = 0) { const c = this.ctx; c.fillStyle = INK; c.beginPath(); c.roundRect(x - w / 2 - 2, y - 2, w + 4, 9, 4); c.fill(); c.fillStyle = col; c.fillRect(x - w / 2, y, w * Math.max(0, k), 5); if (sh > 0) { c.fillStyle = '#fff3b0'; c.fillRect(x - w / 2, y, w * Math.min(1, sh), 2); } }
  label(txt, x, y, col = '#fff', size = 14) { const c = this.ctx; c.font = `700 ${size}px Fredoka, "Trebuchet MS", sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 4; c.strokeText(txt, x, y); c.fillStyle = col; c.fillText(txt, x, y); }

  home(S, dt, ui) {
    this.#begin(dt); const { ctx, cam: { z } } = this, k = z * 1.5 / 100, now = Date.now();
    this.#backdrop(HOME);
    const pick = ui.place;
    const hexes = allHexes().sort((a, b) => a.r - b.r);
    for (const h of hexes) { const b = pick && S.buildings.find((o) => o.q === h.q && o.r === h.r); this.#hex(h, HOME, pick ? (b ? (b.id === pick.id ? '#ffd45e' : '#d98f7a') : '#c9efb0') : null); }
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
      ctx.save(); ctx.translate(x, y + z * .12); ctx.scale(k * 1.12, k * 1.12); if (b.until) ctx.globalAlpha = .55; drawBuilding(ctx, b.type, b.lv, this.t + b.id, { guard: g }); ctx.restore();
      if (b.until) { this.#bar(x, y - z * 1.15, z * .9, 1 - (b.until - now) / b.total, '#ffc648'); this.label(fmt(b.until - now), x, y - z * 1.25, '#fff', 13); }
    }
    // Bulles d'état au-dessus des bâtiments
    for (const b of S.buildings) {
      const p = hexPos(b.q, b.r), [x, y] = this.toScreen(p.x, p.y - 1.75); let el = null, col = '#ffb81f';
      if (b.type === 'puits' && b.pend >= 20) el = 'gem';
      else if (b.type === 'nid') { const m = Object.entries(S.pend).sort((q, w) => w[1] - q[1])[0]; if (m[1] >= 4) { el = m[0]; col = ELEMENTS[el].c; } }
      else if (b.type === 'couvoir' && S.eggs.some((e) => e.until <= now)) { el = '!'; col = '#ff5a6e'; }
      if (!el || b.until || pick) continue;
      const yy = y + (calm ? 0 : Math.sin(this.t * 3 + b.id) * 3); ctx.fillStyle = col; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, yy, 15, 0, TAU); ctx.fill(); ctx.stroke();
      if (el === 'gem') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, yy - 8); ctx.lineTo(x + 6, yy - 1); ctx.lineTo(x, yy + 8); ctx.lineTo(x - 6, yy - 1); ctx.fill(); } else if (el === '!') this.label('!', x, yy + 6, '#fff', 18); else icon(ctx, el, x, yy, 17);
    }
    this.#effects(dt); ctx.restore();
  }

  battle(B, dt, ui) {
    this.#begin(dt); const { ctx, cam: { z } } = this, k = z * 1.5 / 100;
    const P = B.player === 'def' ? HOME : RAID; this.#backdrop(P);
    for (const h of allHexes().sort((a, b) => a.r - b.r)) this.#hex(h, P);
    if (B.player === 'att' && B.army.some((a) => !a.used)) { // zone interdite au déploiement
      ctx.fillStyle = 'rgba(255,60,80,.16)'; ctx.beginPath(); for (const e of B.ents) if (e.building && e.hp > 0) { const [x, y] = this.toScreen(e.x, e.y); ctx.moveTo(x + 1.9 * z, y); ctx.ellipse(x, y, 1.9 * z, 1.9 * z * FLAT, 0, 0, TAU); } ctx.fill('nonzero');
    }
    for (const e of [...B.ents].sort((a, b) => a.y - b.y)) {
      const [x, y] = this.toScreen(e.x, e.y); e.flash = Math.max(0, (e.flash || 0) - dt * 5);
      if (e.building) {
        this.#shadow(x, y + z * .08, z * .62);
        if (e.hp > 0 && B.shielded(e)) { ctx.fillStyle = 'rgba(143,227,214,.3)'; ctx.strokeStyle = 'rgba(230,255,250,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y - z * .3, z * .82, z * .8, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
        ctx.save(); ctx.translate(x + (e.flash && !calm ? Math.sin(this.t * 70) * 2 : 0), y + z * .12); ctx.scale(k * 1.12, k * 1.12); drawBuilding(ctx, e.type, e.lv, this.t + e.id, { ruin: e.hp <= 0, guard: e.guard }); ctx.restore();
      } else if (e.hp > 0) {
        this.#shadow(x, y, z * .36);
        this.#sprite(e.d.sp, x, y - z * .55, k * .74, e.dir, { fly: true, pearl: e.d.pearl, hurt: e.flash * .6 }, e.id);
      } else continue;
      if (e.hp <= 0) continue;
      const top = y - z * (e.building ? (e.type === 'perchoir' ? 2 : 1.3) : 1.6);
      if (e.hp < e.max || e.shield > 0) this.#bar(x, top, z * .8, e.hp / e.max, e.side === B.player ? '#7ddc5a' : '#ff5a6e', e.shield / e.max);
      let n = 0; const tag = (c, on) => { if (!on) return; ctx.fillStyle = c; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x - z * .3 + n++ * 11, top - 8, 4.5, 0, TAU); ctx.fill(); ctx.stroke(); };
      tag('#bdf0ff', e.stun > 0); tag('#ff7a1f', e.burnT > 0); tag('#ff9db0', e.vuln > 0); tag('#f2ee5a', e.haste > 0);
      if (e.markT > 0) { icon(ctx, e.mark, x + z * .34, top - 7, 16, INK); icon(ctx, e.mark, x + z * .34, top - 7, 12, ELEMENTS[e.mark].c); }
    }
    this.#effects(dt);
    if (ui.aim) { const [x, y] = ui.aim, R = REACTIONS[ui.pair]; if (R) { ctx.strokeStyle = R.c; ctx.lineWidth = 4; ctx.setLineDash([8, 7]); ctx.beginPath(); ctx.ellipse(x, y, R.r * 1.35 * z, R.r * 1.35 * z * FLAT, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } }
    ctx.restore();
  }
  #begin(dt) { const { ctx, r } = this; this.t += dt; ctx.setTransform(r, 0, 0, r, 0, 0); ctx.save(); if (this.shake > 0 && !calm) { this.shake -= dt; ctx.translate((Math.random() - .5) * this.shake * 24, (Math.random() - .5) * this.shake * 24); } }
  #sprite(sp, x, y, s, dir, o, seed) { const c = this.ctx; c.save(); c.translate(x, y); c.scale(s * dir, s); drawDragon(c, sp, this.t + seed * .7, o); c.restore(); }

  absorb(B) {
    for (const v of B.events) {
      if (v.k === 'shot') { v.to.flash = 1; this.fx.push({ k: 'shot', x: v.from.x, y: v.from.y, h: v.from.building ? 1.3 : .8, to: { x: v.to.x, y: v.to.y }, c: ELEMENTS[v.el].c, l: ELEMENTS[v.el].l, a: 0, d: .22 }); }
      else if (v.k === 'react') { const R = REACTIONS[v.id]; this.fx.push({ k: 'ring', x: v.x, y: v.y, r: v.r, c: R.c, a: 0, d: v.big ? .9 : .5, els: v.id, big: v.big }); if (v.big || this.fx.filter((f) => f.k === 'txt').length < 4) this.fx.push({ k: 'txt', x: v.x, y: v.y - 1.4, txt: R.name, c: R.c, a: 0, d: v.big ? 1.5 : .85, big: v.big }); if (v.big) this.shake = .4; }
      else if (v.k === 'die') { this.fx.push({ k: 'ring', x: v.x, y: v.y, r: v.b ? 1.6 : 1, c: '#fff', a: 0, d: .45, els: '' }); if (v.type === 'coeur') this.shake = .6; else if (v.b) this.shake = Math.max(this.shake, .18); }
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
