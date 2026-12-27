// Pictogrammes, œufs et bâtiments. Les dragons sont dans dragons.js.
import { ELEMENTS, SPECIES, BUILDINGS } from './data.js';
import { drawDragon } from './dragons.js';

export const INK = '#2a1433';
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
  ctx.save(); if (ready) ctx.rotate(Math.sin(t * 14) * .07 * (Math.sin(t * 2) > 0 ? 1 : 0));
  const p = new Path2D('M0 0C-22 0 -26 -16 -23 -30C-19 -48 -8 -58 0 -58C8 -58 19 -48 23 -30C26 -16 22 0 0 0Z');
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(p);
  const g = ctx.createLinearGradient(0, -58, 0, 0); g.addColorStop(0, A.l); g.addColorStop(1, A.c); ctx.fillStyle = g; ctx.fill(p);
  ctx.save(); ctx.clip(p); ctx.fillStyle = B.c;
  for (const [x, y, r] of [[-12, -16, 9], [12, -30, 7], [-6, -42, 5], [16, -8, 6]]) ctx.fill(oval(x, y, r, r * .85));
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fill(oval(-9, -40, 5, 10, .4)); ctx.restore();
  if (ready) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(new Path2D('M-22 -26l8 5 6-8 7 9 8-8 7 6 7-5')); }
  ctx.restore();
}

const box = (ctx, p, fill, lw = 3) => { ctx.strokeStyle = INK; ctx.lineWidth = lw * 2; ctx.stroke(p); ctx.fillStyle = fill; ctx.fill(p); };

