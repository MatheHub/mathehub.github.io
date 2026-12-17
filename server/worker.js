/* Mathe Hub – server delle notifiche (Cloudflare Worker).
   - L'app registra il telefono (abbonamento push), i corsi seguiti e i promemoria già calcolati.
   - Ogni 15 minuti il server invia i promemoria scaduti e avvisa dei file nuovi sui siti dei corsi,
     leggendo i file pubblici che GitHub Actions aggiorna in data/courses/.
   Non riceve né salva chiavi Moodle, voti o il backup: solo ciò che serve per le notifiche. */
import { sendPush } from './webpush.js';
import { handleAccount } from './account.js';

const PUSH_HOSTS = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const TXT = {
  it: { files: (n) => (n === 1 ? '1 file nuovo' : `${n} file nuovi`), taFiles: (n) => (n === 1 ? '1 file nuovo del tuo TA' : `${n} file nuovi del tuo TA`), test: 'Notifiche attive', testBody: 'Da ora Mathe Hub ti avvisa qui.' },
  de: { files: (n) => (n === 1 ? '1 neue Datei' : `${n} neue Dateien`), taFiles: (n) => (n === 1 ? '1 neue Datei deiner Übungsleitung' : `${n} neue Dateien deiner Übungsleitung`), test: 'Mitteilungen aktiv', testBody: 'Ab jetzt meldet sich Mathe Hub hier.' },
  en: { files: (n) => (n === 1 ? '1 new file' : `${n} new files`), taFiles: (n) => (n === 1 ? '1 new file from your TA' : `${n} new files from your TA`), test: 'Notifications on', testBody: 'From now on Mathe Hub will notify you here.' },
};

const cors = (env) => ({
  'Access-Control-Allow-Origin': env.APP_ORIGIN,
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
});
const json = (env, data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...cors(env) } });

async function subKey(endpoint) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return 'sub:' + [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
}
const str = (s, n) => String(s ?? '').slice(0, n);
// Cartella del proprio TA (token Polybox o pagina del gruppo): solo i file del TA scelto danno un avviso.
// Il TA di un file: il primo pezzo della sua cartella ("Y. Huang / Notes") confrontato con il nome del TA del gruppo.
const taWords = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[-_]/g, ' ').replace(/[^a-z. ]/g, ' ').split(/\s+/).filter((w) => w && w !== '.');
function taNameMatch(folder, name) {
  const fw = taWords(String(folder || '').split('/')[0]), nw = taWords(name).map((w) => w.replace(/\./g, ''));
  if (!fw.length || !nw.length) return false;
  let full = 0;
  for (const w0 of fw) {
    const w = w0.replace(/\./g, ''); if (!w) continue;
    if (w0.endsWith('.') || w.length === 1) { if (!nw.some((x) => x[0] === w[0])) return false; }
    else if (nw.includes(w)) full++;
    else return false;
  }
  return full > 0;
}
function cleanTA(x) {
  if (!x) return null;
  if (typeof x.name === 'string' && taWords(x.name).length) return { name: str(x.name, 80) };
  if (/^[A-Za-z0-9]{5,40}$/.test(x.tok || '')) return { tok: x.tok };
  try { const u = new URL(x.dir); if (u.protocol === 'https:' && /(^|\.)ethz\.ch$/.test(u.hostname)) return { dir: str(u.href, 300) }; } catch (e) { /* non valido */ }
  return null;
}
const taMatch = (ta, f) => !!ta && (ta.name ? taNameMatch(f.folder, ta.name) : ta.tok ? f.url.includes('/s/' + ta.tok) : f.url.startsWith(ta.dir));
// Per ogni corso: il materiale del corso se c.f (vecchie app: sempre), quello dei TA solo dal proprio TA.
const wantFile = (c, f) => (f.cat === 'ta' ? taMatch(c.ta, f) : c.f !== 0);

