// Dragons procéduraux. Chaque essence a sa propre anatomie :
//   1re essence de FORMS -> corps, pattes, tête ; 2e -> ailes, crête et motifs ; 3e -> queue et aura.
import { SPECIES } from './data.js';

const INK = '#0d0b10', DARK = '#4a4550', TAU = Math.PI * 2;
const FORMS = {
  BM: 'MB', BS: 'SB', BO: 'OB', BG: 'BG', BR: 'BR', MS: 'MS', MO: 'OM', MG: 'GM', MR: 'MR', SO: 'SO', SG: 'SG', SR: 'RS', OG: 'GO', OR: 'OR', GR: 'RG',
  BMS: 'MSB', BMO: 'OMB', BMG: 'MGB', BMR: 'RBM', BSO: 'BSO', BSG: 'SBG', BSR: 'RSB', BOG: 'GOB', BOR: 'BRO', BGR: 'RGB',
  MSO: 'MOS', MSG: 'SGM', MSR: 'MRS', MOG: 'GMO', MOR: 'OMR', MGR: 'GRM', SOG: 'SOG', SOR: 'OSR', SGR: 'SRG', OGR: 'ROG', BMSOGR: 'PGB',
};
export const formOf = (id) => { const f = FORMS[id] || id; return [f[0], f[1] || f[0], f[2] || f[1] || f[0]]; };

// Peaux et matières : teintes sourdes, l'essence brille dans les détails.
const MAT = {
  B: { c: '#93331f', d: '#3a120f', l: '#e98a3c' }, M: { c: '#2c6478', d: '#10303e', l: '#8cc0c2' }, S: { c: '#556a3a', d: '#222e1b', l: '#a7b574' },
  O: { c: '#544a7a', d: '#221d3d', l: '#c2b0ff' }, G: { c: '#8ba6b6', d: '#3d5364', l: '#e2eef3' }, R: { c: '#75665a', d: '#2f2926', l: '#b8a68f' }, P: { c: '#bfae8d', d: '#54442f', l: '#efe6cf' },
};

const mix = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const oval = (x, y, rx, ry = rx, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p; };
const poly = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };

/** Échantillonne une épine [x, y, demi-largeur] lissée (Catmull-Rom). */
function spine(pts, step = 7) {
  const out = [], at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < step; k++) {
    const t = k / step, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1, 2].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  out.push([...pts[pts.length - 1]]);
  return out.map((p, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: p[0], y: p[1], w: p[2], dx: (b[0] - a[0]) / m, dy: (b[1] - a[1]) / m }; });
}
/** Peau autour d'une épine ; off décale vers le ventre, k change l'épaisseur. */
function skin(S, k = 1, off = 0) {
  const L = [], R = [];
  for (const s of S) { const cx = s.x - s.dy * s.w * off, cy = s.y + s.dx * s.w * off; L.push([cx + s.dy * s.w * k, cy - s.dx * s.w * k]); R.push([cx - s.dy * s.w * k, cy + s.dx * s.w * k]); }
  const p = poly([...L, ...R.reverse()]), e = S[S.length - 1]; p.addPath(oval(e.x - e.dy * e.w * off, e.y + e.dx * e.w * off, e.w * k)); return p;
}
const limb = (pts) => { const p = skin(spine(pts, 4)); p.addPath(oval(...pts[0])); return p; };

