// Pictogrammes, œufs et bâtiments. Les dragons sont dans dragons.js.
import { ELEMENTS, SPECIES, BUILDINGS } from './data.js';
import { drawDragon } from './dragons.js';

export const INK = '#0d0b10';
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
  ctx.save(); if (ready) ctx.rotate(Math.sin(t * 14) * .035 * (Math.sin(t * 2) > 0 ? 1 : 0));
  const p = new Path2D('M0 0C-22 0 -26 -16 -23 -30C-19 -48 -8 -58 0 -58C8 -58 19 -48 23 -30C26 -16 22 0 0 0Z');
  const g = ctx.createRadialGradient(-9, -40, 3, 0, -26, 38); g.addColorStop(0, mix(A.c, A.l, .5)); g.addColorStop(.5, mix(A.c, A.d, .35)); g.addColorStop(1, mix(A.d, INK, .5)); ctx.fillStyle = g; ctx.fill(p);
  ctx.save(); ctx.clip(p); // coquille d'écailles
  for (let r = 0; r < 8; r++) for (let k = -3; k <= 3; k++) { const x = k * 9 + (r % 2) * 4.5, y = -54 + r * 8; ctx.fillStyle = (r * 5 + k * 3 + 30) % 7 < 2 ? B.c : INK; ctx.globalAlpha = (r * 5 + k * 3 + 30) % 7 < 2 ? .55 : .16; ctx.fill(new Path2D(`M${x - 4.500} ${y}Q${x} ${y - 5} ${x + 4.500} ${y}Q${x + 3} ${y + 6} ${x} ${y + 8}Q${x - 3} ${y + 6} ${x - 4.500} ${y}Z`)); }
  ctx.globalAlpha = 1; ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke(p);
  if (ready) { glow(ctx, 0, -28, 34, B.l, .5); const c = new Path2D('M-22 -27l8 4 5-6 8 9 8-8 6 6 8-5M-1 -20l-3 9 5 6'); ctx.strokeStyle = B.l; ctx.lineWidth = 2; ctx.stroke(c); ctx.strokeStyle = '#fff'; ctx.lineWidth = .8; ctx.stroke(c); }
  ctx.restore();
}

function glow(ctx, x, y, r, c, a = 1) { ctx.save(); ctx.globalAlpha *= a; ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, c + '00'); ctx.fillStyle = g; ctx.fill(oval(x, y, r, r)); ctx.restore(); }
/** Volume cylindrique ou conique, éclairé de la gauche, avec assises de pierre. */
function drum(ctx, x, y, r, h, c, { top = r, brick = 8, cap = mix(c, '#ffffff', .12) } = {}) {
  const f = .36, p = new Path2D(); p.moveTo(x - top, y - h); p.lineTo(x - r, y); p.ellipse(x, y, r, r * f, 0, Math.PI, 0, true); p.lineTo(x + top, y - h); p.closePath();
  const g = ctx.createLinearGradient(x - r, 0, x + r, 0); g.addColorStop(0, mix(c, INK, .25)); g.addColorStop(.25, mix(c, '#fff0d8', .2)); g.addColorStop(.6, mix(c, INK, .35)); g.addColorStop(1, mix(c, INK, .75)); ctx.fillStyle = g; ctx.fill(p);
  if (brick) { ctx.save(); ctx.clip(p); ctx.strokeStyle = 'rgba(8,6,10,.42)'; ctx.lineWidth = 1; ctx.beginPath(); for (let k = brick, n = 0; k < h + r; k += brick, n++) { const w = r + (top - r) * k / h; ctx.moveTo(x - w, y - k); ctx.ellipse(x, y - k, w, w * f, 0, Math.PI, 0, true); for (let i = 0; i < 6; i++) { const a = (i + (n % 2) / 2) / 6 * Math.PI, bx = x - Math.cos(a) * w, by = y - k + Math.sin(a) * w * f; ctx.moveTo(bx, by); ctx.lineTo(bx, by + brick); } } ctx.stroke(); ctx.restore(); }
  ctx.fillStyle = cap; const e = oval(x, y - h, top, top * f); ctx.fill(e); ctx.strokeStyle = 'rgba(8,6,10,.75)'; ctx.lineWidth = 1.3; ctx.stroke(p); ctx.stroke(e);
}
/** Prisme de basalte ou de cristal à deux faces. */
function shard(ctx, x, y, w, h, c, lean = 0) {
  const T = x + lean; ctx.fillStyle = mix(c, '#fff0d8', .2); ctx.fill(poly([[x - w, y], [T - w, y - h * .8], [T, y - h], [x + w * .15, y + w * .3]])); ctx.fillStyle = mix(c, INK, .5); ctx.fill(poly([[x + w * .15, y + w * .3], [T, y - h], [T + w, y - h * .74], [x + w, y]]));
  ctx.strokeStyle = 'rgba(8,6,10,.7)'; ctx.lineWidth = 1.1; ctx.stroke(poly([[x - w, y], [T - w, y - h * .8], [T, y - h], [T + w, y - h * .74], [x + w, y], [x + w * .15, y + w * .3]]));
}
const STONE = '#6b6460', BASALT = '#45424a', WOOD = '#5a4433';

