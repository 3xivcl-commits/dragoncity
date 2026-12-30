// Plans des forteresses ennemies : chaque mur a un rôle. L'ennemi n'est pas tenu par la limite de murs du joueur.
import { SIDES, allHexes, hexDist, edgeOf, inGrid } from './data.js';

const O = { q: 0, r: 0 }, WALK = [[-1, 1], [-1, 0], [0, -1], [1, -1], [1, 0], [0, 1]];
/** Case n° k de l'anneau d ; k = angle × d tombe sur l'un des six axes. */
const at = (d, k) => { let q = d, r = 0; if (!d) return O; k = ((k % (6 * d)) + 6 * d) % (6 * d); for (let i = 0; i < k; i++) { const [a, b] = WALK[Math.floor(i / d)]; q += a; r += b; } return { q, r }; };
const L = (d, ...k) => k.map((x) => at(d, x)), gate = (d, a) => [at(d, a * d), at(d + 1, a * (d + 1))];
const ringK = (c) => { const d = hexDist(c, O); for (let k = 0; k < 6 * d; k++) { const o = at(d, k); if (o.q === c.q && o.r === c.r) return k; } return 0; };
const disc = (a, n = 1) => (c) => hexDist(c, a) <= n;

/* Un plan : room(case, distance au centre, rayon) → numéro de salle (0 = dehors), un mur sépare deux salles différentes ;
   doors : passages laissés ouverts ; walls : murs en plus ; solo : types enfermés chacun dans sa case ; les listes de cases sont remplies dans l'ordre. */
