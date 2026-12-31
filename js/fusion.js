// Le cœur du jeu : ce que donne le mélange de deux dragons. Fonctions pures.
import { RELIC_V, maxRank } from './content.js';
import { SPECIES_K } from './balance.js';
import { ELS, SPECIES, SPECIES_IDS, TRAITS, TIER_POWER, ELEMENTS, RARE, raOf, key, accordOf, MASTER } from './data.js';

// Part de chaque complexité (1, 2, 3 essences, prisme) selon le nombre d'essences réunies.
export const SIZE_SHARE = {
  1: { 1: 1 },
  2: { 1: .28, 2: .72 },
  3: { 1: .06, 2: .5, 3: .44 },
  4: { 2: .42, 3: .58 },
  5: { 2: .28, 3: .72 },
  6: { 2: .2, 3: .68, 4: .12 },
  7: { 2: .18, 3: .66, 4: .16 },
  8: { 2: .15, 3: .55, 4: .3 },
};

export const ACCORD_K = 3; // un accord secret triple les chances de son espèce
export const union = (a, b) => key([...SPECIES[a].els, ...SPECIES[b].els]);

/** Chances de chaque espèce, triées. opts : { lab, catEl, catN, pity, found, daily } */
export function odds(a, b, { lab = 1, catEl = null, catN = 0, pity = 0, found = {}, daily = null, first = false } = {}) {
  const U = union(a, b), A = SPECIES[a].els, B = SPECIES[b].els;
  // Lumière et Ombre ne donnent pas toutes les trinités, et le Prisme veut les six autres : on ne garde que les rangs possibles.
  const share = Object.fromEntries(Object.entries(SIZE_SHARE[U.length]).filter(([t]) => SPECIES_IDS.some((id) => SPECIES[id].tier === +t && SPECIES[id].els.every((e) => U.includes(e)))));
  const top = Math.max(...Object.keys(share).map(Number));
  const groups = {}, tuned = accordOf(a, b);
  for (const id of SPECIES_IDS) {
    const s = SPECIES[id];
    if (first && s.tier !== top) continue; // la première fusion donne toujours un mélange
    if (!share[s.tier] || !s.els.every((e) => U.includes(e))) continue;
    // Un alliage doit devoir quelque chose à chacun des parents.
    if (s.tier > 1 && !(s.els.some((e) => A.includes(e)) && s.els.some((e) => B.includes(e)))) continue;
    (groups[s.tier] ||= []).push(id);
  }
  const w = {};
  for (const [tier, ids] of Object.entries(groups)) for (const id of ids) {
    let x = share[tier] / ids.length;
    if (+tier === top && top > 1) x *= 1 + .18 * (lab - 1);
    if (SPECIES[id].tier < 4 && catEl && U.includes(catEl) && id.includes(catEl)) x *= 1 + 1.2 * catN;
    if (!found[id]) x *= 1 + .25 * pity;
    if (id === daily) x *= 2;
    if (id === tuned) x *= ACCORD_K;
    w[id] = x;
  }
  const sum = Object.values(w).reduce((p, c) => p + c, 0);
  return Object.entries(w).map(([id, x]) => ({ id, p: x / sum })).sort((p, q) => q.p - p.p);
}

export function pick(list, rnd) {
  let x = rnd();
  for (const o of list) if ((x -= o.p) < 0) return o.id;
  return list[list.length - 1].id;
}

const TRAIT_IDS = Object.keys(TRAITS);
export function newDragon(sp, rnd = Math.random, extra = {}) {
  const gene = () => 1 + Math.floor(rnd() * 4);
  return { sp, lv: 1, g: [gene(), gene(), gene()], trait: TRAIT_IDS[Math.floor(rnd() * TRAIT_IDS.length)], ra: 1, ...extra };
}

