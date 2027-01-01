// Boucle de jeu, gestes et passage entre le village et les combats.
import { ELS, ELEMENTS, SPECIES, OBSTACLES } from './data.js';
import { STAGES, RAIDS, TRIALS, EDGE, biomeOf } from './content.js';
import * as G from './state.js';
import { newDragon } from './fusion.js';
import { PLANS, planOf } from './plans.js';
import { Battle, TPS, GAUGE, raidSetup, trialSetup, relicDrop, incursion, reward } from './battle.js';
import { net, api, connect, join, refresh } from './net.js';
import { encodeDuel, coreLv } from './rules.js';
import { World } from './world.js';
import { loaded, artOf, viewsOf } from './dragons.js';
import { imageOf } from './art.js';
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
  // ---------- Vrais joueurs ----------
  async sync(force) {
    if (!net.token) return; const S = this.S, body = { base: G.homeBase(S), eclats: Math.floor(S.eclats), skin: S.skin }, k = JSON.stringify([body.base, S.skin]) + Math.floor(S.eclats / 250);
    if (k === this.sent && !force) return;
    await api('PUT', 'base', body); this.sent = k;
  },
  async pull(rivals) {
    if (this.S.pendingRaid) await this.settle();
    if (!net.token) return; await refresh(rivals);
    const S = this.S, fresh = net.me.log.filter((l) => l.n > (S.lastSeen || 0)), lost = fresh.reduce((p, l) => p + l.lost, 0);
    if (fresh.length) { // chaque attaque subie n'est déduite qu'une fois
      S.lastSeen = Math.max(...fresh.map((l) => l.n)); S.eclats = Math.max(0, S.eclats - lost); this.save(); ui.hud();
      ui.toast(`${fresh.length} attaque${fresh.length > 1 ? 's' : ''} pendant ton absence${lost ? `, ${lost} éclats perdus` : ', rien de perdu'}.`);
    }
  },
  async enlist(name) { await join(name); this.S.name = name; this.S.lastSeen = 0; this.sent = null; this.save(); await this.sync(true); await this.pull(true); },
  async attack(target) {
    await this.settle(); const team = ui.team(); await this.sync(); const r = await api('POST', 'attack', { target, army: team });
    this.speed = 1; this.pvp = { kind: 'online', id: r.id, name: r.name }; ui.close(); this.begin(new Battle(r)); ui.toast(`À l'assaut de la caldeira de ${r.name} !`);
  },
  duel(d) { this.speed = 1; this.pvp = { kind: 'code', uid: d.uid, name: d.name, core: coreLv(d.base) }; ui.close(); this.begin(new Battle({ base: d.base, skin: d.skin, army: ui.team(), seed: 1 })); ui.toast(`Duel contre ${d.name} !`); },
  myCode(name) { const S = this.S; S.name = name; S.duelId ||= Array.from(crypto.getRandomValues(new Uint8Array(9)), (x) => x.toString(16).padStart(2, '0')).join(''); this.save(); return encodeDuel({ uid: S.duelId, name, base: G.homeBase(S), skin: S.skin }); },
  async watch(id) { const r = await api('GET', 'replay?id=' + encodeURIComponent(id)); this.speed = 1; this.pvp = { kind: 'film', name: r.name }; ui.close(); this.begin(new Battle({ ...r, script: r.log, endTick: r.ticks })); ui.toast(`Ralenti de l'attaque de ${r.name}.`); },
  /** Envoie le combat au serveur, qui le rejoue. Gardé en mémoire tant qu'il n'a pas répondu. */
  async settle() {
    const S = this.S, p = S.pendingRaid; if (!p) return null;
    let r; try { r = await api('POST', 'finish', p); } catch (e) { if (e.code >= 400 && e.code < 500 && e.code !== 429) { delete S.pendingRaid; this.save(); } throw e; }
    if (S.pendingRaid === p) { delete S.pendingRaid; G.gain(S, r.loot); this.save(); ui.hud(); } return r;
  },
  async finishPvp(B, P) {
    const S = this.S;
    if (P.kind === 'film') return ui.open('pvp');
    const st = B.stars(), win = st > 0, res = { win, stars: st, reactions: B.reactions, title: win ? 'Victoire !' : 'Attaque repoussée' };
    if (P.kind === 'code') {
      const day = new Date().toDateString(), again = S.duels?.[P.uid] === day, self = P.uid === S.duelId;
      res.txt = `Tu as détruit ${Math.floor(B.pct() * 100)} % de la caldeira de ${P.name}.`;
      if (win && self) res.txt += ' C\'est ta propre base : bon entraînement, sans butin.'; else if (win && again) res.txt += ' Butin déjà gagné contre ce joueur aujourd\'hui.';
      else if (win) { S.duels = { ...S.duels, [P.uid]: day }; G.bump(S, 'duel'); res.e = Math.round(reward(P.core).e * (.4 + st * .2)); G.gain(S, res.e); }
      sfx(win ? 'win' : 'lose'); this.save(); ui.hud(); return ui.result(res);
    }
    S.pendingRaid = { id: P.id, log: B.log, ticks: B.tick }; this.save(); ui.waiting('Le serveur vérifie ton combat…');
    try {
      const r = await this.settle(); Object.assign(res, { stars: r.stars, win: r.stars > 0, e: r.loot, title: r.stars ? 'Victoire !' : 'Attaque repoussée', txt: `${P.name} : ${Math.floor(r.pct * 100)} % détruits. Trophées ${r.trophies >= 0 ? '+' : ''}${r.trophies}, total ${r.total}.` });
      if (r.stars) { G.bump(S, 'duel'); this.save(); } net.rivals = null; if (net.me) net.me.trophies = r.total;
    } catch (e) { res.title = 'Résultat en attente'; res.stars = null; res.win = true; res.txt = S.pendingRaid ? 'Le serveur ne répond pas. Ton combat est gardé et sera renvoyé tout seul.' : e.message; }
    sfx(res.win ? 'win' : 'lose'); ui.result(res);
  },
  startRaid(level, team, edge = 0) { this.level = level; this.speed = 1; const o = raidSetup(level), B = new Battle({ ...o, force: o.force * EDGE[edge], army: team }); if (edge) B.gauge = GAUGE; this.begin(B); const R = STAGES[level]?.rule; if (R) for (const t of ui.ruleOf('c' + level).filter((t) => !t.startsWith('Les légendes')).slice(0, 2).reverse()) ui.toast(t); if (!R || STAGES[level].boss) ui.toast(STAGES[level]?.boss ? 'Le boss prépare ses coups au sol : étourdis-le pour les annuler.' : PLANS[planOf(level)] ? `${PLANS[planOf(level)].name}. ${PLANS[planOf(level)].tip}` : 'Touche le bord de la caldeira pour lâcher tes dragons.'); },
  startTrial(i, team) { const o = i === 'jour' ? G.dayTrial(this.S) : null; this.trial = i; this.speed = 1; this.begin(new Battle({ ...(o ? trialSetup(o.i, { L: o.L, biome: o.biome }) : trialSetup(i)), army: team })); ui.toast(ui.ruleOf(i)[0]); },
  finishTrial(B, i) {
    const S = this.S, st = B.stars(), r = G.endTrial(S, i, st), name = i === 'jour' ? 'Épreuve du jour' : TRIALS[i].name; G.bump(S, 'react', B.reactions); G.bump(S, 'cast', B.casts);
    sfx(st ? 'win' : 'lose'); this.save(); ui.hud(); ui.result({ win: st > 0, stars: st, e: r.e, relic: r.relic, gift: r.egg, reactions: B.reactions, back: 'trials', title: st ? 'Épreuve réussie' : 'Épreuve échouée', txt: st ? `Tu as triomphé : ${name}.${r.egg ? ' Trois étoiles : tu gagnes un œuf rare !' : i !== 'jour' && st < 3 ? ' Reviens chercher trois étoiles pour gagner un œuf rare.' : ''}` : B.rule.seal && !B.coreDown() ? 'Il fallait faire tomber le Cœur. Garde ta résonance pour briser le sceau : elle compte triple.' : 'Relis la règle, puis change la composition de ton escouade.' });
  },
  startDefense() {
    this.level = this.S.held; this.speed = 1;
    this.begin(new Battle({ base: G.homeBase(this.S), army: incursion(this.level, 11 + this.level * 7), player: 'def', waves: true, skin: this.S.skin, seed: this.level }));
    ui.toast('Tes perchoirs se battent seuls. À toi de mélanger les essences.');
  },
  begin(B) { this.B = B; world.fx = []; world.fit(true); ui.startBattle(B); },
  quit() { if (this.B) { this.B.over = true; this.B.gaveUp = true; } },
  finish() {
    const B = this.B, S = this.S; this.B = null; ui.endBattle(); world.fx = []; world.fit();
    if (this.pvp) { const P = this.pvp; this.pvp = null; return this.finishPvp(B, P); }
    if (this.trial !== undefined) { const i = this.trial; delete this.trial; return this.finishTrial(B, i); }
    const rw = reward(this.level), res = { reactions: B.reactions }, L = this.level, camp = L < RAIDS;
    G.bump(S, 'react', B.reactions); G.bump(S, 'cast', B.casts);
    if (B.player === 'att') {
      if (!B.gaveUp) G.rollEvent(S);
      const st = B.stars(), win = st > 0, first = win && camp && !S.stars[L], boss = STAGES[L]?.boss, R = STAGES[L]?.rule, k = win ? .4 + st * .2 : B.pct() * .3;
      const again = !first && camp && win ? .6 : 1;
      res.win = win; res.stars = st; res.e = Math.round(rw.e * k * again);
      if (win) { const els = [...new Set(B.ents.filter((e) => e.guard).flatMap((e) => e.els))]; res.ess = Object.fromEntries(els.slice(0, 4).map((e) => [e, Math.round(rw.s * again)])); }
      if (win) { G.bump(S, 'raid'); if (boss) G.bump(S, 'boss'); if (camp) G.bump(S, 'star', Math.max(0, st - S.stars[L])); const luck = boss && first ? 1 : boss ? .4 : first ? .3 : camp ? .12 : .35; if (L > 2 && Math.random() < luck) { const o = relicDrop(L, Math.random, boss && first ? 1 : 0); G.addRelic(S, o); res.relic = o; } }
      if (camp) S.stars[L] = Math.max(S.stars[L], st); else if (win) S.rift++;
      res.title = win ? 'Raid gagné' : 'Raid repoussé'; res.txt = win ? boss ? `${boss[0]} est vaincu.${first ? ' Une nouvelle apparence de caldeira est à toi.' : ''}` : `${STAGES[L]?.name || 'La Faille'} est à toi.` : boss ? `${boss[0]} doit tomber pour gagner. Pose tes dragons espacés et garde un étourdissement pour ses coups au sol.` : R?.loot ? 'Il restait des jarres debout. Lâche tes dragons du côté où elles sont les plus proches.' : R?.seal ? 'Il fallait faire tomber le Cœur : garde ta résonance pour briser le sceau, elle compte triple.' : R ? 'Relis la règle et change ton escouade. Si ce raid te résiste, tu peux passer au suivant et revenir.' : 'Il faut 50 % de destruction ou le Cœur. De nouvelles espèces changeront la donne.';
      if (win && B.freed) { const sp = G.rescue(S, L); if (sp) { res.gift = sp; res.txt += ` Le ${SPECIES[sp].name} délivré te confie un œuf rare.`; } }
      if (first && STAGES[L].gift) { // la place est garantie : l'œuf offert s'ajoute même si le couvoir est plein
        const g = STAGES[L].gift, t = 6e3; S.eggs.push({ id: S.uid++, d: newDragon(g), until: Date.now() + t, total: t }); res.gift = g; res.txt += ` Tu rapportes un œuf de ${SPECIES[g].name}, une essence nouvelle à mélanger.`;
      }
    } else {
      const win = !B.coreDown() && !B.gaveUp; res.win = win; res.title = win ? 'Caldeira sauvée' : 'Le Cœur a cédé';
      res.txt = win ? 'Les assaillants se dispersent.' : 'Rien n\'est perdu, tout est déjà réparé. Installe des gardiens plus forts, élève des remparts ou rapproche un obélisque du Cœur.';
      if (win) { res.e = rw.e; res.ess = Object.fromEntries(ELS.filter((e) => B.ents.some((x) => x.d && x.els.includes(e))).map((e) => [e, rw.s])); S.held++; G.bump(S, 'defend'); }
      S.nextInc = Date.now() + (win ? 90e3 : 20e3);
    }
    G.gain(S, res.e || 0, res.ess || {}); sfx(res.win ? 'win' : 'lose'); this.save(); ui.hud(); ui.result(res);
  },
};
const cv = document.getElementById('world'), world = new World(document.getElementById('scene'), cv), ui = new UI(app);
addEventListener('art', () => ui.art());

