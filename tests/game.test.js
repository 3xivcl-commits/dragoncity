import test from 'node:test';
import assert from 'node:assert/strict';
import { inGrid, SPECIES, SPECIES_IDS, REACTIONS, ELS, PRISM, rngFrom, reactionsOf, ACCORDS, accordOf, oneLegend, BUILDINGS, enclose, hexDist, wallMax, okEdge, edgeOf } from '../js/data.js';
import { odds, rarity, maxAtk, power, breed, newDragon, union, stats } from '../js/fusion.js';
import * as G from '../js/state.js';
import { Battle, enemyBase, incursion, GAUGE, raidSetup, resim, relicDrop, trialSetup } from '../js/battle.js';
import { STAGES, BIOMES, rollMissions, biomeFactor, cleanSkin, dayKey, TRIALS, GAMES, GAME_PAID, ruleBlock, ruleOk, ruleEls, ruleText, dailyTrial } from '../js/content.js';
import { cleanArmy, cleanDragon, cleanBase, cleanNick } from '../js/rules.js';
import { Vol, Festin, medal, memScore } from '../js/jeux.js';
import { guide } from '../js/guide.js';
import { PLANS, planOf } from '../js/plans.js';
import { play, squad, trialSquad, ruleSquad } from '../tools/tune.mjs';

const T0 = 1e12;
const mk = (sp, lv = 1) => ({ sp, lv, g: [2, 2, 2], trait: 'infatigable', pearl: false });

test('67 espèces, 28 réactions, noms uniques', () => {
  assert.equal(SPECIES_IDS.length, 67);
  assert.equal(Object.keys(REACTIONS).length, 28);
  assert.equal(new Set(SPECIES_IDS.map((i) => SPECIES[i].name)).size, 67);
  for (const id of SPECIES_IDS) for (const r of reactionsOf(id)) assert.ok(REACTIONS[r], r);
});

test('les chances somment à 1 et restent dans les essences des parents', () => {
  for (const a of SPECIES_IDS) for (const b of SPECIES_IDS) {
    const o = odds(a, b, { lab: 3, catEl: 'B', catN: 2, pity: 4 }), U = union(a, b);
    assert.ok(Math.abs(o.reduce((p, x) => p + x.p, 0) - 1) < 1e-9);
    for (const x of o) assert.ok(SPECIES[x.id].els.every((e) => U.includes(e)));
  }
});

test('tout le grimoire est atteignable depuis les huit purs', () => {
  const have = new Set(ELS); let n = 0;
  while (n !== have.size) { n = have.size; for (const a of [...have]) for (const b of [...have]) for (const o of odds(a, b)) have.add(o.id); }
  assert.equal(have.size, 67);
});

test('le prisme exige les six essences ; le catalyseur oriente', () => {
  assert.ok(odds('BMS', 'OGR').some((o) => o.id === PRISM));
  assert.ok(!odds('BMS', 'OG').some((o) => o.id === PRISM));
  const p = (n) => odds('BM', 'SO', { catEl: 'O', catN: n }).filter((o) => o.id.includes('O')).reduce((s, o) => s + o.p, 0);
  assert.ok(p(3) > p(0) + .1);
});

test('accords secrets : un couple unique, valable et plus favorable pour chacun', () => {
  const seen = new Set(); assert.equal(Object.keys(ACCORDS).length, 31);
  for (const [id, [a, b]] of Object.entries(ACCORDS)) { seen.add([a, b].sort().join()); assert.equal(accordOf(b, a), id); const p = odds(a, b).find((o) => o.id === id).p; assert.ok(p > (SPECIES[id].tier === 4 ? .15 : .55), id + ' ' + p); }
  assert.equal(seen.size, 31); assert.ok(rarity(mk('BMSOGR'), mk('LN'))[2] > rarity(mk('BMSOGR'), mk('L'))[2]);
});
test('une seule légende par escouade et de garde', () => {
  const P = mk('BMSOGR', 5), X = mk('BMSOGRLN', 5), B = mk('B', 5); assert.equal(oneLegend([P, B, X, B]).length, 3); assert.ok(cleanArmy([P, B], 5)); assert.equal(cleanArmy([P, X], 5), null);
  const s = G.fresh(T0), a = G.addDragon(s, P).d, b = G.addDragon(s, X).d, [t, u] = [s.buildings.find((x) => x.type === 'perchoir'), { id: 999, type: 'perchoir', lv: 1, q: 3, r: 0 }]; s.buildings.push(u);
  assert.ok(!G.setGuard(s, t, a.id).err); assert.ok(G.setGuard(s, u, b.id).err); assert.equal(u.guard, undefined); assert.ok(!G.setGuard(s, t, b.id).err);
});
test('grimoire : accord payé une fois, paliers dans l\'ordre', () => {
  const s = G.fresh(T0); s.eclats = 5000; s.buildings.find((b) => b.type === 'nid').lv = 5; s.fusions = 1; const [x, y] = ACCORDS.BMS, a = G.addDragon(s, mk(x, 4)).d, b = G.addDragon(s, mk(y, 4)).d;
  assert.equal(G.fuse(s, a, b, null, 0, T0).tuned, 'BMS'); s.eggs.length = 0; assert.equal(G.fuse(s, a, b, null, 0, T0 + 1e9).tuned, null);
  assert.ok(G.claimPage(s).err); for (const i of SPECIES_IDS) s.found[i] = 1; for (const P of G.PAGES) { const r = G.claimPage(s); assert.equal(r.P, P); } assert.ok(G.claimPage(s).err); assert.equal(s.eggs.filter((e) => e.d.pearl).length, 1);
});
test('partie déjà avancée : les œufs de Lumière et d\'Ombre l\'attendent', () => {
  const s = G.fresh(T0); delete s.ess.L; delete s.ess.N; s.stars = s.stars.map((_, i) => (i < 15 ? 1 : 0)); G.migrate(s); assert.equal(s.ess.N, 0); assert.deepEqual(s.eggs.map((e) => e.d.sp), ['L']); G.migrate(s); assert.equal(s.eggs.length, 1);
});