export const PLANS = {
  double: { name: 'La Double Enceinte', tip: 'Les deux portes sont à l\'opposé : qui entre doit faire le tour sous le feu. Perce plutôt au plus court, avec du Roc.',
    room: (c, d, R) => (d <= 1 ? 2 : d <= R ? 1 : 0), doors: (R) => [gate(1, 0), gate(R, 3)], coeur: [O], perchoir: [...L(2, 1, 11, 5, 7), ...L(1, 3), ...L(2, 3, 9)], obelisque: [...L(1, 2, 4), ...L(2, 2, 10, 4)], coffre: L(1, 1, 5) },
  colimacon: { name: 'Le Colimaçon', tip: 'Un long couloir s\'enroule autour du Cœur, et les tours tirent par-dessus les murs. Portée et vitesse font la différence.',
    room: (c, d) => (d <= 1 ? 2 : d <= 2 ? 1 : 0), doors: () => [gate(1, 0), [at(2, 1), at(3, 1)]], walls: () => [[at(2, 0), at(2, 1)]], coeur: [O], perchoir: [...L(1, 1, 3, 5), ...L(3, 5, 9, 13, 17)], obelisque: [...L(1, 2, 4), ...L(3, 7, 11, 15)], coffre: [...L(2, 6), ...L(3, 3)], free: [...L(2, 1, 2, 3, 4, 8, 9, 10, 11, 0)] },
  entonnoir: { name: 'L\'Entonnoir', tip: 'Une seule porte, bordée de murs et de tours. Évite-la : attaque par l\'arrière, ou soigne-toi avant d\'entrer.',
    room: (c, d, R, lv) => (d === 0 && lv > 6 ? 2 : d <= 2 ? 1 : 0), doors: () => [gate(2, 0)], walls: () => [[at(3, 0), at(3, 1)], [at(3, 0), at(3, 17)], [at(4, 0), at(4, 1)], [at(4, 0), at(4, 23)]], coeur: [O], perchoir: [...L(2, 1, 11), ...L(3, 2, 16), ...L(1, 1, 5), ...L(2, 6)], obelisque: [...L(1, 3), ...L(2, 2, 10), ...L(3, 3, 15)], coffre: L(2, 5, 7), free: [...L(1, 0), ...L(2, 0), ...L(3, 0)] },
  alveoles: { name: 'Les Alvéoles', tip: 'Chaque bâtiment a sa propre cellule. Les réactions passent les murs : frappe plusieurs cases à la fois.',
    room: () => 0, solo: ['coeur', 'coffre', 'perchoir', 'obelisque', 'nid'], coeur: [O], nid: L(2, 0, 4, 8, 2, 6), perchoir: [...L(1, 1, 3, 5), ...L(2, 1, 5, 9, 11)], obelisque: [...L(1, 0, 2, 4), ...L(2, 3, 7)], coffre: L(2, 10, 6) },
  quartiers: { name: 'Les Trois Quartiers', tip: 'Trois quartiers fermés entre eux et un Cœur muré au milieu. Prends-en un, puis perce vers le centre.',
    room: (c, d, R) => (d === 0 ? 9 : d <= R ? 1 + Math.floor(ringK(c) / (2 * d)) : 0), doors: (R) => [gate(R, 1), gate(R, 3), gate(R, 5)], coeur: [O], perchoir: [...L(1, 1, 3, 5), ...L(2, 1, 5, 9, 11)], obelisque: [...L(1, 0, 2, 4), ...L(2, 3, 7)], coffre: L(2, 4, 8) },
  leurre: { name: 'Le Leurre', tip: 'La grande enceinte ne cache qu\'une garnison. Le vrai Cœur est de l\'autre côté, derrière un petit mur.',
    room: (c) => (disc(at(2, 0))(c) ? 1 : disc(at(2, 6))(c) ? 2 : 0), doors: () => [gate(3, 0)], coeur: L(2, 6), perchoir: [...L(1, 0), ...L(3, 1, 17), ...L(1, 3), ...L(3, 8, 10), ...L(2, 0)], obelisque: [...L(2, 1, 11), ...L(3, 9), ...L(2, 5, 7)], coffre: [...L(2, 9, 3)], nid: [...L(2, 0)] },
  coffre: { name: 'La Chambre forte', tip: 'Les jarres dorment au centre, chacune derrière son mur, dans une enceinte gardée. Roc abat les murs deux fois plus vite.',
    room: (c, d) => (d <= 2 ? 1 : 0), solo: ['coffre', 'coeur'], doors: () => [gate(2, 3)], coffre: [O, ...L(1, 1, 3, 5)], coeur: L(3, 0), perchoir: [...L(2, 1, 5, 9), ...L(1, 0), ...L(2, 7, 3, 11)], obelisque: [...L(1, 2, 4), ...L(2, 0, 4, 8)] },
  prison: { name: 'La Prison', tip: 'Le captif est au centre, encerclé de gardes. Ouvre sa cellule tôt : à deux contre un, le reste tombe tout seul.',
    room: (c, d) => (d === 0 ? 2 : d <= 2 ? 1 : 0), solo: ['coeur'], doors: () => [gate(2, 1), gate(2, 4)], nid: [O], coeur: L(3, 0), perchoir: [...L(1, 0, 2, 4), ...L(2, 0, 6), ...L(3, 1, 17)], obelisque: [...L(2, 1, 11, 5, 7), ...L(1, 3)], coffre: L(2, 4, 8) },
  digue: { name: 'La Digue', tip: 'Deux barrages et des portes en chicane, d\'un bout à l\'autre. Par derrière, un seul mur te sépare du Cœur.',
    room: (c, d) => (d > 3 || c.r > 0 ? 0 : c.r <= -2 ? 1 : 2), doors: () => [[{ q: 2, r: 0 }, { q: 2, r: 1 }], [{ q: -1, r: -1 }, { q: -1, r: -2 }]], coeur: [{ q: 1, r: -2 }], perchoir: [{ q: 0, r: 0 }, { q: -2, r: 0 }, { q: 2, r: -1 }, { q: 0, r: -1 }, { q: 2, r: -2 }, { q: 0, r: -2 }, { q: 3, r: -3 }], obelisque: [{ q: 1, r: -1 }, { q: 1, r: 0 }, { q: 2, r: -3 }, { q: -1, r: 0 }, { q: 1, r: -3 }], coffre: [{ q: 3, r: -2 }, { q: 0, r: -3 }] },
  iles: { name: 'L\'Archipel', tip: 'Trois fortins séparés : le Cœur, le trésor, la garnison. Concentre tout le monde sur un seul à la fois.',
    room: (c) => [at(2, 0), at(2, 4), at(2, 8)].findIndex((a) => disc(a)(c)) + 1, coeur: L(2, 0), coffre: L(2, 4, 3), nid: L(2, 8, 7, 9), perchoir: [...L(1, 0, 2, 4), ...L(3, 1, 17, 7, 13)], obelisque: [...L(3, 0), ...L(2, 5), ...L(3, 12), ...L(2, 1, 11)] },
  etoile: { name: 'L\'Étoile', tip: 'Six bastions couvrent toutes les approches. Fais tomber deux pointes voisines pour ouvrir un angle mort.',
    room: (c, d) => (d <= 1 ? 1 : 0), solo: ['perchoir'], coeur: [O], perchoir: [...L(2, 0, 4, 8, 2, 6, 10), ...L(1, 0)], obelisque: [...L(1, 1, 3, 5), ...L(2, 1, 7)], coffre: L(1, 2, 4) },
  arene: { name: 'L\'Arène', tip: 'Trois portes mènent au boss, qui t\'attend dans une cour vide. Entre par deux portes à la fois pour ne pas être groupé.',
    room: (c, d) => (d <= 3 ? 1 : 0), solo: ['perchoir'], doors: () => [gate(3, 0), gate(3, 2), gate(3, 4)], coeur: [O], perchoir: L(2, 2, 6, 10, 1, 5, 9, 3), obelisque: [...L(1, 1, 3, 5), ...L(2, 7, 11)], coffre: L(3, 3, 9), free: [...L(1, 0, 2, 4), ...L(2, 0, 4, 8), ...L(3, 0, 6, 12)] },
};
const ORDER = 'entonnoir|quartiers|etoile|coffre|alveoles|arene|iles|colimacon|quartiers|double|leurre|coffre|prison|etoile|digue|arene|quartiers|etoile|leurre|colimacon|prison|entonnoir|alveoles|iles|double|arene|leurre|entonnoir|quartiers|etoile|coffre|digue|prison|colimacon|alveoles|quartiers|iles|colimacon|etoile|prison|double|leurre|quartiers|digue|entonnoir|etoile|digue|alveoles|prison|leurre|double|iles|etoile|quartiers|entonnoir|colimacon'.split('|');
const FREE = ['double', 'iles', 'colimacon', 'digue', 'etoile', 'entonnoir', 'quartiers', 'leurre', 'alveoles'];
/** Plan d'un raid ; les quatre premiers sont des villages ouverts, la Faille fait tourner les plans. */
export const planOf = (level) => (level < 4 ? null : ORDER[level - 4] || FREE[level % FREE.length]);
export const planFor = (R) => (R.loot ? 'coffre' : R.captive ? 'prison' : R.spawn ? 'alveoles' : R.seal ? 'double' : R.slow || R.toxic ? 'colimacon' : R.storm ? 'entonnoir' : R.regen ? 'quartiers' : R.size ? 'iles' : R.time ? 'digue' : R.uniq ? 'etoile' : R.tier ? 'leurre' : 'quartiers');

