// Contenu de longue durée : biomes, campagne, boss, reliques, éveil, missions, exploits, apparences.
import { ELS, PRIMES, ELEMENTS, SPECIES, REACTIONS, PRISM, legend, rngFrom } from './data.js';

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
const GIFTS = { 0: 'S', 1: 'O', 3: 'G', 5: 'R', 12: 'L', 22: 'N' };
// Raids uniques de la campagne : numéro du raid (0 = premier) et règle. Voir TRIALS pour le sens de chaque clé.
const UNIQUE = {
  2: { captive: 'MS' }, 4: { toxic: 'S' }, 6: { size: 3 }, 7: { loot: 1, time: 50 }, 8: { spawn: 14 }, 9: { immune: 'B', prism: 1 },
  11: { slow: 'M' }, 13: { seal: { coeur: ['MS', 4] } }, 15: { loot: 1, time: 45 }, 16: { captive: 'MO' }, 18: { all: 'M' }, 19: { spawn: 16, prism: 1 },
  21: { tier: 2 }, 23: { toxic: 'S', regen: 1 }, 24: { captive: 'SG' }, 26: { ban: ['O'], spawn: 14 }, 28: { seal: { coeur: ['SR', 5] } }, 29: { regen: 1, prism: 1 },
  31: { storm: 1 }, 33: { immune: 'O' }, 34: { loot: 1, storm: 1, time: 50 }, 36: { captive: 'BOG' }, 38: { spawn: 12, time: 80 }, 39: { storm: 1, prism: 1 },
  41: { slow: 'B' }, 43: { captive: 'MGR' }, 44: { seal: { coeur: ['BG', 5] } }, 46: { uniq: 1 }, 48: { all: 'B' }, 49: { slow: 'B', prism: 1 },
  51: { spawn: 12, immune: 'R' }, 52: { captive: 'SOG' }, 54: { seal: { coeur: ['GR', 5], obelisque: ['BO', 1] } }, 56: { size: 5, time: 75 }, 57: { need: PRIMES }, 58: { storm: 1, regen: 1 }, 59: { seal: { boss: ['OG', 4] }, prism: 1 },
};
export const STAGES = BIOME_IDS.flatMap((biome, c) => BIOMES[biome].raids.split('|').map((name, i) => ({ name, biome, gift: GIFTS[c * 10 + i], rule: UNIQUE[c * 10 + i] || null, boss: i === 9 ? BIOMES[biome].boss : null })));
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