test('gènes bornés', () => {
  const r = rngFrom(3); let a = newDragon('B', r), b = newDragon('M', r);
  for (let i = 0; i < 300; i++) { const c = breed(a, b, {}, r); assert.ok(c.g.every((x) => x >= 0 && x <= 10)); a = b; b = c; }
});

test('fusion, incubation, éclosion', () => {
  const r = rngFrom(1), s = G.fresh(T0, r), [a, b] = s.dragons;
  assert.match(G.fuse(s, a, b, 'B', 1, T0, r).err, /bébé/); for (const d of [a, b]) assert.ok(!G.feed(s, d).err); assert.equal(G.QUESTS[0].p(s)[0], 2); s.eclats = 500; s.ess.B = s.ess.M = 15; // un repas chacun suffit
  const { egg } = G.fuse(s, a, b, 'B', 1, T0, r);
  assert.ok(egg); assert.equal(egg.d.sp, 'BM', 'première fusion garantie'); assert.equal(s.ess.B, 9); assert.equal(s.eclats, 440);
  assert.ok(G.fuse(s, a, b, null, 0, T0, r).err);
  assert.ok(G.hatch(s, egg.id, T0).err);
  assert.ok(G.hatch(s, egg.id, egg.until).d); assert.equal(s.dragons.length, 3);
});

test('production hors ligne plafonnée, récolte sans perte', () => {
  const s = G.fresh(T0); G.tick(s, T0 + 1e10);
  const w = s.buildings.find((b) => b.type === 'puits'); assert.equal(w.pend, G.wellCap(w));
  s.eclats = G.capE(s) - 10; const before = w.pend; G.collect(s);
  assert.equal(s.eclats, G.capE(s)); assert.equal(w.pend, before - 10);
});

test('terrain neuf : obstacles à dégager, ancienne partie épargnée', () => {
  const s = G.fresh(T0), cells = [...s.buildings, ...s.obst].map((o) => `${o.q},${o.r}`); assert.equal(new Set(cells).size, cells.length); assert.ok(s.obst.every((o) => inGrid(o.q, o.r)) && s.obst.length === 24);
  const o = s.obst.find((x) => x.type === 'ronce'), w = s.buildings.find((b) => b.type === 'puits'); s.eclats = 1000; assert.ok(G.build(s, 'nid', o.q, o.r, T0).err && G.move(s, w, o.q, o.r).err);
  assert.equal(G.clearCost(s, o), 20); s.dragons[0].lv = 4; assert.equal(G.clearCost(s, o), 10, 'un adulte de Braise aide');
  s.ess.M = 0; assert.ok(!G.clear(s, o, T0).err); assert.equal(G.busy(s), 0, 'maçons libres'); assert.ok(G.clear(s, s.obst[1], T0).err, 'un seul à la fois'); assert.equal(s.eclats, 990); const [d] = G.tick(s, o.until); assert.equal(d.el, 'M'); assert.equal(s.ess.M, 6); assert.equal(s.obst.length, 23); assert.ok(!G.build(s, 'nid', o.q, o.r, T0).err);
  const g = s.obst.find((x) => x.type === 'geode'); G.clear(s, g, s.last); G.tick(s, g.until); assert.equal(s.relics.length, 1);
  const old = JSON.parse(JSON.stringify(G.fresh(T0))); delete old.obst; delete old.qv; old.quest = 5; const m = G.migrate(old); assert.equal(m.quest, 6); assert.deepEqual(m.obst, []); assert.equal(G.migrate(m).quest, 6); assert.ok(G.QUESTS[5].p(m)[0] >= 3);
});
test('les obstacles repoussent, sans jamais envahir', () => {
  const H = 3600e3, s = G.fresh(T0); G.tick(s, T0); G.tick(s, T0 + 50 * H); assert.equal(s.obst.length, 24, 'rien tant que le terrain est encombré');
  s.obst = []; G.tick(s, T0 + 50 * H + 8.1 * H); assert.equal(s.obst.length, 1); G.tick(s, T0 + 5000 * H); assert.equal(s.obst.length, 6);
  const c = [...s.buildings, ...s.obst].map((o) => `${o.q},${o.r}`); assert.equal(new Set(c).size, c.length);
  s.obst = []; while (G.freeHex(s) && s.buildings.length < 53) { const h = G.freeHex(s); s.buildings.push({ id: s.uid++, type: 'nid', lv: 1, ...h }); } assert.equal(G.regrow(s), null, 'laisse de la place');
});
test('niveaux : de plus en plus longs, un éveil pour 9 puis pour 10, et anciennes parties sans perte de force', () => {
  const e = (lv, sp = 'B') => G.feedCost(mk(sp, lv)).e; for (let l = 1; l < 9; l++) assert.ok(e(l + 1) > e(l) * 1.5); const sum = (a, b) => { let t = 0; for (let l = a; l < b; l++) t += e(l); return t; };
  assert.ok(sum(1, 4) < 200 && sum(4, 8) > 10000 && sum(8, 10) > sum(1, 8) * 5); assert.equal(G.feedCost(mk('B', 10)).e, 0);
  for (const [lv, rk] of [[1, 0], [4, 0], [7, 0], [10, 0], [15, 1], [20, 2], [25, 3], [30, 4], [35, 5]]) { const s = G.fresh(T0); delete s.nv; Object.assign(s.dragons[0], { lv, rk }); const d = G.migrate(JSON.parse(JSON.stringify(s))).dragons[0], old = (1 + .13 * (lv - 1)) * (1 + .15 * rk), now = stats(d).hp / stats({ ...d, lv: 1, rk: 0 }).hp; assert.ok(now > old * .95, `${lv}/${rk} : ${old} puis ${now}`); assert.ok(d.lv <= 8 + Math.min(2, rk)); if (lv === 4) assert.equal(d.lv, 4); }
});
test('construction et amélioration', () => {
  const s = G.fresh(T0); s.eclats = 1e5;
  const { b } = G.build(s, 'nid', 3, 0, T0); assert.equal(G.housing(s), 6);
  G.tick(s, b.until); assert.equal(G.housing(s), 10);
  assert.ok(G.upgrade(s, b).err, 'bloqué par le Cœur');
  const c = s.buildings[0]; G.upgrade(s, c, T0); assert.equal(G.lvOf(s, 'coeur'), 1);
  G.tick(s, c.until); assert.equal(G.lvOf(s, 'coeur'), 2);
  assert.ok(G.upCost('coeur', 5) <= 5e5); assert.ok(BUILDINGS.coeur);
});