// ---------- Gestes : toucher, glisser, pincer, molette ----------
// Un relâchement peut se perdre (geste du système, cadre, appel) : on repart de zéro dès qu'un premier doigt se pose.
const ptr = new Map(); let moved = false, from = null, grip = null;
const release = () => { ptr.clear(); grip = null; };
const hold = () => { const [a, b] = [...ptr.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])) }; };
cv.addEventListener('pointerdown', (e) => {
  unlock(); if (e.isPrimary) release();
  try { cv.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ }
  if (!ptr.size) { moved = false; from = [e.clientX, e.clientY]; }
  ptr.set(e.pointerId, [e.clientX, e.clientY]); grip = null; if (ptr.size > 1) moved = true;
});
addEventListener('pointermove', (e) => {
  if (app.B && ui.armed(app.B)) app.aim = [e.clientX, e.clientY];
  const p = ptr.get(e.pointerId); if (!p) return;
  if (e.pointerType === 'mouse' && !e.buttons) return release();
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 2) { // pincer : zoom autour du milieu des doigts, qui entraîne aussi la vue
    const h = hold(); if (grip) world.zoom(h.d / grip.d, [grip.x, grip.y], [h.x, h.y]); grip = h;
  } else if (ptr.size === 1) {
    const far = Math.hypot(e.clientX - from[0], e.clientY - from[1]) > (e.pointerType === 'mouse' ? 6 : 14); // un doigt tremble toujours un peu
    if (moved && app.place?.wall) { const o = world.edgeAt(e.clientX, e.clientY, .28); if (o && G.segAt(app.S, o) < 0) { if (!G.addSeg(app.S, o).err) { sfx('tap'); ui.hud(); } } } // un doigt trace le mur, deux doigts déplacent la vue
    else if (moved) world.pan(e.clientX - p[0], e.clientY - p[1]); else if (far) moved = true;
  }
});
const up = (e) => { const had = ptr.delete(e.pointerId); grip = null; if (had && e.type === 'pointerup' && !moved && !ptr.size) tap(e.clientX, e.clientY); };
addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', release);
cv.addEventListener('wheel', (e) => { e.preventDefault(); world.zoom(Math.exp(-e.deltaY * .0012), [e.clientX, e.clientY]); }, { passive: false });
addEventListener('pointerdown', unlock, { capture: true });
addEventListener('resize', () => { world.resize(); });

