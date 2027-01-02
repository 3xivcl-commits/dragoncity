// Simulation des raids et des incursions, sans rendu. Les événements visuels sortent par `events`.
import { WAKE, lvOfPow, BUILDINGS, REACTIONS, SPECIES, SPECIES_IDS, PRIMES, LEADS, boost, SIDES, allHexes, hexDist, hexPos, key, rngFrom, edgeOf, edgeLine } from './data.js';
import { build, planOf, planFor } from './plans.js';
import { stats, newDragon } from './fusion.js';
import { STAGES, RAIDS, TRIALS, biomeOf, biomeFactor, RELIC_IDS } from './content.js';
import { STRENGTH, BASE, TRIAL_FORCE, TRIAL_DAY } from './balance.js';

export const DURATION = 100;
export const GAUGE = 100;
export const TPS = 30; // pas de simulation par seconde
// Racine carrée et produits seulement : hypot et ** peuvent différer d'un moteur JS à l'autre,
// or le serveur doit retrouver exactement le combat joué dans le navigateur.
const len = (x, y) => Math.sqrt(x * x + y * y);
const dist = (a, b) => len(a.x - b.x, a.y - b.y);
const pow = (b, n) => { let x = 1; while (n-- > 0) x *= b; return x; };

// ---------- Chemins : les assaillants contournent un rempart ou le percent, au plus rapide ----------
const CELLS = allHexes(7).map((h) => ({ ...h, ...hexPos(h.q, h.r) })), CELL = new Map(CELLS.map((c, i) => [c.q + ',' + c.r, i]));
const NEAR = CELLS.map((c) => SIDES.flatMap(([a, b]) => [[c.q + a, c.r + b], [c.q - a, c.r - b]]).map(([q, r]) => { const i = CELL.get(q + ',' + r); return i === undefined ? null : { i, k: edgeOf(c.q, c.r, q, r).join() }; }).filter(Boolean));
const cellAt = (p) => { let b = 0, bd = Infinity; for (let i = 0; i < CELLS.length; i++) { const x = CELLS[i].x - p.x, y = CELLS[i].y - p.y, d = x * x + y * y; if (d < bd) { bd = d; b = i; } } return b; };
const side = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
const cuts = (w, ax, ay, bx, by) => side(ax, ay, bx, by, w.x1, w.y1) * side(ax, ay, bx, by, w.x2, w.y2) <= 0 && side(w.x1, w.y1, w.x2, w.y2, ax, ay) * side(w.x1, w.y1, w.x2, w.y2, bx, by) < 0;

