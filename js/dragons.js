// Images des dragons : cinq vues peintes par espèce, et une version recolorée tant qu'une espèce n'est pas encore peinte.
import { SPECIES } from './data.js';

/** Largeur et hauteur de chaque vue (d trois quarts, f face, p profil, q trois quarts dos, b dos). */
export const VUES = {
  B: { d: [.843, .818], f: [.85, .823], p: [.875, .762], q: [.858, .755], b: [.826, .79] }, M: { d: [.837, .846], f: [.89, .818], p: [.893, .729], q: [.828, .791], b: [.846, .788] },
  S: { d: [.843, .906], f: [.905, .866], p: [.875, .828], q: [.822, .822], b: [.823, .821] }, O: { d: [.921, .869], f: [1, .837], p: [.926, .869], q: [.97, .757], b: [.96, .781] },
  G: { d: [.679, .746], f: [.841, .743], p: [.838, .701], q: [.794, .703], b: [.834, .748] }, R: { d: [.818, .785], f: [.863, .771], p: [.845, .765], q: [.862, .71], b: [.839, .77] },
};
const SIZE = { B: 1.32, M: 1.27, S: 1.25, O: 1.32, G: 1.29, R: 1.36 };
// Articulations de chaque vue : ailes [côté, début x, bas y, pivot x, pivot y], milieu des pattes, queue visible ou non.
export const JOINTS = {
  d: { a: [[-1, -.03, .46, -.05, .6], [1, .3, .5, .24, .6]], c: .03, q: 1 }, f: { a: [[-1, -.13, .47, -.1, .62], [1, .13, .47, .1, .62]], c: 0, q: 0 }, p: { a: [[-1, .06, .55, .08, .58]], c: -.02, q: 1 },
  q: { a: [[-1, -.08, .46, -.06, .6], [1, .17, .46, .14, .6]], c: .1, q: 1 }, b: { a: [[-1, -.13, .45, -.1, .62], [1, .13, .45, .1, .62]], c: 0, q: 0 },
};
const FORMS = {
  BM: 'MB', BS: 'SB', BO: 'OB', BG: 'BG', BR: 'BR', MS: 'MS', MO: 'OM', MG: 'GM', MR: 'MR', SO: 'SO', SG: 'SG', SR: 'RS', OG: 'GO', OR: 'OR', GR: 'RG',
  BMS: 'MSB', BMO: 'OMB', BMG: 'MGB', BMR: 'RBM', BSO: 'BSO', BSG: 'SBG', BSR: 'RSB', BOG: 'GOB', BOR: 'BRO', BGR: 'RGB',
  MSO: 'MOS', MSG: 'SGM', MSR: 'MRS', MOG: 'GMO', MOR: 'OMR', MGR: 'GRM', SOG: 'SOG', SOR: 'OSR', SGR: 'SRG', OGR: 'ROG', BMSOGR: 'BOM',
};
const TINT = { B: '#ff4a1c', M: '#12b6cf', S: '#6fc92c', O: '#8a4dff', G: '#a5e4ff', R: '#b57a3c' };
const formOf = (id) => FORMS[id] || id;
export const artOf = (id) => (VUES[id] ? id : formOf(id)[0]);
export const boxOf = (id, v) => VUES[artOf(id)][v];
export const sizeOf = (id) => (SIZE[artOf(id)]) * [0, 1, 1.06, 1.13, 1.28][SPECIES[id].tier];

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
export function view(id, v) {
  const k = id + v; if (sheets[k]) return sheets[k];
  const a = artOf(id), i = pic(`d_${a}${v}`); if (!i) return null; if (a === id) return (sheets[k] = i);
  const w = i.naturalWidth, h = i.naturalHeight, out = cv(w, h), x = out.getContext('2d'), tmp = cv(w, h), y = tmp.getContext('2d'), J = JOINTS[v], F = formOf(id);
  x.drawImage(i, 0, 0);
  const dye = (color, x0, x1, y0, y1, force) => { // zone aux bords fondus, limitée au dragon
    y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, w, h); y.globalAlpha = force; y.fillStyle = color; y.fillRect(0, 0, w, h); y.globalAlpha = 1; y.globalCompositeOperation = 'destination-in';
    for (const g of [y.createLinearGradient(x0 * w, 0, x1 * w, 0), y.createLinearGradient(0, y0 * h, 0, y1 * h)]) { g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); y.fillStyle = g; y.fillRect(0, 0, w, h); }
    y.drawImage(i, 0, 0); x.globalCompositeOperation = 'color'; x.drawImage(tmp, 0, 0); x.globalCompositeOperation = 'source-over';
  };
  for (const [s, x0, y0] of J.a) dye(TINT[F[1]], .5 + x0, .5 + x0 + s * .12, 1 - y0 + .08, 1 - y0 - .06, .92);
  if (F[2]) { if (J.q) dye(TINT[F[2]], .36, .2, .5, .64, .9); dye(TINT[F[2]], .5, .5001, .2, .02, .7); }
  return (sheets[k] = out);
}
const shades = {};
function shade(id) {
  if (shades[id]) return shades[id]; const i = pic(`d_${artOf(id)}d`); if (!i) return null;
  const c = cv(i.naturalWidth, i.naturalHeight), x = c.getContext('2d'); x.drawImage(i, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#5b4a3a'; x.fillRect(0, 0, c.width, c.height); return (shades[id] = c);
}
const U = 140; // unités de dessin pour une image entière

/** Dragon de vignette : pieds en (0, 0), tourné vers la droite. */
export function drawDragon(ctx, id, t = 0, { dark = false, pearl = false } = {}) {
  const i = dark ? shade(id) : view(id, 'd'); if (!i) return;
  const [w, h] = boxOf(id, 'd'), b = Math.sin(t * 2.1) * .012, W = w * U * (1 - b * .5), H = h * U * (1 + b);
  ctx.drawImage(i, -W / 2, -H, W, H);
  if (pearl && !dark) for (let n = 0; n < 6; n++) {
    const k = Math.abs(Math.sin(t * 2 + n * 1.3)) * 8, x = Math.cos(n * 2.4) * W * .42, y = -H * .5 + Math.sin(n * 2.4) * H * .42;
    ctx.fillStyle = '#fff'; ctx.beginPath(); for (let j = 0; j < 8; j++) { const r = j % 2 ? k * .22 : k, a = j * Math.PI / 4; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.fill();
  }
}
/** Cadre du dessin, pour centrer les vignettes. */
export function dragonBox(id) { const [w, h] = boxOf(id, 'd'); return { x: -w * U / 2, y: -h * U, w: w * U, h: h * U }; }