// ---------- Épreuves : des raids à règles spéciales, où la composition compte plus que la puissance ----------
// seal : [réaction, nombre] qui brise le sceau de ce bâtiment, invulnérable avant ; all : essence que tous portent ; ban : essences exclues ;
// tier : rang maximal ; size : taille d'escouade ; uniq : pas deux fois la même espèce ; time : durée ; regen : les bâtiments repoussent sauf s'ils brûlent ; storm : la foudre frappe les groupes ;
// captive : un dragon prisonnier d'un nid se bat pour toi une fois libre ; loot : il faut piller toutes les jarres ; spawn : les nids lâchent un dragon ennemi toutes les n secondes ;
// toxic, slow : l'air blesse, ou ralentit, ceux qui ne portent pas cette essence ; immune : les tirs de cette essence ne font rien ; need : essences à réunir ; prism : le Mélandrake est admis.
export const TRIALS = [
  { name: 'Le Sceau de vapeur', L: 3, biome: 'recif', rule: { seal: { coeur: ['BM', 4] } } },
  { name: 'La Nichée pure', L: 7, biome: 'foret', rule: { tier: 1 } },
  { name: 'Le Cloître blanc', L: 11, biome: 'glacier', rule: { all: 'G' } },
  { name: 'Quarante secondes', L: 15, biome: 'foudre', rule: { time: 40 } },
  { name: 'La Pierre vivante', L: 19, biome: 'foret', rule: { regen: 1 } },
  { name: 'Trois contre tous', L: 24, biome: 'cendre', rule: { size: 3 } },
  { name: 'Le Sceau de pollen', L: 28, biome: 'foret', rule: { seal: { coeur: ['SO', 5] }, tier: 2 } },
  { name: 'L\'Œil du cyclone', L: 32, biome: 'foudre', rule: { storm: 1 } },
  { name: 'Aucun double', L: 37, biome: 'recif', rule: { uniq: 1, tier: 2 } },
  { name: 'Les Deux Sceaux', L: 42, biome: 'glacier', rule: { seal: { coeur: ['MG', 4], obelisque: ['OR', 1] } } },
  { name: 'L\'Armée de pierre', L: 48, biome: 'citadelle', rule: { all: 'R', time: 70 } },
  { name: 'Sans feu ni foudre', L: 55, biome: 'cendre', rule: { ban: ['B', 'O'], seal: { coeur: ['SG', 6] } } },
  { name: 'La Grande Évasion', L: 5, biome: 'cendre', rule: { captive: 'BM', time: 60 } },
  { name: 'L\'Air vicié', L: 13, biome: 'foret', rule: { toxic: 'S', size: 4 } },
  { name: 'Le Casse', L: 22, biome: 'recif', rule: { loot: 1, time: 40, tier: 2 } },
  { name: 'La Ruche', L: 35, biome: 'foret', rule: { spawn: 9 } },
  { name: 'Nuit polaire', L: 46, biome: 'glacier', rule: { slow: 'B', storm: 1 } },
  { name: 'Le Conseil des six', L: 58, biome: 'citadelle', rule: { need: PRIMES, tier: 2 } },
  { name: 'Les Ténèbres', L: 26, biome: 'glacier', rule: { toxic: 'L' } },
  { name: 'Le Sceau d\'éclipse', L: 40, biome: 'foudre', rule: { seal: { coeur: ['LN', 4] } } },
];
/** Ordre d'affichage : de la plus facile à la plus dure. */
export const TRIAL_ORDER = TRIALS.map((_, i) => i).sort((a, b) => TRIALS[a].L - TRIALS[b].L);
/** Essences dont l'escouade ne peut pas se passer. */
export const ruleEls = (R) => [...new Set([...(R.need || []), ...Object.values(R.seal || {}).flatMap(([k]) => [...k])])];
/** Ce dragon a-t-il le droit d'entrer ? Le Mélandrake porte tout : il est toujours exclu. */
export function ruleOk(R, d) {
  const s = SPECIES[d.sp]; return s.tier <= Math.min(R.prism ? 4 : 3, R.tier || 4) && (!R.all || s.els.includes(R.all)) && !(R.ban || []).some((e) => s.els.includes(e));
}
/** Pourquoi cette escouade est refusée, ou null. */
export function ruleBlock(R, team) {
  if (!team.length) return 'Choisis au moins un dragon.'; if (team.some((d) => !ruleOk(R, d))) return 'Un dragon ne respecte pas la règle.';
  if (R.size && team.length > R.size) return `${R.size} dragons au plus.`; if (R.uniq && new Set(team.map((d) => d.sp)).size < team.length) return 'Pas deux fois la même espèce.';
  if (team.filter(legend).length > 1) return 'Une seule légende par escouade.';
  const no = ruleEls(R).filter((e) => !team.some((d) => SPECIES[d.sp].els.includes(e))); return no.length ? `Il te manque : ${no.map((e) => ELEMENTS[e].name).join(', ')}.` : null;
}
const WHERE = { coeur: 'le Cœur', boss: 'le boss', obelisque: 'les obélisques', perchoir: 'les perchoirs' };
export const ruleText = (R) => [
  ...Object.entries(R.seal || {}).map(([t, [k, m]]) => `Un sceau protège ${WHERE[t]} : seul ${REACTIONS[k].name} (${[...k].map((e) => ELEMENTS[e].name).join(' + ')}) le brise${m > 1 ? `, ${m} fois. Ta résonance compte triple` : ''}.`),
  R.captive && `Un ${SPECIES[R.captive].name} est prisonnier d'un nid ennemi : détruis ce nid et il se battra pour toi.`, R.loot && 'Objectif pillage : toutes les jarres, blindées, doivent tomber. Tes dragons foncent dessus, à toi de les faire tenir.',
  R.spawn && `Les nids ennemis lâchent des dragons toutes les ${R.spawn} secondes : fais-les taire vite.`, R.toxic && `${R.toxic === 'L' ? 'Les ténèbres dévorent la vie' : 'L\'air est toxique'} : seuls les dragons qui portent ${ELEMENTS[R.toxic].name} y résistent.`,
  R.slow && `${R.slow === 'M' ? 'L\'eau monte' : 'Le froid mord'} : sans ${ELEMENTS[R.slow].name}, un dragon avance deux fois moins vite.`, R.immune && `Les tirs ${R.immune === 'O' ? 'd\'' : 'de '}${ELEMENTS[R.immune].name} ne font aucun dégât.`, R.need && 'Ton escouade doit réunir les six essences.',
  R.all && `Tous tes dragons doivent porter ${ELEMENTS[R.all].name}.`, R.ban && `${R.ban.map((e) => ELEMENTS[e].name).join(' et ')} : interdits.`,
  R.tier === 1 && 'Seulement des dragons purs, à une essence.', R.tier === 2 && 'Pas plus de deux essences par dragon.', R.size && `${R.size} dragons, pas un de plus.`, R.uniq && 'Chaque dragon doit être d\'une espèce différente.',
  R.time && `${R.time} secondes au lieu de 100.`, R.regen && 'Les bâtiments repoussent tout seuls, sauf quand ils brûlent : pense à Brasier et à Magma.', R.storm && 'La foudre s\'abat sur les dragons groupés : lâche-les espacés.', !R.tier && !R.prism && 'Les légendes restent au nid.',
].filter(Boolean);
/** Épreuve du jour : une règle que le joueur peut remplir, à sa hauteur. */
export function dailyTrial(s, now = new Date()) {
  const far = s.stars.filter(Boolean).length, seed = hash(dayKey(now) + 'epreuve'), rnd = rngFrom(seed), has = (e) => s.dragons.some((d) => d.sp !== PRISM && d.sp.includes(e));
  const ok = TRIALS.map((t, i) => i).filter((i) => { const R = TRIALS[i].rule; return TRIALS[i].L <= far + 12 && [...ruleEls(R), ...(R.all ? [R.all] : [])].every(has) && s.dragons.some((d) => ruleOk(R, d)); });
  let L = Math.max(3, Math.min(58, far)); if (L % 10 === 9) L--; return { i: ok[Math.floor(rnd() * ok.length)] ?? 3, L, seed, biome: biomeOf(L) };
}