test('chaque amélioration tient dans la réserve accessible', () => {
  const s = G.fresh(T0);
  for (let c = 1; c < 10; c++) {
    s.buildings.forEach((b) => { b.lv = c; }); while (G.count(s, 'coffre') < G.maxCount(s, 'coffre')) s.buildings.push({ id: s.uid++, type: 'coffre', lv: c, q: 9, r: 9, pend: 0 });
    assert.ok(G.capE(s) >= G.upCost('coeur', c), `Cœur ${c + 1}: ${G.upCost('coeur', c)} > ${G.capE(s)}`);
  }
});

const avg = (level, mod = (d) => d) => [1, 2, 3, 4].reduce((p, i) => p + play(squad(level, i).map(mod), { ...raidSetup(level), seed: i }, i).pct(), 0) / 4;
test('campagne : 60 raids gagnables par l\'escouade attendue, sans mur', () => {
  assert.equal(STAGES.length, 60); assert.equal(new Set(STAGES.map((s) => s.name)).size, 60); assert.equal(STAGES.filter((s) => s.boss).length, 6);
  assert.ok(play(squad(0, 1), raidSetup(0)).stars() >= 1, 'raid 1 avec les deux dragons de départ');
  for (let i = 0; i < 60; i++) if (!STAGES[i].rule) { const p = avg(i); assert.ok(p > .5, `raid ${i + 1} : ${p}`); } // les raids uniques ont leur propre objectif, jugé plus bas
});
test('équilibrage : une escouade trop faible ou sans mélange réussit moins bien', () => {
  let weak = 0, good = 0; for (const L of [16, 26, 36, 46, 56]) { good += avg(L); weak += [1, 2, 3, 4].reduce((p, i) => p + play(squad(L, i, 7), { ...raidSetup(L), seed: i }, i).pct(), 0) / 4; }
  assert.ok(weak < good * .75, `${weak} contre ${good}`);
  const mono = play(Array.from({ length: 9 }, () => mk('R', 10)), raidSetup(35)); assert.ok(mono.stars() < 2);
});
test('boss : il faut l\'abattre, et son coup annoncé peut être brisé', () => {
  const B = new Battle({ ...raidSetup(9), army: squad(9, 1) }); let warn = 0;
  B.army.forEach((_, i) => { for (let r = 6; r < 12; r += .5) if (B.deploy(i, r, i * .4)) break; });
  while (!B.over) { B.step(1 / 30); warn += B.events.filter((e) => e.k === 'warn').length; B.events.length = 0; if (!B.coreDown()) assert.equal(B.stars(), 0); }
  assert.ok(warn > 0); const S = raidSetup(9), A = { ...S, army: squad(9, 1), log: B.log, ticks: B.tick }; assert.deepEqual(resim(A), resim(A)); assert.equal(resim(A).pct, B.pct());
});
test('biomes : bonus, malus et manteau', () => {
  assert.ok(biomeFactor('cendre', mk('B')) > 1 && biomeFactor('cendre', mk('G')) < 1); assert.equal(biomeFactor('cendre', { ...mk('G'), relic: { k: 'manteau', r: 1 } }), 1);
  for (const k of ['up', 'down']) assert.equal(new Set(Object.values(BIOMES).map((b) => b[k])).size, 6);
});
test('éveil, reliques et forge', () => {
  const s = G.fresh(T0); s.eclats = 1e6; ELS.forEach((e) => { s.ess[e] = 999; });
  const d = s.dragons[0], t = G.addDragon(s, { ...mk('B'), g: [9, 0, 0] }).d; assert.ok(G.wake(s, d).err, 'niveau trop bas'); d.lv = 8; assert.ok(G.feed(s, d).err);
  s.team = [t.id]; assert.ok(G.wake(s, d).err, 'jumeau en escouade protégé'); s.team = [];
  const hp = stats(d).hp, n = s.dragons.length; assert.ok(G.wake(s, d).d); assert.equal(s.dragons.length, n - 1); assert.ok(!s.dragons.includes(t)); assert.equal(d.g[0], 9); assert.ok(stats(d).hp > hp); assert.ok(!G.feed(s, d).err); assert.ok(cleanDragon(d));
  for (let i = 0; i < 3; i++) G.addRelic(s, { k: 'croc', r: 1 }); const { x } = G.forge(s, 'croc', 1); assert.deepEqual([x.r, s.relics.length], [2, 1]);
  const dmg = stats(d).dmg; G.equip(s, d, x.id); assert.ok(stats(d).dmg > dmg); assert.equal(s.relics.length, 0); G.release(s, d); G.addDragon(s, mk('B')); G.release(s, d); assert.equal(s.relics.length, 1, 'relique rendue');
  assert.equal(cleanDragon({ ...mk('B'), lv: 11 }), null); assert.equal(cleanDragon({ ...mk('B'), relic: { k: 'x', r: 1 } }), null); assert.ok(relicDrop(59, () => 0).r === 4);
});
test('missions : renouvelées chaque jour, payées une fois', () => {
  const s = G.fresh(T0), M = rollMissions(s, new Date(2027, 0, 4)); assert.equal(M.day.l.length, 3); assert.equal(rollMissions(s, new Date(2027, 0, 4)).day, M.day); assert.notEqual(rollMissions(s, new Date(2027, 0, 5)).day, M.day);
  rollMissions(s); assert.equal(s.mis.day.k, dayKey()); const m = s.mis.day.l[0]; assert.equal(G.claimMission(s, false, 0), null); G.bump(s, m.c, m.goal); assert.ok(G.toClaim(s) >= 1); assert.ok(G.claimMission(s, false, 0)); assert.equal(G.claimMission(s, false, 0), null);
});
test('ancienne sauvegarde : rien de perdu', () => {
  const s = G.fresh(T0); for (const k of ['stat', 'feat', 'relics', 'mis', 'skin']) delete s[k]; s.stars = [3, 2, ...Array(10).fill(0)]; s.eclats = 777;
  const m = G.migrate(JSON.parse(JSON.stringify(s))); assert.equal(m.stars.length, 60); assert.equal(m.stat.star, 5); assert.equal(m.eclats, 777); assert.equal(m.dragons.length, 2); assert.deepEqual(m.skin, cleanSkin(null)); assert.ok(G.toClaim(m) >= 0);
});
test('incursion et réactions', () => {
  const s = G.fresh(T0); G.setGuard(s, s.buildings.find((b) => b.type === 'perchoir'), s.dragons[0].id);
  const B = new Battle({ base: G.homeBase(s), army: incursion(0, 4), player: 'def', waves: true });
  while (!B.over) B.step(1 / 30);
  assert.ok(!B.coreDown(), 'la première incursion doit être tenable');
  assert.ok(stats(mk('BM')).hp > stats(mk('B')).hp);
});