/** Chances de [commun, rare, légendaire] : les parents rares, le creuset et la malchance passée aident. */
export function rarity(a, b, { lab = 1, dry = 0 } = {}) {
  const P = [raOf(a), raOf(b)], n2 = P.filter((x) => x === 2).length, n3 = P.filter((x) => x === 3).length, k = 1 + .04 * (lab - 1) + (a.sp && accordOf(a.sp, b.sp) ? .6 : 0);
  const L = Math.min(.3, (.03 + .01 * n2 + .05 * n3) * k + .002 * Math.min(50, dry)), R = Math.min(.5, (.17 + .08 * (n2 + n3)) * k); return [1 - L - R, R, L];
}
/** Robe nacrée : purement décorative, une naissance sur 200, un peu plus avec un parent nacré. */
export const pearlOdds = (a, b) => (a.pearl || b.pearl ? .02 : .005);
/** Le petit : espèce tirée selon les chances, gènes hérités avec mutations. */
export function breed(a, b, opts, rnd = Math.random) {
  const sp = pick(odds(a.sp, b.sp, opts), rnd);
  const g = a.g.map((x, i) => {
    const y = b.g[i], m = rnd();
    const base = rnd() < .5 ? Math.max(x, y) : Math.round((x + y) / 2);
    return Math.max(0, Math.min(10, base + (m < .06 ? 2 : m < .36 ? 1 : m > .92 ? -1 : 0)));
  });
  const t = rnd();
  const trait = t < .4 ? a.trait : t < .8 ? b.trait : TRAIT_IDS[Math.floor(rnd() * TRAIT_IDS.length)];
  const [, R, L] = rarity(a, b, opts), x = rnd();
  return { sp, lv: 1, g, trait, ra: x < L ? 3 : x < L + R ? 2 : 1, ...(rnd() < pearlOdds(a, b) && { pearl: true }) };
}

export function stats(d) {
  const s = SPECIES[d.sp], avg = (k) => s.els.reduce((p, e) => p + ELEMENTS[e][k], 0) / s.els.length;
  const m = TIER_POWER[s.tier] * (1 + .13 * (d.lv - 1)) * (1 + .15 * (d.rk || 0)) * (SPECIES_K[d.sp] || 1);
  const R = (k, f = 1) => (d.relic?.k === k ? RELIC_V[d.relic.r] * f : 0);
  const votes = {};
  for (const e of s.els) votes[ELEMENTS[e].pref] = (votes[ELEMENTS[e].pref] || 0) + 1;
  const best = Object.entries(votes).sort((x, y) => y[1] - x[1]);
  const pref = best.length > 1 && best[0][1] === best[1][1] ? 'proche' : best[0][0];
  return {
    hp: Math.round(320 * avg('hp') * m * (1 + .05 * d.g[0]) * (d.trait === 'cuirasse' ? 1.2 : 1) * (1 + R('ecaille', 1.2))),
    dmg: Math.round(24 * avg('dmg') * m * (1 + RARE[raOf(d)].atk * Math.min(1, .5 + .5 * (d.lv - 1) / 24)) * (1 + .05 * d.g[1]) * (d.trait === 'feroce' ? 1.15 : 1) * (1 + R('croc') + R('manteau', .6))),
    spd: 2.1 * avg('spd') * (1 + .04 * d.g[2]) * (d.trait === 'veloce' ? 1.25 : 1),
    rng: avg('rng') * (d.trait === 'perçant' ? 1.25 : 1) * (1 + R('oeil')),
    react: (s.tier === 2 ? MASTER : 1) * (d.trait === 'alchimiste' ? 1.3 : 1) * (1 + R('prisme', 1.5)),
    leech: (d.trait === 'vorace' ? .15 : 0) + R('calice', .8), guardShield: (d.trait === 'tenace' ? .25 : 0) + R('egide', 1.5), rate: 1 + R('hate', .9),
    pref,
  };
}
/** Attaque au bout de sa vie (dernier niveau, tous ses éveils), sans relique : c'est la rareté qui la décide. */
export const maxAtk = (d, ra = raOf(d)) => stats({ ...d, ra, lv: 10 + 5 * maxRank(d), rk: maxRank(d), relic: null }).dmg;
export const power = (d) => { const s = stats(d); return Math.round(Math.sqrt(s.hp * s.dmg * s.rate) * (.8 + s.spd / 10) / 2); };

/** Mélange du jour : le même pour tout le monde à une date donnée. */
export function dailySpecies(date = new Date()) {
  const n = date.getFullYear() * 372 + date.getMonth() * 31 + date.getDate();
  const ids = SPECIES_IDS.filter((id) => SPECIES[id].tier === 2 || SPECIES[id].tier === 3);
  return ids[(n * 17) % ids.length];
}
export { ELS };
