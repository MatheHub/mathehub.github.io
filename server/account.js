/* Mathe Hub – account con passkey, sincronizzazione tra dispositivi e messaggi di supporto.
   - Niente email: si entra con una passkey (Face ID, Touch ID, impronta), con un codice di 6 cifre
     mostrato da un dispositivo già collegato, oppure con nome utente e password (facoltativa).
   - Il server conserva: la chiave pubblica della passkey, il nome scelto, i dati dell'app
     (semestre, corsi, serie, piano), i messaggi. Mai la chiave Moodle.
   Chiavi nel KV:
     user:<uid>  {name, created, creds:[credId]}        cred:<credId> {uid, jwk, alg, created, label}
     ses:<hash>  {uid, at} (scade da sola)               data:<uid>   {rev, at, data}
     msg:<at>:<id> messaggio                             rl:<chiave>  contatore anti-abuso (scade)
     un:<nome utente> uid                                lk:<codice>  {uid, used} codice di collegamento (5 minuti)
     La password non è mai salvata: in user.pw ci sono solo sale e hash PBKDF2-SHA256. */
import { b64u, ub64u, concat, sendPush } from './webpush.js';

const enc = new TextEncoder();
const sha256 = async (b) => new Uint8Array(await crypto.subtle.digest('SHA-256', typeof b === 'string' ? enc.encode(b) : b));
const hex = (u8) => [...u8].map((b) => b.toString(16).padStart(2, '0')).join('');
const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
const str = (s, n) => String(s ?? '').slice(0, n);
const eq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

/* ---------- CBOR minimo (solo quello che usano le passkey) ---------- */
function cbor(buf) {
  let p = 0;
  const len = (ai) => {
    if (ai < 24) return ai;
    if (ai === 24) return buf[p++];
    if (ai === 25) { const v = (buf[p] << 8) | buf[p + 1]; p += 2; return v; }
    if (ai === 26) { const v = ((buf[p] << 24) >>> 0) + (buf[p + 1] << 16) + (buf[p + 2] << 8) + buf[p + 3]; p += 4; return v; }
    throw new Error('cbor-len');
  };
  const item = () => {
    const b = buf[p++], mt = b >> 5, n = len(b & 31);
    switch (mt) {
      case 0: return n;
      case 1: return -1 - n;
      case 2: { const v = buf.slice(p, p + n); p += n; return v; }
      case 3: { const v = new TextDecoder().decode(buf.slice(p, p + n)); p += n; return v; }
      case 4: { const a = []; for (let i = 0; i < n; i++) a.push(item()); return a; }
      case 5: { const m = new Map(); for (let i = 0; i < n; i++) { const k = item(); m.set(k, item()); } return m; }
      case 7: return n === 20 ? false : n === 21 ? true : null;
      default: throw new Error('cbor-type');
    }
  };
  const v = item();
  return { v, end: p };
}

// Chiave pubblica COSE → JWK per WebCrypto (ES256 e RS256: quelle di Apple, Google, Microsoft).
function coseToJwk(m) {
  const alg = m.get(3);
  if (m.get(1) === 2 && alg === -7) return { alg, jwk: { kty: 'EC', crv: 'P-256', x: b64u(m.get(-2)), y: b64u(m.get(-3)), ext: true } };
  if (m.get(1) === 3 && alg === -257) return { alg, jwk: { kty: 'RSA', n: b64u(m.get(-1)), e: b64u(m.get(-2)), alg: 'RS256', ext: true } };
  throw new Error('alg');
}
// Firma ECDSA in DER → r||s (64 byte) come vuole WebCrypto.
function derToRaw(der) {
  let p = 2;
  if (der[1] & 0x80) p += der[1] & 0x7f;
  const int = () => { p++; const l = der[p++]; let v = der.slice(p, p + l); p += l; while (v.length > 32 && v[0] === 0) v = v.slice(1); const o = new Uint8Array(32); o.set(v, 32 - v.length); return o; };
  return concat(int(), int());
}

