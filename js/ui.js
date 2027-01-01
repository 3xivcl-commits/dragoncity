// Interface : HUD, panneaux, HUD de combat, écrans de fusion et de révélation.
import { STAGES, RAIDS, BIOMES, BIOME_IDS, biomeOf, biomeFactor, RELICS, RARITY, FEATS, THEMES, BANNERS, themeOpen, levelCap, maxRank, missionText, progress, rollMissions, TRIALS, GAMES, EVENTS, ruleOk, ruleBlock, ruleText, ruleEls, TRIAL_ORDER } from './content.js';
import { ADULT, OBSTACLES, ELS, ELEMENTS, SPECIES, SPECIES_IDS, REACTIONS, FUSED, elemsOf, elName, TRAITS, BUILDINGS, MAX_LV, TIERS, PREFS, PRISM, ORIGIN, ACCORDS, accordOf, legend, oneLegend, LEADS, GIFT_PUR, MASTER, RARE, raOf, key, reactionsOf } from './data.js';
import * as G from './state.js';
import { odds, rarity, maxAtk, stats, power, dailySpecies } from './fusion.js';
import { drawDragon, dragonBox, growth } from './dragons.js';
import { drawEgg, drawBuilding, drawBanner, ICONS } from './art.js';
import { reward, GAUGE } from './battle.js';
import { fmt, calm } from './world.js';
import { DECOR } from './themes.js';
import { run, medal, memScore } from './jeux.js';
import { guide } from './guide.js';
import { PLANS, planOf, planFor } from './plans.js';
import { net } from './net.js';
import { decodeDuel, cleanName, cleanNick } from './rules.js';