/** Bâtiment posé en (0,0) ; une colonne fait environ 100 unités de large. */
export function drawBuilding(ctx, type, lv = 1, t = 0, { ruin = false, guard = null } = {}) {
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; const stroke = (d, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(new Path2D(d)); };
  if (ruin) {
    drum(ctx, 0, 6, 34, 5, BASALT, { brick: 0 }); for (const [x, y, w, h, l] of [[-22, 3, 7, 18, -5], [4, -2, 9, 26, 4], [22, 6, 6, 13, 6], [-6, 9, 6, 10, -2]]) shard(ctx, x, y, w, h, STONE, l);
    glow(ctx, 0, 0, 26, '#ff6a2a', .35 + Math.sin(t * 5) * .08); for (let i = 0; i < 4; i++) { const k = (t * .25 + i / 4) % 1; ctx.fillStyle = `rgba(30,27,32,${.55 * (1 - k)})`; ctx.fill(oval(Math.sin(i * 4 + t * .5) * 9, -12 - k * 60, 8 + k * 16, 7 + k * 13)); }
    ctx.restore(); return;
  }
  const s = 1 + (lv - 1) * .03; ctx.scale(s, s);
  const trim = ['#54504f', '#7c6248', '#8f6a3c', '#8d9196', '#b9924c', '#d8b566', '#c65a3c', '#6fb0b4', '#a58ad0', '#f0e2b8'][Math.min(9, lv - 1)], up = lv * 1.8, fl = .8 + Math.sin(t * 7) * .1 + Math.sin(t * 11) * .08;
  if (type === 'coeur') {
    drum(ctx, 0, 8, 42, 10, BASALT); [[-30, 30], [-19, 46], [30, 32], [19, 48], [-7, 58], [7, 56]].forEach(([x, h]) => shard(ctx, x, -4 - Math.abs(x) * -.08, 7.5, h + up, BASALT, x * .12));
    glow(ctx, 0, -20, 46, '#ff5a1f', .55 * fl); ctx.fillStyle = '#1a1012'; ctx.fill(poly([[-15, 2], [-17, -22], [-5, -40], [0, -44], [6, -38], [17, -20], [14, 2]]));
    const g = ctx.createRadialGradient(0, -14, 1, 0, -14, 24); g.addColorStop(0, '#fff0c0'); g.addColorStop(.35, '#ff9a3a'); g.addColorStop(1, '#8a1f12'); ctx.fillStyle = g; ctx.fill(new Path2D('M0 0C-13 -2 -14 -16 -8 -24C-6 -19 -4 -20 -3 -33C4 -28 5 -20 7 -23C14 -14 12 -2 0 0Z'));
    stroke('M-15 2L-17 -22L-5 -40L0 -44L6 -38L17 -20L14 2', 3, trim); [[-24, 3], [24, 3], [-34, -4], [34, -4]].forEach(([x, y]) => shard(ctx, x, y + 6, 5, 17, STONE, -x * .08));
    stroke('M-22 10L-30 14M0 9L4 17M20 10L32 13', 1.8, '#ff7a30');
  } else if (type === 'creuset') {
    drum(ctx, 0, 8, 34, 9, STONE); for (const x of [-27, 27]) { drum(ctx, x, 3, 6, 40 + up, BASALT, { top: 5 }); const c = x < 0 ? '#e0602c' : '#4fa3bd'; glow(ctx, x, -44 - up, 16, c, fl); ctx.fillStyle = c; ctx.fill(new Path2D(`M${x} ${-37 - up}C${x - 6} ${-40 - up} ${x - 4} ${-46 - up} ${x} ${-55 - up}C${x + 4} ${-46 - up} ${x + 6} ${-40 - up} ${x} ${-37 - up}Z`)); stroke(`M${x} ${-34 - up}Q${x * .8} -36 ${x * .55} -27`, 2.6, trim); }
    const g = ctx.createLinearGradient(-22, 0, 22, 0); g.addColorStop(0, '#2c2a2f'); g.addColorStop(.3, '#5b575c'); g.addColorStop(1, '#121015'); ctx.fillStyle = g; const b = new Path2D('M-22 -26C-27 -6 -14 2 0 2S27 -6 22 -26Z'); ctx.fill(b); stroke('M-24 -14Q0 -5 24 -14', 2.4, trim);
    const q = mix('#c2482a', '#7a62c0', .5 + Math.sin(t * .9) * .5); ctx.fillStyle = '#17151a'; ctx.fill(oval(0, -26, 23, 8)); ctx.fillStyle = q; ctx.fill(oval(0, -26, 19, 6)); glow(ctx, 0, -30, 28, q, .8 * fl); for (let i = 0; i < 4; i++) { const k = (t * .4 + i / 4) % 1; ctx.fillStyle = mix(q, '#ffffff', .35); ctx.globalAlpha = (1 - k) * .7; ctx.fill(oval(Math.sin(i * 5 + k * 4) * 10, -28 - k * 32, 1.8, 1.8)); } ctx.globalAlpha = 1;
  } else if (type === 'couvoir') {
    drum(ctx, 0, 8, 38, 12, STONE, { cap: '#2a2220' }); for (const [x, y, c, k] of [[-14, -3, 'S', .6], [15, -3, 'O', .56], [1, 2, 'B', .66]]) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); drawEgg(ctx, c, t); ctx.restore(); } glow(ctx, 0, -10, 30, '#ff8a3a', .3 * fl);
    for (const x of [-1, 1]) { stroke(`M${x * 35} 0C${x * 40} -36 ${x * 20} -56 0 ${-62 - up}`, 6, '#1b191d'); stroke(`M${x * 35} 0C${x * 40} -36 ${x * 20} -56 0 ${-62 - up}`, 3, trim); stroke(`M${x * 18} 9C${x * 24} -26 ${x * 12} -50 0 ${-62 - up}`, 2, '#2b282d'); } shard(ctx, 0, -58 - up, 5, 14, '#a85a35');
  } else if (type === 'nid') {
    drum(ctx, 0, 8, 38, 6, BASALT); const g = ctx.createLinearGradient(-38, -40, 38, 0); g.addColorStop(0, '#7b7068'); g.addColorStop(.5, '#48413f'); g.addColorStop(1, '#1c191b'); ctx.fillStyle = g; const p = new Path2D(`M-37 5L-34 -18L-22 -36L-10 ${-48 - up}L6 ${-52 - up}L22 -38L34 -18L38 5Q0 16 -37 5Z`); ctx.fill(p); ctx.strokeStyle = 'rgba(8,6,10,.8)'; ctx.lineWidth = 1.4; ctx.stroke(p); stroke('M-34 -18L-20 -14L-22 -36M-10 -48L-4 -34L6 -52M34 -18L22 -16L22 -38M-20 -14L-18 6M22 -16L20 8', 1, 'rgba(8,6,10,.5)');
    ctx.fillStyle = '#0a080b'; ctx.fill(new Path2D('M-18 10C-20 -12 -10 -26 0 -27S20 -12 18 10Q0 14 -18 10Z')); for (const x of [-1, 1]) for (const [a, h] of [[21, 34], [13, 42]]) { stroke(`M${x * (a + 4)} 11C${x * (a + 5)} ${-h * .6} ${x * a * .6} ${-h * .9} ${x * 3} ${-h - 2}`, 4, '#1a1614'); stroke(`M${x * (a + 4)} 11C${x * (a + 5)} ${-h * .6} ${x * a * .6} ${-h * .9} ${x * 3} ${-h - 2}`, 2.4, lv > 3 ? trim : '#a99c86'); }
    if (Math.sin(t * .7 + lv) > -.7) for (const x of [-5, 5]) { glow(ctx, x, -6, 8, '#ff9a3a', .7); ctx.fillStyle = '#ffd08a'; ctx.fill(oval(x, -6, 2.6, 1.1, x * .05)); }
  } else if (type === 'puits') {
    drum(ctx, 0, 8, 34, 10, STONE, { cap: '#0c0a0d' }); glow(ctx, 0, -2, 30, '#e0952e', .6 * fl); [[-14, 22, 5, -3], [13, 26, 6, 3], [-3, 34, 6.5, 0], [5, 18, 5, 2]].forEach(([x, h, w, l]) => shard(ctx, x, 1, w, h + up, '#b97a2a', l));
    for (const x of [-1, 1]) { stroke(`M${x * 28} 4L${x * 7} -62`, 6, '#17120f'); stroke(`M${x * 28} 4L${x * 7} -62`, 3.8, WOOD); } stroke('M-20 -24H20M-13 -46H13', 3.4, '#4a382b'); stroke('M-10 -62H10', 5, trim); stroke(`M0 -60V${-40 + Math.sin(t) * 4}`, 1.4, '#8d8479');
  } else if (type === 'coffre') {
    drum(ctx, 0, 8, 34, 8, BASALT); drum(ctx, 0, 0, 27, 30 + up, STONE); const y = -30 - up; const g = ctx.createLinearGradient(-28, 0, 28, 0); g.addColorStop(0, mix(trim, INK, .3)); g.addColorStop(.3, mix(trim, '#ffffff', .25)); g.addColorStop(1, mix(trim, INK, .75)); ctx.fillStyle = g; const d = new Path2D(`M-29 ${y}C-27 ${y - 30} 27 ${y - 30} 29 ${y}Q0 ${y + 20} -29 ${y}Z`); ctx.fill(d); ctx.strokeStyle = 'rgba(8,6,10,.8)'; ctx.lineWidth = 1.3; ctx.stroke(d); stroke(`M-14 ${y + 6}Q-12 ${y - 16} 0 ${y - 22}M14 ${y + 6}Q12 ${y - 16} 0 ${y - 22}`, 1.2, 'rgba(8,6,10,.5)');
    ctx.fillStyle = '#1a1412'; ctx.fill(new Path2D('M-11 9V-12Q0 -24 11 -12V9Q0 12 -11 9Z')); stroke('M-11 -2H11M-11 -10H11M0 9V-18', 1.8, trim); glow(ctx, 0, -5, 9, '#e0a03a', .5);
  } else if (type === 'perchoir') {
    drum(ctx, 0, 8, 25, 7, BASALT); drum(ctx, 0, 3, 18, 40, STONE, { top: 14 }); ctx.fillStyle = '#0c0a0d'; ctx.fill(new Path2D('M-3 -14V-24Q0 -29 3 -24V-14Z')); glow(ctx, 0, -20, 10, '#ff9a3a', .6 * fl); drum(ctx, 0, -36, 17, 9, STONE, { top: 25, brick: 0, cap: '#3a3638' }); stroke('M-25 -45A25 9 0 0 0 25 -45', 2.4, trim); for (const x of [-23, 23]) shard(ctx, x, -42, 3.6, 12, BASALT);
    if (guard) { ctx.translate(0, -44); ctx.scale(.66, .66); drawDragon(ctx, guard.sp, t, { pearl: guard.pearl }); } else { ctx.fillStyle = '#ffb45a'; ctx.fill(new Path2D('M0 -44C-7 -47 -4 -55 0 -64C4 -55 7 -47 0 -44Z')); glow(ctx, 0, -52, 18, '#ff7a2a', fl); }
  } else if (type === 'obelisque') {
    drum(ctx, 0, 8, 28, 6, BASALT); drum(ctx, 0, 3, 19, 6, STONE); const b = Math.sin(t * 1.2) * 1.5; ctx.fillStyle = '#504c56'; ctx.fill(poly([[-11, -2], [-7, -48 - up], [1, -44 - up], [2, 1]])); ctx.fillStyle = '#19171d'; ctx.fill(poly([[2, 1], [1, -44 - up], [7, -48 - up], [11, -2]])); stroke(`M-11 -2L-7 ${-48 - up}L1 ${-44 - up}L7 ${-48 - up}L11 -2L2 1Z`, 1.2, 'rgba(8,6,10,.8)');
    shard(ctx, 0, -52 - up + b, 7, 17, '#4f9a96'); glow(ctx, 0, -60 - up + b, 24, '#58c8bd', .6 * fl); stroke('M-6 -10l3 -4l-3 -4M-5 -22l4 0M-4 -30l3 -3l-3 -3', 1.8, '#79e0d3'); glow(ctx, -4, -22, 15, '#58c8bd', .45); stroke('M-19 -3A19 7 0 0 0 19 -3', 2, trim);
  }
  ctx.restore();
}
export const buildingName = (t) => BUILDINGS[t].name;

