// Progression, économie et sauvegarde. Aucune dépendance au DOM ; les temps sont en millisecondes.
import { ADULT, TOP_LV, POW, WAKE, lvOfPow, ELS, BUILDINGS, OBSTACLES, SPECIES, PRISM, MAX_LV, SPECIES_IDS, accordOf, legend, allHexes, hexDist, wallMax, okEdge, enclose, raOf } from './data.js';
import { STAGES, RAIDS, RELICS, FEATS, maxRank, TRIALS, GAMES, GAME_PAID, EVENTS, EVENT_ODDS, EVENT_PAY, eventMedal, dayKey, dailyTrial, levelCap, rollMissions, progress } from './content.js';
import { relicDrop, reward } from './battle.js';
import { breed, newDragon, dailySpecies } from './fusion.js';

const SAVE = 'melandrake.v1';
const OFFLINE_MAX = 8 * 3600e3;
export const BUILDERS = 2;
// Le terrain d'une nouvelle partie, à défricher : rien autour du premier nid, le plus coûteux sur les bords.
const WILD = { ronce: [[-1, 1], [-3, 1], [0, 2], [-2, 2], [1, -3], [-2, -1], [2, 1], [-1, -2], [4, -2], [-4, 2], [3, -3]], souche: [[-3, 3], [1, 2], [0, -4], [4, -4], [-4, 0], [-2, 4]], rocher: [[3, 1], [-4, 4], [2, -4], [-3, -1]], geode: [[0, 4], [-1, -3], [4, 0]] };

export function fresh(now = Date.now(), rnd = Math.random) {
  const s = {
    v: 1, uid: 1, last: now, eclats: 500, ess: { B: 15, M: 15, S: 0, O: 0, G: 0, R: 0, L: 0, N: 0 },
    pend: { B: 0, M: 0, S: 0, O: 0, G: 0, R: 0, L: 0, N: 0 }, buildings: [], obst: [], qv: 2, nv: 1, dragons: [], eggs: [], found: {},
    stars: STAGES.map(() => 0), rift: 0, held: 0, nextInc: 0, pity: 0, fusions: 0, quest: 0, team: [], daily: '', mute: false,
    trials: TRIALS.map(() => 0), games: {}, stat: {}, feat: {}, relics: [], mis: {}, skin: { th: 'origine', c: 'B', e: 'R', f: 'pointe' },
  };
  const put = (type, q, r) => s.buildings.push({ id: s.uid++, type, lv: 1, q, r, pend: 0 });
  put('coeur', 0, 0); put('creuset', -1, 2); put('couvoir', 1, 1); put('nid', 2, -1);
  put('puits', -2, 0); put('perchoir', 0, -2); put('coffre', -1, -1);
  for (const k in WILD) for (const [q, r] of WILD[k]) s.obst.push({ id: s.uid++, type: k, q, r });
  for (const sp of ['B', 'M']) addDragon(s, newDragon(sp, rnd)).d.lv = ADULT - 1; // presque adultes : un repas chacun et la première fusion est possible
  return s;
}

export function addDragon(s, d) {
  const o = { ...d, id: s.uid++, rest: 0 };
  s.dragons.push(o);
  const isNew = !s.found[d.sp];
  s.found[d.sp] = (s.found[d.sp] || 0) + 1; if (d.pearl) (s.nacre ||= {})[d.sp] = 1;
  return { d: o, isNew };
}