// Corps : épine de la queue vers la nuque, tête, attache d'aile, pattes [arrière-plan, premier plan].
const BODY = {
  B: { s: [[-64, -20, 2], [-50, -9, 5], [-30, -14, 10], [-10, -30, 17], [4, -48, 17], [12, -66, 10], [17, -80, 8]], head: [23, -88, -.05], wing: [-4, -56, 1], crest: [.5, .97],
    legs: [[[4, -28, 11], [16, -16, 7], [8, -7, 5], [12, -3, 5]], [[-10, -26, 13], [4, -15, 8], [-6, -7, 5], [-2, -3, 5.5]]], arms: [[12, -52, 5], [24, -46, 3.6], [29, -52, 3]], foot: [13, 5] },
  M: { s: [[-62, -40, 2], [-56, -20, 5], [-36, -8, 9], [-4, -9, 12], [26, -13, 13], [33, -29, 12], [12, -38, 12], [-9, -50, 12], [-7, -69, 11], [8, -83, 9]], head: [18, -89, .06], wing: [-10, -58, .82], crest: [.74, .98], legs: [], fins: 1 },
  S: { s: [[-50, -66, 2.5], [-40, -56, 6], [-24, -47, 13], [-4, -43, 13], [15, -47, 13], [25, -62, 8], [28, -78, 6.5]], head: [34, -87, .12], wing: [2, -54, .92], crest: [.3, .95],
    legs: [[[-14, -42, 9], [-8, -26, 5], [-14, -13, 3.4], [-11, -4, 3.6]], [[23, -42, 8], [27, -24, 4.4], [23, -12, 3.4], [25, -4, 3.6]], [[-26, -42, 11], [-20, -26, 5.6], [-29, -13, 3.6], [-25, -4, 3.8]], [[12, -42, 9], [15, -24, 4.8], [10, -12, 3.6], [12, -4, 3.8]]], foot: [6, 4.4], hoof: 1 },
  O: { s: [[-76, -36, 1.4], [-56, -22, 3.5], [-32, -27, 8], [-6, -39, 14], [12, -51, 11], [24, -65, 6.5], [30, -74, 6]], head: [36, -80, .1], wing: [2, -50, 1.3], crest: [.35, .97],
    legs: [[[4, -34, 8], [13, -22, 4.6], [8, -10, 3], [11, -4, 3]], [[-8, -32, 9.5], [2, -20, 5], [-5, -10, 3.2], [-2, -4, 3.2]]], foot: [11, 3.4], claw: 1 },
  G: { s: [[-44, -70, 4], [-60, -52, 8], [-58, -30, 9], [-40, -22, 11], [-18, -29, 16], [6, -36, 15], [18, -50, 11], [22, -62, 10]], head: [28, -71, .06], wing: [-2, -46, .95], crest: [.52, .9], ruff: 1,
    legs: [[[-16, -26, 10], [-10, -14, 6], [-14, -5, 5]], [[18, -32, 9], [23, -17, 6], [22, -5, 5]], [[-28, -26, 14], [-19, -14, 8], [-25, -5, 5.6]], [[5, -32, 11], [9, -17, 7], [7, -5, 5.6]]], foot: [10, 5.4] },
  R: { s: [[-68, -16, 5], [-50, -17, 9], [-28, -29, 20], [2, -34, 25], [26, -31, 16], [37, -30, 13]], head: [47, -33, .06], wing: [-4, -52, .72], crest: [.32, .82], shell: 1,
    legs: [[[-20, -22, 13], [-18, -5, 11]], [[28, -22, 12], [30, -5, 10]], [[-34, -22, 15], [-34, -5, 12]], [[12, -20, 14], [13, -5, 12]]], foot: [14, 6] },
  P: { s: [[-78, -62, 2], [-82, -42, 5], [-66, -24, 8], [-42, -26, 12], [-16, -36, 17], [8, -44, 16], [22, -62, 10], [20, -82, 8.5], [27, -98, 8]], head: [34, -105, .04], wing: [-2, -54, 1.02], crest: [.56, .98],
    legs: [[[-14, -32, 10], [-6, -18, 6], [-12, -5, 5]], [[16, -40, 9], [28, -28, 5.6], [27, -5, 5]], [[-28, -32, 14], [-18, -18, 7.5], [-26, -5, 5.6]], [[4, -40, 11], [13, -22, 6.4], [9, -5, 5.6]]], foot: [12, 5.4] },
};
const HEAD = {
  P: 'M-14 2C-16 -11 -5 -16 5 -13C13 -13 20 -9 30 -6C34 -3 33 4 27 5L13 9C4 14 -11 13 -14 2Z',
  B: 'M-14 4C-16 -10 -6 -16 4 -14L14 -9C22 -8 29 -4 31 1L27 6L12 9C4 14 -10 13 -14 4Z',
  M: 'M-13 2C-14 -11 -4 -15 5 -13C14 -12 22 -8 30 -6C35 -4 33 3 28 4C20 7 12 8 6 11C-4 14 -12 11 -13 2Z',
  S: 'M-12 0C-12 -11 -3 -14 4 -12C12 -10 18 -4 26 1C29 4 26 9 21 9C12 9 6 11 0 11C-8 11 -12 7 -12 0Z',
  O: 'M-12 2C-13 -9 -4 -13 4 -12C14 -12 26 -6 37 6C26 4 20 7 12 8C4 12 -10 12 -12 2Z',
  G: 'M-14 0C-14 -12 -5 -15 3 -14C11 -13 14 -7 21 -4C25 -2 24 5 19 7C12 10 6 12 -1 12C-10 12 -14 8 -14 0Z',
  R: 'M-15 -4L-9 -15L8 -16L14 -10L28 -9L33 -3L32 9L25 14L0 15L-13 10Z',
};
const MOUTH = { P: 'M31 2Q20 1 14 4Q10 6 6 9', B: 'M29 4L17 3Q11 5 7 9', M: 'M31 2Q20 0 13 4L7 7', S: 'M25 6Q17 4 12 8', O: 'M35 6Q22 1 12 3L6 7', G: 'M21 4Q15 1 9 6', R: 'M33 5L20 2L10 6L6 10' };

