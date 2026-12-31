// Toutes les données de jeu : essences, réactions, espèces, traits, bâtiments.

export const ELS = ['B', 'M', 'S', 'O', 'G', 'R'];

export const ELEMENTS = {
  B: { name: 'Braise', c: '#f0532a', d: '#a02a14', l: '#ffc04a', hp: .95, dmg: 1.2, spd: 1, rng: 2.3, pref: 'proche' },
  M: { name: 'Marée', c: '#1f9fd0', d: '#0f5f8a', l: '#9ceaf6', hp: 1.05, dmg: .95, spd: 1, rng: 2.6, pref: 'proche' },
  S: { name: 'Sylve', c: '#5cb02e', d: '#2f7018', l: '#c8f07a', hp: 1.15, dmg: .85, spd: .95, rng: 2.4, pref: 'proche' },
  O: { name: 'Orage', c: '#8a5ae8', d: '#4c2a9c', l: '#dcc8ff', hp: .78, dmg: 1.15, spd: 1.4, rng: 3.2, pref: 'perchoir' },
  G: { name: 'Givre', c: '#6cc4ec', d: '#2f7fb0', l: '#eafaff', hp: .9, dmg: 1, spd: 1, rng: 2.8, pref: 'obelisque' },
  R: { name: 'Roc', c: '#b07a48', d: '#6e4524', l: '#f0cc94', hp: 1.65, dmg: .85, spd: .72, rng: 1.5, pref: 'perchoir' },
};

export const PREFS = { proche: 'le plus proche', perchoir: 'les perchoirs', obelisque: 'les obélisques' };

// Une paire d'essences = une réaction. Les multiplicateurs s'appliquent à la griffe du lanceur.
// dmg: dégâts immédiats, burn: dégâts/s pendant 4 s, stun/vuln/crack/haste: secondes, heal/shield: alliés.
export const REACTIONS = {
  BM: { name: 'Vapeur', c: '#ffd9cf', r: 1.6, dmg: .8, stun: 1.2, txt: 'Aveugle et ébouillante une zone.' },
  BS: { name: 'Brasier', c: '#ff7a1f', r: 1.5, burn: .55, txt: 'Un incendie qui ronge la zone.' },
  BO: { name: 'Plasma', c: '#ff4fa0', r: .9, dmg: 2.6, txt: 'Énorme décharge très concentrée.' },
  BG: { name: 'Trempe', c: '#ff9db0', r: 1.4, dmg: .5, vuln: 4, txt: 'Fragilise : +40 % de dégâts subis.' },
  BR: { name: 'Magma', c: '#ff5a1f', r: 1.5, burn: .4, crack: 3, txt: 'Brûle et fissure les boucliers.' },
  MS: { name: 'Sève', c: '#5fe0a0', r: 2.6, heal: 1.5, txt: 'Soigne les alliés proches.' },
  MO: { name: 'Électrolyse', c: '#59d8ff', r: 2.6, dmg: .95, txt: 'Arc électrique sur une large zone.' },
  MG: { name: 'Banquise', c: '#bdf0ff', r: 1.3, dmg: .3, stun: 2.2, txt: 'Fige sur place.' },
  MR: { name: 'Limon', c: '#b98d5a', r: 1.9, dmg: .6, stun: .8, crack: 2, txt: 'Englue et recouvre les boucliers.' },
  SO: { name: 'Pollen', c: '#f2ee5a', r: 2.6, haste: 4, txt: 'Accélère les alliés de 50 %.' },
  SG: { name: 'Rosée', c: '#d2ffe8', r: 2.4, heal: .8, shield: .8, txt: 'Soigne et protège un peu.' },
  SR: { name: 'Ambre', c: '#ffb52e', r: 2.2, shield: 1.9, txt: 'Enrobe les alliés d\'une carapace.' },
  OG: { name: 'Grêle', c: '#c9c8ff', r: 2, dmg: 1.3, txt: 'Bombarde toute la zone.' },
  OR: { name: 'Magnétisme', c: '#b06bff', r: 1.6, dmg: 1, crack: 4, txt: 'Arrache les boucliers.' },
  GR: { name: 'Cristal', c: '#8ff0e4', r: 1.6, dmg: .7, vuln: 3, txt: 'Éclats perçants : fragilise.' },
};

