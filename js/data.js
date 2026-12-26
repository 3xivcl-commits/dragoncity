// Toutes les données de jeu : essences, réactions, espèces, traits, bâtiments.

export const ELS = ['B', 'M', 'S', 'O', 'G', 'R'];

export const ELEMENTS = {
  B: { name: 'Braise', c: '#f4512c', d: '#a3231c', l: '#ffc24a', hp: .95, dmg: 1.2, spd: 1, rng: 2.3, pref: 'proche' },
  M: { name: 'Marée', c: '#1f9fd0', d: '#12577f', l: '#a5ecf2', hp: 1.05, dmg: .95, spd: 1, rng: 2.6, pref: 'proche' },
  S: { name: 'Sylve', c: '#5aa836', d: '#2c6128', l: '#d5ec7a', hp: 1.15, dmg: .85, spd: .95, rng: 2.4, pref: 'proche' },
  O: { name: 'Orage', c: '#8456d8', d: '#472a8c', l: '#ffe45c', hp: .78, dmg: 1.15, spd: 1.4, rng: 3.2, pref: 'perchoir' },
  G: { name: 'Givre', c: '#7fc4ea', d: '#3f77ad', l: '#f4fdff', hp: .9, dmg: 1, spd: 1, rng: 2.8, pref: 'obelisque' },
  R: { name: 'Roc', c: '#a8784f', d: '#5f3f31', l: '#eccb95', hp: 1.65, dmg: .85, spd: .72, rng: 1.5, pref: 'perchoir' },
};

export const PREFS = { proche: 'le plus proche', perchoir: 'les perchoirs', obelisque: 'les obélisques' };

// Une paire d'essences = une réaction. Les multiplicateurs s'appliquent à la griffe du lanceur.
// dmg: dégâts immédiats, burn: dégâts/s pendant 4 s, stun/vuln/crack/haste: secondes, heal/shield: alliés.
export const REACTIONS = {
  BM: { name: 'Vapeur', c: '#ffd9cf', r: 1.6, dmg: .8, stun: 1.2, txt: 'Aveugle et ébouillante une zone.' },
  BS: { name: 'Brasier', c: '#ff7a1f', r: 1.5, burn: .55, txt: 'Un incendie qui ronge la zone.' },
  BO: { name: 'Plasma', c: '#ff4fa0', r: .9, dmg: 2.6, txt: 'Énorme décharge très concentrée.' },
  BG: { name: 'Choc thermique', c: '#ff9db0', r: 1.4, dmg: .5, vuln: 4, txt: 'Fragilise : +40 % de dégâts subis.' },
  BR: { name: 'Magma', c: '#ff5a1f', r: 1.5, burn: .4, crack: 3, txt: 'Brûle et fissure les boucliers.' },
  MS: { name: 'Sève vive', c: '#5fe0a0', r: 2.6, heal: 1.5, txt: 'Soigne les alliés proches.' },
  MO: { name: 'Électrolyse', c: '#59d8ff', r: 2.6, dmg: .95, txt: 'Arc électrique sur une large zone.' },
  MG: { name: 'Banquise', c: '#bdf0ff', r: 1.3, dmg: .3, stun: 2.2, txt: 'Fige sur place.' },
  MR: { name: 'Limon', c: '#b98d5a', r: 1.9, dmg: .6, stun: .8, crack: 2, txt: 'Englue et recouvre les boucliers.' },
  SO: { name: 'Pollen vif', c: '#f2ee5a', r: 2.6, haste: 4, txt: 'Accélère les alliés de 50 %.' },
  SG: { name: 'Rosée', c: '#d2ffe8', r: 2.4, heal: .8, shield: .8, txt: 'Soigne et protège un peu.' },
  SR: { name: 'Ambre', c: '#ffb52e', r: 2.2, shield: 1.9, txt: 'Enrobe les alliés d\'une carapace.' },
  OG: { name: 'Grêle', c: '#c9c8ff', r: 2, dmg: 1.3, txt: 'Bombarde toute la zone.' },
  OR: { name: 'Magnétisme', c: '#b06bff', r: 1.6, dmg: 1, crack: 4, txt: 'Arrache les boucliers.' },
  GR: { name: 'Cristal', c: '#8ff0e4', r: 1.6, dmg: .7, vuln: 3, txt: 'Éclats perçants : fragilise.' },
};

