// Règle la difficulté par simulation : `node tools/tune.mjs` réécrit js/balance.js.
// Ordre : especes (deux fois), base, epreuves, puis sans argument pour la campagne.
// 1) puissance des espèces d'un même rang ; 2) force de chaque raid pour une escouade attendue à ce stade.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { SPECIES, SPECIES_IDS, ELS, PRIMES, rngFrom } from '../js/data.js';
import { Battle, enemyBase, GAUGE, raidSetup, trialSetup, plainForce, DAY_LV } from '../js/battle.js';
import { biomeOf, STAGES, TRIALS, ruleOk, ruleEls } from '../js/content.js';
import { SPECIES_K, STRENGTH, TRIAL_FORCE, TRIAL_DAY, BASE } from '../js/balance.js';

const PAIRS = [['B', 'R'], ['M', 'O'], ['O', 'G'], ['B', 'O'], ['M', 'G'], ['B', 'S']];
/** Joueur moyen : lâche tout sur un côté, puis mélange deux essences dès que possible. */
export function play(army, o, side = 0) {
  const B = new Battle({ ...o, army }), a = side * 1.7 + .4;
  army.forEach((_, i) => { for (let r = 6; r < 12.5; r += .5) if (B.deploy(i, Math.cos(a + (i % 3 - 1) * .16) * (r + (i / 3 | 0) * .4), Math.sin(a + (i % 3 - 1) * .16) * (r + (i / 3 | 0) * .4))) break; });
  while (!B.over) {
    B.step(1 / 30); B.events.length = 0;
    if (B.gauge >= GAUGE) { const own = new Set(B.living('att').flatMap((e) => e.els)), S = B.living('def').filter((e) => e.seal).sort((x, y) => (x.type === 'coeur') - (y.type === 'coeur')).find((e) => [...e.seal.k].every((x) => own.has(x))), p = S ? [...S.seal.k] : PAIRS.find((x) => x.every((e) => own.has(e))), t = S || B.living('att').map((e) => e.tg).find((x) => x?.hp > 0); if (p && t) B.cast(...p, t.x, t.y); }
  }
  return B;
}
/** Escouade attendue au raid `level`, sans optimisation particulière. */
export function squad(level, seed) {
  if (level === 0) return ['B', 'M'].map((sp) => ({ sp, lv: 1, rk: 0, g: [2, 2, 2], trait: 'infatigable' }));
  const rnd = rngFrom(seed * 31 + level), size = Math.min(9, 4 + Math.floor(level / 7)), els = level < 2 ? ['B', 'M', 'S'] : level < 4 ? ['B', 'M', 'S', 'O'] : level < 6 ? ['B', 'M', 'S', 'O', 'G'] : level < 14 ? PRIMES : level < 24 ? ELS.slice(0, 7) : ELS;
  return Array.from({ length: size }, (_, i) => {
    const tier = level < 2 ? (i ? 1 : 2) : level < 8 ? (i % 2 ? 1 : 2) : level < 18 ? (i % 3 ? 2 : 3) : [3, 2, 3, 3, 1, 3, 2, 3, 3][i]; // un pur pour son don, des alliages pour leurs réactions
    const pool = SPECIES_IDS.filter((s) => SPECIES[s].tier === tier && [...s].every((e) => els.includes(e))), lv = Math.max(1, Math.min(25, Math.round(1 + level * .4)));
    const g = Math.min(8, 2 + Math.floor(level / 9)); return { sp: pool[Math.floor(rnd() * pool.length)], lv, rk: Math.max(0, Math.ceil((lv - 10) / 5)), g: [g, g, g], trait: 'infatigable', ra: level > 44 && i === 0 ? 3 : level > 11 && i % 3 === 0 ? 2 : 1, ...(level > 12 && { relic: { k: ['croc', 'ecaille', 'prisme'][i % 3], r: Math.min(4, 1 + Math.floor(level / 18)) } }) };
  });
}
/** Escouade d'un joueur qui respecte la règle d'une épreuve, avec ce qu'on possède à ce stade. */
export const trialSquad = (i, seed, L = TRIALS[i].L) => ruleSquad(TRIALS[i].rule, seed, L, i);
export function ruleSquad(R, seed, L, i = 0) {
  const like = R.toxic || R.slow, rnd = rngFrom(seed * 77 + i), need = ruleEls(R), pool = (t) => SPECIES_IDS.filter((s) => SPECIES[s].tier === t && ruleOk(R, { sp: s })), out = [];
  for (const d of squad(L, seed).slice(0, R.size || 9)) {
    if (L < 6 && !R.tier && !need.length && !R.all) { out.push(d); continue; } // au tout début, on joue ce qu'on a
    let t = Math.min(SPECIES[d.sp].tier, R.tier || 3), l = pool(t).filter((s) => !R.uniq || !out.some((o) => o.sp === s)); if (!l.length) l = pool(Math.min(R.tier || 3, 2)); let sp = l[Math.floor(rnd() * l.length)];
    const miss = need.filter((e) => !out.some((o) => o.sp.includes(e))); if (miss.length) { const c = l.filter((s) => miss.some((e) => s.includes(e))); if (c.length) sp = c[Math.floor(rnd() * c.length)]; } else if (need.length && out.length % 2) { const c = l.filter((s) => need.some((e) => s.includes(e))); if (c.length) sp = c[Math.floor(rnd() * c.length)]; }
    if (like && out.length % 2 === 0) { const c = l.filter((s) => s.includes(like)); if (c.length) sp = c[Math.floor(rnd() * c.length)]; }
    out.push({ ...d, sp });
  }
  return out;
}
const mark = (R, st) => (R.loot ? (st > 0) * 3.5 : st); // un pillage se juge à la victoire : environ six sur dix
export const trialScore = (i, force, n = 16, o = {}) => { let p = 0; for (let j = 0; j < n; j++) p += mark(TRIALS[i].rule, play(trialSquad(i, j + 1, o.L), { ...trialSetup(i, { ...o, force }) }, j).stars()); return p / n; };
export const goal = (level) => (STAGES[level].boss ? .8 : .93 - .17 * (level % 10) / 9);
export const score = (level, force, n = 8) => { let p = 0; for (let i = 0; i < n; i++) p += play(squad(level, i + 1), { base: enemyBase(level), biome: biomeOf(level), force, seed: i }, i).pct(); return p / n; };