test('nids : places limitées, tous les dragons mélangés, places stables', () => {
  const s = G.fresh(), base = s.dragons[0];
  s.buildings.push({ id: s.uid++, type: 'nid', q: 3, r: 0, lv: 2 });
  while (s.dragons.length < G.housing(s)) s.dragons.push({ ...base, id: s.uid++, sp: ['O', 'G', 'BM'][s.dragons.length % 3] });
  const N = G.nests(s); assert.deepEqual(N.map((n) => n.cap), [6, 8]); assert.equal(N.reduce((p, n) => p + n.cap, 0), G.housing(s));
  assert.deepEqual(N.map((n) => n.list.length), [6, 8]); assert.ok(new Set(N[1].list.map((d) => d.sp)).size > 1);
  const before = N[0].list.map((d) => d.id); s.dragons.pop(); assert.deepEqual(G.nests(s)[0].list.map((d) => d.id), before);
});

test('remparts : débloqués au Cœur 2, posés seuls, reprisables, validés', () => {
  const s = G.fresh(T0); s.eclats = 1e5; assert.ok(G.raise(s, T0).err, 'Cœur trop bas'); s.buildings[0].lv = 2;
  const { b } = G.raise(s, T0); assert.equal(G.busy(s), 1); assert.equal(G.segMax(s), 0); assert.ok(!G.homeBase(s).some((x) => x.type === 'rempart'));
  G.tick(s, b.until); assert.ok(b.seg.length >= 6 && b.seg.length <= wallMax(1)); assert.ok(b.seg.every(okEdge)); assert.equal(new Set(b.seg.map(String)).size, b.seg.length);
  const base = G.homeBase(s), W = base.at(-1); assert.equal(W.type, 'rempart'); assert.deepEqual(cleanBase(base), base.map((x) => (x.guard === undefined && x.type !== 'rempart' ? { ...x, guard: null } : x)));
  const bad = (f) => { const x = JSON.parse(JSON.stringify(base)); f(x.at(-1), x); return cleanBase(x); };
  for (const f of [(w) => { w.lv = 3; }, (w) => { w.seg.push(w.seg[0]); }, (w) => { w.seg[0] = [9, 9, 0]; }, (w) => { w.seg[0] = [0, 0, 3]; }, (w) => { w.seg = 'x'; }, (w, x) => { x.push({ ...w }); }, (w) => { w.seg = Array.from({ length: 20 }, (_, i) => [i % 5 - 2, i / 5 | 0, 0]); }]) assert.equal(bad(f), null);
  const e = b.seg[0]; G.dropSeg(s, e); assert.equal(G.segAt(s, e), -1); assert.ok(!G.addSeg(s, e).err); assert.ok(G.addSeg(s, e).err);
  assert.ok(G.migrate(JSON.parse(JSON.stringify(G.fresh(T0)))).wall === undefined);
});
test('remparts : ils freinent l\'attaque sans la bloquer, et tombent sous les coups', () => {
  assert.deepEqual(edgeOf(0, 0, -1, 0), [-1, 0, 0]); let bare = 0, wall = 0, broken = 0;
  for (let L = 7; L < 60; L++) for (let i = 0; i < 4; i++) { // 212 combats : sur moins, le hasard domine
    const S = raidSetup(L), nu = S.base.filter((b) => b.type !== 'rempart'), lv = S.base.find((b) => b.type === 'rempart').lv;
    bare += play(squad(L, i + 1), { ...S, base: nu, seed: i }, i).pct() / 212; const B = play(squad(L, i + 1), { ...S, base: [...nu, { type: 'rempart', lv, seg: enclose(nu, wallMax(lv)) }], seed: i }, i); wall += B.pct() / 212; broken += B.walls.length - B.up;
  }
  assert.ok(wall < bare - .01 && wall > bare - .22, `${wall} contre ${bare}`); assert.ok(broken > 212);
  const S = raidSetup(30), a = { ...S, army: squad(30, 2) }, B = play(a.army, S, 1), r = resim({ ...a, log: B.log, ticks: B.tick }); assert.equal(r.pct, B.pct(), 'le serveur retrouve le même combat');
});
test('remparts : on ne lâche pas de dragon dans une enceinte fermée', () => {
  const base = [{ type: 'coeur', lv: 2, q: 0, r: 0 }], R2 = []; for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) for (const [i, [a, b]] of [[1, 0], [0, 1], [-1, 1]].entries()) { const d = (x, y) => Math.max(Math.abs(x), Math.abs(y), Math.abs(x + y)); if ((d(q, r) <= 2) !== (d(q + a, r + b) <= 2)) R2.push([q, r, i]); }
  const B = new Battle({ base: [...base, { type: 'rempart', lv: 2, seg: R2 }], army: [mk('B')] }); assert.equal(B.inside.size, 19); assert.ok(!B.canDeploy(0, 3)); assert.ok(B.canDeploy(0, 5.5)); assert.ok(new Battle({ base, army: [mk('B')] }).canDeploy(0, 3));
});

