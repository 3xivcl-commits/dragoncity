// Contenu de longue durée : biomes, campagne, boss, reliques, éveil, missions, exploits, apparences.
import { ELS, SPECIES, PRISM } from './data.js';

// Chaque essence est avantagée dans un biome et affaiblie dans un autre.
export const BIOMES = {
  cendre: { name: 'Côte de cendre', up: 'B', down: 'G', boss: ['Karn, gardien des cendres', 'BR'],
    raids: 'Crique tiède|Vieux séchoir|Pont des brumes|Névé perdu|Jardin de soufre|Carrière muette|Trois cheminées|Four abandonné|Rampe de scories|Bastion de Karn' },
  recif: { name: 'Récif noyé', up: 'M', down: 'B', boss: ['Ondrasil la Noyée', 'MSR'],
    raids: 'Marais sifflant|Digue rompue|Phare de basalte|Temple englouti|Banc des carènes|Puits salé|Anse des noyés|Escalier marin|Porte des marées|Sanctuaire d\'Ondrasil' },
  foret: { name: 'Forêt morte', up: 'S', down: 'M', boss: ['Vieille-Souche', 'BSR'],
    raids: 'Lisière grise|Clairière close|Autel de ronces|Tourbière basse|Chapelle moussue|Ravin des racines|Bois sans oiseaux|Tertre fendu|Cercle des anciens|Racine-mère' },
  foudre: { name: 'Plaine foudroyée', up: 'O', down: 'R', boss: ['Tholm l\'Éclateur', 'BMO'],
    raids: 'Champ de verre|Mât brisé|Cairns noirs|Plateau du cuivre|Couronne d\'orage|Tour sourde|Faille chargée|Col des veilleurs|Œil du front|Enclume de Tholm' },
  glacier: { name: 'Glacier d\'Isgarde', up: 'G', down: 'S', boss: ['Isgarde, reine pâle', 'MOG'],
    raids: 'Moraine basse|Gorge de verre|Pont de givre|Refuge muré|Lac sans fond|Séracs hurlants|Crypte blanche|Mur du nord|Dernier feu|Trône d\'Isgarde' },
  citadelle: { name: 'Citadelle première', up: 'R', down: 'O', boss: ['Le Premier Mélandrake', PRISM],
    raids: 'Poterne|Cour des forges|Galerie des œufs|Mine profonde|Salle des sceaux|Bibliothèque aveugle|Rempart double|Seuil des six|Trône des cendres|Cœur du monde' },
};
export const BIOME_IDS = Object.keys(BIOMES);
const GIFTS = { 0: 'S', 1: 'O', 3: 'G', 5: 'R' };
export const STAGES = BIOME_IDS.flatMap((biome, c) => BIOMES[biome].raids.split('|').map((name, i) => ({ name, biome, gift: GIFTS[c * 10 + i], boss: i === 9 ? BIOMES[biome].boss : null })));
export const RAIDS = STAGES.length;
export const biomeOf = (level) => (level < RAIDS ? STAGES[level].biome : BIOME_IDS[level % 6]);
export const BIOME_UP = 1.2, BIOME_DOWN = .8;
/** Effet du biome sur un dragon : essences avantagées et affaiblies se compensent. */
export function biomeFactor(biome, d) {
  const b = BIOMES[biome]; if (!b) return 1;
  const els = SPECIES[d.sp].els; let k = 1;
  if (els.includes(b.up)) k *= BIOME_UP; if (els.includes(b.down) && d.relic?.k !== 'manteau') k *= BIOME_DOWN;
  return k;
}

// ---------- Reliques : une par dragon, quatre raretés ----------
export const RARITY = [, 'Commune', 'Rare', 'Ancienne', 'Primordiale'];
export const RELIC_V = [, .08, .14, .22, .32];
const pc = (r, m = 1) => Math.round(RELIC_V[r] * m * 100) + ' %';
export const RELICS = {
  croc: { name: 'Croc de guerre', txt: (r) => `+${pc(r)} de dégâts` },
  ecaille: { name: 'Écaille-bouclier', txt: (r) => `+${pc(r, 1.2)} de vie` },
  prisme: { name: 'Prisme fêlé', txt: (r) => `Réactions ${pc(r, 1.5)} plus fortes` },
  oeil: { name: 'Œil de guet', txt: (r) => `+${pc(r)} de portée` },
  calice: { name: 'Calice rouge', txt: (r) => `Récupère ${pc(r, .8)} des dégâts infligés` },
  egide: { name: 'Égide de pierre', txt: (r) => `Bouclier de ${pc(r, 1.5)} de la vie à l'entrée` },
  manteau: { name: 'Manteau des voyages', txt: (r) => `Ignore la faiblesse du biome, +${pc(r, .6)} de dégâts` },
  hate: { name: 'Plume de hâte', txt: (r) => `Attaque ${pc(r, .9)} plus vite` },
};
export const RELIC_IDS = Object.keys(RELICS);
export const MAX_RANK = 3;
export const levelCap = (d) => 10 + 5 * (d.rk || 0);

