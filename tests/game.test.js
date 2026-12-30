import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES, SPECIES_IDS, REACTIONS, ELS, PRISM, rngFrom, reactionsOf, BUILDINGS } from '../js/data.js';
import { odds, breed, newDragon, union, stats } from '../js/fusion.js';
import * as G from '../js/state.js';
import { Battle, enemyBase, incursion, GAUGE, raidSetup, resim, relicDrop } from '../js/battle.js';
import { STAGES, BIOMES, rollMissions, biomeFactor, cleanSkin, dayKey } from '../js/content.js';
import { cleanDragon } from '../js/rules.js';
import { play, squad } from '../tools/tune.mjs';

const T0 = 1e12;
const mk = (sp, lv = 1) => ({ sp, lv, g: [2, 2, 2], trait: 'infatigable', pearl: false });

test('42 espèces, 15 réactions, noms uniques', () => {
  assert.equal(SPECIES_IDS.length, 42);
  assert.equal(Object.keys(REACTIONS).length, 15);
  assert.equal(new Set(SPECIES_IDS.map((i) => SPECIES[i].name)).size, 42);
  for (const id of SPECIES_IDS) for (const r of reactionsOf(id)) assert.ok(REACTIONS[r], r);
});

test('les chances somment à 1 et restent dans les essences des parents', () => {
  for (const a of SPECIES_IDS) for (const b of SPECIES_IDS) {
    const o = odds(a, b, { lab: 3, catEl: 'B', catN: 2, pity: 4 }), U = union(a, b);
    assert.ok(Math.abs(o.reduce((p, x) => p + x.p, 0) - 1) < 1e-9);
    for (const x of o) assert.ok(SPECIES[x.id].els.every((e) => U.includes(e)));
  }
});

test('tout le grimoire est atteignable depuis les six purs', () => {
  const have = new Set(ELS); let n = 0;
  while (n !== have.size) { n = have.size; for (const a of [...have]) for (const b of [...have]) for (const o of odds(a, b)) have.add(o.id); }
  assert.equal(have.size, 42);
});

test('le prisme exige les six essences ; le catalyseur oriente', () => {
  assert.ok(odds('BMS', 'OGR').some((o) => o.id === PRISM));
  assert.ok(!odds('BMS', 'OG').some((o) => o.id === PRISM));
  const p = (n) => odds('BM', 'SO', { catEl: 'O', catN: n }).filter((o) => o.id.includes('O')).reduce((s, o) => s + o.p, 0);
  assert.ok(p(3) > p(0) + .1);
});

test('gènes bornés', () => {
  const r = rngFrom(3); let a = newDragon('B', r), b = newDragon('M', r);
  for (let i = 0; i < 300; i++) { const c = breed(a, b, {}, r); assert.ok(c.g.every((x) => x >= 0 && x <= 10)); a = b; b = c; }
});

test('fusion, incubation, éclosion', () => {
  const r = rngFrom(1), s = G.fresh(T0, r), [a, b] = s.dragons;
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
  for (let i = 0; i < 60; i++) { const p = avg(i); assert.ok(p > .5, `raid ${i + 1} : ${p}`); }
});
test('équilibrage : une escouade trop faible ou sans mélange réussit moins bien', () => {
  let weak = 0, good = 0; for (const L of [16, 26, 36, 46, 56]) { good += avg(L); weak += avg(L, (d) => ({ ...d, lv: Math.max(1, d.lv - 7), rk: 0 })); }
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
  const d = s.dragons[0], t = G.addDragon(s, { ...mk('B'), g: [9, 0, 0] }).d; assert.ok(G.wake(s, d).err, 'niveau trop bas'); d.lv = 10; assert.ok(G.feed(s, d).err);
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
