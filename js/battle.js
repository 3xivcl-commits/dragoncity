// Simulation des raids et des incursions, sans rendu. Les événements visuels sortent par `events`.
import { BUILDINGS, REACTIONS, SPECIES, ELS, STAGES, allHexes, hexDist, hexPos, key, rngFrom } from './data.js';
import { stats, newDragon } from './fusion.js';

export const DURATION = 100;
export const GAUGE = 100;
export const TPS = 30; // pas de simulation par seconde
// Racine carrée et produits seulement : hypot et ** peuvent différer d'un moteur JS à l'autre,
// or le serveur doit retrouver exactement le combat joué dans le navigateur.
const len = (x, y) => Math.sqrt(x * x + y * y);
const dist = (a, b) => len(a.x - b.x, a.y - b.y);
const pow = (b, n) => { let x = 1; while (n-- > 0) x *= b; return x; };

export class Battle {
  /** base : bâtiments ; army : dragons ; player : 'att' ou 'def' */
  constructor({ base, army, player = 'att', seed = 1, waves = false, script = null, endTick = Infinity }) {
    this.t = 0; this.over = false; this.events = []; this.player = player; this.gauge = 40; this.reactions = 0;
    this.tick = 0; this.log = []; this.script = script; this.cursor = 0; this.endTick = endTick;
    this.rnd = rngFrom(seed); this.ents = []; this.n = 0;
    this.army = army.map((d) => ({ d, used: false }));
    for (const b of base) {
      const e = this.#ent('def', hexPos(b.q, b.r), BUILDINGS[b.type].hp * pow(1.26, b.lv - 1));
      Object.assign(e, { type: b.type, lv: b.lv, q: b.q, r: b.r, building: true });
      if (b.type === 'perchoir') {
        const g = b.guard && stats(b.guard), k = b.guard?.trait === 'sentinelle' ? 1.3 : 1;
        Object.assign(e, { guard: b.guard, els: g ? SPECIES[b.guard.sp].els : ['R'], dmg: (g ? g.dmg * 1.1 : 14) * k * (1 + .12 * (b.lv - 1)), rng: g ? 3.4 + g.rng * .4 : 3.6, react: g ? g.react : 1 });
        e.hp = e.max = e.max + (g ? g.hp * .5 : 0);
      }
      if (b.type === 'coeur') Object.assign(e, { els: ['B'], dmg: 16 + 7 * b.lv, rng: 3.4, react: 1 });
    }
    this.total = this.ents.reduce((p, e) => p + e.max, 0);
    if (waves) this.army.forEach((a, i) => { a.at = 1 + Math.floor(i / 2) * 9; });
    this.waves = waves;
  }
  #ent(side, p, hp) {
    const e = { id: ++this.n, side, x: p.x, y: p.y, hp, max: hp, cd: .5, hits: 0, stun: 0, immune: 0, haste: 0, vuln: 0, crack: 0, burn: 0, burnT: 0, shield: 0, mark: null, markT: 0, rcd: 0 };
    this.ents.push(e); return e;
  }
  canDeploy(x, y) { return len(x, y) < 13 && this.ents.every((e) => !e.building || e.hp <= 0 || dist(e, { x, y }) > 1.9); }
  deploy(i, x, y) {
    const a = this.army[i];
    if (!a || a.used || this.over || !this.canDeploy(x, y)) return false;
    a.used = true;
    if (!this.waves) this.log.push([this.tick, 'd', i, x, y]);
    const s = stats(a.d), e = this.#ent('att', { x, y }, s.hp);
    Object.assign(e, { d: a.d, els: SPECIES[a.d.sp].els, dmg: s.dmg, rng: s.rng, spd: s.spd, pref: s.pref, react: s.react, dir: x > 0 ? -1 : 1, vorace: a.d.trait === 'vorace' });
    if (a.d.trait === 'tenace') e.shield = s.hp * .25;
    a.ent = e;
    this.events.push({ k: 'deploy', x, y });
    return true;
  }
  /** Résonance : le joueur mélange lui-même deux essences sur le terrain. */
  cast(e1, e2, x, y) {
    if (this.gauge < GAUGE || e1 === e2 || this.over) return false;
    const mine = this.ents.filter((e) => e.side === this.player && e.hp > 0 && e.dmg);
    if (!mine.length) return false;
    this.gauge = 0;
    this.log.push([this.tick, 'c', e1, e2, x, y]);
    this.#react(key([e1, e2]), { side: this.player, dmg: 2.4 * Math.max(...mine.map((e) => e.dmg)), react: 1 }, x, y, 1.35);
    return true;
  }
  living(side) { return this.ents.filter((e) => e.side === side && e.hp > 0); }
  shielded(e) { return e.building && e.type !== 'obelisque' && this.ents.some((o) => o.type === 'obelisque' && o.hp > 0 && o.crack <= 0 && hexDist(o, e) === 1); }

  #hurt(e, n) {
    if (e.hp <= 0) return 0;
    if (e.vuln > 0) n *= 1.4;
    if (this.shielded(e)) n *= .5;
    if (e.shield > 0) { const a = Math.min(e.shield, n); e.shield -= a; n -= a; }
    n = Math.min(n, e.hp); e.hp -= n;
    if (e.hp <= 0) this.events.push({ k: 'die', x: e.x, y: e.y, b: !!e.building, type: e.type });
    return n;
  }
  #react(id, src, x, y, area = 1) {
    const R = REACTIONS[id], P = src.dmg * src.react, r = R.r * area;
    for (const e of this.ents) {
      if (e.hp <= 0 || dist(e, { x, y }) > r + (e.building ? .5 : 0)) continue;
      if (e.side !== src.side) {
        if (R.dmg) this.#hurt(e, R.dmg * P);
        if (R.burn) { e.burn = Math.max(e.burnT > 0 ? e.burn : 0, R.burn * P); e.burnT = 4; }
        if (R.stun && e.immune <= 0) { e.stun = R.stun; e.immune = R.stun + 2.5; }
        if (R.vuln) e.vuln = Math.max(e.vuln, R.vuln);
        if (R.crack) e.crack = Math.max(e.crack, R.crack);
      } else {
        if (R.heal) e.hp = Math.min(e.max, e.hp + R.heal * P);
        if (R.shield) e.shield = Math.min(e.max * .5, e.shield + R.shield * P);
        if (R.haste) e.haste = Math.max(e.haste, R.haste);
      }
    }
    this.reactions++;
    if (src.side === this.player && area === 1) this.gauge = Math.min(GAUGE, this.gauge + 3.5);
    this.events.push({ k: 'react', id, x, y, r, big: area > 1 });
  }
  #target(e) {
    const foes = this.ents.filter((o) => o.side !== e.side && o.hp > 0);
    if (e.building) return foes.filter((o) => dist(o, e) <= e.rng).sort((a, b) => dist(a, e) - dist(b, e))[0];
    let pool = foes.filter((o) => o.type === e.pref);
    if (!pool.length) pool = foes;
    return pool.sort((a, b) => dist(a, e) - dist(b, e))[0];
  }
  step(dt) {
    if (this.over) return;
    if (this.script) { // ralenti ou arbitrage : on rejoue les gestes enregistrés
      while (this.script[this.cursor]?.[0] <= this.tick) {
        const [, k, ...a] = this.script[this.cursor++];
        if (k === 'd') this.deploy(...a); else this.cast(...a);
      }
      if (this.tick >= this.endTick) { this.over = true; return; }
    }
    this.tick++;
    this.t += dt;
    if (this.player === 'def') this.gauge = Math.min(GAUGE, this.gauge + dt * 2);
    if (this.waves) this.army.forEach((a, i) => {
      if (a.used || this.t < a.at) return;
      const ang = (Math.floor(i / 2) * 2.3 + (i % 2) * .35) + this.rnd();
      this.deploy(i, Math.cos(ang) * 10, Math.sin(ang) * 9);
    });
    for (const e of this.ents) {
      if (e.hp <= 0) continue;
      for (const k of ['stun', 'immune', 'haste', 'vuln', 'crack', 'markT', 'rcd', 'cd']) if (e[k] > 0) e[k] -= dt * (k === 'cd' && e.haste > 0 ? 1.5 : 1);
      if (e.burnT > 0) { e.burnT -= dt; this.#hurt(e, e.burn * dt); if (e.hp <= 0) continue; }
      if (!e.dmg || e.stun > 0) continue;
      if (!e.tg || e.tg.hp <= 0 || e.building) e.tg = this.#target(e);
      const tg = e.tg; if (!tg) continue;
      const d = dist(e, tg);
      if (!e.building) {
        if (Math.abs(tg.x - e.x) > .1) e.dir = tg.x > e.x ? 1 : -1;
        if (d > e.rng) { const v = Math.min(d, e.spd * (e.haste > 0 ? 1.5 : 1) * dt) / d; e.x += (tg.x - e.x) * v; e.y += (tg.y - e.y) * v; continue; }
        for (const o of this.ents) if (o !== e && o.d && o.hp > 0) { const s = dist(o, e); if (s < .8 && s > .001) { e.x += (e.x - o.x) / s * dt * .8; e.y += (e.y - o.y) / s * dt * .8; } }
      }
      if (e.cd > 0) continue;
      e.cd = 1;
      const el = e.els[e.hits++ % e.els.length];
      this.events.push({ k: 'shot', from: e, to: tg, el });
      const done = this.#hurt(tg, e.dmg);
      if (e.vorace) e.hp = Math.min(e.max, e.hp + done * .15);
      if (tg.markT > 0 && tg.mark !== el && tg.rcd <= 0) {
        this.#react(key([tg.mark, el]), e, tg.x, tg.y); tg.markT = 0; tg.rcd = .9;
      } else { tg.mark = el; tg.markT = 3; }
    }
    const pct = this.pct(), core = this.ents.find((e) => e.type === 'coeur');
    const none = this.army.every((a) => a.used) && !this.living('att').length;
    if (this.t >= DURATION || pct >= .999 || none || (this.player === 'def' && core.hp <= 0)) this.over = true;
  }
  pct() { return 1 - this.ents.filter((e) => e.building).reduce((p, e) => p + Math.max(0, e.hp), 0) / this.total; }
  coreDown() { return this.ents.find((e) => e.type === 'coeur').hp <= 0; }
  stars() { const p = this.pct(); return (p >= .5 ? 1 : 0) + (this.coreDown() ? 1 : 0) + (p >= .999 ? 1 : 0); }
}