const built = (b) => !b.until || b.fromLv; // en amélioration : fonctionne à son ancien niveau
export const lvOf = (s, type) => (type === 'rempart' ? (s.wall && built(s.wall) ? s.wall.lv : 0) : s.buildings.filter((b) => b.type === type && built(b)).reduce((p, b) => Math.max(p, b.lv), 0));
const sumLv = (s, type) => s.buildings.filter((b) => b.type === type && built(b)).reduce((p, b) => p + b.lv, 0);
export const housing = (s) => sumLv(s, 'nid') * 4 + 2;
/** Répartition des dragons dans les nids : chacun garde sa place tant que les nids ne changent pas. Le premier nid a 2 places de plus. */
export function nests(s) {
  const g = guards(s), out = s.buildings.filter((b) => b.type === 'nid').sort((a, b) => a.id - b.id).map((b) => ({ b, cap: built(b) ? b.lv * 4 : 0, list: [] })); if (!out.length) return out;
  const first = out.find((n) => n.cap); if (first) first.cap += 2;
  let i = 0; for (const d of s.dragons) { while (i < out.length - 1 && out[i].list.length >= out[i].cap) i++; out[i].list.push({ id: d.id, sp: d.sp, lv: d.lv, ra: raOf(d), pearl: d.pearl, away: g.has(d.id) }); }
  return out;
}
export const slots = (s) => 1 + lvOf(s, 'couvoir');
export const teamSize = (s) => Math.min(9, 3 + lvOf(s, 'coeur'));
export const bump = (s, k, n = 1) => { s.stat[k] = (s.stat[k] || 0) + n; };
export const capE = (s) => 1500 + sumLv(s, 'coffre') * 1500 * lvOf(s, 'coeur');
/** Remplissage des jarres, de 0 à 1. */
export const fillOf = (s) => Math.min(1, s.eclats / capE(s));
/** Ce que montre un bâtiment : la réserve pour les jarres, sa propre récolte pour un puits. */
export const shown = (s, b) => (b.type === 'puits' ? (b.pend < 20 ? 0 : b.pend / wellCap(b)) : fillOf(s));
export const capS = (s) => 100 + sumLv(s, 'coffre') * 60;
export const wellRate = (b) => 45 * b.lv ** 1.25; // éclats par minute
export const wellCap = (b) => wellRate(b) * 60;
export const essRate = (d) => 1.6 * (d.trait === 'prospecteur' ? 2 : 1) * (1 + .77 * (POW[d.lv] - 1)); // par minute, réparti
export const incTime = (s, sp) => [0, 8, 20, 50, 150][SPECIES[sp].tier] * 1e3 * (1 - .1 * (lvOf(s, 'couvoir') - 1));
export const restTime = (d) => [0, 10, 25, 45, 90][SPECIES[d.sp].tier] * 1e3 * (d.trait === 'infatigable' ? .5 : 1);
export const fuseCost = (a, b) => 30 * (SPECIES[a.sp].tier + SPECIES[b.sp].tier);
// Repas : léger pour les bébés, un vrai choix de 4 à 8, un long objectif pour 9 et 10.
const MEAL = [0, 30, 50, 90, 700, 1700, 3800, 9000, 38000, 120000], MEAL_S = [0, 4, 6, 8, 18, 30, 45, 65, 120, 200];
export const feedCost = (d) => ({ e: (MEAL[d.lv] || 0) * SPECIES[d.sp].tier, s: Math.round((MEAL_S[d.lv] || 0) / Math.min(3, SPECIES[d.sp].els.length)) + 1 });
export const upCost = (type, lv) => Math.round(BUILDINGS[type].cost * 2.1 ** lv / 10) * 10;
export const upTime = (type, lv) => BUILDINGS[type].time * 1e3 * 2 ** lv;
export const maxCount = (s, type) => BUILDINGS[type].max[lvOf(s, 'coeur') - 1];
export const count = (s, type) => s.buildings.filter((b) => b.type === type).length;
export const busy = (s) => s.buildings.filter((b) => b.until).length + (s.wall?.until ? 1 : 0);
export const guards = (s) => new Set(s.buildings.map((b) => b.guard).filter(Boolean));
export const obstAt = (s, q, r) => (s.obst || []).find((b) => b.q === q && b.r === r);
export const at = (s, q, r) => s.buildings.find((b) => b.q === q && b.r === r);

export function gain(s, e = 0, ess = {}) {
  s.eclats = Math.max(s.eclats, Math.min(capE(s), s.eclats + e));
  for (const k in ess) s.ess[k] = Math.max(s.ess[k], Math.min(capS(s), s.ess[k] + ess[k]));
}

// La nature reprend ses droits : un obstacle toutes les 8 heures, sur une case libre loin des bâtiments, jamais plus de 6 à la fois.
const GROW = 8 * 3600e3, WILD_MAX = 6, ROOM = 8;
export function regrow(s, rnd = Math.random) {
  const free = allHexes().filter((h) => !at(s, h.q, h.r) && !obstAt(s, h.q, h.r)); if (s.obst.length >= WILD_MAX || free.length <= ROOM) return null;
  const far = (h) => Math.min(...s.buildings.map((b) => hexDist(b, h))), l = free.sort((a, b) => far(b) - far(a)).slice(0, Math.ceil(free.length / 3)), h = l[Math.floor(rnd() * l.length)], x = rnd();
  const o = { id: s.uid++, type: x < .6 ? 'ronce' : x < .85 ? 'souche' : x < .97 ? 'rocher' : 'geode', q: h.q, r: h.r }; s.obst.push(o); return o;
}
/** Avance le temps ; renvoie les bâtiments terminés. */
export function tick(s, now = Date.now()) {
  const dt = Math.max(0, Math.min(OFFLINE_MAX, now - s.last)) / 60e3, done = [];
  s.last = now;
  for (const b of s.wall ? [...s.buildings, s.wall] : s.buildings) {
    if (b.until && now >= b.until) { b.lv = b.toLv; delete b.until; delete b.fromLv; delete b.toLv; delete b.total; bump(s, 'build'); done.push(b); if (b === s.wall && !b.seg.length) b.seg = enclose(s.buildings, segMax(s)); }
    if (b.type === 'puits' && built(b)) b.pend = Math.min(wellCap(b), b.pend + wellRate(b) * dt);
  }
  for (const o of (s.obst || []).filter((x) => x.until && now >= x.until)) {
    s.obst = s.obst.filter((x) => x !== o); const O = OBSTACLES[o.type], e = knownEls(s).sort((a, b) => s.ess[a] - s.ess[b])[0]; gain(s, 0, { [e]: O.ess }); bump(s, 'clear'); // l'essence qui manque le plus
    done.push({ type: 'obstacle', k: o.type, el: e, n: O.ess, relic: O.relic ? addRelic(s, relicDrop(5, Math.random)) : null });
  }
  for (s.grow ||= now + GROW; now >= s.grow; s.grow += GROW) if (!regrow(s)) { s.grow = now + GROW; break; }
  const cap = 30 * lvOf(s, 'nid') + 20;
  for (const d of s.dragons) {
    const els = SPECIES[d.sp].els, per = essRate(d) * dt / els.length;
    for (const e of els) s.pend[e] = Math.min(cap, s.pend[e] + per);
  }
  return done;
}

