// Images des dragons : cinq vues peintes par espèce, et une version recolorée tant qu'une espèce n'est pas encore peinte.
import { SPECIES } from './data.js';
import { VUES } from './vues.js';

const SIZE = { B: 1.32, M: 1.27, S: 1.25, O: 1.32, G: 1.29, R: 1.36 };
// Articulations de chaque vue : ailes [côté, début x, bas y, pivot x, pivot y], milieu des pattes, queue visible ou non.
export const JOINTS = {
  d: { a: [[-1, -.03, .46, -.05, .6], [1, .3, .5, .24, .6]], c: .03, q: 1 }, f: { a: [[-1, -.13, .47, -.1, .62], [1, .13, .47, .1, .62]], c: 0, q: 0 }, p: { a: [[-1, .06, .55, .08, .58]], c: -.02, q: 1 },
  q: { a: [[-1, -.08, .46, -.06, .6], [1, .17, .46, .14, .6]], c: .1, q: 1 }, b: { a: [[-1, -.13, .45, -.1, .62], [1, .13, .45, .1, .62]], c: 0, q: 0 },
};
// Squelette de chaque morphologie. a : ailes comme ci-dessus ; pas : 2 ou 4 pattes ; onde : le corps ondule ; plane : ne touche jamais le sol.
const AILES = { d: [[-1, 0, .56, -.02, .62]], f: [[-1, -.12, .52, -.1, .6], [1, .12, .52, .1, .6]], p: [[-1, .05, .58, .08, .6]], q: [[-1, -.06, .54, -.05, .6], [1, .12, .54, .1, .6]], b: [[-1, -.12, .52, -.1, .6], [1, .12, .52, .1, .6]] };
// De trois quarts, seule l'aile proche bat : celle du fond est derrière la tête. `ancien` : dessins d'avant les morphologies.
const GENRES = { ancien: { pas: 2 }, bipede: { pas: 2, a: AILES }, chauve: { pas: 2, a: AILES }, naga: { onde: 1, a: { ...AILES, d: [...AILES.d, [1, .2, .5, .12, .56]] } }, wyverne: { pas: 2, a: AILES }, drake: { pas: 4, a: AILES }, lourd: { pas: 4, a: {} }, serpent: { onde: 1, a: {} }, ailserpent: { onde: 1, a: { ...AILES, d: [...AILES.d, [1, .2, .5, .12, .56]] } }, long: { onde: 1, plane: .2, a: {} } };
const rigs = {};
/** Squelette d'une espèce pour une vue ; VUES[id].j permet de corriger les ailes d'un dragon précis. */
export function rigOf(id, v) {
  const a = artOf(id), k = VUES[a].j?.[v] ? a + v : MORPH(id) + v; if (rigs[k]) return rigs[k];
  const g = v[v.length - 1], air = v.length > 1, T = GENRES[MORPH(id)], J = JOINTS[g];
  return (rigs[k] = { key: k, air, a: VUES[a].j?.[v] || (T.a ? T.a[g] || [] : J.a), c: J.c, q: J.q, pas: air ? 0 : T.pas || 0, onde: T.onde || (air && T.a && !T.a.d ? .6 : 0), plane: T.plane || 0 });
}
const FORMS = {
  BM: 'MB', BS: 'SB', BO: 'OB', BG: 'BG', BR: 'BR', MS: 'MS', MO: 'OM', MG: 'GM', MR: 'MR', SO: 'SO', SG: 'SG', SR: 'RS', OG: 'GO', OR: 'OR', GR: 'RG',
  BMS: 'MSB', BMO: 'OMB', BMG: 'MGB', BMR: 'RBM', BSO: 'BSO', BSG: 'SBG', BSR: 'RSB', BOG: 'GOB', BOR: 'BRO', BGR: 'RGB',
  MSO: 'MOS', MSG: 'SGM', MSR: 'MRS', MOG: 'GMO', MOR: 'OMR', MGR: 'GRM', SOG: 'SOG', SOR: 'OSR', SGR: 'SRG', OGR: 'ROG', BMSOGR: 'BOM', L: 'GLL', N: 'ONN', LN: 'OLN',
};
const TINT = { B: '#ff4a1c', M: '#12b6cf', S: '#6fc92c', O: '#8a4dff', G: '#a5e4ff', R: '#b57a3c', L: '#f4c420', N: '#4a2c9a' };
const formOf = (id) => FORMS[id] || id;
export const artOf = (id) => (VUES[id] ? id : formOf(id)[0]);
const MORPH = (id) => VUES[artOf(id)].m || 'ancien';
/** Toutes les vues peintes d'un dessin, vol compris. */
export const viewsOf = (a) => 'd f p q b vd vf vp vq vb'.split(' ').filter((v) => VUES[a][v]);
/** Vue réellement disponible : « vp » est le profil en vol, remplacé par « p » tant qu'il n'est pas peint. */
export const viewOf = (id, v, fly) => (fly && VUES[artOf(id)]['v' + v] ? 'v' + v : v);
export const boxOf = (id, v) => VUES[artOf(id)][v];
export const sizeOf = (id) => (SIZE[artOf(id)] || 1.3) * [0, 1, 1.06, 1.13, 1.28][SPECIES[id].tier];