const sp = (name, txt) => ({ name, txt });
const RAW = {
  B: sp('Braisillon', 'Éternue des étincelles, surtout pendant les siestes.'),
  M: sp('Ondelin', 'Garde toujours une flaque sous lui, par politesse.'),
  S: sp('Feuillard', 'Perd ses feuilles à l\'automne et boude jusqu\'en mars.'),
  O: sp('Crépitin', 'Impossible à caresser deux fois de suite.'),
  G: sp('Frimassou', 'Collectionne les flocons, tous différents, tous fondus.'),
  R: sp('Cailloutin', 'A mis trois jours à dire bonjour.'),
  BM: sp('Geysaure', 'Siffle avant d\'exploser. Le sifflement est la partie polie.'),
  BS: sp('Branderonce', 'Une ronce qui brûle sans jamais se consumer.'),
  BO: sp('Fulgurion', 'Plus chaud que l\'éclair qui l\'a pondu.'),
  BG: sp('Thermidrac', 'Un côté brûlant, un côté glacé, aucun côté calme.'),
  BR: sp('Obsidrage', 'Refroidit la nuit, coule le matin.'),
  MS: sp('Mangrovin', 'Ses racines boivent, ses feuilles nagent.'),
  MO: sp('Voltanguille', 'Illumine le lac et vide la baignade.'),
  MG: sp('Banquisard', 'Dérive l\'hiver, grogne l\'été.'),
  MR: sp('Limonstre', 'Laisse des empreintes dans tout, y compris les murs.'),
  SO: sp('Pollenclair', 'Fait fleurir la foudre et éternuer les autres.'),
  SG: sp('Rosegel', 'Ne s\'ouvre qu\'à l\'aube des nuits sans vent.'),
  SR: sp('Ambregriffe', 'Garde un moustique de mille ans contre son cœur.'),
  OG: sp('Grêlonde', 'Tombe du ciel plus souvent que de raison.'),
  OR: sp('Aimantaure', 'Les casseroles du village l\'adorent.'),
  GR: sp('Quartzile', 'Sa voix sonne comme un verre qu\'on effleure.'),
  BMS: sp('Infusaure', 'Se laisse infuser quatre minutes, jamais cinq.'),
  BMO: sp('Cyclonard', 'Né d\'un nuage trop curieux au-dessus du cratère.'),
  BMG: sp('Brumalion', 'On le devine, puis on le regrette.'),
  BMR: sp('Solfatare', 'Son haleine a sa propre carte géologique.'),
  BSO: sp('Follambule', 'Lueur errante que les voyageurs suivent à tort.'),
  BSG: sp('Rougefeuille', 'Porte l\'automne entier sur ses ailes.'),
  BSR: sp('Carbonyx', 'Une forêt, un incendie, dix mille ans de patience.'),
  BOG: sp('Boréalys', 'Peint le ciel quand il s\'ennuie.'),
  BOR: sp('Météoryx', 'Atterrit une seule fois par endroit.'),
  BGR: sp('Trempacier', 'Forgé, trempé, reforgé, vexé.'),
  MSO: sp('Moussonne', 'Arrive toujours en retard, puis partout à la fois.'),
  MSG: sp('Toundrille', 'Dort sous la mousse et rêve en lichen.'),
  MSR: sp('Récifaure', 'Des poissons lui paient un loyer.'),
  MOG: sp('Verglace', 'Personne ne reste debout en sa présence.'),
  MOR: sp('Galvanoir', 'Ses écailles bourdonnent avant la pluie.'),
  MGR: sp('Morainide', 'A creusé la vallée en cherchant sa balle.'),
  SOG: sp('Équinoxe', 'Deux jours par an, il est parfaitement équilibré.'),
  SOR: sp('Racinfoudre', 'Un éclair pétrifié qui a pris racine.'),
  SGR: sp('Pétrifleur', 'Offre des bouquets qui pèsent une tonne.'),
  OGR: sp('Stalactonne', 'Dormir dessous est déconseillé.'),
  BMSOGR: sp('Mélandrake', 'Toutes les essences, aucune dispute. Le premier et le dernier.'),
};

export const SPECIES = {};
for (const [id, s] of Object.entries(RAW)) {
  const els = [...id];
  SPECIES[id] = { ...s, id, els, tier: els.length > 3 ? 4 : els.length };
}
export const SPECIES_IDS = Object.keys(SPECIES);
export const PRISM = 'BMSOGR';
export const TIERS = ['', 'Pur', 'Alliage', 'Trinité', 'Prisme'];
export const TIER_POWER = [0, 1, 1.35, 1.8, 2.8];

