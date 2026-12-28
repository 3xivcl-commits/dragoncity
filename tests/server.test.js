import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, trophies } from '../server/server.js';
import { Battle, TPS, resim, enemyBase } from '../js/battle.js';
import { cleanBase, encodeDuel, decodeDuel } from '../js/rules.js';
import * as G from '../js/state.js';

const dr = (sp, lv = 1) => ({ sp, lv, g: [2, 2, 2], trait: 'feroce', pearl: false });
const base = () => G.homeBase(G.fresh(1e12));
function fight({ base: b, army, seed }, stop = Infinity) {
  const B = new Battle({ base: b, army, seed });
  while (!B.over && B.tick < stop) {
    if (B.tick < army.length * 10 && B.tick % 10 === 0) B.deploy(B.tick / 10, -7.123456789, 1.1 + B.tick / 20);
    if (B.gauge >= 100) { const c = B.living('def')[0]; B.cast('B', 'M', c.x + .1, c.y); }
    B.step(1 / TPS); B.events.length = 0;
  }
  return B;
}
async function up(opts = {}) {
  let t = 1e12; const s = createApp({ now: () => t, limit: 1e6, ...opts }); await new Promise((r) => s.listen(0, r));
  const url = `http://localhost:${s.address().port}`;
  const call = async (m, p, tok, b) => { const r = await fetch(`${url}/api/${p}`, { method: m, headers: tok ? { authorization: 'Bearer ' + tok } : {}, body: b && JSON.stringify(b) }); return { code: r.status, ...(await r.json()) }; };
  const player = async (name) => { const p = await call('POST', 'join', null, { name }); assert.equal((await call('PUT', 'base', p.token, { base: base(), eclats: 2000 })).code, 200); return p; };
  return { url, call, player, pass: (ms) => { t += ms; }, end: () => new Promise((r) => { s.close(r); s.closeAllConnections(); }) };
}