// Controlla e ripulisce quello che arriva dall'app: niente altro viene salvato.
function cleanSub(b) {
  const s = b && b.sub;
  let host = '';
  try { const u = new URL(s.endpoint); if (u.protocol === 'https:') host = u.hostname; } catch (e) { /* indirizzo non valido */ }
  if (!host || !PUSH_HOSTS.test(host) || !s.keys || !s.keys.p256dh || !s.keys.auth) return null;
  const now = Date.now();
  return {
    sub: { endpoint: str(s.endpoint, 600), keys: { p256dh: str(s.keys.p256dh, 120), auth: str(s.keys.auth, 60) } },
    lang: ['it', 'de', 'en'].includes(b.lang) ? b.lang : 'it',
    semkez: /^\d{4}[WS]$/.test(b.semkez) ? b.semkez : '',
    prefs: { files: !!(b.prefs && b.prefs.files) },
    courses: (Array.isArray(b.courses) ? b.courses : []).slice(0, 30)
      .filter((c) => /^[\d-]+L?$/.test(c.n || '')).map((c) => {
        const ta = cleanTA(c.ta);
        return Object.assign({ n: str(c.n, 20), id: str(c.id, 40), t: str(c.t, 120), f: c.f === 0 || c.f === false ? 0 : 1 }, ta ? { ta } : {});
      }),
    rem: (Array.isArray(b.rem) ? b.rem : []).filter((r) => r.t > now && r.t < now + 120 * 864e5).slice(0, 400)
      .map((r) => ({ t: +r.t, title: str(r.title, 140), body: str(r.body, 200), url: str(r.url, 80), k: str(r.k, 20) })),
    updated: now,
  };
}