// ---------- Missions et exploits, fondés sur des compteurs cumulés ----------
export const COUNTERS = ['fuse', 'hatch', 'raid', 'star', 'defend', 'feed', 'react', 'build', 'cast', 'boss', 'duel', 'rare', 'relic', 'wake'];
const DAY = [['fuse', 4, 'Réalise 4 fusions'], ['hatch', 3, 'Fais éclore 3 œufs'], ['raid', 3, 'Remporte 3 raids'], ['defend', 1, 'Repousse une incursion'], ['feed', 5, 'Nourris 5 fois tes dragons'], ['react', 80, 'Déclenche 80 réactions'], ['cast', 4, 'Lance 4 résonances']];
const WEEK = [['raid', 20, 'Remporte 20 raids'], ['fuse', 30, 'Réalise 30 fusions'], ['defend', 7, 'Repousse 7 incursions'], ['react', 800, 'Déclenche 800 réactions'], ['build', 4, 'Achève 4 travaux'], ['feed', 40, 'Nourris 40 fois tes dragons']];
export const FEATS = [
  ['fuse', 'Alchimiste', 'fusions', [10, 60, 300]], ['raid', 'Conquérant', 'raids gagnés', [10, 60, 250]], ['star', 'Sans pitié', 'étoiles de campagne', [30, 90, 180]],
  ['defend', 'Rempart', 'incursions repoussées', [5, 30, 120]], ['react', 'Résonant', 'réactions', [200, 3000, 20000]], ['boss', 'Tueur de rois', 'boss vaincus', [1, 6, 30]],
  ['wake', 'Éveilleur', 'éveils', [1, 10, 40]], ['relic', 'Archéologue', 'reliques trouvées', [3, 25, 100]], ['duel', 'Duelliste', 'victoires contre des joueurs', [1, 15, 75]], ['pearl', 'Nacre', 'dragons nacrés éclos', [1, 3, 10]], ['rare', 'Légendes', 'dragons légendaires éclos', [1, 8, 30]],
];
const two = (x) => String(x).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const weekKey = (d = new Date()) => { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7); return 'S' + dayKey(m); };
const hash = (s) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const draw = (pool, seed, n) => pool.map((m) => [hash(seed + m[0]), m]).sort((a, b) => a[0] - b[0]).slice(0, n).map(([, m]) => m);
/** Renouvelle les missions quand le jour ou la semaine change. */
export function rollMissions(s, now = new Date()) {
  const mk = (k, pool, n) => ({ k, l: draw(pool, k, n).map(([c, goal]) => ({ c, goal, from: s.stat[c] || 0, done: false })) });
  if (s.mis?.day?.k !== dayKey(now)) s.mis = { ...s.mis, day: mk(dayKey(now), DAY, 3) };
  if (s.mis?.week?.k !== weekKey(now)) s.mis = { ...s.mis, week: mk(weekKey(now), WEEK, 3) };
  return s.mis;
}
export const missionText = (m, w) => (w ? WEEK : DAY).find((x) => x[0] === m.c)[2];
export const progress = (s, m) => Math.min(m.goal, (s.stat[m.c] || 0) - m.from);

// ---------- Apparences de base ----------
export const THEMES = { origine: 'Caldeira d\'origine', ...Object.fromEntries(BIOME_IDS.map((b) => [b, BIOMES[b].name])) };
export const themeOpen = (s, id) => id === 'origine' || (s.stars[BIOME_IDS.indexOf(id) * 10 + 9] || 0) > 0;
export const BANNERS = ['pointe', 'fendue', 'droite'];
export function cleanSkin(k) {
  return { th: Object.hasOwn(THEMES, k?.th) ? k.th : 'origine', c: ELS.includes(k?.c) ? k.c : 'B', e: ELS.includes(k?.e) ? k.e : 'R', f: BANNERS.includes(k?.f) ? k.f : 'pointe' };
}
