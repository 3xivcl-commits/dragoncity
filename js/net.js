// Liaison avec le serveur multijoueur. Sans serveur, le jeu continue et seuls les duels par code restent.
const KEY = 'melandrake.compte';
export const net = { online: false, token: null, me: null, rivals: null };
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const write = (t) => { try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch { /* compte gardé en mémoire */ } };

export async function api(method, path, body) {
  let r, o;
  try { r = await fetch('api/' + path, { method, signal: AbortSignal.timeout(12000), headers: net.token ? { authorization: 'Bearer ' + net.token } : {}, body: body && JSON.stringify(body) }); o = await r.json(); }
  catch { throw Object.assign(new Error('Serveur injoignable. Vérifie ta connexion.'), { code: 0 }); }
  if (r.status === 401) { net.token = null; net.me = null; write(null); }
  if (!r.ok) throw Object.assign(new Error(o?.err || 'Erreur du serveur.'), { code: r.status });
  return o;
}
export async function connect() {
  net.token = read();
  try { net.online = (await api('GET', 'status')).melandrake === 1; } catch { net.online = false; }
  return net.online;
}
export async function join(name) { const r = await api('POST', 'join', { name }); net.token = r.token; write(r.token); return r; }
export async function refresh(rivals) {
  net.me = await api('GET', 'me'); if (rivals || !net.rivals) net.rivals = (await api('GET', 'rivals')).rivals;
}