/** Pose les bâtiments `want` ([type, nombre]) et les murs. Tourne et retourne le plan au hasard : deux raids au même plan ne se ressemblent pas. */
export function build(id, want, lv, rnd) {
  const P = PLANS[id], R = lv > 4 ? 3 : 2, used = new Set(), out = [], k = (c) => c.q + ',' + c.r, doors = P.doors?.(R) || [], keep = new Set([...doors.flat(), ...(P.free || [])].map(k));
  const put = (type, c) => { used.add(k(c)); out.push({ type, ...c }); }, late = [];
  for (const [type, n] of want) { let left = n; for (const c of P[type] || []) if (left && !used.has(k(c))) { put(type, c); left--; } if (left) late.push([type, left]); }
  for (const [type, n] of late) for (let i = 0; i < n; i++) { const all = allHexes().filter((c) => !used.has(k(c)) && !keep.has(k(c))); if (!all.length) break; const near = all.filter((c) => hexDist(c, O) <= 3), l = near.length ? near : all; put(type, l[Math.floor(rnd() * l.length)]); }
  const solo = new Map(out.filter((b) => P.solo?.includes(b.type)).map((b, i) => [k(b), 100 + i])), room = (c) => (inGrid(c.q, c.r) ? solo.get(k(c)) ?? P.room(c, hexDist(c, O), R, lv) : 0), open = new Set(doors.map(([a, b]) => String(edgeOf(a.q, a.r, b.q, b.r)))), pairs = [...(P.walls?.() || [])];
  for (const a of allHexes(5)) for (const [x, y] of SIDES) { const b = { q: a.q + x, r: a.r + y }; if (room(a) !== room(b) && !open.has(String(edgeOf(a.q, a.r, b.q, b.r)))) pairs.push([a, b]); }
  const n = Math.floor(rnd() * 6), flip = rnd() < .5, T = (c) => { let { q, r } = c; if (flip) [q, r] = [r, q]; for (let i = 0; i < n; i++) [q, r] = [-r, q + r]; return { q: q || 0, r: r || 0 }; };
  const seg = [...new Map(pairs.map(([a, b]) => { const p = T(a), q = T(b), e = edgeOf(p.q, p.r, q.q, q.r); return [String(e), e]; })).values()];
  return { list: out.map((b) => ({ ...b, ...T(b) })), seg };
}