export function collect(s) {
  let e = 0; const ess = {};
  const room = Math.max(0, capE(s) - s.eclats);
  for (const b of s.buildings) if (b.type === 'puits') { const x = Math.min(Math.floor(b.pend), Math.floor(room - e)); if (x > 0) { e += x; b.pend -= x; } }
  for (const k of ELS) { const x = Math.min(Math.floor(s.pend[k]), Math.max(0, Math.floor(capS(s) - s.ess[k]))); if (x > 0) { ess[k] = x; s.pend[k] -= x; } }
  gain(s, e, ess);
  return { e, ess };
}

// Les actions renvoient { err } en cas de refus.
/** Dragon adulte capable d'aider à dégager cet obstacle, ou null. */
export const helper = (s, o) => s.dragons.find((d) => d.lv >= ADULT && SPECIES[d.sp].els.includes(OBSTACLES[o.type].el)) || null;
export const clearCost = (s, o) => OBSTACLES[o.type].cost / (helper(s, o) ? 2 : 1);
export function clearBlock(s, o) {
  if (o.until) return 'Travaux en cours.';
  if (s.obst.some((x) => x.until)) return 'Un seul obstacle à la fois.'; // les maçons, eux, restent libres pour les bâtiments
  return s.eclats < clearCost(s, o) ? 'Pas assez d\'éclats.' : null;
}
export function clear(s, o, now = Date.now()) {
  const err = clearBlock(s, o); if (err) return { err };
  s.eclats -= clearCost(s, o); o.total = OBSTACLES[o.type].time * 1e3; o.until = now + o.total; return { o };
}
export function build(s, type, q, r, now = Date.now()) {
  const cost = upCost(type, 0);
  if (at(s, q, r)) return { err: 'Cette case est occupée.' };
  if (obstAt(s, q, r)) return { err: 'Un obstacle bloque cette case : dégage-le d\'abord.' };
  if (count(s, type) >= maxCount(s, type)) return { err: 'Améliore le Cœur pour en bâtir davantage.' };
  if (busy(s) >= BUILDERS) return { err: 'Tes deux maçons sont déjà occupés.' };
  if (s.eclats < cost) return { err: 'Pas assez d\'éclats.' };
  s.eclats -= cost;
  const b = { id: s.uid++, type, lv: 1, toLv: 1, q, r, pend: 0, until: now + upTime(type, 0), total: upTime(type, 0) };
  s.buildings.push(b);
  return { b };
}
export function upgradeBlock(s, b) {
  if (b.until) return 'Travaux en cours.';
  if (b.lv >= MAX_LV) return 'Niveau maximal atteint.';
  if (b.type !== 'coeur' && b.lv >= lvOf(s, 'coeur')) return 'Améliore d\'abord le Cœur de caldeira.';
  if (busy(s) >= BUILDERS) return 'Tes deux maçons sont déjà occupés.';
  if (s.eclats < upCost(b.type, b.lv)) return 'Pas assez d\'éclats.';
  return null;
}
export function upgrade(s, b, now = Date.now()) {
  const err = upgradeBlock(s, b);
  if (err) return { err };
  s.eclats -= upCost(b.type, b.lv);
  b.fromLv = b.lv; b.toLv = b.lv + 1; b.total = upTime(b.type, b.lv); b.until = now + b.total;
  return { b };
}
// ---------- Remparts : un seul niveau pour toute l'enceinte, des segments à poser librement ----------
export const segMax = (s) => wallMax(lvOf(s, 'rempart'));
export function raise(s, now = Date.now()) {
  if (s.wall) return upgrade(s, s.wall, now);
  const cost = upCost('rempart', 0), total = upTime('rempart', 0);
  if (lvOf(s, 'coeur') < 2) return { err: 'Passe le Cœur au niveau 2 pour élever des remparts.' };
  if (busy(s) >= BUILDERS) return { err: 'Tes deux maçons sont déjà occupés.' };
  if (s.eclats < cost) return { err: 'Pas assez d\'éclats.' };
  s.eclats -= cost; s.wall = { type: 'rempart', lv: 1, toLv: 1, seg: [], until: now + total, total }; return { b: s.wall };
}
export const segAt = (s, e) => (s.wall ? s.wall.seg.findIndex((x) => x.join() === e.join()) : -1);
export function addSeg(s, e) {
  if (!okEdge(e) || segAt(s, e) >= 0) return { err: 'Ce bord est déjà muré.' };
  if (s.wall.seg.length >= segMax(s)) return { err: 'Tous tes murs sont posés : touche un mur pour le reprendre, ou améliore les remparts.' };
  s.wall.seg.push(e); return {};
}
export const dropSeg = (s, e) => { const i = segAt(s, e); if (i >= 0) s.wall.seg.splice(i, 1); };
export const autoWall = (s) => { s.wall.seg = enclose(s.buildings, segMax(s)); };