function tap(x, y) {
  const S = app.S;
  if (app.B) {
    if (app.B.script) return;
    const B = app.B, p = world.toWorld(x, y);
    if (ui.armed(B)) { if (B.cast(...ui.pair, p.x, p.y)) { sfx('cast'); navigator.vibrate?.(50); ui.pair = []; app.aim = null; } return; }
    if (B.player === 'att' && B.army.some((a) => !a.used)) { if (B.deploy(ui.sel, p.x, p.y)) sfx('build'); else ui.no('Trop près : pose tes dragons hors de la zone rouge.'); }
    return;
  }
  if (app.place?.wall) {
    const o = world.edgeAt(x, y); if (!o) return;
    if (G.segAt(S, o) >= 0) G.dropSeg(S, o); else { const r = G.addSeg(S, o); if (r.err) return ui.no(r.err); }
    sfx('build'); return ui.hud();
  }
  if (app.place) {
    const h = world.hexAt(x, y); if (!h) return;
    const pl = app.place, r = pl.type ? G.build(S, pl.type, h.q, h.r) : G.move(S, S.buildings.find((b) => b.id === pl.id), h.q, h.r);
    if (r.err) return ui.no(r.err);
    app.place = null; sfx('build'); app.save(); return ui.hud();
  }
  const on = world.hit(S, x, y); if (!on) return ui.close();
  if (on.w) { sfx('tap'); return ui.open('wall'); }
  if (on.l) { sfx('tap'); const H = world.houses.get(on.t); if (H) H.pop = 1; return ui.open(on.l); }
  if (on.d) { sfx('tap'); const D = world.drakes.get(on.d); if (D) D.pop = 1; return ui.open('dragon', on.d); }
  if (OBSTACLES[on.b.type]) { sfx('tap'); const H = world.houses.get(on.b.id); if (H) H.pop = 1; return ui.open('obstacle', on.b.id); }
  const hit = on.b; const H = world.houses.get(hit.id); if (H) H.pop = 1; if (hit.type === 'nid') world.glow(hit.id);
  sfx('tap');
  if ((hit.type === 'creuset' && !hit.until) || hit.type === 'couvoir' && S.eggs.some((e) => e.until <= Date.now())) return ui.open('fusion');
  if ((hit.type === 'puits' && hit.pend >= 20) || (hit.type === 'nid' && ELS.some((e) => S.pend[e] >= 4))) return app.collect();
  ui.open('building', hit.id);
}