/** Rejoue un combat complet et rend son résultat. Utilisé par le serveur comme arbitre. */
export function resim({ base, army, seed, log, ticks }) {
  const B = new Battle({ base, army, seed, script: log, endTick: ticks });
  while (!B.over) { B.step(1 / TPS); B.events.length = 0; }
  return { stars: B.stars(), pct: B.pct(), ticks: B.tick, reactions: B.reactions };
}

const wildDragon = (rnd, tierMax, lv, pool = ELS) => {
  const n = Math.min(3, 1 + Math.floor(rnd() * tierMax)), els = [...pool].sort(() => rnd() - .5).slice(0, n);
  const d = newDragon(key(els), rnd); d.lv = Math.max(1, Math.min(10, lv)); return d;
};

/** Base ennemie d'un niveau donné (0 = premier raid). Déterministe. */
export function enemyBase(level, seed = level * 97 + 5) {
  const rnd = rngFrom(seed), base = [], used = new Set();
  const lv = Math.min(8, 1 + Math.floor(level / 2.4)), tier = level < 2 ? 1 : level < 6 ? 2 : 3;
  const put = (type, ring) => {
    const spots = allHexes().filter((h) => hexDist(h, { q: 0, r: 0 }) === ring && !used.has(h.q + ',' + h.r));
    const h = spots[Math.floor(rnd() * spots.length)]; if (!h) return;
    used.add(h.q + ',' + h.r);
    base.push({ type, lv, ...h, guard: type === 'perchoir' && level > 0 ? wildDragon(rnd, tier, 1 + Math.floor(level * .5)) : null });
  };
  put('coeur', 0);
  for (let i = 0; i < Math.min(5, 1 + Math.floor(level / 2)); i++) put('perchoir', 1 + (i % 2) + (level > 7 && i > 3 ? 1 : 0));
  for (let i = 0; i < Math.min(5, Math.floor((level + 1) / 3)); i++) put('obelisque', 1 + (i % 2));
  for (let i = 0; i < Math.min(5, 2 + Math.floor(level / 3)); i++) put('puits', 2 + (i % 2));
  for (let i = 0; i < Math.min(4, 1 + Math.floor(level / 3)); i++) put('nid', 2 + (i % 2));
  put('coffre', 2);
  if (level > 1) put('couvoir', 3);
  if (level > 3) put('creuset', 3);
  return base;
}
export const stageBase = (i) => enemyBase(i);
export const reward = (level) => ({ e: Math.round(180 * 1.27 ** level), s: 6 + Math.floor(level * 1.5) });
export function incursion(level, seed) {
  const rnd = rngFrom(seed);
  return Array.from({ length: Math.min(10, 1 + Math.ceil(level * .8)) }, () => wildDragon(rnd, level < 3 ? 1 : level < 7 ? 2 : 3, 1 + Math.floor(level * .55)));
}
export { STAGES };
