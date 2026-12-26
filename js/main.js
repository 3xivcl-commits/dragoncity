// Boucle de jeu, gestes et passage entre le village et les combats.
import { ELS, ELEMENTS, SPECIES, STAGES, hexPos } from './data.js';
import * as G from './state.js';
import { newDragon } from './fusion.js';
import { Battle, enemyBase, incursion, reward } from './battle.js';
import { World } from './world.js';
import { UI } from './ui.js';
import { sfx, unlock, setMute } from './audio.js';

const hot = self.claude?.hot;
const app = {
  S: null, B: null, place: null, speed: 1, aim: null, sound: sfx,
  save() { G.save(this.S); },
  applyMute() { setMute(this.S.mute); this.save(); },
  collect() {
    const r = G.collect(this.S), got = [r.e ? `+${r.e} éclats` : '', ...Object.entries(r.ess).map(([e, v]) => `+${v} ${ELEMENTS[e].name}`)].filter(Boolean);
    if (!got.length) return ui.no('Tes réserves sont pleines : améliore la grande jarre.');
    ui.toast(got.join(', ')); sfx('coin'); this.save(); ui.hud();
  },
  startRaid(level, team) { this.level = level; this.speed = 1; this.begin(new Battle({ base: enemyBase(level), army: team, seed: level + 1 })); ui.toast('Touche le bord de la caldeira pour lâcher tes dragons.'); },
  startDefense() {
    this.level = this.S.held; this.speed = 1;
    this.begin(new Battle({ base: G.homeBase(this.S), army: incursion(this.level, 11 + this.level * 7), player: 'def', waves: true, seed: this.level }));
    ui.toast('Tes perchoirs se battent seuls. À toi de mélanger les essences.');
  },
  begin(B) { this.B = B; world.fx = []; world.fit(true); ui.startBattle(B); },
  quit() { if (this.B) { this.B.over = true; this.B.gaveUp = true; } },
  finish() {
    const B = this.B, S = this.S; this.B = null; ui.endBattle(); world.fx = []; world.fit();
    const rw = reward(Math.min(16, this.level < 12 ? this.level : 12 + (this.level - 12) * .5)), res = { reactions: B.reactions };
    if (B.player === 'att') {
      const st = B.stars(), win = st > 0, first = win && this.level < 12 && !S.stars[this.level], k = win ? .4 + st * .2 : B.pct() * .3;
      const again = !first && this.level < 12 && win ? .6 : 1;
      res.win = win; res.stars = st; res.e = Math.round(rw.e * k * again);
      if (win) { const els = [...new Set(B.ents.filter((e) => e.guard).flatMap((e) => e.els))]; res.ess = Object.fromEntries(els.slice(0, 4).map((e) => [e, Math.round(rw.s * again)])); }
      if (this.level < 12) S.stars[this.level] = Math.max(S.stars[this.level], st); else if (win) S.rift++;
      res.title = win ? 'Raid gagné' : 'Raid repoussé'; res.txt = win ? `${STAGES[this.level]?.name || 'La faille'} est à toi.` : 'Il faut 50 % de destruction ou le Cœur. De nouvelles espèces changeront la donne.';
      if (first && STAGES[this.level].gift) { // la place est garantie : l'œuf offert s'ajoute même si le couvoir est plein
        const g = STAGES[this.level].gift, t = 6e3; S.eggs.push({ id: S.uid++, d: newDragon(g), until: Date.now() + t, total: t }); res.gift = g; res.txt += ` Tu rapportes un œuf de ${SPECIES[g].name}, une essence nouvelle à mélanger.`;
      }
    } else {
      const win = !B.coreDown() && !B.gaveUp; res.win = win; res.title = win ? 'Caldeira sauvée' : 'Le Cœur a cédé';
      res.txt = win ? 'Les assaillants se dispersent.' : 'Rien n\'est perdu, tout est déjà réparé. Installe des gardiens plus forts, ou rapproche un obélisque du Cœur.';
      if (win) { res.e = rw.e; res.ess = Object.fromEntries(ELS.filter((e) => B.ents.some((x) => x.d && x.els.includes(e))).map((e) => [e, rw.s])); S.held++; }
      S.nextInc = Date.now() + (win ? 90e3 : 20e3);
    }
    G.gain(S, res.e || 0, res.ess || {}); sfx(res.win ? 'win' : 'lose'); this.save(); ui.hud(); ui.result(res);
  },
};
const cv = document.getElementById('world'), world = new World(cv), ui = new UI(app);