export function move(s, b, q, r) {
  if (!allHexes().some((h) => h.q === q && h.r === r)) return { err: 'Hors de la caldeira.' };
  if (obstAt(s, q, r)) return { err: 'Un obstacle bloque cette case : dégage-le d\'abord.' };
  const o = at(s, q, r);
  if (o) { o.q = b.q; o.r = b.r; }
  b.q = q; b.r = r;
  return {};
}

export function fuseBlock(s, a, b, now = Date.now()) {
  if (!a || !b) return 'Choisis deux dragons.';
  if (a.id === b.id) return 'Il faut deux dragons différents.';
  const p = [a, b].filter((d) => d.lv < ADULT).map((d) => SPECIES[d.sp].name); if (p.length) return `Les deux parents doivent être adultes, niveau ${ADULT}. Encore bébé${p[1] ? 's' : ''} : ${p.join(' et ')}.`;
  if (a.rest > now || b.rest > now) return 'Un des parents se repose encore.';
  if (s.eggs.length >= slots(s)) return 'Le couvoir est plein.';
  if (s.dragons.length + s.eggs.length >= housing(s)) return 'Tes nids sont pleins : libère un dragon ou agrandis un nid.';
  if (s.eclats < fuseCost(a, b)) return 'Pas assez d\'éclats.';
  return null;
}
export const CAT_COST = 6;
export const fuseOpts = (s, catEl, catN) => ({ lab: lvOf(s, 'creuset'), catEl, catN, pity: s.pity, dry: s.dry || 0, found: s.found, daily: dailySpecies(), first: !s.fusions });
export function fuse(s, a, b, catEl = null, catN = 0, now = Date.now(), rnd = Math.random) {
  const err = fuseBlock(s, a, b, now) || (catN && s.ess[catEl] < catN * CAT_COST ? 'Pas assez d\'essence.' : null);
  if (err) return { err };
  s.eclats -= fuseCost(a, b);
  if (catN) s.ess[catEl] -= catN * CAT_COST;
  const child = breed(a, b, fuseOpts(s, catEl, catN), rnd);
  const known = s.found[child.sp] || s.eggs.some((e) => e.d.sp === child.sp);
  s.dry = child.ra === 3 ? 0 : (s.dry || 0) + 1;
  s.pity = known ? Math.min(12, s.pity + 1) : 0;
  const ac = accordOf(a.sp, b.sp), tuned = ac && !s.accords?.[ac] ? ac : null; if (tuned) { (s.accords ||= {})[ac] = 1; gain(s, ACCORD_GAIN * SPECIES[ac].tier); }
  s.fusions++; bump(s, 'fuse');
  a.rest = now + restTime(a); b.rest = now + restTime(b);
  const total = incTime(s, child.sp), egg = { id: s.uid++, d: child, until: now + total, total };
  s.eggs.push(egg);
  return { egg, tuned };
}
export const ACCORD_GAIN = 250; // éclats offerts par rang, la première fois qu'un accord est trouvé
// ---------- Paliers du grimoire : [espèces découvertes, récompense] ----------
export const PAGES = [
  { n: 6, e: 300 }, { n: 12, e: 700, s: 20 }, { n: 18, e: 1200, egg: 'OG', ra: 2 }, { n: 26, e: 2500, relic: 2 }, { n: 34, e: 5000, egg: 'BOG', ra: 2 },
  { n: 42, e: 9000, relic: 3 }, { n: 50, e: 16000, egg: 'LN', ra: 3 }, { n: 58, e: 28000, relic: 4 }, { n: 67, e: 60000, egg: 'BMSOGRLN', ra: 3, pearl: true },
];
export const discovered = (s) => SPECIES_IDS.filter((i) => s.found[i]).length;
export const nextPage = (s) => PAGES[s.page || 0] || null;
/** Ouvre le prochain palier du grimoire s'il est atteint. */
export function claimPage(s, rnd = Math.random) {
  const P = nextPage(s); if (!P || discovered(s) < P.n) return { err: 'Il te manque encore des espèces.' };
  if (P.relic && s.relics.length >= RELIC_MAX) return { err: 'Ton coffret de reliques est plein.' };
  s.page = (s.page || 0) + 1; const out = { P }; gain(s, P.e, P.s ? Object.fromEntries(ELS.filter((e) => s.dragons.some((d) => d.sp.includes(e))).map((e) => [e, P.s])) : {});
  if (P.relic) { out.relic = { ...relicDrop(0, rnd), r: P.relic, id: s.uid++ }; s.relics.push(out.relic); }
  if (P.egg) { s.eggs.push({ id: s.uid++, d: newDragon(P.egg, rnd, { ra: P.ra, ...(P.pearl && { pearl: true }) }), until: Date.now() + 6e3, total: 6e3 }); out.gift = P.egg; }
  return out;
}
export function hatch(s, id, now = Date.now()) {
  const i = s.eggs.findIndex((e) => e.id === id);
  if (i < 0 || s.eggs[i].until > now) return { err: 'Pas encore mûr.' };
  const [egg] = s.eggs.splice(i, 1), r = addDragon(s, egg.d);
  bump(s, 'hatch'); if (raOf(egg.d) === 3) bump(s, 'rare'); if (egg.d.pearl) bump(s, 'pearl');
  if (r.isNew) gain(s, 80 * SPECIES[egg.d.sp].tier ** 2);
  if (egg.d.sp === dailySpecies()) { const day = new Date().toDateString(); if (s.daily !== day) { s.daily = day; r.daily = true; gain(s, 400, Object.fromEntries(ELS.filter((e) => egg.d.sp.includes(e)).map((e) => [e, 20]))); } }
  return r;
}
export function feed(s, d) {
  const c = feedCost(d), els = SPECIES[d.sp].els;
  if (d.lv >= levelCap(d)) return { err: (d.rk || 0) < maxRank(d) ? 'Niveau maximal : éveille ce dragon pour aller plus loin.' : 'Niveau maximal atteint.' };
  if (s.eclats < c.e) return { err: 'Pas assez d\'éclats.' };
  if (els.some((e) => s.ess[e] < c.s)) return { err: 'Pas assez d\'essences.' };
  s.eclats -= c.e; els.forEach((e) => { s.ess[e] -= c.s; }); d.lv++; bump(s, 'feed');
  return {};
}
// ---------- Éveil : un jumeau de la même espèce se fond dans le dragon ----------
export const wakeCost = (d) => ({ e: Math.round(6000 * [0, .35, .6, 1, 1.5][SPECIES[d.sp].tier] * 3 ** (d.rk || 0)), s: 50 + 35 * (d.rk || 0) });
/** Jumeau sacrifié : le plus faible, jamais un gardien ni un membre de l'escouade. */
export const twin = (s, d) => { const g = guards(s); return s.dragons.filter((x) => x !== d && x.sp === d.sp && !x.fav && !g.has(x.id) && !s.team.includes(x.id)).sort((a, b) => !!a.pearl - !!b.pearl || (a.rk || 0) - (b.rk || 0) || a.lv - b.lv || raOf(a) - raOf(b))[0]; };
export function wakeBlock(s, d) {
  const c = wakeCost(d);
  if ((d.rk || 0) >= maxRank(d)) return 'Éveil complet.';
  if (d.lv < levelCap(d)) return `Atteins d'abord le niveau ${levelCap(d)}.`;
  if (!twin(s, d)) return 'Il te faut un jumeau de la même espèce, hors escouade, hors perchoir et sans cadenas.';
  if (s.eclats < c.e) return 'Pas assez d\'éclats.';
  if (SPECIES[d.sp].els.some((e) => s.ess[e] < c.s)) return 'Pas assez d\'essences.';
  return null;
}
export function wake(s, d) {
  const err = wakeBlock(s, d); if (err) return { err };
  const c = wakeCost(d), t = twin(s, d);
  s.eclats -= c.e; SPECIES[d.sp].els.forEach((e) => { s.ess[e] -= c.s; });
  unequip(s, t); s.dragons = s.dragons.filter((x) => x !== t);
  d.rk = (d.rk || 0) + 1; d.g = d.g.map((x, i) => Math.min(10, Math.max(x, t.g[i]))); d.ra = Math.max(raOf(d), raOf(t)); if (t.pearl) { d.pearl = true; (s.nacre ||= {})[d.sp] = 1; } bump(s, 'wake');
  return { d };
}
// ---------- Reliques ----------
export const RELIC_MAX = 60;
export function addRelic(s, o) {
  bump(s, 'relic');
  if (s.relics.length >= RELIC_MAX) { gain(s, 400 * 3 ** o.r); return null; }
  const x = { id: s.uid++, ...o }; s.relics.push(x); return x;
}
export function unequip(s, d) { if (!d.relic) return; s.relics.push({ id: s.uid++, k: d.relic.k, r: d.relic.r }); delete d.relic; }
export function equip(s, d, id) {
  const x = s.relics.find((o) => o.id === id); if (!x) return { err: 'Relique introuvable.' };
  s.relics = s.relics.filter((o) => o !== x); unequip(s, d); d.relic = { k: x.k, r: x.r }; return {};
}
export const forgeable = (s) => Object.keys(RELICS).flatMap((k) => [1, 2, 3].map((r) => ({ k, r, n: s.relics.filter((o) => o.k === k && o.r === r).length }))).filter((x) => x.n >= 3);
export function forge(s, k, r) {
  const l = s.relics.filter((o) => o.k === k && o.r === r).slice(0, 3); if (l.length < 3 || r > 3) return { err: 'Il faut trois reliques identiques.' };
  s.relics = s.relics.filter((o) => !l.includes(o)); const x = { id: s.uid++, k, r: r + 1 }; s.relics.push(x); return { x };
}
// ---------- Missions et exploits ----------
export const missionGain = (s, week) => ({ e: (week ? 2500 : 350) * lvOf(s, 'coeur') ** 1.5 | 0, s: week ? 60 : 12 });
export function claimMission(s, week, i, rnd = Math.random) {
  rollMissions(s); const m = s.mis[week ? 'week' : 'day'].l[i]; if (!m || m.done || progress(s, m) < m.goal) return null;
  m.done = true; const g = missionGain(s, week), far = s.stars.filter(Boolean).length;
  gain(s, g.e, Object.fromEntries(ELS.filter((e) => s.dragons.some((d) => d.sp.includes(e))).map((e) => [e, g.s])));
  return { ...g, relic: week ? addRelic(s, relicDrop(far, rnd, 1)) : null };
}
export const featGain = (k) => 1000 * 5 ** k;
export function claimFeat(s, c) {
  const f = FEATS.find((x) => x[0] === c), k = s.feat[c] || 0; if (!f || k > 2 || (s.stat[c] || 0) < f[3][k]) return null;
  s.feat[c] = k + 1; gain(s, featGain(k)); return { e: featGain(k), relic: addRelic(s, relicDrop(k * 18 + 17, Math.random, 0)) };
}
export const toClaim = (s) => { const m = rollMissions(s); return [...m.day.l, ...m.week.l].filter((x) => !x.done && progress(s, x) >= x.goal).length + FEATS.filter(([c, , , g]) => (s.feat[c] || 0) < 3 && (s.stat[c] || 0) >= g[s.feat[c] || 0]).length; };
export function release(s, d) {
  if (d.fav) return { err: 'Ce dragon est protégé : retire d\'abord son cadenas.' };
  if (s.dragons.length <= 2) return { err: 'Garde au moins deux dragons pour fusionner.' };
  const mine = (e) => s.dragons.filter((x) => x.sp === e).length;
  if (d.sp.length === 1 && mine(d.sp) === 1) return { err: 'C\'est ta seule source pure de cette essence.' };
  unequip(s, d); s.dragons = s.dragons.filter((x) => x !== d);
  s.buildings.forEach((b) => { if (b.guard === d.id) delete b.guard; });
  s.team = s.team.filter((x) => x !== d.id);
  gain(s, 20 * d.lv, Object.fromEntries(SPECIES[d.sp].els.map((e) => [e, 6 + 2 * d.lv])));
  return {};
}
/** Doublons à libérer sans regret : on garde les `keep` meilleurs de chaque espèce, et tout ce qui a une valeur particulière. */
export const precious = (s, d, g = guards(s)) => !!(d.fav || d.pearl || d.name || d.relic || raOf(d) === 3 || g.has(d.id) || s.team.includes(d.id));
export const worthOf = (d) => raOf(d) * 100 + (d.rk || 0) * 60 + d.lv * 15 + d.g[0] + d.g[1] + d.g[2];
export function dupes(s, keep = 1) {
  const g = guards(s), by = {}; for (const d of s.dragons) (by[d.sp] ||= []).push(d);
  return Object.values(by).flatMap((l) => l.sort((a, b) => worthOf(b) - worthOf(a)).slice(keep).filter((d) => !precious(s, d, g)));
}
export function releaseMany(s, ids) {
  const e0 = s.eclats, set = new Set(ids); let n = 0; for (const d of s.dragons.filter((x) => set.has(x.id))) if (!release(s, d).err) n++; return { n, e: s.eclats - e0 };
}
// ---------- Épreuves et mini-jeux ----------
/** Un raid unique qui résiste peut être contourné : le suivant s'ouvre dès que celui d'avant est gagné. */
export const raidOpen = (s, i) => i === 0 || !!s.stars[i - 1] || (i > 1 && !!STAGES[i - 1].rule && !STAGES[i - 1].boss && !!s.stars[i - 2]);
/** Dragon captif délivré : la première victoire avec lui offre un œuf rare de son espèce. */
export function rescue(s, L) {
  const sp = STAGES[L].rule?.captive; if (!sp || (s.saved ||= {})[L]) return null; s.saved[L] = 1; const t = 6e3;
  s.eggs.push({ id: s.uid++, d: newDragon(sp, Math.random, { ra: 2 }), until: Date.now() + t, total: t }); return sp;
}
export const trialOpen = (s, i) => s.stars.filter(Boolean).length >= TRIALS[i].L;
export const dayTrial = (s) => { if (s.tday?.k !== dayKey()) s.tday = { k: dayKey(), ...dailyTrial(s), stars: 0 }; return s.tday; };
/** Résultat d'une épreuve : i de 0 à 11, ou 'jour'. */
export function endTrial(s, i, stars, rnd = Math.random) {
  const day = i === 'jour', T = day ? dayTrial(s) : TRIALS[i], old = day ? T.stars : s.trials[i], first = stars > 0 && !old, out = { first, e: 0 }, rw = reward(T.L);
  if (stars) { bump(s, 'trial'); out.e = Math.round(rw.e * (first ? (day ? 2 : 2.5) : .35) + rw.e * .5 * Math.max(0, stars - Math.max(1, old))); }
  if (first && (!day || rnd() < .4)) { out.relic = relicDrop(T.L, rnd, 1); addRelic(s, out.relic); }
  if (!day && stars === 3 && old < 3) { const l = SPECIES_IDS.filter((x) => SPECIES[x].tier === (T.L > 20 ? 3 : 2)), sp = l[Math.floor(rnd() * l.length)], t = 6e3; s.eggs.push({ id: s.uid++, d: newDragon(sp, rnd, { ra: 2 }), until: Date.now() + t, total: t }); out.egg = sp; }
  if (day) T.stars = Math.max(old, stars); else s.trials[i] = Math.max(old, stars); gain(s, out.e); return out;
}
export const gameLeft = (s, k) => (s.games[k]?.day === dayKey() ? Math.max(0, GAME_PAID - s.games[k].n) : GAME_PAID);
/** Fin d'un mini-jeu : seules les premières parties du jour rapportent, le record compte toujours. */
export function endGame(s, k, score, d = null) {
  const left = gameLeft(s, k), o = s.games[k] ||= { best: 0 }, q = Math.min(1, score / GAMES[k].gold), rw = reward(Math.min(58, s.stars.filter(Boolean).length)), out = { left: Math.max(0, left - 1), best: score > o.best, paid: left > 0, e: 0, ess: {} };
  o.best = Math.max(o.best, Math.round(score)); if (o.day !== dayKey()) { o.day = dayKey(); o.n = 0; } if (!left || q < .05) return out; o.n++; bump(s, 'game');
  out.e = Math.round(rw.e * (.1 + .7 * q)); for (const e of d ? SPECIES[d.sp].els : ELS.filter((x) => s.dragons.some((y) => y.sp.includes(x)))) out.ess[e] = Math.max(1, Math.round((4 + rw.s * q) * (d ? 2 / SPECIES[d.sp].els.length : .35)));
  gain(s, out.e, out.ess); return out;
}
/** Essences que le joueur connaît : celles des dragons qu'il a déjà fait éclore. Les autres restent une surprise. */
export const knownEls = (s) => ELS.filter((e) => SPECIES_IDS.some((i) => s.found[i] && i.includes(e)));
/** Un raid mené à son terme peut faire surgir un imprévu avant le suivant. */
export function rollEvent(s, rnd = Math.random) {
  const v = s.evt ||= { n: 0 }; if (v.k || wins(s) < 3) return; v.n++;
  if (rnd() < EVENT_ODDS[Math.min(v.n, EVENT_ODDS.length - 1)]) { const l = Object.keys(EVENTS).filter((k) => k !== v.last && (k !== 'enigme' || knownEls(s).length > 3)); v.k = v.last = l[Math.floor(rnd() * l.length)]; v.n = 0; }
}
/** Fin d'un imprévu : il ne revient pas, et ne coûte jamais rien. */
export function endEvent(s, k, score, level) {
  if (s.evt?.k !== k) return { c: 0, e: 0, ess: {} }; s.evt.k = null; const c = eventMedal(k, score), rw = reward(level), ess = {};
  if (c > 1) for (const e of ELS.filter((x) => s.dragons.some((y) => y.sp.includes(x)))) ess[e] = Math.max(1, Math.round(rw.s * .12 * (c - 1)));
  const e = Math.round(rw.e * EVENT_PAY[c]); gain(s, e, ess); return { c, e, ess };
}
export function setGuard(s, b, id) {
  const d = id && s.dragons.find((x) => x.id === id); if (d && legend(d) && s.buildings.some((x) => x !== b && x.guard && x.guard !== id && legend(s.dragons.find((y) => y.id === x.guard) || { sp: 'B' }))) return { err: 'Une seule légende sur tes perchoirs.' };
  s.buildings.forEach((x) => { if (x.guard === id) delete x.guard; });
  if (id) b.guard = id; else delete b.guard;
  s.team = s.team.filter((x) => x !== id); return {};
}
export const homeBase = (s) => s.buildings.filter(built).map((b) => ({ type: b.type, lv: b.lv, q: b.q, r: b.r, guard: b.guard ? s.dragons.find((d) => d.id === b.guard) : null })).concat(s.wall && built(s.wall) && s.wall.seg.length ? [{ type: 'rempart', lv: s.wall.lv, seg: s.wall.seg.map((e) => [...e]) }] : []);