test('raretés : elles fixent l\'attaque maximale, l\'espèce seule ne suffit pas', () => {
  const at = (sp, ra) => maxAtk({ ...mk(sp), ra }); for (const sp of SPECIES_IDS) assert.ok(at(sp, 1) < at(sp, 2) && at(sp, 2) < at(sp, 3));
  const mean = (t, ra) => { const l = SPECIES_IDS.filter((s) => SPECIES[s].tier === t); return l.reduce((p, s) => p + at(s, ra), 0) / l.length; };
  assert.ok(mean(2, 3) > mean(3, 1), 'un alliage légendaire dépasse une trinité commune'); assert.ok(mean(4, 3) > mean(3, 3)); for (const t of [1, 2]) assert.ok(Math.abs(mean(t, 3) / mean(3, 3) - 1) < .3, `rang ${t} dépassé ou trop fort : ${mean(t, 3) / mean(3, 3)}`);
  assert.equal(stats({ ...mk('B', 9), ra: 3 }).hp, stats(mk('B', 9)).hp, 'la vie ne change pas');
  const D = (ra) => ({ ...mk('B'), ra }), p = (a, b, o) => rarity(D(a), D(b), o); for (const o of [{}, { lab: 10, dry: 99 }]) for (const a of [1, 2, 3]) for (const b of [1, 2, 3]) { const x = p(a, b, o); assert.ok(Math.abs(x[0] + x[1] + x[2] - 1) < 1e-9 && x.every((v) => v > 0)); }
  assert.ok(p(3, 3)[2] > p(1, 3)[2] && p(1, 3)[2] > p(1, 1)[2] && p(1, 1, { dry: 30 })[2] > p(1, 1)[2]);
  const r = rngFrom(9), c = [0, 0, 0]; for (let i = 0; i < 6000; i++) c[breed(D(1), D(1), {}, r).ra - 1]++; assert.ok(Math.abs(c[2] / 6000 - .03) < .01 && Math.abs(c[1] / 6000 - .17) < .02, String(c));
});
test('raretés : anciens nacrés promus, sans perte ; validation et surnoms', () => {
  const s = G.fresh(T0); delete s.dragons[0].ra; s.dragons[0].pearl = true; const m = G.migrate(JSON.parse(JSON.stringify(s))); assert.equal(m.dragons[0].ra, 3); assert.equal(m.dragons[1].ra, 1);
  for (const lv of [1, 5, 10]) assert.ok(power({ ...mk('B', lv), ra: 3 }) >= Math.floor(power(mk('B', lv)) * 1.1) - 1, 'jamais moins fort que l\'ancien nacré');
  assert.equal(cleanDragon({ ...mk('B'), ra: 4 }), null); assert.equal(cleanDragon({ ...mk('B'), ra: 2, name: 'Zed' }).name, undefined); assert.equal(cleanDragon({ ...mk('B'), pearl: true }).ra, 3);
  assert.equal(cleanNick('  Petit   Feu '), 'Petit Feu'); assert.equal(cleanNick('<b>x</b>'), null); assert.equal(cleanNick('x'.repeat(15)), null); assert.equal(cleanNick(''), '');
});