// ---------- Boucle ----------
let last = 0, sec = 0, acc = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (ts - last) / 1e3 || 0); last = ts;
  if (app.B) {
    acc += dt * app.speed; while (acc >= 1 / TPS) { app.B.step(1 / TPS); acc -= 1 / TPS; }
    if (app.B.events.some((e) => e.k === 'react' && !e.big)) sfx('react');
    world.absorb(app.B); app.pair = ui.pairKey(); if (!ui.armed(app.B)) app.aim = null;
    world.battle(app.B, dt, app); ui.battle(app.B);
    if (app.B.over) app.finish();
  } else world.home(app.S, dt, app);
  ui.live(ts / 1e3);
  if (ts - sec > 1000) { sec = ts; for (const b of G.tick(app.S)) { ui.toast(b.type === 'obstacle' ? ui.cleared(b) : b.type === 'rempart' ? `Remparts niveau ${b.lv} : ${G.segMax(app.S)} murs à disposer.` : b.type === 'coeur' && b.lv === 2 ? 'Nouveau dans Bâtir : les remparts.' : 'Travaux terminés.'); sfx('build'); if (ui.view) ui.draw(); } ui.second(); if (Math.floor(ts / 1e3) % 5 === 0) app.save(); if (net.token && !app.B && Math.floor(ts / 1e3) % 20 === 0) app.sync().catch(() => {}); }
}
addEventListener('visibilitychange', () => { release(); if (document.hidden && app.S) app.save(); });