export function drawDragon(ctx, id, t = 0, { fly = false, pearl = false, dark = false, hurt = 0 } = {}) {
  const T = SPECIES[id].tier, [a, b, c] = formOf(id), P = BODY[a], [A, B, C] = [a, b, c].map((k) => MAT[k]), prism = T === 4;
  const col = (h) => (dark ? DARK : hurt ? mix(h, '#ffffff', hurt) : pearl ? mix(h, '#fff1fb', .36) : h), ink = dark ? DARK : INK;
  const Z = [, .78, .93, 1.05, 1.2][T], HS = [, .96, .88, .82, .8][T], K = [, .8, 1.08, 1.34, 1.5][T];
  const flap = fly ? Math.sin(t * 8.5) : Math.sin(t * 1.7) * .22, br = Math.sin(t * 2.3);
  ctx.save(); ctx.scale(Z, Z); ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  const shade = ctx.createLinearGradient(-22, -58, 6, 6); shade.addColorStop(0, 'rgba(255,240,215,.1)'); shade.addColorStop(.35, 'rgba(8,6,14,0)'); shade.addColorStop(1, 'rgba(8,6,14,.62)'); // lumière rasante
  const line = (d, w, h) => { ctx.strokeStyle = h; ctx.lineWidth = h === ink ? w * .38 : w; ctx.stroke(typeof d === 'string' ? new Path2D(d) : d); };
  const part = (p, h, w = 4.6) => { if (typeof p === 'string') p = new Path2D(p); line(p, w, ink); ctx.fillStyle = typeof h === 'string' ? col(h) : dark ? DARK : h; ctx.fill(p); if (!dark) { ctx.fillStyle = shade; ctx.fill(p); } return p; };
  const flat = (p, h, al = 1) => { if (dark) return; ctx.globalAlpha = al; ctx.fillStyle = col(h); ctx.fill(typeof p === 'string' ? new Path2D(p) : p); ctx.globalAlpha = 1; };
  const at = (x, y, r, s, f) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s); f(); ctx.restore(); };
  const grad = (y0, y1, h0, h1) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, col(h0)); g.addColorStop(1, col(h1)); return g; };

  // Ornement pointant vers le haut, propre à la matière de l'essence.
  const spike = (el, x, y, r, s) => at(x, y, r, s, () => {
    const E = MAT[el], w = Math.sin(t * 6 + x * .3) * 3, lw = 3.6 / s;
    if (el === 'B') { part(`M-6 3C-11 -6 -4 -10 ${w - 2} -24C4 -17 11 -8 6 3Z`, E.c, lw); flat(`M-3 2C-5 -5 -1 -8 ${w * .6} -15C3 -9 5 -4 3 2Z`, E.l); }
    else if (el === 'M') { part('M-8 3C-9 -9 -4 -17 -9 -23C3 -21 10 -10 8 3Z', E.c, lw); if (!dark) line('M-3 1C-2 -8 -2 -13 -5 -19M3 1C3 -7 1 -12 -2 -17', 1.5, col(E.l)); }
    else if (el === 'S') { part('M0 3C-10 -4 -8 -15 -1 -24C8 -15 9 -4 0 3Z', E.c, lw); if (!dark) line('M0 1Q-1 -9 -1 -19M0 -6L4 -10M-1 -9L-5 -13', 1.5, col(E.l)); }
    else if (el === 'O') { part('M-5 3L-8 -10L-3 -9L-7 -25L6 -9L1 -9L6 3Z', E.l, lw); flat('M1 -9L6 3L0 3L-2 -9Z', E.c); }
    else if (el === 'G') { part('M-6 3L-7 -11L-1 -25L6 -12L5 3Z', E.c, lw); flat('M-3 2L-4 -10L-1 -21L0 2Z', E.l); }
    else { part('M-9 3L-8 -8L-2 -15L6 -12L9 3Z', E.c, lw); flat('M-9 3L-8 -8L-2 -15L-1 -6L-3 3Z', E.l, .7); }
  });
  const fan = (el, x, y, r, s, n, spread) => { for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - .5 : 0; spike(el, x, y, r + u * spread, s * (1 - Math.abs(u) * .45)); } };

  // ---------- Ailes : six constructions différentes ----------
  const wing = (el, far, tw = 0, k = 1) => {
    const E = MAT[el], s = P.wing[2] * [, .8, 1.04, 1.18, 1.2][T] * k; ctx.save(); ctx.translate(P.wing[0] + (far ? 10 : 0), P.wing[1] + br * .5); ctx.rotate(tw - flap * .5 + (far ? .34 : 0)); ctx.scale(s, s * (far ? .94 : 1));
    const w = 4.4 / s, hi = far ? mix(E.c, E.d, .55) : E.c, lo = far ? E.c : mix(E.c, E.l, .42), G = (h0, h1) => { const g = ctx.createLinearGradient(0, 0, -50, -40); g.addColorStop(0, col(h0)); g.addColorStop(1, col(h1)); return g; };
    if (el === 'B') { const q = Math.sin(t * 7) * 2.5; part(`M2 5C-4 -20 -12 -42 -34 -58C-36 -48 -44 -46 -58 -50C-52 -40 ${-56 + q} -32 -68 -28C-56 -22 ${-54 - q} -14 -60 -4C-46 -8 -40 -2 -40 10C-30 0 -14 4 2 5Z`, G(hi, lo), w); if (!dark) { line('M0 2C-8 -20 -16 -42 -34 -57M-2 1C-18 -20 -36 -38 -57 -49M-3 2C-22 -10 -42 -22 -66 -28M-4 3C-22 -2 -40 -5 -58 -4', 2.4, col(E.d)); } }
    else if (el === 'M') { part('M2 6C-2 -24 -14 -50 -30 -62C-40 -58 -42 -50 -46 -44C-58 -42 -62 -32 -60 -24C-68 -16 -64 -4 -54 0C-52 8 -40 12 -30 8C-20 10 -8 10 2 6Z', G(hi, lo), w); if (!dark) { line('M0 2C-8 -24 -18 -46 -30 -60M-2 2C-18 -18 -34 -34 -46 -43M-4 3C-22 -8 -42 -18 -59 -23M-5 4C-22 0 -38 0 -53 0', 2, col(E.l)); for (const [x, y, r] of [[-26, -36, 4], [-40, -24, 3.4], [-38, -9, 3], [-22, -20, 2.6]]) flat(oval(x, y, r), E.l, .45); } }
    else if (el === 'S') { [[-1.55, 44], [-.18, 66], [-1.2, 58], [-.55, 72], [-.88, 70]].forEach(([r, l], i) => at(0, 0, r, 1, () => { const y = -l + Math.sin(t * 2 + i) * 1.5; part(`M0 4C-14 ${y * .3} -13 ${y * .72} 0 ${y}C13 ${y * .72} 14 ${y * .3} 0 4Z`, i % 2 ? hi : mix(hi, lo, .4), w); if (!dark) line(`M0 0V${y * .85}M0 ${y * .3}l6 -7M0 ${y * .3}l-6 -7M0 ${y * .55}l5 -7M0 ${y * .55}l-5 -7`, 1.6, col(far ? E.c : E.l)); })); }
    else if (el === 'O') { part('M3 5L-6 -24L-1 -26L-26 -66L-28 -44L-36 -48L-62 -56L-50 -38L-58 -36L-78 -26L-56 -22L-60 -16L-66 0L-44 -8L-38 -4L-36 10L-20 0Z', G(hi, mix(E.c, E.l, far ? .1 : .3)), w); if (!dark) line('M0 2L-10 -24L-6 -27L-25 -62M-3 0L-22 -22L-18 -26L-59 -54M-5 1L-34 -14L-32 -18L-74 -26', 2.8, col(E.l)); }
    else if (el === 'G') { [[-1.62, 40], [-1.34, 56], [-1.06, 68], [-.78, 74], [-.5, 68], [-.24, 52]].forEach(([r, l]) => at(0, 0, r, 1, () => { part(`M-3 4L-8 ${-l * .62}L0 ${-l}L7 ${-l * .58}L4 4Z`, far ? hi : mix(E.c, E.l, .3), w); flat(`M-2 2L-6 ${-l * .6}L0 ${-l + 4}L0 2Z`, E.l, far ? .4 : .95); })); }
    else { [[-1.5, 38, 13], [-1.05, 54, 14], [-.58, 60, 14], [-.14, 46, 12]].forEach(([r, l, q], i) => at(0, 0, r, 1, () => { const f = 7 + Math.sin(t * 2 + i) * 1.6; part(poly([[-q * .5, -f], [-q, -l * .7], [-q * .3, -l], [q * .7, -l * .92], [q, -l * .4], [q * .4, -f]]), hi, w); flat(poly([[-q * .5, -f], [-q, -l * .7], [-q * .3, -l], [0, -l * .5]]), E.l, far ? .25 : .6); })); part(oval(0, 0, 7, 6), E.d, w); }
    ctx.restore();
  };

  // ---------- Assemblage ----------
  const S = spine(P.s.map(([x, y, w], i, l) => { const q = 1 - i / (l.length - 1); return [x + Math.sin(t * 1.9 + i) * 3 * q ** 3, y + Math.cos(t * 1.9 + i) * 4 * q ** 3 + br * .7 * (1 - q), w]; }));
  const end = S[S.length - 1], hx = P.head[0] + end.x - P.s.at(-1)[0], hy = P.head[1] + end.y - P.s.at(-1)[1], tail = S[0], hr = P.head[2] + br * .02, ta = Math.atan2(-tail.dx, tail.dy);
  const upto = (u) => S[Math.round(u * (S.length - 1))];
  const legs = (list, h) => { for (const L of list) { const n = L[L.length - 1], u = fly ? 5 : 0, M = L.map(([x, y, w], i) => [x - u * i * .8, y - u * i * .25, w * (i ? .8 : .94)]), fx = n[0] - u * (L.length - 1) * .8, fy = -u * (L.length - 1) * .25, [fw, fh] = P.foot.map((v) => v * .84);
    const g = limb(M); g.addPath(oval(fx + fw * .35, fy - fh, fw * .8, fh)); part(g, h); if (!dark) { if (P.hoof) flat(oval(fx + 2, fy - 3, 5.5, 3.6), A.d); else for (let i = 0; i < 3; i++) flat(poly([[fx + fw * (.4 + i * .3), fy - fh * 1.25], [fx + fw * (.72 + i * .3), fy - fh * .9], [fx + fw * (.98 + i * .3), fy + 1]]), '#8f8472'); } } };

  if (T > 2 || prism) { const g = ctx.createRadialGradient(-4, -46, 8, -4, -46, 78); if (!dark) { g.addColorStop(0, C.l + '2e'); g.addColorStop(1, C.l + '00'); ctx.fillStyle = g; ctx.fill(oval(-4, -46, 78)); } }
  if (prism) { wing('M', true, 1.05, .92); wing('S', true, .5, 1.02); wing('O', true, .02, 1.05); } else wing(b, true);
  fan(c, tail.x, tail.y, ta, .74 * K, c === 'O' ? 1 : 3, 1.7); if (c === 'O') spike('O', tail.x, tail.y, ta, 1.15 * K);
  if (prism) [...'BMSOGR'].forEach((e, i) => spike(e, tail.x, tail.y, ta + (i - 2.5) * .42, .85));
  if (c === 'R' && T > 1) part(oval(tail.x, tail.y, 9, 8), MAT.R.d);
  if (P.arms) part(limb(P.arms.map(([x, y, w]) => [x + 7, y - 1, w])), A.d);
  const half = P.legs.length / 2; legs(P.legs.slice(0, half), A.d);
  if (P.fins) at(8, -48, .9 + flap * .2, .9 * K, () => part('M-6 0C-10 14 -4 26 8 32C10 20 10 8 6 -2Z', A.d));
  const [c0, c1] = P.crest, n = 3 + T; // crête dorsale de la 2e essence
  if (!P.shell) for (let i = 0; i < n; i++) { const u = c0 + (c1 - c0) * i / (n - 1), s = upto(u); spike(prism ? 'BMSOGR'[i % 6] : b, s.x + s.dy * s.w * .8, s.y - s.dx * s.w * .8, Math.atan2(s.dy, s.dx) - .35, (.42 + .3 * Math.sin((i + .6) / n * Math.PI)) * K); }

  const skull = new Path2D(); skull.addPath(new Path2D(HEAD[a]), new DOMMatrix().translate(hx, hy).rotate(hr * 57.3).scale(HS));
  const body = skin(S), under = P.legs.slice(half);
  line(body, 4.8, ink); ctx.fillStyle = dark ? DARK : grad(-95, -5, mix(A.c, A.l, .16), mix(A.c, A.d, .6)); ctx.fill(body);
  if (!dark) {
    ctx.save(); ctx.clip(body);
    const sc = new Path2D(); // écailles, plus serrées vers la queue
    for (let i = 2; i < S.length; i++) { const s = S[i], q = Math.max(1.6, s.w * .2); for (let k = -.86; k < .5; k += .27) { const o = k + (i % 2) * .13, x = s.x - s.dy * s.w * o, y = s.y + s.dx * s.w * o, r = Math.atan2(s.dy, s.dx); sc.moveTo(x + Math.cos(r - 1.4) * q, y + Math.sin(r - 1.4) * q); sc.arc(x, y, q, r - 1.4, r + 1.4); } }
    flat(skin(S, .3, -.72), mix(A.c, A.l, .5), .5); ctx.globalAlpha = .5; line(sc, 1, col(A.d)); ctx.globalAlpha = 1;
    flat(skin(S, .78, .62), A.d, .5); flat(skin(S, .4, .84), mix(A.l, A.d, .42), .9); // ombre puis plaques du ventre
    for (let i = 5; i < S.length; i += 3) { const s = S[i]; line(poly([[s.x - s.dy * s.w * .3, s.y + s.dx * s.w * .3], [s.x - s.dy * s.w, s.y + s.dx * s.w]]), 1.2, col(mix(A.l, A.d, .4))); }
    for (let i = 0; i < 7; i++) { // motifs : la matière de la 2e essence
      const s = upto(.24 + i * .115), w = s.w, x = s.x + s.dy * w * .35, y = s.y - s.dx * w * .35, r = Math.atan2(s.dy, s.dx), el = prism ? 'BMSOGR'[i % 6] : b, E = MAT[el], own = a === b, h = own ? E.d : E.c;
      at(x, y, r, w / 13, () => {
        if (el === 'B') { line('M-9 -7L-3 -1L-6 4L2 7M-3 -1L5 -5', 4.4, col(own ? E.d : E.c)); line('M-9 -7L-3 -1L-6 4L2 7M-3 -1L5 -5', 1.8, col('#ffe27a')); }
        else if (el === 'M') { flat(oval(-3, -3, 4.2), own ? E.d : E.c, .85); flat(oval(-3, -3, 2), E.l); flat(oval(5, 2, 2.4), own ? E.d : E.c, .85); }
        else if (el === 'S') { line('M-11 1Q-4 -9 2 -1T12 -3', 2.6, col(E.d)); flat('M-3 -5Q-8 -13 0 -12Q3 -8 -3 -5ZM5 1Q12 4 7 9Q1 7 5 1Z', own ? E.l : E.c); }
        else if (el === 'O') { flat('M-5 -14L1 -14L-1 -5L5 -5L-4 9L-2 -1L-8 -1Z', own ? E.l : E.c); flat('M-3 -13L0 -13L-2 -4L3 -4L-3 5L-1 -2L-6 -2Z', E.l); }
        else if (el === 'G') { flat('M-13 -15L13 -15L11 -4L7 -7L4 1L0 -6L-4 3L-7 -6L-12 -2Z', E.l, .8); }
        else { flat('M-8 -5L-2 -11L6 -8L7 1L0 5L-7 2Z', h); flat('M-8 -5L-2 -11L0 -4L-7 2Z', E.l, .55); }
      });
    }
    ctx.restore();
  }
  if (P.shell) { // carapace du Roc, hérissée de la 2e essence
    for (let i = 0; i < n; i++) { const u = c0 + (c1 - c0) * i / (n - 1), s = upto(u); spike(b, s.x + s.dy * s.w * .95, s.y - s.dx * s.w * .95, Math.atan2(s.dy, s.dx) - .12, (.6 + .42 * Math.sin((i + .7) / n * Math.PI)) * K); }
    [[-36, -36, 11], [18, -44, 11], [-19, -45, 14], [1, -48, 14]].forEach(([x, y, r]) => { part(poly([[x - r, y + r * .7], [x - r * .8, y - r * .5], [x - r * .1, y - r], [x + r * .8, y - r * .6], [x + r, y + r * .6], [x + r * .2, y + r]]), mix(A.c, A.d, .45)); flat(poly([[x - r, y + r * .7], [x - r * .8, y - r * .5], [x - r * .1, y - r], [x, y]]), A.l, .45); });
  }
  legs(under, mix(A.c, A.l, .08));
  if (P.arms) part(limb(P.arms), A.c);
  if (prism) { wing('G', false, .62, .8); wing('B', false, -.08, .86); wing('R', false, -.72, .62); } else if (!P.shell) wing(b, false); else { wing(b, false, -.1); }
  if (P.fins) at(-8, -44, .45 - flap * .25, 1.05 * K, () => { part('M-6 0C-10 14 -4 26 8 32C10 20 10 8 6 -2Z', A.c); if (!dark) line('M-2 4C-3 14 0 22 6 28M3 3C4 12 6 18 8 22', 1.6, col(A.l)); });
  if (P.ruff) for (let i = 0; i < 9; i++) spike('G', hx - 9 + Math.cos(i * .42 + 1.1) * 5, hy + 13 + i * .4, 2.05 + i * .24, .5 * K + (i % 2) * .12);

  // ---------- Tête ----------
  at(hx, hy, hr, HS, () => {
    const h = K;
    if (a === 'P') { [...'BMSOGR'].forEach((e, i) => spike(e, 2 - i * 3.6, -11 + i * 1.7, .1 - i * .34, .92 + (i === 2 || i === 3 ? .25 : 0))); }
    else if (a === 'B') { fan('B', -9, -5, -1.15, .95 * h, 5, 2.1); part(`M-3 -11C-12 -16 ${-22 * h} -16 ${-30 * h} ${-27 * h}C${-22 * h} ${-26 * h} -4 -24 5 -13Z`, '#231214', 3.8); }
    else if (a === 'M') { [-2.25, -1.75, -1.25, -.75].forEach((r, i) => at(-6, 0, r, h * [.8, 1, 1.05, .85][i], () => { part('M-6 0C-9 -14 -6 -24 0 -31C6 -24 9 -14 6 0Z', mix(A.c, B.c, a === b ? 0 : .65), 3.8); if (!dark) line('M0 -2V-24', 1.8, col(B.l)); })); if (T > 1) { line(`M24 4C28 ${14 + br * 2} 22 20 26 27M18 6C20 14 14 18 15 25`, 4.2, ink); line(`M24 4C28 ${14 + br * 2} 22 20 26 27M18 6C20 14 14 18 15 25`, 2, col(A.l)); } }
    else if (a === 'S') { const q = `M-2 -10C-6 ${-20 * h} ${-16 * h} ${-24 * h} ${-15 * h} ${-38 * h}M${-9 * h} ${-22 * h}L${-22 * h} ${-25 * h}M${-14 * h} ${-29 * h}L${-5 * h} ${-37 * h}M5 -11C7 ${-20 * h} ${2 * h} ${-25 * h} ${8 * h} ${-36 * h}M${4 * h} ${-24 * h}L${14 * h} ${-28 * h}`; line(q, 7, ink); line(q, 3.4, col('#8a7358')); if (T > 1) for (const [x, y] of [[-15, -38], [-22, -25], [-5, -37], [8, -36], [14, -28]]) spike(T > 2 ? c : 'S', x * h, y * h, x * .02, .32 * h); at(-9, -4, -1.75, .8, () => { part('M0 3C-10 -4 -8 -17 -1 -26C8 -17 9 -4 0 3Z', A.c, 4); }); }
    else if (a === 'O') { part(`M-4 -10L${-16 * h} ${-14 * h}L${-13 * h} ${-19 * h}L${-40 * h} ${-25 * h}L${-20 * h} ${-9 * h}L${-23 * h} ${-5 * h}L-10 0Z`, A.l, 3.8); part(`M3 -11L${-6 * h} ${-22 * h}L${-1 * h} ${-24 * h}L${-18 * h} ${-42 * h}L${8 * h} ${-25 * h}L${5 * h} ${-21 * h}L10 -10Z`, A.l, 3.8); }
    else if (a === 'G') { part(`M-12 -5L${-16 * h} ${-29 * h}L0 -12Z`, A.d, 4); part(`M-5 -11L${-2 * h} ${-33 * h}L9 -11Z`, mix(A.c, A.l, .3), 4); flat(`M-1 -12L${-1 * h} ${-25 * h}L6 -11Z`, '#3a4a57'); if (T > 1) spike(b, 11, -9, .55, .5 * h); }
    else { part(`M-10 -9L${-22 * h} ${-17 * h}L${-19 * h} ${-27 * h}L3 -14Z`, '#a99b84', 4); part(`M20 -9L${23 * h} ${-25 * h}L30 -7Z`, '#a99b84', 4); }
    ctx.fillStyle = 0; const g = new Path2D(HEAD[a]); line(g, 4.8, ink); ctx.fillStyle = dark ? DARK : grad(-16, 14, mix(A.c, A.l, .3), A.c); ctx.fill(g);
    if (dark) return;
    ctx.save(); ctx.clip(g); flat(oval(12, 15, 24, 8), mix(A.l, A.d, .45)); flat('M-14 -14Q2 -19 16 -9L13 -7Q2 -13 -14 -9Z', A.l, .4); if (a !== b) flat('M-16 -18L6 -18L0 -9L-5 -11L-7 -2L-16 0Z', B.c, .55); ctx.restore();
    line(MOUTH[a], 2.2, ink); flat(oval(a === 'O' ? 27 : a === 'S' ? 22 : a === 'G' ? 20 : 27, a === 'S' ? 2 : -2, 1.6, 1.1), INK);
    if (a === 'B') flat('M22 4l2 5l2-5zM15 4l2 4l2-4z', '#cbbfa8'); if (a === 'R') { part('M23 5l3-8l3 8z', '#b3a68f', 2.4); part('M14 5l2-6l3 6z', '#b3a68f', 2.4); } if (a === 'G') { flat(oval(22, -2.500, 2.8, 2), '#1d2935');  }
    // Œil : fente luisante de la 2e essence sous une arcade marquée
    if (!hurt && (t * .23 + id.length * .23) % 1 > .985) line('M1 -4Q6 -2 11 -4', 2, col(A.d));
    else { const gl = mix(B.l, '#ffffff', .25), e = new Path2D('M0 -5Q6 -8.500 12 -3Q6 -1 2 -2.500Z'); flat(oval(6, -4.500, 10, 7), A.d, .75); flat(oval(6, -4, 7.5, 5), B.l, .28); flat(e, gl); flat(oval(6.500, -4.300, .9, 2.6), INK); }
    part('M-5 -10L3 -11.500L14 -4.500L12 -4L3 -8Z', mix(A.c, A.d, .5), 3);
  });

  // ---------- Aura de la 3e essence ----------
  if (T > 1 && !dark) for (let i = 0; i < (T === 2 ? 4 : 8); i++) {
    const el = prism ? 'BMSOGR'[i % 6] : c, E = MAT[el], u = (t * .28 + i * .381) % 1, x = -52 + ((i * 47) % 104) + Math.sin(t + i * 2) * 5, y = el === 'S' || el === 'G' ? -108 + u * 100 : -8 - u * 98; ctx.save(); ctx.globalAlpha = Math.sin(u * Math.PI); ctx.translate(x, y); ctx.rotate(el === 'O' ? .3 : t * .8 + i); ctx.fillStyle = col(i % 2 ? E.c : E.l);
    if (el === 'B') ctx.fill(oval(0, 0, 3 - u * 1.6)); else if (el === 'M') { ctx.strokeStyle = col(E.l); ctx.lineWidth = 1.6; ctx.stroke(oval(0, 0, 3.6)); } else if (el === 'S') ctx.fill(new Path2D('M0 5C-4 1 -3 -3 0 -6C3 -3 4 1 0 5Z')); else if (el === 'O') { ctx.fillStyle = col(E.l); ctx.fill(new Path2D('M1 -7L-4 1L0 1L-1 7L4 -1L0 -1Z')); } else if (el === 'G') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(new Path2D('M0 -4.5V4.5M-4 -2.2L4 2.2M-4 2.2L4 -2.2')); } else ctx.fill(new Path2D('M-4 1L-1 -4L3 -2L4 3L-1 4Z'));
    ctx.restore();
  }
  if (pearl && !dark) for (let i = 0; i < 6; i++) { const k = Math.abs(Math.sin(t * 2 + i)) * 4, an = t * .7 + i * 1.05; ctx.fillStyle = '#fff'; ctx.fill(poly([[0, -k * 1.6], [k * .4, -k * .4], [k * 1.6, 0], [k * .4, k * .4], [0, k * 1.6], [-k * .4, k * .4], [-k * 1.6, 0], [-k * .4, -k * .4]].map(([x, y]) => [x + Math.cos(an) * 58, y - 50 + Math.sin(an) * 44]))); }
  ctx.restore();
}

/** Boîte réelle du dessin (mesurée une fois) pour cadrer les vignettes. */
const boxes = {};
export function dragonBox(id) {
  if (boxes[id]) return boxes[id];
  const N = 180, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true });
  x.translate(N * .55, N * .9); x.scale(.65, .65); drawDragon(x, id, 1.2, { dark: true });
  const d = x.getImageData(0, 0, N, N).data; let l = N, r = 0, u = N, b = 0;
  for (let i = 0; i < N * N; i++) if (d[i * 4 + 3] > 40) { const px = i % N, py = (i / N) | 0; l = Math.min(l, px); r = Math.max(r, px); u = Math.min(u, py); b = Math.max(b, py); }
  return (boxes[id] = { x: (l - N * .55) / .65, y: (u - N * .9) / .65, w: (r - l + 1) / .65, h: (b - u + 1) / .65 });
}