test('nacrés : très rares, décoratifs, jamais perdus', () => {
  const r = rngFrom(4), D = (pearl) => ({ ...mk('B', 5), ra: 2, pearl }), rate = (a, b) => { let k = 0; for (let i = 0; i < 20000; i++) k += !!breed(a, b, {}, r).pearl; return k / 20000; };
  const x = rate(D(false), D(false)), y = rate(D(true), D(false)); assert.ok(x > .003 && x < .007, x); assert.ok(y > .015 && y < .025, y);
  assert.deepEqual(stats(D(true)), stats(D(false))); assert.equal(power(D(true)), power(D(false))); assert.equal(cleanDragon(D(true)).pearl, true); assert.equal(cleanDragon({ ...D(false), pearl: 'x' }).pearl, undefined);
  const s = G.fresh(T0); delete s.dragons[0].ra; s.dragons[0].pearl = true; s.dragons[1].ra = 3; delete s.nacre; const m = G.migrate(JSON.parse(JSON.stringify(s))); assert.ok(m.dragons[0].pearl && m.dragons[1].pearl);
  m.dragons.push({ ...mk('S'), id: 99, ra: 3, pearl: undefined }); assert.ok(!G.migrate(JSON.parse(JSON.stringify(m))).dragons[2].pearl, 'rendu une seule fois');
  const a = m.dragons[0], c = G.addDragon(m, { ...mk('B'), ra: 1 }).d; G.addDragon(m, { ...mk('B'), ra: 1, pearl: true }); assert.equal(G.twin(m, a), c, 'un nacré n\'est jamais sacrifié en premier');
});

