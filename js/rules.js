// Validation des données venues d'autres joueurs. Partagé par le serveur et les duels par code.
import { RELICS, MAX_RANK, maxRank, cleanSkin } from './content.js';
import { ELS, SPECIES, TRAITS, BUILDINGS, MAX_LV, allHexes, okEdge, wallMax, raOf, legend } from './data.js';

const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
const HEX = new Set(allHexes().map((h) => h.q + ',' + h.r));

/** Copie propre d'un dragon, ou null s'il est impossible. */
export function cleanDragon(d) {
  if (!d || !own(SPECIES, d.sp) || !own(TRAITS, d.trait) || !int(d.lv, 1, 10 + 5 * MAX_RANK)) return null;
  const rk = d.rk ?? 0; if (!int(rk, 0, maxRank(d)) || d.lv > 10 + 5 * rk) return null;
  if (d.relic && (!own(RELICS, d.relic.k) || !int(d.relic.r, 1, 4))) return null;
  if (d.ra !== undefined && !int(d.ra, 1, 3)) return null;
  if (!Array.isArray(d.g) || d.g.length !== 3 || !d.g.every((x) => int(x, 0, 10))) return null;
  return { sp: d.sp, lv: d.lv, g: [...d.g], trait: d.trait, ra: raOf({ ra: d.ra, pearl: d.pearl === true }), rk, ...(d.pearl === true && { pearl: true }), ...(d.relic && { relic: { k: d.relic.k, r: d.relic.r } }) };
}
export function cleanBase(list) {
  if (!Array.isArray(list) || list.length > 61) return null;
  const core = list.filter((b) => b?.type === 'coeur'), seen = new Set(), n = {}, out = [];
  if (core.length !== 1 || !int(core[0].lv, 1, MAX_LV)) return null;
  const top = core[0].lv;
  for (const b of list) {
    if (b?.type === 'rempart') {
      if (n.rempart || top < 2 || !int(b.lv, 1, top) || !Array.isArray(b.seg) || !b.seg.length || b.seg.length > wallMax(b.lv)) return null; n.rempart = 1;
      const s = b.seg.map((e) => (Array.isArray(e) && e.length === 3 && int(e[0], -9, 9) && int(e[1], -9, 9) && int(e[2], 0, 2) && okEdge(e) ? [...e] : null));
      if (!s.every(Boolean) || new Set(s.map(String)).size !== s.length) return null; out.push({ type: 'rempart', lv: b.lv, seg: s }); continue;
    }
    if (!b || !own(BUILDINGS, b.type) || !int(b.lv, 1, top) || !int(b.q, -9, 9) || !int(b.r, -9, 9)) return null;
    const h = b.q + ',' + b.r; if (!HEX.has(h) || seen.has(h)) return null; seen.add(h);
    if ((n[b.type] = (n[b.type] || 0) + 1) > BUILDINGS[b.type].max[top - 1]) return null;
    const guard = b.type === 'perchoir' && b.guard ? cleanDragon(b.guard) : null;
    if (b.type === 'perchoir' && b.guard && !guard) return null;
    out.push({ type: b.type, lv: b.lv, q: b.q, r: b.r, guard });
  }
  let boss = 0; for (const b of out) if (b.guard && legend(b.guard) && boss++) b.guard = null; // une seule légende de garde
  return out;
}
export const coreLv = (base) => base.find((b) => b.type === 'coeur').lv;
export function cleanArmy(list, core) {
  if (!Array.isArray(list) || !list.length || list.length > Math.min(9, 3 + core)) return null;
  const out = list.map(cleanDragon); return out.every(Boolean) && out.filter(legend).length < 2 ? out : null;
}
export function cleanName(s) {
  if (typeof s !== 'string') return null;
  s = s.normalize('NFC').trim().replace(/\s+/g, ' ');
  return /^[\p{L}\p{N} _'-]{3,16}$/u.test(s) ? s : null;
}
/** Surnom d'un dragon : court, sans balise ; vide pour l'effacer, null s'il est refusé. */
export function cleanNick(s) { s = String(s ?? '').normalize('NFC').trim().replace(/\s+/g, ' '); return /^[\p{L}\p{N} _'’!-]{0,14}$/u.test(s) ? s : null; }
/** Journal d'un combat : [tick,'d',i,x,y] ou [tick,'c',e1,e2,x,y]. */
export function cleanLog(log, ticks) {
  if (!Array.isArray(log) || log.length > 80) return null;
  let last = 0;
  for (const a of log) {
    if (!Array.isArray(a) || !int(a[0], last, ticks)) return null; last = a[0];
    const xy = a.slice(-2); if (!xy.every((v) => Number.isFinite(v) && Math.abs(v) < 40)) return null;
    if (a[1] === 'd' ? a.length !== 5 || !int(a[2], 0, 8) : a[1] === 'c' ? a.length !== 6 || !ELS.includes(a[2]) || !ELS.includes(a[3]) || a[2].length !== 1 || a[3].length !== 1 : true) return null;
  }
  return log;
}

// Codes de duel : une base complète dans un texte à envoyer à un ami.
const PREFIX = 'MELAN1.';
export function encodeDuel({ uid, name, base, skin }) {
  const bytes = new TextEncoder().encode(JSON.stringify({ u: uid, n: name, b: cleanBase(base), s: cleanSkin(skin) }));
  return PREFIX + btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decodeDuel(text) {
  try {
    const m = String(text).replace(/\s+/g, '').match(/MELAN1\.([\w-]{20,12000})/); if (!m) return null;
    const raw = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
    const base = cleanBase(o.b), name = cleanName(o.n);
    return base && name && typeof o.u === 'string' && /^[\w-]{6,40}$/.test(o.u) ? { uid: o.u, name, base, skin: cleanSkin(o.s) } : null;
  } catch { return null; }
}
