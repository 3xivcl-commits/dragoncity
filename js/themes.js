// Décors de caldeira : ciel, eau, roche, silhouettes d'horizon et particules de chaque biome.
const TAU = Math.PI * 2;
export const PAL = {
  origine: { sky: ['#27303c', '#a77d62'], far: '#575763', mid: '#3d3f4b', near: '#26272f', fog: '196,164,140', water: ['#4b6169', '#0f181e'], tops: ['#5d6347', '#545a41', '#686a4d'], side: '#3b3639', grass: '158,148,98', mote: 'ash' },
  cendre: { sky: ['#17151b', '#8a3d28'], far: '#4c3434', mid: '#2f2327', near: '#1a1519', fog: '190,90,50', water: ['#5a2519', '#140b0c'], tops: ['#5e5552', '#554c4a', '#69605a'], side: '#332b2c', lava: '#ff5a1f', mote: 'ember', sil: 'volcan' },
  recif: { sky: ['#101c24', '#4f7f7c'], far: '#3a5a60', mid: '#243f47', near: '#13262d', fog: '130,190,185', water: ['#2f7477', '#071c22'], tops: ['#4e6a62', '#456058', '#5f7a6b'], side: '#25383a', grass: '92,150,132', mote: 'rain', sil: 'epaves' },
  foret: { sky: ['#12170f', '#6f7448'], far: '#40482f', mid: '#282f20', near: '#141a11', fog: '150,160,100', water: ['#3d4a2c', '#0d120b'], tops: ['#4b5434', '#414a2e', '#59603b'], side: '#2c2820', grass: '128,146,74', mote: 'spore', sil: 'arbres' },
  foudre: { sky: ['#14111f', '#6d5f86'], far: '#433c58', mid: '#2b2640', near: '#181525', fog: '160,145,200', water: ['#3c3658', '#0d0b16'], tops: ['#59546a', '#4e4a5f', '#686277'], side: '#2c2938', grass: '176,160,110', mote: 'spark', sil: 'mats' },
  glacier: { sky: ['#1b2836', '#a9bfcb'], far: '#7f97a8', mid: '#566d80', near: '#34475a', fog: '205,225,235', water: ['#6d93a6', '#15283a'], tops: ['#9fb0b8', '#8fa2ad', '#b4c2c6'], side: '#4a5f72', mote: 'snow', sil: 'pics' },
  citadelle: { sky: ['#1a1516', '#b0813f'], far: '#6b5237', mid: '#433426', near: '#231b17', fog: '214,168,96', water: ['#4a3a28', '#120d0b'], tops: ['#7a6a52', '#6d5e49', '#8a795c'], side: '#453629', grass: '170,138,80', mote: 'ash', sil: 'tours' },
};
const rn = (i) => { const v = Math.sin(i * 91.7 + 4.3) * 43758.5453; return v - Math.floor(v); };