const $ = (s) => document.querySelector(s);
const SVG = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  relic: SVG('M12 1l8 5v7c0 5-4 8-8 10-4-2-8-5-8-10V6zM12 6l-4 6 4 6 4-6z'), goals: SVG('M5 2h11l4 4v16H5zM8 8v2h8V8zm0 4v2h8v-2zm0 4v2h5v-2z'), skin: SVG('M4 1h3v22H4zM8 3h13l-4 5 4 5H8z'),
  gem: SVG('M12 1l7 9-7 13-7-13z'), fusion: SVG('M8 3a6 6 0 0 1 4 1.6A6 6 0 1 1 18 14a6.5 6.5 0 1 1-12 0A6 6 0 0 1 8 3zm4 6.500a3.500 3.500 0 0 0 0 5 3.500 3.500 0 0 0 0-5z'),
  dragons: SVG('M2 4c6 0 8 3 10 7 2-4 4-7 10-7-2 3-2 5-1 8-3-1-5 0-6 3l-3 6-3-6c-1-3-3-4-6-3 1-3 1-5-1-8z'), book: SVG('M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2z'),
  raid: SVG('M3 2l9 8 9-8-5 12 4 4-3 3-5-5-5 5-3-3 4-4z'), build: SVG('M13 2l9 7-3 4-3-2-9 11-4-3 9-11-3-2z'), sound: SVG('M3 9h4l6-5v16l-6-5H3zM16 8c3 2 3 6 0 8zM19 5c5 4 5 10 0 14l-1-2c3-3 3-7 0-10z'), mute: SVG('M3 9h4l6-5v16l-6-5H3zM16 9l5 6-1 1-5-6zM20 8l1 1-5 7-1-1z'),
  lock: SVG('M6 10V7a6 6 0 0 1 12 0v3h2v12H4V10zm3 0h6V7a3 3 0 0 0-6 0zm2 4v4h2v-4z'), play: SVG('M7 6h10a6 6 0 0 1 5 9c-1 3-4 4-6 1l-1-1H9l-1 1c-2 3-5 2-6-1a6 6 0 0 1 5-9zm0 3v2H5v2h2v2h2v-2h2v-2H9V9zm9 1a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600z'),
  star: SVG('M12 1l3.300 7 7.700 1-5.600 5.300 1.400 7.700L12 18.300 5.200 22l1.400-7.700L1 9l7.700-1z'), time: SVG('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 5v5l4 2-1 2-5-3V7z'),
};
const eic = (e) => `<span class="el" style="background:${ELEMENTS[e].d}" title="${ELEMENTS[e].name}">${SVG(ICONS[e])}</span>`;
const fic = (k) => (ELEMENTS[k] ? eic(k) : `<span class="el fu ${k === 'P' ? 'pr' : ''}" style="background-color:${FUSED[k].c}" title="${FUSED[k].name}">${SVG(FUSED[k].i)}</span>`);
/** Élément d'une espèce, celui que le joueur retient ; `raw` montre les essences qui le composent. */
const pips = (id) => `<span class="pips">${elemsOf(id).map(fic).join('')}</span>`, raw = (id) => `<span class="pips">${SPECIES[id].els.map(eic).join('')}</span>`;
const RIDDLES = { MSORLN: 'La lune tire la mer vers un éclair changé en pierre.', BSGRLN: 'Un morceau de lune tombe dans les feuilles d\'automne.', BMOGLN: 'Les étoiles filantes se perdent dans la brume.' };
/** Ce que ce rang apporte à une équipe. */
const role = (id) => { const s = SPECIES[id], c = (x) => Math.round(x * 100); return ['', () => `<b>Don de pur</b> : dans une escouade, tous les alliés qui portent ${ELEMENTS[id].name} gagnent ${c(GIFT_PUR)} % de vie et d'attaque.`, () => `<b>Maître</b> : ses réactions sont ${c(MASTER - 1)} % plus fortes.`, () => '<b>Polyvalent</b> : trois essences, donc trois réactions à lui seul. Il reçoit le don de trois purs différents.', () => `<b>Meneur</b> : tant qu'il est dans l'équipe, ${LEADS[id].txt}. Un seul par escouade.`][s.tier](); };
const elem = (id) => `<span class="tag">${pips(id)} ${elemsOf(id).map(elName).join(' et ')}</span>`;
const made = (id) => { const l = elemsOf(id); return l[0].length === 2 ? `<p class="recipe">${fic(l[0])} <b>${elName(l[0])}</b> <span>=</span> ${[...l[0]].map((e) => `${eic(e)} ${ELEMENTS[e].name}`).join(' <span>+</span> ')}</p>` : ''; };
const dr = (sp, w = 88, h = 66, o = {}) => `<canvas class="dr" data-k="d" data-sp="${sp}" data-w="${w}" data-h="${h}" ${o.dark ? 'data-dark="1"' : ''} ${o.pearl ? 'data-pearl="1"' : ''} ${o.lv ? `data-lv="${o.lv}"` : ''} ${o.live ? 'data-live="1"' : ''}></canvas>`;
const n = (x) => Math.floor(x).toLocaleString('fr-FR');
const stars = (k) => `<span class="stars" aria-label="${k} étoiles sur 3">${[0, 1, 2].map((i) => `<span class="${i < k ? 'on' : ''}">${I.star}</span>`).join('')}</span>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const rar = (d, k = raOf(d)) => `<span class="tag ra ra${k}">${'◆'.repeat(k)} ${RARE[k].name}</span>`;
const nac = (d) => (d.pearl ? '<span class="tag nac">✦ Nacré</span>' : '');
const nick = (d) => (d.name ? `<i class="nick">« ${esc(d.name)} »</i>` : '');
const ask = (art) => `<button class="ask" data-act="help:${art}" aria-label="Explication dans le guide">?</button>`;
const plain = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const SORTS = { force: 'Force', recent: 'Récents', niv: 'Niveau', rare: 'Rareté', nom: 'Nom' };
const pct = (p) => (p < .01 ? '<1' : Math.round(p * 100)) + ' %';
const genes = (d) => `<div class="genes">${['Vigueur', 'Griffe', 'Allure'].map((g, i) => `<div class="gene"><span>${g}</span><span class="bar"><i style="width:${d.g[i] * 10}%"></i></span><span class="num">${d.g[i]}/10</span></div>`).join('')}</div>`;

const relic = (x, act = '', many = 0) => `<div class="stage relic r${x.r}"><span class="no">${I.relic}</span><span class="disp">${RELICS[x.k].name}${many ? ` ×${many}` : ''}<br><small>${RARITY[x.r]}. ${RELICS[x.k].txt(x.r)}</small></span>${act}</div>`;

export class UI {
  constructor(app) {
    this.app = app; this.view = null; this.mix = { a: null, b: null, el: null, n: 0 }; this.pair = []; this.sel = 0; this.rend = '';
    this.f = { q: '', els: [], ra: 0, sort: 'force', pile: true, open: null }; this.keep = 2;
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
      app.sound('tap'); const [act, ...args] = b.dataset.act.split(':'); this[act]?.(...args);
    });
    document.addEventListener('input', (e) => { if (e.target.id === 'p-name') this.nameDraft = e.target.value; if (e.target.id === 'p-code') this.codeDraft = e.target.value; if (e.target.id === 'g-q') { this.gq = e.target.value; $('#g-l').innerHTML = this.chapters(); } if (e.target.id === 'f-q') { this.f.q = e.target.value; this.refilter(); } });
    document.addEventListener('change', (e) => { if (e.target.id === 'f-sort') { this.f.sort = e.target.value; this.refilter(); } if (e.target.id === 'f-ra') { this.f.ra = +e.target.value; this.refilter(); } });
    addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'd-name') return this.nick(this.view.arg); if (e.key !== 'Escape') return; if (this.app.place) this.cancelPlace(); else if (!$('#overlay').hidden) { if (this.skippable) this.closeOverlay(); } else this.close(); });
  }
  get S() { return this.app.S; }

  // ---------- HUD ----------
  hud() {
    const S = this.S, q = G.QUESTS[S.quest], ready = S.eggs.filter((e) => e.until <= Date.now()).length;
    const pend = ELS.some((e) => S.pend[e] >= 4) || S.buildings.some((b) => b.pend >= 20);
    let h = `<div class="top"><div class="chipbar num${this.known().length > 6 ? ' two' : ''}"><span title="Éclats" style="color:#d9b36a">${I.gem}${n(S.eclats)}</span>${this.known().map((e) => `<span title="${ELEMENTS[e].name}"><span class="el" style="background:${ELEMENTS[e].c};width:21px;height:21px">${SVG(ICONS[e])}</span>${n(S.ess[e])}</span>`).join('')}</div>`;
    if (q) { const [a, b] = q.p(S), ok = a >= b; h += `<button class="quest ${ok ? 'done' : ''}" data-act="quest"><span>${q.t}</span><small>${ok ? `Récupérer ${n(q.e)} éclats` : `${Math.min(a, b)} sur ${b}, récompense ${n(q.e)}`}</small></button>`; }
    const due = G.toClaim(S); h += `<div class="tools">${pend && !this.app.place ? `<button class="btn" data-act="collect">${I.gem}Récolter</button>` : ''}<button class="sq" data-act="open:goals" aria-label="Missions${due ? `, ${due} à récupérer` : ''}" title="Missions">${I.goals}${due ? `<span class="dot">${due}</span>` : ''}</button><button class="sq" data-act="open:relics" aria-label="Reliques" title="Reliques">${I.relic}</button><button class="sq" data-act="open:skin" aria-label="Apparence" title="Apparence">${I.skin}</button><button class="sq" data-act="mute" aria-label="${S.mute ? 'Activer' : 'Couper'} le son">${S.mute ? I.mute : I.sound}</button></div></div>`;
    if (this.app.place?.wall) h += `<div class="mid murs"><b>Murs : ${S.wall.seg.length} sur ${G.segMax(S)}</b><button class="btn alt" data-act="autoWall">Enceinte auto</button><button class="btn red" data-act="noWall">Tout reprendre</button><button class="btn" data-act="cancelPlace">Terminé</button></div>`;
    else if (this.app.place) h += `<div class="mid"><button class="btn red" data-act="cancelPlace">Annuler le placement</button></div>`;
    else {
      // Les lieux dessinés autour de l'île remplacent la barre ; ces boutons ne servent qu'au clavier et aux lecteurs d'écran
      h += `<nav class="dock"><button data-act="open:dragons">Dragons</button><button data-act="open:grimoire">Grimoire</button><button data-act="open:fusion">Creuset${ready ? `, ${ready} prêt` : ''}</button><button data-act="open:raid">Jouer</button><button data-act="open:build">Bâtir</button></nav>`;
    }
    if (h !== this.rend) { this.rend = h; $('#hud').innerHTML = h; }
  }
  quest() {
    const q = G.claim(this.S);
    if (q) { this.toast(`${q.t} : +${n(q.e)} éclats`); this.app.sound('coin'); this.app.save(); return this.hud(); }
    const go = G.QUESTS[this.S.quest].go; if (go === 'obstacle') { const o = this.S.obst.find((x) => !x.until); return o ? this.open('obstacle', o.id) : this.hud(); } if (BUILDINGS[go]) { const b = this.S.buildings.find((x) => x.type === go); return this.open('building', b.id); } this.open(go);
  }
  mute() { this.S.mute = !this.S.mute; this.app.applyMute(); this.hud(); }
  collect() { this.app.collect(); }
  cancelPlace() { this.app.place = null; this.app.save(); this.hud(); }
  walls() { this.close(); this.app.place = { wall: true }; this.toast('Touche un bord ou trace avec un doigt. Deux doigts pour déplacer la vue.'); this.hud(); }
  autoWall() { G.autoWall(this.S); this.app.sound('build'); this.hud(); }
  noWall() { this.S.wall.seg = []; this.hud(); }
  raise() { const r = G.raise(this.S); if (r.err) return this.no(r.err); this.app.sound('build'); this.app.save(); this.close(); this.hud(); }
  v_wall() {
    const S = this.S, b = S.wall, B = BUILDINGS.rempart; if (!b) return null; const why = G.upgradeBlock(S, b), lv = G.lvOf(S, 'rempart'), hp = (l) => Math.round(B.hp * 1.26 ** (l - 1));
    return { t: `${B.name}, niveau ${b.lv}`, b: `<div class="hero"><canvas class="dr" data-k="b" data-sp="rempart" data-lv="${b.lv}" data-w="240" data-h="190" data-live="1"></canvas></div><p>${B.txt}</p>${lv ? `<p>Murs posés : ${b.seg.length} sur ${G.segMax(S)}. Résistance de chaque mur : ${n(hp(lv))}.</p>${b.lv < MAX_LV ? `<p class="muted">Niveau ${b.lv + 1} : 5 murs de plus et ${n(hp(b.lv + 1))} de résistance.</p>` : ''}<div class="row"><button class="btn alt" data-act="walls">Disposer les murs</button></div>` : ''}${this.looks('rempart', b.lv)}`, f: this.works(b, why, 'raise') };
  }
/** Seule l'allure du niveau suivant est dévoilée : la suite reste une surprise. */
  looks(type, lv) { if (lv >= MAX_LV) return ''; const c = (l) => `<canvas class="dr" data-k="b" data-sp="${type}" data-lv="${l}" data-w="110" data-h="104"></canvas>`; return `<h3>Prochaine allure</h3><div class="next"><div>${c(lv)}<small>Niveau ${lv}</small></div><b>${SVG('M4 9h9V4l8 8-8 8v-5H4z')}</b><div class="on">${c(lv + 1)}<small>Niveau ${lv + 1}</small></div></div>`; }
  works(b, why, act) { return b.until ? `<span>Travaux : <b data-until="${b.until}">${fmt(b.until - Date.now())}</b></span>` : `${why ? `<span class="why">${why}</span>` : ''}${b.lv < MAX_LV ? `<button class="btn big" data-act="${act}" ${why ? 'disabled' : ''}>Niveau ${b.lv + 1} : ${n(G.upCost(b.type, b.lv))} ${I.gem}, ${fmt(G.upTime(b.type, b.lv))}</button>` : ''}`; }
  toast(t) { const d = document.createElement('div'); d.textContent = t; $('#toasts').append(d); setTimeout(() => d.remove(), 2800); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove(); }
  no(err) { this.toast(err); this.app.sound('no'); }

  // ---------- Panneaux ----------
  open(name, arg) { if (name !== 'guide') this.back = null; if (name !== this.view?.name) { this.f.q = ''; this.f.els = []; this.f.ra = 0; this.f.open = null; } this.view = { name, arg }; $('#panel').hidden = false; this.draw(true); }
  close() { this.view = null; this.back = null; $('#panel').hidden = true; }
  draw(top) {
    if (!this.view) return;
    const el = $('#panel'), old = el.querySelector('.body')?.scrollTop || 0, r = this['v_' + this.view.name](this.view.arg);
    if (!r) return this.close(); const typing = document.activeElement?.id === 'f-q';
    el.innerHTML = `<header><h2>${r.t}</h2><button data-act="close" aria-label="Fermer">×</button></header><div class="body">${r.b}</div>${r.f ? `<div class="foot">${r.f}</div>` : ''}`;
    if (typing) { const q = $('#f-q'); q?.focus(); q?.setSelectionRange(q.value.length, q.value.length); }
    el.setAttribute('aria-label', r.t); if (!top) el.querySelector('.body').scrollTop = old;
    this.paint(el);
  }
  paint(root, t = 1.2, only = false) {
    for (const c of root.querySelectorAll(only ? 'canvas[data-live]' : 'canvas[data-k]')) {
      const w = +c.dataset.w, h = +c.dataset.h, r = Math.min(2, devicePixelRatio || 1);
      if (c.width !== w * r) { c.width = w * r; c.height = h * r; c.style.width = w + 'px'; } const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h);
      if (c.dataset.k === 'd') { const q = dragonBox(c.dataset.sp), s = Math.min(w * .96 / q.w, h * .94 / q.h) * (c.dataset.lv ? this.#grown(c.dataset) : 1); x.translate(w / 2 - (q.x + q.w / 2) * s, h * .97 - (q.y + q.h) * s); x.scale(s, s); drawDragon(x, c.dataset.sp, t, { dark: !!c.dataset.dark, pearl: !!c.dataset.pearl }); }
      else if (c.dataset.k === 'f') { x.translate(w / 2 - 26, h - 8); x.scale(h / 100, h / 100); drawBanner(x, this.S.skin, calm ? 0 : t); }
      else if (c.dataset.k === 'e') { x.translate(w / 2, h - 5); x.scale(h / 68, h / 68); drawEgg(x, c.dataset.sp, t, !!c.dataset.ready); }
      else { const k = Math.min(h, w * .95) / 84; x.translate(w / 2, h * .5 + k * 28); x.scale(k, k); drawBuilding(x, c.dataset.sp, +c.dataset.lv || 1, t, c.dataset.id ? G.shown(this.S, this.S.buildings.find((b) => b.id === +c.dataset.id)) : 1); }
    }
  }
  /** Taille du dragon dans sa fiche : elle suit son niveau, et glisse quand il vient d'en gagner un. */
  #grown({ sp, lv }) { const to = growth(+lv) / growth(25), k = sp + this.view?.arg, g = this.grown; if (g?.k !== k) this.grown = { k, v: to }; else g.v += (to - g.v) * (calm ? 1 : .12); return this.grown.v; }
  /** Des images viennent d'arriver : on redessine les vignettes. */
  art() { for (const r of ['#panel', '#battle', '#overlay']) this.paint($(r)); }
  live(t) { if (this.view) this.paint($('#panel'), t, true); if (!$('#overlay').hidden) this.paint($('#overlay'), t, true); }
  /** Chaque seconde : compte à rebours, et nouveau dessin si une échéance est passée. */
  second() {
    this.hud(); if (!this.view) return; let redo = false; const now = Date.now();
    for (const e of $('#panel').querySelectorAll('[data-until]')) { const l = +e.dataset.until - now; if (l <= 0) redo = true; else e.textContent = fmt(l); }
    if (redo) this.draw();
  }

  // ---------- Conseils affichés une seule fois, et guide ----------
  /** Lumière et Ombre n'apparaissent qu'une fois découvertes. */
  known() { return G.knownEls(this.S); }
  /** Essences d'une espèce encore cachée : celles jamais rencontrées restent un point d'interrogation. */
  veil(id) { const K = this.known(); return `<span class="pips">${SPECIES[id].els.map((e) => (K.includes(e) ? eic(e) : '<span class="el" style="background:#8a7a68;color:#fff;font-weight:800;font-style:normal" title="Essence inconnue">?</span>')).join('')}</span>`; }
  tip(k, txt) { return this.S.seen?.[k] ? '' : `<div class="tip"><p>${txt}</p><button class="btn alt" data-act="seen:${k}">Compris</button></div>`; }
  seen(k) { (this.S.seen ||= {})[k] = 1; this.app.save(); this.draw(); }
  help(art) { const v = this.view; if (v?.name !== 'guide') this.back = { name: v.name, arg: v.arg, y: $('#panel .body').scrollTop }; this.open('guide', art); }
  leaveGuide() { const b = this.back; this.back = null; if (!b) return this.open('guide'); this.open(b.name, b.arg); $('#panel .body').scrollTop = b.y; }
  v_guide(art) {
    const l = guide(fic, this.known()), i = l.findIndex((x) => x.id === art), back = this.back ? '<button class="btn" data-act="leaveGuide">Revenir au jeu</button>' : '';
    if (i < 0) return { t: 'Guide', b: `${this.tabs2('guide')}<input id="g-q" type="search" autocomplete="off" placeholder="Chercher : éveil, sceau, relique" aria-label="Chercher dans le guide" value="${esc(this.gq || '')}"><div id="g-l">${this.chapters()}</div>`, f: back };
    return { t: l[i].t, b: `<div class="art">${l[i].h}</div>`, f: `<div class="duo2"><button class="btn alt" data-act="guideHome">Sommaire</button>${back || (l[i + 1] ? `<button class="btn alt" data-act="open:guide:${l[i + 1].id}">${l[i + 1].t}</button>` : '')}</div>` };
  }
  guideHome() { this.open('guide'); }
  chapters() { const w = plain(this.gq || '').split(/\s+/).filter(Boolean), l = guide(fic, this.known()).filter((x) => { const t = plain(x.t + ' ' + x.h.replace(/<[^>]+>/g, ' ')); return w.every((y) => t.includes(y)); }); return l.length ? l.map((x) => `<button class="stage chap" data-act="open:guide:${x.id}"><span>${x.t}</span></button>`).join('') : '<p class="muted">Rien à ce sujet. Essaie un autre mot.</p>'; }
  tabs2(on) { return `<div class="hub two">${[['grimoire', 'Espèces'], ['guide', 'Guide']].map(([k, t]) => `<button class="${on === k ? 'on' : ''}" data-act="open:${k}">${t}</button>`).join('')}</div>`; }
  // ---------- Recherche, filtres et piles de doublons, communs à toutes les listes de dragons ----------
  /** o : options de carte pour un dragon ; `pre` filtre d'avance (règle d'une épreuve). */
  picker(o, pre = null) {
    this.pk = { o, pre }; const f = this.f, many = this.S.dragons.length > 5;
    return `${many ? `<div class="find"><input id="f-q" type="search" autocomplete="off" placeholder="Chercher un nom, un élément, un surnom" aria-label="Chercher un dragon" value="${esc(f.q)}"><div class="fels" style="grid-template-columns:repeat(${this.known().length},1fr)">${this.known().map((e) => `<button class="fe ${f.els.includes(e) ? 'on' : ''}" data-act="fel:${e}" aria-pressed="${f.els.includes(e)}" aria-label="${ELEMENTS[e].name}">${eic(e)}</button>`).join('')}</div><div class="fsel"><select id="f-sort" aria-label="Trier">${Object.entries(SORTS).map(([k, v]) => `<option value="${k}" ${f.sort === k ? 'selected' : ''}>${v}</option>`).join('')}</select><select id="f-ra" aria-label="Filtrer">${['Tous', 'Communs', 'Rares', 'Légendaires', 'Nacrés', 'Protégés'].map((v, i) => `<option value="${i}" ${f.ra === i ? 'selected' : ''}>${v}</option>`).join('')}</select><button class="pile ${f.pile ? 'on' : ''}" data-act="piles" aria-pressed="${f.pile}">Empiler</button></div></div>` : ''}<div id="pk">${this.#listed()}</div>`;
  }
  #listed() {
    const { o, pre } = this.pk, f = this.f, w = plain(f.q).split(/\s+/).filter(Boolean), S = this.S;
    let l = S.dragons.filter((d) => { if (pre && !pre(d) || !f.els.every((e) => d.sp.includes(e)) || (f.ra && (f.ra < 4 ? raOf(d) !== f.ra : f.ra === 4 ? !d.pearl : !d.fav))) return false; const s = SPECIES[d.sp], t = w.length && plain([s.name, d.name || '', TIERS[s.tier], RARE[raOf(d)].name, TRAITS[d.trait].name, d.pearl ? 'nacre' : '', ...s.els.map((e) => ELEMENTS[e].name), ...elemsOf(d.sp).map(elName)].join(' ')); return w.every((x) => t.includes(x)); });
    const P = new Map(l.map((d) => [d, power(d)])), by = { force: (a, b) => P.get(b) - P.get(a), recent: (a, b) => b.id - a.id, niv: (a, b) => b.lv - a.lv || P.get(b) - P.get(a), rare: (a, b) => raOf(b) - raOf(a) || P.get(b) - P.get(a), nom: (a, b) => SPECIES[a.sp].name.localeCompare(SPECIES[b.sp].name, 'fr') || P.get(b) - P.get(a) }[f.sort]; l.sort(by);
    if (!l.length) return '<p class="muted">Aucun dragon ne correspond. Change ta recherche ou tes filtres.</p>';
    const piles = f.pile && S.dragons.length > 5, G2 = new Map(); for (const d of l) { const k = piles ? d.sp : d.id; if (!G2.has(k)) G2.set(k, []); G2.get(k).push(d); }
    const one = (d) => this.card(d, o(d)); let h = '';
    for (const [k, g] of G2) { if (g.length === 1) h += one(g[0]); else if (f.open === k) h += `<button class="unpile" data-act="pileUp:${k}">${SPECIES[k].name}, ${g.length} dragons<b>Replier</b></button>${g.map(one).join('')}<i class="brk"></i>`; else h += this.card(g[0], { ...o(g[0]), act: 'pileUp', id: k, many: g.length, on: g.some((d) => o(d).on), off: g.every((d) => o(d).off) }); }
    return `<p class="muted count">${l.length} dragon${l.length > 1 ? 's' : ''}${piles ? `, ${G2.size} espèce${G2.size > 1 ? 's' : ''}` : ''}</p><div class="grid">${h}</div>`;
  }
  refilter() { const el = $('#pk'); if (!el) return; el.innerHTML = this.#listed(); this.paint(el); }
  fel(e) { const f = this.f, i = f.els.indexOf(e); if (i < 0) f.els.push(e); else f.els.splice(i, 1); for (const b of document.querySelectorAll('.fe')) b.classList.toggle('on', f.els.includes(b.dataset.act.slice(4))); this.refilter(); }
  piles() { this.f.pile = !this.f.pile; this.f.open = null; $('.pile').classList.toggle('on', this.f.pile); this.refilter(); }
  pileUp(k) { this.f.open = this.f.open === k ? null : k; this.refilter(); $('.unpile')?.scrollIntoView({ block: 'center' }); }
  // ---------- Grand tri des doublons ----------
  v_dups() {
    const S = this.S, l = G.dupes(S, this.keep), ids = this.pick ||= new Set(l.map((d) => d.id)), sel = l.filter((d) => ids.has(d.id)), by = {}; for (const d of l) (by[d.sp] ||= []).push(d);
    return { t: 'Trier les doublons', b: `<p class="muted">Le jeu garde toujours tes meilleurs exemplaires, ainsi que les légendaires, les nacrés, les dragons surnommés, équipés, protégés, en escouade ou au perchoir.</p><h3>Combien garder par espèce ?</h3><div class="cats">${[[1, 'Le meilleur'], [2, 'Deux, pour un éveil'], [4, 'Quatre, pour trois éveils']].map(([k, t]) => `<button class="txt ${this.keep === k ? 'on' : ''}" data-act="keepN:${k}">${t}</button>`).join('')}</div>${l.length ? `<h3>À libérer, ${sel.length} sur ${l.length}</h3><p class="muted">Touche un dragon pour le garder.</p><div class="grid">${l.map((d) => this.card(d, { act: 'pickDup', on: ids.has(d.id) })).join('')}</div>` : '<p class="muted">Rien à trier : aucun doublon sans valeur avec ce réglage.</p>'}`,
      f: l.length ? `<button class="btn red big" data-act="freeDups" ${sel.length ? '' : 'disabled'}>Libérer ${sel.length} dragon${sel.length > 1 ? 's' : ''}, +${n(sel.reduce((p, d) => p + 20 * d.lv, 0))} ${I.gem}</button>` : '' };
  }
  keepN(k) { this.keep = +k; this.pick = null; this.draw(); }
  pickDup(id) { id = +id; if (!this.pick.delete(id)) this.pick.add(id); this.draw(); }
  sortDups() { this.pick = null; this.open('dups'); }
  freeDups() {
    const l = G.dupes(this.S, this.keep).filter((d) => this.pick.has(d.id)); if (this.sure !== 'dups') { this.sure = 'dups'; setTimeout(() => { this.sure = null; }, 4500); return this.toast(`Touche encore pour libérer ${l.length} dragon${l.length > 1 ? 's' : ''} pour toujours.`); }
    this.sure = null; const r = G.releaseMany(this.S, l.map((d) => d.id)); this.mix = { a: null, b: null, el: null, n: 0 }; this.pick = null; this.app.sound('coin'); this.app.save(); this.hud(); this.open('dragons'); this.toast(`${r.n} dragon${r.n > 1 ? 's' : ''} libéré${r.n > 1 ? 's' : ''}.`);
  }
  fav(id) { const d = this.D(id); if (d.fav) delete d.fav; else d.fav = true; this.app.save(); this.draw(); this.toast(d.fav ? 'Protégé : il ne sera ni libéré ni sacrifié.' : 'Protection retirée.'); }

  card(d, o = {}) {
    const rest = d.rest > Date.now();
    return `<button class="card c${raOf(d)} ${o.on ? 'on' : ''} ${o.off || (o.rest && rest) ? 'off' : ''}" data-act="${o.act}:${o.id ?? d.id}" aria-pressed="${!!o.on}">${dr(d.sp, 88, 62, { pearl: d.pearl })}<em class="ra${raOf(d)}" title="${RARE[raOf(d)].name}">${'◆'.repeat(raOf(d))}${d.pearl ? '<b>✦</b>' : ''}</em><span>${SPECIES[d.sp].name}</span>${nick(d)}${pips(d.sp)}${o.many ? `<b class="x">×${o.many}</b>` : d.fav ? `<b class="fv">${I.lock}</b>` : ''}<small>${o.rest && rest ? `repos <span data-until="${d.rest}">${fmt(d.rest - Date.now())}</span>` : o.rest && d.lv < ADULT ? `bébé, niv. ${d.lv} sur ${ADULT}` : `niv. ${d.lv}, force ${power(d)}`}</small></button>`;
  }
  sorted() { return [...this.S.dragons].sort((a, b) => power(b) - power(a)); }
  D(id) { return this.S.dragons.find((d) => d.id === +id); }

  v_fusion() {
    const S = this.S, m = this.mix, a = m.a && this.D(m.a), b = m.b && this.D(m.b), now = Date.now(), daily = dailySpecies(), lab = G.lvOf(S, 'creuset');
    if (!a) m.a = null; if (!b) m.b = null;
    const slot = (d, k) => `<button class="slot ${d ? 'on' : ''}" data-act="unslot:${k}">${d ? dr(d.sp, 120, 88, { live: 1, pearl: d.pearl }) + `<span>${SPECIES[d.sp].name}</span>` + nick(d) + `<em class="ra${raOf(d)}">${'◆'.repeat(raOf(d))} ${RARE[raOf(d)].name}</em>` + pips(d.sp) : 'Choisis un dragon'}</button>`;
    let h = `<div class="mixer">${slot(a, 'a')}<div class="plus">+</div>${slot(b, 'b')}</div>`;
    if (S.eggs.length) h += `<div class="eggs">${S.eggs.map((e) => { const ok = e.until <= now; return `<div class="egg"><canvas class="dr" data-k="e" data-sp="${e.d.sp}" data-w="60" data-h="62" ${ok ? 'data-ready="1" data-live="1"' : ''}></canvas>${ok ? `<button class="btn" data-act="hatch:${e.id}">Éclore</button>` : `<span class="num" data-until="${e.until}">${fmt(e.until - now)}</span>`}</div>`; }).join('')}</div>`;
    let f = '';
    if (a && b) {
      const U = key([...SPECIES[a.sp].els, ...SPECIES[b.sp].els]);
      if (!U.includes(m.el)) { m.el = null; m.n = 0; }
      const list = odds(a.sp, b.sp, G.fuseOpts(S, m.el, m.n)), fresh = list.filter((o) => !S.found[o.id]).reduce((p, o) => p + o.p, 0), cross = [];
      for (const x of SPECIES[a.sp].els) for (const y of SPECIES[b.sp].els) { const k = key([x, y]); if (x !== y && !cross.includes(k)) cross.push(k); }
      const ac = accordOf(a.sp, b.sp); if (ac) h += `<div class="accord">${I.star}<p>${S.accords?.[ac] ? `<b>Accord secret</b> : ce couple attire ${S.found[ac] ? SPECIES[ac].name : 'une espèce inconnue'}, et le petit a plus de chances d'être rare.` : '<b>Quelque chose résonne entre ces deux dragons…</b> Fusionne-les pour percer l\'accord.'}</p></div>`;
      if (cross.length) h += `<div class="reacts">${cross.map((k) => `<span class="tag">${pips(k)} ${REACTIONS[k].name}</span>`).join('')}</div>`;
      h += `<div class="row sp"><h3>Ce que le creuset peut donner</h3><span class="tag">${pct(fresh)} d'inédit</span></div><div class="odds">${list.slice(0, 9).map((o) => { const k = S.found[o.id]; return `<div class="odd">${dr(o.id, 46, 36, { dark: !k })}<div>${k ? SPECIES[o.id].name : 'Espèce inconnue'} ${k ? pips(o.id) : raw(o.id)}${o.id === daily ? ' <span class="tag" style="background:var(--sun);color:#3a2208">du jour</span>' : ''}<div class="bar"><i style="width:${o.p * 100}%"></i></div></div><span class="num">${pct(o.p)}</span></div>`; }).join('')}</div>${list.length > 9 ? `<p class="muted">Et ${list.length - 9} autres issues plus rares.</p>` : ''}`;
      if (!S.seen?.rarete) { const ra = rarity(a, b, G.fuseOpts(S, m.el, m.n)); h += `<div><h3>Rareté du petit</h3><div class="rares">${[1, 2, 3].map((k) => `<div class="r${k}"><b>${'◆'.repeat(k)} ${RARE[k].name}</b><span class="num">${(ra[k - 1] * 100).toFixed(1).replace('.', ',').replace(',0', '')} %</span></div>`).join('')}</div>${this.tip('rarete', 'La rareté fixe l\'attaque maximale. Des parents rares et un meilleur creuset aident. Ces chances sont ensuite dans le guide, page « Rareté ».')}</div>`; }
      const max = Math.min(3, lab);
      if (U.length > 1) h += `<div><h3>Catalyseur ${ask('fusion')}</h3>${this.tip('cata', `Verse une essence pour attirer les espèces qui la portent : ${G.CAT_COST} par dose. Touche encore pour ajouter une dose.`)}</div><div class="cats">${[...U].map((e) => `<button class="${m.el === e ? 'on' : ''}" data-act="cat:${e}">${eic(e)}${ELEMENTS[e].name}${m.el === e ? ` ×${m.n}` : ''}</button>`).join('')}</div>`;
      if (S.pity) h += `<p class="muted">Instinct ${S.pity} : après ${S.pity} fusion${S.pity > 1 ? 's' : ''} sans découverte, l'inédit devient plus probable.</p>`;
      const why = G.fuseBlock(S, a, b) || (m.n && S.ess[m.el] < m.n * G.CAT_COST ? `Pas assez d'essence de ${ELEMENTS[m.el].name}.` : '');
      const baby = [a, b].find((d) => d.lv < ADULT);
      f = baby ? `<span class="why">${why}</span><button class="btn big" data-act="open:dragon:${baby.id}">Faire grandir ${SPECIES[baby.sp].name}</button>` : `${why ? `<span class="why">${why}</span>` : ''}<button class="btn red big" data-act="fuse" ${why ? 'disabled' : ''}>Fusionner, ${G.fuseCost(a, b)} ${I.gem}</button>`;
    } else h += `<p class="muted">Réunis deux dragons : leurs essences se combinent et leurs gènes se transmettent. Les parents ne disparaissent pas, ils se reposent. Mélange du jour, deux fois plus probable : <b>${S.found[daily] ? SPECIES[daily].name : 'espèce inconnue'}</b> ${raw(daily)}</p>`;
    h += `<h3>Tes dragons (${S.dragons.length + S.eggs.length} sur ${G.housing(S)} places)</h3>${this.picker((d) => ({ act: 'slot', on: d.id === m.a || d.id === m.b, rest: 1 }))}`;
    const pot = S.buildings.find((x) => x.type === 'creuset'); if (pot) h += `<div class="row"><button class="btn alt" data-act="open:building:${pot.id}">Améliorer ou déplacer le creuset</button></div>`;
    return { t: 'Le creuset', b: h, f };
  }
  slot(id) { const m = this.mix; id = +id; if (m.a === id) m.a = null; else if (m.b === id) m.b = null; else if (!m.a) m.a = id; else m.b = id; this.draw(); if (m.a && m.b) $('#panel .body').scrollTop = 0; }
  unslot(k) { this.mix[k] = null; this.draw(); }
  cat(e) { const m = this.mix, max = Math.min(3, G.lvOf(this.S, 'creuset')); if (m.el !== e) { m.el = e; m.n = 1; } else if (++m.n > max) { m.el = null; m.n = 0; } this.draw(); }
  fuse() {
    const S = this.S, a = this.D(this.mix.a), b = this.D(this.mix.b), r = G.fuse(S, a, b, this.mix.el, this.mix.n);
    if (r.err) return this.no(r.err);
    this.app.save(); this.app.sound('fuse'); navigator.vibrate?.(60); this.mix.el = null; this.mix.n = 0; this.fuseShow(a, b, r.egg); if (r.tuned) this.toast(`Accord secret percé ! +${n(G.ACCORD_GAIN * SPECIES[r.tuned].tier)} éclats`);
  }
  fuseShow(a, b, egg) {
    const o = $('#overlay'); o.hidden = false; this.skippable = false; const w = Math.min(480, innerWidth - 40), h = Math.min(400, innerHeight - 190);
    o.innerHTML = `<div class="in"><canvas style="width:${w}px;height:${h}px"></canvas><div class="fin" style="min-height:120px"></div></div>`;
    const c = o.querySelector('canvas'), x = c.getContext('2d'); c.width = w * 2; c.height = h * 2;
    const T = calm ? .3 : 2.3, t0 = performance.now(), ea = SPECIES[a.sp].els, eb = SPECIES[b.sp].els; let fin = false;
    const loop = () => {
      if (!c.isConnected) return; const t = (performance.now() - t0) / 1e3, u = Math.min(1, t / T); x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, w, h);
      const gl = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * .5); gl.addColorStop(0, `rgba(255,190,90,${.15 + u * .5})`); gl.addColorStop(1, 'rgba(255,190,90,0)'); x.fillStyle = gl; x.fillRect(0, 0, w, h);
      if (u < 1) {
        for (const [d, sgn] of [[a, -1], [b, 1]]) { x.save(); x.globalAlpha = Math.max(0, 1 - u * 1.5); x.translate(w / 2 + sgn * w * .27 * (1 - u * u), h * .78 + Math.sin(t * 5 + sgn) * 6); x.scale(-sgn * w / 340, w / 340); drawDragon(x, d.sp, t * 2, { fly: true, pearl: d.pearl }); x.restore(); }
        for (let i = 0; i < 90; i++) { const L = i % 2 ? ea : eb, E = ELEMENTS[L[(i >> 1) % L.length]], ph = i * 2.4 + t * (3 + u * 9), R = w * .42 * (1 - u) ** .8 * (.5 + (i % 7) / 12) + 5; x.fillStyle = i % 3 ? E.c : E.l; x.globalAlpha = Math.min(1, u * 3); x.beginPath(); x.arc(w / 2 + Math.cos(ph) * R, h / 2 + Math.sin(ph) * R * .7, 3 + (i % 4) * 1.6, 0, 7); x.fill(); } x.globalAlpha = 1;
      } else {
        const p = Math.min(1, (t - T) * 3); x.save(); x.translate(w / 2, h * .8); x.scale(3.4 * p * h / 400, 3.4 * p * h / 400); drawEgg(x, egg.d.sp, t); x.restore();
        const fl = Math.max(0, 1 - (t - T) * 2.5); if (fl && !calm) { x.fillStyle = `rgba(255,255,255,${fl * .8})`; x.fillRect(0, 0, w, h); }
        if (!fin) { fin = true; this.skippable = true; o.querySelector('.fin').innerHTML = `<h2>Un œuf !</h2><p class="muted" style="margin:8px 0 14px">Il mûrit au couvoir pendant ${fmt(egg.total)}. Sa coquille donne déjà des indices.</p><button class="btn" data-act="closeOverlay">Au couvoir</button>`; }
      }
      requestAnimationFrame(loop);
    }; loop();
  }
  closeOverlay() { $('#overlay').hidden = true; $('#overlay').innerHTML = ''; if (this.view) this.draw(true); }
  hatch(id) {
    const r = G.hatch(this.S, +id); if (r.err) return this.no(r.err); this.app.save(); this.app.sound('hatch'); navigator.vibrate?.([30, 40, 80]);
    const d = r.d, s = SPECIES[d.sp], o = $('#overlay'); o.hidden = false; this.skippable = true;
    o.innerHTML = `<div class="in">${dr(d.sp, Math.min(360, innerWidth - 40), 260, { live: 1, pearl: d.pearl })}${d.pearl ? '<p class="nacre">✦ Robe nacrée ✦</p>' : ''}<h2>${s.name}</h2><div class="row" style="justify-content:center">${r.isNew ? `<span class="tag" style="background:var(--sun);color:#3a2208">Nouvelle espèce, +${80 * s.tier ** 2} éclats</span>` : ''}${r.daily ? '<span class="tag" style="background:var(--sun);color:#3a2208">Mélange du jour, +400 éclats</span>' : ''}${rar(d)}${nac(d)}<span class="tag">${TIERS[s.tier]} ${pips(d.sp)}</span><span class="tag">${TRAITS[d.trait].name}</span></div><p class="muted">${s.txt}</p>${genes(d)}<div class="row" style="justify-content:center"><button class="btn alt" data-act="closeOverlay">Fermer</button><button class="btn" data-act="mixWith:${d.id}">Fusionner avec lui</button></div></div>`;
    this.paint(o); this.hud();
  }
  mixWith(id) { this.mix = { a: +id, b: null, el: null, n: 0 }; $('#overlay').hidden = true; this.open('fusion'); }

  v_dragons() { return { t: 'Tes dragons', b: `<p class="muted">${this.S.dragons.length} dragons pour ${G.housing(this.S)} places. Chacun produit les essences qu'il porte.</p>${G.dupes(this.S, 1).length ? '<div><button class="btn alt" data-act="sortDups">Trier les doublons</button></div>' : ''}${this.picker(() => ({ act: 'open:dragon' }))}` }; }
  v_dragon(id) {
    const d = this.D(id); if (!d) return null; const s = SPECIES[d.sp], st = stats(d), c = G.feedCost(d), full = d.lv >= levelCap(d), rk = d.rk || 0, w = G.wakeCost(d), no = G.wakeBlock(this.S, d);
    return { t: s.name, b: `<div class="hero">${dr(d.sp, 280, 200, { live: 1, lv: d.lv, pearl: d.pearl })}</div>${d.name ? `<p class="big">${nick(d)}</p>` : ''}<p>${s.txt}</p><div class="reacts">${elem(d.sp)}<span class="tag">${TIERS[s.tier]}</span><span class="tag">Niveau ${d.lv} sur ${levelCap(d)}</span>${d.lv < ADULT ? `<span class="tag">Bébé, adulte au niveau ${ADULT}</span>` : ''}${rk ? `<span class="tag gold">Éveil ${rk}</span>` : ''}${rar(d)}${nac(d)}<span class="tag">Vie ${st.hp}</span><span class="tag">Attaque ${st.dmg}</span></div>
      ${made(d.sp)}<h3>Surnom</h3><div class="duo"><input id="d-name" maxlength="14" autocomplete="off" placeholder="Donne-lui un surnom" aria-label="Surnom de ce dragon" value="${esc(d.name || '')}"><button class="btn" data-act="nick:${d.id}">Valider</button></div>
      <h3>Attaque maximale ${ask('rarete')}</h3><div class="rares">${[1, 2, 3].map((k) => `<div class="r${k} ${raOf(d) === k ? 'on' : 'off'}"><b>${'◆'.repeat(k)} ${RARE[k].name}</b><span class="num">${n(maxAtk(d, k))}</span></div>`).join('')}</div>${this.tip('atk', `Au dernier niveau, tous ses éveils faits et sans relique. Pour dépasser le plafond d'un dragon, il faut la même espèce en plus rare.`)}
      <p><b>${TRAITS[d.trait].name}</b> : ${TRAITS[d.trait].txt.toLowerCase()}. En raid, il vise ${PREFS[st.pref]}.</p><h3>Gènes ${ask('genes')}</h3>${genes(d)}
      <p class="role">${role(d.sp)}</p>${this.accord(d.sp)}${s.tier > 1 ? `<h3>Réactions en combat ${ask('reactions')}</h3><div>${reactionsOf(d.sp).slice(0, s.tier === 4 ? 15 : 3).map((r) => `<p><b>${REACTIONS[r].name}</b> : <span class="muted">${REACTIONS[r].txt}</span></p>`).join('')}</div>` : '<p class="muted">Un pur marque sa cible de son essence. Une autre essence par-dessus déclenche la réaction.</p>'}
      <h3>Relique</h3>${d.relic ? relic(d.relic, `<button class="btn alt" data-act="bare:${d.id}">Retirer</button>`) : `<button class="btn alt" data-act="open:relics:${d.id}">Équiper une relique (${this.S.relics.length})</button>`}
      ${rk < maxRank(d) ? `<h3>Éveil ${ask('niveaux')}</h3>${this.tip('eveil', 'Un jumeau de la même espèce se fond en lui : +15 % de vie et d\'attaque, 5 niveaux de plus, et le meilleur des deux.')}<p class="muted">Coût : ${n(w.e)} éclats et ${w.s} de chaque essence.${no ? ` ${no}` : ''}</p><button class="btn red" data-act="wake:${d.id}" ${no ? 'disabled' : ''}>Éveiller</button>` : ''}
      <div class="row"><button class="btn alt" data-act="mixWith:${d.id}">Au creuset</button><button class="btn alt" data-act="fav:${d.id}">${I.lock}${d.fav ? 'Retirer le cadenas' : 'Protéger'}</button><button class="btn alt" data-act="release:${d.id}">Libérer contre des essences</button></div>`,
      f: `<button class="btn big" data-act="feed:${d.id}" ${full ? 'disabled' : ''}>${full ? (rk < maxRank(d) ? 'Niveau maximal : éveille-le' : 'Niveau maximal') : `<span>Nourrir : ${n(c.e)} ${I.gem} et ${c.s} de chaque ${s.tier < 4 ? raw(d.sp) : 'essence'}</span>`}</button>` };
  }
  nick(id) { const v = cleanNick($('#d-name')?.value); if (v === null) return this.no('14 caractères au plus : lettres, chiffres, espaces, tirets.'); const d = this.D(id); if (v) d.name = v; else delete d.name; this.app.save(); document.activeElement?.blur(); this.draw(); this.toast(v ? `Ton ${SPECIES[d.sp].name} s'appelle maintenant ${v}.` : 'Surnom retiré.'); }
  feed(id) { const d = this.D(id), r = G.feed(this.S, d); if (r.err) return this.no(r.err); this.app.sound('coin'); if (d.lv === ADULT) { this.toast(`${d.name || SPECIES[d.sp].name} est adulte : il peut maintenant avoir des petits.`); this.app.sound('hatch'); } this.app.save(); this.draw(); this.hud(); }
  wake(id) {
    const d = this.D(id), t = G.twin(this.S, d);
    if (this.sure !== 'w' + id) { this.sure = 'w' + id; setTimeout(() => { this.sure = null; }, 4500); return this.toast(`Touche encore : ton autre ${SPECIES[d.sp].name}${t ? ` de niveau ${t.lv}` : ''} disparaîtra.`); }
    this.sure = null; const r = G.wake(this.S, d); if (r.err) return this.no(r.err); this.app.sound('hatch'); this.app.save(); this.hud(); this.draw(true); this.toast(`${SPECIES[d.sp].name} s'éveille : niveau ${levelCap(d)} accessible.`);
  }
  // ---------- Reliques ----------
  v_relics(id) {
    const S = this.S, d = id && this.D(id), l = [...S.relics].sort((a, b) => b.r - a.r || a.k.localeCompare(b.k)), f = G.forgeable(S);
    return { t: d ? `Relique pour ${SPECIES[d.sp].name}` : `Reliques, ${l.length} sur ${G.RELIC_MAX}`, b: `${this.tip('rel', 'Une relique par dragon. On en trouve en raid, surtout sur les boss, et dans les missions de la semaine. Trois identiques en forgent une plus rare.')}${f.length ? `<h3>Forge</h3>${f.map((x) => relic(x, `<button class="btn" data-act="forge:${x.k}:${x.r}">Forger</button>`, x.n)).join('')}` : ''}<h3>${d ? 'Choisis' : 'Coffret'} ${ask('reliques')}</h3>${l.length ? l.map((x) => relic(x, d ? `<button class="btn" data-act="wear:${d.id}:${x.id}">Équiper</button>` : '')).join('') : '<p class="muted">Aucune relique pour l\'instant. Remporte le raid 4 et les suivants pour en trouver.</p>'}${!d && l.length ? '<p class="muted">Pour l\'équiper, ouvre la fiche d\'un dragon.</p>' : ''}` };
  }
  wear(id, r) { const x = G.equip(this.S, this.D(id), +r); if (x.err) return this.no(x.err); this.app.sound('build'); this.app.save(); this.open('dragon', id); }
  bare(id) { G.unequip(this.S, this.D(id)); this.app.save(); this.draw(); }
  forge(k, r) { const x = G.forge(this.S, k, +r); if (x.err) return this.no(x.err); this.app.sound('fuse'); this.app.save(); this.draw(); this.toast(`Relique ${RARITY[x.x.r].toLowerCase()} forgée : ${RELICS[k].name}.`); }
  // ---------- Missions et exploits ----------
  v_goals() {
    const S = this.S, M = rollMissions(S), row = (t, a, b, act, gift) => `<div class="stage goal"><span class="disp">${t}<br><small>${n(Math.min(a, b))} sur ${n(b)}, ${gift}</small><span class="bar"><i style="width:${Math.min(100, a / b * 100)}%"></i></span></span>${act}</div>`;
    const mis = (w) => { const g = G.missionGain(S, w); return M[w ? 'week' : 'day'].l.map((m, i) => { const p = progress(S, m); return row(missionText(m, w), p, m.goal, m.done ? '<span class="tag">Fait</span>' : `<button class="btn" data-act="mission:${w ? 1 : 0}:${i}" ${p < m.goal ? 'disabled' : ''}>Récupérer</button>`, `${n(g.e)} éclats${w ? ' et une relique' : ''}`); }).join(''); };
    return { t: 'Missions', b: `<h3>Du jour</h3>${mis(false)}<h3>De la semaine</h3>${mis(true)}<h3>Exploits</h3>${FEATS.map(([c, name, what, goals]) => { const k = S.feat[c] || 0, v = S.stat[c] || 0; return k > 2 ? row(`${name} III`, 1, 1, '<span class="tag gold">Complet</span>', what) : row(`${name} ${'III'.slice(0, k + 1)}`, v, goals[k], `<button class="btn" data-act="feat:${c}" ${v < goals[k] ? 'disabled' : ''}>Récupérer</button>`, `${what} : ${n(G.featGain(k))} éclats et une relique`); }).join('')}` };
  }
  got(r) { if (!r) return; this.app.sound('coin'); this.app.save(); this.draw(); this.hud(); this.toast(`+${n(r.e)} éclats${r.relic ? `, relique ${RARITY[r.relic.r].toLowerCase()} : ${RELICS[r.relic.k].name}` : ''}`); }
  mission(w, i) { this.got(G.claimMission(this.S, w === '1', +i)); }
  feat(c) { this.got(G.claimFeat(this.S, c)); }
  // ---------- Apparence ----------
  v_skin() {
    const S = this.S, K = S.skin, pick = (k, v, on, html, off) => `<button class="card ${on ? 'on' : ''} ${off ? 'off' : ''}" data-act="dress:${k}:${v}" aria-pressed="${on}" ${off ? 'disabled' : ''}>${html}</button>`;
    return { t: 'Apparence', b: `<p class="muted">Ta caldeira et ta bannière, telles que les voient ceux qui t'attaquent. Aucun effet sur les combats.</p><div class="hero"><canvas class="dr" data-k="f" data-w="150" data-h="170" data-live="1"></canvas></div>
      <h3>Décor</h3><div class="grid two">${Object.entries(THEMES).map(([id, name]) => { const ok = themeOpen(S, id), P = DECOR[id]; return pick('th', id, K.th === id, `<span class="swatch" style="background:linear-gradient(transparent 60%,${P.tile} 61%,${P.tile} 82%,${P.deep} 83%),url(img/h_${P.pano}.webp) center 60%/cover;background-blend-mode:normal,multiply;background-color:${P.tint}"></span><span>${name}</span>${ok ? '' : `<small>Vaincs ${BIOMES[id].boss[0]}</small>`}`, !ok); }).join('')}</div>
      <h3>Tissu</h3><div class="cats">${this.known().map((e) => `<button class="${K.c === e ? 'on' : ''}" data-act="dress:c:${e}">${eic(e)}${ELEMENTS[e].name}</button>`).join('')}</div><h3>Emblème</h3><div class="cats">${this.known().map((e) => `<button class="${K.e === e ? 'on' : ''}" data-act="dress:e:${e}">${eic(e)}${ELEMENTS[e].name}</button>`).join('')}</div>
      <h3>Découpe</h3><div class="cats">${BANNERS.map((b) => `<button class="${K.f === b ? 'on' : ''}" data-act="dress:f:${b}" style="padding:6px 16px">${{ pointe: 'En pointe', fendue: 'Fendue', droite: 'Droite' }[b]}</button>`).join('')}</div>` };
  }
  dress(k, v) { if (k === 'th' && !themeOpen(this.S, v)) return; this.S.skin = { ...this.S.skin, [k]: v }; this.app.save(); this.draw(); }
  release(id) {
    if (this.sure !== id) { this.sure = id; setTimeout(() => { this.sure = null; }, 3500); return this.toast('Touche encore pour le libérer définitivement.'); }
    const r = G.release(this.S, this.D(id)); if (r.err) return this.no(r.err); this.app.save(); this.open('dragons');
  }

  /** Accord secret d'une espèce : trouvé, il s'affiche en entier ; sinon, un indice. */
  accord(id) {
    const A = ACCORDS[id], S = this.S; if (!A) return ''; const got = S.accords?.[id], one = (i) => `<span class="tag">${pips(i)} ${S.found[i] ? SPECIES[i].name : elemsOf(i).map(elName).join(' et ')}</span>`;
    const hint = id === ORIGIN ? 'Le premier dragon n\'était pas le premier. Unis-le à ce qui éteint le jour.' : RIDDLES[id] ? RIDDLES[id] : id === PRISM ? 'Deux trinités qui n\'ont rien en commun. L\'une est tombée du ciel, l\'autre dort sous le lichen.' : `L'un est de ${elName(A[0])}. L'autre est aussi un alliage, à toi de le trouver.`;
    return `<h3>Accord secret</h3>${got ? `<div class="reacts">${one(A[0])}<b>+</b>${one(A[1])}</div><p class="muted">Ce couple triple ses chances et donne plus de petits rares.</p>` : `<p class="riddle">${hint}</p>`}`;
  }
  page() {
    const S = this.S, P = G.nextPage(S), k = G.discovered(S), ac = Object.keys(S.accords || {}).length, prize = P && [`${n(P.e)} éclats`, P.s && `${P.s} de chaque essence`, P.relic && `une relique ${RARITY[P.relic].toLowerCase()}`, P.egg && `un œuf ${P.pearl ? 'nacré' : RARE[P.ra].name.toLowerCase()} ${S.found[P.egg] ? `de ${SPECIES[P.egg].name}` : 'mystère'}`].filter(Boolean).join(', ');
    return `<div class="page"><div class="row sp"><b>${k} espèces sur ${SPECIES_IDS.length}</b><span class="tag">${I.star}${ac} accord${ac > 1 ? 's' : ''} sur ${Object.keys(ACCORDS).length}</span></div>${P ? `<div class="bar"><i style="width:${Math.min(100, k / P.n * 100)}%"></i></div><p>Palier ${P.n} : ${prize}.</p>${k >= P.n ? '<button class="btn red" data-act="turnPage">Récupérer</button>' : ''}` : '<p>Grimoire complet. Il ne te manque plus rien, sauf peut-être les robes nacrées.</p>'}</div>`;
  }
  turnPage() { const r = G.claimPage(this.S); if (r.err) return this.no(r.err); this.app.save(); this.app.sound('win'); this.hud(); this.draw(); this.toast(r.gift ? 'Un œuf offert t\'attend au couvoir.' : r.relic ? `Relique trouvée : ${RELICS[r.relic.k].name}.` : `+${n(r.P.e)} éclats`); }
  v_grimoire() {
    const S = this.S, sec = [1, 2, 3, 4].map((T) => { const ids = SPECIES_IDS.filter((i) => SPECIES[i].tier === T); return `<div class="row sp"><h3>${['', 'Purs', 'Alliages', 'Trinités', 'Légendes'][T]}</h3><span class="muted">${ids.filter((i) => S.found[i]).length} sur ${ids.length}</span></div><div class="grid">${ids.map((i) => `<button class="card" data-act="open:species:${i}">${S.nacre?.[i] || S.accords?.[i] ? `<em>${S.accords?.[i] ? '<b class="ac">★</b>' : ''}${S.nacre?.[i] ? '<b>✦</b>' : ''}</em>` : ''}${dr(i, 88, 62, { dark: !S.found[i], pearl: S.nacre?.[i] })}<span>${S.found[i] ? SPECIES[i].name : i === ORIGIN ? '???' : 'Inconnu'}</span>${S.found[i] ? pips(i) : i === ORIGIN ? '' : this.veil(i)}</button>`).join('')}</div>`; }).join('');
    return { t: 'Grimoire', b: `${this.tabs2('grimoire')}${this.page()}${this.tip('accords', 'Certains couples de dragons ont un accord secret. Touche une espèce pour lire son indice, puis cherche le bon mélange au creuset.')}${sec}` };
  }
  v_species(id) {
    const s = SPECIES[id], S = this.S, ok = S.found[id], best = [];
    const own = [...new Set(S.dragons.map((d) => d.sp))];
    own.forEach((a, i) => own.slice(i).forEach((b) => { if (a === b && S.dragons.filter((d) => d.sp === a).length < 2) return; const o = odds(a, b, G.fuseOpts(S, null, 0)).find((x) => x.id === id); if (o) best.push([a, b, o.p]); })); best.sort((x, y) => y[2] - x[2]);
    const src = id.length === 1 && STAGES.findIndex((x) => x.gift === id);
    return { t: ok ? s.name : 'Espèce inconnue', b: `<div class="hero">${dr(id, 280, 200, { dark: !ok, live: 1 })}</div><div class="reacts">${ok ? elem(id) : id === ORIGIN ? '' : this.veil(id)}<span class="tag">${id === ORIGIN ? 'Espèce secrète' : TIERS[s.tier]}</span></div>${ok ? made(id) : ''}<p>${ok ? s.txt : id === ORIGIN ? 'Aucun livre n\'en parle. Une page a été arrachée ici.' : SPECIES[id].tier === 4 ? 'Un prisme naît de deux dragons qui, à eux deux, réunissent ces six essences.' : 'Réunis ces essences au creuset pour le faire naître.'}</p>${this.accord(id)}<h3>Tes meilleurs couples</h3>${best.length ? best.slice(0, 4).map(([a, b, p]) => `<button class="stage" style="grid-template-columns:62px 62px minmax(0,1fr)" data-act="pairUp:${a}:${b}">${dr(a, 62, 46)}${dr(b, 62, 46)}<span>${SPECIES[a].name} + ${SPECIES[b].name}<br><small>${pct(p)} de chances</small></span></button>`).join('') : `<p class="muted">${src >= 0 && src !== false ? `Son œuf se gagne au raid ${src + 1}, ${STAGES[src].name}.` : 'Il te manque une essence. Les raids en offrent de nouvelles.'}</p>`}`, f: `<button class="btn alt" data-act="open:grimoire">Retour au grimoire</button>` };
  }
  pairUp(a, b) { const x = this.S.dragons.filter((d) => d.sp === a).sort((p, q) => p.rest - q.rest)[0], y = this.S.dragons.filter((d) => d.sp === b && d !== x).sort((p, q) => p.rest - q.rest)[0]; this.mix = { a: x.id, b: y.id, el: null, n: 0 }; this.open('fusion'); }

  v_build() {
    const S = this.S;
    return { t: 'Bâtir', b: `<p class="muted">Maçons libres : ${G.BUILDERS - G.busy(S)} sur ${G.BUILDERS}. Le Cœur de caldeira débloque davantage de bâtiments.</p>` + ['nid', 'puits', 'perchoir', 'obelisque', 'coffre'].map((t) => { const c = G.count(S, t), m = G.maxCount(S, t), cost = G.upCost(t, 0); return `<div class="line"><canvas class="dr" data-k="b" data-sp="${t}" data-w="78" data-h="76"></canvas><div><b class="n">${BUILDINGS[t].name}, ${c} sur ${m}</b><p>${BUILDINGS[t].txt}</p></div><button class="btn" data-act="place:${t}" ${c >= m || S.eclats < cost || G.busy(S) >= G.BUILDERS ? 'disabled' : ''}>${n(cost)} ${I.gem}</button></div>`; }).join('') + this.wallLine() };
  }
  wallLine() {
    const S = this.S, W = S.wall, B = BUILDINGS.rempart, low = G.lvOf(S, 'coeur') < 2, cost = G.upCost('rempart', 0);
    return `<div class="line"><canvas class="dr" data-k="b" data-sp="rempart" data-lv="${W?.lv || 1}" data-w="78" data-h="76"></canvas><div><b class="n">${B.name}${W ? `, niveau ${W.lv}` : ''}</b><p>${low ? 'Se débloque avec le Cœur au niveau 2. ' : ''}${B.txt}</p></div>${W ? '<button class="btn" data-act="open:wall">Voir</button>' : `<button class="btn" data-act="raise" ${low || S.eclats < cost || G.busy(S) >= G.BUILDERS ? 'disabled' : ''}>${n(cost)} ${I.gem}</button>`}</div>`;
  }
  place(t) { this.close(); this.app.place = { type: t }; this.toast('Touche une case verte pour bâtir.'); this.hud(); }
  move(id) { this.close(); this.app.place = { id: +id }; this.toast('Touche la case de destination.'); this.hud(); }

  v_building(id) {
    const S = this.S, b = S.buildings.find((x) => x.id === +id); if (!b) return null; const B = BUILDINGS[b.type], why = G.upgradeBlock(S, b);
    let x = '';
    if (b.type === 'puits') x = `<p>Production : ${n(G.wellRate(b))} éclats par minute. En réserve : ${n(b.pend)} sur ${n(G.wellCap(b))}.</p>`;
    if (b.type === 'coffre') x = `<p>En réserve : ${n(S.eclats)} éclats sur ${n(G.capE(S))}, et jusqu'à ${n(G.capS(S))} de chaque essence. La réserve grandit aussi avec le Cœur.</p>`;
    if (b.type === 'nid') { const N = G.nests(S).find((o) => o.b.id === b.id), g = G.guards(S); x = `<div class="row sp"><h3>Autour du feu</h3><span class="tag">${N.list.length} sur ${N.cap} places</span></div>${N.list.length ? `<div class="grid">${N.list.map((d) => this.card(this.D(d.id), { act: 'open:dragon', off: g.has(d.id) })).join('')}</div>` : '<p class="muted">Ce nid est vide : tes prochains dragons s\'y installeront.</p>'}<p class="muted">${S.dragons.length} dragons pour ${G.housing(S)} places en tout.${N.list.some((d) => d.away) ? ' Les dragons grisés gardent un perchoir.' : ''}</p>`; }
    if (b.type === 'coeur') x = `<p>Escouade de raid : ${G.teamSize(S)} dragons.</p>`;
    if (b.type === 'creuset' || b.type === 'couvoir') x = '<div><button class="btn red" data-act="open:fusion">Ouvrir le creuset</button></div>';
    if (b.type === 'perchoir') x = `<h3>Gardien</h3><p class="muted">Ses essences et ses réactions deviennent celles de la tour. Un gardien ne part pas en raid. Touche-le pour le retirer.</p>${this.picker((d) => ({ act: `guard:${b.id}`, on: b.guard === d.id, off: b.guard !== d.id && G.guards(S).has(d.id) }))}`;
    return { t: `${B.name}, niveau ${b.lv}`, b: `<div class="hero"><canvas class="dr" data-k="b" data-sp="${b.type}" data-lv="${b.lv}" data-id="${b.id}" data-w="240" data-h="190" data-live="1"></canvas></div><p>${B.txt}</p>${x}${this.looks(b.type, b.lv)}<div class="row"><button class="btn alt" data-act="move:${b.id}">Déplacer</button></div>`,
      f: this.works(b, why, `up:${b.id}`) };
  }
  v_obstacle(id) {
    const S = this.S, o = S.obst.find((x) => x.id === +id); if (!o) return null; const O = OBSTACLES[o.type], d = G.helper(S, o), why = G.clearBlock(S, o), known = this.known().includes(O.el);
    return { t: O.name, b: `<div class="hero"><canvas class="dr" data-k="b" data-sp="${o.type}" data-w="240" data-h="190"></canvas></div><p>${O.txt}</p><div class="reacts"><span class="tag">+${O.ess} essences</span>${O.relic ? '<span class="tag gold">Une relique</span>' : ''}<span class="tag">Une case libre</span></div><p class="muted">${d ? `${d.name ? esc(d.name) : SPECIES[d.sp].name} ${O.how} : moitié prix.` : known ? `Un dragon adulte de ${ELEMENTS[O.el].name} t'aiderait, pour moitié prix.` : 'Un jour, un de tes dragons saura t\'aider.'} Tu recevras l'essence qui te manque le plus.</p>`,
      f: o.until ? `<span>Travaux : <b data-until="${o.until}">${fmt(o.until - Date.now())}</b></span>` : `${why ? `<span class="why">${why}</span>` : ''}<button class="btn big" data-act="clear:${o.id}" ${why ? 'disabled' : ''}>Dégager : ${n(G.clearCost(S, o))} ${I.gem}, ${fmt(O.time * 1e3)}</button>` };
  }
  clear(id) { const r = G.clear(this.S, this.S.obst.find((x) => x.id === +id)); if (r.err) return this.no(r.err); this.app.sound('build'); this.app.save(); this.close(); this.hud(); }
  cleared(r) { this.hud(); return `Case libre : +${r.n} ${ELEMENTS[r.el].name}${r.relic ? ` et une relique, ${RELICS[r.relic.k].name}` : ''}.`; }
  up(id) { const r = G.upgrade(this.S, this.S.buildings.find((b) => b.id === +id)); if (r.err) return this.no(r.err); this.app.sound('build'); this.app.save(); this.close(); this.hud(); }
  guard(bid, id) { const b = this.S.buildings.find((x) => x.id === +bid); const r = G.setGuard(this.S, b, b.guard === +id ? null : +id); if (r.err) return this.no(r.err); this.app.save(); this.draw(); this.hud(); }

  // ---------- Raids ----------
  team() {
    const S = this.S, g = G.guards(S), ok = this.sorted().filter((d) => !g.has(d.id)); const one = (l) => oneLegend(l.map((x) => this.D(x))).map((d) => d.id).slice(0, G.teamSize(S)); let t = one(S.team.filter((id) => ok.some((d) => d.id === id)));
    if (!t.length) t = one(ok.map((d) => d.id)); S.team = t; return t.map((id) => this.D(id));
  }
  v_raid(ch) {
    const S = this.S, team = this.team(), g = G.guards(S), wait = S.nextInc > Date.now(), next = S.stars.findIndex((x) => !x), lvl = S.held;
    const c = ch === undefined ? (next < 0 ? 5 : Math.floor(next / 10)) : +ch, id = BIOME_IDS[c], Z = BIOMES[id];
    const open = (i) => G.raidOpen(S, i);
    const st = STAGES.slice(c * 10, c * 10 + 10).map((s, k) => { const i = c * 10 + k, lock = !open(i), r = reward(i); return `<button class="stage ${i === next ? 'next' : ''} ${s.boss ? 'boss' : s.rule ? 'uniq' : ''}" data-act="${s.rule ? `open:trial:c${i}` : `raid:${i}`}" ${lock ? 'disabled' : ''}><span class="no">${i + 1}</span><span>${s.name}<br><small>${lock ? 'Gagne le raid précédent' : `${s.rule ? `<b class="sp">${this.tagOf(s.rule)}</b> ` : ''}${s.boss ? `Boss : ${s.boss[0]}, ` : ''}${PLANS[planOf(i)] ? PLANS[planOf(i)].name + ', ' : ''}${n(r.e)} éclats${s.gift && !S.stars[i] ? `, œuf ${ELEMENTS[s.gift].name}` : ''}${s.boss && !S.stars[i] ? ', relique et décor' : ''}`}</small></span>${stars(S.stars[i])}</button>`; }).join('');
    const rift = next < 0, deep = RAIDS + S.rift, F = rift && BIOMES[biomeOf(deep)];
    return { t: 'Campagne', b: `${this.hub('raid')}<button class="btn red big" data-act="pvp">${I.raid}Attaquer de vrais joueurs</button>
      ${rift ? `<button class="stage next" data-act="raid:${deep}"><span class="no">∞</span><span>La Faille, profondeur ${S.rift + 1}<br><small>${F.name} : ${ELEMENTS[F.up].name} avantagée, ${ELEMENTS[F.down].name} affaiblie. ${n(reward(deep).e)} éclats</small></span></button>` : ''}
      <div class="tabs">${BIOME_IDS.map((b, i) => `<button class="${i === c ? 'on' : ''}" data-act="open:raid:${i}" ${open(i * 10) ? '' : 'disabled'} aria-label="${BIOMES[b].name}" title="${BIOMES[b].name}">${['I', 'II', 'III', 'IV', 'V', 'VI'][i]}</button>`).join('')}</div>
      <div><h3>${Z.name}</h3><p class="row biome"><span>${eic(Z.up)} ${ELEMENTS[Z.up].name} : +20 % de dégâts</span><span>${eic(Z.down)} ${ELEMENTS[Z.down].name} : −20 %</span></p></div>${st}
      <div class="row sp"><h3>Escouade, ${team.length} sur ${G.teamSize(S)}</h3><button class="btn alt" data-act="best:${id}">Meilleure pour ce biome</button></div>${this.tip('duo', 'Deux essences différentes sur une même cible déclenchent une réaction : varie les rangs aussi, car un pur renforce les alliés qui portent son essence. Et une seule légende par escouade.')}${this.picker((d) => ({ act: 'pickTeam', on: S.team.includes(d.id), off: g.has(d.id) }))}
      <div class="stage goal"><span class="disp">Défendre ta caldeira<br><small>Vague ${lvl + 1}, ${n(reward(lvl).e)} éclats si le Cœur tient. ${wait ? `Prochaine dans <span data-until="${S.nextInc}">${fmt(S.nextInc - Date.now())}</span>.` : ''}</small></span><button class="btn" data-act="defend" ${wait ? 'disabled' : ''}>Défendre</button></div>` };
  }
  hub(on) { return `<div class="hub">${[['raid', 'Campagne'], ['trials', 'Épreuves'], ['games', 'Mini-jeux']].map(([k, t]) => `<button class="${on === k ? 'on' : ''}" data-act="open:${k}">${t}</button>`).join('')}</div>`; }
  // ---------- Épreuves ----------
  /** i : 'jour', un numéro d'épreuve, ou 'c' suivi du numéro d'un raid unique de la campagne. */
  about(i) { const c = String(i)[0] === 'c' && +i.slice(1); if (c !== false) return { ...STAGES[c], L: c, camp: true }; if (i === 'jour') { const D = G.dayTrial(this.S); return { ...D, name: 'Épreuve du jour', rule: TRIALS[D.i].rule, day: true }; } return TRIALS[i]; }
  rule(i) { return this.about(i).rule; }
  /** Mot-clé d'une règle, pour la liste. */
  fort(id) { const P = PLANS[id]; return P ? `<div class="fort"><b>${P.name}</b><span>${P.tip}</span></div>` : ''; }
  tagOf(R) { return R.captive ? 'Sauvetage' : R.loot ? 'Pillage' : R.seal ? 'Sceau' : R.spawn ? 'Renforts' : R.toxic === 'L' ? 'Ténèbres' : R.toxic ? 'Air toxique' : R.slow === 'M' ? 'Inondation' : R.slow ? 'Grand froid' : R.storm ? 'Tempête' : R.need ? 'Les six essences' : R.all ? `${ELEMENTS[R.all].name} obligatoire` : R.ban ? 'Essences interdites' : R.immune ? 'Peau dure' : R.uniq ? 'Aucun double' : R.size ? 'Petite escouade' : R.tier ? 'Rang limité' : R.regen ? 'Pierre vivante' : 'Contre la montre'; }
  ruleOf(i) { return ruleText(this.rule(i)); }
  v_trials() {
    const S = this.S, D = G.dayTrial(S), won = S.stars.filter(Boolean).length;
    return { t: 'Épreuves', b: `${this.hub('trials')}${this.tip('epr', 'Ici la puissance ne suffit pas : chaque épreuve a sa règle, et les légendes n\'y entrent pas. Trois étoiles rapportent un œuf rare.')}<div class="row sp"><h3>Règles spéciales</h3>${ask('uniques')}</div>
      <button class="stage next trial" data-act="open:trial:jour" ${won < 3 ? 'disabled' : ''}><span class="no">${I.time}</span><span>Épreuve du jour<br><small>${won < 3 ? 'S\'ouvre après 3 raids gagnés' : ruleText(TRIALS[D.i].rule)[0]}</small></span>${stars(D.stars)}</button>
      ${TRIAL_ORDER.map((i, k) => { const t = TRIALS[i], ok = G.trialOpen(S, i); return `<button class="stage trial" data-act="open:trial:${i}" ${ok ? '' : 'disabled'}><span class="no">${k + 1}</span><span>${t.name}<br><small>${ok ? `<b class="sp">${this.tagOf(t.rule)}</b> ${ruleText(t.rule)[0]}` : `S'ouvre après ${t.L} raids gagnés, tu en as ${won}`}</small></span>${stars(S.trials[i])}</button>`; }).join('')}` };
  }
  /** Escouade d'épreuve : celle choisie pour cette règle, sinon une proposition valable. */
  trialTeam(i) {
    const S = this.S, R = this.rule(i), g = G.guards(S), can = S.dragons.filter((d) => !g.has(d.id) && ruleOk(R, d)), max = Math.min(G.teamSize(S), R.size || 9); this.tt ||= {};
    if (!this.tt[i]) {
      const Z = this.about(i).biome, l = can.map((d) => [d, power(d) * biomeFactor(Z, d) * (d.sp.includes(R.toxic || R.slow || '?') ? 1.4 : 1) * (R.immune && d.sp.includes(R.immune) ? 1 - .7 / d.sp.length : 1)]).sort((a, b) => b[1] - a[1]).map((x) => x[0]), out = [], free = (d) => !out.includes(d) && !(R.uniq && out.some((o) => o.sp === d.sp)) && !(legend(d) && out.some(legend));
      for (const e of ruleEls(R)) if (!out.some((d) => d.sp.includes(e))) { const d = l.find((x) => free(x) && x.sp.includes(e)); if (d) out.push(d); }
      for (const d of l) if (out.length < max && free(d)) out.push(d); this.tt[i] = out.slice(0, max).map((d) => d.id);
    }
    return this.tt[i].map((id) => can.find((d) => d.id === id)).filter(Boolean);
  }
  v_trial(i) {
    const S = this.S, T = this.about(i), day = !!T.day, R = T.rule, like = R.toxic || R.slow, team = this.trialTeam(i), Z = BIOMES[T.biome], g = G.guards(S), max = Math.min(G.teamSize(S), R.size || 9), why = ruleBlock(R, team), rw = reward(T.L), won = day ? T.stars : T.camp ? S.stars[T.L] : S.trials[i], need = ruleEls(R);
    return { t: T.name, b: `${T.camp ? `<p class="muted">Raid unique n° ${T.L + 1}${T.boss ? `, boss : ${T.boss[0]}` : ''}</p>` : ''}${this.fort(T.camp ? planOf(T.L) : day ? null : planFor(R))}<div class="rules">${ruleText(R).map((x) => `<p>${x}</p>`).join('')}</div>${need.length || R.all || like ? `<div class="reacts">${(need.length ? need : [R.all || like]).map((e) => { const ok = team.some((d) => d.sp.includes(e)); return `<span class="tag ${ok ? 'yes' : 'nope'}">${eic(e)}${ok ? 'présente' : like && !need.length && !R.all ? 'conseillée' : 'manque'}</span>`; }).join('')}</div>` : ''}
      <p class="row biome"><span>${eic(Z.up)} ${ELEMENTS[Z.up].name} : +20 % de dégâts</span><span>${eic(Z.down)} ${ELEMENTS[Z.down].name} : −20 %</span></p><p class="muted">${T.camp ? `Jusqu'à ${n(rw.e * (won ? .6 : 1))} éclats${T.gift && !won ? `, œuf ${ELEMENTS[T.gift].name}` : ''}${R.captive && !S.saved?.[T.L] ? `, et un œuf rare de ${SPECIES[R.captive].name} si tu le délivres` : ''}${T.boss && !won ? ', relique et décor' : ''}.${T.boss ? '' : ''}` : won ? `Déjà réussie : ${n(rw.e * .35)} éclats par victoire${won < 3 ? ', et plus pour chaque nouvelle étoile' : ''}.` : `Première victoire : au moins ${n(rw.e * (day ? 2 : 2.5))} éclats${day ? ' et peut-être une relique' : ' et une relique'}.`}</p>
      <div class="row sp"><h3>Escouade, ${team.length} sur ${max}</h3><button class="btn alt" data-act="autoTrial:${i}">Proposer</button></div>${this.picker((d) => ({ act: `pickTrial:${i}`, on: team.includes(d), off: g.has(d.id) }), (d) => ruleOk(R, d))}`,
      f: `${why ? `<span class="why">${why}</span>` : ''}<button class="btn red big" data-act="goTrial:${i}" ${why ? 'disabled' : ''}>${T.camp ? 'Lancer le raid' : 'Lancer l\'épreuve'}</button>` };
  }
  autoTrial(i) { delete this.tt[i]; this.draw(); }
  pickTrial(i, id) {
    id = +id; const S = this.S, R = this.rule(i), d = this.D(id), l = this.trialTeam(i).map((x) => x.id), max = Math.min(G.teamSize(S), R.size || 9); if (G.guards(S).has(id)) return this.no('Ce dragon garde un perchoir.');
    if (l.includes(id)) l.splice(l.indexOf(id), 1); else if (l.length >= max) return this.no('Escouade complète : retire un dragon d\'abord.'); else if (R.uniq && l.some((x) => this.D(x).sp === d.sp)) return this.no('Cette espèce est déjà dans l\'escouade.'); else if (legend(d) && l.some((x) => legend(this.D(x)))) return this.no('Une seule légende par escouade.'); else l.push(id); this.tt[i] = l; this.draw();
  }
  goTrial(i) { const t = this.trialTeam(i), why = ruleBlock(this.rule(i), t); if (why) return this.no(why); const T = this.about(i); this.close(); if (T.camp) this.app.startRaid(T.L, t); else this.app.startTrial(T.day ? i : +i, t); }
  trials() { $('#overlay').hidden = true; this.open('trials'); }
  // ---------- Mini-jeux ----------
  v_games() {
    const S = this.S, d = this.hero(), m = ['Pas encore de médaille', 'Bronze', 'Argent', 'Or'];
    return { t: 'Mini-jeux', b: `${this.hub('games')}${this.tip('jeux', 'Trois parties récompensées par jour et par jeu. Ensuite tu peux continuer pour battre ton record.')}${Object.entries(GAMES).map(([k, x]) => { const best = S.games[k]?.best || 0, c = medal(k, best), left = G.gameLeft(S, k); return `<div class="game g-${k}"><div><h3>${x.name}</h3><p>${x.txt}</p><div class="reacts"><span class="tag md${c}">${m[c]}${best ? `, record ${best}` : ''}</span><span class="tag">${left ? `${left} récompense${left > 1 ? 's' : ''} aujourd'hui` : 'Récompenses prises'}</span></div></div><button class="btn red" data-act="play:${k}">Jouer</button></div>`; }).join('')}
      <h3>Ton joueur : ${SPECIES[d.sp].name} ${ask('jeux')}</h3>${this.tip('joueur', 'Ses propres essences valent plus de points, surtout s\'il en a peu. Un pur est donc un excellent joueur.')}${this.picker((x) => ({ act: 'setHero', on: x === d }))}` };
  }
  hero() { return this.D(this.S.hero) || this.sorted()[0]; }
  setHero(id) { this.S.hero = +id; this.app.save(); this.draw(); }
  play(k, d = this.hero()) {
    if (k === 'memoire') return this.memory(); const o = $('#overlay'); this.close(); o.hidden = false; this.skippable = false; $('#hud').hidden = true; o.innerHTML = '';
    this.run1 = run(k, d, o, { sfx: this.app.sound, calm, time: this.evt && EVENTS[k].time, end: (score) => this.gameOver(k, score, d) }); const b = document.createElement('button'); b.className = 'btn alt out'; b.dataset.act = 'leaveGame'; b.textContent = 'Quitter'; o.append(b);
  }
  leaveGame() { this.run1?.quit(); this.run1 = null; clearInterval(this.mt); if (this.evt) return this.evtEnd(-1); $('#hud').hidden = false; $('#overlay').hidden = true; $('#overlay').innerHTML = ''; this.open('games'); }
  gameOver(k, score, d) {
    if (this.evt) return this.evtEnd(k === 'memoire' ? Math.max(1, 10 - this.mem.miss) : score);
    const S = this.S, r = G.endGame(S, k, score, d), c = medal(k, score), o = $('#overlay'); $('#hud').hidden = false; this.app.save(); this.hud(); this.app.sound(c ? 'win' : 'lose'); o.hidden = false; this.skippable = true; const go = ['', 'argent', 'or'][c] && Math.ceil(GAMES[k].gold * (c === 1 ? .6 : 1));
    o.innerHTML = `<div class="in">${d ? dr(d.sp, 220, 170, { live: 1, pearl: d.pearl }) : ''}<h2>${['Presque !', 'Médaille de bronze', 'Médaille d\'argent', 'Médaille d\'or'][c]}</h2><p class="pts">${Math.round(score)} points</p>${r.best ? '<span class="tag gold">Nouveau record</span>' : ''}${go ? `<p class="muted">${go} points pour ${c === 1 ? 'l\'argent' : 'l\'or'}.</p>` : ''}<div class="row" style="justify-content:center">${r.e ? `<span class="tag">${I.gem} +${n(r.e)}</span>` : ''}${Object.entries(r.ess).filter(([e]) => this.known().includes(e)).map(([e, v]) => `<span class="tag">${eic(e)} +${v}</span>`).join('')}${r.paid ? '' : '<span class="tag">Partie pour le record</span>'}</div><div class="row" style="justify-content:center"><button class="btn alt" data-act="leaveGame">Retour</button><button class="btn red" data-act="play:${k}">Rejouer</button></div></div>`; this.paint(o);
  }
  /** Mémoire : huit couples, espèces découvertes d'abord. */
  memory(N = 8) {
    const S = this.S, mixd = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), known = mixd(SPECIES_IDS.filter((i) => S.found[i])), pool = [...known, ...mixd(SPECIES_IDS.filter((i) => !S.found[i]))].slice(0, N), l = mixd([...pool, ...pool]), o = $('#overlay');
    this.close(); $('#hud').hidden = true; o.hidden = false; this.skippable = false; this.mem = { l, up: [], ok: new Set(), miss: 0, t0: Date.now(), busy: false };
    o.innerHTML = `<div class="in memo"><h2>${this.evt ? EVENTS.memoire.name : 'La Mémoire du nid'}</h2><p class="num" id="m-s"></p><div class="mg">${l.map((s, i) => `<button class="mc" data-act="flip:${i}" aria-label="Œuf ${i + 1}"><span class="mb"><canvas class="dr" data-k="e" data-sp="R" data-w="52" data-h="58"></canvas></span><span class="mf">${dr(s, 72, 54)}${pips(s)}</span></button>`).join('')}</div><button class="btn alt" data-act="leaveGame">Quitter</button></div>`;
    this.paint(o); const say = () => { const e = $('#m-s'); if (!e) return clearInterval(this.mt); e.textContent = `${this.mem.ok.size / 2} couple${this.mem.ok.size > 2 ? 's' : ''} sur ${N}, ${this.mem.miss} erreur${this.mem.miss > 1 ? 's' : ''}, ${Math.floor((Date.now() - this.mem.t0) / 1e3)} s`; }; say(); clearInterval(this.mt); this.mt = setInterval(say, 500); this.say = say;
  }
  flip(i) {
    const M = this.mem, b = document.querySelectorAll('.mc'); i = +i; if (M.busy || M.ok.has(i) || M.up.includes(i)) return; b[i].classList.add('on'); M.up.push(i); if (M.up.length < 2) return;
    const [x, y] = M.up; M.up = []; if (M.l[x] === M.l[y]) { M.ok.add(x).add(y); b[x].classList.add('ok'); b[y].classList.add('ok'); this.app.sound('coin'); if (M.ok.size === M.l.length) { clearInterval(this.mt); const t = (Date.now() - M.t0) / 1e3; setTimeout(() => { if (this.mem === M && $('.memo')) this.gameOver('memoire', memScore(M.miss, t), null); }, 900); } }
    else { M.miss++; M.busy = true; setTimeout(() => { M.busy = false; b[x].classList.remove('on'); b[y].classList.remove('on'); }, 850); } this.say();
  }
  // ---------- Vrais joueurs ----------
  pvp() { this.open('pvp'); if (net.token) this.run(() => this.app.pull(false)); }
  /** Lance une action réseau : une seule à la fois, erreurs affichées, panneau redessiné. */
  async run(fn) {
    if (this.busy) return; this.busy = true;
    try { await fn(); } catch (e) { this.no(e.message); } finally { this.busy = false; if (this.view?.name === 'pvp') this.draw(); }
  }
  v_pvp() {
    const S = this.S, me = net.me, team = this.team(), name = `<input id="p-name" maxlength="16" autocomplete="off" placeholder="Ton nom de dragonnier" aria-label="Ton nom de dragonnier" value="${esc(this.nameDraft ?? S.name ?? '')}">`;
    let h = `<div class="row sp"><p class="muted">Escouade : ${team.map((d) => SPECIES[d.sp].name).join(', ')}.</p><button class="btn alt" data-act="open:raid">Changer</button></div>`;
    if (net.online && !net.token) h += `<h3>Entrer dans l'arène</h3><p class="muted">Choisis un nom visible de tous. Ta base devient attaquable, et tu peux attaquer celle des autres. Aucun mot de passe : le compte reste dans ce navigateur.</p><div class="duo">${name}<button class="btn" data-act="enlist">Rejoindre</button></div>`;
    else if (net.online && me) {
      const sh = me.shield - Date.now();
      h += `<div class="row"><span class="tag" style="background:var(--sun);color:#3a2208">${I.star}${n(me.trophies)} trophées</span><span class="tag">Rang ${me.rank}</span>${sh > 0 ? `<span class="tag">Bouclier <span data-until="${me.shield}">${fmt(sh)}</span></span>` : ''}</div>${sh > 0 ? '<p class="muted">Attaquer retire ton bouclier.</p>' : ''}
      <div class="row sp"><h3>Rivaux</h3><button class="btn alt" data-act="reroll">En voir d'autres</button></div>${net.rivals?.length ? net.rivals.map((r) => `<button class="stage" data-act="hit:${esc(r.id)}"><span class="no">${+r.core}</span><span>${esc(r.name)}<br><small>${n(r.trophies)} trophées, jusqu'à ${n(r.loot)} éclats</small></span><b class="n">+${+r.win}</b></button>`).join('') : '<p class="muted">Personne à attaquer pour l\'instant. Invite des amis ou reviens dans quelques minutes.</p>'}
      <h3>Attaques subies</h3>${me.log.length ? me.log.map((l) => `<div class="stage" style="grid-template-columns:minmax(0,1fr) auto"><span class="disp">${esc(l.name)} ${l.stars ? `t'a pris ${n(l.lost)} éclats` : 'a échoué'}<br><small>${Math.floor(l.pct * 100)} % détruits, trophées ${l.dd > 0 ? '+' : ''}${+l.dd}</small></span><span class="row">${l.film ? `<button class="btn alt" data-act="film:${esc(l.id)}">Revoir</button>` : ''}<button class="btn" data-act="hit:${esc(l.att)}">Vengeance</button></span></div>`).join('') : '<p class="muted">Personne ne t\'a encore attaqué.</p>'}
      <h3>Classement</h3><div>${me.top.map((p, i) => `<p class="row sp" style="padding:4px 0;${p.me ? 'font-weight:800' : ''}"><span>${i + 1}. ${esc(p.name)}</span><span class="num">${n(p.trophies)}</span></p>`).join('')}</div>`;
    } else if (net.online) h += '<p class="muted">Connexion à l\'arène…</p>';
    else h += '<p class="muted">L\'arène en ligne n\'est pas disponible sur cette version. Les duels par code marchent partout.</p>';
    h += `<h3>Duel par code</h3><p class="muted">Envoie ton code à un ami : il contient ta base et ton nom. Colle le sien pour attaquer sa vraie caldeira. Un butin par joueur et par jour, sans trophées ni pertes.</p>${net.token || (net.online && !net.token) ? '' : `<div class="duo">${name}<button class="btn" data-act="code">Copier mon code</button></div>`}${net.token ? '<button class="btn alt" data-act="code">Copier mon code</button>' : ''}${this.myCode ? `<textarea id="p-mine" rows="3" readonly aria-label="Mon code">${esc(this.myCode)}</textarea>` : ''}<textarea id="p-code" rows="3" placeholder="Colle ici le code d'un ami" aria-label="Code d'un ami">${esc(this.codeDraft || '')}</textarea><button class="btn red" data-act="duel">Attaquer cette base</button>`;
    return { t: 'Vrais joueurs', b: h };
  }
  name() { const v = cleanName($('#p-name')?.value ?? this.S.name ?? ''); if (!v) this.no('Choisis un nom de 3 à 16 lettres ou chiffres.'); return v; }
  enlist() { const v = this.name(); if (v) this.run(() => this.app.enlist(v)); }
  reroll() { this.run(() => this.app.pull(true)); }
  hit(id) { this.run(() => this.app.attack(id)); }
  film(id) { this.run(() => this.app.watch(id)); }
  code() {
    const v = this.name(); if (!v) return; this.myCode = this.app.myCode(v); this.draw();
    const manual = () => { const t = $('#p-mine'); t?.focus(); t?.select(); this.toast('Sélectionne ton code et copie-le.'); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(this.myCode).then(() => this.toast('Code copié : envoie-le à un ami.'), manual); else manual();
  }
  duel() { const d = decodeDuel($('#p-code').value); if (!d) return this.no('Ce code est incomplet ou invalide.'); this.app.duel(d); }
  waiting(t) { const o = $('#overlay'); o.hidden = false; this.skippable = false; o.innerHTML = `<div class="in"><h2>${t}</h2></div>`; }
  /** Escouade la plus forte pour le biome affiché, reliques et éveils compris. */
  best(biome) { const S = this.S, g = G.guards(S); S.team = oneLegend(S.dragons.filter((d) => !g.has(d.id)).sort((a, b) => power(b) * biomeFactor(biome, b) - power(a) * biomeFactor(biome, a))).slice(0, G.teamSize(S)).map((d) => d.id); this.app.save(); this.draw(); }
  pickTeam(id) { const S = this.S; id = +id; if (G.guards(S).has(id)) return this.no('Ce dragon garde un perchoir.'); if (S.team.includes(id)) { if (S.team.length === 1) return this.no('Garde au moins un dragon.'); S.team = S.team.filter((x) => x !== id); } else if (S.team.length >= G.teamSize(S)) return this.no('Escouade complète : retire un dragon d\'abord.'); else if (legend(this.D(id)) && S.team.some((x) => legend(this.D(x)))) return this.no('Une seule légende par escouade.'); else S.team.push(id); this.draw(); }
  raid(i) { const t = this.team(); if (!t.length) return this.no('Aucun dragon disponible.'); this.close(); if (this.S.evt?.k) return this.surprise(+i, t); this.app.startRaid(+i, t); }
  // ---------- Imprévus ----------
  surprise(level, team) {
    const k = this.S.evt.k, E = EVENTS[k], d = [...team].sort((a, b) => SPECIES[a.sp].els.length - SPECIES[b.sp].els.length || power(b) - power(a))[0], o = $('#overlay'); this.evt = { k, level, team, d }; o.hidden = false; this.skippable = false;
    o.innerHTML = `<div class="in evt"><span class="tag gold">Imprévu !</span>${dr(k === 'enigme' ? 'RSO' : d.sp, 240, 180, { live: 1, pearl: k !== 'enigme' && d.pearl })}<h2>${E.name}</h2><p>${E.txt}</p><p class="muted">Réussis pour gagner un butin et affaiblir la base que tu vas attaquer. Rater ne coûte rien.</p><div class="row" style="justify-content:center"><button class="btn alt" data-act="leaveGame">Passer</button><button class="btn red big" data-act="evtGo">Relever le défi</button></div></div>`; this.paint(o); this.app.sound('hatch');
  }
  evtGo() {
    const { k, d } = this.evt; if (k === 'memoire') return this.memory(EVENTS[k].pairs); if (k !== 'enigme') return this.play(k, d);
    const ks = Object.keys(REACTIONS).filter((x) => [...x].every((e) => this.known().includes(e))), mixd = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    this.quiz = { l: mixd(ks).slice(0, EVENTS.enigme.ask).map((x) => ({ x, c: mixd([x, ...mixd(ks.filter((y) => y !== x)).slice(0, 3)]) })), i: 0, ok: 0, end: Date.now() + EVENTS.enigme.time * 1e3 }; this.ask1();
    clearInterval(this.mt); this.mt = setInterval(() => { const e = $('#q-t'), left = this.quiz.end - Date.now(); if (!e) return clearInterval(this.mt); e.textContent = `${Math.max(0, Math.ceil(left / 1e3))} s`; if (left <= 0) this.evtEnd(this.quiz.ok); }, 250);
  }
  ask1() {
    const Q = this.quiz, q = Q.l[Q.i], o = $('#overlay');
    o.innerHTML = `<div class="in quiz"><p class="num">Question ${Q.i + 1} sur ${Q.l.length}, <span id="q-t">${Math.max(0, Math.ceil((Q.end - Date.now()) / 1e3))} s</span></p><h2>${elName(q.x)}</h2><div class="reacts" style="justify-content:center">${pips(q.x)}</div><p>De quelles essences cet élément est-il né ?</p><div class="qs">${q.c.map((c) => `<button class="btn alt" data-act="answer:${c}">${[...c].map((e) => `${eic(e)} ${ELEMENTS[e].name}`).join(' + ')}</button>`).join('')}</div></div>`;
  }
  answer(c) {
    const Q = this.quiz, q = Q?.l[Q.i]; if (!q || Q.wait) return; const ok = c === q.x; Q.wait = true; if (ok) Q.ok++; this.app.sound(ok ? 'coin' : 'no');
    for (const b of document.querySelectorAll('.qs button')) { const x = b.dataset.act.slice(7); b.classList.toggle('good', x === q.x); b.classList.toggle('bad', x === c && !ok); }
    setTimeout(() => { if (this.quiz !== Q || !this.evt || !$('.quiz')) return; Q.wait = false; if (++Q.i >= Q.l.length) this.evtEnd(Q.ok); else this.ask1(); }, ok ? 450 : 1100);
  }
  /** Fin de l'imprévu : le raid prévu suit toujours. */
  evtEnd(score) {
    const V = this.evt; clearInterval(this.mt); this.quiz = null; this.mem = null; const r = G.endEvent(this.S, V.k, score, V.level), o = $('#overlay'); V.c = r.c; this.app.save(); $('#hud').hidden = false; this.hud(); if (score < 0) return this.evtRaid();
    this.app.sound(r.c ? 'win' : 'lose'); o.hidden = false; this.skippable = false;
    o.innerHTML = `<div class="in evt">${dr(V.d.sp, 220, 170, { live: 1, pearl: V.d.pearl })}<h2>${['Raté, mais rien de perdu', 'Bien joué', 'Très beau', 'Parfait !'][r.c]}</h2><p>${['La base t\'attend comme prévu.', 'Ta résonance sera pleine dès le début du raid.', 'Résonance pleine au départ et ennemis affaiblis de 3 %.', 'Résonance pleine au départ et ennemis affaiblis de 6 %.'][r.c]}</p><div class="row" style="justify-content:center">${r.e ? `<span class="tag">${I.gem} +${n(r.e)}</span>` : ''}${Object.entries(r.ess).filter(([e]) => this.known().includes(e)).map(([e, v]) => `<span class="tag">${eic(e)} +${v}</span>`).join('')}</div><button class="btn red big" data-act="evtRaid">À l'attaque !</button></div>`; this.paint(o);
  }
  evtRaid() { const V = this.evt; this.evt = null; $('#overlay').hidden = true; $('#overlay').innerHTML = ''; this.app.startRaid(V.level, V.team, V.c || 0); }
  defend() { this.close(); this.app.startDefense(); }

  startBattle(B, title) { this.pair = []; this.sel = 0; this.bt = title; $('#hud').hidden = true; $('#battle').hidden = false; this.battle(B, true); }
  endBattle() { $('#hud').hidden = false; $('#battle').hidden = true; this.app.aim = null; this.hud(); }
  usable(B) { return new Set(B.living(B.player).flatMap((e) => (e.dmg ? e.els : []))); }
  pairKey() { return this.pair.length === 2 ? key(this.pair) : null; }
  armed(B) { return this.pair.length === 2 && B.gauge >= GAUGE; }
  battle(B, full) {
    const el = $('#battle'); el.classList.toggle('film', !!B.script); const us = this.usable(B), k = this.pairKey(), R = REACTIONS[k];
    this.pair = this.pair.filter((e) => us.has(e));
    if (full) {
      el.innerHTML = `<div class="bt"><div class="chipbar num"><span>${I.time}<span id="b-t"></span></span><span id="b-p"></span><span id="b-s"></span></div><div class="row"><button class="btn alt" data-act="speed" id="b-x">×${this.app.speed}</button><button class="btn alt" data-act="quit">${B.script ? 'Fermer' : B.player === 'att' ? 'Finir' : 'Abandonner'}</button></div></div>
      <div class="bb"><div class="mixbar"><p id="b-m"></p><div class="gauge"><i id="b-g"></i></div><div class="els n${this.known().length}">${ELS.filter((e) => this.known().includes(e) || B.living(B.player).some((x) => x.els.includes(e))).map((e) => `<button data-act="el:${e}" data-e="${e}" style="background:${ELEMENTS[e].c}" aria-label="${ELEMENTS[e].name}">${SVG(ICONS[e])}</button>`).join('')}</div></div>${B.player === 'att' ? `<div class="army">${B.army.map((a, i) => `<button data-act="unit:${i}" data-u="${i}">${dr(a.d.sp, 62, 44, { pearl: a.d.pearl })}niv. ${a.d.lv}<span class="hpb"><i></i></span></button>`).join('')}</div>` : ''}</div>`;
      this.paint(el);
    }
    const set = (id, v, html) => { const x = $(id); if (x && x.dataset.v !== v) { x.dataset.v = v; if (html) x.innerHTML = v; else x.textContent = v; } };
    set('#b-t', String(Math.ceil(B.limit - B.t))); set('#b-p', B.player === 'att' ? Math.floor(B.pct() * 100) + ' %' : `Cœur ${Math.ceil(100 * Math.max(0, B.core().hp) / B.core().max)} %`);
    set('#b-s', B.player === 'att' ? stars(B.stars()) : ((k) => `${k} assaillant${k > 1 ? 's' : ''}`)(B.living('att').length + B.army.filter((a) => !a.used).length), true);
    const g = B.gauge >= GAUGE; $('#b-g').style.width = B.gauge + '%';
    set('#b-m', !g ? (R ? `${R.name} : ${R.txt} En charge…` : 'Résonance en charge : chaque réaction la remplit') : R ? `${R.name} prête : touche le terrain. ${R.txt}` : 'Résonance pleine : choisis deux essences à mélanger');
    for (const b of el.querySelectorAll('[data-e]')) { b.classList.toggle('on', this.pair.includes(b.dataset.e)); b.disabled = !us.has(b.dataset.e); }
    if (B.army[this.sel]?.used) { const i = B.army.findIndex((a) => !a.used); if (i >= 0) this.sel = i; }
    for (const b of el.querySelectorAll('[data-u]')) { const a = B.army[b.dataset.u]; b.classList.toggle('on', !a.used && +b.dataset.u === this.sel); b.classList.toggle('used', a.used); b.querySelector('.hpb i').style.width = (a.ent ? Math.max(0, a.ent.hp / a.ent.max) * 100 : 100) + '%'; }
  }
  el(e) { if (this.pair.includes(e)) this.pair = this.pair.filter((x) => x !== e); else { this.pair.push(e); if (this.pair.length > 2) this.pair.shift(); } }
  unit(i) { this.sel = +i; }
  speed() { this.app.speed = this.app.speed === 1 ? 2 : 1; $('#b-x').textContent = '×' + this.app.speed; }
  quit() { this.app.quit(); }
  result(r) {
    const o = $('#overlay'); o.hidden = false; this.skippable = true;
    o.innerHTML = `<div class="in">${r.gift ? `<canvas data-k="e" data-sp="${r.gift}" data-w="130" data-h="140" data-live="1" data-ready="1"></canvas>` : ''}<h2>${r.title}</h2>${r.stars == null ? '' : stars(r.stars)}<p>${r.txt}</p><div class="row" style="justify-content:center">${r.e ? `<span class="tag">${I.gem} +${n(r.e)}</span>` : ''}${r.relic ? `<span class="tag gold">${I.relic} ${RELICS[r.relic.k].name}, ${RARITY[r.relic.r].toLowerCase()}</span>` : ''}${Object.entries(r.ess || {}).filter(([e]) => this.known().includes(e)).map(([e, v]) => `<span class="tag">${eic(e)} +${v}</span>`).join('')}<span class="tag">${r.reactions} réaction${r.reactions > 1 ? 's' : ''}</span></div><div class="row" style="justify-content:center">${r.win ? '' : '<button class="btn red" data-act="toFusion">Créer plus fort</button>'}${r.back ? `<button class="btn alt" data-act="${r.back}">Épreuves</button>` : ''}<button class="btn" data-act="closeOverlay">Rentrer</button></div></div>`;
    this.paint(o);
  }
  toFusion() { $('#overlay').hidden = true; this.open('fusion'); }
  welcome() {
    const o = $('#overlay'); o.hidden = false; this.skippable = true;
    o.innerHTML = `<div class="in">${dr(PRISM, Math.min(400, innerWidth - 40), 270, { live: 1 })}<h2 style="font-size:52px">Mélandrake</h2><p>Six essences dorment dans la caldeira. Mélange tes dragons pour créer ${SPECIES_IDS.length} espèces, bâtis ton refuge, puis utilise les mêmes mélanges au combat. Tes deux premiers dragons sont presque adultes : un bon repas chacun, et ils pourront avoir un petit.</p><button class="btn big" data-act="begin">Allumer le creuset</button></div>`; this.paint(o);
  }
  begin() { const [a, b] = this.S.dragons; $('#overlay').hidden = true; this.mix = { a: a.id, b: b.id, el: null, n: 0 }; this.open('fusion'); }
}