/** Taille selon le niveau : petit à la naissance, adulte au niveau 10, géant au niveau 25 après ses éveils. */
export const growth = (lv = 1) => (lv < 10 ? .7 + .3 * ((lv - 1) / 9) ** .8 : 1 + .2 * Math.min(1, (lv - 10) / 15));

// ---------- Chargement ----------
const imgs = {}; let ping = 0;
/** L'image si elle est prête, sinon null : un évènement « art » prévient quand elle arrive. */
export function pic(name) {
  let i = imgs[name];
  if (!i) { i = imgs[name] = new Image(); i.onload = () => { i.ok = true; clearTimeout(ping); ping = setTimeout(() => dispatchEvent(new Event('art')), 60); }; i.src = `img/${name}.webp`; }
  return i.ok ? i : null;
}
export const loaded = (names, ms = 9e3) => Promise.race([Promise.all(names.map((n) => { pic(n); const i = imgs[n]; return i.ok ? 0 : new Promise((r) => { i.addEventListener('load', r); i.addEventListener('error', r); }); })), new Promise((r) => { setTimeout(r, ms); })]);

const sheets = {};
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/** Vue d'une espèce, prête à dessiner. Les ailes prennent la couleur de la 2e essence, la queue celle de la 3e. */
export function view(id, v, pearl = false) {
  if (pearl) { const k = id + v + '*'; if (sheets[k]) return sheets[k]; const i = view(id, v); return i && (sheets[k] = nacre(i, SPECIES[id].els)); }
  const k = id + v; if (sheets[k]) return sheets[k];
  const a = artOf(id), i = pic(`d_${a}${v}`); if (!i) return null; if (a === id) return (sheets[k] = i);
  const w = i.naturalWidth, h = i.naturalHeight, out = cv(w, h), x = out.getContext('2d'), tmp = cv(w, h), y = tmp.getContext('2d'), J = rigOf(id, v), F = formOf(id);
  x.drawImage(i, 0, 0);
  const dye = (color, x0, x1, y0, y1, force) => { // zone aux bords fondus, limitée au dragon
    y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, w, h); y.globalAlpha = force; y.fillStyle = color; y.fillRect(0, 0, w, h); y.globalAlpha = 1; y.globalCompositeOperation = 'destination-in';
    for (const g of [y.createLinearGradient(x0 * w, 0, x1 * w, 0), y.createLinearGradient(0, y0 * h, 0, y1 * h)]) { g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); y.fillStyle = g; y.fillRect(0, 0, w, h); }
    y.drawImage(i, 0, 0); x.globalCompositeOperation = 'color'; x.drawImage(tmp, 0, 0); x.globalCompositeOperation = 'source-over';
  };
  if (id === 'L' || id === 'N') dye(TINT[id], .5, .5001, .5, .5001, .9); // en attendant leurs peintures
  for (const [s, x0, y0] of J.a) dye(TINT[F[1]], .5 + x0, .5 + x0 + s * .12, 1 - y0 + .08, 1 - y0 - .06, .92);
  if (F[2] && F.length > 2 && id.length > 1) { if (J.q) dye(TINT[F[2]], .36, .2, .5, .64, .9); dye(TINT[F[2]], .5, .5001, .2, .02, .7); }
  return (sheets[k] = out);
}
/** Robe nacrée : le dragon pâlit et prend des reflets rose, or, menthe et lavande qui suivent son relief. */
const LUSTRE = { B: ['#ff5a78', '#ffb44a'], M: ['#2ae0ee', '#6a9cff'], S: ['#86ee5a', '#ffe85a'], O: ['#a858ff', '#ff62da'], G: ['#6ad4ff', '#c8a4ff'], R: ['#ffae4a', '#ff8296'], L: ['#fff07a', '#ffc87a'], N: ['#8a6aff', '#5a7aff'] };
function nacre(i, els) {
  const w = i.naturalWidth || i.width, h = i.naturalHeight || i.height, c = cv(w, h), x = c.getContext('2d'), fill = (op, a, s) => { x.globalCompositeOperation = op; x.globalAlpha = a; x.fillStyle = s; x.fillRect(0, 0, w, h); };
  x.drawImage(i, 0, 0); const g = x.createLinearGradient(0, h * .1, w, h * .9); const L = els.slice(0, 3).flatMap((e) => LUSTRE[e]); L.push('#d8c0ff', L[0]); L.forEach((k, n) => g.addColorStop(n / (L.length - 1), k));
  fill('saturation', .35, '#808080'); fill('soft-light', .9, '#ffffff'); fill('screen', .24, '#dcd8ff'); fill('color', .85, g); fill('overlay', .22, g); fill('soft-light', .3, '#ffffff');
  x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(i, 0, 0); return c;
}
const shades = {};
function shade(id) {
  if (shades[id]) return shades[id]; const i = pic(`d_${artOf(id)}d`); if (!i) return null;
  const c = cv(i.naturalWidth, i.naturalHeight), x = c.getContext('2d'); x.drawImage(i, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#5b4a3a'; x.fillRect(0, 0, c.width, c.height); return (shades[id] = c);
}
const U = 140; // unités de dessin pour une image entière

/** Dragon de vignette : pieds en (0, 0), tourné vers la droite. */
export function drawDragon(ctx, id, t = 0, { dark = false, pearl = false } = {}) {
  const i = dark ? shade(id) : view(id, 'd', pearl); if (!i) return;
  const [w, h] = boxOf(id, 'd'), b = Math.sin(t * 2.1) * .012, W = w * U * (1 - b * .5), H = h * U * (1 + b);
  ctx.drawImage(i, -W / 2, -H, W, H);
  if (pearl && !dark) for (let n = 0; n < 6; n++) {
    const k = Math.abs(Math.sin(t * 2 + n * 1.3)) * 8, x = Math.cos(n * 2.4) * W * .42, y = -H * .5 + Math.sin(n * 2.4) * H * .42;
    ctx.fillStyle = '#fff'; ctx.beginPath(); for (let j = 0; j < 8; j++) { const r = j % 2 ? k * .22 : k, a = j * Math.PI / 4; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.fill();
  }
}
/** Cadre du dessin, pour centrer les vignettes. */
export function dragonBox(id) { const [w, h] = boxOf(id, 'd'); return { x: -w * U / 2, y: -h * U, w: w * U, h: h * U }; }