// ---------- Gestes : toucher, glisser, pincer, molette ----------
const ptr = new Map(); let moved = 0, pinch = 0;
cv.addEventListener('pointerdown', (e) => { unlock(); try { cv.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ } if (!ptr.size) moved = 0; ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
cv.addEventListener('pointermove', (e) => {
  if (app.B && ui.armed(app.B)) app.aim = [e.clientX, e.clientY];
  const p = ptr.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.hypot(dx, dy); ptr.set(e.pointerId, [e.clientX, e.clientY]);
  const z = world.cam.z;
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) world.cam.z *= d / pinch; pinch = d; moved = 99; }
  else if (moved > 9) { world.cam.x -= dx / z; world.cam.y -= dy / z; }
  world.clamp();
});
const up = (e) => { const had = ptr.delete(e.pointerId); pinch = 0; if (had && e.type === 'pointerup' && moved <= 9 && !ptr.size) tap(e.clientX, e.clientY); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', (e) => { e.preventDefault(); world.cam.z *= Math.exp(-e.deltaY * .0012); world.clamp(); }, { passive: false });
addEventListener('pointerdown', unlock, { capture: true });
addEventListener('resize', () => { world.resize(); world.fit(!!app.B); });

function tap(x, y) {
  const S = app.S;
  if (app.B) {
    const B = app.B, p = world.toWorld(x, y);
    if (ui.armed(B)) { if (B.cast(...ui.pair, p.x, p.y)) { sfx('cast'); navigator.vibrate?.(50); ui.pair = []; app.aim = null; } return; }
    if (B.player === 'att' && B.army.some((a) => !a.used)) { if (B.deploy(ui.sel, p.x, p.y)) sfx('build'); else ui.no('Trop près : pose tes dragons hors de la zone rouge.'); }
    return;
  }
  const h = world.hexAt(x, y);
  if (app.place) {
    if (!h) return;
    const pl = app.place, r = pl.type ? G.build(S, pl.type, h.q, h.r) : G.move(S, S.buildings.find((b) => b.id === pl.id), h.q, h.r);
    if (r.err) return ui.no(r.err);
    app.place = null; sfx('build'); app.save(); return ui.hud();
  }
  // Les bâtiments dépassent de leur colonne : on teste d'abord leur volume.
  const hit = [...S.buildings].sort((a, b) => b.r - a.r).find((b) => { const p = hexPos(b.q, b.r), [sx, sy] = world.toScreen(p.x, p.y), z = world.cam.z; return Math.abs(x - sx) < z * .62 && y < sy + z * .45 && y > sy - z * 1.15; });
  if (!hit) return ui.close();
  sfx('tap');
  if (hit.type === 'couvoir' && S.eggs.some((e) => e.until <= Date.now())) return ui.open('fusion');
  if ((hit.type === 'puits' && hit.pend >= 20) || (hit.type === 'nid' && ELS.some((e) => S.pend[e] >= 4))) return app.collect();
  ui.open('building', hit.id);
}

// ---------- Boucle ----------
let last = 0, sec = 0, acc = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (ts - last) / 1e3 || 0); last = ts;
  if (app.B) {
    acc += dt * app.speed; while (acc >= 1 / 30) { app.B.step(1 / 30); acc -= 1 / 30; }
    if (app.B.events.some((e) => e.k === 'react' && !e.big)) sfx('react');
    world.absorb(app.B); app.pair = ui.pairKey(); if (!ui.armed(app.B)) app.aim = null;
    world.battle(app.B, dt, app); ui.battle(app.B);
    if (app.B.over) app.finish();
  } else world.home(app.S, dt, app);
  ui.live(ts / 1e3);
  if (ts - sec > 1000) { sec = ts; for (const b of G.tick(app.S)) { ui.toast('Travaux terminés.'); sfx('build'); if (ui.view) ui.draw(); } ui.second(); if (Math.floor(ts / 1e3) % 5 === 0) app.save(); }
}
addEventListener('visibilitychange', () => { if (document.hidden && app.S) app.save(); });

function start(data) {
  const kept = G.load() || (data?.S?.v === 1 ? data.S : null), S = app.S = kept || G.fresh();
  const before = S.eclats, away = Date.now() - S.last; G.tick(S); setMute(S.mute); world.fit(); ui.hud();
  if (!S.fusions) ui.welcome(); else if (away > 6e4 && before >= 0) ui.toast('Bon retour ! Tes puits et tes nids ont travaillé.');
  requestAnimationFrame(frame);
}
hot?.snapshot?.(() => ({ S: app.S }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