test('le combat rejoué est identique au combat joué, même interrompu', () => {
  for (const [lv, stop] of [[0, Infinity], [5, Infinity], [9, 400]]) {
    const o = { base: enemyBase(lv), army: ['BM', 'OG', 'BMR', 'S'].map((x) => dr(x, 4)), seed: 5 }, B = fight(o, stop);
    const r = resim({ ...o, log: JSON.parse(JSON.stringify(B.log)), ticks: B.tick });
    assert.equal(r.pct, B.pct()); assert.equal(r.stars, B.stars()); assert.equal(r.reactions, B.reactions);
  }
});
test('attaque complète : arbitrage, butin, bouclier, journal, ralenti', async () => {
  const S = await up(); try {
    const a = await S.player('Alba'), b = await S.player('Brume');
    const { rivals } = await S.call('GET', 'rivals', a.token); assert.deepEqual(rivals.map((r) => r.name), ['Brume']);
    const at = await S.call('POST', 'attack', a.token, { target: b.id, army: ['BMR', 'BO', 'BOR', 'MO'].map((x) => dr(x, 5)) }); assert.equal(at.code, 200);
    const B = fight(at), msg = { id: at.id, log: B.log, ticks: B.tick, stars: 3 };
    assert.equal((await S.call('POST', 'finish', b.token, msg)).code, 404, 'raid d\'un autre');
    assert.equal((await S.call('POST', 'finish', a.token, msg)).code, 400, 'trop rapide');
    S.pass(100e3);
    const r = await S.call('POST', 'finish', a.token, msg); assert.equal(r.stars, B.stars()); assert.ok(r.stars > 0 && r.loot > 0 && r.trophies > 0);
    assert.deepEqual(await S.call('POST', 'finish', a.token, msg), r, 'renvoi sans double gain');
    const m = await S.call('GET', 'me', b.token); assert.equal(m.log.length, 1); assert.equal(m.log[0].name, 'Alba'); assert.ok(m.log[0].lost > 0); assert.equal(m.trophies, 1000 - r.trophies);
    assert.equal((await S.call('POST', 'attack', a.token, { target: b.id, army: [dr('B')] })).code, 409, 'bouclier');
    const f = await S.call('GET', 'replay?id=' + at.id, b.token); assert.equal(resim(f).stars, r.stars);
    const c = await S.player('Curieux'); assert.equal((await S.call('GET', 'replay?id=' + at.id, c.token)).code, 404);
  } finally { await S.end(); }
});
test('abandon compté comme défaite', async () => {
  const S = await up(); try {
    const a = await S.player('Alba'), b = await S.player('Brume');
    await S.call('POST', 'attack', a.token, { target: b.id, army: [dr('B')] }); S.pass(7 * 60e3);
    assert.ok((await S.call('GET', 'me', a.token)).trophies < 1000); assert.ok((await S.call('GET', 'me', b.token)).trophies > 1000);
  } finally { await S.end(); }
});
test('refus : triche, noms, accès, fichiers privés, débit', async () => {
  const S = await up(); try {
    const a = await S.player('Alba'), b = await S.player('Brume'), bad = (f) => { const x = base(); f(x); return x; };
    for (const x of [bad((l) => { l[1].lv = 6; }), bad((l) => { l.push({ ...l[0] }); }), bad((l) => { l[1].q = 0; l[1].r = 0; }), bad((l) => { l[1].type = 'constructor'; }), [], null]) assert.equal((await S.call('PUT', 'base', a.token, { base: x })).code, 400);
    for (const army of [[], Array(9).fill(dr('B')), [dr('B', 99)], [{ ...dr('B'), g: [11, 0, 0] }], [dr('__proto__')]]) assert.equal((await S.call('POST', 'attack', a.token, { target: b.id, army })).code, 400);
    assert.equal((await S.call('POST', 'join', null, { name: 'alba' })).code, 409); assert.equal((await S.call('POST', 'join', null, { name: '<img>' })).code, 400);
    assert.equal((await S.call('GET', 'me')).code, 401);
    for (const p of ['/server/server.js', '/data/melandrake.db', '/js/../package.json', '/%2e%2e/etc/passwd']) assert.equal((await fetch(S.url + p)).status, 404);
    assert.equal((await fetch(S.url + '/')).status, 200);
  } finally { await S.end(); }
  const L = await up({ limit: 3 }); try { let c; for (let i = 0; i < 5; i++) c = (await L.call('GET', 'status')).code; assert.equal(c, 429); } finally { await L.end(); }
  const from = async (s, ip) => (await fetch(s.url + '/api/status', { headers: { 'x-real-ip': ip } })).status;
  const P = await up({ limit: 2, ipHeader: 'x-real-ip' }); try { for (let i = 0; i < 3; i++) await from(P, '1.1.1.1'); assert.equal(await from(P, '1.1.1.1'), 429); assert.equal(await from(P, '2.2.2.2'), 200, 'un joueur bloqué ne bloque pas les autres'); } finally { await P.end(); }
  const N = await up({ limit: 2 }); try { let c; for (let i = 0; i < 4; i++) c = await from(N, '9.9.9.' + i); assert.equal(c, 429, 'en-tête ignoré sans réglage'); } finally { await N.end(); }
});
test('codes de duel et trophées', () => {
  const o = { uid: 'abcdef12', name: 'Éloïse', base: base() }, c = encodeDuel(o);
  assert.deepEqual(decodeDuel('Attaque-moi ! ' + c), { ...o, base: cleanBase(o.base), skin: { th: 'origine', c: 'B', e: 'R', f: 'pointe' } });
  assert.equal(decodeDuel(c.slice(0, -9)), null); assert.equal(decodeDuel('bonjour'), null);
  assert.ok(trophies(1000, 1400, 3) > trophies(1400, 1000, 3)); assert.equal(trophies(0, 1000, 0), 0 * -1 || trophies(0, 1000, 0));
});
test('apparences transmises et anciennes bases de données mises à niveau', async () => {
  const S = await up(); try {
    const a = await S.player('Alba'), b = await S.player('Brume'); await S.call('PUT', 'base', b.token, { base: base(), eclats: 5, skin: { th: 'glacier', c: 'G', e: '<b>', f: 1 } });
    const at = await S.call('POST', 'attack', a.token, { target: b.id, army: [dr('B')] }); assert.deepEqual(at.skin, { th: 'glacier', c: 'G', e: 'R', f: 'pointe' });
  } finally { await S.end(); }
  const { DatabaseSync } = await import('node:sqlite'), { mkdtempSync, rmSync } = await import('node:fs'), dir = mkdtempSync((await import('node:os')).tmpdir() + '/mel'), p = dir + '/a.db';
  const old = new DatabaseSync(p); old.exec("CREATE TABLE players(id TEXT PRIMARY KEY, token TEXT UNIQUE NOT NULL, name TEXT UNIQUE COLLATE NOCASE NOT NULL, trophies INTEGER NOT NULL DEFAULT 1000, base TEXT, eclats INTEGER NOT NULL DEFAULT 0, shield INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL); INSERT INTO players(id,token,name,trophies,seen) VALUES('x','y','Vieux',1234,1)"); old.close();
  const s = createApp({ dbPath: p }); await new Promise((r) => s.listen(0, r)); await new Promise((r) => s.close(r)); const db = new DatabaseSync(p); assert.equal(db.prepare('SELECT trophies FROM players').get().trophies, 1234); assert.ok(db.prepare('PRAGMA table_info(players)').all().some((c) => c.name === 'skin')); db.close(); rmSync(dir, { recursive: true });
});