// File pubblici dei corsi per l'app (i siti ETH non permettono alle app web di leggerli direttamente).
// Solo siti ETH, solo dall'app, niente Moodle (lì l'app usa la chiave dell'utente).
const FILE_HOST = /(^|\.)ethz\.ch$/;
function polyboxDav(u) {
  const m = u.pathname.match(/^\/index\.php\/s\/([A-Za-z0-9]+)/);
  if (u.hostname !== 'polybox.ethz.ch' || !m || !u.searchParams.get('files')) return null;
  const path = `${u.searchParams.get('path') || ''}/${u.searchParams.get('files')}`.replace(/\/+/g, '/').replace(/^\//, '');
  return { url: 'https://polybox.ethz.ch/public.php/webdav/' + path.split('/').map(encodeURIComponent).join('/'), auth: 'Basic ' + btoa(m[1] + ':') };
}
async function proxyFile(req, env, url) {
  if (req.headers.get('Origin') !== env.APP_ORIGIN) return json(env, { error: 'origin' }, 403);
  let u;
  try { u = new URL(url.searchParams.get('u') || ''); } catch (e) { return json(env, { error: 'url' }, 400); }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return json(env, { error: 'url' }, 400);
  if (!FILE_HOST.test(u.hostname) || /moodle/.test(u.hostname)) return json(env, { error: 'host' }, 403);
  const dav = polyboxDav(u);
  const r = await fetch(dav ? dav.url : u.href, { headers: dav ? { Authorization: dav.auth } : {}, redirect: 'follow' });
  let finalHost = '';
  try { finalHost = new URL(r.url).hostname; } catch (e) { /* nessun redirect */ }
  if (!r.ok || (finalHost && !FILE_HOST.test(finalHost))) return json(env, { error: 'upstream', status: r.status }, 502);
  if (+(r.headers.get('Content-Length') || 0) > 80 * 1024 * 1024) return json(env, { error: 'size' }, 413);
  const h = new Headers({ 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream', 'Cache-Control': 'private, max-age=3600', ...cors(env) });
  if (r.headers.get('Content-Length')) h.set('Content-Length', r.headers.get('Content-Length'));
  return new Response(r.body, { status: 200, headers: h });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    // Trasloco: durante il passaggio al nuovo indirizzo il server accetta anche quello vecchio,
    // con le sue passkey (ogni passkey vale solo per l'indirizzo su cui è stata creata).
    const o = req.headers.get('Origin');
    if (o && o !== env.APP_ORIGIN && String(env.OLD_ORIGINS || '').split(',').map((s) => s.trim()).includes(o)) env = Object.assign(Object.create(env), { APP_ORIGIN: o, IS_OLD: '1' });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(env) });
    if (req.method === 'GET' && url.pathname === '/') return json(env, { app: 'mathe-hub-push', key: env.VAPID_PUBLIC });
    if (req.method === 'GET' && url.pathname === '/f') return proxyFile(req, env, url);
    if (/^\/(auth|me|sync|msg|admin|move|link)(\/|$)/.test(url.pathname)) {
      // Da un altro indirizzo: rifiuta, ma in modo che l'app possa leggere il motivo e dirlo.
      if (req.headers.get('Origin') !== env.APP_ORIGIN) return new Response(JSON.stringify({ error: 'origin', app: env.APP_URL || env.APP_ORIGIN }), { status: 403, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization' } });
      return handleAccount(req, env, url, (d, st) => json(env, d, st));
    }
    if (req.method !== 'POST') return json(env, { error: 'method' }, 405);
    if (req.headers.get('Origin') !== env.APP_ORIGIN) return json(env, { error: 'origin' }, 403);
    let b;
    try { b = await req.json(); } catch (e) { return json(env, { error: 'json' }, 400); }

    if (url.pathname === '/sub') {
      const rec = cleanSub(b);
      if (!rec) return json(env, { error: 'subscription' }, 400);
      const key = await subKey(rec.sub.endpoint);
      const old = await env.SUBS.get(key, 'json');
      if (old && old.lastTest) rec.lastTest = old.lastTest;
      if (old && old.admin) rec.admin = old.admin;
      await env.SUBS.put(key, JSON.stringify(rec));
      return json(env, { ok: true, reminders: rec.rem.length });
    }
    if (url.pathname === '/unsub') {
      if (b && b.endpoint) await env.SUBS.delete(await subKey(String(b.endpoint)));
      return json(env, { ok: true });
    }
    if (url.pathname === '/test') {
      const key = await subKey(String((b && b.endpoint) || ''));
      const rec = await env.SUBS.get(key, 'json');
      if (!rec) return json(env, { error: 'unknown' }, 404);
      if (rec.lastTest && Date.now() - rec.lastTest < 60e3) return json(env, { error: 'wait' }, 429);
      rec.lastTest = Date.now();
      await env.SUBS.put(key, JSON.stringify(rec));
      const T = TXT[rec.lang];
      const status = await sendPush(rec.sub, { title: T.test, body: T.testBody, url: '#/settings' }, env, 'high');
      return json(env, { ok: status < 300, status });
    }
    return json(env, { error: 'path' }, 404);
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(tick(env));
  },
};

// Ogni 15 minuti: promemoria arrivati a scadenza e file nuovi sui siti dei corsi.
async function tick(env) {
  const now = Date.now();
  const state = (await env.SUBS.get('state', 'json')) || { last: now - 15 * 60e3, files: {} };
  const from = Math.max(state.last, now - 2 * 3600e3); // dopo un'interruzione non arriva una valanga di avvisi
  const recs = [];
  let cursor;
  do {
    const page = await env.SUBS.list({ prefix: 'sub:', cursor });
    for (const k of page.keys) { const r = await env.SUBS.get(k.name, 'json'); if (r) recs.push([k.name, r]); }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);

  // File nuovi: confronta i file pubblici di ogni corso seguito con l'ultima lettura.
  const newBy = {};
  const wanted = new Set();
  for (const [, r] of recs) if (r.prefs.files && r.semkez) r.courses.forEach((c) => wanted.add(`${r.semkez}/${c.n}`));
  for (const key of wanted) {
    try {
      const res = await fetch(`${env.DATA_URL}/courses/${key}.json?t=${now}`, { cf: { cacheTtl: 0 } });
      if (!res.ok) continue;
      const d = await res.json();
      const files = (d.files || []).filter((f) => f.url && f.cat !== 'submit');
      const urls = files.map((f) => f.url);
      const before = state.files[key];
      if (before) {
        const seen = new Set(before);
        const fresh = files.filter((f) => !seen.has(f.url));
        if (fresh.length) newBy[key] = fresh;
      }
      state.files[key] = urls;
    } catch (e) { /* il corso verrà riletto al prossimo giro */ }
  }

  for (const [key, r] of recs) {
    const msgs = r.rem.filter((x) => x.t > from && x.t <= now).map((x) => ({ m: { title: x.title, body: x.body, url: x.url, tag: `rem-${x.t}` }, u: 'high' }));
    if (r.prefs.files) for (const c of r.courses) {
      const fresh = (newBy[`${r.semkez}/${c.n}`] || []).filter((f) => wantFile(c, f));
      if (!fresh.length) continue;
      const names = fresh.slice(0, 3).map((f) => f.title).join(' · ') + (fresh.length > 3 ? ' …' : '');
      const onlyTA = fresh.every((f) => f.cat === 'ta');
      msgs.push({ m: { title: `${c.t}: ${TXT[r.lang][onlyTA ? 'taFiles' : 'files'](fresh.length)}`, body: names, url: `#/course/${c.id}`, tag: `files-${c.n}` }, u: 'normal' });
    }
    for (const { m, u } of msgs) {
      const status = await sendPush(r.sub, m, env, u).catch(() => 0);
      if (status === 404 || status === 410) { await env.SUBS.delete(key); break; } // il telefono ha tolto il permesso
    }
  }
  state.last = now;
  await env.SUBS.put('state', JSON.stringify(state));
}