const T = (n) => (s) => [Object.keys(s.found).length, n];
const wins = (s) => s.stars.filter(Boolean).length;
export const QUESTS = [
  { t: `Nourris tes deux dragons : adultes au niveau ${ADULT}`, go: 'dragons', p: (s) => [s.fusions ? 2 : s.dragons.filter((d) => d.lv >= ADULT).length, 2], e: 120 },
  { t: 'Fusionne Braise et Marée', go: 'fusion', p: (s) => [s.fusions, 1], e: 120 },
  { t: 'Fais éclore un alliage', go: 'fusion', p: (s) => [Object.keys(s.found).filter((k) => k.length === 2).length, 1], e: 200 },
  { t: 'Remporte ton premier raid', go: 'raid', p: (s) => [wins(s), 1], e: 200 },
  { t: 'Installe un gardien au perchoir', go: 'perchoir', p: (s) => [guards(s).size, 1], e: 150 },
  { t: 'Dégage 3 obstacles de ton terrain', go: 'obstacle', p: (s) => [s.obst?.length ? s.stat.clear || 0 : 3, 3], e: 250 },
  { t: 'Découvre 6 espèces', go: 'grimoire', p: T(6), e: 300 },
  { t: 'Passe le Cœur au niveau 2', go: 'coeur', p: (s) => [lvOf(s, 'coeur'), 2], e: 300 },
  { t: 'Repousse une incursion', go: 'raid', p: (s) => [s.held, 1], e: 350 },
  { t: 'Fais éclore une trinité', go: 'fusion', p: (s) => [Object.keys(s.found).filter((k) => k.length === 3).length, 1], e: 500 },
  { t: 'Remporte 6 raids', go: 'raid', p: (s) => [wins(s), 6], e: 700 },
  { t: 'Découvre 18 espèces', go: 'grimoire', p: T(18), e: 1200 },
  { t: 'Passe le Cœur au niveau 4', go: 'coeur', p: (s) => [lvOf(s, 'coeur'), 4], e: 1500 },
  { t: 'Remporte 12 raids', go: 'raid', p: (s) => [wins(s), 12], e: 2500 },
  { t: 'Éveille le Mélandrake', go: 'fusion', p: (s) => [s.found[PRISM] || 0, 1], e: 5000 },
  { t: 'Complète le grimoire', go: 'grimoire', p: T(SPECIES_IDS.length), e: 9999 },
  { t: 'Vaincs Karn, le premier boss', go: 'raid', p: (s) => [s.stars[9] ? 1 : 0, 1], e: 1500 },
  { t: 'Équipe une relique', go: 'relics', p: (s) => [s.dragons.filter((d) => d.relic).length, 1], e: 1500 },
  { t: 'Éveille un dragon de niveau 8', go: 'dragons', p: (s) => [s.stat.wake || 0, 1], e: 4000 },
  { t: 'Libère trois biomes', go: 'raid', p: (s) => [[9, 19, 29].filter((i) => s.stars[i]).length, 3], e: 10000 },
  { t: 'Passe le Cœur au niveau 8', go: 'coeur', p: (s) => [lvOf(s, 'coeur'), 8], e: 25000 },
  { t: 'Termine la campagne', go: 'raid', p: (s) => [wins(s), RAIDS], e: 60000 },
  { t: 'Atteins la profondeur 10 de la Faille', go: 'raid', p: (s) => [s.rift, 10], e: 90000 },
];
export function claim(s) {
  const q = QUESTS[s.quest]; if (!q) return null;
  const [n, m] = q.p(s); if (n < m) return null;
  gain(s, q.e); s.quest++; return q;
}
export const freeHex = (s) => allHexes().filter((h) => !at(s, h.q, h.r) && !obstAt(s, h.q, h.r)).sort((a, b) => hexDist(a, { q: 0, r: 0 }) - hexDist(b, { q: 0, r: 0 }))[0];