/** Raid unique de la campagne : jugé aux étoiles, avec une escouade qui suit la règle. */
export const uniqScore = (L, force, n = 14) => { let p = 0; for (let j = 0; j < n; j++) p += mark(STAGES[L].rule, play(ruleSquad(STAGES[L].rule, j + 1, L, L), { ...raidSetup(L), force, seed: j }, j).stars()); return p / n; };
function bisect(f, lo, hi, n) { for (let i = 0; i < n; i++) { const m = Math.sqrt(lo * hi); if (f(m)) lo = m; else hi = m; } return Math.sqrt(lo * hi); }
/** Force de base qu'une escouade d'une seule espèce peut détruire à 60 %. */
function worth(id) {
  const lv = 8, army = Array.from({ length: 5 }, () => ({ sp: id, lv, rk: 0, g: [4, 4, 4], trait: 'infatigable' }));
  return [12, 17, 23, 34].reduce((p, L) => p * bisect((k) => [0, 1, 2].reduce((s, i) => s + play(army, { base: enemyBase(L), force: k }, i).pct(), 0) / 3 > .6, .05, 6, 7), 1) ** .25;
}
if (!isMainThread) { parentPort.on('message', ([k, x]) => parentPort.postMessage(k === 'sp' ? worth(x) : k === 'ep' ? bisect((m) => trialScore(x[0], m * plainForce(x[1] ?? TRIALS[x[0]].L), x[1] ? 10 : 16, { L: x[1] }) > 2, .04, 6, 7) : k === 'raid' && STAGES[x].rule ? bisect((m) => uniqScore(x, m) > (STAGES[x].boss ? 2 : 2.15), .04, 5, 8) : bisect((m) => score(x, m) > goal(x), .04, 5, 9))); }
else if (process.argv[1]?.endsWith('tune.mjs')) {
  const run = (jobs) => new Promise((ok) => { const out = []; let i = 0, left = jobs.length; for (let w = 0; w < 4; w++) { const W = new Worker(new URL(import.meta.url), { workerData: 1 }); let j; const next = () => { if (i >= jobs.length) return W.terminate(); j = i++; W.postMessage(jobs[j]); }; W.on('message', (r) => { out[j] = r; if (!--left) ok(out); next(); }); next(); } });
  const save = (st, k, tr = TRIAL_FORCE, day = TRIAL_DAY, base = BASE) => writeFileSync(new URL('../js/balance.js', import.meta.url), `// GÉNÉRÉ par tools/tune.mjs : ne pas modifier à la main.\nexport const STRENGTH = [${st.map((x) => +x.toFixed(3)).join(', ')}];\nexport const SPECIES_K = ${JSON.stringify(k)};\n// Force de chaque épreuve, rapportée à celle du raid de même niveau.\nexport const TRIAL_FORCE = [${tr.map((x) => +x.toFixed(3)).join(', ')}];\nexport const TRIAL_DAY = ${JSON.stringify(day)};\n// Force des mêmes raids sans règle spéciale : référence des épreuves et de la Faille.\nexport const BASE = [${base.map((x) => +x.toFixed(3)).join(', ')}];\n`);
  if (process.argv[2] === 'especes') {
    const w = await run(SPECIES_IDS.map((s) => ['sp', s])), K = {};
    for (const T of [1, 2, 3, 4]) { const ids = SPECIES_IDS.filter((s) => SPECIES[s].tier === T), v = ids.map((s) => w[SPECIES_IDS.indexOf(s)]), m = Math.exp(v.reduce((p, x) => p + Math.log(x), 0) / v.length); console.log('rang', T, 'écart max/min', (Math.max(...v) / Math.min(...v)).toFixed(2), 'moyenne', m.toFixed(2)); ids.forEach((s, i) => { K[s] = +Math.max(.8, Math.min(1.3, (SPECIES_K[s] || 1) * (m / v[i]) ** .55)).toFixed(3); }); }
    save(STRENGTH, K);
  } else if (process.argv[2] === 'epreuves') { const n = TRIALS.length, all = await run([...TRIALS.map((_, i) => ['ep', [i]]), ...TRIALS.flatMap((_, i) => DAY_LV.map((L) => ['ep', [i, L]]))]), day = TRIALS.map((_, i) => all.slice(n + i * 5, n + i * 5 + 5).map((x) => +x.toFixed(3))); save(STRENGTH, SPECIES_K, all.slice(0, n), day); console.log(all.slice(0, n).map((x) => x.toFixed(2)).join(' ')); day.forEach((d, i) => console.log(i + 1, d.join(' '))); }
  else if (process.argv[2] === 'base') { const b = await run(STAGES.map((_, i) => ['nu', i])); save(STRENGTH, SPECIES_K, TRIAL_FORCE, TRIAL_DAY, b); console.log(b.map((x) => x.toFixed(2)).join(' ')); }
  else { const only = process.argv.slice(2).map(Number), some = only.length && await run(only.map((i) => ['raid', i])), st = only.length ? STRENGTH.map((x, i) => (only.includes(i) ? some[only.indexOf(i)] : x)) : await run(STAGES.map((_, i) => ['raid', i])); save(st, SPECIES_K); console.log(st.map((x) => x.toFixed(2)).join(' ')); }
}
