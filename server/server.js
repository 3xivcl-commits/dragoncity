// Serveur multijoueur de Mélandrake : fichiers du jeu, comptes anonymes, rivaux, arbitrage des attaques.
// Aucune dépendance. Variables : PORT, DB_PATH, IP_HEADER (en-tête où l'hébergeur écrit l'adresse du joueur,
// ex. cf-connecting-ip sur Render, x-real-ip sur Railway ; à laisser vide sans proxy, sinon il est falsifiable).
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { randomBytes, randomInt, createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cleanSkin } from '../js/content.js';
import { cleanBase, cleanArmy, cleanLog, cleanName, coreLv } from '../js/rules.js';
import { resim, DURATION, TPS } from '../js/battle.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp' };
const RAID_TTL = 6 * 60e3, SHIELD = 30 * 60e3, MAX_TICKS = DURATION * TPS + 2;
const sha = (s) => createHash('sha256').update(s).digest('hex');
const id = () => randomBytes(9).toString('base64url');
class Refus extends Error { constructor(code, msg) { super(msg); this.code = code; } }

/** Échange de trophées, façon Elo : battre plus fort rapporte plus. */
export function trophies(att, def, stars) {
  const exp = 1 / (1 + 10 ** ((def - att) / 400));
  return stars ? Math.max(1, Math.round(36 * (1 - exp) * (stars / 3))) : -Math.min(att, Math.round(24 * exp));
}

