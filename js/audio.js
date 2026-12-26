// Petits sons synthétisés, sans fichier. Le contexte ne s'ouvre qu'après un geste du joueur.
let ac = null, muted = false, last = 0;
export const setMute = (m) => { muted = m; };
export function unlock() { try { ac ||= new (self.AudioContext || self.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => {}); } catch { ac = null; } }
function note(f, at, d, type = 'triangle', v = .08, to = f) {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
}
const S = {
  tap: () => note(520, 0, .07, 'triangle', .05, 660),
  coin: () => [0, 1, 2].forEach((i) => note(880 + i * 220, i * .05, .1, 'sine', .05)),
  build: () => { note(180, 0, .12, 'square', .04, 90); note(240, .12, .14, 'square', .04, 120); },
  no: () => note(200, 0, .16, 'sawtooth', .03, 120),
  fuse: () => { note(110, 0, 1.6, 'sawtooth', .035, 880); note(165, .1, 1.5, 'triangle', .06, 1320); },
  hatch: () => [392, 494, 587, 784, 988].forEach((f, i) => note(f, i * .09, .3, 'triangle', .07)),
  react: () => { note(300, 0, .16, 'triangle', .035, 90); },
  cast: () => { note(90, 0, .7, 'sawtooth', .07, 40); note(700, 0, .5, 'triangle', .06, 120); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * .13, .4, 'triangle', .08)),
  lose: () => [392, 330, 262].forEach((f, i) => note(f, i * .18, .4, 'triangle', .06)),
};
export function sfx(k) { if (muted || !ac || ac.state !== 'running') return; if (k === 'react') { if (ac.currentTime - last < .12) return; last = ac.currentTime; } S[k]?.(); }