export function save(s) { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch { /* stockage indisponible : la partie continue en mémoire */ } }
export function load() { try { const s = JSON.parse(localStorage.getItem(SAVE)); return s?.v === 1 ? migrate(s) : null; } catch { return null; } }
/** Complète une partie d'une version antérieure sans rien lui retirer. */
export function migrate(s) {
  const d = fresh(s.last); s.stars = STAGES.map((_, i) => s.stars[i] || 0);
  s.stat ||= { fuse: s.fusions, hatch: s.dragons.length - 2, raid: wins(s), star: s.stars.reduce((p, x) => p + x, 0), defend: s.held, boss: s.stars.filter((x, i) => x && STAGES[i].boss).length };
  for (const k of ['feat', 'relics', 'mis', 'skin']) s[k] ||= d[k];
  for (const d of [...s.dragons, ...s.eggs.map((e) => e.d)]) { if (!s.nacre && raOf(d) === 3) d.pearl = true; d.ra = raOf(d); if (!d.pearl) delete d.pearl; } // une version a brièvement retiré la nacre des légendaires : on la leur rend
  // Passage de l'échelle 1 à 35 à celle de 1 à 10 : le chiffre baisse, jamais la force
  if (!s.nv) { s.nv = 1; for (const d of [...s.dragons, ...s.eggs.map((e) => e.d)]) { const rk = d.rk || 0; d.lv = Math.min(levelCap(d), lvOfPow((1 + .13 * (d.lv - 1)) * (1 + .15 * rk) / WAKE[rk])); } }
  if (!s.qv) { s.qv = 2; s.quest++; } s.obst ||= []; s.grow ||= s.last + 3e5; // une quête de plus au début ; un terrain déjà habité commence dégagé
  s.trials = TRIALS.map((_, i) => s.trials?.[i] || 0); s.games ||= {};
  for (const e of ['L', 'N']) { s.ess[e] ||= 0; s.pend[e] ||= 0; if (s.stars[STAGES.findIndex((x) => x.gift === e)] && !s.found[e] && !s.eggs.some((x) => x.d.sp === e)) s.eggs.push({ id: s.uid++, d: newDragon(e), until: Date.now() + 6e3, total: 6e3 }); } // raid déjà gagné : l'œuf l'attend
  let boss = 0; for (const b of s.buildings) { const d = b.guard && s.dragons.find((x) => x.id === b.guard); if (d && legend(d) && boss++) delete b.guard; } // une seule légende de garde
  s.nacre ||= Object.fromEntries(s.dragons.filter((d) => d.pearl).map((d) => [d.sp, 1]));
  return s;
}
export function wipe() { try { localStorage.removeItem(SAVE); } catch { /* rien à effacer */ } }