/** Socle d'un boss : dalle fendue et braises de son essence. */
export function drawPlinth(ctx, t, c) {
  drum(ctx, 0, 14, 46, 11, BASALT); drum(ctx, 0, 6, 36, 6, STONE); for (const [x, h] of [[-42, 34], [42, 38], [-33, 22], [34, 20]]) shard(ctx, x, 14, 6, h, BASALT, x * .14);
  glow(ctx, 0, 2, 46, c, .5 + Math.sin(t * 3) * .12);
}
/** Bannière : { c } couleur du tissu, { e } emblème, { f } découpe. */
export function drawBanner(ctx, k, t = 0) {
  const w = Math.sin(t * 2.2) * 2, v = Math.sin(t * 2.2 + 1.3) * 3, C = ELEMENTS[k.c];
  const pole = ctx.createLinearGradient(-2, 0, 3, 0); pole.addColorStop(0, '#7d6a52'); pole.addColorStop(1, '#241b16'); ctx.fillStyle = pole; ctx.fillRect(-2, -78, 4, 82); ctx.fillStyle = '#d8b566'; ctx.fill(poly([[0, -90], [4, -80], [0, -75], [-4, -80]])); ctx.fillRect(-3, -76, 33, 3);
  const low = k.f === 'droite' ? `L${29 + v} -26L${1 + v} -26` : k.f === 'fendue' ? `L${29 + v} -20L${15 + v} -32L${1 + v} -20` : `L${29 + v} -34L${15 + v} -18L${1 + v} -34`;
  const p = new Path2D(`M2 -73H29C${31 + w} -58 ${27 + w} -44 ${29 + v} -34${low}C${-1 + w} -44 ${4 + w} -58 2 -73Z`), g = ctx.createLinearGradient(2, 0, 30, 0); g.addColorStop(0, mix(C.d, INK, .35)); g.addColorStop(.35, C.d); g.addColorStop(.6, mix(C.c, C.d, .5)); g.addColorStop(1, mix(C.d, INK, .45)); ctx.fillStyle = g; ctx.fill(p); ctx.strokeStyle = '#b8954f'; ctx.lineWidth = 1.5; ctx.stroke(p);
  icon(ctx, k.e, 15.5 + w * .5, -52, 19, '#e8dcc2');
}