/** Bâtiment posé en (0,0) ; une colonne fait environ 100 unités de large. */
export function drawBuilding(ctx, type, lv = 1, t = 0, { ruin = false, guard = null } = {}) {
  ctx.save(); ctx.lineJoin = 'round';
  if (ruin) {
    for (const [x, y, s] of [[-18, 4, 13], [10, 8, 15], [0, -4, 11], [24, -2, 8]]) box(ctx, poly([[x - s, y], [x - s * .6, y - s * .9], [x + s * .5, y - s], [x + s, y]]), '#6d5866', 2);
    ctx.fillStyle = 'rgba(60,40,60,.35)'; for (let i = 0; i < 3; i++) { const k = (t * .4 + i / 3) % 1; ctx.globalAlpha = 1 - k; ctx.fill(oval(Math.sin(i * 4 + t) * 8, -10 - k * 44, 6 + k * 11, 5 + k * 9)); }
    ctx.restore(); return;
  }
  const s = 1 + (lv - 1) * .035; ctx.scale(s, s);
  const trim = ['#c9826b', '#c9826b', '#e7d3b8', '#ffc648', '#8fe3d6', '#f08cc0'][Math.min(5, lv - 1)];
  if (type === 'coeur') {
    for (let i = 0; i < 7; i++) { const x = -39 + i * 13, h = 30 + [0, 16, 30, 40, 30, 16, 0][i] + lv * 2; box(ctx, poly([[x - 7, 10 - Math.abs(3 - i) * 2], [x - 7, -h], [x, -h - 6], [x + 7, -h], [x + 7, 10 - Math.abs(3 - i) * 2]]), i % 2 ? '#7d5a78' : '#694a69', 2); }
    const pu = 1 + Math.sin(t * 2.5) * .06, g = ctx.createRadialGradient(0, -26, 2, 0, -26, 24);
    g.addColorStop(0, '#fff3b8'); g.addColorStop(.5, '#ff9a3d'); g.addColorStop(1, '#ef3d4d');
    box(ctx, new Path2D(`M0 ${-4 * pu}C-28 -20 -24 ${-48 * pu} -9 -46C-3 -45 0 -40 0 -37C0 -40 3 -45 9 -46C24 ${-48 * pu} 28 -20 0 ${-4 * pu}Z`), g, 2.5);
    ctx.fillStyle = trim; for (let i = 0; i < lv; i++) ctx.fill(oval((i - (lv - 1) / 2) * 10, 4, 3.4, 3.4));
  } else if (type === 'creuset') {
    box(ctx, new Path2D('M-34 -46h22l-4 18c10 4 22 4 32 0l-4-18h22l-8 26c-6 10-46 10-52 0z'), trim);
    const cols = ['#f4512c', '#1f9fd0', '#8456d8', '#5aa836'];
    [[-23, cols[Math.floor(t / 3) % 4]], [23, cols[(Math.floor(t / 3) + 1) % 4]]].forEach(([x, c]) => { box(ctx, oval(x, -46, 13, 5), c, 1.5); ctx.fillStyle = c; for (let i = 0; i < 2; i++) { const k = (t * .7 + i * .5 + (x > 0 ? .3 : 0)) % 1; ctx.globalAlpha = 1 - k; ctx.fill(oval(x + Math.sin(k * 8) * 3, -48 - k * 24, 4 - k * 2, 4 - k * 2)); } ctx.globalAlpha = 1; });
    box(ctx, new Path2D('M-22 -14C-34 4 -20 12 0 12S34 4 22 -14Z'), '#5b3d63'); box(ctx, oval(0, -14, 22, 7), mix('#ff5fa8', '#ffd05a', .5 + Math.sin(t * 2) * .5), 1.5);
  } else if (type === 'couvoir') {
    box(ctx, new Path2D('M-36 -8C-40 14 40 14 36 -8Z'), '#a06a4a');
    ctx.strokeStyle = '#d9a873'; ctx.lineWidth = 2.5; ctx.stroke(new Path2D('M-32 -3q14 8 30 4M-22 6q20 5 42 -2M4 0q16 2 28 -5'));
    for (const [x, c] of [[-16, 'S'], [14, 'O'], [0, 'B']]) { ctx.save(); ctx.translate(x, -3); ctx.scale(.52, .52); drawEgg(ctx, c, t); ctx.restore(); }
    ctx.fillStyle = 'rgba(200,250,255,.24)'; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2.5; const d = new Path2D('M-34 -8C-34 -62 34 -62 34 -8'); ctx.fill(d); ctx.stroke(d); ctx.stroke(new Path2D('M-22 -26q3 -12 11 -17'));
    box(ctx, oval(0, -50, 5, 5), trim, 2);
  } else if (type === 'nid') {
    box(ctx, new Path2D('M-38 8C-40 -30 -16 -52 0 -56C16 -52 40 -30 38 8Z'), trim);
    ctx.strokeStyle = '#fff5e2'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke(new Path2D('M0 -54C-22 -40 -30 -20 -30 6M0 -54C22 -40 30 -20 30 6'));
    box(ctx, new Path2D('M-17 9C-18 -14 -8 -24 0 -24S18 -14 17 9Z'), '#3a2145', 2);
    if (Math.sin(t * .8 + lv) > -.6) { ctx.fillStyle = '#ffe45c'; ctx.fill(oval(-6, -8, 3, 4)); ctx.fill(oval(6, -8, 3, 4)); }
  } else if (type === 'puits') {
    box(ctx, new Path2D('M-32 -4C-32 14 32 14 32 -4Z'), '#7d5a78'); box(ctx, oval(0, -4, 32, 11), '#3a2145', 2);
    const k = Math.sin(t * 1.6) * 3;
    for (const [x, h, w, c] of [[-13, 26, 8, '#ffb330'], [12, 32, 8, '#ffb330'], [0, 46, 10, '#ffd45e']]) { box(ctx, poly([[x - w, -4], [x - w, -h + k], [x, -h - 12 + k], [x + w, -h + k], [x + w, -4]]), c, 2); ctx.fillStyle = '#fff2b8'; ctx.fill(poly([[x - w + 2, -6], [x - w + 2, -h + k], [x, -h - 9 + k], [x - 1, -6]])); }
    ctx.fillStyle = trim; ctx.fill(oval(0, 5, 5, 3));
  } else if (type === 'coffre') {
    box(ctx, new Path2D('M-14 -50h28v8c26 10 20 48 4 54h-36c-16-6-22-44 4-54z'), '#3fa39b'); box(ctx, new Path2D('M-17 -56h34v8h-34z'), trim, 2);
    ctx.strokeStyle = '#ffe2a1'; ctx.lineWidth = 3.5; ctx.stroke(new Path2D('M-27 -20l9 -8 9 8 9 -8 9 8 9 -8 9 7')); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill(oval(-15, -14, 4, 13, .2));
  } else if (type === 'perchoir') {
    box(ctx, poly([[-20, 10], [-13, -40], [13, -40], [20, 10]]), '#8a6680'); ctx.strokeStyle = 'rgba(42,20,51,.35)'; ctx.lineWidth = 2.5; ctx.stroke(new Path2D('M-16 -8h20M-4 -24h16M-6 4h22'));
    box(ctx, poly([[-27, -40], [-22, -50], [22, -50], [27, -40]]), trim, 2.5);
    if (guard) { ctx.translate(0, -49); ctx.scale(.62, .62); drawDragon(ctx, guard.sp, t, { pearl: guard.pearl }); }
    else { box(ctx, oval(0, -58, 9, 9), '#c9b6c4', 2); }
  } else if (type === 'obelisque') {
    box(ctx, oval(0, 4, 24, 9), '#7d5a78'); const b = Math.sin(t * 1.8) * 3;
    box(ctx, poly([[-11, -8 + b], [-13, -40 + b], [0, -64 + b], [13, -40 + b], [11, -8 + b], [0, 0 + b]]), '#8fe3d6'); ctx.fillStyle = '#e6fffa'; ctx.fill(poly([[-8, -10 + b], [-10, -39 + b], [0, -58 + b], [-1, -5 + b]]));
    ctx.strokeStyle = trim; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, -28 + b, 24, 8, Math.sin(t) * .15, .2, Math.PI - .2); ctx.stroke();
  }
  ctx.restore();
}
export const buildingName = (t) => BUILDINGS[t].name;