test('épreuves : règles remplissables, sceau à briser, Mélandrake exclu, gagnables', () => {
  let w = 0, k = 0;
  TRIALS.forEach((t, i) => {
    assert.ok(ruleText(t.rule).length); assert.ok(!ruleOk(t.rule, mk(PRISM))); for (const e of ruleEls(t.rule)) assert.ok(SPECIES_IDS.some((s) => s.includes(e) && ruleOk(t.rule, mk(s))), t.name);
    let one = 0; for (let j = 0; j < 6; j++) { const q = trialSquad(i, j + 1); assert.equal(ruleBlock(t.rule, q), null, t.name); const s = play(q, trialSetup(i), j).stars() > 0; one += s; w += s; k++; } assert.ok(one > 0, `${t.name} jamais gagnée`);
  });
  assert.ok(w / k > .6 && w / k < .97, w / k);
  assert.match(ruleBlock(TRIALS[0].rule, [mk('R')]), /Braise, Marée/); assert.ok(ruleBlock(TRIALS[8].rule, [mk('B'), mk('B')]));
  const B = new Battle({ ...trialSetup(0), army: [{ ...mk('BM', 10), rk: 3 }] }), c = B.core(), hp = c.hp; B.deploy(0, 0, 9.5); B.gauge = GAUGE; B.cast('B', 'O', c.x, c.y); assert.equal(c.hp, hp, 'scellé'); B.gauge = GAUGE; B.cast('B', 'M', c.x, c.y); assert.equal(c.seal.n, 1); B.gauge = GAUGE; B.cast('B', 'M', c.x, c.y); assert.equal(c.seal, null); B.gauge = GAUGE; B.cast('B', 'O', c.x, c.y); assert.ok(c.hp < hp);
});
test('épreuves : récompenses, œuf rare une seule fois, épreuve du jour stable', () => {
  const s = G.fresh(T0), a = G.endTrial(s, 0, 3), n = s.eggs.length; assert.ok(a.first && a.relic && n === 1 && s.eggs[0].d.ra === 2); const b = G.endTrial(s, 0, 3); assert.ok(!b.first && !b.egg && s.eggs.length === n && b.e < a.e / 4);
  const d = new Date(2027, 0, 4); assert.deepEqual(dailyTrial(s, d), dailyTrial(s, d)); assert.ok(ruleEls(TRIALS[dailyTrial(s, d).i].rule).every((e) => 'BM'.includes(e)));
  G.dayTrial(s); assert.equal(G.endTrial(s, 'jour', 2).first, true); assert.equal(G.endTrial(s, 'jour', 2).first, false);
});
test('mini-jeux : parties bornées, récompenses limitées par jour', () => {
  for (const C of [Vol, Festin]) for (let s = 1; s < 8; s++) { const g = new C('BM', s); let n = 0; while (!g.over && n++ < 9000) { if (C === Vol && g.y < 50) g.tap(); g.step(1 / 60); } assert.ok(g.over && Number.isFinite(g.score)); }
  assert.equal(medal('memoire', memScore(2, 30)), 3); assert.equal(medal('vol', 0), 0);
  const s = G.fresh(T0); s.eclats = 0; const d = s.dragons[0]; for (let i = 0; i < GAME_PAID; i++) assert.ok(G.endGame(s, 'vol', 999, d).e > 0); const e = s.eclats, r = G.endGame(s, 'vol', 1200, d); assert.ok(!r.paid && r.best && s.eclats === e); assert.equal(G.gameLeft(s, 'vol'), 0);
  const old = G.fresh(T0); delete old.trials; delete old.games; const m = G.migrate(JSON.parse(JSON.stringify(old))); assert.equal(m.trials.length, TRIALS.length); assert.deepEqual(m.games, {});
});
test('doublons : on garde les meilleurs et tout ce qui est précieux', () => {
  const s = G.fresh(T0), add = (o) => G.addDragon(s, { ...mk('BM', 3), ra: 1, ...o }).d; const best = add({ lv: 9 }), junk = [add({}), add({}), add({ lv: 2 })], keep = [add({ ra: 3 }), add({ pearl: true }), add({ name: 'Zed' }), add({ fav: true })];
  const l = G.dupes(s, 1); assert.ok(junk.every((d) => l.includes(d)) && keep.every((d) => !l.includes(d))); assert.ok(l.includes(best), 'un légendaire de même espèce est le meilleur'); assert.ok(!G.dupes(s, 2).includes(best));
  const r = G.releaseMany(s, G.dupes(s, 2).map((d) => d.id)); assert.ok(r.n >= 3 && keep.every((d) => s.dragons.includes(d))); assert.ok(G.release(s, keep[3]).err); assert.notEqual(G.twin(s, best), keep[3]);
});

test('raids uniques : plus de la moitié de la campagne, variés, gagnables par une escouade qui suit la règle', () => {
  const U = STAGES.map((s, L) => ({ ...s, L })).filter((s) => s.rule); assert.ok(U.length > 30); assert.ok(new Set(U.map((s) => JSON.stringify(s.rule))).size > 28, 'peu de répétitions');
  let w = 0; for (const s of U) { let one = 0; for (let j = 0; j < 4; j++) { const q = ruleSquad(s.rule, j + 1, s.L, s.L); assert.equal(ruleBlock(s.rule, q), null, s.name); one += play(q, { ...raidSetup(s.L), seed: j }, j).stars() > 0; } assert.ok(one > 0, `${s.name} jamais gagné`); w += one; } assert.ok(w / U.length / 4 > .75, w / U.length / 4);
});
test('raids uniques : captif, pillage, renforts, air toxique et contournement', () => {
  const at = (k) => STAGES.findIndex((s) => s.rule?.[k]), go = (L, army) => new Battle({ ...raidSetup(L), army }), run = (B, f) => { for (let i = 0; i < 1500 && !B.over; i++) { B.step(1 / 30); B.events.length = 0; f?.(B); } return B; }, big = (sp) => ({ ...mk(sp, 10), rk: 3 });
  let B = go(at('captive'), [big('BM')]); const n = B.ents.find((e) => e.captive); assert.ok(n); B.deploy(0, 0, 11.5); n.hp = 1; run(B); assert.ok(B.freed && B.freed.side === 'att');
  B = go(at('loot'), [big('BM')]); assert.ok(B.ents.some((e) => e.prize)); B.ents.forEach((e) => { if (!e.prize) e.hp = 0; }); assert.equal(B.stars(), 0, 'jarres debout'); B.ents.forEach((e) => { e.hp = 0; }); assert.equal(B.stars(), 3);
  B = go(at('spawn'), [big('R')]); B.deploy(0, 0, 11.5); let foes = 0; run(B, () => { foes = Math.max(foes, B.ents.filter((e) => e.d && e.side === 'def' && e.hp > 0).length); }); assert.ok(foes > 0 && foes <= 6);
  const L = at('toxic'), hurt = (sp) => { const b = go(L, [big(sp)]); b.ents.forEach((e) => { e.dmg = 0; }); b.deploy(0, 0, 11.5); for (let i = 0; i < 120; i++) b.step(1 / 30); return b.army[0].ent.hp / b.army[0].ent.max; }; assert.equal(hurt('S'), 1); assert.ok(hurt('B') < .95);
  const s = G.fresh(T0), c = at('captive'); s.stars[c - 1] = 1; assert.ok(G.raidOpen(s, c) && G.raidOpen(s, c + 1) && !G.raidOpen(s, c + 2)); assert.ok(!G.raidOpen(Object.assign(G.fresh(T0), { stars: STAGES.map((_, i) => +(i === 8)) }), 10), 'un boss ne se contourne pas');
  assert.ok(G.rescue(s, c)); assert.equal(G.rescue(s, c), null); assert.equal(s.eggs.length, 1);
});

