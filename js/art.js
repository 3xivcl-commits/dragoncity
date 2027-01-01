// Pictogrammes, œufs, bannières et vignettes des bâtiments.
import { ELEMENTS, SPECIES, OBSTACLES } from './data.js';
import { pic } from './dragons.js';
import { ALLURES } from './allures.js';

export const INK = '#2b1a12';
const TAU = Math.PI * 2;
export const mix = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

// Pictogrammes 24×24 des essences, utilisés par le canvas et par l'interface.
export const ICONS = {
  B: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z',
  M: 'M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z',
  S: 'M4 20C3 9 9 3 21 3c0 12-6 18-14 16l-1 3-2-1z',
  O: 'M14 1 4 14h6l-2 9L20 9h-7z',
  G: 'M12 1l3 6 6-1-3 6 3 6-6-1-3 6-3-6-6 1 3-6-3-6 6 1z',
  R: 'M7 4h9l6 8-4 8H6l-4-7z',
  L: 'M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0zM19.0 10.5L23.5 11.2L23.5 12.8L19.0 13.5zM18.0 15.9L20.7 19.6L19.6 20.7L15.9 18.0zM13.5 19.0L12.8 23.5L11.2 23.5L10.5 19.0zM8.1 18.0L4.4 20.7L3.3 19.6L6.0 15.9zM5.0 13.5L0.5 12.8L0.5 11.3L5.0 10.5zM6.0 8.1L3.3 4.4L4.4 3.3L8.1 6.0zM10.5 5.0L11.2 0.5L12.7 0.5L13.5 5.0zM15.9 6.0L19.6 3.3L20.7 4.4L18.0 8.1z',
  N: 'M15 2a10.500 10.500 0 1 0 7 14.500A9 9 0 0 1 15 2z',
};
const iconPath = {};
export function icon(ctx, el, x, y, s, fill = '#fff') {
  ctx.save(); ctx.translate(x - s / 2, y - s / 2); ctx.scale(s / 24, s / 24);
  ctx.fillStyle = fill; ctx.fill(iconPath[el] ||= new Path2D(ICONS[el])); ctx.restore();
}

const oval = (x, y, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p; };
const poly = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };

/** Œuf : la coquille trahit une partie des essences, jamais l'espèce exacte. */
export function drawEgg(ctx, id, t = 0, ready = false) {
  const els = SPECIES[id].els, A = ELEMENTS[els[0]], B = ELEMENTS[els[els.length - 1]];
  ctx.save(); if (ready) ctx.rotate(Math.sin(t * 14) * .035 * (Math.sin(t * 2) > 0 ? 1 : 0));
  const p = new Path2D('M0 0C-22 0 -26 -16 -23 -30C-19 -48 -8 -58 0 -58C8 -58 19 -48 23 -30C26 -16 22 0 0 0Z');
  const g = ctx.createRadialGradient(-9, -40, 3, 0, -26, 38); g.addColorStop(0, mix(A.l, '#ffffff', .35)); g.addColorStop(.45, A.c); g.addColorStop(1, A.d); ctx.fillStyle = g; ctx.fill(p);
  ctx.save(); ctx.clip(p); // coquille d'écailles
  for (let r = 0; r < 8; r++) for (let k = -3; k <= 3; k++) { const x = k * 9 + (r % 2) * 4.5, y = -54 + r * 8; ctx.fillStyle = (r * 5 + k * 3 + 30) % 7 < 2 ? B.c : INK; ctx.globalAlpha = (r * 5 + k * 3 + 30) % 7 < 2 ? .9 : .1; ctx.fill(new Path2D(`M${x - 4.500} ${y}Q${x} ${y - 5} ${x + 4.500} ${y}Q${x + 3} ${y + 6} ${x} ${y + 8}Q${x - 3} ${y + 6} ${x - 4.500} ${y}Z`)); }
  ctx.globalAlpha = .5; ctx.fillStyle = '#fff'; ctx.fill(oval(-10, -42, 4, 7, .5)); ctx.globalAlpha = 1; ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(p);
  if (ready) { glow(ctx, 0, -28, 34, B.l, .5); const c = new Path2D('M-22 -27l8 4 5-6 8 9 8-8 6 6 8-5M-1 -20l-3 9 5 6'); ctx.strokeStyle = B.l; ctx.lineWidth = 2; ctx.stroke(c); ctx.strokeStyle = '#fff'; ctx.lineWidth = .8; ctx.stroke(c); }
  ctx.restore();
}