// Une fusion, un élément. Un alliage porte l'élément né de ses deux essences ; une trinité y ajoute une essence pure ; le Mélandrake, le Prisme.
// c : fond de la pastille, i : dessin. Le nom est celui de la réaction que ces deux essences déclenchent.
export const FUSED = {
  BM: { name: REACTIONS.BM.name, c: '#b0503c', i: 'M8 14a4 4 0 0 1-.5-8A5.500 5.500 0 0 1 18 6.500 3.800 3.800 0 0 1 17 14zM6 16h2.500v6H6zM10.800 16h2.500v7h-2.500zM15.500 16H18v6h-2.500z' },
  BS: { name: REACTIONS.BS.name, c: '#c2500c', i: 'M12 0c1 4 5 5.500 5 10a5 5 0 0 1-10 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 1-3-1-5.500 1-8.500zM2 16.500l20 3.500v3L2 19.500zM22 16v3l-6 .3-5-.9z' },
  BO: { name: REACTIONS.BO.name, c: '#c8207c', i: 'M12.0 0.5L14.0 7.2L20.1 3.9L16.8 10.0L23.5 12.0L16.8 14.0L20.1 20.1L14.0 16.8L12.0 23.5L10.0 16.8L3.9 20.1L7.2 14.0L0.5 12.0L7.2 10.0L3.9 3.9L10.0 7.2z' },
  BG: { name: REACTIONS.BG.name, c: '#9c3c68', i: 'M11 1v22C4.500 21 2 16 4 11c1-2.500 2 0 3 0 0-4 1.500-7 4-10zM13 2l6 5-6 3.500zM13 12l8-1.500L20 16l-7 1.500zM13 19l5-.5-5 4.500z' },
  BR: { name: REACTIONS.BR.name, c: '#a8280c', i: 'M9 9h6l8 13H1zM11 1h2v6.500h-2zM5.500 3.500l2-1.200L10 7.500H8zM18.500 3.500l-2-1.200L14 7.500h2z' },
  MS: { name: REACTIONS.MS.name, c: '#1c8a5c', i: 'M12 0c4 6 8 9 8 14.500A8 8 0 0 1 11 22v-5c-4 0-5-3-5-6 3 0 5 1 5.800 3 .7-3 2.400-4.500 5.200-4.700-.2 3.700-1.500 5.700-4 6.200V22a8 8 0 0 1-9-7.500C4 9 8 6 12 0z' },
  MO: { name: REACTIONS.MO.name, c: '#0e7cb4', i: 'M2 13c3-3 5 3 8 0s5 3 8 0l4 0v4c-3 3-5-3-8 0s-5-3-8 0l-4 0zM13 0L6 8h4l-2 4 9-7h-5zM4.4 21a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0zM10.4 21a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0zM16.4 21a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0z' },
  MG: { name: REACTIONS.MG.name, c: '#3a86b4', i: 'M12 1l7 11H4zM1 14h22l-6 9H8z' },
  MR: { name: REACTIONS.MR.name, c: '#86603a', i: 'M1 7c4-4 7-4 11-1s7 3 11 0v5c-4 3-7 3-11 0S5 8 1 12zM1 15c4-4 7-4 11-1s7 3 11 0v5c-4 3-7 3-11 0s-7-3-11 1z' },
  SO: { name: REACTIONS.SO.name, c: '#a08c08', i: 'M15.4 12a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0zM11.9 18.0622a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0zM4.9 18.0622a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0zM1.4 12a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0zM4.9 5.93782a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0zM11.9 5.93782a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0zM9.4 12a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0z' },
  SG: { name: REACTIONS.SG.name, c: '#3f9c80', i: 'M3 21C1 11 9 8 22 9c0 9-8 15-15 12.500L4.500 23zM14 0c2 2.800 3 3.700 3 5a3 3 0 0 1-6 0c0-1.300 1-2.200 3-5z' },
  SR: { name: REACTIONS.SR.name, c: '#c27a08', i: 'M12 1l9.500 5.500v11L12 23l-9.500-5.500v-11zM12 6c-5 4-5 8 0 12 5-4 5-8 0-12z' },
  OG: { name: REACTIONS.OG.name, c: '#6a64c4', i: 'M7 13a5 5 0 0 1-.5-10A6 6 0 0 1 18 4a4.600 4.600 0 0 1-1 9zM4 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0zM10 20.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0zM16 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z' },
  OR: { name: REACTIONS.OR.name, c: '#7434b4', i: 'M2 2h7v10a3 3 0 0 0 6 0V2h7v10a10 10 0 0 1-20 0zM2 5.500v2.500h7V5.500zM15 5.500v2.500h7V5.500z' },
  GR: { name: REACTIONS.GR.name, c: '#1c948c', i: 'M12 0l4.500 6v17h-9V6zM1 12l2.500-3L6 12v11H1zM18 12l2.500-3 2.500 3v11h-5z' },
  P: { name: 'Prisme', c: '#5a4a8a', i: 'M12 1l11 20H1zM12 9l-5 9h10z' },
};
const TRIO = { BMS: 'BM', BMO: 'MO', BMG: 'BM', BMR: 'BR', BSO: 'SO', BSG: 'BS', BSR: 'BS', BOG: 'BO', BOR: 'BR', BGR: 'BG', MSO: 'MS', MSG: 'SG', MSR: 'MR', MOG: 'MG', MOR: 'OR', MGR: 'MR', SOG: 'SG', SOR: 'SR', SGR: 'GR', OGR: 'OG' };
/** Éléments à montrer pour une espèce : ['B'], ['BM'], ['BM', 'S'] ou ['P']. */
export const elemsOf = (id) => { const L = id.length; if (L === 1 || L === 2) return [id]; if (L > 3) return ['P']; const k = TRIO[id]; return [k, [...id].find((e) => !k.includes(e))]; };
export const elName = (k) => (ELEMENTS[k] || FUSED[k]).name;