export function createApp({ dbPath = ':memory:', now = Date.now, ipHeader = '', limit = 120 } = {}) {
  const db = new DatabaseSync(dbPath);
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY, token TEXT UNIQUE NOT NULL, name TEXT UNIQUE COLLATE NOCASE NOT NULL,
      trophies INTEGER NOT NULL DEFAULT 1000, base TEXT, eclats INTEGER NOT NULL DEFAULT 0, shield INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS p_tr ON players(trophies);
    CREATE TABLE IF NOT EXISTS raids(n INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE NOT NULL, att TEXT NOT NULL, def TEXT NOT NULL, army TEXT NOT NULL,
      base TEXT NOT NULL, seed INTEGER NOT NULL, started INTEGER NOT NULL, pot INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0,
      log TEXT, ticks INTEGER, stars INTEGER, pct REAL, loot INTEGER, lost INTEGER, da INTEGER, dd INTEGER);
    CREATE INDEX IF NOT EXISTS r_def ON raids(def, done, n); CREATE INDEX IF NOT EXISTS r_att ON raids(att, done);`);
  // Bases créées avant les apparences : la colonne est ajoutée sans toucher aux comptes.
  if (!db.prepare('PRAGMA table_info(players)').all().some((c) => c.name === 'skin')) db.exec('ALTER TABLE players ADD COLUMN skin TEXT');
  const q = Object.fromEntries(Object.entries({
    add: 'INSERT INTO players(id,token,name,seen) VALUES(?,?,?,?)', byToken: 'SELECT * FROM players WHERE token=?', byId: 'SELECT * FROM players WHERE id=?', byName: 'SELECT 1 FROM players WHERE name=?',
    base: 'UPDATE players SET base=?, eclats=?, skin=?, seen=? WHERE id=?',
    near: 'SELECT id,name,trophies,base,eclats FROM players p WHERE id<>? AND base IS NOT NULL AND shield<? AND NOT EXISTS(SELECT 1 FROM raids r WHERE r.def=p.id AND r.done=0 AND r.started>?) ORDER BY ABS(trophies-?) LIMIT 20',
    raid: 'INSERT INTO raids(id,att,def,army,base,seed,started,pot) VALUES(?,?,?,?,?,?,?,?)', getRaid: 'SELECT * FROM raids WHERE id=?', openBy: 'SELECT * FROM raids WHERE att=? AND done=0', openOn: 'SELECT 1 FROM raids WHERE def=? AND done=0 AND started>?', stale: 'SELECT * FROM raids WHERE done=0 AND started<? LIMIT 50',
    end: 'UPDATE raids SET done=1,log=?,ticks=?,stars=?,pct=?,loot=?,lost=?,da=?,dd=? WHERE id=?', tr: 'UPDATE players SET trophies=MAX(0,trophies+?) WHERE id=?', hit: 'UPDATE players SET shield=?, eclats=MAX(0,eclats-?) WHERE id=?', noShield: 'UPDATE players SET shield=0 WHERE id=?',
    journal: 'SELECT r.n,r.id,r.att,r.stars,r.pct,r.lost,r.dd,r.started,r.log IS NOT NULL AS film,p.name FROM raids r JOIN players p ON p.id=r.att WHERE r.def=? AND r.done=1 ORDER BY r.n DESC LIMIT 20',
    top: 'SELECT id,name,trophies FROM players WHERE base IS NOT NULL ORDER BY trophies DESC, seen LIMIT 20', rank: 'SELECT COUNT(*)+1 AS r FROM players WHERE base IS NOT NULL AND trophies>?',
  }).map(([k, s]) => [k, db.prepare(s)]));

  const settle = (r, res, log, ticks) => {
    const a = q.byId.get(r.att), d = q.byId.get(r.def), da = trophies(a.trophies, d.trophies, res.stars), dd = -Math.max(-d.trophies, da) || 0;
    const loot = Math.round(r.pot * res.stars / 3), lost = Math.floor(Math.min(loot, d.eclats) / 2);
    db.exec('BEGIN');
    try {
      q.end.run(log && JSON.stringify(log), ticks, res.stars, res.pct, loot, lost, da, dd, r.id); q.tr.run(da, a.id); q.tr.run(dd, d.id);
      if (res.stars) q.hit.run(now() + SHIELD, lost, d.id);
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
    return q.getRaid.get(r.id);
  };
  // Une attaque abandonnée est une défaite : recharger la page n'annule rien.
  const sweep = () => { for (const r of q.stale.all(now() - RAID_TTL)) settle(r, { stars: 0, pct: 0 }, null, 0); };
  const result = (r) => ({ id: r.id, stars: r.stars, pct: r.pct, loot: r.loot, trophies: r.da, total: q.byId.get(r.att).trophies });

  const api = {
    'GET status': () => ({ melandrake: 1 }),
    'POST join': (_, b) => {
      const name = cleanName(b.name); if (!name) throw new Refus(400, 'Choisis un nom de 3 à 16 lettres ou chiffres.');
      if (q.byName.get(name)) throw new Refus(409, 'Ce nom est déjà pris.');
      const token = randomBytes(24).toString('base64url'), pid = id(); q.add.run(pid, sha(token), name, now()); return { token, id: pid, name };
    },
    'PUT base': (me, b) => {
      const base = cleanBase(b.base); if (!base) throw new Refus(400, 'Base invalide.');
      q.base.run(JSON.stringify(base), Math.max(0, Math.min(1e6, Math.floor(+b.eclats) || 0)), JSON.stringify(cleanSkin(b.skin)), now(), me.id); return { ok: true };
    },
    'GET me': (me) => ({ id: me.id, name: me.name, trophies: me.trophies, shield: me.shield, rank: q.rank.get(me.trophies).r, log: q.journal.all(me.id), top: q.top.all().map((p) => ({ name: p.name, trophies: p.trophies, me: p.id === me.id })) }),
    'GET rivals': (me) => {
      const l = q.near.all(me.id, now(), now() - RAID_TTL, me.trophies); for (let i = l.length - 1; i > 0; i--) { const j = randomInt(i + 1); [l[i], l[j]] = [l[j], l[i]]; }
      return { rivals: l.slice(0, 5).map((p) => ({ id: p.id, name: p.name, trophies: p.trophies, core: coreLv(JSON.parse(p.base)), loot: pot(p), win: trophies(me.trophies, p.trophies, 3) })) };
    },
    'POST attack': (me, b) => {
      if (!me.base) throw new Refus(409, 'Ta base n\'est pas encore enregistrée. Réessaie dans un instant.');
      const d = typeof b.target === 'string' && q.byId.get(b.target);
      if (!d?.base || d.id === me.id) throw new Refus(404, 'Rival introuvable.');
      const army = cleanArmy(b.army, coreLv(JSON.parse(me.base))); if (!army) throw new Refus(400, 'Escouade invalide.');
      for (const r of q.openBy.all(me.id)) settle(r, { stars: 0, pct: 0 }, null, 0);
      if (d.shield > now()) throw new Refus(409, `${d.name} est sous bouclier.`);
      if (q.openOn.get(d.id, now() - RAID_TTL)) throw new Refus(409, `${d.name} est déjà attaqué. Réessaie dans quelques minutes.`);
      const rid = id(), seed = randomInt(1e9); q.noShield.run(me.id);
      q.raid.run(rid, me.id, d.id, JSON.stringify(army), d.base, seed, now(), pot(d));
      return { id: rid, seed, army, base: JSON.parse(d.base), name: d.name, skin: skinOf(d) };
    },
    'POST finish': (me, b) => {
      const r = typeof b.id === 'string' && q.getRaid.get(b.id); if (!r || r.att !== me.id) throw new Refus(404, 'Raid introuvable.');
      if (r.done) return result(r); // renvoi après une coupure : même réponse, rien n'est compté deux fois
      const ticks = Number.isInteger(b.ticks) && b.ticks >= 0 && b.ticks <= MAX_TICKS ? b.ticks : -1, log = ticks >= 0 && cleanLog(b.log, ticks);
      if (!log) throw new Refus(400, 'Combat illisible.');
      if (now() - r.started < ticks / TPS / 2 * 1000 - 3000) throw new Refus(400, 'Combat trop rapide pour être vrai.');
      const res = resim({ base: JSON.parse(r.base), army: JSON.parse(r.army), seed: r.seed, log, ticks });
      return result(settle(r, res, log, ticks));
    },
    'GET replay': (me, _, u) => {
      const r = q.getRaid.get(u.searchParams.get('id') || ''); if (!r?.log || (r.def !== me.id && r.att !== me.id)) throw new Refus(404, 'Ralenti introuvable.');
      return { base: JSON.parse(r.base), army: JSON.parse(r.army), seed: r.seed, log: JSON.parse(r.log), ticks: r.ticks, name: q.byId.get(r.att).name, skin: skinOf(q.byId.get(r.def)) };
    },
  };
  const skinOf = (p) => cleanSkin(p.skin && JSON.parse(p.skin));
  const pot = (p) => 120 + 40 * coreLv(JSON.parse(p.base)) + Math.min(3000, Math.floor(p.eclats * .15));

  const hits = new Map(); let win = 0, warned = false;
  const flood = (ip, cost) => { const w = Math.floor(Date.now() / 60e3); if (w !== win) { win = w; hits.clear(); } const n = (hits.get(ip) || 0) + cost; hits.set(ip, n); return n > limit; };
  const body = async (req) => {
    let n = 0; const parts = []; for await (const c of req) { if ((n += c.length) > 65536) throw new Refus(413, 'Requête trop lourde.'); parts.push(c); }
    try { const o = JSON.parse(Buffer.concat(parts).toString() || '{}'); if (o && typeof o === 'object') return o; } catch { /* refusé ci-dessous */ } throw new Refus(400, 'JSON invalide.');
  };
  const server = http.createServer(async (req, res) => {
    const send = (code, o) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
    try {
      const u = new URL(req.url, 'http://x');
      if (u.pathname.startsWith('/api/')) {
        const name = `${req.method} ${u.pathname.slice(5)}`, fn = Object.hasOwn(api, name) && api[name]; if (!fn) throw new Refus(404, 'Inconnu.');
        const fwd = ipHeader && String(req.headers[ipHeader] || '').split(',').pop().trim();
        if (ipHeader && !fwd && name !== 'GET status' && !warned) { warned = true; console.warn(`En-tête ${ipHeader} absent : tous les joueurs partagent la même limite de débit. Vérifie IP_HEADER.`); }
        if (flood(fwd || req.socket.remoteAddress, name === 'POST join' ? 15 : 1)) throw new Refus(429, 'Trop de demandes, patiente une minute.');
        const open = name === 'GET status' || name === 'POST join'; let me = null;
        const data = req.method === 'GET' ? null : await body(req);
        if (!open) { sweep(); const t = /^Bearer ([\w-]{20,80})$/.exec(req.headers.authorization || ''); me = t && q.byToken.get(sha(t[1])); if (!me) throw new Refus(401, 'Compte introuvable.'); }
        return send(200, fn(me, data, u));
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new Refus(405, 'Méthode refusée.');
      // Seuls l'index, js/, css/ et img/ sont servis : ni la base de données ni le code serveur.
      const p = u.pathname === '/' ? '/index.html' : u.pathname; if (!/^\/(index\.html|js\/[a-z]+(\.[a-z]+)?\.js|css\/[a-z]+\.css|img\/[A-Za-z0-9_]+\.webp)$/.test(p)) throw new Refus(404, 'Introuvable.');
      const file = await readFile(path.join(ROOT, p)); res.writeHead(200, { 'content-type': MIME[path.extname(p)], 'cache-control': /^\/img|three/.test(p) ? 'public, max-age=86400' : 'no-cache', 'x-content-type-options': 'nosniff' }); res.end(req.method === 'HEAD' ? undefined : file);
    } catch (e) { if (!(e instanceof Refus)) console.error(e); if (!res.headersSent) send(e.code > 0 ? e.code : 500, { err: e instanceof Refus ? e.message : 'Erreur du serveur.' }); }
  });
  server.on('close', () => db.close());
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dbPath = path.resolve(process.env.DB_PATH || path.join(ROOT, 'data', 'melandrake.db')), port = +process.env.PORT || 8080;
  await mkdir(path.dirname(dbPath), { recursive: true });
  const s = createApp({ dbPath, ipHeader: (process.env.IP_HEADER || '').toLowerCase() }).listen(port, () => console.log(`Mélandrake : http://localhost:${port}`));
  for (const k of ['SIGINT', 'SIGTERM']) process.on(k, () => { s.close(() => process.exit(0)); s.closeAllConnections(); });
}