/* ---------- Sfide firmate (niente KV: scadono dopo 5 minuti) ---------- */
async function hmacKey(env) {
  return crypto.subtle.importKey('raw', enc.encode(env.AUTH_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
async function makeChallenge(env, payload) {
  const body = b64u(enc.encode(JSON.stringify({ ...payload, t: Date.now(), r: b64u(rnd(16)) })));
  const sig = b64u(new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(body))));
  return b64u(enc.encode(body + '.' + sig)); // è questa la challenge passata al telefono
}
async function readChallenge(env, ch, kind) {
  const [body, sig] = new TextDecoder().decode(ub64u(ch)).split('.');
  if (!body || !sig) throw new Error('challenge');
  const ok = await crypto.subtle.verify('HMAC', await hmacKey(env), ub64u(sig), enc.encode(body));
  const p = JSON.parse(new TextDecoder().decode(ub64u(body)));
  if (!ok || p.k !== kind || Date.now() - p.t > 5 * 60e3) throw new Error('challenge');
  return p;
}
const rpId = (env) => new URL(env.APP_ORIGIN).hostname;

function checkClient(env, clientDataJSON, type) {
  const c = JSON.parse(new TextDecoder().decode(clientDataJSON));
  if (c.type !== type || c.origin !== env.APP_ORIGIN) throw new Error('client');
  return c;
}
async function checkAuthData(env, ad) {
  if (!eq(ad.slice(0, 32), await sha256(rpId(env)))) throw new Error('rp');
  if (!(ad[32] & 1)) throw new Error('presence');
}

/* ---------- Sessioni ---------- */
const SES_TTL = 400 * 86400;
async function newSession(env, uid) {
  const token = b64u(rnd(32));
  await env.SUBS.put('ses:' + hex(await sha256(token)), JSON.stringify({ uid, at: Date.now() }), { expirationTtl: SES_TTL });
  return token;
}
async function whoami(env, req) {
  const m = (req.headers.get('Authorization') || '').match(/^Bearer ([\w-]{20,80})$/);
  if (!m) return null;
  const ses = await env.SUBS.get('ses:' + hex(await sha256(m[1])), 'json');
  if (!ses) return null;
  const user = await env.SUBS.get('user:' + ses.uid, 'json');
  return user ? { uid: ses.uid, user, key: 'ses:' + hex(await sha256(m[1])) } : null;
}
const isAdmin = (env, uid) => String(env.ADMIN_UIDS || '').split(',').map((s) => s.trim()).filter(Boolean).includes(uid);

// Limite di richieste: n per finestra (secondi), contato nel KV.
async function limited(env, key, n, win) {
  const k = 'rl:' + key, c = +(await env.SUBS.get(k)) || 0;
  if (c >= n) return true;
  await env.SUBS.put(k, String(c + 1), { expirationTtl: Math.max(60, win) });
  return false;
}

async function pushTo(env, subKeyName, m) {
  const rec = subKeyName && (await env.SUBS.get(subKeyName, 'json'));
  if (!rec) return;
  const s = await sendPush(rec.sub, m, env, 'high').catch(() => 0);
  if (s === 404 || s === 410) await env.SUBS.delete(subKeyName);
}
async function pushAdmins(env, m) {
  let cursor;
  do {
    const page = await env.SUBS.list({ prefix: 'sub:', cursor });
    for (const k of page.keys) {
      const r = await env.SUBS.get(k.name, 'json');
      if (r && r.admin && isAdmin(env, r.admin)) await pushTo(env, k.name, m);
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
}
export async function endpointKey(endpoint) {
  return 'sub:' + hex(await sha256(String(endpoint))).slice(0, 40);
}

/* ---------- Password (facoltativa) ---------- */
const PW_ITER = 100000; // il massimo che permette WebCrypto nei Worker
async function pwHash(password, salt, iter = PW_ITER) {
  const k = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, k, 256));
}
const normUser = (u) => str(u, 40).trim().toLowerCase();
const okUser = (u) => /^[a-z0-9][a-z0-9._-]{2,29}$/.test(u);
const okPw = (p) => typeof p === 'string' && p.length >= 8 && p.length <= 200;
async function setPassword(env, uid, user, username, password) {
  const salt = rnd(16);
  if (user.pw && user.pw.u !== username) await env.SUBS.delete('un:' + user.pw.u);
  user.pw = { u: username, s: b64u(salt), h: b64u(await pwHash(password, salt)), i: PW_ITER, at: Date.now() };
  await env.SUBS.put('un:' + username, uid);
  await env.SUBS.put('user:' + uid, JSON.stringify(user));
}
// Confronto a tempo costante.
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };

