// Dessin procédural : dragons composés à partir de leurs essences, bâtiments, colonnes hexagonales.
import { ELEMENTS, SPECIES, BUILDINGS } from './data.js';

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

/** Membre effilé le long d'une courbe quadratique. */
function limb(a, b, c, w0, w1, n = 12) {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, x = u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], y = u * u * a[1] + 2 * u * t * b[1] + t * t * c[1];
    let dx = 2 * u * (b[0] - a[0]) + 2 * t * (c[0] - b[0]), dy = 2 * u * (b[1] - a[1]) + 2 * t * (c[1] - b[1]);
    const m = Math.hypot(dx, dy) || 1, w = w0 + (w1 - w0) * t; dx /= m; dy /= m;
    L.push([x - dy * w, y + dx * w]); R.push([x + dy * w, y - dx * w]);
  }
  const p = new Path2D(); [...R, ...L.reverse()].forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath();
  p.addPath(oval(a[0], a[1], w0, w0)); p.addPath(oval(c[0], c[1], w1, w1));
  return p;
}
const oval = (x, y, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p; };
const poly = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };

/** Un ornement d'essence planté en (x,y), orienté selon rot, de taille s. */
function ornament(ctx, el, x, y, rot, s, t, ink) {
  const E = ELEMENTS[el];
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.lineWidth = 2.4 / s; ctx.strokeStyle = ink; ctx.lineJoin = 'round';
  const w = Math.sin(t * 6 + x) * .12; let p;
  if (el === 'B') { p = new Path2D(`M-5 1C-9 -7 ${-3 + w * 20} -9 ${w * 40} -20C3 -12 9 -8 5 1Z`); }
  else if (el === 'M') { p = new Path2D('M-7 2C-8 -8 -2 -15 8 -17C5 -12 9 -9 6 -6C9 -4 7 0 6 2Z'); }
  else if (el === 'S') { p = new Path2D(`M0 2C-10 -5 -7 -14 ${w * 14} -20C7 -14 10 -5 0 2Z`); }
  else if (el === 'O') { p = poly([[-4, 2], [-6, -9], [-1, -8], [-2, -20], [7, -7], [2, -7], [4, 2]]); }
  else if (el === 'G') { p = poly([[-5, 2], [-7, -8], [-1, -20], [5, -9], [4, 2]]); }
  else { p = poly([[-8, 2], [-7, -7], [-2, -11], [5, -9], [8, 2]]); }
  ctx.stroke(p); ctx.fillStyle = el === 'R' ? E.d : E.c; ctx.fill(p);
  ctx.fillStyle = E.l;
  if (el === 'B') ctx.fill(new Path2D('M-2 0C-4 -5 -1 -7 0 -12C2 -7 4 -4 2 0Z'));
  else if (el === 'S') { ctx.fillRect(-.7, -15, 1.4, 15); }
  else if (el === 'G') ctx.fill(poly([[-2, 0], [-3, -8], [-1, -16], [0, -8]]));
  else if (el === 'O') ctx.fill(poly([[-2, 0], [-3, -7], [1, -6], [2, 0]]));
  else if (el === 'M') { ctx.lineWidth = 1.2; ctx.strokeStyle = E.l; ctx.stroke(new Path2D('M-3 0C-3 -6 0 -10 4 -13M1 0C1 -4 3 -6 5 -7')); }
  else ctx.fill(poly([[-5, -5], [-2, -9], [3, -7], [0, -5]]));
  ctx.restore();
}