async function start(data) {
  const kept = G.load() || (data?.S?.v === 1 ? G.migrate(data.S) : null), S = app.S = kept || G.fresh();
  const mine = [...new Set(S.dragons.map((d) => artOf(d.sp)))];
  await Promise.all([loaded([...new Set(app.S.buildings.map((b) => imageOf(b.type, b.lv, G.shown(app.S, b)))), ...(S.wall ? [`r_${S.wall.lv}`] : []), ...Object.keys(OBSTACLES).map((k) => `o_${k}`), 'l_antre', 'l_livre', 'l_chantier', 'l_drakkar', 'l_tableau', 'l_coffret', 'l_etendard', ...mine.flatMap((d) => viewsOf(d).map((v) => `d_${d}${v}`)), ...ELS.map((e) => `d_${e}d`)]), Promise.race([document.fonts?.load('20px "Lilita One"'), new Promise((r) => { setTimeout(r, 2500); })]).catch(() => {})]);
  document.getElementById('load')?.remove();
  const before = S.eclats, away = Date.now() - S.last; G.tick(S); setMute(S.mute); world.fit(); ui.hud();
  if (!S.fusions) ui.welcome(); else if (away > 6e4 && before >= 0) ui.toast('Bon retour ! Tes puits et tes nids ont travaillé.');
  requestAnimationFrame(frame);
  connect().then((ok) => { if (ok) return app.pull(true); }).catch(() => {}).finally(() => { if (ui.view?.name === 'pvp') ui.draw(); });
}
hot?.snapshot?.(() => ({ S: app.S }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