/* ---------- Richieste ---------- */
export async function handleAccount(req, env, url, json) {
  const path = url.pathname, ip = req.headers.get('CF-Connecting-IP') || 'x';
  const body = async () => { try { return await req.json(); } catch (e) { return {}; } };
  const me = await whoami(env, req);

  // Trasloco al nuovo indirizzo. Il vecchio sito deposita i dati (e, se c'è, l'account) sotto un codice
  // casuale valido 10 minuti e usabile una volta sola; il nuovo sito lo ritira. La chiave Moodle non passa di qui.
  if (path === '/move/put') {
    if (!env.IS_OLD) return json({ error: 'origin' }, 403);
    if (await limited(env, 'mv:' + ip, 30, 3600)) return json({ error: 'wait' }, 429);
    const raw = await req.text();
    if (raw.length > 400 * 1024) return json({ error: 'size' }, 413);
    let b; try { b = JSON.parse(raw); } catch (e) { return json({ error: 'json' }, 400); }
    // Senza dati va bene solo con un account (accesso con la vecchia passkey da un dispositivo senza dati): i dati arrivano dall'account.
    const okData = b && b.data && typeof b.data === 'object' && !Array.isArray(b.data);
    if (!b || (!okData && !(me && b.data === null))) return json({ error: 'data' }, 400);
    const acc = b.acc && typeof b.acc === 'object' ? { rev: +b.acc.rev || 0, dirty: !!b.acc.dirty, mt: str(b.acc.mt, 40), admin: !!b.acc.admin } : null;
    const rec = { data: okData ? b.data : null, acc: me ? acc : null, uid: me ? me.uid : null, moodle: !!b.moodle, push: !!b.push, tour: str(b.tour, 12) };
    const code = b64u(rnd(18));
    await env.SUBS.put('mv:' + hex(await sha256(code)), JSON.stringify(rec), { expirationTtl: 600 });
    return json({ code });
  }
  if (path === '/move/take') {
    if (env.IS_OLD) return json({ error: 'origin' }, 403);
    if (await limited(env, 'mvt:' + ip, 30, 3600)) return json({ error: 'wait' }, 429);
    const b = await body(), k = 'mv:' + hex(await sha256(str(b.code, 40)));
    const rec = await env.SUBS.get(k, 'json');
    if (!rec) return json({ error: 'code' }, 404);
    await env.SUBS.delete(k);
    const user = rec.uid && (await env.SUBS.get('user:' + rec.uid, 'json'));
    const out = { data: rec.data, moodle: rec.moodle, push: rec.push, tour: rec.tour };
    if (user) Object.assign(out, { token: await newSession(env, rec.uid), uid: rec.uid, name: user.name, acc: rec.acc });
    return json(out);
  }

  // Nuova passkey: per un account nuovo o (con sessione) in più per quello esistente.
  if (path === '/auth/reg/start') {
    if (await limited(env, 'reg:' + ip, 20, 3600)) return json({ error: 'wait' }, 429);
    const b = await body();
    const uid = me ? me.uid : b64u(rnd(16));
    const name = me ? me.user.name : str(b.name, 40).trim() || 'Mathe Hub';
    const creds = me ? me.user.creds : [];
    return json({
      challenge: await makeChallenge(env, { k: 'reg', u: uid, n: name }),
      rp: { id: rpId(env), name: 'Mathe Hub' }, user: { id: uid, name, displayName: name }, exclude: creds,
    });
  }
  if (path === '/auth/reg/finish') {
    const b = await body();
    try {
      const cd = ub64u(b.clientDataJSON), c = checkClient(env, cd, 'webauthn.create');
      const p = await readChallenge(env, c.challenge, 'reg');
      if (me && me.uid !== p.u) throw new Error('user');
      const att = cbor(ub64u(b.attestationObject)).v, ad = att.get('authData');
      await checkAuthData(env, ad);
      if (!(ad[32] & 0x40)) throw new Error('attested');
      const idLen = (ad[53] << 8) | ad[54], credId = b64u(ad.slice(55, 55 + idLen));
      const key = coseToJwk(cbor(ad.slice(55 + idLen)).v);
      if (credId !== b.id) throw new Error('id');
      if (await env.SUBS.get('cred:' + credId)) throw new Error('exists');
      const user = (await env.SUBS.get('user:' + p.u, 'json')) || { name: p.n, created: Date.now(), creds: [] };
      if (user.creds.length >= 10) throw new Error('many');
      user.creds.push(credId);
      await env.SUBS.put('cred:' + credId, JSON.stringify({ uid: p.u, ...key, created: Date.now(), label: str(b.label, 60) }));
      await env.SUBS.put('user:' + p.u, JSON.stringify(user));
      const token = me ? null : await newSession(env, p.u);
      return json({ ok: true, token, uid: p.u, name: user.name, admin: isAdmin(env, p.u) });
    } catch (e) { console.log('registrazione rifiutata:', e.message, req.headers.get('User-Agent')); return json({ error: 'passkey', why: e.message }, 400); }
  }
  if (path === '/auth/login/start') {
    if (await limited(env, 'login:' + ip, 60, 3600)) return json({ error: 'wait' }, 429);
    return json({ challenge: await makeChallenge(env, { k: 'login' }), rpId: rpId(env) });
  }
  if (path === '/auth/login/finish') {
    const b = await body();
    try {
      const cd = ub64u(b.clientDataJSON), c = checkClient(env, cd, 'webauthn.get');
      await readChallenge(env, c.challenge, 'login');
      const cred = await env.SUBS.get('cred:' + str(b.id, 400), 'json');
      if (!cred) { console.log('login: passkey sconosciuta', req.headers.get('User-Agent')); return json({ error: 'unknown' }, 404); }
      const ad = ub64u(b.authenticatorData);
      await checkAuthData(env, ad);
      const signed = concat(ad, await sha256(cd));
      const es = cred.alg === -7;
      const pub = await crypto.subtle.importKey('jwk', cred.jwk, es ? { name: 'ECDSA', namedCurve: 'P-256' } : { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
      const sig = ub64u(b.signature);
      const ok = await crypto.subtle.verify(es ? { name: 'ECDSA', hash: 'SHA-256' } : 'RSASSA-PKCS1-v1_5', pub, es ? derToRaw(sig) : sig, signed);
      if (!ok) throw new Error('signature');
      const user = await env.SUBS.get('user:' + cred.uid, 'json');
      if (!user) return json({ error: 'unknown' }, 404);
      return json({ ok: true, token: await newSession(env, cred.uid), uid: cred.uid, name: user.name, admin: isAdmin(env, cred.uid) });
    } catch (e) { console.log('login rifiutato:', e.message, req.headers.get('User-Agent')); return json({ error: 'passkey', why: e.message }, 400); }
  }

  // Account nuovo con nome utente e password (per chi non può o non vuole usare una passkey).
  if (path === '/auth/pw/register') {
    if (me) return json({ error: 'logged' }, 400);
    if (await limited(env, 'reg:' + ip, 20, 3600)) return json({ error: 'wait' }, 429);
    const b = await body(), u = normUser(b.user), name = str(b.name, 40).trim() || 'Mathe Hub';
    if (!okUser(u)) return json({ error: 'user' }, 400);
    if (!okPw(b.password)) return json({ error: 'password' }, 400);
    if (await env.SUBS.get('un:' + u)) return json({ error: 'taken' }, 409);
    const uid = b64u(rnd(16)), user = { name, created: Date.now(), creds: [] };
    await setPassword(env, uid, user, u, b.password);
    return json({ ok: true, token: await newSession(env, uid), uid, name, admin: isAdmin(env, uid) });
  }
  if (path === '/auth/pw/login') {
    const b = await body(), u = normUser(b.user);
    if (await limited(env, 'pwip:' + ip, 30, 3600) || await limited(env, 'pwu:' + u, 10, 3600)) return json({ error: 'wait' }, 429);
    const uid = okUser(u) && (await env.SUBS.get('un:' + u));
    const user = uid && (await env.SUBS.get('user:' + uid, 'json'));
    // Anche se il nome non esiste si calcola un hash, così la risposta non dice quali nomi esistono.
    const pw = user && user.pw && user.pw.u === u ? user.pw : { s: b64u(rnd(16)), h: '', i: PW_ITER };
    const h = await pwHash(String(b.password || '').slice(0, 200), ub64u(pw.s), pw.i);
    if (!pw.h || !same(h, ub64u(pw.h))) return json({ error: 'wrong' }, 401);
    return json({ ok: true, token: await newSession(env, uid), uid, name: user.name, admin: isAdmin(env, uid) });
  }
  // Codice di collegamento: un dispositivo collegato lo chiede, l'altro lo scrive entro 5 minuti (una volta sola).
  if (path === '/link/take') {
    if (await limited(env, 'lkt:' + ip, 15, 3600) || await limited(env, 'lkg', 600, 3600)) return json({ error: 'wait' }, 429);
    const b = await body(), code = String(b.code || '').replace(/\D/g, '');
    if (code.length !== 6) return json({ error: 'code' }, 404);
    const rec = await env.SUBS.get('lk:' + code, 'json');
    if (!rec || rec.used) return json({ error: 'code' }, 404);
    await env.SUBS.put('lk:' + code, JSON.stringify({ ...rec, used: Date.now() }), { expirationTtl: 300 });
    const user = await env.SUBS.get('user:' + rec.uid, 'json');
    if (!user) return json({ error: 'code' }, 404);
    return json({ ok: true, token: await newSession(env, rec.uid), uid: rec.uid, name: user.name, admin: isAdmin(env, rec.uid) });
  }

  // Messaggi: si possono mandare anche senza account (la «conversazione» è un codice casuale del dispositivo).
  if (path === '/msg' && req.method === 'POST') {
    const b = await body();
    const thread = str(b.thread, 40);
    if (!/^[\w-]{16,40}$/.test(thread) || !str(b.text, 4000).trim()) return json({ error: 'input' }, 400);
    if (await limited(env, 'msg:' + ip, 12, 3600) || await limited(env, 'msgt:' + thread, 30, 86400)) return json({ error: 'wait' }, 429);
    const at = Date.now(), id = b64u(rnd(6));
    const m = {
      id, at, thread, uid: me ? me.uid : '', name: me ? me.user.name : '',
      kind: ['bug', 'course', 'question', 'idea'].includes(b.kind) ? b.kind : 'question',
      course: str(b.course, 140), courseId: str(b.courseId, 40), text: str(b.text, 4000).trim(), contact: str(b.contact, 120),
      lang: ['it', 'de', 'en'].includes(b.lang) ? b.lang : 'it', ver: str(b.ver, 20), ua: str(req.headers.get('User-Agent'), 160),
      sub: b.endpoint ? await endpointKey(b.endpoint) : '', replies: [], done: false,
    };
    await env.SUBS.put(`msg:${String(at).padStart(14, '0')}:${id}`, JSON.stringify(m));
    await pushAdmins(env, { title: `✉ ${{ bug: 'Problema', course: 'Pagina corso', question: 'Domanda', idea: 'Idea' }[m.kind]}${m.course ? ' · ' + m.course : ''}`, body: m.text.slice(0, 160), url: '#/inbox', tag: 'msg-' + id });
    return json({ ok: true, id });
  }
  if (path === '/msg' && req.method === 'GET') {
    const thread = str(url.searchParams.get('thread'), 40);
    if (!/^[\w-]{16,40}$/.test(thread)) return json({ error: 'input' }, 400);
    return json({ msgs: (await allMsgs(env)).filter((m) => m.thread === thread).map(pub) });
  }

  // Da qui in poi serve l'account.
  if (!me) return json({ error: 'login' }, 401);

  if (path === '/me' && req.method === 'GET') {
    const creds = [];
    for (const id of me.user.creds) { const c = await env.SUBS.get('cred:' + id, 'json'); if (c) creds.push({ id, created: c.created, label: c.label }); }
    return json({ uid: me.uid, name: me.user.name, admin: isAdmin(env, me.uid), creds, user: me.user.pw ? me.user.pw.u : '' });
  }
  if (path === '/me/logout') { await env.SUBS.delete(me.key); return json({ ok: true }); }
  if (path === '/me/delete') {
    for (const id of me.user.creds) await env.SUBS.delete('cred:' + id);
    if (me.user.pw) await env.SUBS.delete('un:' + me.user.pw.u);
    await env.SUBS.delete('data:' + me.uid); await env.SUBS.delete('user:' + me.uid); await env.SUBS.delete(me.key);
    return json({ ok: true });
  }
  if (path === '/me/passkey-del') {
    const b = await body(), id = str(b.id, 400);
    if (!me.user.creds.includes(id) || (me.user.creds.length < 2 && !me.user.pw)) return json({ error: 'last' }, 400);
    me.user.creds = me.user.creds.filter((x) => x !== id);
    await env.SUBS.delete('cred:' + id); await env.SUBS.put('user:' + me.uid, JSON.stringify(me.user));
    return json({ ok: true });
  }

  if (path === '/link/start') {
    if (await limited(env, 'lks:' + me.uid, 20, 3600)) return json({ error: 'wait' }, 429);
    let code;
    for (let i = 0; i < 5 && !code; i++) {
      const n = new Uint32Array(rnd(4).buffer)[0] % 1000000, c = String(n).padStart(6, '0');
      if (!(await env.SUBS.get('lk:' + c))) code = c;
    }
    if (!code) return json({ error: 'busy' }, 503);
    await env.SUBS.put('lk:' + code, JSON.stringify({ uid: me.uid, at: Date.now() }), { expirationTtl: 300 });
    return json({ code, ttl: 300 });
  }
  if (path === '/link/status') {
    const b = await body(), rec = await env.SUBS.get('lk:' + String(b.code || '').replace(/\D/g, ''), 'json');
    return json({ used: !!(rec && rec.uid === me.uid && rec.used), alive: !!rec });
  }
  if (path === '/me/password') {
    if (await limited(env, 'pws:' + me.uid, 20, 3600)) return json({ error: 'wait' }, 429);
    const b = await body(), u = normUser(b.user || (me.user.pw && me.user.pw.u));
    if (!okUser(u)) return json({ error: 'user' }, 400);
    if (!okPw(b.password)) return json({ error: 'password' }, 400);
    const owner = await env.SUBS.get('un:' + u);
    if (owner && owner !== me.uid) return json({ error: 'taken' }, 409);
    await setPassword(env, me.uid, me.user, u, b.password);
    return json({ ok: true, user: u });
  }
  if (path === '/me/password-del') {
    if (!me.user.pw) return json({ ok: true });
    if (!me.user.creds.length) return json({ error: 'last' }, 400);
    await env.SUBS.delete('un:' + me.user.pw.u); delete me.user.pw;
    await env.SUBS.put('user:' + me.uid, JSON.stringify(me.user));
    return json({ ok: true });
  }

  // Sincronizzazione: una copia dei dati con un numero di revisione; vince chi scrive per ultimo,
  // ma chi scrive deve dire su quale revisione si basa (altrimenti riceve quella più nuova).
  if (path === '/sync' && req.method === 'GET') {
    return json((await env.SUBS.get('data:' + me.uid, 'json')) || { rev: 0, at: 0, data: null });
  }
  if (path === '/sync' && req.method === 'POST') {
    const b = await body();
    const raw = JSON.stringify(b.data || null);
    if (!b.data || typeof b.data !== 'object' || raw.length > 900000) return json({ error: 'data' }, 400);
    const cur = (await env.SUBS.get('data:' + me.uid, 'json')) || { rev: 0 };
    if (!b.force && +b.base !== cur.rev) return json({ error: 'conflict', ...cur }, 409);
    const next = { rev: cur.rev + 1, at: Date.now(), data: b.data };
    await env.SUBS.put('data:' + me.uid, JSON.stringify(next));
    return json({ ok: true, rev: next.rev, at: next.at });
  }

  // Amministratore (il gestore dell'app): legge i messaggi, risponde, li archivia.
  if (path.startsWith('/admin/')) {
    if (!isAdmin(env, me.uid)) return json({ error: 'admin' }, 403);
    if (path === '/admin/msgs') return json({ msgs: (await allMsgs(env)).reverse() });
    if (path === '/admin/pushme') {
      const b = await body(), k = await endpointKey(b.endpoint || ''), rec = await env.SUBS.get(k, 'json');
      if (!rec) return json({ error: 'push' }, 404);
      rec.admin = me.uid; await env.SUBS.put(k, JSON.stringify(rec));
      return json({ ok: true });
    }
    const b = await body(), key = await msgKey(env, str(b.id, 20));
    if (!key) return json({ error: 'unknown' }, 404);
    const m = await env.SUBS.get(key, 'json');
    if (path === '/admin/reply') {
      const text = str(b.text, 4000).trim(); if (!text) return json({ error: 'input' }, 400);
      m.replies.push({ at: Date.now(), text }); m.done = true;
      await env.SUBS.put(key, JSON.stringify(m));
      const T = { it: 'Risposta da Mathe Hub', de: 'Antwort von Mathe Hub', en: 'Reply from Mathe Hub' }[m.lang];
      await pushTo(env, m.sub, { title: T, body: text.slice(0, 160), url: '#/contact', tag: 'reply-' + m.id });
      return json({ ok: true });
    }
    if (path === '/admin/done') { m.done = !!b.done; await env.SUBS.put(key, JSON.stringify(m)); return json({ ok: true }); }
    if (path === '/admin/delete') { await env.SUBS.delete(key); return json({ ok: true }); }
  }
  return json({ error: 'path' }, 404);
}

const pub = (m) => ({ id: m.id, at: m.at, kind: m.kind, course: m.course, text: m.text, replies: m.replies, done: m.done });
async function allMsgs(env) {
  const out = [];
  let cursor;
  do {
    const page = await env.SUBS.list({ prefix: 'msg:', cursor });
    for (const k of page.keys) { const m = await env.SUBS.get(k.name, 'json'); if (m) out.push(m); }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  return out;
}
async function msgKey(env, id) {
  let cursor;
  do {
    const page = await env.SUBS.list({ prefix: 'msg:', cursor });
    const k = page.keys.find((x) => x.name.endsWith(':' + id));
    if (k) return k.name;
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  return null;
}