// ---------- Mini-jeux ----------
export const GAMES = {
  vol: { name: 'La Course des vents', gold: 150, txt: 'Touche pour battre des ailes, passe entre les colonnes et ramasse les essences.', dragon: 1 },
  festin: { name: 'Le Festin des essences', gold: 14, txt: 'Fais glisser ton dragon et n\'attrape que les deux essences de la réaction demandée.', dragon: 1 },
  memoire: { name: 'La Mémoire du nid', gold: 100, txt: 'Retrouve les huit couples de dragons cachés, avec le moins d\'erreurs possible.' },
};
/** Imprévus : un mini-jeu éclair qui surgit en route vers un raid. `t` : scores pour le bronze, l'argent et l'or. */
export const EVENTS = {
  vol: { name: 'Orage sur la route', time: 25, t: [15, 35, 55], d: 1, txt: 'Un canyon barre le chemin. Traverse-le en vol et ramasse les essences.' },
  festin: { name: 'Pluie d\'essences', time: 25, t: [2, 4, 6], d: 1, txt: 'Une jarre géante vient d\'éclater. Attrape les essences demandées avant qu\'elles touchent le sol.' },
  memoire: { name: 'Le nid abandonné', pairs: 4, t: [1, 4, 7], txt: 'Des œufs cachés dans l\'ombre. Retrouve les quatre couples avec peu d\'erreurs.' },
  enigme: { name: 'Le vieux gardien', time: 30, ask: 6, t: [3, 4, 5], txt: 'Un très vieux dragon te barre la route et te pose six questions sur les fusions.' },
};
export const EVENT_ODDS = [0, .1, .25, .4, 1]; // chance après 1, 2, 3 puis 4 raids terminés sans imprévu
export const EDGE = [1, 1, .97, .94], EVENT_PAY = [0, .1, .2, .35]; // force des ennemis et part du butin du raid, selon la médaille
export const eventMedal = (k, score) => EVENTS[k].t.filter((x) => score >= x).length;
export const GAME_PAID = 3; // parties récompensées par jour et par jeu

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
// Les rangs simples s'éveillent plus souvent, leurs jumeaux étant plus faciles à trouver : au bout du compte, un pur vaut une trinité.
const RANKS = [0, 5, 4, 3, 3];
export const MAX_RANK = 5, maxRank = (d) => RANKS[SPECIES[d.sp].tier];
export const levelCap = (d) => 8 + Math.min(2, d.rk || 0);