/** Silhouettes posées sur l'horizon, propres à chaque biome. */
export function skyline(ctx, P, W, hor, camX, t, calm) {
  if (P.mote === 'spark' && !calm) { // éclair lointain, bref et rare
    const c = t % 7.3; if (c < .22) { const s = Math.floor(t / 7.3), x0 = W * (.12 + rn(s) * .76); ctx.globalAlpha = 1 - c / .22; ctx.strokeStyle = '#e9e2ff'; ctx.lineWidth = 1.8; ctx.beginPath(); let x = x0, y = 0; ctx.moveTo(x, y); for (let i = 0; i < 7; i++) { x += (rn(s * 9 + i) - .5) * 34; y += hor / 7; ctx.lineTo(x, y); } ctx.stroke(); ctx.globalAlpha = 1; }
  }
  if (!P.sil) return;
  for (let i = 0; i < 15; i++) {
    const back = i % 3 === 0, u = (i + rn(i) * .8) / 15, edge = Math.abs(u - .5) * 2, x = u * W * 1.1 - W * .05 - camX * (back ? 5 : 11), h = Math.min(hor * .72, (24 + rn(i + 40) * 34) * (.65 + edge * .75) * (back ? 1.25 : 1)), y = hor + 3, w = h * .16;
    ctx.fillStyle = back ? P.mid : P.near; ctx.strokeStyle = ctx.fillStyle; ctx.lineCap = 'round'; ctx.beginPath();
    if (P.sil === 'arbres') { // troncs nus et branches cassées
      ctx.moveTo(x - w * .6, y); ctx.quadraticCurveTo(x - w * .2, y - h * .5, x + w * .3, y - h); ctx.quadraticCurveTo(x + w * .4, y - h * .5, x + w * .7, y); ctx.fill(); ctx.lineWidth = Math.max(1.2, w * .22); ctx.beginPath();
      for (let b = 0; b < 5; b++) { const s = b % 2 ? 1 : -1, by = y - h * (.42 + b * .12), l = h * (.34 - b * .04); ctx.moveTo(x + w * .15, by); ctx.quadraticCurveTo(x + s * l * .6, by - l * .15, x + s * l, by - l * .7); ctx.moveTo(x + s * l * .55, by - l * .2); ctx.lineTo(x + s * l * .7, by - l * .75); } ctx.stroke();
    } else if (P.sil === 'pics') { ctx.moveTo(x - w * 1.5, y); ctx.lineTo(x - w * .3, y - h); ctx.lineTo(x + w * .3, y - h * .8); ctx.lineTo(x + w * 1.7, y); ctx.fill(); ctx.fillStyle = 'rgba(232,244,250,.42)'; ctx.beginPath(); ctx.moveTo(x - w * .3, y - h); ctx.lineTo(x + w * .3, y - h * .8); ctx.lineTo(x + w * .15, y - h * .3); ctx.lineTo(x - w * .25, y - h * .45); ctx.fill(); }
    else if (P.sil === 'tours') { const k = w * 1.2; ctx.rect(x - k, y - h, k * 2, h); ctx.rect(x - k * 1.25, y - h, k * 2.5, h * .09); for (let b = -1; b < 2; b++) ctx.rect(x + b * k * .95 - k * .25, y - h * 1.08, k * .5, h * .1); if (i % 2) ctx.rect(x + k, y - h * .4, k * 3, h * .4); ctx.fill(); ctx.fillStyle = 'rgba(255,190,96,.7)'; for (let b = 0; b < 3; b++) if (rn(i * 5 + b) > .4) ctx.fillRect(x - k * .4 + (b % 2) * k * .6, y - h * (.75 - b * .2), 2, 4); }
    else if (P.sil === 'epaves') { ctx.moveTo(x - w * 3, y); ctx.quadraticCurveTo(x - w * 2.6, y - h * .3, x - w * 3.2, y - h * .42); ctx.quadraticCurveTo(x, y - h * .16, x + w * 2.4, y - h * .3); ctx.lineTo(x + w * 2, y); ctx.fill(); ctx.lineWidth = Math.max(1.4, w * .22); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w * .9, y - h); ctx.moveTo(x - w * .8, y - h * .62); ctx.lineTo(x + w * 1.9, y - h * .74); ctx.stroke(); }
    else if (P.sil === 'mats') { ctx.moveTo(x - w * .7, y); ctx.lineTo(x - w * .16, y - h); ctx.lineTo(x + w * .16, y - h); ctx.lineTo(x + w * .7, y); ctx.fill(); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y - h * .82, w * .8, 0, TAU); ctx.moveTo(x, y - h); ctx.lineTo(x, y - h * 1.14); ctx.stroke(); ctx.fillStyle = `rgba(226,212,120,${.45 + .3 * Math.sin((calm ? 0 : t) * 3 + i)})`; ctx.beginPath(); ctx.arc(x, y - h * 1.14, 2.4, 0, TAU); ctx.fill(); }
    else if (i % 4 === 1) { ctx.moveTo(x - w * 4.5, y); ctx.quadraticCurveTo(x - w * 1.4, y - h * .4, x - w * .8, y - h); ctx.lineTo(x + w * .8, y - h * .95); ctx.quadraticCurveTo(x + w * 1.6, y - h * .4, x + w * 4.5, y); ctx.fill(); ctx.fillStyle = 'rgba(255,110,40,.75)'; ctx.fillRect(x - w * .6, y - h, w * 1.2, 2.5); }
  }
}
/** Particules d'ambiance. */
export function motes(ctx, P, W, H, t) {
  const m = P.mote, n = m === 'snow' ? 70 : m === 'rain' ? 60 : 28;
  if (m === 'rain') { ctx.strokeStyle = 'rgba(190,225,225,.2)'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i < n; i++) { const u = (t * (.7 + rn(i) * .4) + rn(i + 9)) % 1, x = (rn(i + 50) * W * 1.2 - u * 50), y = u * H; ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 18); } ctx.stroke(); return; }
  for (let i = 0; i < n; i++) {
    const u = (t * (.02 + (i % 5) * .006) * (m === 'snow' ? 2 : 1) + i * .381) % 1, x = ((i * 97.3 + Math.sin(t * .4 + i) * 26) % W + W) % W;
    ctx.globalAlpha = Math.sin(u * Math.PI) * .7; ctx.fillStyle = m === 'snow' ? '#eef6fa' : m === 'spore' ? '#c4d26a' : m === 'spark' ? '#d9cdf5' : m === 'ember' || i % 4 === 0 ? '#ff9a4a' : '#c9bfb2';
    const s = m === 'snow' ? 1.4 + (i % 3) : m === 'spore' ? 2.4 : 1.8; ctx.beginPath(); ctx.arc(x, m === 'snow' ? H * u : H * (1 - u), s / 1.6, 0, TAU); ctx.fill();
  } ctx.globalAlpha = 1;
}