export class Battle {
  /** base : bâtiments ; army : dragons ; player : 'att' ou 'def' */
  constructor({ base, army, player = 'att', seed = 1, waves = false, script = null, endTick = Infinity, biome = null, skin = null, force = 1, rule = null, lv = 1 }) {
    this.t = 0; this.rule = rule; this.lv = lv; this.force = force; this.swarm = 5; this.nth = 0; this.limit = rule?.time || DURATION; this.bolt = 6; this.over = false; this.events = []; this.player = player; this.gauge = 40; this.swell = 1 + (LEADS[army.find((d) => SPECIES[d.sp].tier === 4)?.sp]?.gauge || 0); this.reactions = 0;
    this.tick = 0; this.log = []; this.script = script; this.cursor = 0; this.endTick = endTick;
    this.biome = biome; this.skin = skin; this.casts = 0;
    this.rnd = rngFrom(seed); this.ents = []; this.n = 0;
    this.army = army.map((d) => ({ d, used: false }));
    for (const b of base) {
      if (b.type === 'rempart') continue;
      const e = this.#ent('def', hexPos(b.q, b.r), (b.type === 'boss' ? 2600 : BUILDINGS[b.type].hp) * pow(1.26, b.lv - 1) * force);
      Object.assign(e, { type: b.type, lv: b.lv, q: b.q, r: b.r, building: true });
      if (b.type === 'perchoir') {
        const g = b.guard && stats(b.guard), k = b.guard?.trait === 'sentinelle' ? 1.3 : 1;
        Object.assign(e, { guard: b.guard, els: g ? SPECIES[b.guard.sp].els : ['R'], dmg: (g ? g.dmg * 1.1 : 14) * k * (1 + .12 * (b.lv - 1)) * force, rate: g ? g.rate : 1, rng: g ? 3.4 + g.rng * .4 : 3.6, react: g ? g.react : 1 });
        e.hp = e.max = e.max + (g ? g.hp * .5 * force : 0);
      }
      if (b.type === 'coeur') Object.assign(e, { els: ['B'], dmg: (16 + 7 * b.lv) * force, rng: 3.4, react: 1 });
      if (b.type === 'boss') { const g = stats(b.guard); Object.assign(e, { guard: b.guard, name: b.name, els: SPECIES[b.guard.sp].els, dmg: g.dmg * 1.3 * force, rng: 4.6, react: g.react, tele: 5 }); e.hp = e.max = e.max + g.hp * 2 * force; }
    }
    if (rule?.seal) for (const e of this.ents) { const S = rule.seal[e.type]; if (S) e.seal = { k: S[0], n: S[1], max: S[1] }; }
    if (rule?.captive) { const e = this.ents.find((o) => o.type === 'nid'); if (e) e.captive = grow({ sp: rule.captive, g: [5, 5, 5], trait: 'tenace', ra: 2 }, lv + 2); }
    if (rule?.loot) for (const e of this.ents) if (e.type === 'coffre') { e.prize = true; e.hp = e.max *= 2.5; } // jarres blindées
    // Les remparts sont à part : ils ne comptent ni dans la destruction ni dans les cibles
    const W = base.find((b) => b.type === 'rempart'), hp = W && BUILDINGS.rempart.hp * pow(1.26, W.lv - 1) * force;
    this.walls = W ? W.seg.map((s) => ({ id: ++this.n, side: 'def', type: 'rempart', wall: true, lv: W.lv, seg: s, ...edgeLine(s), hp, max: hp, hits: 0, stun: 0, vuln: 0, crack: 0, burn: 0, burnT: 0, shield: 0, mark: null, markT: 0, rcd: 0 })) : [];
    this.wallAt = new Map(this.walls.map((w) => [w.seg.join(), w])); this.up = this.walls.length; this.inside = new Set();
    if (this.up) { // cases fermées : on n'y lâche pas de dragon
      const out = new Set([CELLS.length - 1]), todo = [...out]; while (todo.length) for (const o of NEAR[todo.pop()]) if (!out.has(o.i) && !this.wallAt.has(o.k)) { out.add(o.i); todo.push(o.i); }
      CELLS.forEach((c, i) => { if (!out.has(i)) this.inside.add(i); });
    }
    this.total = this.ents.reduce((p, e) => p + e.max, 0);
    if (waves) this.army.forEach((a, i) => { a.at = 1 + Math.floor(i / 2) * 9; });
    this.waves = waves;
  }
  #ent(side, p, hp) {
    const e = { id: ++this.n, side, x: p.x, y: p.y, hp, max: hp, cd: .5, hits: 0, stun: 0, immune: 0, haste: 0, vuln: 0, crack: 0, burn: 0, burnT: 0, shield: 0, mark: null, markT: 0, rcd: 0 };
    this.ents.push(e); return e;
  }
  closed() { return [...this.inside].map((i) => CELLS[i]); }
  canDeploy(x, y) { return len(x, y) < 13 && !(this.inside.size && this.inside.has(cellAt({ x, y }))) && this.ents.every((e) => !e.building || e.hp <= 0 || dist(e, { x, y }) > 1.9); }
  deploy(i, x, y) {
    const a = this.army[i];
    if (!a || a.used || this.over || !this.canDeploy(x, y)) return false;
    a.used = true;
    if (!this.waves) this.log.push([this.tick, 'd', i, x, y]);
    a.ent = this.#dragon(a.d, 'att', x, y);
    this.events.push({ k: 'deploy', x, y });
    return true;
  }
  #dragon(d, side, x, y, k = 1) {
    const s = stats(d); if (side === 'att' && this.army.length) { const b = boost(this.army.map((a) => a.d), d); s.hp *= b.hp; s.dmg *= b.dmg; s.react *= b.react; }
    const e = this.#ent(side, { x, y }, s.hp * k);
    s.dmg *= biomeFactor(this.biome, d) * k;
    Object.assign(e, { d, els: SPECIES[d.sp].els, dmg: s.dmg, rng: s.rng, spd: s.spd, pref: s.pref, react: s.react, dir: x > 0 ? -1 : 1, leech: s.leech, rate: s.rate });
    e.shield = s.hp * s.guardShield; return e;
  }
  /** Résonance : le joueur mélange lui-même deux essences sur le terrain. */
  cast(e1, e2, x, y) {
    if (this.gauge < GAUGE || e1 === e2 || this.over) return false;
    const mine = this.ents.filter((e) => e.side === this.player && e.hp > 0 && e.dmg);
    if (!mine.length) return false;
    this.gauge = 0; this.casts++;
    this.log.push([this.tick, 'c', e1, e2, x, y]);
    this.#react(key([e1, e2]), { side: this.player, dmg: 2.4 * Math.max(...mine.map((e) => e.dmg)), react: 1 }, x, y, 1.35);
    return true;
  }
  living(side) { return this.ents.filter((e) => e.side === side && e.hp > 0); }
  shielded(e) { return e.building && e.type !== 'obelisque' && this.ents.some((o) => o.type === 'obelisque' && o.hp > 0 && o.crack <= 0 && hexDist(o, e) === 1); }

  #hurt(e, n) {
    if (e.hp <= 0 || e.seal) return 0;
    if (e.vuln > 0) n *= 1.4;
    if (this.shielded(e)) n *= .5;
    if (e.shield > 0) { const a = Math.min(e.shield, n); e.shield -= a; n -= a; }
    n = Math.min(n, e.hp); e.hp -= n;
    if (e.hp <= 0) { if (e.wall) this.up--; this.events.push({ k: 'die', x: e.x, y: e.y, b: !!e.building, type: e.type }); if (e.captive) { this.freed = this.#dragon(e.captive, 'att', e.x, e.y); this.events.push({ k: 'free', x: e.x, y: e.y }); } }
    return n;
  }
  #react(id, src, x, y, area = 1) {
    const R = REACTIONS[id], P = src.dmg * src.react, r = R.r * area;
    for (const e of this.ents) {
      if (e.hp <= 0 || dist(e, { x, y }) > r + (e.building ? .5 : 0)) continue;
      if (e.side !== src.side) {
        if (e.seal?.k === id) { e.seal.n -= area > 1 ? 3 : 1; if (e.seal.n <= 0) e.seal = null; this.events.push({ k: 'seal', x: e.x, y: e.y, left: e.seal?.n || 0 }); }
        if (R.dmg) this.#hurt(e, R.dmg * P);
        if (R.burn) { e.burn = Math.max(e.burnT > 0 ? e.burn : 0, R.burn * P); e.burnT = 4; }
        if (R.stun && e.immune <= 0) { e.stun = R.stun * (e.type === 'boss' ? .6 : 1); e.immune = R.stun + 2.5; if (e.aim) { e.aim = null; e.tele = 7; this.events.push({ k: 'break', x: e.x, y: e.y }); } }
        if (R.vuln) e.vuln = Math.max(e.vuln, R.vuln);
        if (R.crack) e.crack = Math.max(e.crack, R.crack);
      } else {
        if (R.heal) e.hp = Math.min(e.max, e.hp + R.heal * P);
        if (R.shield) e.shield = Math.min(e.max * .5, e.shield + R.shield * P);
        if (R.haste) e.haste = Math.max(e.haste, R.haste);
      }
    }
    if (this.up && src.side === 'att') for (const w of this.walls) if (w.hp > 0 && dist(w, { x, y }) <= r + .3) this.#hurt(w, ((R.dmg || 0) + (R.burn || 0) * 2 + (R.crack ? .8 : 0)) * P);
    this.reactions++;
    if (src.side === this.player && area === 1) this.gauge = Math.min(GAUGE, this.gauge + 3.5 * this.swell);
    this.events.push({ k: 'react', id, x, y, r, big: area > 1 });
  }
  #target(e) {
    const foes = this.ents.filter((o) => o.side !== e.side && o.hp > 0);
    if (e.building) return foes.filter((o) => dist(o, e) <= e.rng).sort((a, b) => dist(a, e) - dist(b, e))[0];
    // Un sceau n'attire que les dragons qui portent une de ses essences, tant qu'il reste autre chose à frapper
    const open = this.rule?.seal ? foes.filter((o) => !o.seal || e.els.some((x) => o.seal.k.includes(x))) : foes, can = open.length ? open : foes;
    let pool = can.filter((o) => (o.prize ? e.side === 'att' : !this.rule?.loot && o.type === e.pref));
    if (!pool.length) pool = can;
    return pool.sort((a, b) => dist(a, e) - dist(b, e))[0];
  }
  #free(ax, ay, bx, by) { for (const w of this.walls) if (w.hp > 0 && cuts(w, ax, ay, bx, by)) return false; return true; }
  /** Chemin le plus rapide jusqu'à la cible ; percer un mur coûte le temps de l'abattre à plusieurs. */
  #route(e, tg) {
    const n = CELLS.length, cost = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), done = new Array(n).fill(false), start = cellAt(e), hit = e.dmg * (e.rate || 1) * (e.els.includes('R') ? 2 : 1), goal = cellAt(tg); cost[start] = 0; let end = -1;
    for (;;) {
      let i = -1, c = Infinity; for (let j = 0; j < n; j++) if (!done[j] && cost[j] < c) { c = cost[j]; i = j; }
      if (i < 0) break; done[i] = true; if (i === goal) { end = i; break; }
      for (const o of NEAR[i]) { const w = this.wallAt.get(o.k), k = c + 1.733 + (w && w.hp > 0 ? 1 + w.hp / hit * e.spd * .4 : 0); if (k < cost[o.i]) { cost[o.i] = k; prev[o.i] = i; } }
    }
    const out = []; for (let i = end; i >= 0 && i !== start; i = prev[i]) out.unshift(i); e.cell = start; return out;
  }
  /** Où aller, ou quel mur frapper, quand un rempart barre la ligne droite. Un mur arrête aussi les tirs. */
  #path(e, tg) {
    if (this.#free(e.x, e.y, tg.x, tg.y)) { e.path = null; return tg; }
    if (!e.path || e.pathTg !== tg || e.pathUp !== this.up) { e.path = this.#route(e, tg); e.pathTg = tg; e.pathUp = this.up; }
    while (e.path.length) {
      const c = CELLS[e.path[0]], a = CELLS[e.cell], w = this.wallAt.get(edgeOf(a.q, a.r, c.q, c.r).join());
      if (w && w.hp > 0) return w;
      if (dist(e, c) < .25) { e.cell = e.path.shift(); continue; }
      if (this.#free(e.x, e.y, c.x, c.y)) return c;
      if (dist(e, a) < .25) break; return a;
    }
    e.path = null; let best = tg, bd = Infinity; for (const w of this.walls) if (w.hp > 0 && cuts(w, e.x, e.y, tg.x, tg.y)) { const q = dist(e, w); if (q < bd) { bd = q; best = w; } } return best;
  }
  /** Colère d'un boss : annoncée au sol, annulée si on l'étourdit avant l'impact. */
  #boss(e, dt) {
    const foes = this.ents.filter((o) => o.side !== e.side && o.hp > 0); if (!foes.length) return;
    e.tele -= dt;
    if (e.aim) {
      if (e.tele > 0) return;
      const els = e.els, i = Math.floor(this.rnd() * els.length), k = key([els[i], els[(i + 1) % els.length]]);
      this.#react(k, { side: e.side, dmg: e.dmg * 1.9, react: e.react }, e.aim.x, e.aim.y, 1.6);
      e.aim = null; e.tele = e.hp < e.max / 2 ? 6 : 9;
    } else if (e.tele <= 0) {
      const near = (o) => foes.reduce((n, p) => n + (dist(o, p) < 2 ? 1 : 0), 0); let best = foes[0], bn = 0;
      for (const o of foes) { const n = near(o); if (n > bn) { bn = n; best = o; } }
      e.aim = { x: best.x, y: best.y }; e.tele = 1.8; this.events.push({ k: 'warn', x: best.x, y: best.y, t: 1.8, src: e });
    }
  }
  /** Renforts : chaque nid encore debout lâche à son tour un dragon, six en vol au plus. */
  #hive(dt) {
    this.swarm -= dt; if (this.swarm > 0) return; this.swarm = this.rule.spawn; const l = this.ents.filter((e) => e.type === 'nid' && e.hp > 0); if (!l.length || this.ents.filter((e) => e.d && e.side === 'def' && e.hp > 0).length >= 6) return;
    for (const e of l.slice(0, 2)) { const p = ['B', 'M', 'S', 'O', 'G', 'R'][this.nth++ % 6], q = ['M', 'S', 'O', 'G', 'R', 'B'][this.nth % 6]; this.#dragon(grow({ sp: this.lv < 5 ? p : key([p, q]), g: [3, 3, 3], trait: 'tenace', ra: 1 }, this.lv), 'def', e.x, e.y, Math.min(1.5, this.force) * .7); this.events.push({ k: 'deploy', x: e.x, y: e.y }); }
  }
  /** Épreuve de l'orage : la foudre vise le groupe le plus serré, annoncée au sol. */
  #storm(dt) {
    this.bolt -= dt; if (this.bolt > 0) return; const C = this.core();
    if (this.sky) { this.#react('MO', { side: 'def', dmg: C.dmg * 1.5, react: 1 }, this.sky.x, this.sky.y, .8); this.sky = null; this.bolt = 5; return; }
    const l = this.living('att'); let best = null, bn = 0; for (const o of l) { const n = l.reduce((k, p) => k + (dist(o, p) < 2 ? 1 : 0), 0); if (n > bn) { bn = n; best = o; } }
    if (best) { this.sky = { x: best.x, y: best.y }; this.bolt = 1.5; this.events.push({ k: 'warn', x: best.x, y: best.y, t: 1.5, src: C }); } else this.bolt = 1;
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
    if (this.rule?.storm) this.#storm(dt);
    if (this.rule?.spawn) this.#hive(dt);
    if (this.up) for (const w of this.walls) for (const k of ['markT', 'rcd']) if (w[k] > 0) w[k] -= dt;
    for (const e of this.ents) {
      if (e.hp <= 0) continue;
      for (const k of ['stun', 'immune', 'haste', 'vuln', 'crack', 'markT', 'rcd', 'cd']) if (e[k] > 0) e[k] -= dt * (k === 'cd' && e.haste > 0 ? 1.5 : 1);
      if (e.burnT > 0) { e.burnT -= dt; this.#hurt(e, e.burn * dt); if (e.hp <= 0) continue; }
      if (this.rule?.regen && e.building && e.burnT <= 0 && e.hp < e.max) e.hp = Math.min(e.max, e.hp + e.max * .02 * dt);
      if (this.rule?.toxic && e.side === 'att' && !e.els.includes(this.rule.toxic)) { this.#hurt(e, e.max * .022 * dt); if (e.hp <= 0) continue; }
      if (!e.dmg || e.stun > 0) continue;
      if (!e.tg || e.tg.hp <= 0 || e.building) e.tg = this.#target(e);
      if (e.type === 'boss') this.#boss(e, dt);
      let tg = e.tg; if (!tg) continue;
      let d = dist(e, tg), to = tg;
      if (!e.building) {
        if (Math.abs(tg.x - e.x) > .1) e.dir = tg.x > e.x ? 1 : -1;
        if (this.up && e.side === 'att') { to = this.#path(e, tg); if (to !== tg) { d = dist(e, to); if (to.wall) tg = to; } }
        if (to.wall ? d > e.rng : to !== tg || d > e.rng) { const v = Math.min(d, e.spd * (e.haste > 0 ? 1.5 : 1) * (this.rule?.slow && e.side === 'att' && !e.els.includes(this.rule.slow) ? .5 : 1) * dt) / d; e.x += (to.x - e.x) * v; e.y += (to.y - e.y) * v; continue; }
        for (const o of this.ents) if (o !== e && o.d && o.hp > 0) { const s = dist(o, e); if (s < .8 && s > .001) { const x = e.x + (e.x - o.x) / s * dt * .8, y = e.y + (e.y - o.y) / s * dt * .8; if (!this.up || this.#free(e.x, e.y, x, y)) { e.x = x; e.y = y; } } }
      }
      if (e.cd > 0) continue;
      e.cd = 1 / (e.rate || 1);
      const el = e.els[e.hits++ % e.els.length];
      this.events.push({ k: 'shot', from: e, to: tg, el });
      const done = this.rule?.immune === el && e.side === 'att' ? 0 : this.#hurt(tg, e.dmg * (tg.wall && e.els.includes('R') ? 2 : 1));
      if (e.leech) e.hp = Math.min(e.max, e.hp + done * e.leech);
      if (tg.markT > 0 && tg.mark !== el && tg.rcd <= 0) {
        this.#react(key([tg.mark, el]), e, tg.x, tg.y); tg.markT = 0; tg.rcd = .9;
      } else { tg.mark = el; tg.markT = 3; }
    }
    const pct = this.pct(), core = this.core();
    const none = this.army.every((a) => a.used) && !this.living('att').length;
    if (this.t >= this.limit || pct >= .999 || none || (this.player === 'def' && core.hp <= 0)) this.over = true;
  }
  pct() { return 1 - this.ents.filter((e) => e.building).reduce((p, e) => p + Math.max(0, e.hp), 0) / this.total; }
  core() { return this.ents.find((e) => e.type === 'coeur' || e.type === 'boss'); }
  coreDown() { return this.core().hp <= 0; }
  stars() { const p = this.pct(); if (this.rule?.loot) return this.ents.some((e) => e.prize && e.hp > 0) ? 0 : 1 + (p >= .5 ? 1 : 0) + (this.coreDown() ? 1 : 0); if ((this.core().type === 'boss' || this.rule?.seal) && !this.coreDown()) return 0; return (p >= .5 ? 1 : 0) + (this.coreDown() ? 1 : 0) + (p >= .999 ? 1 : 0); }
}

/** Rejoue un combat complet et rend son résultat. Utilisé par le serveur comme arbitre. */
export function resim({ base, army, seed, log, ticks, biome = null, force = 1, rule = null, lv = 1 }) {
  const B = new Battle({ base, army, seed, biome, force, rule, lv, script: log, endTick: ticks });
  while (!B.over) { B.step(1 / TPS); B.events.length = 0; }
  return { stars: B.stars(), pct: B.pct(), ticks: B.tick, reactions: B.reactions };
}

const wildDragon = (rnd, tierMax, lv) => {
  const n = Math.min(3, 1 + Math.floor(rnd() * tierMax)), els = PRIMES.map((e) => [rnd(), e]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
  const d = grow(newDragon(key(els), rnd), lv), k = Math.max(1, Math.min(25, Math.floor(lv))), h = d.g[0] * 16 + d.g[1] * 4 + d.g[2] + els[0].charCodeAt(0);
  if (lv >= 6 && h % 4 === 0) { const l = SPECIES_IDS.filter((s) => s.length === n && /[LN]/.test(s) && (lv >= 10 || !s.includes('N'))); if (l.length) d.sp = l[h * 7 % l.length]; } // une base sur quatre découvre Lumière, puis Ombre
  const x = (d.g[0] * 7 + d.g[1] * 3 + d.g[2] + k * 5) % 20; // rareté tirée de ses gènes
  d.ra = k < 5 ? 1 : x < 1 ? 3 : x < 5 ? 2 : 1; return d;
};
/** Dragon de la campagne : sa force suit une échelle continue de 1 à 25, `lv` n'est que le niveau affiché. */
export const grow = (d, f) => { const k = Math.max(1, Math.min(25, Math.floor(f))); d.pw = (1 + .13 * (k - 1)) * (1 + .15 * Math.max(0, Math.ceil((k - 10) / 5))); d.q = (k - 1) / 24; d.lv = lvOfPow(d.pw / WAKE[k > 20 ? 3 : k > 15 ? 2 : k > 10 ? 1 : 0]); return d; };

/** Base ennemie d'un niveau donné (0 = premier raid) : un village ouvert au début, puis une forteresse au plan choisi. Déterministe. */
export function enemyBase(level, seed = level * 97 + 5, plan = planOf(level)) {
  const rnd = rngFrom(seed), boss = level < RAIDS ? STAGES[level].boss : null, lv = Math.min(10, 1 + Math.floor(level / 6)), tier = level < 3 ? 1 : level < 13 ? 2 : 3, glv = 1 + level * .4;
  const want = [['coeur', 1], ['nid', Math.min(5, 1 + Math.floor(level / 10))], ['perchoir', Math.min(7, 1 + Math.floor((level + 2) / 7))], ['obelisque', Math.min(5, Math.floor((level + 3) / 9))], ['coffre', plan === 'coffre' ? 2 + Math.floor(level / 14) : level < 25 ? 1 : 2], ['puits', Math.min(6, 2 + Math.floor(level / 10))], ['couvoir', level > 1 ? 1 : 0], ['creuset', level > 3 ? 1 : 0]].map(([t, n]) => [t, t === 'coffre' ? Math.min(4, n) : n]);
  let list, seg = [];
  if (plan) ({ list, seg } = build(plan, want, lv, rnd));
  else { const used = new Set(), ring = { coeur: 0, perchoir: 1, obelisque: 1, puits: 2, nid: 2, coffre: 2 }; list = []; for (const [type, n] of want) for (let i = 0; i < n; i++) { const d = (ring[type] ?? 3) + (type === 'coeur' ? 0 : i % 2), l = allHexes().filter((h) => hexDist(h, { q: 0, r: 0 }) === d && !used.has(h.q + ',' + h.r)), h = l[Math.floor(rnd() * l.length)]; if (h) { used.add(h.q + ',' + h.r); list.push({ type, ...h }); } } }
  const base = list.map((b) => (b.type === 'coeur' && boss ? { ...b, type: 'boss', lv, name: boss[0], guard: grow({ sp: boss[1], g: [6, 6, 6], trait: 'alchimiste', ra: 3 }, glv + 2) } : { type: b.type, lv, q: b.q, r: b.r, guard: b.type === 'perchoir' && level > 0 ? wildDragon(rnd, tier, glv) : null }));
  if (seg.length) base.push({ type: 'rempart', lv, seg }); return base;
}
/** Force d'un raid, réglée par simulation ; la Faille continue de monter. */
export const strength = (level) => (level < RAIDS ? STRENGTH[level] ?? 1 : (BASE[RAIDS - 2] ?? 1) * pow(1.05, level - RAIDS + 1));
/** Moyenne sur neuf niveaux voisins : la difficulté ne doit pas dépendre du plan du raid d'à côté. */
export const plainForce = (level) => { let s = 0, n = 0; for (let i = Math.max(0, level - 4); i <= level + 4; i++) if (BASE[i]) { s += BASE[i]; n++; } return n ? s / n : 1; };
export const raidSetup = (level) => ({ base: enemyBase(Math.min(level, 400)), biome: biomeOf(level), force: strength(level), seed: level + 1, rule: STAGES[level]?.rule || null, lv: 1 + level * .4 });
export const reward = (level) => ({ e: Math.round(170 * pow(1.09, Math.min(level, 80))), s: 6 + Math.floor(Math.min(level, 80) * .7) });
export function incursion(level, seed) {
  const rnd = rngFrom(seed);
  return Array.from({ length: Math.min(12, 1 + Math.ceil(level * .45)) }, () => wildDragon(rnd, level < 4 ? 1 : level < 12 ? 2 : 3, 1 + level * .42));
}
/** Épreuve n° i, ou la même règle à un autre niveau pour l'épreuve du jour. */
export const DAY_LV = [4, 14, 28, 42, 56]; // niveaux où l'épreuve du jour est réglée ; entre deux, on interpole
const dayForce = (i, L) => { const T = TRIAL_DAY[i]; if (!T) return 1; let k = 0; while (k < 3 && L > DAY_LV[k + 1]) k++; const u = Math.max(0, Math.min(1, (L - DAY_LV[k]) / (DAY_LV[k + 1] - DAY_LV[k]))); return T[k] * (1 - u) + T[k + 1] * u; };
export function trialSetup(i, { L, biome = TRIALS[i].biome, force = 0 } = {}) {
  const l = L ?? TRIALS[i].L; return { base: enemyBase(l, 7700 + i, planFor(TRIALS[i].rule)), biome, seed: 7700 + i, rule: TRIALS[i].rule, lv: 1 + l * .4, force: force || (L === undefined ? TRIAL_FORCE[i] ?? 1 : dayForce(i, l)) * plainForce(l) };
}
/** Relique trouvée en raid : rareté selon l'avancée. */
export function relicDrop(level, rnd = Math.random, bonus = 0) {
  const top = Math.min(4, 1 + Math.floor(level / 18) + bonus), r = rnd() < .3 + .25 * bonus ? top : Math.max(1, top - 1);
  return { k: RELIC_IDS[Math.floor(rnd() * RELIC_IDS.length)], r };
}