// ---------- Missions et exploits, fondés sur des compteurs cumulés ----------
export const COUNTERS = ['fuse', 'hatch', 'raid', 'star', 'defend', 'feed', 'react', 'build', 'cast', 'boss', 'duel', 'rare', 'relic', 'wake', 'trial', 'game', 'pearl'];
const DAY = [['fuse', 4, 'Réalise 4 fusions'], ['hatch', 3, 'Fais éclore 3 œufs'], ['raid', 3, 'Remporte 3 raids'], ['defend', 1, 'Repousse une incursion'], ['feed', 3, 'Nourris 3 fois tes dragons'], ['react', 80, 'Déclenche 80 réactions'], ['cast', 4, 'Lance 4 résonances'], ['game', 2, 'Joue à 2 mini-jeux'], ['trial', 1, 'Réussis une épreuve']];
const WEEK = [['raid', 20, 'Remporte 20 raids'], ['fuse', 30, 'Réalise 30 fusions'], ['defend', 7, 'Repousse 7 incursions'], ['react', 800, 'Déclenche 800 réactions'], ['build', 4, 'Achève 4 travaux'], ['feed', 20, 'Nourris 20 fois tes dragons']];
export const FEATS = [
  ['fuse', 'Alchimiste', 'fusions', [10, 60, 300]], ['raid', 'Conquérant', 'raids gagnés', [10, 60, 250]], ['star', 'Sans pitié', 'étoiles de campagne', [30, 90, 180]],
  ['defend', 'Rempart', 'incursions repoussées', [5, 30, 120]], ['react', 'Résonant', 'réactions', [200, 3000, 20000]], ['boss', 'Tueur de rois', 'boss vaincus', [1, 6, 30]],
  ['trial', 'Fin stratège', 'épreuves réussies', [3, 20, 80]], ['game', 'Joueur', 'mini-jeux joués', [5, 40, 200]], ['wake', 'Éveilleur', 'éveils', [1, 10, 40]], ['relic', 'Archéologue', 'reliques trouvées', [3, 25, 100]], ['duel', 'Duelliste', 'victoires contre des joueurs', [1, 15, 75]], ['pearl', 'Nacre', 'dragons nacrés éclos', [1, 3, 10]], ['rare', 'Légendes', 'dragons légendaires éclos', [1, 8, 30]],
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