const sp = (name, txt) => ({ name, txt });
const RAW = {
  B: sp('Braisillon', 'La cendre se réchauffe là où il a dormi.'),
  M: sp('Ondelin', 'Il attend sous la surface, sans une ride.'),
  S: sp('Feuillard', 'La forêt se tait quand il lève la tête.'),
  O: sp('Crépitin', 'On sent le métal dans l\'air avant de le voir.'),
  G: sp('Givrelame', 'Ses pas ne laissent que du verre.'),
  R: sp('Basaltin', 'Les anciens l\'ont longtemps pris pour une colline.'),
  BM: sp('Geysaure', 'Sa peau fendue crache la vapeur des profondeurs.'),
  BS: sp('Branderonce', 'Il traverse les incendies pour y semer.'),
  BO: sp('Fulgurion', 'Là où il passe, le sable devient verre.'),
  BG: sp('Thermidrac', 'Deux saisons se disputent son sang.'),
  BR: sp('Obsidrage', 'La roche fond sous sa garde et se referme derrière lui.'),
  MS: sp('Mangrovin', 'Les noyés des mangroves lui servent de racines.'),
  MO: sp('Voltanguille', 'Les pêcheurs rentrent quand l\'eau se met à luire.'),
  MG: sp('Banquisard', 'Il dérive avec les glaces et choisit ses naufrages.'),
  MR: sp('Limonstre', 'Le lit des fleuves garde l\'empreinte de son ventre.'),
  SO: sp('Pollenclair', 'La foudre l\'a frappé cent fois. Il a refleuri.'),
  SG: sp('Rosegel', 'Il veille sur les bois que l\'hiver ne rend pas.'),
  SR: sp('Ambregriffe', 'Son cœur est pris dans l\'ambre depuis mille ans.'),
  OG: sp('Grêlonde', 'Il chasse au centre des tempêtes de neige.'),
  OR: sp('Aimantaure', 'Les boussoles et les lames se tournent vers lui.'),
  GR: sp('Quartzile', 'Ses cristaux chantent avant l\'attaque.'),
  BMS: sp('Infusaure', 'Il garde les sources chaudes où viennent mourir les bêtes.'),
  BMO: sp('Cyclonard', 'Une tempête entière tient sous ses ailes.'),
  BMG: sp('Brumalion', 'On ne trouve que la brume, puis plus rien.'),
  BMR: sp('Solfatare', 'Il respire par les failles de la terre.'),
  BSO: sp('Follambule', 'Sa lueur égare ceux qui voyagent la nuit.'),
  BSG: sp('Rougefeuille', 'Il porte l\'automne, et l\'automne ne finit pas.'),
  BSR: sp('Carbonyx', 'Une forêt morte brûle encore sous sa carapace.'),
  BOG: sp('Boréalys', 'Les nuits sans étoiles, il rallume le ciel.'),
  BOR: sp('Météoryx', 'Son arrivée a creusé la première caldeira.'),
  BGR: sp('Trempacier', 'Brûlé, trempé, brisé, reforgé. Il s\'en souvient.'),
  MSO: sp('Moussonne', 'Il apporte la pluie, et la pluie prend les vallées.'),
  MSG: sp('Toundrille', 'Il dort sous le lichen depuis la dernière glaciation.'),
  MSR: sp('Récifaure', 'Des navires entiers se sont changés en corail sur son dos.'),
  MOG: sp('Verglace', 'Le lac gèle en cercles autour de sa colère.'),
  MOR: sp('Galvanoir', 'Ses écailles grondent longtemps avant l\'orage.'),
  MGR: sp('Morainide', 'Les vallées sont les traces de sa patience.'),
  SOG: sp('Équinoxe', 'Il ne s\'éveille que deux jours par an.'),
  SOR: sp('Racinfoudre', 'Un éclair pétrifié qui a pris racine.'),
  SGR: sp('Pétrifleur', 'Des fleurs de pierre poussent où tombe son souffle.'),
  OGR: sp('Stalactonne', 'La montagne se décroche quand il s\'éveille.'),
  BMSOGR: sp('Mélandrake', 'Le premier dragon portait les six essences. Elles se souviennent.'),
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

// Rareté d'un dragon, tirée à la naissance : elle fixe son attaque maximale.
export const RARE = [, { name: 'Commun', atk: 0, c: '#8a7a68' }, { name: 'Rare', atk: .2, c: '#2f8fe0' }, { name: 'Légendaire', atk: .45, c: '#e08a00' }];
export const raOf = (d) => d.ra || (d.pearl ? 3 : 1); // les anciens nacrés sont légendaires

export const MAX_LV = 10;
export const BUILDINGS = {
  coeur: { name: 'Cœur de caldeira', txt: 'Fixe le niveau maximal des bâtiments, la taille de l\'escouade et ce que tu peux bâtir.', cost: 500, time: 30, hp: 1300, max: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
  creuset: { name: 'Creuset', txt: 'Mélange deux dragons. Chaque niveau rend les fusions complexes plus probables et ajoute une dose de catalyseur.', cost: 220, time: 15, hp: 600, max: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
  couvoir: { name: 'Couvoir', txt: 'Fait mûrir les œufs. Un emplacement de plus par niveau, et 10 % de temps en moins.', cost: 180, time: 12, hp: 500, max: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
  nid: { name: 'Nid', txt: 'Un camp autour du feu : 4 places par niveau, pour tous les dragons. Ils y vivent et y déposent leurs essences.', cost: 150, time: 10, hp: 450, max: [2, 2, 3, 3, 4, 4, 4, 5, 5, 6] },
  puits: { name: 'Puits d\'éclats', txt: 'Remonte des éclats, même en ton absence.', cost: 100, time: 8, hp: 400, max: [2, 3, 4, 5, 6, 7, 7, 8, 8, 9] },
  coffre: { name: 'Grande jarre', txt: 'Augmente la réserve d\'éclats et d\'essences.', cost: 130, time: 8, hp: 550, max: [1, 2, 2, 3, 3, 4, 4, 5, 5, 6] },
  perchoir: { name: 'Perchoir', txt: 'Défense : installe un dragon gardien, il se bat avec ses propres essences et réactions.', cost: 200, time: 12, hp: 700, max: [1, 2, 3, 4, 5, 7, 7, 8, 8, 9] },
  obelisque: { name: 'Obélisque', txt: 'Protège les bâtiments voisins : ils subissent moitié moins de dégâts tant qu\'il tient.', cost: 240, time: 14, hp: 420, max: [0, 1, 2, 3, 4, 5, 5, 6, 6, 7] },
  rempart: { name: 'Remparts', txt: 'Des murs hérissés de cornes, posés sur les bords des cases. Les assaillants doivent les contourner ou les abattre ; les essences de Roc y font double dégâts.', cost: 260, time: 14, hp: 400, max: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
};
export const GRID_R = 4;


export const hexDist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
export const hexPos = (q, r) => ({ x: Math.sqrt(3) * (q + r / 2), y: 1.5 * r });
export const allHexes = (R = GRID_R) => {
  const out = [];
  for (let r = -R; r <= R; r++) for (let q = -R; q <= R; q++) if (Math.abs(q + r) <= R) out.push({ q, r });
  return out;
};
// ---------- Remparts : un segment [q, r, s] borde la case (q, r) du côté SIDES[s] ----------
export const SIDES = [[1, 0], [0, 1], [-1, 1]];
export const wallMax = (lv) => (lv ? 7 + 5 * lv : 0);
export const inGrid = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= GRID_R;
/** Segment entre deux cases voisines, toujours écrit de la même façon. */
export const edgeOf = (q, r, q2, r2) => { let s = SIDES.findIndex(([a, b]) => q + a === q2 && r + b === r2); if (s >= 0) return [q, r, s]; s = SIDES.findIndex(([a, b]) => q2 + a === q && r2 + b === r); return s < 0 ? null : [q2, r2, s]; };
export const okEdge = ([q, r, s]) => !!SIDES[s] && (inGrid(q, r) || inGrid(q + SIDES[s][0], r + SIDES[s][1]));
/** Milieu et extrémités d'un segment, dans le plan du monde. */
export const edgeLine = ([q, r, s]) => { const a = hexPos(q, r), b = hexPos(q + SIDES[s][0], r + SIDES[s][1]), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, k = .5 / Math.sqrt(3), dx = -(b.y - a.y) * k, dy = (b.x - a.x) * k; return { x, y, x1: x - dx, y1: y - dy, x2: x + dx, y2: y + dy }; };
const WORTH = { coeur: 12, boss: 12, coffre: 5, puits: 3, perchoir: 3, obelisque: 3, nid: 2, creuset: 2, couvoir: 2 };
/** Enceinte serrée d'au plus n segments autour des bâtiments les plus précieux ; le reste forme un second anneau autour du Cœur. */
export function enclose(base, n) {
  const out = belt(base, n), have = new Set(out.map(String)), left = n - out.length;
  const inner = left > 3 ? belt(base, Math.min(left + 4, 18), have) : []; let k = left; for (const e of inner) if (k > 0 && !have.has(String(e))) { out.push(e); k--; }
  return out;
}
function belt(base, n, skip = new Set()) {
  const val = new Map(base.map((b) => [b.q + ',' + b.r, WORTH[b.type] || 0])), core = base.find((b) => b.type === 'coeur' || b.type === 'boss') || { q: 0, r: 0 }, inside = new Set([core.q + ',' + core.r]), hexes = allHexes(), near = ({ q, r }) => SIDES.flatMap(([a, b]) => [[q + a, r + b], [q - a, r - b]]);
  const ring = () => hexes.filter((h) => inside.has(h.q + ',' + h.r)).flatMap((h) => near(h).filter(([q, r]) => !inside.has(q + ',' + r)).map(([q, r]) => edgeOf(h.q, h.r, q, r)));
  let best = [], score = -1, sum = 12;
  for (;;) {
    const e = ring(), f = e.filter((x) => !skip.has(String(x))).length; if (f <= n - (skip.size ? 4 : 0) && sum - e.length * .01 > score) { best = e; score = sum - e.length * .01; }
    let pick = null, top = -Infinity; for (const h of hexes) { const k = h.q + ',' + h.r; if (inside.has(k)) continue; const c = near(h).filter(([q, r]) => inside.has(q + ',' + r)).length; if (!c) continue; const v = (val.get(k) || 0) + c * 3 - hexDist(h, core) * 1.5; if (v > top) { top = v; pick = k; } }
    if (!pick || e.length > n + 8) return best; if (skip.size && e.length >= n) return best; inside.add(pick); sum += val.get(pick) || 0;
  }
}
export const rngFrom = (seed) => () => { // mulberry32
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