function glow(ctx, x, y, r, c, a = 1) { ctx.save(); ctx.globalAlpha *= a; ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, c + '00'); ctx.fillStyle = g; ctx.fill(oval(x, y, r, r)); ctx.restore(); }
/** Volume cylindrique ou conique, éclairé de la gauche, avec assises de pierre. */
/** Image d'un bâtiment : une par niveau. La jarre et la mine montrent aussi ce qu'elles contiennent (fill de 0 à 1). */
export const imageOf = (type, lv = 1, fill = 1) => `b_${type}${lookOf(lv)}${type === 'coffre' ? (fill < .03 ? '_0' : fill < .3 ? '_1' : fill < .6 ? '_2' : fill < .92 ? '_3' : '_4') : type === 'puits' ? (fill < .04 ? '_0' : fill < .7 ? '_1' : '_2') : ''}`;
export const lookOf = (lv = 1) => Math.max(1, Math.min(10, Math.floor(lv)));
/** Vignette d'un bâtiment, posée sur (0, 0) et haute d'environ 70 unités. */
export function drawBuilding(ctx, type, lv = 1, t = 0, fill = 1) {
  if (OBSTACLES[type]) { const i = pic('o_' + type); if (!i) return; const w = i.naturalWidth, h = i.naturalHeight, k = Math.min(78 / h, 96 / w); ctx.drawImage(i, -w * k / 2, 15 - h * k, w * k, h * k); return; }
  if (type === 'rempart') { // un angle d'enceinte : deux pans de mur et trois piliers
    const i = pic('r_' + lookOf(lv)); if (!i) return; const u = 44, c = i.naturalWidth / 2;
    for (const [f, x, z] of [[3, -.866, -.25], [3, .866, -.25], [2, -.433, 0], [1, .433, 0], [3, 0, .25]]) ctx.drawImage(i, f % 2 * c, (f >> 1) * c, c, c, (x - .8) * u, -10 + (z * .674 - 1.15) * u, 1.6 * u, 1.6 * u); return;
  }
  const i = pic(imageOf(type, lv, fill)); if (!i) return; const w = i.naturalWidth, H = i.naturalHeight, h = H * ALLURES[type].top[lookOf(lv) - 1], k = Math.min(84 / h, 96 / w) * (.94 + lv * .006), b = Math.sin(t * 2) * .008;
  ctx.drawImage(i, 0, H - h, w, h, -w * k / 2, 15 - h * k * (1 + b), w * k, h * k * (1 + b));
}
/** Bannière : { c } couleur du tissu, { e } emblème, { f } découpe. */
export function drawBanner(ctx, k, t = 0) {
  const w = Math.sin(t * 2.2) * 2, v = Math.sin(t * 2.2 + 1.3) * 3, C = ELEMENTS[k.c];
  const pole = ctx.createLinearGradient(-2, 0, 3, 0); pole.addColorStop(0, '#a06a38'); pole.addColorStop(1, '#5a3820'); ctx.fillStyle = pole; ctx.fillRect(-2, -78, 4, 82); ctx.fillStyle = '#ffcf4a'; ctx.fill(poly([[0, -90], [4, -80], [0, -75], [-4, -80]])); ctx.fillRect(-3, -76, 33, 3);
  const low = k.f === 'droite' ? `L${29 + v} -26L${1 + v} -26` : k.f === 'fendue' ? `L${29 + v} -20L${15 + v} -32L${1 + v} -20` : `L${29 + v} -34L${15 + v} -18L${1 + v} -34`;
  const p = new Path2D(`M2 -73H29C${31 + w} -58 ${27 + w} -44 ${29 + v} -34${low}C${-1 + w} -44 ${4 + w} -58 2 -73Z`), g = ctx.createLinearGradient(2, 0, 30, 0); g.addColorStop(0, mix(C.c, C.d, .45)); g.addColorStop(.4, C.c); g.addColorStop(.65, mix(C.c, C.l, .25)); g.addColorStop(1, mix(C.c, C.d, .6)); ctx.fillStyle = g; ctx.fill(p); ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 2.4; ctx.stroke(p);
  icon(ctx, k.e, 15.5 + w * .5, -52, 19, '#fff6dc');
}