export const key = (els) => ELS.filter((e) => els.includes(e)).join('');
export const reactionsOf = (id) => {
  const out = [], els = SPECIES[id].els;
  for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) out.push(els[i] + els[j]);
  return out;
};

export const TRAITS = {
  feroce: { name: 'Féroce', txt: '+15 % de griffe' },
  cuirasse: { name: 'Cuirassé', txt: '+20 % de vigueur' },
  veloce: { name: 'Véloce', txt: '+25 % de vitesse' },
  alchimiste: { name: 'Alchimiste', txt: 'Réactions 30 % plus fortes' },
  vorace: { name: 'Vorace', txt: 'Récupère 15 % des dégâts infligés' },
  sentinelle: { name: 'Sentinelle', txt: '+30 % sur un perchoir' },
  prospecteur: { name: 'Prospecteur', txt: 'Produit deux fois plus d\'essences' },
  tenace: { name: 'Tenace', txt: 'Entre au combat avec un bouclier' },
  perçant: { name: 'Œil perçant', txt: '+25 % de portée' },
  infatigable: { name: 'Infatigable', txt: 'Repos deux fois plus court après fusion' },
};

export const MAX_LV = 6;
export const BUILDINGS = {
  coeur: { name: 'Cœur de caldeira', txt: 'Fixe le niveau maximal des bâtiments, la taille de l\'escouade et ce que tu peux bâtir.', cost: 500, time: 30, hp: 1300, max: [1, 1, 1, 1, 1, 1] },
  creuset: { name: 'Creuset', txt: 'Mélange deux dragons. Chaque niveau rend les fusions complexes plus probables et ajoute une dose de catalyseur.', cost: 220, time: 15, hp: 600, max: [1, 1, 1, 1, 1, 1] },
  couvoir: { name: 'Couvoir', txt: 'Fait mûrir les œufs. Un emplacement de plus par niveau, et 10 % de temps en moins.', cost: 180, time: 12, hp: 500, max: [1, 1, 1, 1, 1, 1] },
  nid: { name: 'Nid', txt: 'Loge 4 dragons par niveau. Tes dragons y déposent leurs essences.', cost: 150, time: 10, hp: 450, max: [2, 2, 3, 3, 4, 4] },
  puits: { name: 'Puits d\'éclats', txt: 'Remonte des éclats, même en ton absence.', cost: 100, time: 8, hp: 400, max: [2, 3, 4, 5, 6, 7] },
  coffre: { name: 'Grande jarre', txt: 'Augmente la réserve d\'éclats et d\'essences.', cost: 130, time: 8, hp: 550, max: [1, 2, 2, 3, 3, 4] },
  perchoir: { name: 'Perchoir', txt: 'Défense : installe un dragon gardien, il se bat avec ses propres essences et réactions.', cost: 200, time: 12, hp: 700, max: [1, 2, 3, 4, 5, 7] },
  obelisque: { name: 'Obélisque', txt: 'Protège les bâtiments voisins : ils subissent moitié moins de dégâts tant qu\'il tient.', cost: 240, time: 14, hp: 420, max: [0, 1, 2, 3, 4, 5] },
};
export const GRID_R = 4;

export const STAGES = [
  { name: 'Crique tiède', gift: 'S' }, { name: 'Vieux séchoir', gift: 'O' }, { name: 'Pont des brumes' },
  { name: 'Névé perdu', gift: 'G' }, { name: 'Jardin de soufre' }, { name: 'Carrière muette', gift: 'R' },
  { name: 'Les trois cheminées' }, { name: 'Marais sifflant' }, { name: 'Phare de basalte' },
  { name: 'Couronne d\'orage' }, { name: 'Gorge de verre' }, { name: 'Trône des cendres' },
];

export const hexDist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
export const hexPos = (q, r) => ({ x: Math.sqrt(3) * (q + r / 2), y: 1.5 * r });
export const allHexes = (R = GRID_R) => {
  const out = [];
  for (let r = -R; r <= R; r++) for (let q = -R; q <= R; q++) if (Math.abs(q + r) <= R) out.push({ q, r });
  return out;
};
export const rngFrom = (seed) => () => { // mulberry32
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