test('guide : chaque « ? » mène à un article, aucun chiffre cassé', async () => {
  const { readFileSync } = await import('node:fs'), l = guide((e) => e), ui = readFileSync(new URL('../js/ui.js', import.meta.url), 'utf8'); assert.ok(l.length >= 15); assert.equal(new Set(l.map((x) => x.id)).size, l.length);
  for (const [, a] of ui.matchAll(/ask\('(\w+)'\)/g)) assert.ok(l.some((x) => x.id === a), a); for (const x of l) assert.ok(!/NaN|undefined|Infinity|\[object/.test(x.h), x.id);
});

test('forteresses : chaque base est posable, complète et variée', () => {
  const seen = new Set();
  for (let L = 0; L < 90; L++) {
    const b = enemyBase(L), W = b.find((x) => x.type === 'rempart'), l = b.filter((x) => x !== W), id = planOf(L); if (id) { assert.ok(PLANS[id], id); assert.ok(W.seg.length > 20); if (L > 4 && L < 60) assert.notEqual(id, planOf(L - 1)); seen.add(id); } else assert.ok(!W);
    assert.equal(new Set(l.map((x) => x.q + ',' + x.r)).size, l.length, `raid ${L + 1}`); assert.equal(l.filter((x) => x.type === 'coeur' || x.type === 'boss').length, 1); assert.ok(l.every((x) => hexDist(x, { q: 0, r: 0 }) <= 4));
    if (W) { assert.ok(W.seg.every(okEdge)); assert.equal(new Set(W.seg.map(String)).size, W.seg.length); } assert.deepEqual(b, enemyBase(L));
  }
  assert.equal(seen.size, Object.keys(PLANS).length);
});

test('imprévus : jamais plus de quatre raids sans, jamais deux fois le même, payés une seule fois', async () => {
  const { EVENTS, eventMedal, EDGE } = await import('../js/content.js'), G2 = await import('../js/state.js'), S = G2.fresh(), rnd = rngFrom(4); S.stars.fill(1, 0, 5); S.found.SO = 1; let gap = 0, last = null, seen = new Set(), n = 0;
  for (let i = 0; i < 400; i++) { G2.rollEvent(S, rnd); gap++; if (!S.evt.k) { assert.ok(gap < 4); continue; } const k = S.evt.k; assert.notEqual(k, last); last = k; seen.add(k); gap = 0; n++; S.eclats = 0; const e0 = 0, r = G2.endEvent(S, k, 1e3, 10); assert.equal(r.c, 3); assert.ok(S.eclats > e0); assert.equal(G2.endEvent(S, k, 1e3, 10).e, 0); }
  assert.equal(seen.size, 4); assert.ok(n > 110 && n < 170, n); assert.equal(eventMedal('enigme', 0), 0); assert.deepEqual(EDGE, [1, 1, .97, .94]); assert.equal(Object.keys(EVENTS).length, 4);
});
test('rangs : le don d\'un pur ne se cumule pas et touche ses porteurs, les simples s\'éveillent plus', async () => {
  const { boost, GIFT_PUR } = await import('../js/data.js'), { maxRank } = await import('../js/content.js'), D = (sp) => ({ sp }), t = D('BMS');
  assert.equal(boost([t, D('B'), D('B'), D('G')], t).hp, 1 + GIFT_PUR); assert.ok(Math.abs(boost([t, D('B'), D('M'), D('S')], t).dmg - 1 - 3 * GIFT_PUR) < 1e-9);
  assert.equal(boost([t, D('B')], D('B')).hp, 1); assert.deepEqual(['B', 'BM', 'BMS', 'BMSOGR'].map((s) => maxRank(D(s))), [5, 4, 3, 3]);
});

test('essences : cachées jusqu\'au premier dragon éclos, même avec du stock', async () => {
  const S = G.fresh(); assert.deepEqual(G.knownEls(S), ['B', 'M']); S.ess.L = 9; S.eggs.push({ d: mk('S') }); assert.deepEqual(G.knownEls(S), ['B', 'M']); S.found.SO = 1; assert.deepEqual(G.knownEls(S), ['B', 'M', 'S', 'O']);
  const { guide } = await import('../js/guide.js'), h = guide((e) => e, ['B', 'M']).find((x) => x.id === 'essences').h; assert.ok(!/Lumière|Givre|Sylve/.test(h));
});