/** Dragon tourné vers la droite, pieds en (0,0), environ 110 unités de large. */
export function drawDragon(ctx, id, t = 0, { fly = false, pearl = false, dark = false, hurt = 0 } = {}) {
  const S = SPECIES[id], T = S.tier, prism = T === 4;
  const e = prism ? ['O', 'M', 'B'] : [S.els[0], S.els[1] || S.els[0], S.els[2] || S.els[1] || S.els[0]];
  const [A, B, C] = e.map((k) => ELEMENTS[k]);
  const sil = (c) => (dark ? '#4b3557' : hurt ? mix(c, '#ffffff', hurt) : pearl ? mix(c, '#fff1fb', .38) : c);
  const ink = dark ? '#4b3557' : INK;
  const br = Math.sin(t * 2.4), flap = fly ? Math.sin(t * 9) : Math.sin(t * 1.7) * .25;
  const g = [, { bx: 23, by: 19, nk: 12, hr: 18, wg: .62, leg: 9 }, { bx: 29, by: 20, nk: 24, hr: 16, wg: .95, leg: 13 }, { bx: 33, by: 21, nk: 36, hr: 16, wg: 1.25, leg: 16 }, { bx: 37, by: 23, nk: 46, hr: 18, wg: 1.5, leg: 18 }][T];
  const build = { B: [0, 0, 0], M: [4, -1, 4], S: [-1, 2, 2], O: [-3, -3, 7], G: [-2, 0, 0], R: [5, 4, -7] }[e[0]]; // silhouette propre à l'essence dominante
  g.bx += build[0]; g.by += build[1]; g.nk = Math.max(8, g.nk + build[2]);
  const cy = -g.leg - g.by + br * .8, hx = g.bx * .72 + g.nk * .42, hy = cy - g.nk - 9 + br * 1.4;
  const tip = [-g.bx - 24 - T * 5, cy - 6 - T * 3 + Math.sin(t * 2) * 5];
  const grad = (y0, y1, c0, c1) => { const q = ctx.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, c0); q.addColorStop(1, c1); return q; };
  const orn = (k, x, y, r, s) => (dark ? ornamentDark(ctx, x, y, r, s) : ornament(ctx, k, x, y, r, s, t, ink));
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  const wing = (far) => {
    ctx.save(); ctx.translate(-2 + (far ? 9 : -3), cy - g.by * .62); ctx.scale(g.wg, g.wg * (far ? .92 : 1)); ctx.rotate(-.1 - flap * .55 + (far ? .22 : 0));
    const p = new Path2D('M0 4C-6 -18 -14 -34 -32 -46C-34 -36 -40 -30 -50 -27C-42 -20 -42 -13 -46 -5C-34 -8 -28 -3 -26 5C-18 0 -8 2 0 4Z');
    ctx.strokeStyle = ink; ctx.lineWidth = 5 / g.wg; ctx.stroke(p);
    const q = ctx.createLinearGradient(0, 0, -44, -30); q.addColorStop(0, sil(far ? C.d : C.c)); q.addColorStop(1, sil(far ? C.c : C.l)); ctx.fillStyle = dark ? ink : q; ctx.fill(p);
    if (!dark) { ctx.strokeStyle = sil(C.d); ctx.lineWidth = 2.2; ctx.stroke(new Path2D('M0 3C-8 -16 -16 -32 -32 -45M-3 0C-16 -14 -32 -22 -49 -27M-4 2C-18 -6 -32 -7 -45 -5')); }
    ctx.restore();
  };
  wing(true);

  // Queue, puis son ornement.
  const tail = limb([-g.bx * .6, cy + 4], [-g.bx - 14, cy + 16], tip, g.by * .52, 3.5);
  orn(e[2], tip[0], tip[1], -1.1, .75 + T * .12);
  const legs = (dx, c) => { for (const [x, k] of [[-g.bx * .45, 1], [g.bx * .42, -1]]) { const s = fly ? 5 : 0, p = limb([x + dx, cy + g.by * .4], [x + dx - s, cy + g.by], [x + dx + 2 - s * k, -4 - s], 7.5, 5.5, 5); p.addPath(oval(x + dx + 5 - s * k, -4 - s, 8.5, 4.6)); ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.stroke(p); ctx.fillStyle = c; ctx.fill(p); } };
  legs(8, sil(A.d));
  const back = T === 1 ? 2 : T + 1; // crête dorsale
  for (let i = 0; i < back; i++) { const a = -2.35 + i * (1.15 / Math.max(1, back - 1)); orn(e[1], Math.cos(a) * g.bx * .95 - 4, cy + Math.sin(a) * g.by * .92 + 2, a + 1.57, .6 + T * .08); }

  const body = oval(0, cy, g.bx, g.by, -.12), neck = limb([g.bx * .5, cy - 2], [g.bx * .98, cy - g.nk * .45], [hx - 2, hy + 3], g.by * .72, g.hr * .55);
  const skull = oval(hx, hy, g.hr, g.hr * .88), snout = oval(hx + g.hr * .82, hy + g.hr * .3, g.hr * .66, g.hr * .46, .08);
  // Cornes derrière la tête
  orn(e[0], hx - g.hr * .55, hy - g.hr * .55, -.75, .72 + T * .1);
  const all = [tail, body, neck, skull, snout];
  ctx.strokeStyle = ink; ctx.lineWidth = 5.4; all.forEach((p) => ctx.stroke(p));
  ctx.fillStyle = dark ? ink : grad(hy - g.hr, 0, sil(mix(A.c, A.l, .25)), sil(mix(A.c, B.c, T > 1 ? .85 : 0)));
  all.forEach((p) => ctx.fill(p));

  if (!dark) {
    // Ventre strié et taches de la seconde essence
    ctx.save(); ctx.clip(body); ctx.fillStyle = sil(mix(B.l, '#ffffff', .25)); ctx.fill(oval(g.bx * .25, cy + g.by * .68, g.bx * .85, g.by * .62, -.15));
    ctx.strokeStyle = sil(mix(B.l, B.d, .3)); ctx.lineWidth = 1.6; for (let i = 0; i < 4; i++) ctx.stroke(new Path2D(`M${-g.bx * .4 + i * g.bx * .36} ${cy + g.by * .25}q5 9 2 18`));
    ctx.fillStyle = sil(prism ? '#ff8ec7' : C.c); ctx.globalAlpha = .75;
    if (T > 1) for (const [x, y, r] of [[-.55, -.3, 5], [-.2, -.55, 3.6], [-.3, 0, 3]]) ctx.fill(oval(x * g.bx, cy + y * g.by, r, r * .8));
    ctx.restore();
  }
  legs(-2, sil(A.c));
  orn(e[0], hx - g.hr * .1, hy - g.hr * .74, -.28, .72 + T * .1);
  if (!dark) {
    // Visage
    const bl = (t * .37 + id.length * .21) % 1 > .965 ? .12 : 1, ex = hx + g.hr * .28, ey = hy - g.hr * .1;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = ink; ctx.lineWidth = 2; const eye = oval(ex, ey, g.hr * .34, g.hr * .4 * bl); ctx.fill(eye); ctx.stroke(eye);
    if (bl === 1) { ctx.fillStyle = ink; ctx.fill(oval(ex + 1.6, ey + .5, g.hr * .19, g.hr * .27)); ctx.fillStyle = '#fff'; ctx.fill(oval(ex + 3, ey - 2, 1.7, 1.7)); }
    ctx.fillStyle = ink; ctx.fill(oval(hx + g.hr * 1.22, hy + g.hr * .13, 1.5, 1.9));
    ctx.lineWidth = 2; ctx.stroke(new Path2D(`M${hx + g.hr * .5} ${hy + g.hr * .52}q${g.hr * .45} ${g.hr * .22} ${g.hr * .82} -${g.hr * .1}`));
    ctx.fillStyle = 'rgba(255,120,130,.45)'; ctx.fill(oval(hx + g.hr * .12, hy + g.hr * .42, 3.6, 2.4));
  }
  wing(false);
  if (pearl && !dark) { ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const a = t * .9 + i * 1.7, k = Math.abs(Math.sin(t * 2 + i)) * 3.4; ctx.fill(poly([[0, -k * 1.6], [k * .4, -k * .4], [k * 1.6, 0], [k * .4, k * .4], [0, k * 1.6], [-k * .4, k * .4], [-k * 1.6, 0], [-k * .4, -k * .4]].map(([x, y]) => [x + Math.cos(a) * 42, y + cy - 12 + Math.sin(a) * 30]))); } }
  ctx.restore();
}
function ornamentDark(ctx, x, y, r, s) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s); ctx.fillStyle = '#4b3557'; ctx.fill(poly([[-7, 2], [0, -19], [7, 2]])); ctx.restore(); }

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
