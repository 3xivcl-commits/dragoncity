import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES, SPECIES_IDS, REACTIONS, ELS, PRISM, rngFrom, reactionsOf, BUILDINGS } from '../js/data.js';
import { odds, breed, newDragon, union, stats } from '../js/fusion.js';
import * as G from '../js/state.js';
import { Battle, enemyBase, incursion, GAUGE } from '../js/battle.js';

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
  for (let c = 1; c < 6; c++) {
    s.buildings.forEach((b) => { b.lv = c; });
    assert.ok(G.capE(s) >= G.upCost('coeur', c), `Cœur ${c + 1}: ${G.upCost('coeur', c)} > ${G.capE(s)}`);
  }
});

export function autoRaid(team, level) {
  const B = new Battle({ base: enemyBase(level), army: team, seed: 7 });
  team.forEach((_, i) => B.deploy(i, -7 + (i % 3) * .9, 4 + Math.floor(i / 3)));
  while (!B.over) { B.step(1 / 30); B.events.length = 0; const c = B.living('def')[0]; if (B.gauge >= GAUGE && c) B.cast('B', 'O', c.x, c.y); }
  return B;
}
test('équilibrage : le début est gagnable, la suite demande des fusions', () => {
  const start = autoRaid([mk('B'), mk('M'), mk('BM')], 0);
  assert.ok(start.stars() >= 1, 'raid 1 : ' + start.pct());
  assert.ok(autoRaid([mk('B'), mk('M')], 0).stars() >= 1, 'raid 1 avec les deux dragons de départ');
  const pures = autoRaid(['B', 'M', 'S', 'O', 'G', 'R', 'B', 'O'].map((x) => mk(x, 4)), 8);
  const tri = autoRaid(['BMR', 'BOR', 'MSR', 'BOG', 'OGR', 'BSR', 'BMO', 'SOR'].map((x) => mk(x, 7)), 11);
  assert.ok(pures.stars() < 2, 'purs trop forts'); assert.ok(tri.stars() >= 1, 'final : ' + tri.pct());
});
test('incursion et réactions', () => {
  const s = G.fresh(T0); G.setGuard(s, s.buildings.find((b) => b.type === 'perchoir'), s.dragons[0].id);
  const B = new Battle({ base: G.homeBase(s), army: incursion(0, 4), player: 'def', waves: true });
  while (!B.over) B.step(1 / 30);
  assert.ok(!B.coreDown(), 'la première incursion doit être tenable');
  assert.ok(stats(mk('BM')).hp > stats(mk('B')).hp);
});
