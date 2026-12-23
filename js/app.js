/* Mathe Hub – logica dell'app (senza dipendenze esterne). */
(function () {
  'use strict';
  if (window.HUB_MOVING) return; // trasloco in corso (js/move.js)
  const H = window.HUB, t = (k, v) => H.t(k, v);
  const VERSION = '0.9.18';
  const KEY = 'mathehub.v1';
  const $main = () => document.getElementById('main');

  /* ---------- Stato salvato sul dispositivo ---------- */
  function guessLang() {
    const l = (navigator.language || 'it').slice(0, 2);
    return ['it', 'de', 'en'].includes(l) ? l : 'en';
  }
  function defaults() {
    return { v: 1, lang: guessLang(), onboarded: false, semesterNo: 1, active: [], plan: {}, extraPlan: [],
      sip: [], custom: {}, customCourses: {}, plannerFilter: 'all', installDismissed: false,
      slots: [], autoLectures: true, remSeries: '1d', remAdmin: '3d', remExam: '1w', showAdmin: true, showHolidays: false };
  }
  let S;
  try { S = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = defaults(); }
  // Migrazione dalla 0.1: le righe del bonus diventano serie.
  function migrate() {
    for (const id in S.custom) {
      const c = S.custom[id];
      if (!c.series) c.series = [];
      if (c.bonus && c.bonus.items && c.bonus.items.length) {
        c.series = c.series.concat(c.bonus.items.map((x) => ({ id: uid(), name: /^\d+$/.test(x.name) ? H.t('series.name', { n: x.name }) : x.name, due: '', status: 'corrected', got: x.got, max: x.max })));
      }
      if (c.bonus) delete c.bonus.items;
    }
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(S)); if (H.pushLater) H.pushLater(); if (H.syncLater) H.syncLater(); }
  H.lang = S.lang;

  /* ---------- Utilità ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9);
  const num = (x) => { const n = parseFloat(String(x).replace(',', '.')); return isFinite(n) ? n : 0; };
  const fmt = (n) => (Math.round(n * 100) / 100).toString();
  const safeUrl = (u) => /^https?:\/\//i.test(u || '') ? u : '';
  const ua = navigator.userAgent;
  const isAndroid = /Android/.test(ua);
  const isIPad = !isAndroid && (/iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  const isIPhone = /iPhone|iPod/.test(ua);
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  // Il semestre dei corsi che segui (S.term, es. 2026W): cambia solo con «Inizia un nuovo semestre»,
  // così il materiale di HS resta durante la sessione d'esami anche se il calendario è già in FS.
  const termOf = (sk) => ({ kind: /W$/.test(sk) ? 'HS' : 'FS', year: parseInt(sk, 10), semkez: sk });
  const nextTerm = (sk) => (/W$/.test(sk) ? (parseInt(sk, 10) + 1) + 'S' : parseInt(sk, 10) + 'W');
  if (!/^\d{4}[WS]$/.test(S.term || '')) S.term = H.currentTerm().semkez;
  const term = () => termOf(S.term);
  const termLabel = () => { const x = term(); return t('term.' + x.kind, { y: x.year }); };
  migrate();

  /* ---------- Date ---------- */
  const LOCALE = () => ({ it: 'it-CH', de: 'de-CH', en: 'en-GB' }[H.lang] || 'it-CH');
  const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri'];
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseD = (s) => { if (!s) return null; const d = new Date(s.length === 10 ? s + 'T00:00' : s); return isNaN(d) ? null : d; };
  const fmtDate = (d, withTime) => d.toLocaleDateString(LOCALE(), { weekday: 'short', day: 'numeric', month: 'short' }) +
    (withTime ? ' · ' + d.toLocaleTimeString(LOCALE(), { hour: '2-digit', minute: '2-digit' }) : '');
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  function relDay(d) {
    const n = Math.round((startOfDay(d) - startOfDay(new Date())) / 864e5);
    return n === 0 ? t('dl.today') : n === 1 ? t('dl.tomorrow') : n > 1 ? t('dl.inDays', { n }) : '';
  }
  const ST = ['todo', 'done', 'submitted', 'corrected'];

  /* Tutte le scadenze future: consegne delle serie + date ETH. */
  function deadlines(opts = {}) {
    const now = startOfDay(new Date()), out = [];
    for (const id of S.active) {
      const c = course(id); if (!c) continue;
      const cu = custom(id);
      for (const s of cu.series) {
        const d = parseD(s.due);
        if (!d || (!opts.past && (d < now || s.status === 'submitted' || s.status === 'corrected'))) continue;
        out.push({ type: 'series', date: d, time: true, title: `${c.title} – ${s.name}`, course: id, s });
      }
      if (bonusRule(id).source !== 'series') for (const s of cu.quiz) {
        const d = parseD(s.due);
        if (!d || (!opts.past && (d < now || s.status !== 'todo'))) continue;
        out.push({ type: 'quiz', date: d, time: true, title: `${c.title} – ${s.name}`, course: id, s });
      }
      const md = mdata(id);
      if (md) {
        for (const a of md.assigns) {
          const d = a.due ? new Date(a.due * 1000) : null;
          if (!d || (!opts.past && (d < now || a.status === 'submitted')) || (cu.series.length && seriesFor(cu, a.name))) continue;
          out.push({ type: 'massign', date: d, time: true, title: `${c.title} – ${a.name}`, course: id, m: a });
        }
        if (!(bonusRule(id).source !== 'series' && cu.autoQuiz !== false)) for (const q of md.quizzes) {
          const d = q.close ? new Date(q.close * 1000) : null;
          if (!d || (!opts.past && (d < now || q.best !== null))) continue;
          out.push({ type: 'mquiz', date: d, time: true, title: `${c.title} – ${q.name}`, course: id, m: q });
        }
      }
      const ed = cu.exam && parseD(cu.exam.date);
      if (ed && (opts.past || ed >= now)) out.push({ type: 'exam', date: ed, time: true, title: t('ex.event', { c: examTitle(id) }), course: id, room: cu.exam.room || '' });
    }
    // Esami rimasti da un semestre archiviato (se si danno con la seconda parte del corso, ci sono già sopra).
    for (const x of pendList()) if (x.d && !x.mate) out.push({ type: 'exam', date: x.d, time: true, title: t('ex.event', { c: x.c.title }), course: x.id, href: x.href, color: x.c.color, room: x.ex.room || '' });
    if (opts.admin !== false) for (const a of H.ADMIN) {
      if (a.kind === 'holiday' && !opts.holidays) continue;
      const d = parseD(a.date), e = parseD(a.end || a.date);
      if (!opts.past && e < now) continue;
      out.push({ type: 'admin', date: d, end: a.end ? e : null, title: t('adm.' + a.id), a });
    }
    return out.sort((x, y) => x.date - y.date);
  }
  function dlRow(x) {
    const when = x.end ? `${fmtDate(x.date)} – ${fmtDate(x.end)}` : fmtDate(x.date, x.time);
    const rel = x.date >= startOfDay(new Date()) ? relDay(x.date) : '';
    const icon = { series: '📝', quiz: '🧩', exam: '🎯', massign: '📤', mquiz: '🧩' }[x.type] || { exam: '🧑‍🎓', enrol: '🗂️', semester: '🏛️', holiday: '🌴' }[x.a.kind];
    const tag = x.s ? `<span class="tag st-${x.s.status}">${t((x.type === 'quiz' ? 'qst.' : 'st.') + x.s.status)}</span>` : '';
    const inner = `<span class="ico">${icon}</span><span class="grow"><span class="lbl">${esc(x.title)}</span>
      <span class="sub">${when}${x.room ? ' · ' + esc(x.room) : ''}${rel ? ' · <b>' + rel + '</b>' : ''}</span></span>${tag}`;
    return x.course ? `<a class="row cc ${x.type === 'exam' ? 'imp' : ''}" style="--cc:${esc(x.color || ccol(x.course))}" href="${esc(x.href || '#/course/' + x.course)}">${inner}</a>` : `<div class="row ${x.a.important ? 'imp' : ''}">${inner}</div>`;
  }

  function linkRow(label, url, sub, icon) {
    if (!safeUrl(url)) return '';
    return `<a class="row link" href="${esc(url)}" target="_blank" rel="noopener">
      <span class="ico">${icon || '↗'}</span><span class="grow"><span class="lbl">${esc(label)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</span><span class="chev">›</span></a>`;
  }

  /* ---------- Corsi ---------- */
  const planById = (id) => H.PLAN.find((c) => c.id === id) || S.extraPlan.find((c) => c.id === id);
  function catEntry(id) {
    const list = H.CATALOG && H.CATALOG.semkez === term().semkez ? H.CATALOG.courses : null;
    if (!list) return null;
    const cc = S.customCourses[id];
    const num = cc && cc.number ? cc.number.trim().toUpperCase().replace(/L?$/, 'L') : '';
    return list.find((x) => x.plan === id) || (num && list.find((x) => x.number === num)) || null;
  }
  function course(id) {
    const base = planById(id) || S.customCourses[id];
    if (!base) return null;
    const d = (H.DETAILS[term().semkez] || {})[id] || {};
    const cc = S.customCourses[id] || {};
    const k = catEntry(id) || {}, kv = {};
    ['number', 'vvzId', 'lecturers', 'site', 'moodle'].forEach((f) => { if (k[f]) kv[f] = k[f]; });
    if (kv.site && /moodle/.test(kv.site)) delete kv.site;
    if (k.schedule && k.schedule.length) kv.schedule = k.schedule;
    const fx = H.FILES && H.FILES[term().semkez + '/' + (cc.number || k.number || d.number)]; if (fx && fx.site) kv.site = fx.site;
    return Object.assign({ id, title: base.title, ects: base.ects, cat: base.cat }, d, kv,
      cc.number ? { number: cc.number } : {}, cc.site ? { site: cc.site } : {});
  }
  function custom(id) {
    if (!S.custom[id]) S.custom[id] = { links: [], series: [], bonus: { info: '', threshold: '', none: false } };
    if (!S.custom[id].series) S.custom[id].series = [];
    if (!S.custom[id].quiz) S.custom[id].quiz = [];
    if (!S.custom[id].bonus) S.custom[id].bonus = { info: '', none: false };
    return S.custom[id];
  }
  function vvzUrl(c) {
    const x = term();
    if (c.vvzId) return `https://www.vvz.ethz.ch/Vorlesungsverzeichnis/lerneinheit.view?lerneinheitId=${c.vvzId}&semkez=${x.semkez}&ansicht=LEHRVERANSTALTUNGEN&lang=${H.lang === 'de' ? 'de' : 'en'}`;
    return `https://www.vvz.ethz.ch/Vorlesungsverzeichnis/sucheLehrangebot.view?lang=${H.lang === 'de' ? 'de' : 'en'}&search=on&semkez=${x.semkez}&seite=0&lerneinheitstitel=${encodeURIComponent(c.title.replace(/\s*\(.*\)$/, ''))}`;
  }
  function videoUrl(c) {
    if (!c.number) return '';
    const dept = { '401': 'd-math', '252': 'd-infk', '402': 'd-phys', '227': 'd-itet' }[c.number.slice(0, 3)];
    if (!dept) return 'https://video.ethz.ch/lectures.html';
    const x = term();
    return `https://video.ethz.ch/lectures/${dept}/${x.year}/${x.kind === 'HS' ? 'autumn' : 'spring'}/${c.number}.html`;
  }


  /* ---------- Indice dei file dei siti dei corsi (data/index.json, aggiornato da GitHub Actions) ---------- */
  const CKEY = 'mathehub.catalog', FKEY = 'mathehub.files';
  try { H.CATALOG = JSON.parse(localStorage.getItem(CKEY) || 'null'); } catch (e) { H.CATALOG = null; }
  try { H.FILES = JSON.parse(localStorage.getItem(FKEY) || '{}') || {}; } catch (e) { H.FILES = {}; }
  const idx = (id) => { const c = course(id), x = c && c.number && H.FILES[term().semkez + '/' + c.number]; return x || null; };
  const getJSON = (u) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  let loading = false;
  async function loadIndex() {
    if (!location.protocol.startsWith('http') || loading) return;
    loading = true;
    const sk = term().semkez;
    const cat = await getJSON(`data/catalog/${sk}.json`);
    let changed = false;
    if (cat && cat.courses && JSON.stringify(cat) !== JSON.stringify(H.CATALOG)) {
      H.CATALOG = cat; changed = true;
      try { localStorage.setItem(CKEY, JSON.stringify(cat)); } catch (e) { /* spazio pieno */ }
    }
    const nums = [...new Set(S.active.map((id) => (course(id) || {}).number).filter(Boolean))];
    const res = await Promise.all(nums.map((n) => getJSON(`data/courses/${sk}/${n}.json`)));
    const files = {};
    nums.forEach((n, k) => { const key = sk + '/' + n; files[key] = res[k] || H.FILES[key] || null; if (!files[key]) delete files[key]; });
    if (JSON.stringify(files) !== JSON.stringify(H.FILES)) { H.FILES = files; changed = true; }
    try { localStorage.setItem(FKEY, JSON.stringify(H.FILES)); } catch (e) { /* spazio pieno */ }
    H.LOADED = true;
    loading = false;
    if (sk !== term().semkez) { loadIndex(); return; }
    const synced = S.active.map(syncSeries).some(Boolean);
    if (synced) save();
    const ae = document.activeElement;
    if ((changed || synced || !H.RENDERED_LOADED) && !(ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName))) {
      H.RENDERED_LOADED = true; const y = window.scrollY; render(); window.scrollTo(0, y);
    }
  }
  const numIn = (s) => { const m = String(s || '').match(/(\d{1,2})(?!.*\d)/); return m ? +m[1] : null; };
  // Aggiunge le serie pubblicate sul sito e ne aggiorna la scadenza (se non l'hai cambiata tu).
  function syncSeries(id) {
    const cu = custom(id), list = seriesList(id);
    if (!list.length || cu.autoSeries === false) return false;
    const p = preset(id) || {};
    let changed = false;
    for (const s of list) {
      const x = cu.series.find((y) => y.src === s.n) || cu.series.find((y) => !y.src && numIn(y.name) === s.n);
      if (x) {
        if (x.src !== s.n) { x.src = s.n; changed = true; }
        if (s.due && x.siteDue !== s.due) { if (!x.due || x.due === x.siteDue) x.due = s.due; x.siteDue = s.due; changed = true; }
      } else {
        cu.series.push({ id: uid(), name: t('series.name', { n: s.n }), due: s.due || '', siteDue: s.due || '', status: 'todo',
          got: '', max: p.seriesMax ? String(p.seriesMax) : '', src: s.n });
        changed = true;
      }
    }
    const key = (a) => a.src || numIn(a.name) || 999;
    if (changed) cu.series.sort((a, b) => key(a) - key(b));
    return changed;
  }
  const after = (a, b) => !!(a && b && new Date(a) > new Date(b));
  function markVisit(id) {
    if (!course(id)) return;
    const cu = custom(id), ix = idx(id);
    if (S.wrc && S.wrc.term === S.term) S.wrc.cv[id] = (S.wrc.cv[id] || 0) + 1;
    cu.prevSeen = cu.lastSeen || '';
    cu.lastSeen = new Date().toISOString();
    if (ix) { cu.bonusPrev = cu.bonusSeen || ''; cu.bonusSeen = siteBonusHash(ix); }
    save();
  }
  const newFileCount = (id) => { const ix = idx(id), cu = S.custom[id], md = mdata(id); if (!cu || !cu.lastSeen) return 0;
    return [...(ix ? ix.files : []), ...(md ? md.files : [])].filter((f) => after(f.firstSeen, cu.lastSeen)).length; };
  function siteBonusTexts(ix) { return ix ? [...(ix.bonusText || []), ...(ix.exam && ix.exam.extra ? [ix.exam.extra] : [])] : []; }
  function siteBonusHash(ix) { let h = 0; for (const ch of siteBonusTexts(ix).join('|')) h = (h * 31 + ch.charCodeAt(0)) | 0; return String(h); }

  const FCATS = { series: '📝', solutions: '✅', notes: '📖', exams: '🗂️', ta: '👥', other: '📎' };
  function fileRow(f, since) { return `<div class="frow">${fileLink(f, since)}${saveBtn(f)}</div>`; }
  function fileLink(f, since) {
    const sk = isSaved(f) ? ` data-action="ofile" data-key="${esc(fkey(f))}"` : '';
    if (f.moodle) {
      return `<a class="row link file" href="${esc(f.cm)}" ${sk || ` data-action="mfile" data-m="${f.mid}" data-k="${f.k}"`}><span class="ico">${/\.pdf$/i.test(f.name) ? '📄' : /\.mp4$/i.test(f.name) ? '🎬' : '📎'}</span>
        <span class="grow"><span class="lbl">${esc(f.title)}</span><span class="sub">🎓 Moodle · ${esc(f.section)}${f.size ? ' · ' + (f.size > 1e6 ? fmt(f.size / 1e6) + ' MB' : Math.ceil(f.size / 1e3) + ' kB') : ''}</span></span>
        ${after(f.firstSeen, since) ? `<span class="tag new">${t('f.new')}</span>` : ''}<span class="chev">›</span></a>`;
    }
    let host = '';
    try { host = new URL(f.url).host.replace(/^www\./, ''); } catch (e) { return ''; }
    const ext = ((f.url.match(/\.([a-z0-9]{2,4})(?:[?#&]|$)/i) || [])[1] || '').toLowerCase();
    const folder = /polybox/.test(f.url) && !/download/.test(f.url);
    const icon = folder ? '📁' : ext === 'mp4' ? '🎬' : ext === 'pdf' ? '📄' : '📎';
    return `<a class="row link file" href="${esc(safeUrl(f.url))}" target="_blank" rel="noopener"${sk}><span class="ico">${isSaved(f) ? '📥' : icon}</span>
      <span class="grow"><span class="lbl">${esc(f.title)}</span><span class="sub">${esc(host)}${f.login ? ' · 🔒 ' + t('f.login') : ''}</span></span>
      ${after(f.firstSeen, since) ? `<span class="tag new">${t('f.new')}</span>` : ''}<span class="chev">›</span></a>`;
  }
  function fileGroup(id, cat, files, since, open) {
    if (!files.length) return '';
    let body;
    if (cat === 'ta') {
      const groups = new Map();
      [...files].sort((a, b) => (a.folder || '').localeCompare(b.folder || '') || a.title.localeCompare(b.title, undefined, { numeric: true }))
        .forEach((f) => { const k = f.folder || ''; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(f); });
      body = [...groups].map(([k, fs]) => `${k ? `<p class="fhead">${esc(k)}</p>` : ''}${fs.map((f) => fileRow(f, since)).join('')}`).join('');
    } else body = files.map((f) => fileRow(f, since)).join('');
    const nNew = files.filter((f) => after(f.firstSeen, since)).length;
    return `<details class="fgroup" id="fg-${id}-${cat}" ${open ? 'open' : ''}><summary>${FCATS[cat]} ${t('f.' + cat)} <span class="muted">(${files.length})</span>${nNew ? ` <span class="tag new">🆕 ${nNew}</span>` : ''}</summary>${body}</details>`;
  }
  function indexNote(ix) {
    if (!ix) return '';
    const d = parseD(ix.checked);
    return `<p class="muted small">${ix.ok === false ? '⚠️ ' + t('f.error') + '<br>' : ''}${d ? t('f.updated', { when: fmtDate(d, true) }) : ''}</p>`;
  }

  /* ---------- Bonus: regole diverse per ogni corso ---------- */
  const preset = (id) => { const p = (H.BONUS[term().semkez] || {})[id]; if (p) return p;
    const g = (idx(id) || {}).bonusGuess; return g ? Object.assign({ guessed: true }, g) : null; };
  const QST = ['todo', 'done', 'passed', 'failed'];
  const BTYPES = ['linear', 'threshold', 'prop', 'percent', 'unknown'];
  const BFIELDS = { linear: ['rate', 'cap'], threshold: ['need', 'value'], prop: ['need', 'value'], percent: ['pct', 'value'], unknown: [] };
  const f4 = (x) => String(+num(x).toFixed(4));
  function bonusRule(id) {
    const b = custom(id).bonus;
    return Object.assign({ source: 'series', type: 'percent', pct: b.threshold || '', value: '', rate: '', cap: '', need: '' }, preset(id) || {}, b.rule || {});
  }
  const filled = (x) => String(x.got ?? '').trim() !== '';
  const itemVal = (x) => (filled(x) ? num(x.got) : x.status === 'passed' ? (num(x.max) || 1) : 0);
  function bonusCalc(id) {
    const r = bonusRule(id), cu = custom(id);
    let items = (r.source === 'quiz' ? [] : cu.series).concat(r.source === 'series' ? [] : cu.quiz.map((x) => Object.assign({ q: 1 }, x)));
    if (num(r.best) > 0) items = items.filter((x) => filled(x) || x.status === 'passed' || x.status === 'failed').sort((a, b) => itemVal(b) - itemVal(a)).slice(0, num(r.best));
    const P = items.reduce((s, x) => s + itemVal(x), 0);
    const graded = items.filter((x) => filled(x) || x.status === 'passed' || x.status === 'failed');
    const M = graded.reduce((s, x) => s + (num(x.max) || (x.q ? 1 : 0)), 0);
    const o = { r, P, M, bonus: null, max: null, progress: 0, left: 0, pct: null, Ps: r.source === 'both' ? cu.series.reduce((s, x) => s + itemVal(x), 0) : null };
    if (o.Ps !== null) o.Pq = P - o.Ps;
    const need = num(r.need), rate = num(r.rate);
    if (r.type === 'linear' && rate > 0) {
      o.max = num(r.cap) || null; o.bonus = Math.min(rate * P, o.max || Infinity);
      const goal = o.max ? o.max / rate : 0; o.progress = goal ? P / goal : 0; o.left = goal ? Math.max(0, goal - P) : 0;
    } else if ((r.type === 'threshold' || r.type === 'prop') && need > 0) {
      o.max = num(r.value) || null; o.progress = P / need; o.left = Math.max(0, need - P);
      if (o.max) o.bonus = r.type === 'prop' ? o.max * Math.min(1, P / need) : (P >= need ? o.max : 0);
    } else if (r.type === 'percent' && num(r.pct) > 0) {
      o.pct = M ? (P / M) * 100 : 0; o.progress = o.pct / num(r.pct); o.left = Math.max(0, (num(r.pct) / 100) * M - P);
      if (num(r.value)) { o.max = num(r.value); o.bonus = o.progress >= 1 ? o.max : 0; }
    }
    return o;
  }
  function ruleDesc(r) {
    if (r.type === 'linear') return t('b.d.linear', { rate: f4(r.rate), cap: f4(r.cap) });
    if (r.type === 'threshold') return t('b.d.threshold', { need: f4(r.need), value: f4(r.value) });
    if (r.type === 'prop') return t('b.d.prop', { need: f4(r.need), value: f4(r.value) });
    if (r.type === 'percent') return t('b.d.percent', { pct: f4(r.pct) }) + (num(r.value) ? ` → +${f4(r.value)}` : '');
    return t('b.d.unknown');
  }

  /* ---------- Colore e sigla di ogni corso ---------- */
  const CCOL = ['#215caf', '#c0392b', '#1f7a4d', '#7d4fb8', '#c26a00', '#00838f', '#b03a76', '#5d6d1e'];
  const ccol = (id) => (S.ccol && S.ccol[id]) || CCOL[Math.max(0, S.active.indexOf(id)) % CCOL.length];
  // Sigla: iniziali delle parole, i numeri romani diventano cifre (Algebra I → A1, Analysis III → A3, Theoretische Informatik → TI).
  const ROMAN = { I: '1', II: '2', III: '3', IV: '4', V: '5' };
  const mono = (title) => {
    const w = String(title).replace(/\(.*?\)/g, '').split(/[\s:–-]+/).filter(Boolean);
    const words = w.filter((x) => !ROMAN[x] && /[A-Za-zÄÖÜäöü]/.test(x) && !/^(and|und|of|the|for|für|in|der|die|des|of)$/i.test(x));
    const num = (w.find((x) => ROMAN[x]) && ROMAN[w.find((x) => ROMAN[x])]) || '';
    if (!words.length) return '?';
    if (words.length === 1) return (words[0][0].toUpperCase() + (num || words[0][1] || '')).slice(0, 2);
    return (words[0][0] + words[1][0]).toUpperCase() + (num && words.length === 2 ? '' : '');
  };
  const hostOf = (u) => { try { return new URL(u).host; } catch (e) { return ''; } };

  /* ---------- Übungsstunde: il gruppo di esercitazione scelto ---------- */
  const gLabel = (g) => `${t('day.' + g.day)} ${g.from}–${g.to}${g.room ? ' · ' + g.room : ''}${g.ta ? ' · ' + g.ta : ''}`;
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
  // File del proprio TA: quelli che stanno nella stessa cartella Polybox o pagina del link del gruppo,
  // oppure, senza link, quelli nella cartella con il nome del TA.
  function taFiles(id, list) {
    const g = custom(id).group; if (!g) return [];
    if (!g.link) return g.ta ? list.filter((f) => f.url && f.cat === 'ta' && taNameMatch(f.folder, g.ta)) : [];
    const tok = (g.link.match(/polybox\.ethz\.ch\/index\.php\/s\/([A-Za-z0-9]+)/) || [])[1];
    const dir = g.link.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
    return list.filter((f) => f.url && (tok ? f.url.includes('/s/' + tok) : f.url.startsWith(dir) && f.url !== g.link));
  }
  function groupCard(id) {
    const cu = custom(id), g = cu.group, ix = idx(id), list = (ix && ix.groups) || [];
    if (g && !(H.GEDIT && H.GEDIT[id])) {
      return `<section class="card" id="group"><h3>${t('g.title')}</h3>
        <p class="gnow"><b>${t('day.' + g.day)} ${esc(g.from)}–${esc(g.to)}</b>${g.room ? ` · ${esc(g.room)}` : ''}</p>
        ${g.ta ? `<p class="muted small">${t('g.ta')}: ${esc(g.ta)}</p>` : ''}
        ${g.link ? linkRow(t('g.taPage'), g.link, hostOf(g.link), '👥') : ''}
        <button class="btn small" data-action="group-edit" data-id="${id}">${t('g.change')}</button></section>`;
    }
    const v = g || {};
    return `<section class="card" id="group"><h3>${t('g.title')}</h3><p class="muted small">${t('g.intro')}</p>
      ${list.length ? `<label class="field">${t('g.pick')}<select data-change="group-pick" data-id="${id}"><option value="">${t('g.choose')}</option>
        ${list.map((x, i) => `<option value="${i}">${esc(gLabel(x))}</option>`).join('')}</select></label>` : `<p class="muted small">${t('g.noList')}</p>`}
      <details id="gman-${id}" ${list.length ? '' : 'open'}><summary>${t('g.manual')}</summary>
        <form id="groupform" class="stack" onsubmit="return false">
          <div class="two2"><label class="field">${t('tt.day')}<select name="day">${DAYS.map((d) => `<option value="${d}" ${v.day === d ? 'selected' : ''}>${t('day.' + d)}</option>`).join('')}</select></label>
            <label class="field">${t('tt.room')}<input name="room" placeholder="HG G 3" value="${esc(v.room || '')}"></label></div>
          <div class="two2"><label class="field">${t('tt.start')}<input type="time" name="from" step="900" value="${esc(v.from || '16:15')}" required></label>
            <label class="field">${t('tt.end')}<input type="time" name="to" step="900" value="${esc(v.to || '18:00')}" required></label></div>
          <label class="field">${t('g.ta')}<input name="ta" value="${esc(v.ta || '')}" placeholder="${t('g.taPh')}"></label>
          <label class="field">${t('g.link')}<input name="link" type="url" inputmode="url" value="${esc(v.link || '')}" placeholder="https://polybox.ethz.ch/…"></label>
          <button class="btn" data-action="group-save" data-id="${id}">${t('common.save')}</button></form></details>
      ${g ? `<div class="btnrow"><button class="btn small" data-action="group-cancel" data-id="${id}">${t('common.cancel')}</button>
        <button class="btn small danger" data-action="group-del" data-id="${id}">${t('g.remove')}</button></div>` : ''}</section>`;
  }

  /* ---------- Filtro delle serie e dei quiz ---------- */
  function filterBar(id, list) {
    const arr = custom(id)[list]; if (arr.length < 3) return '';
    const sts = list === 'quiz' ? QST : ST, cur = (S.sf || {})[id + '/' + list] || 'all', pre = list === 'quiz' ? 'qst.' : 'st.';
    const n = (k) => k === 'all' ? arr.length : k === 'open' ? arr.filter((x) => x.status === 'todo' || x.status === 'done').length : arr.filter((x) => x.status === k).length;
    return `<div class="chips" role="group" aria-label="${t('sf.label')}">${['all', 'open', ...sts].map((k) => `<button class="fchip ${cur === k ? 'on' : ''}" data-action="sfilter" data-id="${id}" data-list="${list}" data-s="${k}">${k === 'all' ? t('sf.all') : k === 'open' ? t('sf.open') : t(pre + k)}<span>${n(k)}</span></button>`).join('')}</div>`;
  }
  const fOk = (id, list, x) => { const k = (S.sf || {})[id + '/' + list] || 'all'; return k === 'all' || (k === 'open' ? x.status === 'todo' || x.status === 'done' : x.status === k); };

  /* Righe della checklist (serie o quiz). */
  const slink = (f, label) => !f ? '' : typeof f === 'object'
    ? `<a href="${esc(f.cm)}" data-action="mfile" data-m="${f.mid}" data-k="${f.k}">${label}</a>`
    : `<a href="${esc(safeUrl(f))}" target="_blank" rel="noopener">${label}</a>`;
  function itemRows(id, list) {
    const arr = custom(id)[list], pre = list === 'quiz' ? 'qst.' : 'st.', ix = idx(id);
    const rows = arr.map((x, i) => {
      if (!fOk(id, list, x)) return '';
      const src = list === 'series' && x.src ? seriesList(id).find((s) => s.n === x.src) : null;
      const d = `data-id="${id}" data-i="${i}" data-list="${list}"`;
      return `<div class="srow">
        <button class="stbtn st-${x.status}" data-action="item-status" ${d}>${t(pre + x.status)}</button>
        <input class="sname" value="${esc(x.name)}" data-change="sitem" ${d} data-f="name" aria-label="name">
        <button class="x" data-action="item-del" ${d} aria-label="${t('common.delete')}">×</button>
        <input type="datetime-local" value="${esc(x.due)}" data-change="sitem" ${d} data-f="due" aria-label="${t('series.due')}">
        <span class="pts"><input type="number" inputmode="decimal" placeholder="${t('series.points')}" value="${esc(x.got)}" data-change="sitem" ${d} data-f="got" aria-label="${t('c.bonusGot')}">/<input type="number" inputmode="decimal" placeholder="max" value="${esc(x.max)}" data-change="sitem" ${d} data-f="max" aria-label="${t('c.bonusMax')}"></span>
        ${x.mcm ? `<span class="sfiles"><a href="${MOODLE}/mod/quiz/view.php?id=${+x.mcm}" target="_blank" rel="noopener">🎓 Moodle${x.mgrade ? ' · ' + esc(x.mgrade) : ''}</a></span>` : ''}
        ${src && (src.file || src.sol) ? `<span class="sfiles">${slink(src.file, '📄 ' + t('f.text'))}${slink(src.sol, '✅ ' + t('f.sol'))}</span>` : ''}
      </div>`;
    }).join('');
    return filterBar(id, list) + (rows || `<p class="muted small">${t('sf.none')}</p>`);
  }
  function genForm(id, list) {
    return `<details class="gen" id="gen-${id}-${list}"><summary>⚡ ${t(list === 'quiz' ? 'quiz.gen' : 'series.gen')}</summary>
      <form id="genform-${list}" class="stack" onsubmit="return false">
        <label class="field">${t('series.genFirst')}<input type="datetime-local" name="first" required></label>
        <div class="two2"><label class="field">${t('series.genCount')}<input type="number" name="count" value="${list === 'quiz' ? (preset(id) || {}).quiz || 12 : 12}" min="1" max="20"></label>
        <label class="field">${t('series.genMax')}<input type="number" name="max" inputmode="decimal" value="${list === 'quiz' ? (preset(id) || {}).quizMax || '' : ''}"></label></div>
        <button class="btn" data-action="item-gen" data-id="${id}" data-list="${list}">${t('series.genGo')}</button></form></details>`;
  }

  /* ---------- Moodle: chiave personale, salvata solo su questo dispositivo ---------- */
  const MOODLE = 'https://moodle-app2.let.ethz.ch', MKEY = 'mathehub.moodle', MDKEY = 'mathehub.moodledata';
  let MT = null; try { MT = JSON.parse(localStorage.getItem(MKEY) || 'null'); } catch (e) { MT = null; }
  try { H.MD = JSON.parse(localStorage.getItem(MDKEY) || 'null') || {}; } catch (e) { H.MD = {}; }
  const saveMT = () => { if (MT) localStorage.setItem(MKEY, JSON.stringify(MT)); else localStorage.removeItem(MKEY); };
  const saveMD = () => { try { localStorage.setItem(MDKEY, JSON.stringify(H.MD)); } catch (e) { /* spazio pieno */ } };
  const mOn = () => !!(MT && MT.token);
  const toLocal = (ts) => { const d = new Date(ts * 1000); return `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const firstNum = (s) => { const m = String(s || '').match(/(?:^|\D)(\d{1,2})(?!\d)/); return m ? +m[1] : null; };
  const clean = (s) => { const d = document.createElement('textarea'); d.innerHTML = String(s || ''); return d.value.replace(/\s+/g, ' ').trim(); };
  const normT = (s) => String(s || '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9äöüéèà]+/g, ' ').trim();

  async function mws(fn, params = {}) {
    const body = new URLSearchParams({ wstoken: MT.token, wsfunction: fn, moodlewsrestformat: 'json' });
    for (const [k, v] of Object.entries(params)) {
      if (Array.isArray(v)) v.forEach((x, i) => body.append(`${k}[${i}]`, x)); else body.append(k, v);
    }
    const r = await fetch(MOODLE + '/webservice/rest/server.php', { method: 'POST', body });
    const j = await r.json();
    if (j && j.exception) { const e = new Error(j.message || j.errorcode); e.code = j.errorcode; throw e; }
    return j;
  }
  // Quale corso Moodle corrisponde a un corso dell'app: scelto a mano, link del VVZ, oppure numero o titolo.
  function midOf(id) {
    const cu = S.custom[id] || {};
    if (cu.moodleId === 'none') return null;
    if (cu.moodleId) return +cu.moodleId;
    const c = course(id), ix = idx(id), url = (c && c.moodle) || (ix && ix.moodle) || '', m = url.match(/[?&]id=(\d+)/);
    return m ? +m[1] : (H.MD.match || {})[id] || null;
  }
  function autoMatch(id, list) {
    const c = course(id); if (!c) return null;
    const n = (c.number || '').replace(/L$/i, '');
    const hay = (x) => `${x.short} ${x.name} ${x.idn}`;
    let cand = n ? list.filter((x) => hay(x).includes(n)) : [];
    const k = catEntry(id) || {};
    for (const title of [c.title, k.title, k.titleDe]) {
      if (cand.length) break;
      const tt = normT(title); if (tt.length > 5) cand = list.filter((x) => normT(x.name).includes(tt) || normT(x.short).includes(tt));
    }
    return cand.length ? Math.max(...cand.map((x) => x.id)) : null;
  }
  const MSER = /(?:serie|series|sheet|blatt|set|übung|uebung|exercise|assignment|aufgabe|lösung|loesung|solution|sol|musterl\w*)[\s_\-.]*(?:nr\.?\s*)?0?(\d{1,2})(?!\d)/i;
  function mcat(f) {
    const s = `${f.title} ${f.name || ''}`.toLowerCase(), sec = String(f.section || '').toLowerCase(), ctx = `${s} ${sec}`;
    if (/solution|lösung|loesung|musterl|\bsol\d*\b/.test(s)) return 'solutions';
    if (/exam|prüfung|pruefung|klausur|mock/.test(ctx)) return 'exams';
    if (/serie|sheet|problem set|\bset \d|assignment|aufgabe|blatt|exercise|übung|uebung/.test(s)) return 'series';
    if (/lect|notes|skript|script|vorlesung|chapter|kapitel|slides|folien|summary|zusammenfassung/.test(ctx)) return 'notes';
    if (/exercise|serie|übung|uebung|tutorial|aufgaben/.test(sec)) return 'series';
    return 'other';
  }
  const mnum = (f) => { const m = `${f.title} ${f.name || ''}`.match(MSER); return m ? +m[1] : firstNum(f.title); };
  // Tutti i file Moodle di un corso, con categoria e riferimento per scaricarli.
  function mfiles(id) {
    const md = mdata(id), mid = midOf(id);
    return md ? md.files.map((f, k) => Object.assign({}, f, { cat: mcat(f), moodle: !f.ext, mid, k })) : [];
  }
  // Serie da Moodle: testo e soluzione con lo stesso numero, scadenza dalla consegna con quel numero.
  function mseries(id) {
    const md = mdata(id); if (!md) return [];
    const by = new Map();
    for (const f of mfiles(id)) {
      if (f.cat !== 'series' && f.cat !== 'solutions') continue;
      const n = mnum(f); if (!n) continue;
      const x = by.get(n) || { n }; const key = f.cat === 'series' ? 'file' : 'sol';
      if (!x[key]) x[key] = f;
      by.set(n, x);
    }
    for (const a of md.assigns) {
      const n = mnum({ title: a.name }); if (!n) continue;
      const x = by.get(n) || { n }; x.assign = true; if (a.due && !x.due) x.due = toLocal(a.due); by.set(n, x);
    }
    return [...by.values()].filter((x) => x.file || x.assign).sort((a, b) => a.n - b.n);
  }
  const seriesList = (id) => { const ix = idx(id); return ix && ix.series && ix.series.length ? ix.series : mseries(id); };
  const mdata = (id) => { const m = midOf(id); return m && H.MD.c ? H.MD.c[m] || null : null; };
  const seriesFor = (cu, name) => { const n = firstNum(name); return n ? cu.series.find((y) => (y.src || numIn(y.name)) === n) : null; };

  let msyncing = false;
  async function moodleSync(force) {
    if (!mOn() || MT.bad || msyncing || !location.protocol.startsWith('http')) return;
    if (!force && H.MD.synced && Date.now() - new Date(H.MD.synced) < 15 * 60e3) return;
    msyncing = true; H.MERR = '';
    if (force) keep(render);
    try {
      if (!MT.userid) { const si = await mws('core_webservice_get_site_info'); MT.userid = si.userid; MT.name = si.fullname; saveMT(); }
      const enrolled = await mws('core_enrol_get_users_courses', { userid: MT.userid });
      const courses = enrolled.map((x) => ({ id: x.id, name: clean(x.fullname), short: clean(x.shortname), idn: x.idnumber || '' })).sort((a, b) => b.id - a.id);
      const match = {};
      S.active.forEach((id) => { const m = autoMatch(id, courses); if (m) match[id] = m; });
      H.MD.courses = courses; H.MD.match = match;
      const mine = new Set(courses.map((x) => x.id));
      const mids = [...new Set(S.active.map(midOf).filter((m) => m && mine.has(m)))];
      const prev = H.MD.c || {}, now = new Date().toISOString(), out = {};
      const [contents, ar, qr] = await Promise.all([
        Promise.all(mids.map((m) => mws('core_course_get_contents', { courseid: m }).catch(() => null))),
        mids.length ? mws('mod_assign_get_assignments', { courseids: mids }).catch(() => ({ courses: [] })) : { courses: [] },
        mids.length ? mws('mod_quiz_get_quizzes_by_courses', { courseids: mids }).catch(() => ({ quizzes: [] })) : { quizzes: [] }]);
      // Link a file di Moodle scritti nei testi (etichette, descrizioni, consegne): diventano file come gli altri.
      const wsUrl = (u) => u.replace(/&amp;/g, '&').replace(/[?&](forcedownload|token)=[^&]*/g, '').replace(/^(https:\/\/[^/]+)\/pluginfile\.php\//, '$1/webservice/pluginfile.php/');
      const linksIn = (html) => { const out = [], re = /<a\b[^>]*href="([^"]*pluginfile\.php\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi; let m;
        while ((m = re.exec(String(html || '')))) { const url = wsUrl(m[1]), fn = decodeURIComponent((url.split('?')[0].split('/').pop() || 'file'));
          out.push({ url, name: fn, label: clean(m[2].replace(/<[^>]+>/g, ' ')) || fn }); } return out; };
      const secOf = {}, seenAll = {};
      mids.forEach((m, k) => {
        const old = prev[m], seen = new Map(((old && old.files) || []).map((f) => [f.url, f.firstSeen]));
        seenAll[m] = { seen, old };
        const files = [], have = new Set();
        const add = (x) => { if (have.has(x.url) || files.length >= 400) return; have.add(x.url); x.firstSeen = seen.get(x.url) || (old ? now : x.firstSeen); files.push(x); };
        for (const sec of contents[k] || []) {
          const sname = clean(sec.name) || '—';
          for (const l of linksIn(sec.summary)) add({ title: l.label, url: l.url, ext: false, cm: `${MOODLE}/course/view.php?id=${m}`, section: sname, size: 0, name: l.name, firstSeen: now });
          for (const mod of sec.modules || []) {
          const cm = `${MOODLE}/mod/${mod.modname}/view.php?id=${mod.id}`;
          secOf[mod.id] = sname;
          for (const l of linksIn(mod.description)) add({ title: mod.modname === 'label' ? l.label : clean(`${mod.name} / ${l.label}`), url: l.url, ext: false, cm, section: sname, size: 0, name: l.name, firstSeen: now });
          const kept = (mod.modname === 'resource' || mod.modname === 'folder' || mod.modname === 'url') ? mod.contents || []
            : (mod.modname === 'page' || mod.modname === 'book') ? (mod.contents || []).filter((f) => f.type === 'file' && !/\.(html?|png|jpe?g|gif|svg|css)$/i.test(f.filename || '')) : [];
          for (const f of kept) {
            if (f.type !== 'file' && f.type !== 'url') continue;
            const title = mod.modname === 'folder' ? clean(`${mod.name} / ${(f.filepath || '/').slice(1)}${f.filename}`) : clean(mod.name);
            const t0 = f.timemodified ? new Date(f.timemodified * 1000).toISOString() : now;
            add({ title: (mod.modname === 'page' || mod.modname === 'book') ? clean(`${mod.name} / ${f.filename}`) : title, url: f.fileurl, ext: f.type === 'url', cm, section: sname, size: f.filesize || 0, name: f.filename, firstSeen: t0 });
          }
          }
        }
        out[m] = { files: contents[k] ? files : (old ? old.files : []), assigns: [], quizzes: [], at: now, ok: !!contents[k] };
      });
      // Consegne: il foglio della serie spesso è allegato alla consegna stessa; il punteggio massimo serve per il bonus.
      for (const c of ar.courses || []) {
        const o = out[c.id]; if (!o) continue;
        o.assigns = (c.assignments || []).map((a) => ({ id: a.id, cm: a.cmid, name: clean(a.name), due: a.duedate || 0, max: +a.grade > 0 ? +a.grade : 0 }));
        if (!o.ok) continue;
        const { seen, old } = seenAll[c.id], have = new Set(o.files.map((f) => f.url));
        for (const a of c.assignments || []) {
          const cm = `${MOODLE}/mod/assign/view.php?id=${a.cmid}`, sname = secOf[a.cmid] || clean(a.name);
          const list = (a.introattachments || []).map((f) => ({ url: f.fileurl, name: f.filename, size: f.filesize || 0, t: f.timemodified, label: f.filename }))
            .concat(linksIn(a.intro).map((l) => Object.assign(l, { size: 0 })));
          for (const f of list) {
            if (!f.url || have.has(f.url)) continue; have.add(f.url);
            const t0 = f.t ? new Date(f.t * 1000).toISOString() : now;
            o.files.push({ title: clean(`${a.name} / ${f.label}`), url: f.url, ext: false, cm, section: sname, size: f.size, name: f.name, firstSeen: seen.get(f.url) || (old ? now : t0) });
          }
        }
      }
      for (const q of qr.quizzes || []) if (out[q.course]) out[q.course].quizzes.push({ id: q.id, cm: q.coursemodule, name: clean(q.name), close: q.timeclose || 0, max: +q.grade || 0, best: null, pass: 0 });
      // Stato delle consegne recenti e voti migliori dei quiz.
      const soon = Date.now() / 1000 - 21 * 864e2;
      const jobs = [];
      Object.values(out).forEach((o) => {
        o.assigns.filter((a) => a.due > soon || a.max).slice(-40).forEach((a) => jobs.push(mws('mod_assign_get_submission_status', { assignid: a.id })
          .then((r) => { const s = (r.lastattempt && (r.lastattempt.submission || r.lastattempt.teamsubmission)) || {}; a.status = s.status || '';
            const g = r.feedback && r.feedback.grade && r.feedback.grade.grade; if (g !== undefined && g !== null && g !== '' && +g >= 0) a.got = +g; }).catch(() => {})));
        o.quizzes.slice(0, 30).forEach((q) => jobs.push(mws('mod_quiz_get_user_best_grade', { quizid: q.id })
          .then((r) => { if (r.hasgrade) q.best = +r.grade; if (r.gradetopass) q.pass = +r.gradetopass; }).catch(() => {})));
      });
      await Promise.all(jobs);
      H.MD.c = out; H.MD.synced = now; saveMD();
      const a1 = S.active.map(syncSeries).some(Boolean), a2 = S.active.map(applyMoodle).some(Boolean);
      if (a1 || a2) save();
    } catch (e) {
      if (e.code === 'invalidtoken' || e.code === 'accessexception') { MT.bad = true; saveMT(); }
      H.MERR = e.code || 'net';
    }
    msyncing = false;
    const ae = document.activeElement;
    if (!(ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName))) keep(render);
  }
  // Porta i dati di Moodle nella checklist: consegne → serie consegnate, quiz → elenco del bonus.
  function applyMoodle(id) {
    const m = mdata(id); if (!m) return false;
    const cu = custom(id); let ch = false;
    for (const a of m.assigns) {
      const x = cu.series.length && seriesFor(cu, a.name); if (!x) continue;
      if (a.status === 'submitted' && (x.status === 'todo' || x.status === 'done')) { x.status = 'submitted'; ch = true; }
      if (!x.due && a.due) { x.due = toLocal(a.due); ch = true; }
      if (a.max && !String(x.max || '').trim()) { x.max = fmt(a.max); ch = true; }
      if (a.got !== undefined) {
        const got = String(+a.got.toFixed(3));
        if (got !== x.mGot) { if (!filled(x) || x.got === x.mGot) x.got = got; x.mGot = got; ch = true; }
        if (x.status !== 'corrected' && x.got === got) { x.status = 'corrected'; ch = true; }
      }
    }
    const src = bonusRule(id).source;
    if (src !== 'series' && cu.autoQuiz !== false && m.quizzes.length) {
      const p = preset(id) || {};
      for (const q of m.quizzes) {
        const n = firstNum(q.name);
        let x = cu.quiz.find((y) => y.mq === q.id) || cu.quiz.find((y) => !y.mq && n && firstNum(y.name) === n);
        if (!x) { x = { id: uid(), name: q.name, due: '', status: 'todo', got: '', max: p.quizMax ? String(p.quizMax) : '' }; cu.quiz.push(x); ch = true; }
        if (x.mq !== q.id || x.mcm !== q.cm) { x.mq = q.id; x.mcm = q.cm; ch = true; }
        const due = q.close ? toLocal(q.close) : '';
        if (due && x.mDue !== due) { if (!x.due || x.due === x.mDue) x.due = due; x.mDue = due; ch = true; }
        if (q.best !== null) {
          const g = `${fmt(q.best)}/${fmt(q.max)}`;
          if (x.mgrade !== g) { x.mgrade = g; ch = true; }
          // Con «serie + quiz» contano i punti veri del quiz; altrimenti, se la regola dà un valore fisso per quiz, si scala.
          const raw = !p.quizMax && (src === 'both' || !q.pass);
          const got = p.quizMax && q.max && !q.pass ? String(+(q.best / q.max * p.quizMax).toFixed(3)) : raw ? String(+q.best.toFixed(3)) : '';
          if (raw && q.max && !String(x.max || '').trim()) { x.max = fmt(q.max); ch = true; }
          if (got && x.mGot !== got) { if (!filled(x) || x.got === x.mGot) x.got = got; x.mGot = got; ch = true; }
          const st = q.pass ? (q.best >= q.pass ? 'passed' : 'failed') : 'done';
          if (x.mSt !== st) { if (x.status === 'todo' || x.status === x.mSt) x.status = st; x.mSt = st; ch = true; }
        }
      }
      if (ch) cu.quiz.sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
    }
    return ch;
  }
  // File di Moodle: si scaricano con la chiave (mai messa nell'indirizzo) e si aprono o condividono.
  function sheet(html) {
    let d = document.getElementById('sheet');
    if (!d) { d = document.createElement('div'); d.id = 'sheet'; d.className = 'sheet'; document.body.appendChild(d); }
    d.innerHTML = `<div class="sheet-box">${html}<button class="btn ghost" data-action="sheet-close">${t('m.close')}</button></div>`;
    d.hidden = false;
  }
  async function openMFile(mid, k) {
    const f = H.MD.c && H.MD.c[mid] && H.MD.c[mid].files[k]; if (!f || !mOn()) return;
    sheet(`<p><b>${esc(f.title)}</b></p><p class="muted">⏳ ${t('m.loading')}</p>`);
    try {
      const r = await fetch(f.url, { method: 'POST', body: new URLSearchParams({ token: MT.token }) });
      const ct = r.headers.get('content-type') || '';
      if (!r.ok || ct.includes('application/json')) throw new Error('dl');
      const blob = await r.blob();
      if (H.MBLOB) URL.revokeObjectURL(H.MBLOB.url);
      const file = new File([blob], f.name || 'file', { type: blob.type || ct });
      H.MBLOB = { file, url: URL.createObjectURL(file) };
      const share = navigator.canShare && navigator.canShare({ files: [file] });
      const open = !(isStandalone() && (isIPhone || isIPad)) || !share;
      sheet(`<p><b>${esc(f.title)}</b></p>
        ${open ? `<a class="btn primary" href="${H.MBLOB.url}" target="_blank" rel="noopener">📄 ${t('m.open')}</a>` : ''}
        ${share ? `<button class="btn ${open ? '' : 'primary'}" data-action="mshare">📤 ${t('m.share')}</button>` : ''}
        <a class="btn ghost" href="${esc(f.cm)}" target="_blank" rel="noopener">🎓 ${t('m.inMoodle')}</a>`);
    } catch (e) {
      sheet(`<p><b>${esc(f.title)}</b></p><p class="warn small">${t('m.dlErr')}</p><a class="btn" href="${esc(f.cm)}" target="_blank" rel="noopener">🎓 ${t('m.inMoodle')}</a>`);
    }
  }
  function parseToken(raw) {
    const v = String(raw || '').trim(), m = v.match(/token=([A-Za-z0-9+\/=_-]+)/);
    if (m) { try { const p = atob(decodeURIComponent(m[1]).replace(/-/g, '+').replace(/_/g, '/')).split(':::'); if (/^[a-f0-9]{32}$/i.test(p[1] || '')) return p[1]; } catch (e) { /* non è base64 */ } }
    return /^[a-f0-9]{32}$/i.test(v) ? v : '';
  }
  async function moodleConnect(raw) {
    const token = parseToken(raw);
    if (!token) { H.MERR = 'format'; keep(render); return; }
    MT = { token };
    try {
      const si = await mws('core_webservice_get_site_info');
      MT.userid = si.userid; MT.name = si.fullname; saveMT(); H.MERR = '';
      await moodleSync(true);
    } catch (e) { MT = null; saveMT(); H.MERR = e.code === 'invalidtoken' ? 'invalidtoken' : 'net'; keep(render); }
  }
  // Indirizzo per farsi dare la chiave da Moodle (lo stesso finché l'app resta aperta: può servire copiarlo).
  const mLaunch = () => H.MLAUNCH || (H.MLAUNCH = `${MOODLE}/admin/tool/mobile/launch.php?service=moodle_mobile_app&passport=${Math.floor(Math.random() * 1e9)}&urlscheme=moodlemobile&confirmed=1`);
  function moodleCard() {
    const st = H.MD.synced ? parseD(H.MD.synced) : null, launch = mLaunch(), iosApp = (isIPhone || isIPad) && isStandalone();
    if (!mOn() || MT.bad) return `<section class="card" id="moodle"><h3>🎓 Moodle</h3>
      ${MT && MT.bad ? `<p class="warn small">${t('m.bad')}</p>` : ''}${H.MERR === 'format' ? `<p class="warn small">${t('m.format')}</p>` : H.MERR === 'invalidtoken' ? `<p class="warn small">${t('m.invalid')}</p>` : H.MERR === 'net' ? `<p class="warn small">${t('m.net')}</p>` : ''}
      <p class="small">${t('m.intro')}</p>
      ${iosApp ? `<ol class="small"><li>${t('m.i1')}</li><li>${t('m.s2')}</li><li>${t('m.s3')}</li><li>${t('m.i4')}</li></ol>
      <a class="row link" href="x-safari-${esc(launch)}"><span class="ico">🧭</span><span class="grow"><span class="lbl">${t('m.safari')}</span><span class="sub">moodle-app2.let.ethz.ch</span></span><span class="chev">›</span></a>
      <p class="muted small">${t('m.noSafari')} <button type="button" class="linkbtn" data-action="m-copyurl">📋 ${t('m.copyUrl')}</button></p>
      ${H.MCOPIED ? `<p class="small ok">✅ ${t('m.copied')}</p>` : ''}`
      : `<ol class="small"><li>${t('m.s1')}</li><li>${t('m.s2')}</li><li>${t('m.s3')}</li><li>${t('m.s4')}</li></ol>
      ${linkRow(t('m.keys'), launch, 'moodle-app2.let.ethz.ch', '🔑')}`}
      <form id="moodleform" class="stack" onsubmit="return false">
        <input name="token" type="password" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${t('m.ph')}" required>
        ${navigator.clipboard && navigator.clipboard.readText ? `<button type="button" class="btn primary" data-action="moodle-paste">📋 ${t('m.paste')}</button>` : ''}
        <button class="btn ${navigator.clipboard && navigator.clipboard.readText ? '' : 'primary'}" data-action="moodle-connect">${t('m.connect')}</button></form>
      <p class="muted small">🔒 ${t('m.safe')}</p></section>`;
    return `<section class="card" id="moodle"><h3>🎓 Moodle</h3>
      <p>✅ ${t('m.on', { n: esc(MT.name || '') })}</p>
      <p class="muted small">${msyncing ? '⏳ ' + t('m.syncing') : st ? t('m.synced', { when: fmtDate(st, true) }) : ''}${H.MERR === 'net' ? '<br>⚠️ ' + t('m.net') : ''}</p>
      <button class="btn" data-action="moodle-sync" ${msyncing ? 'disabled' : ''}>🔄 ${t('m.sync')}</button>
      <button class="btn ghost danger small" data-action="moodle-off">${t('m.off')}</button>
      <p class="muted small">🔒 ${t('m.safe')}</p></section>`;
  }

  /* ---------- Notifiche push: il server (Cloudflare) invia promemoria e avvisi di file nuovi ---------- */
  const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const pushReady = () => !!(H.PUSH_URL && H.PUSH_KEY);
  const PREM = ['3h', '1d', '1d+3h'];
  const pushPrefs = () => Object.assign({ on: false, files: true, deadlines: true, exams: true, rem: '1d+3h' }, S.push || {});
  // Preferenze per corso: scadenze, materiale del corso, materiale del proprio TA, esame.
  const PCK = ['due', 'mat', 'ta', 'exam'];
  const pushC = (id) => Object.assign({ due: true, mat: true, ta: true, exam: true }, (S.pushC || {})[id]);
  // Dove carica il proprio TA: il token della cartella Polybox o la pagina del link del gruppo (come taFiles).
  function taSpec(id) {
    const g = custom(id).group; if (!g) return null;
    if (!g.link) return g.ta && taWords(g.ta).length ? { name: String(g.ta).slice(0, 80) } : null;
    const tok = (g.link.match(/polybox\.ethz\.ch\/index\.php\/s\/([A-Za-z0-9]+)/) || [])[1];
    return tok ? { tok } : { dir: g.link.replace(/[?#].*$/, '').replace(/[^/]*$/, '') };
  }
  function pushCourseChips(id, long) {
    const P = pushPrefs(), pc = pushC(id), hasTA = !!taSpec(id);
    const off = { due: !P.deadlines, mat: !P.files, ta: !P.files || !hasTA, exam: !P.exams };
    const any = PCK.some((k) => pc[k] && !off[k]);
    return `<div class="chips small pcchips">${PCK.map((k) => `<button class="chip ${pc[k] && !off[k] ? 'on' : ''}" ${off[k] ? 'disabled' : ''} data-action="pushc" data-id="${id}" data-k="${k}">${t('push.pc.' + k)}</button>`).join('')}
      <button class="chip ghost" data-action="pushc-all" data-id="${id}" data-v="${any ? 0 : 1}">${t(any ? 'push.pc.none' : 'push.pc.all')}</button></div>
      ${P.files && !hasTA ? (long ? `<p class="muted small">${t('push.pc.noGroup')}</p>` : `<a class="small" href="#/course/${id}#group">${t('push.pc.noGroup1')} ›</a>`) : ''}`;
  }
  // Visibile appena le notifiche sono possibili su questo dispositivo, anche prima di attivarle.
  const pushPossible = () => pushReady() && canPush() && !((isIPhone || isIPad) && !isStandalone());
  function pushCourseCard(id) {
    if (!pushPossible()) return '';
    const on = pushPrefs().on;
    return `<section class="card" data-pane="ov" id="cnotif"><h3>🔔 ${t('push.pc.course')}</h3>${pushCourseChips(id, true)}
      ${on ? '' : `<a class="small" href="#/settings#notif">${t('push.pc.offNote')} ›</a>`}</section>`;
  }
  async function pushSub() {
    if (!canPush()) return null;
    const reg = await navigator.serviceWorker.getRegistration();
    return reg ? reg.pushManager.getSubscription() : null;
  }
  // Promemoria già pronti (ora, titolo, testo): il server li invia all'ora giusta anche ad app chiusa.
  function pushReminders() {
    const P = pushPrefs(), now = Date.now(), lim = now + 60 * 864e5, out = [];
    const add = (t, title, body, url, k) => { if (t > now && t < lim) out.push({ t, title, body, url, k }); };
    for (const x of deadlines({ admin: true, holidays: false })) {
      const url = x.course ? `#/course/${x.course}` : '#/deadlines', eurl = x.href || url + '#exam';
      if (x.type === 'exam') {
        if (!P.exams || (x.course && !pushC(x.course).exam)) continue;
        [7 * 864e5, 864e5].forEach((o) => add(x.date - o, `🎯 ${x.title}`, `${fmtDate(x.date, true)}${x.room ? ' · ' + x.room : ''}`, eurl, 'exam'));
      } else if (x.type === 'admin') {
        if (!P.exams || !(x.a.important || x.a.kind === 'exam' || x.a.kind === 'enrol')) continue;
        const d = new Date(x.date); d.setDate(d.getDate() - 1); d.setHours(9, 0, 0, 0);
        add(d.getTime(), `🏛️ ${x.title}`, x.end ? `${fmtDate(x.date)} – ${fmtDate(x.end)}` : fmtDate(x.date), url, 'admin');
      } else {
        if (!P.deadlines || (x.course && !pushC(x.course).due)) continue;
        const icon = { quiz: '🧩', mquiz: '🧩', massign: '📤' }[x.type] || '📝';
        const offs = P.rem === '3h' ? [3 * 3600e3] : P.rem === '1d' ? [864e5] : [864e5, 3 * 3600e3];
        offs.forEach((o) => add(x.date - o, `${icon} ${x.title}`, t('push.due', { when: fmtDate(x.date, true) }), url, 'due'));
      }
    }
    return out.sort((a, b) => a.t - b.t);
  }
  let pushTimer = null;
  const pushLater = () => { if (pushPrefs().on) { clearTimeout(pushTimer); pushTimer = setTimeout(() => pushSync(false), 3000); } };
  async function pushSync(force) {
    const P = pushPrefs();
    if (!P.on || !pushReady() || !location.protocol.startsWith('http')) return;
    const sub = await pushSub();
    if (!sub) { S.push = Object.assign(P, { on: false }); localStorage.setItem(KEY, JSON.stringify(S)); return; }
    const body = { sub: sub.toJSON(), lang: H.lang, semkez: term().semkez, prefs: { files: P.files },
      courses: S.active.map(course).filter((c) => c && c.number).map((c) => { const pc = pushC(c.id), ta = pc.ta ? taSpec(c.id) : null;
        return Object.assign({ n: c.number, id: c.id, t: c.title, f: pc.mat ? 1 : 0 }, ta ? { ta } : {}); }), rem: pushReminders() };
    const txt = JSON.stringify(body), day = new Date().toDateString();
    let h = 0; for (let i = 0; i < txt.length; i++) h = (h * 31 + txt.charCodeAt(i)) | 0;
    const sig = `${h}|${day}`;
    if (!force && localStorage.getItem('mathehub.pushsig') === sig) return;
    try {
      const r = await fetch(H.PUSH_URL + '/sub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: txt });
      if (r.ok) localStorage.setItem('mathehub.pushsig', sig);
    } catch (e) { /* riprovo alla prossima apertura */ }
  }
  async function pushOn() {
    H.PERR = '';
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { H.PERR = 'denied'; keep(render); return; }
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const k = H.PUSH_KEY.replace(/-/g, '+').replace(/_/g, '/');
        const key = Uint8Array.from(atob(k + '='.repeat((4 - (k.length % 4)) % 4)), (c) => c.charCodeAt(0));
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      }
      S.push = Object.assign(pushPrefs(), { on: true }); save();
      await pushSync(true);
      await pushTest();
    } catch (e) { H.PERR = 'fail'; }
    keep(render);
  }
  async function pushOff() {
    const sub = await pushSub().catch(() => null);
    if (sub) {
      fetch(H.PUSH_URL + '/unsub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
      await sub.unsubscribe().catch(() => {});
    }
    S.push = Object.assign(pushPrefs(), { on: false }); save(); localStorage.removeItem('mathehub.pushsig'); keep(render);
  }
  async function pushTest() {
    const sub = await pushSub(); if (!sub) return;
    await fetch(H.PUSH_URL + '/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
  }
  function pushCard() {
    const P = pushPrefs();
    const head = `<section class="card" id="notif"><h3>🔔 ${t('push.title')}</h3>`;
    if (!pushReady()) return head + `<p class="muted small">${t('push.soon')}</p></section>`;
    if ((isIPhone || isIPad) && !isStandalone()) return head + `<p class="small">${t('push.install')}</p><a class="small" href="#/guide">${t('push.howInstall')} ›</a></section>`;
    if (!canPush()) return head + `<p class="muted small">${t('push.unsupported')}</p></section>`;
    const chk = (f) => `<label class="check"><input type="checkbox" ${P[f] ? 'checked' : ''} data-change="push-pref" data-f="${f}"> ${t('push.k.' + f)}</label>`;
    return head + `${chk('files')}${chk('deadlines')}
      ${P.deadlines ? `<label class="field">${t('push.when')}<select data-change="push-pref" data-f="rem">${PREM.map((k) => `<option value="${k}" ${P.rem === k ? 'selected' : ''}>${t('push.r.' + k.replace('+', '_'))}</option>`).join('')}</select></label>` : ''}
      ${chk('exams')}
      ${S.active.length ? `<details class="pcwrap" id="pcwrap"><summary>${t('push.pc.title')}</summary><p class="muted small">${t('push.pc.hint')}</p>
        ${S.active.map(course).filter(Boolean).map((c) => `<div class="pcrow"><b>${esc(c.title)}</b>${pushCourseChips(c.id)}</div>`).join('')}</details>` : ''}
      ${H.PERR ? `<p class="warn small">${t('push.err.' + H.PERR)}</p>` : ''}
      ${P.on ? `<p>✅ ${t('push.on')}</p><button class="btn" data-action="push-test">${t('push.test')}</button>
        <button class="btn ghost danger small" data-action="push-off">${t('push.off')}</button>`
        : `<button class="btn primary" data-action="push-on">🔔 ${t('push.enable')}</button>`}
      <p class="muted small">🔒 ${t('push.privacy')}</p></section>`;
  }

  H.pushLater = pushLater;

  /* ---------- File salvati sul telefono (Cache Storage) e ricerca nel testo ---------- */
  const OCACHE = 'mathehub-offline', OKEY = 'mathehub.offline';
  try { H.OFF = JSON.parse(localStorage.getItem(OKEY) || '{}') || {}; } catch (e) { H.OFF = {}; }
  const saveOff = () => localStorage.setItem(OKEY, JSON.stringify(H.OFF));
  const fkey = (f) => (f.moodle ? 'm:' : '') + f.url;
  const ckey = (k) => 'https://offline.mathehub/' + encodeURIComponent(k);
  const isSaved = (f) => !!H.OFF[fkey(f)];
  const fsize = (n) => (n > 1e9 ? fmt(n / 1e9) + ' GB' : n > 1e6 ? fmt(n / 1e6) + ' MB' : Math.max(1, Math.ceil(n / 1e3)) + ' kB');
  H.FREG = {};
  // Si può salvare: Moodle con la chiave, i file pubblici dei siti ETH tramite il nostro server.
  function canSave(f) {
    if (f.ext || f.login || !f.url || /\.mp4(\?|$)/i.test(f.url)) return false;
    if (f.moodle) return mOn();
    try { return !!H.PUSH_URL && /(^|\.)ethz\.ch$/.test(new URL(f.url).hostname); } catch (e) { return false; }
  }
  async function fetchBlob(f) {
    let r;
    if (f.moodle) r = await fetch(f.url, { method: 'POST', body: new URLSearchParams({ token: MT.token }) });
    else r = await fetch(`${H.PUSH_URL}/f?u=${encodeURIComponent(f.url)}`);
    const ct = r.headers.get('content-type') || '';
    if (!r.ok || ct.includes('application/json')) throw new Error('dl');
    return r.blob();
  }
  const fname = (f) => f.name || decodeURIComponent((f.url.match(/files=([^&]+)/) || f.url.match(/\/([^/?#]+)(?:[?#]|$)/) || [])[1] || 'file').replace(/\+/g, ' ');
  async function pdfPages(blob) {
    const lib = await import(new URL('js/vendor/pdfjs/pdf.min.mjs', document.baseURI).href);
    lib.GlobalWorkerOptions.workerSrc = new URL('js/vendor/pdfjs/pdf.worker.min.mjs', document.baseURI).href;
    const task = lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }), doc = await task.promise;
    const pages = [];
    for (let i = 1; i <= Math.min(doc.numPages, 600); i++) {
      const tc = await (await doc.getPage(i)).getTextContent();
      pages.push(tc.items.map((x) => x.str).join(' ').replace(/\s+/g, ' ').trim().slice(0, 6000));
    }
    task.destroy();
    return pages;
  }
  async function saveFile(f, cid) {
    const k = fkey(f), blob = await fetchBlob(f), cache = await caches.open(OCACHE);
    const type = blob.type || 'application/octet-stream';
    await cache.put(ckey(k), new Response(blob, { headers: { 'Content-Type': type } }));
    let txt = false;
    if (f.moodle && /pdf/.test(type + fname(f))) {
      try { await cache.put(ckey(k) + '?text', new Response(JSON.stringify({ p: await pdfPages(blob) }))); txt = true; } catch (e) { console.warn('Testo del PDF non letto:', e); /* PDF senza testo o iOS vecchio */ }
    }
    H.MTEXT = null;
    H.OFF[k] = { t: f.title, c: cid, n: fname(f), s: blob.size, ty: type, at: new Date().toISOString(), txt, url: f.url, m: !!f.moodle, cm: f.cm || '' };
    saveOff();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
  async function delFiles(keys) {
    const cache = await caches.open(OCACHE);
    H.MTEXT = null;
    for (const k of keys) { await cache.delete(ckey(k)); await cache.delete(ckey(k) + '?text'); delete H.OFF[k]; }
    saveOff();
  }
  // Apre la copia salvata: «Apri» o «Condividi o salva», come per i file Moodle.
  async function openSaved(k, page) {
    const m = H.OFF[k]; if (!m) return;
    const r = await (await caches.open(OCACHE)).match(ckey(k));
    if (!r) { await delFiles([k]); keep(render); return; }
    const blob = await r.blob();
    if (H.MBLOB) URL.revokeObjectURL(H.MBLOB.url);
    const file = new File([blob], m.n, { type: m.ty });
    H.MBLOB = { file, url: URL.createObjectURL(file) };
    const share = navigator.canShare && navigator.canShare({ files: [file] });
    const open = !(isStandalone() && (isIPhone || isIPad)) || !share;
    sheet(`<p><b>${esc(m.t)}</b></p><p class="muted small">📥 ${t('o.savedCopy')} · ${fsize(m.s)}${page ? ' · ' + t('s.page', { n: page }) : ''}</p>
      ${open ? `<a class="btn primary" href="${H.MBLOB.url}${page ? '#page=' + page : ''}" target="_blank" rel="noopener">📄 ${t('m.open')}</a>` : ''}
      ${share ? `<button class="btn ${open ? '' : 'primary'}" data-action="mshare">📤 ${t('m.share')}</button>` : ''}
      ${m.m ? `<a class="btn ghost" href="${esc(m.cm)}" target="_blank" rel="noopener">🎓 ${t('m.inMoodle')}</a>` : `<a class="btn ghost" href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener">🌐 ${t('o.online')}</a>`}`);
  }
  // Pulsante accanto a ogni file: salva / salvato.
  function saveBtn(f) {
    if (!canSave(f)) return '';
    const k = fkey(f); H.FREG[k] = f;
    const busy = H.SAVING && H.SAVING.has(k);
    return `<button class="fsave ${isSaved(f) ? 'on' : ''}" data-action="fsave" data-key="${esc(k)}" aria-label="${t(isSaved(f) ? 'o.del' : 'o.save')}">${busy ? '⏳' : isSaved(f) ? '📥' : '⬇︎'}</button>`;
  }
  async function toggleSave(k) {
    const f = H.FREG[k]; if (!f) return;
    if (H.OFF[k]) { if (confirm(t('o.delOne', { t: f.title }))) { await delFiles([k]); keep(render); } return; }
    (H.SAVING = H.SAVING || new Set()).add(k); keep(render);
    try { await saveFile(f, f.cid); } catch (e) { alert(t('o.err')); }
    H.SAVING.delete(k); keep(render);
  }
  async function saveCourse(cid, list) {
    const todo = list.filter((f) => canSave(f) && !isSaved(f));
    H.BULK = { cid, done: 0, n: todo.length, fail: 0 }; keep(render);
    for (const f of todo) {
      try { await saveFile(f, cid); } catch (e) { H.BULK.fail++; }
      H.BULK.done++;
      const el = document.getElementById('bulk-' + cid); if (el) el.textContent = t('o.progress', { a: H.BULK.done, n: H.BULK.n });
    }
    const fail = H.BULK.fail; H.BULK = null; keep(render);
    if (fail) alert(t('o.someFail', { n: fail }));
  }
  function courseFiles(id) {
    const ix = idx(id);
    const seen = new Set();
    return [...(ix ? ix.files : []), ...(mOn() ? mfiles(id) : [])].filter((f) => { const k = fkey(f); if (seen.has(k)) return false; seen.add(k); return true; })
      .map((f) => Object.assign({ cid: id }, f));
  }
  function bulkBox(id) {
    const list = courseFiles(id).filter(canSave); if (!list.length) return '';
    const saved = list.filter(isSaved).length;
    if (H.BULK && H.BULK.cid === id) return `<p class="small" id="bulk-${id}">${t('o.progress', { a: H.BULK.done, n: H.BULK.n })}</p>`;
    return `<div class="bulk"><span class="muted small">📥 ${t('o.count', { a: saved, n: list.length })}</span>
      ${saved < list.length ? `<button class="btn small" data-action="fsave-all" data-id="${id}" ${H.BULK ? 'disabled' : ''}>⬇︎ ${t('o.saveAll')}</button>` : ''}</div>`;
  }
  async function viewOffline() {
    const by = {};
    for (const [k, m] of Object.entries(H.OFF)) (by[m.c] = by[m.c] || []).push([k, m]);
    const tot = Object.values(H.OFF).reduce((s, m) => s + (m.s || 0), 0);
    const est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate().catch(() => null) : null;
    layout(t('o.title'), `<section class="card"><p>${t('o.total', { n: Object.keys(H.OFF).length, s: fsize(tot) })}</p>
        ${est && est.quota ? `<p class="muted small">${t('o.quota', { s: fsize(est.quota) })}</p>` : ''}
        <p class="muted small">${t('o.hint')}</p>
        ${Object.keys(H.OFF).length ? `<button class="btn ghost danger small" data-action="odel-all">${t('o.delAll')}</button>` : ''}</section>
      ${Object.entries(by).map(([cid, xs]) => { const c = course(cid) || { title: cid };
        return `<section class="card"><h3>${esc(c.title)}</h3>
          ${xs.map(([k, m]) => `<div class="frow"><a class="row link file" href="#" data-action="ofile" data-key="${esc(k)}"><span class="ico">${/pdf/.test(m.ty) ? '📄' : '📎'}</span>
            <span class="grow"><span class="lbl">${esc(m.t)}</span><span class="sub">${fsize(m.s)}${m.m ? ' · Moodle' : ''}</span></span></a>
            <button class="fsave on" data-action="odel" data-key="${esc(k)}" aria-label="${t('o.del')}">🗑</button></div>`).join('')}
          <button class="btn ghost danger small" data-action="odel-course" data-id="${esc(cid)}">${t('o.delCourse')}</button></section>`; }).join('')}`,
      { tab: 'more', back: '#/more' });
  }

  /* Ricerca: titoli di tutti i file + testo dei PDF (pubblici da GitHub, Moodle da quelli salvati). */
  H.TEXT = {};
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  async function textFor(num) {
    const sk = term().semkez, key = sk + '/' + num;
    if (H.TEXT[key]) return H.TEXT[key];
    const d = await getJSON(`data/text/${sk}/${num}.json`);
    const files = {};
    for (const [u, v] of Object.entries((d && d.files) || {})) if (v.p) files[u] = { r: v.p, n: v.p.map(norm) };
    return (H.TEXT[key] = files);
  }
  async function moodleTexts() {
    if (H.MTEXT) return H.MTEXT;
    const out = {}, cache = await caches.open(OCACHE);
    for (const [k, m] of Object.entries(H.OFF)) {
      if (!m.txt) continue;
      const r = await cache.match(ckey(k) + '?text');
      if (r) { const p = (await r.json()).p; out[k] = { r: p, n: p.map(norm) }; }
    }
    return (H.MTEXT = out);
  }
  // Anteprima intorno alla prima parola trovata, con le parole cercate evidenziate nel testo originale.
  function snippet(raw, low, terms) {
    if (low.length !== raw.length) raw = low; // caso raro: lettere che cambiano lunghezza
    const p = low.indexOf(terms[0]), a = Math.max(0, p - 70), z = Math.min(raw.length, p + terms[0].length + 110);
    const marks = [];
    for (const w of terms) { let i = low.indexOf(w, a); while (i >= 0 && i < z) { marks.push([i, i + w.length]); i = low.indexOf(w, i + w.length); } }
    marks.sort((x, y) => x[0] - y[0]);
    let out = a ? '…' : '', pos = a;
    for (const [x, y] of marks) { if (x < pos) continue; out += esc(raw.slice(pos, x)) + '<mark>' + esc(raw.slice(x, Math.min(y, z))) + '</mark>'; pos = Math.min(y, z); }
    return out + esc(raw.slice(pos, z)) + (z < raw.length ? '…' : '');
  }
  let searchSeq = 0;
  async function runSearch(q) {
    const box = document.getElementById('sresults'); if (!box) return;
    const terms = norm(q).split(/\s+/).filter((w) => w.length >= 2);
    if (!terms.length || norm(q).replace(/\s/g, '').length < 3) { box.innerHTML = `<p class="muted small">${t('s.min')}</p>`; return; }
    const seq = ++searchSeq;
    box.innerHTML = `<p class="muted small">⏳ ${t('s.searching')}</p>`;
    const mt = await moodleTexts();
    const groups = [];
    for (const id of S.active) {
      const c = course(id); if (!c) continue;
      const txt = c.number ? await textFor(c.number) : {};
      if (seq !== searchSeq) return;
      const hits = [];
      const seen = new Set();
      for (const f of courseFiles(id)) {
        const k = fkey(f); if (seen.has(k)) continue; seen.add(k);
        const titleHit = terms.every((w) => norm(f.title).includes(w));
        const pages = f.moodle ? mt[k] : txt[f.url];
        const ph = [];
        if (pages) pages.n.forEach((p, i) => { if (ph.length < 3 && terms.every((w) => p.includes(w))) ph.push(i + 1); });
        if (titleHit || ph.length) hits.push({ f, k, titleHit, ph, pages });
      }
      hits.sort((a, b) => b.titleHit - a.titleHit || b.ph.length - a.ph.length);
      if (hits.length) groups.push([c, hits.slice(0, 25)]);
    }
    if (seq !== searchSeq) return;
    box.innerHTML = groups.length ? groups.map(([c, hits]) => `<section class="card"><h3>${esc(c.title)}</h3>${hits.map((h) => {
      H.FREG[h.k] = h.f;
      return `<div class="hit"><a class="row link file" href="${esc(h.f.moodle ? h.f.cm : safeUrl(h.f.url))}" target="_blank" rel="noopener" data-action="sopen" data-key="${esc(h.k)}" data-page="${h.ph[0] || ''}">
        <span class="ico">${isSaved(h.f) ? '📥' : h.f.moodle ? '🎓' : '📄'}</span><span class="grow"><span class="lbl">${esc(h.f.title)}</span>
        <span class="sub">${h.ph.length ? t('s.pages', { p: h.ph.join(', ') }) : t('s.inTitle')}</span></span><span class="chev">›</span></a>
        ${h.ph.length ? `<p class="snip small">${snippet(h.pages.r[h.ph[0] - 1], h.pages.n[h.ph[0] - 1], terms)}</p>` : ''}</div>`; }).join('')}</section>`).join('')
      : `<p class="card muted">${t('s.none')}</p>`;
  }
  function viewSearch() {
    const q = H.LASTQ || '';
    layout(t('s.title'), `<div class="card"><input id="sq" type="search" inputmode="search" placeholder="${t('s.ph')}" value="${esc(q)}" autocomplete="off">
      <p class="muted small">${t('s.hint')}</p></div><div id="sresults"></div>`, { tab: 'more', back: '#/more' });
    const inp = document.getElementById('sq');
    let tm = null;
    inp.addEventListener('input', () => { H.LASTQ = inp.value; clearTimeout(tm); tm = setTimeout(() => runSearch(inp.value), 300); });
    if (q) runSearch(q); else if (!isIPhone) inp.focus();
  }
  // Tocco su un risultato: copia salvata se c'è, altrimenti Moodle (con la chiave) o il sito.
  function openHit(k, page) {
    const f = H.FREG[k];
    if (H.OFF[k]) return openSaved(k, page), true;
    if (f && f.moodle) return openMFile(f.mid, f.k), true;
    if (f && page) { window.open(safeUrl(f.url) + '#page=' + page, '_blank', 'noopener'); return true; }
    return false;
  }


  /* ---------- Account con passkey e sincronizzazione ---------- */
  // Account creati prima del trasloco: la passkey vale sul vecchio indirizzo, che fa l'accesso e passa l'account qui.
  const OLD_LOGIN = 'https://wsdvvkfjjs-code.github.io/mathe-hub/?login=1';
  const AKEY = 'mathehub.account';
  let AC; try { AC = JSON.parse(localStorage.getItem(AKEY) || 'null'); } catch (e) { AC = null; }
  const saveAC = () => (AC ? localStorage.setItem(AKEY, JSON.stringify(AC)) : localStorage.removeItem(AKEY));
  const canPasskey = () => !!(window.PublicKeyCredential && navigator.credentials && H.PUSH_URL);
  const B64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const UB64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
  async function api(path, body, opts = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (AC && AC.token) headers.Authorization = 'Bearer ' + AC.token;
    const r = await fetch(H.PUSH_URL + path, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined, keepalive: !!opts.keep });
    let d = {}; try { d = await r.json(); } catch (e) { /* risposta vuota */ }
    if (r.status === 401 && AC && !path.startsWith('/msg')) { AC = null; saveAC(); } // sessione scaduta o account eliminato
    if (r.status === 403 && d.error === 'origin') throw new Error('origin');
    return [r.status, d];
  }
  const deviceLabel = () => (isIPhone ? 'iPhone' : isIPad ? 'iPad' : isAndroid ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Browser');
  // I dati che seguono l'account: tutto lo stato dell'app tranne ciò che vale solo per questo dispositivo.
  const syncData = () => { const d = Object.assign({}, S); delete d.installDismissed; return d; };
  function applyRemote(d) {
    S = Object.assign(defaults(), d.data, { installDismissed: S.installDismissed });
    migrate(); localStorage.setItem(KEY, JSON.stringify(S)); H.lang = S.lang;
    Object.assign(AC, { rev: d.rev, dirty: false, last: Date.now() }); saveAC();
    if (!document.activeElement || !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) keep(render);
    loadIndex();
  }
  function syncLater() {
    if (!AC) return;
    AC.dirty = true; AC.mt = Date.now(); saveAC();
    clearTimeout(H.syncT); H.syncT = setTimeout(syncNow, 6000);
  }
  H.syncLater = syncLater;
  // Prima scrive le modifiche di qui (dicendo su quale versione si basano), altrimenti legge quelle nuove.
  // Se due dispositivi hanno cambiato qualcosa, vince la modifica più recente.
  async function syncNow(opts = {}) {
    if (!AC || !AC.token || H.syncing) return;
    H.syncing = true;
    try {
      for (let i = 0; i < 3; i++) {
        if (AC.dirty) {
          const [st, d] = await api('/sync', { data: syncData(), base: AC.rev || 0 }, opts);
          if (st === 200) { Object.assign(AC, { rev: d.rev, dirty: false, last: Date.now() }); saveAC(); break; }
          if (st !== 409) break;
          if ((d.at || 0) > (AC.mt || 0)) { applyRemote(d); break; }
          AC.rev = d.rev; saveAC();
        } else {
          const [st, d] = await api('/sync');
          if (st !== 200) break;
          if (!d.data) { AC.dirty = true; AC.mt = Date.now(); continue; } // account nuovo: carica i dati di questo dispositivo
          if (d.rev > (AC.rev || 0)) applyRemote(d); else { AC.last = Date.now(); saveAC(); }
          break;
        }
      }
    } catch (e) { /* senza rete: riprova al prossimo avvio */ }
    H.syncing = false;
    if (location.hash.startsWith('#/settings')) keep(render);
  }
  function startSession(r) {
    AC = { token: r.token, uid: r.uid, name: r.name, admin: !!r.admin, rev: 0, dirty: false };
    saveAC();
  }
  async function passkeyCreate(name) {
    const [st, o] = await api('/auth/reg/start', { name });
    if (st !== 200) throw new Error(st === 429 ? 'wait' : 'net-' + st);
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: UB64(o.challenge), rp: o.rp, user: { id: UB64(o.user.id), name: o.user.name, displayName: o.user.displayName },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'preferred' },
      attestation: 'none', timeout: 120000, excludeCredentials: (o.exclude || []).map((id) => ({ type: 'public-key', id: UB64(id) })) } });
    const [st2, r] = await api('/auth/reg/finish', { id: cred.id, clientDataJSON: B64(cred.response.clientDataJSON), attestationObject: B64(cred.response.attestationObject), label: deviceLabel() });
    if (st2 !== 200) throw new Error('server-' + (r.why || st2));
    return r;
  }
  async function loginChallenge() {
    if (H.LCH && Date.now() - H.LCH.at < 4 * 60e3) return [200, H.LCH];
    const [st, o] = await api('/auth/login/start', {});
    if (st === 200) H.LCH = Object.assign(o, { at: Date.now() });
    return [st, o];
  }
  function prefetchLogin() { if (canPasskey() && !AC && !(H.LCH && Date.now() - H.LCH.at < 3 * 60e3)) loginChallenge().catch(() => {}); }
  async function passkeyLogin() {
    const [st, o] = await loginChallenge();
    H.LCH = null;
    if (st !== 200) throw new Error(st === 429 ? 'wait' : 'net-' + st);
    const a = await navigator.credentials.get({ publicKey: { challenge: UB64(o.challenge), rpId: o.rpId, userVerification: 'preferred', timeout: 120000 } });
    const [st2, r] = await api('/auth/login/finish', { id: a.id, clientDataJSON: B64(a.response.clientDataJSON), authenticatorData: B64(a.response.authenticatorData), signature: B64(a.response.signature) });
    if (st2 !== 200) throw new Error(st2 === 404 ? 'unknown' : 'server-' + (r.why || st2));
    return r;
  }
  // Messaggio con un codice breve della causa, per capire cosa non va.
  const passErr = (e) => { console.warn('Passkey:', e); const c = e && e.message === 'origin' ? 'acc.origin' : e && e.message === 'unknown' ? 'acc.unknown' : e && e.message === 'wait' ? 'acc.wait' : e && e.name === 'NotAllowedError' ? 'acc.cancelled' : 'acc.err';
    alert(t(c) + (c === 'acc.err' || c === 'acc.cancelled' ? ` (${String((e && (e.name !== 'Error' ? e.name + ': ' : '') + e.message) || e).slice(0, 120)})` : '')); };
  async function accCreate() {
    const name = (document.getElementById('accname') || {}).value || '';
    if (!name.trim()) { document.getElementById('accname').focus(); return; }
    try { startSession(await passkeyCreate(name.trim())); AC.dirty = true; AC.mt = Date.now(); saveAC(); await syncNow(); alert(t('acc.created')); }
    catch (e) { passErr(e); }
    keep(render);
  }
  // Accesso: se l'account ha già dei dati e anche questo dispositivo, si sceglie quali tenere.
  async function accLogin(fromWelcome, how = passkeyLogin) {
    try {
      startSession(await how());
      const [st, d] = await api('/sync');
      if (st === 200 && d.data) {
        const local = S.onboarded && S.active.length && !fromWelcome;
        if (!local || confirm(t('acc.useRemote'))) applyRemote(d);
        else { AC.rev = d.rev; AC.dirty = true; AC.mt = Date.now(); saveAC(); await syncNow(); }
      } else { AC.dirty = true; AC.mt = Date.now(); saveAC(); await syncNow(); }
      if (fromWelcome) location.hash = S.onboarded ? '#/courses' : '#/welcome/2';
    } catch (e) { if (e && e.alt) { altErr(e); return; } passErr(e); } // con un errore di codice o password il modulo resta compilato
    keep(render);
  }
  // Accesso e account senza passkey: codice di collegamento e password.
  const altFail = (st, r) => { const e = new Error(st === 429 ? 'wait' : (r && r.error) || 'net-' + st); e.alt = true; throw e; };
  const altErr = (e) => alert(t({ wait: 'acc.wait', wrong: 'acc.pwWrong', code: 'acc.codeBad', taken: 'acc.taken', user: 'acc.userBad', password: 'acc.pwBad', last: 'acc.pwLast' }[e.message] || 'acc.err'));
  async function codeLogin() {
    const el = document.getElementById('lkcode'), code = ((el && el.value) || '').replace(/\D/g, '');
    if (code.length !== 6) { const e = new Error('code'); e.alt = true; throw e; }
    const [st, r] = await api('/link/take', { code });
    if (st !== 200) altFail(st, r);
    return r;
  }
  async function pwLogin() {
    const d = formData('pwlogin');
    if (!d.user || !d.password) { const e = new Error('wrong'); e.alt = true; throw e; }
    const [st, r] = await api('/auth/pw/login', { user: d.user, password: d.password });
    if (st !== 200) altFail(st, r);
    return r;
  }
  async function pwRegister() {
    const d = formData('pwnew');
    if (!(d.name || '').trim()) { document.querySelector('#pwnew [name=name]').focus(); return; }
    try {
      const [st, r] = await api('/auth/pw/register', { name: d.name.trim(), user: d.user, password: d.password });
      if (st !== 200) altFail(st, r);
      startSession(r); AC.dirty = true; AC.mt = Date.now(); saveAC(); await syncNow(); alert(t('acc.created'));
      if (location.hash.startsWith('#/login')) location.hash = S.onboarded ? '#/courses' : '#/welcome/2';
    } catch (e) { altErr(e); return; }
    keep(render);
  }
  async function pwSet() {
    const d = formData('pwset');
    try {
      const [st, r] = await api('/me/password', { user: d.user, password: d.password });
      if (st !== 200) altFail(st, r);
      H.ME = null; alert(t('acc.pwSaved', { u: r.user }));
    } catch (e) { altErr(e); return; }
    keep(render);
  }
  async function pwDel() {
    if (!confirm(t('acc.pwDelQ'))) return;
    const [st, r] = await api('/me/password-del', {}).catch(() => [0, {}]);
    if (st !== 200) { altErr(Object.assign(new Error((r && r.error) || 'x'), { alt: true })); return; }
    H.ME = null; keep(render);
  }
  // Codice per collegare un altro dispositivo: valido 5 minuti, si vede quando è stato usato.
  async function linkStart() {
    const [st, r] = await api('/link/start', {}).catch(() => [0, {}]);
    if (st !== 200) { alert(t(st === 429 ? 'acc.wait' : 'acc.err')); return; }
    H.LINK = { code: r.code, exp: Date.now() + r.ttl * 1000, used: false };
    clearInterval(H.LINKT);
    let n = 0;
    H.LINKT = setInterval(async () => {
      const L = H.LINK, el = document.getElementById('lktime');
      if (!L || !el || Date.now() > L.exp) { clearInterval(H.LINKT); if (L && Date.now() > L.exp) { H.LINK = null; if (el) keep(render); } return; }
      const sec = Math.ceil((L.exp - Date.now()) / 1000);
      el.textContent = t('acc.linkLeft', { t: Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') });
      if (++n % 3 === 0) {
        const [s2, d] = await api('/link/status', { code: L.code }).catch(() => [0, {}]);
        if (s2 === 200 && d.used) { clearInterval(H.LINKT); L.used = true; keep(render); }
      }
    }, 1000);
    keep(render);
  }
  function altWays(w) {
    return `<details class="alt"><summary>🔢 ${t('acc.codeHave')}</summary>
        <p class="muted small">${t('acc.codeHow')}</p>
        <input id="lkcode" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="123456" class="code">
        <button class="btn primary" data-action="acc-code" data-w="${w ? 1 : ''}">${t('acc.enter')}</button></details>
      <details class="alt"><summary>🔒 ${t('acc.pwLogin')}</summary>
        <form id="pwlogin" class="stack" onsubmit="return false">
          <input name="user" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="${t('acc.user')}">
          <input name="password" type="password" autocomplete="current-password" placeholder="${t('acc.pw')}">
          <button class="btn primary" data-action="acc-pwlogin" data-w="${w ? 1 : ''}">${t('acc.enter')}</button></form></details>
      <details class="alt"><summary>✳️ ${t('acc.pwCreate')}</summary>
        <form id="pwnew" class="stack" onsubmit="return false">
          <p class="muted small">${t('acc.pwCreateText')}</p>
          <input name="name" maxlength="40" autocomplete="nickname" placeholder="${t('acc.nameShort')}">
          <input name="user" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="30" placeholder="${t('acc.userNew')}">
          <input name="password" type="password" autocomplete="new-password" minlength="8" placeholder="${t('acc.pwNew')}">
          <button class="btn primary" data-action="acc-pwnew">${t('acc.pwCreateBtn')}</button></form></details>`;
  }
  function viewLogin() {
    layout(t('acc.loginTitle'), `<section class="card"><p class="muted small">${t('acc.loginText')}</p>
      ${canPasskey() ? (prefetchLogin(), `<button class="btn primary" data-action="acc-login-welcome">🔑 ${t('acc.login')}</button>`) : ''}
      ${altWays(true)}
      <p class="small"><a href="${OLD_LOGIN}">${t('mv.oldLogin')}</a></p></section>`,
      S.onboarded ? { back: '#/settings', tab: 'more' } : { noTabs: true, back: '#/welcome/1' });
  }
  async function accAddPasskey() { try { await passkeyCreate(''); alert(t('acc.added')); H.ME = null; } catch (e) { passErr(e); } keep(render); }
  async function accLogout() { if (!confirm(t('acc.logoutQ'))) return; await syncNow(); await api('/me/logout', {}).catch(() => {}); AC = null; saveAC(); keep(render); }
  async function accDelete() {
    if (!confirm(t('acc.deleteQ'))) return;
    const [st] = await api('/me/delete', {}).catch(() => [0]);
    if (st !== 200) { alert(t('acc.err')); return; }
    AC = null; saveAC(); alert(t('acc.deleted')); keep(render);
  }
  async function loadMe() {
    if (!AC || H.MELOAD) return;
    H.MELOAD = true;
    const [st, d] = await api('/me').catch(() => [0, {}]);
    H.MELOAD = false;
    if (st === 200) { H.ME = d; AC.admin = d.admin; AC.name = d.name; saveAC(); if (location.hash.startsWith('#/settings')) keep(render); }
  }
  function accountCard() {
    if (!H.PUSH_URL) return `<section class="card" id="account"><h3>${t('acc.title')}</h3><p class="muted small">${t('acc.unsupported')}</p></section>`;
    if (!AC && canPasskey()) prefetchLogin();
    if (!AC) return `<section class="card" id="account"><h3>${t('acc.title')}</h3><p class="muted small">${t('acc.text')}</p>
      ${canPasskey() ? `<label class="field">${t('acc.name')}<input id="accname" maxlength="40" autocomplete="nickname" placeholder="${t('acc.namePh')}"></label>
      <button class="btn primary" data-action="acc-create">${t('acc.create')}</button>
      <button class="btn" data-action="acc-login">${t('acc.login')}</button>` : `<p class="muted small">${t('acc.noPasskey')}</p>`}
      <h4>${t('acc.otherWays')}</h4>${altWays(false)}
      <p class="small"><a href="${OLD_LOGIN}">${t('mv.oldLogin')}</a></p>
      <p class="muted small">${t('acc.privacy2')}</p></section>`;
    if (!H.ME) loadMe();
    const creds = (H.ME && H.ME.creds) || [], uname = H.ME && H.ME.user, L = H.LINK && Date.now() < H.LINK.exp ? H.LINK : null;
    return `<section class="card" id="account"><h3>${t('acc.title')}</h3>
      <p>${t('acc.as', { n: esc(AC.name) })}</p>
      <p class="muted small">${H.syncing ? t('acc.syncing') : AC.dirty ? t('acc.pending') : AC.last ? t('acc.synced', { when: fmtDate(new Date(AC.last), true) }) : ''}</p>
      <button class="btn small" data-action="acc-sync">${t('acc.syncNow')}</button>
      ${creds.length ? `<h4>${t('acc.passkeys')}</h4>${creds.map((c) => `<div class="row"><span class="ico">🔑</span><span class="grow"><span class="lbl">${esc(c.label || t('acc.passkey'))}</span>
        <span class="sub">${fmtDate(new Date(c.created))}</span></span>${creds.length > 1 || uname ? `<button class="x" data-action="acc-pkdel" data-id="${esc(c.id)}" aria-label="${t('common.delete')}">×</button>` : ''}</div>`).join('')}` : ''}
      ${canPasskey() ? `<button class="btn" data-action="acc-addkey">${t('acc.addKey')}</button>
      <p class="muted small">${t('acc.addKeyHint2')}</p>` : ''}
      <h4>${t('acc.linkTitle')}</h4>
      ${L ? (L.used ? `<p class="lkdone">✓ ${t('acc.linkUsed')}</p>` : `<div class="lkcode" aria-label="${L.code}">${L.code.slice(0, 3)} ${L.code.slice(3)}</div>
        <p class="muted small center" id="lktime">${t('acc.linkLeft', { t: '5:00' })}</p><p class="muted small">${t('acc.linkThere')}</p>`)
        : `<p class="muted small">${t('acc.linkText')}</p>`}
      ${L && !L.used ? '' : `<button class="btn" data-action="acc-link">🔢 ${t('acc.linkBtn')}</button>`}
      <h4>${t('acc.pwTitle')}</h4>
      ${H.ME ? `<p class="muted small">${uname ? t('acc.pwIs', { u: esc(uname) }) : t('acc.pwNone')}</p>
      <details class="alt"><summary>${t(uname ? 'acc.pwChange' : 'acc.pwSetBtn')}</summary>
        <form id="pwset" class="stack" onsubmit="return false">
          <input name="user" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="30" value="${esc(uname || '')}" placeholder="${t('acc.userNew')}">
          <input name="password" type="password" autocomplete="new-password" minlength="8" placeholder="${t('acc.pwNew')}">
          <button class="btn primary" data-action="acc-pwset">${t('common.save')}</button></form></details>
      ${uname && creds.length ? `<button class="btn ghost small" data-action="acc-pwdel">${t('acc.pwDel')}</button>` : ''}` : ''}
      ${AC.admin ? `<a class="btn" href="#/inbox">${t('msg.inbox')}</a>` : ''}
      <button class="btn ghost" data-action="acc-logout">${t('acc.logout')}</button>
      <button class="btn ghost danger" data-action="acc-delete">${t('acc.delete')}</button></section>`;
  }

  /* ---------- Messaggi al gestore dell'app ---------- */
  const thread = () => { if (!S.msgThread) { S.msgThread = B64(crypto.getRandomValues(new Uint8Array(16))); save(); } return S.msgThread; };
  async function loadMsgs(force) {
    if (!S.msgThread || !H.PUSH_URL) return;
    if (!force && H.MSGS && Date.now() - H.MSGAT < 30 * 60e3) return;
    const [st, d] = await api('/msg?thread=' + encodeURIComponent(S.msgThread)).catch(() => [0, {}]);
    if (st === 200) { H.MSGS = d.msgs; H.MSGAT = Date.now(); if (/^#\/(contact|more)/.test(location.hash)) keep(render); }
  }
  const unreadReplies = () => (H.MSGS || []).reduce((n, m) => n + m.replies.filter((r) => r.at > (S.msgSeen || 0)).length, 0);
  const KINDS = ['bug', 'course', 'question', 'idea'];
  function viewContact(cid) {
    if (!H.MSGS && S.msgThread) loadMsgs(true);
    const mine = H.MSGS || [];
    const last = mine.reduce((m, x) => Math.max(m, ...x.replies.map((r) => r.at)), 0);
    if (last > (S.msgSeen || 0)) { S.msgSeen = last; localStorage.setItem(KEY, JSON.stringify(S)); }
    const courses = S.active.map(course).filter(Boolean);
    layout(t('msg.title'), `<section class="card"><p class="muted small">${t('msg.intro')}</p>
      <form id="msgform" class="stack" onsubmit="return false">
        <label class="field">${t('msg.kind')}<select name="kind">${KINDS.map((k) => `<option value="${k}" ${(cid ? 'course' : 'question') === k ? 'selected' : ''}>${t('msg.k.' + k)}</option>`).join('')}</select></label>
        <label class="field">${t('msg.course')}<select name="courseId"><option value="">${t('msg.noCourse')}</option>${courses.map((c) => `<option value="${esc(c.id)}" ${c.id === cid ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}</select></label>
        <label class="field">${t('msg.text')}<textarea name="text" rows="5" maxlength="4000" placeholder="${t('msg.textPh')}" required></textarea></label>
        <label class="field">${t('msg.contact')}<input name="contact" maxlength="120" placeholder="${t('msg.contactPh')}"></label>
        <button class="btn primary" data-action="msg-send">${t('msg.send')}</button></form></section>
      ${mine.length ? `<section class="card"><h3>${t('msg.mine')}</h3>${mine.slice().reverse().map((m) => `<div class="msg">
        <p class="muted small">${fmtDate(new Date(m.at), true)} · ${t('msg.k.' + m.kind)}${m.course ? ' · ' + esc(m.course) : ''}</p>
        <p class="pre">${esc(m.text)}</p>
        ${m.replies.map((r) => `<blockquote><span class="muted small">${t('msg.reply')} · ${fmtDate(new Date(r.at), true)}</span><br>${esc(r.text)}</blockquote>`).join('')
          || `<p class="muted small">${t(m.done ? 'msg.doneNoReply' : 'msg.waiting')}</p>`}</div>`).join('')}</section>` : ''}`,
      { tab: 'more', back: cid ? '#/course/' + encodeURIComponent(cid) : '#/more' });
  }
  async function sendUpdReq(btn, id) {
    const c = course(id), cu = custom(id), ix = idx(id);
    if (!c || !confirm(t('upd.confirm', { c: c.title }))) return;
    const info = [t('upd.msg', { c: c.title }), c.site ? t('upd.site', { u: c.site }) : t('upd.noSite'),
      t('upd.state', { f: ix ? ix.files.length : 0, s: cu.series.length, d: ix && ix.checked ? fmtDate(new Date(ix.checked), true) : '–' }),
      `${term().semkez} · v${VERSION}`].join('\n');
    const sub = await pushSub().catch(() => null);
    btn.disabled = true;
    const [st] = await api('/msg', { thread: thread(), kind: 'course', courseId: id, course: c.title + (c.number ? ' (' + c.number + ')' : ''),
      text: info, contact: '', lang: H.lang, ver: VERSION, endpoint: sub ? sub.endpoint : '' }).catch(() => [0]);
    btn.disabled = false;
    if (st !== 200) { alert(t(st === 429 ? 'msg.wait' : 'msg.err')); return; }
    cu.updReq = Date.now(); save(); loadMsgs(true); keep(render);
  }
  async function sendMsg(btn) {
    const d = formData('msgform');
    if (!(d.text || '').trim()) { document.querySelector('#msgform textarea').reportValidity(); return; }
    const c = d.courseId && course(d.courseId);
    const sub = await pushSub().catch(() => null);
    btn.disabled = true;
    const [st] = await api('/msg', { thread: thread(), kind: d.kind, courseId: d.courseId || '', course: c ? c.title + (c.number ? ' (' + c.number + ')' : '') : '',
      text: d.text, contact: d.contact, lang: H.lang, ver: VERSION, endpoint: sub ? sub.endpoint : '' }).catch(() => [0]);
    btn.disabled = false;
    if (st !== 200) { alert(t(st === 429 ? 'msg.wait' : 'msg.err')); return; }
    alert(t('msg.sent')); await loadMsgs(true); keep(render);
  }

  /* Posta in arrivo: solo per il gestore dell'app. */
  async function viewInbox() {
    layout(t('msg.inbox'), `<p class="muted">${t('m.loading')}</p>`, { tab: 'more', back: '#/more' });
    const [st, d] = await api('/admin/msgs', {}).catch(() => [0, {}]);
    if (location.hash !== '#/inbox') return;
    if (st !== 200) { $main().innerHTML = `<p class="card muted">${t(st === 403 || st === 401 ? 'msg.notAdmin' : 'msg.err')}</p>`; return; }
    const open = d.msgs.filter((m) => !m.done).length;
    $main().innerHTML = `<section class="card"><p>${t('msg.open', { n: open, all: d.msgs.length })}</p>
        <button class="btn small" data-action="msg-pushme">${t('msg.pushMe')}</button></section>
      ${d.msgs.map((m) => `<section class="card ${m.done ? 'is-done' : ''}">
        <p class="muted small">${fmtDate(new Date(m.at), true)} · ${t('msg.k.' + m.kind)}${m.course ? ' · <b>' + esc(m.course) + '</b>' : ''}</p>
        <p class="pre">${esc(m.text)}</p>
        <p class="muted small">${[m.name && esc(m.name), m.contact && esc(m.contact), m.lang, m.ver && 'v' + esc(m.ver), m.sub ? t('msg.hasPush') : ''].filter(Boolean).join(' · ')}</p>
        ${m.replies.map((r) => `<blockquote>${esc(r.text)}</blockquote>`).join('')}
        <textarea id="rep-${esc(m.id)}" rows="2" placeholder="${t('msg.replyPh')}"></textarea>
        <div class="btnrow"><button class="btn small" data-action="msg-reply" data-id="${esc(m.id)}">${t('msg.replyBtn')}</button>
          <button class="btn small" data-action="msg-done" data-id="${esc(m.id)}" data-done="${m.done ? '' : '1'}">${t(m.done ? 'msg.reopen' : 'msg.markDone')}</button>
          <button class="btn small danger" data-action="msg-del" data-id="${esc(m.id)}">${t('common.delete')}</button></div></section>`).join('')}`;
  }
  async function inboxAct(a, id, el) {
    if (a === 'msg-reply') {
      const text = (document.getElementById('rep-' + id) || {}).value || '';
      if (!text.trim()) return;
      await api('/admin/reply', { id, text });
    } else if (a === 'msg-done') await api('/admin/done', { id, done: !!el.dataset.done });
    else if (a === 'msg-del') { if (!confirm(t('msg.delQ'))) return; await api('/admin/delete', { id }); }
    else if (a === 'msg-pushme') {
      const sub = await pushSub().catch(() => null);
      if (!sub) { alert(t('msg.pushFirst')); location.hash = '#/settings'; return; }
      const [st] = await api('/admin/pushme', { endpoint: sub.endpoint });
      alert(t(st === 200 ? 'msg.pushOk' : 'msg.err')); return;
    }
    viewInbox();
  }

  /* ---------- Layout ---------- */
  const TABS = [['courses', '📚'], ['timetable', '🗓️'], ['deadlines', '⏰'], ['planner', '🎓'], ['more', '☰']];
  function layout(title, body, opts = {}) {
    document.title = title + ' · ' + t('app.name');
    const tab = opts.tab;
    document.getElementById('app').innerHTML = `
      <header class="top" ${opts.cc ? `style="--cc:${opts.cc}"` : ''}>${opts.back ? `<a class="back" href="${opts.back}">‹ ${t('common.back')}</a>` : '<span></span>'}
        <h1>${opts.mono ? `<span class="mono">${esc(opts.mono)}</span>` : ''}${esc(title)}</h1><span></span></header>
      <main id="main" class="${opts.wide ? 'wide' : ''}" ${opts.cc ? `style="--cc:${opts.cc}"` : ''}>${body}</main>
      ${opts.noTabs ? '' : `<nav class="tabs">${TABS.map(([id, ic]) =>
        `<a href="#/${id}" class="${tab === id ? 'on' : ''}"><span>${ic}</span>${t('nav.' + id)}</a>`).join('')}</nav>`}`;
  }

  /* ---------- Primo avvio ---------- */
  let pick = null; // Set degli id scelti nel selettore dei corsi
  function initPick(semNo) {
    // Preseleziona solo i corsi obbligatori; quelli a scelta restano proposti ma da spuntare.
    const compulsory = ['basic', 'comp2', 'comp3'];
    pick = new Set(S.active.length ? S.active : H.PLAN.filter((c) => c.sem === semNo && compulsory.includes(c.cat)).map((c) => c.id));
  }
  function steps(n) { return `<p class="step">${t('ob.step', { n, m: 4 })}</p>`; }

  function viewWelcome(step) {
    step = +step || 1;
    if (step === 1) {
      layout(t('ob.welcome.title'), `${steps(1)}
        <div class="card hero"><div class="logo">∑</div><p>${t('ob.welcome.text')}</p></div>
        <label class="field">${t('ob.lang')}${langSelect()}</label>
        <a class="btn primary" href="#/welcome/2">${t('common.next')}</a>
        ${canPasskey() ? (prefetchLogin(), '') : ''}${H.PUSH_URL ? `<a class="btn" href="#/login">${t('acc.haveAccount')}</a>` : ''}
        <label class="btn ghost file">${t('ob.import')}<input type="file" accept="application/json,.json" data-change="import"></label>`, { noTabs: true });
    } else if (step === 2) {
      layout(t('ob.sem.title'), `${steps(2)}<p class="muted">${t('ob.sem.text')}</p>
        <div class="grid3">${[1, 2, 3, 4, 5, 6].map((n) =>
          `<button class="chip big ${S.semesterNo === n ? 'on' : ''}" data-action="ob-sem" data-n="${n}">${t('sem.n', { n })}</button>`).join('')}</div>
        <a class="btn primary" href="#/welcome/3">${t('common.next')}</a>`, { noTabs: true, back: '#/welcome/1' });
    } else if (step === 3) {
      if (!pick) initPick(S.semesterNo);
      layout(t('ob.courses.title'), `${steps(3)}<p class="muted">${t('ob.courses.text')}</p>${picker()}
        <button class="btn primary" data-action="pick-finish" data-next="#/welcome/4">${t('common.next')}</button>`, { noTabs: true, back: '#/welcome/2' });
    } else {
      S.onboarded = true; save();
      // Prima configurazione finita: il tour guidato partirà da solo sulla pagina dei corsi.
      if (!localStorage.getItem('mathehub.tour')) localStorage.setItem('mathehub.tourAuto', '1');
      layout(t('ob.done.title'), `${steps(4)}<div class="card hero"><div class="logo">✓</div><p>${t('ob.done.text')}</p></div>
        <a class="btn primary" href="#/guide">${t('ob.done.guide')}</a>
        <a class="btn ghost" href="#/courses">${t('ob.done.start')}</a>`, { noTabs: true });
    }
  }

  function picker() {
    const rec = H.PLAN.filter((c) => c.sem === S.semesterNo);
    const parity = S.semesterNo % 2;
    const others = H.PLAN.filter((c) => c.sem !== S.semesterNo && c.sem % 2 === parity)
      .concat(H.PLAN.filter((c) => c.sem % 2 !== parity));
    const customs = Object.values(S.customCourses);
    const item = (c) => `<button class="pick ${pick.has(c.id) ? 'on' : ''}" data-action="pick-toggle" data-id="${c.id}">
      <span class="box">${pick.has(c.id) ? '✓' : ''}</span><span class="grow">${esc(c.title)}</span><span class="tag">${c.ects ? c.ects + ' ' + t('common.ects') : ''}</span></button>`;
    return `<h3>${t('pick.recommended', { n: S.semesterNo })}</h3><div class="list">${rec.map(item).join('')}${customs.map(item).join('')}</div>
      <details class="card"><summary>${t('pick.custom')}</summary>
        <form id="customform" class="stack" onsubmit="return false">
          ${H.CATALOG && H.CATALOG.courses ? `<p class="muted small">${t('pick.catHint')}</p><datalist id="catlist">${H.CATALOG.courses.filter((x) => !x.plan).map((x) => `<option value="${esc(x.title)}">${esc(x.number)}</option>`).join('')}</datalist>` : ''}
          <input name="title" list="catlist" placeholder="${t('pick.customTitle')}" required>
          <input name="number" placeholder="${t('pick.customNumber')}">
          <input name="site" type="url" placeholder="${t('pick.customSite')}">
          <button class="btn" data-action="pick-custom-add">${t('common.add')}</button></form></details>
      <details><summary class="h3">${t('pick.others')}</summary><div class="list">${others.map(item).join('')}</div></details>`;
  }

  function finishPick() {
    S.active = [...pick];
    for (const id of S.active) {
      if (!planById(id)) continue;
      const p = S.plan[id] || (S.plan[id] = {});
      if (!p.done) { p.planned = true; p.sem = S.semesterNo; }
    }
    for (const x of pendList()) if (x.mate && x.ex.date && !(custom(x.mate).exam || {}).date) custom(x.mate).exam = Object.assign({}, x.ex);
    S.onboarded = true; pick = null; save();
  }

  /* ---------- I miei corsi ---------- */
  // Dopo il trasloco dal vecchio indirizzo: cosa resta da fare su questo telefono.
  function movedCard() {
    let mv; try { mv = JSON.parse(localStorage.getItem('mathehub.moved') || 'null'); } catch (e) { mv = null; }
    if (!mv) return '';
    const li = [];
    if (!isStandalone() && (isIPhone || isIPad || isAndroid)) li.push(`${t('mv.home')} <a href="#/guide">${t('install.how')}</a>`);
    if (mv.acc && AC) li.push(`${t('mv.passkey')}<br><button class="btn small" data-action="acc-addkey">${t('mv.passkeyBtn')}</button>`);
    if (mv.moodle && !mOn()) li.push(`${t('mv.moodle')} <a href="#/settings#moodle">${t('mv.go')}</a>`);
    if (mv.push) li.push(`${t('mv.push')} <a href="#/settings#notif">${t('mv.go')}</a>`);
    return `<section class="card moved"><h3>${t('mv.title')}</h3><p>${t(li.length ? 'mv.intro' : 'mv.introDone')}</p>${li.length ? `<ol>${li.map((x) => `<li>${x}</li>`).join('')}</ol>` : ''}
      <button class="btn small ghost" data-action="moved-ok">${t('mv.ok')}</button></section>`;
  }
  function viewCourses() {
    const list = S.active.map(course).filter(Boolean);
    const dayKey = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date().getDay()];
    const today = slotsOn(new Date()), hol = lecState() === 'on' ? holidayOn(new Date()) : null, note = lecNote();
    const next = deadlines({ holidays: false }).filter((x) => x.date - new Date() < 8 * 864e5).slice(0, 5);
    const banner = (!isStandalone() && !S.installDismissed && (isIPhone || isIPad || isAndroid)) ?
      `<div class="card banner"><span>📲 ${t('install.banner')}</span><a href="#/guide">${t('install.how')}</a><button class="x" data-action="dismiss-install" aria-label="close">×</button></div>` : '';
    const nsCard = nsReady() ? `<section class="card moved"><p>${t('ns.banner', { term: tName(nextTerm(S.term)), old: termLabel() })}</p>
      <button class="btn small" data-action="new-sem">${t('set.newSem')}</button></section>` : '';
    layout(t('courses.title'), `${movedCard()}${wrapCard()}${nsCard}${banner}
      <div class="hello"><b class="cap">${new Date().toLocaleDateString(LOCALE(), { weekday: 'long', day: 'numeric', month: 'long' })}</b><span class="muted small">${termLabel()} · ${t('sem.n', { n: S.semesterNo })}</span></div>
      ${['sat', 'sun'].includes(dayKey) ? '' : `<section class="card"><h3>${t('courses.today')} · ${t('day.' + dayKey)}</h3>
        ${today.length ? today.map(slotRow).join('') : `<p class="muted">${note || (hol ? esc(t('adm.' + hol.id)) + ' · ' + t('tt.holiday') : t('courses.noLectures'))}</p>`}</section>`}
      ${next.length ? `<section class="card"><div class="rowhead"><h3>${t('dl.next')}</h3><a class="small" href="#/deadlines">${t('dl.all')} ›</a></div>${next.map(dlRow).join('')}</section>` : ''}
      ${list.length ? `<div class="cards">${list.map((c) => `<a class="card course" style="--cc:${ccol(c.id)}" href="#/course/${c.id}">
          <span class="mono">${esc(mono(c.title))}</span>
          <span class="ctitle">${esc(c.title)}</span>
          <span class="meta">${c.number ? esc(c.number) + ' · ' : ''}${c.ects ? c.ects + ' ' + t('common.ects') : ''}${c.block ? ' · ' + t('c.block', { n: c.block }) : ''}</span>
          ${c.lecturers ? `<span class="meta">${esc(c.lecturers)}</span>` : ''}${newFileCount(c.id) ? `<span class="tag new">${t('f.newFiles', { n: newFileCount(c.id) })}</span>` : ''}</a>`).join('')}</div>`
        : `<p class="card muted">${t('courses.empty')}</p>`}
      ${pendList().length ? `<section class="card" id="pend"><h3>🎯 ${t('ar.pendT')}</h3>${pendList().map((x) => `<a class="row cc" style="--cc:${esc(x.c.color)}" href="${x.href}"><span class="grow"><span class="lbl">${esc(x.c.title)}</span>
        <span class="sub">${[tName(x.sk), x.mate ? t('ar.with', { c: esc(course(x.mate).title) }) : '', x.d ? fmtDate(x.d, true) : ''].filter(Boolean).join(' · ')}</span></span><span class="chev">›</span></a>`).join('')}</section>` : ''}
      <a class="btn ghost" href="#/pick">${t('courses.edit')}</a>`, { tab: 'courses' });
  }

  function viewPick() {
    if (!pick) initPick(S.semesterNo);
    layout(t('courses.edit'), `<p class="muted">${t('set.newSemText')}</p>${picker()}
      <button class="btn primary" data-action="pick-finish" data-next="#/courses">${t('common.save')}</button>`, { back: '#/courses', tab: 'courses' });
  }

  /* ---------- Pagina del corso ---------- */
  function viewCourse(id) {
    const c = course(id);
    if (!c) { location.hash = '#/courses'; return; }
    const cu = custom(id), b = cu.bonus, ix = idx(id), since = cu.prevSeen;
    const mine = (kind) => cu.links.filter((l) => l.kind === kind).map((l) => linkRow(l.label, l.url, '', '★')).join('');
    const days = (c.schedule || []).map(([d, a, z, r]) => `${t('day.' + d)} ${a}–${z} · ${esc(r)}`).join('<br>');
    const isDmath = c.number && c.number.startsWith('401');
    const mf = mOn() ? mfiles(id) : [];
    const files = (cat) => [...(ix ? ix.files.filter((f) => f.cat === cat) : []), ...mf.filter((f) => f.cat === cat)].map((f) => Object.assign({ cid: id }, f));
    const noSiteFiles = !ix || !ix.files.length;
    const md = mdata(id), mid = midOf(id), mlink = c.moodle || (mid ? `${MOODLE}/course/view.php?id=${mid}` : '');
    const mHas = md && md.files.length, nowS = Date.now() / 1000;
    const massigns = md ? md.assigns.filter((a) => a.due > nowS - 21 * 864e2).sort((a, b) => a.due - b.due) : [];

    // Serie
    const seriesBody = `
      ${seriesList(id).length ? `<label class="check small"><input type="checkbox" ${cu.autoSeries === false ? '' : 'checked'} data-change="auto-series" data-id="${id}"> ${t('series.auto')}</label>` : ''}
      ${cu.series.length ? `<p class="muted small">${t('series.hint')}</p>` + itemRows(id, 'series') : `<p class="muted small">${t('series.empty')}</p>`}
      <button class="btn small" data-action="item-add" data-id="${id}" data-list="series">+ ${t('series.add')}</button>
      ${genForm(id, 'series')}
      ${cu.series.length > 1 ? `<button class="btn ghost danger small" data-action="item-clear" data-id="${id}" data-list="series">${t('series.clear')}</button>` : ''}
      ${fileGroup(id, 'series', files('series'), since)}${fileGroup(id, 'solutions', files('solutions'), since)}
      ${linkRow(t('c.seriesSite'), c.site || mlink, '', '🌐')}`;

    // Bonus
    const p = preset(id), bc = bonusCalc(id), r = bc.r, siteTexts = siteBonusTexts(ix);
    const siteNew = cu.bonusPrev && cu.bonusSeen && cu.bonusPrev !== cu.bonusSeen;
    const quizBody = r.source === 'series' ? `<p class="muted small">${t('c.bonusFromSeries')}</p>` : `
      ${r.source === 'both' ? `<p class="muted small">${t('c.bonusBoth')}</p>` : ''}
      <h4>${t('quiz.title')}</h4>
      ${cu.quiz.length ? `<p class="muted small">${t('quiz.hint')}</p>` + itemRows(id, 'quiz') : `<p class="muted small">${t('quiz.empty')}</p>`}
      ${!cu.quiz.length && p && p.quiz ? `<button class="btn" data-action="quiz-create" data-id="${id}">${t('quiz.create', { n: p.quiz })}</button>` : ''}
      <button class="btn small" data-action="item-add" data-id="${id}" data-list="quiz">+ ${t('quiz.add')}</button>
      ${md && md.quizzes.length ? `<label class="check small"><input type="checkbox" ${cu.autoQuiz === false ? '' : 'checked'} data-change="auto-quiz" data-id="${id}"> ${t('m.autoQuiz')}</label>` : ''}
      ${genForm(id, 'quiz')}
      ${cu.quiz.length > 1 ? `<button class="btn ghost danger small" data-action="item-clear" data-id="${id}" data-list="quiz">${t('series.clear')}</button>` : ''}`;
    const result = r.type === 'unknown' ? '' : `
      <div class="progress"><div style="width:${Math.min(100, bc.progress * 100)}%" class="${bc.progress >= 1 ? 'ok' : ''}"></div></div>
      <p><b>${t('b.points', { p: fmt(bc.P) })}${bc.pct !== null && bc.M ? ` / ${fmt(bc.M)} (${fmt(bc.pct)}%)` : ''}</b>
        ${bc.Ps !== null ? `<br><span class="muted small">${t('b.split', { s: fmt(bc.Ps), q: fmt(bc.Pq) })}</span>` : ''}
        ${bc.bonus !== null ? `<br>${t('b.now', { b: f4(bc.bonus.toFixed(3)) })}${bc.max ? ` · ${t('b.max', { m: f4(bc.max) })}` : ''}` : ''}
        <br>${bc.progress >= 1 ? t('b.reached') : bc.left ? t('b.left', { n: fmt(bc.left) }) : ''}</p>`;
    const field = (f) => `<label class="field">${t('b.' + f)}<input type="number" inputmode="decimal" step="any" value="${esc(r[f])}" data-change="brule" data-id="${id}" data-f="${f}"></label>`;
    const bonusBody = b.none ? '' : `
      ${p && p.note ? `<p>${t(p.note)}</p>` : ''}
      <p class="rule">📐 ${esc(ruleDesc(r))}${b.rule ? ` <span class="tag">${t('b.custom')}</span>` : p && p.guessed ? ` <span class="tag guess">${t('b.guess')}</span>` : ''}</p>
      ${!b.rule && p && p.guessed ? `<p class="muted small">${t('b.guessHint')}</p>` : ''}
      ${result}${quizBody}
      ${siteTexts.length ? `<details class="site" id="site-${id}"><summary>📄 ${t('b.site')}${siteNew ? ' <span class="tag new">!</span>' : ''}</summary>
        ${siteNew ? `<p class="warn small">${t('b.siteNew')}</p>` : ''}${siteTexts.map((x) => `<blockquote>${esc(x)}</blockquote>`).join('')}</details>` : ''}
      <details id="rule-${id}"><summary>⚙️ ${t('b.ruleEdit')}</summary><div class="stack">
        <label class="field">${t('b.source')}<select data-change="brule" data-id="${id}" data-f="source">${['series', 'quiz', 'both'].map((k) => `<option value="${k}" ${r.source === k ? 'selected' : ''}>${t('b.src.' + k)}</option>`).join('')}</select></label>
        <label class="field">${t('b.type')}<select data-change="brule" data-id="${id}" data-f="type">${BTYPES.map((k) => `<option value="${k}" ${r.type === k ? 'selected' : ''}>${t('b.t.' + k)}</option>`).join('')}</select></label>
        ${BFIELDS[r.type].length ? `<div class="two2">${BFIELDS[r.type].map(field).join('')}</div>` : ''}
        ${b.rule && p ? `<button class="btn ghost small" data-action="brule-reset" data-id="${id}">${t('b.ruleReset')}</button>` : ''}</div></details>
      <label class="field">${t('b.notes')}<textarea data-change="bonus" data-id="${id}" data-f="info" rows="2" placeholder="${t('c.bonusInfoPh')}">${esc(b.info)}</textarea></label>`;

    // Esame
    const ex = cu.exam || {}, ixe = ix && ix.exam, jw = jointWith(id);
    const kinds = ['polyDoc', 'polyTA', 'exams', 'material', 'submit', 'other'];
    // Prossima scadenza del corso (serie non ancora consegnate)
    // Schede: Panoramica, Serie, Materiale, Link. Un link con #series, #bonus o #exam apre la scheda giusta.
    const anchor = location.hash.split('#')[2] || '';
    const tab = { series: 'ser', bonus: 'ser', exam: 'ov', group: 'ov' }[anchor] || (H.CTAB && H.CTAB[id]) || 'ov';
    const openN = cu.series.filter((x) => (x.status === 'todo' || x.status === 'done') && parseD(x.due) > new Date()).length, newN = newFileCount(id);
    const tabs = `<div class="seg" role="tablist">${[['ov', 'c.tab.ov', 0], ['ser', 'c.tab.ser', openN], ['mat', 'c.tab.mat', newN], ['lnk', 'c.tab.lnk', 0]].map(([k, l, n]) =>
      `<button role="tab" class="${tab === k ? 'on' : ''}" aria-selected="${tab === k}" data-action="ctab" data-id="${id}" data-tab="${k}">${t(l)}${n ? `<span class="badge">${n}</span>` : ''}</button>`).join('')}</div>`;
    const mineTA = taFiles(id, files('ta').concat(files('notes'), files('other'), files('series'), files('solutions')));
    const mineSet = new Set(mineTA.map((f) => f.url));
    const g = cu.group;
    const nx = cu.series.map((x) => ({ x, d: parseD(x.due) })).filter((o) => o.d && o.d > new Date() && (o.x.status === 'todo' || o.x.status === 'done')).sort((p, q) => p.d - q.d)[0];
    const page = `
      ${nx ? `<div class="nextdue" data-pane="ov"><span>${t('c.nextDue')}</span><b>${esc(nx.x.name)} · ${fmtDate(nx.d, true)}</b></div>` : ''}
      ${groupCard(id).replace('<section class="card"', '<section data-pane="ov" class="card"')}
      ${pushCourseCard(id)}
      <section class="card" data-pane="ov"><h3>${t('c.info')}</h3>
        <dl class="kv">${c.number ? `<dt>${t('c.number')}</dt><dd>${esc(c.number)}</dd>` : ''}
          ${c.ects ? `<dt>${t('common.ects')}</dt><dd>${c.ects}</dd>` : ''}
          ${c.lecturers ? `<dt>${t('c.lecturers')}</dt><dd>${esc(c.lecturers)}</dd>` : ''}
          ${c.block ? `<dt></dt><dd>${t('c.block', { n: c.block })}</dd>` : ''}
          ${days ? `<dt>${t('c.schedule')}</dt><dd>${days}</dd>` : ''}</dl>
        ${linkRow(c.vvzId ? t('c.vvz') : t('c.vvzSearch'), vvzUrl(c), 'vvz.ethz.ch', 'ℹ️')}
        <div class="swatches" aria-label="${t('c.color')}"><span class="muted small">${t('c.color')}</span>${CCOL.map((x) => `<button class="sw ${ccol(id) === x ? 'on' : ''}" style="background:${x}" data-action="ccol" data-id="${id}" data-c="${x}" aria-label="${x}"></button>`).join('')}</div></section>
      ${mineTA.length ? `<section class="card" data-pane="mat"><h3>${t('g.taFiles', { n: esc(g.ta || 'TA') })}</h3>${mineTA.map((f) => fileRow(f, since)).join('')}</section>` : ''}
      <section class="card" data-pane="mat"><h3>${t('c.material')}</h3>
        ${linkRow(t('c.site'), c.site, c.site && new URL(c.site).host, '🌐')}
        ${linkRow(t('c.moodle'), mlink, 'moodle', '🎓')}${mine('material')}
        ${bulkBox(id)}${fileGroup(id, 'notes', files('notes'), since, true)}${fileGroup(id, 'other', files('other'), since)}
        ${noSiteFiles && H.LOADED && !mHas ? `<p class="muted small">${t(mOn() ? (md ? 'm.noFiles' : 'm.notFound') : mlink ? 'f.moodle' : 'f.none')}</p>${!mOn() && mlink ? `<a class="small" href="#/settings#moodle">🔑 ${t('m.hint')}</a>` : ''}${mlink ? '' : linkRow('Moodle', MOODLE + '/my/', 'moodle-app2.let.ethz.ch', '🎓')}` : ''}
        ${mOn() && H.MD.courses ? `<details id="msel-${id}"><summary class="small">🎓 ${t('m.which')}</summary><select data-change="moodle-course" data-id="${id}">
          <option value="">${t('m.auto')}${(H.MD.match || {})[id] ? ': ' + esc((H.MD.courses.find((x) => x.id === H.MD.match[id]) || {}).name || '') : ''}</option><option value="none" ${cu.moodleId === 'none' ? 'selected' : ''}>${t('m.none')}</option>
          ${H.MD.courses.map((x) => `<option value="${x.id}" ${String(cu.moodleId) === String(x.id) ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></details>` : ''}
        ${!H.LOADED && location.protocol.startsWith('http') ? `<p class="muted small">${t('f.loading')}</p>` : ''}${indexNote(ix)}</section>
      <section class="card" data-pane="ser" id="series"><h3>${t('series.title')}</h3>${seriesBody}</section>
      <section class="card" data-pane="ser"><h3>${t('c.submit')}</h3>
        ${linkRow(t('c.samup'), c.submit || (isDmath ? 'https://sam-up.math.ethz.ch' : ''), 'sam-up.math.ethz.ch', '📤')}
        ${linkRow(t('c.moodleSubmit'), mlink, '', '📤')}${mine('submit')}
        ${massigns.map((a) => { const d = new Date(a.due * 1000); return `<a class="row" href="${MOODLE}/mod/assign/view.php?id=${+a.cm}" target="_blank" rel="noopener"><span class="ico">📤</span><span class="grow"><span class="lbl">${esc(a.name)}</span>
          <span class="sub">${fmtDate(d, true)}${d >= new Date() ? ' · <b>' + relDay(d) + '</b>' : ''}</span></span>${a.status === 'submitted' ? `<span class="tag st-submitted">${t('m.submitted')}</span>` : d < new Date() ? '' : `<span class="tag st-todo">${t('m.todo')}</span>`}</a>`; }).join('')}</section>
      <section class="card" data-pane="ser" id="bonus"><h3>${t('c.bonus')}</h3>
        <label class="check"><input type="checkbox" ${b.none ? 'checked' : ''} data-change="bonus" data-id="${id}" data-f="none"> ${t('c.bonusNone')}</label>
        ${bonusBody}</section>
      <section class="card" data-pane="mat"><h3>${t('c.polybox')}</h3>${fileGroup(id, 'ta', files('ta').filter((f) => !mineSet.has(f.url)), since)}${mine('polyDoc')}${mine('polyTA')}
        ${files('ta').length || cu.links.some((l) => l.kind.startsWith('poly')) ? '' : `<p class="muted small">${t('c.polyboxHint')}</p>`}</section>
      <section class="card" data-pane="ov" id="exam"><h3>🎯 ${t('ex.title')}</h3>
        ${H.JOINT[id] && term().kind === 'HS' ? `<p>${t('ex.jointInfo', { c: esc(planById(H.JOINT[id]).title) })}</p>` : ''}
        ${jw ? `<p>${t('ex.jointWith', { c: esc(jw.c.title) })}${jw.c.bonus ? ' ' + t('ex.jointBonus', { b: num(jw.c.bonus).toLocaleString(LOCALE(), { maximumFractionDigits: 3 }) }) : ''} <a href="${jw.href}">${t('ex.jointGo')} ›</a></p>` : ''}
        ${ixe && ixe.mode && !(H.JOINT[id] && term().kind === 'HS') ? `<p class="muted small">VVZ: ${esc(ixe.mode)}</p>` : ''}
        <div class="two2"><label class="field">${t('ex.date')}<input type="datetime-local" value="${esc(ex.date || '')}" data-change="exam" data-id="${id}" data-f="date"></label>
        <label class="field">${t('ex.room')}<input value="${esc(ex.room || '')}" data-change="exam" data-id="${id}" data-f="room" placeholder="HG …"></label></div>
        <p class="muted small">${t('ex.hint')}</p>
        ${linkRow(t('ex.mystudies'), 'https://www.lehrbetrieb.ethz.ch/myStudies/', 'myStudies', '🗓️')}</section>
      <section class="card" data-pane="mat"><h3>${t('c.exams')}</h3>${fileGroup(id, 'exams', files('exams'), since, true)}${mine('exams')}
        ${linkRow(t('c.vmpExams'), 'https://vmp.ethz.ch', 'vmp.ethz.ch', '🗂️')}
        ${files('exams').length || cu.links.some((l) => l.kind === 'exams') ? '' : `<p class="muted small">${t('c.examsHint')}</p>`}</section>
      <section class="card" data-pane="lnk"><h3>${t('c.video')}</h3>${linkRow(t('c.videoLink'), videoUrl(c) || 'https://video.ethz.ch/lectures.html', 'video.ethz.ch', '🎬')}</section>
      <section class="card" data-pane="lnk"><h3>${t('c.myLinks')}</h3>
        ${cu.links.map((l) => `<div class="row"><span class="tag">${t('kind.' + l.kind)}</span><a class="grow" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>
          <button class="x" data-action="link-del" data-id="${id}" data-l="${l.id}" aria-label="${t('common.delete')}">×</button></div>`).join('')}
        <details id="addlink-${id}"><summary>+ ${t('c.addLink')}</summary>
          <form id="linkform" class="stack" onsubmit="return false">
            <label class="field">${t('c.linkKind')}<select name="kind">${kinds.map((k) => `<option value="${k}">${t('kind.' + k)}</option>`).join('')}</select></label>
            <input name="label" placeholder="${t('c.linkLabel')}" required>
            <input name="url" type="url" inputmode="url" placeholder="${t('c.linkUrl')}" required>
            <button class="btn" data-action="link-add" data-id="${id}">${t('common.save')}</button></form></details></section>
      <div data-pane="ov"><button class="btn ghost danger" data-action="course-remove" data-id="${id}">${t('c.removeCourse')}</button></div>`;
    const ur = cu.updReq, urRecent = ur && Date.now() - ur < 864e5;
    const updCard = `<section class="card upd"><h3>${t('upd.title')}</h3>
      <p class="muted small">${urRecent ? t('upd.sent', { when: fmtDate(new Date(ur), true) }) : t('upd.text')}</p>
      <button class="btn ${urRecent ? '' : 'primary'} block" data-action="upd-req" data-id="${id}" ${urRecent ? 'disabled' : ''}>🔄 ${t(urRecent ? 'upd.btnSent' : 'upd.btn')}</button>
      <a class="small" href="#/contact/${encodeURIComponent(id)}">${t('upd.write')}</a></section>`;
    layout(c.title, tabs + `<div class="panes" data-tab="${tab}">${page}</div>${updCard}`, { back: '#/courses', tab: 'courses', cc: ccol(id), mono: mono(c.title) });
    document.querySelectorAll('.panes > [data-pane]').forEach((el) => { if (el.dataset.pane !== tab) el.remove(); });
    if (!document.querySelector('.panes > *')) $main().insertAdjacentHTML('beforeend', `<p class="card muted">${t('c.tabEmpty')}</p>`);
  }

  /* ---------- Pianificatore crediti ---------- */
  function planItems() {
    return H.PLAN.concat(S.extraPlan.map((c) => Object.assign({ extra: true }, c))).map((c) => {
      const p = S.plan[c.id] || {};
      return Object.assign({}, c, { done: !!p.done, planned: !!(p.done || p.planned), sem: p.sem || c.sem });
    });
  }
  function calc() {
    const items = planItems(), cat = {};
    H.CATEGORIES.forEach((k) => (cat[k.id] = { done: 0, planned: 0, nDone: 0, nPlanned: 0 }));
    items.forEach((c) => {
      const x = cat[c.cat]; if (!x) return;
      if (c.done) { x.done += c.ects; x.nDone++; }
      if (c.planned) { x.planned += c.ects; x.nPlanned++; }
    });
    const sip = { done: 0, planned: 0 };
    S.sip.forEach((c) => { if (c.done) sip.done += num(c.ects); if (c.done || c.planned) sip.planned += num(c.ects); });
    const sum = (f) => Object.values(cat).reduce((s, x) => s + x[f], 0);
    const total = { done: sum('done') + sip.done, planned: sum('planned') + sip.planned };
    const perSem = [1, 2, 3, 4, 5, 6].map((n) => ({ n, done: 0, planned: 0 }));
    items.forEach((c) => { const s = perSem[c.sem - 1]; if (!s) return; if (c.done) s.done += c.ects; if (c.planned) s.planned += c.ects; });
    return { items, cat, sip, total, perSem };
  }
  function status(min, x, minCourses) {
    if (x.planned < min) return ['miss', t('pl.stMissing', { n: min - x.planned })];
    if (minCourses && x.nPlanned < minCourses) return ['miss', t('pl.stNeeds2')];
    if (x.done >= min && (!minCourses || x.nDone >= minCourses)) return ['done', t('pl.stDone')];
    return ['plan', t('pl.stPlanned')];
  }

  // Pianificatore: ogni corso porta alla sua pagina nel VVZ. L'id viene dai cataloghi di questo semestre e del
  // prossimo (data/catalog/); per i corsi che non ci sono, una ricerca per titolo nel semestre in cui si tengono.
  function vvzMap() {
    const m = {};
    [H.CATALOG, H.CATNEXT].forEach((cat) => { if (cat && cat.courses) cat.courses.forEach((x) => { if (x.plan && x.vvzId && !m[x.plan]) m[x.plan] = [cat.semkez, x.vvzId]; }); });
    return m;
  }
  async function loadNextCatalog() {
    const sk = nextTerm(S.term); if (H.CATNEXT !== undefined && (!H.CATNEXT || H.CATNEXT.semkez === sk)) return;
    H.CATNEXT = null; const c = await getJSON(`data/catalog/${sk}.json`);
    if (c && c.courses) { H.CATNEXT = c; if (location.hash.startsWith('#/planner')) keep(render); }
  }
  function planVvz(c, m) {
    const lang = H.lang === 'de' ? 'de' : 'en', hit = m[c.id];
    if (hit) return `https://www.vvz.ethz.ch/Vorlesungsverzeichnis/lerneinheit.view?lerneinheitId=${hit[1]}&semkez=${hit[0]}&ansicht=LEHRVERANSTALTUNGEN&lang=${lang}`;
    const hs = c.sem % 2 === 1, cur = term(); let sk = S.term;
    if ((cur.kind === 'HS') !== hs) sk = H.CATNEXT ? nextTerm(S.term) : (hs ? (cur.year - 1) + 'W' : cur.year + 'S');
    return `https://www.vvz.ethz.ch/Vorlesungsverzeichnis/sucheLehrangebot.view?lang=${lang}&search=on&semkez=${sk}&seite=0&lerneinheitstitel=${encodeURIComponent(c.title.replace(/\s*\(.*\)$/, ''))}`;
  }
  function viewPlanner() {
    loadNextCatalog();
    const r = calc(), rows = [], vm = vvzMap();
    H.CATEGORIES.forEach((k) => { if (k.min) rows.push([t('cat.' + k.id), k.min, r.cat[k.id], status(k.min, r.cat[k.id], k.minCourses)]); });
    H.COMBINED.forEach((k) => {
      const x = k.of.reduce((a, id) => ({ done: a.done + r.cat[id].done, planned: a.planned + r.cat[id].planned }), { done: 0, planned: 0 });
      rows.push([t('cat.' + k.id), k.min, x, status(k.min, x)]);
    });
    rows.push([t('cat.sip'), H.SIP_MIN, r.sip, status(H.SIP_MIN, r.sip)]);
    rows.push([t('pl.total'), H.TOTAL_MIN, r.total, status(H.TOTAL_MIN, r.total)]);
    const met = rows.filter((x) => x[3][0] !== 'miss').length;

    const f = S.plannerFilter;
    const shown = r.items.filter((c) => f === 'all' || (f === 'chosen' ? c.planned : !c.planned));
    const groups = H.CATEGORIES.map((k) => [k.id, shown.filter((c) => c.cat === k.id)]).filter((g) => g[1].length);
    const semSel = (c) => `<select data-change="pl-sem" data-id="${c.id}" aria-label="semester">${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${c.sem === n ? 'selected' : ''}>${n}</option>`).join('')}</select>`;

    layout(t('pl.title'), `
      <section class="card headline"><b>${t('pl.headline', { done: r.total.done, planned: r.total.planned, total: H.TOTAL_MIN })}</b>
        <div class="progress dual"><div class="p" style="width:${Math.min(100, r.total.planned / 1.8)}%"></div><div class="ok" style="width:${Math.min(100, r.total.done / 1.8)}%"></div></div>
        <span class="muted small">${t('pl.catsMet', { n: met, m: rows.length })}</span></section>
      <section class="card"><h3>${t('pl.summary')}</h3><div class="scroll"><table class="tbl sum">
        <thead><tr><th></th><th>${t('pl.min')}</th><th>${t('pl.done')}</th><th>${t('pl.planned')}</th></tr></thead>
        <tbody>${rows.map(([n, min, x, st], i) => `<tr class="${i >= rows.length - 1 ? 'tot' : ''}"><td>${n}<br><span class="st ${st[0]}">${st[1]}</span></td><td>${min}</td><td>${x.done}</td><td>${x.planned}</td></tr>`).join('')}</tbody></table></div>
        <p class="muted small">${t('pl.note')}</p></section>
      <section class="card"><h3>${t('pl.perSem')}</h3><div class="bars">${r.perSem.map((s) => `
        <div class="bar"><div class="col"><div class="p" style="height:${Math.min(100, s.planned * 2.5)}%"></div><div class="ok" style="height:${Math.min(100, s.done * 2.5)}%"></div></div>
        <b>${s.planned}</b><span>${t('sem.n', { n: s.n })}</span></div>`).join('')}</div></section>
      <section><div class="rowhead"><h3>${t('pl.courses')}</h3>
        <label class="small">${t('pl.filter')} <select data-change="pl-filter">${['all', 'chosen', 'open'].map((k) => `<option value="${k}" ${f === k ? 'selected' : ''}>${t('pl.f' + k[0].toUpperCase() + k.slice(1))}</option>`).join('')}</select></label></div>
        <p class="muted small">${t('pl.intro')}</p>
        ${groups.map(([cid, list]) => `<div class="card"><h4>${t('cat.' + cid)}</h4>
          <div class="plhead"><span>${t('pl.done')}</span><span>${t('pl.planned')}</span><span></span><span>Sem</span></div>
          ${list.map((c) => `<div class="plrow ${c.done ? 'is-done' : c.planned ? 'is-plan' : ''}">
            <input type="checkbox" ${c.done ? 'checked' : ''} data-change="pl-check" data-id="${c.id}" data-f="done" aria-label="${t('pl.done')}">
            <input type="checkbox" ${c.planned ? 'checked' : ''} ${c.done ? 'disabled' : ''} data-change="pl-check" data-id="${c.id}" data-f="planned" aria-label="${t('pl.planned')}">
            <span class="grow"><a class="pllink" href="${esc(planVvz(c, vm))}" target="_blank" rel="noopener">${esc(c.title)}</a> <span class="tag">${c.ects}</span>${c.extra ? ` <button class="x" data-action="pl-del" data-id="${c.id}" aria-label="${t('common.delete')}">×</button>` : ''}</span>${semSel(c)}</div>`).join('')}</div>`).join('')}
        <details class="card"><summary>+ ${t('pl.addCourse')}</summary>
          <form id="plform" class="stack" onsubmit="return false">
            <input name="title" placeholder="${t('pick.customTitle')}" required>
            <div class="two"><input name="ects" type="number" inputmode="decimal" placeholder="${t('common.ects')}" required>
            <select name="cat">${H.CATEGORIES.map((k) => `<option value="${k.id}">${t('cat.' + k.id)}</option>`).join('')}</select>
            <select name="sem">${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${n === S.semesterNo ? 'selected' : ''}>${t('sem.n', { n })}</option>`).join('')}</select></div>
            <button class="btn" data-action="pl-add">${t('common.add')}</button></form></details></section>
      <section class="card"><h3>${t('pl.sip')}</h3><p class="muted small">${t('pl.sipHint')}</p>
        ${S.sip.length ? `<div class="plhead"><span>${t('pl.done')}</span><span>${t('pl.planned')}</span><span></span><span></span></div>` : ''}
        ${S.sip.map((c) => `<div class="plrow ${c.done ? 'is-done' : c.planned ? 'is-plan' : ''}">
          <input type="checkbox" ${c.done ? 'checked' : ''} data-change="sip-check" data-id="${c.id}" data-f="done">
          <input type="checkbox" ${c.planned || c.done ? 'checked' : ''} ${c.done ? 'disabled' : ''} data-change="sip-check" data-id="${c.id}" data-f="planned">
          <span class="grow">${esc(c.title)} <span class="tag">${esc(c.ects)}</span></span>
          <button class="x" data-action="sip-del" data-id="${c.id}" aria-label="${t('common.delete')}">×</button></div>`).join('')}
        <details><summary>+ ${t('pl.addCourse')}</summary><form id="sipform" class="stack" onsubmit="return false">
          <input name="title" placeholder="${t('pick.customTitle')}" required>
          <input name="ects" type="number" inputmode="decimal" placeholder="${t('common.ects')}" required>
          <button class="btn" data-action="sip-add">${t('common.add')}</button></form></details></section>`,
    { tab: 'planner', wide: true });
  }

  /* ---------- Orario settimanale ---------- */
  const dayKeyOf = (d) => ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][d.getDay()];
  function weekSlots() {
    const out = [];
    if (S.autoLectures) for (const id of S.active) {
      const c = course(id); if (!c) continue;
      (c.schedule || []).forEach(([day, start, end, room]) => out.push({ day, start, end, room, title: c.title, course: id, kind: 'lecture', auto: true }));
    }
    for (const id of S.active) {
      const g = custom(id).group, c = course(id);
      if (!g || !c || S.slots.some((x) => x.course === id && x.day === g.day && x.start === g.from)) continue;
      out.push({ day: g.day, start: g.from, end: g.to, room: g.room, title: c.title, course: id, kind: 'exercise', auto: true, ta: g.ta });
    }
    S.slots.forEach((s) => { const c = s.course ? course(s.course) : null; out.push(Object.assign({}, s, { title: s.title || (c ? c.title : '') })); });
    return out.sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.start.localeCompare(b.start));
  }
  // Periodo delle lezioni del semestre che segui: 'before' | 'on' | 'after' ('on' se le date non si conoscono).
  function lecState(d = new Date()) {
    const p = lecPeriod(), k = ymd(d);
    return !p ? 'on' : k < p[0] ? 'before' : k > p[1] ? 'after' : 'on';
  }
  const holidayOn = (d) => { const k = ymd(d); return H.ADMIN.find((h) => h.kind === 'holiday' && k >= h.date && k <= (h.end || h.date)) || null; };
  // Impegni personali aggiunti a mano: valgono anche fuori dalle lezioni e passano al semestre dopo.
  const personal = (x) => !x.auto && !x.imported && !x.course && x.kind === 'other';
  const slotsOn = (d) => weekSlots().filter((x) => x.day === dayKeyOf(d) && (personal(x) || (lecState(d) === 'on' && !holidayOn(d))));
  // La sessione d'esami dopo le lezioni del semestre che segui, e l'inizio del semestre dopo.
  const sessOf = () => { const p = lecPeriod(); return (p && H.ADMIN.find((a) => /^session\d*$/.test(a.id) && a.date > p[1])) || null; };
  const dLong = (k) => parseD(k).toLocaleDateString(LOCALE(), { day: 'numeric', month: 'long' });
  // Si può passare al semestre dopo a lezioni finite; l'app lo propone solo a sessione finita.
  const nsCan = () => S.onboarded && (lecState() === 'after' || H.currentTerm().semkez > S.term);
  const nsReady = () => { const x = sessOf(); return nsCan() && (x ? ymd(new Date()) > x.end : H.currentTerm().semkez > S.term); };
  const tName = (sk) => t('term.' + termOf(sk).kind, { y: termOf(sk).year });
  function lecNote() {
    const st = lecState(), p = lecPeriod(); if (st === 'on') return '';
    if (st === 'before') return t('tt.before', { term: termLabel(), d: dLong(p[0]) });
    const x = sessOf(), n = (H.LECTURES || {})[nextTerm(S.term)], today = ymd(new Date());
    return [t('tt.after', { term: termLabel(), d: dLong(p[1]) }), x && today <= x.end ? t('tt.sess', { a: dLong(x.date), b: dLong(x.end) }) : '',
      n && today < n[0] ? t('tt.next', { term: tName(nextTerm(S.term)), d: dLong(n[0]) }) : ''].filter(Boolean).join(' ');
  }
  function slotRow(x, del) {
    const now = new Date(), hm = pad(now.getHours()) + ':' + pad(now.getMinutes());
    const live = (personal(x) || (lecState(now) === 'on' && !holidayOn(now))) && x.day === dayKeyOf(now) && x.start <= hm && hm < x.end;
    const inner = `<b>${esc(x.start)}–${esc(x.end)}</b><span class="grow">${esc(x.title)} <span class="muted small">· ${t('tt.kind.' + (x.kind || 'other'))}${x.ta ? ' · ' + esc(x.ta) : ''}</span>${live ? ` <span class="tag live">${t('tt.now')}</span>` : ''}</span>
      ${x.room ? `<span class="tag">${esc(x.room)}</span>` : ''}${del && !x.auto ? `<button class="x" data-action="slot-del" data-sid="${x.id}" aria-label="${t('common.delete')}">×</button>` : ''}`;
    return x.course ? `<a class="lesson cc" style="--cc:${ccol(x.course)}" href="#/course/${x.course}">${inner}</a>` : `<div class="lesson">${inner}</div>`;
  }
  function viewTimetable() {
    const slots = weekSlots(), now = new Date(), today = dayKeyOf(now), st = lecState();
    // Lunedì della settimana mostrata (nel fine settimana, quella dopo): serve per segnare i giorni di vacanza.
    const wd = now.getDay(), mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (wd === 0 ? 1 : wd === 6 ? 2 : 1 - wd));
    const week = (list, live) => DAYS.map((d, i) => { const day = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i), hol = live && st === 'on' ? holidayOn(day) : null;
      const l = list.filter((s) => s.day === d && (!hol || personal(s)));
      return `<section class="card ${live && d === today ? 'today' : ''}">
        <h3>${t('day.' + d)}${hol ? ` · ${esc(t('adm.' + hol.id))}` : ''}</h3>${l.length ? l.map((x) => slotRow(x, true)).join('') : `<p class="muted small">${hol ? t('tt.holiday') : '—'}</p>`}</section>`; }).join('');
    const own = slots.filter(personal), note = lecNote();
    const timeSel = (name, def) => `<input type="time" name="${name}" value="${def}" step="900" required>`;
    const imported = S.slots.filter((s) => s.imported).length;
    layout(t('tt.title'), `
      ${note ? `<section class="card moved" id="ttnote"><p>${note}</p>${nsReady() ? `<button class="btn small" data-action="new-sem">${t('set.newSem')}</button>` : ''}</section>` : ''}
      ${st === 'after' ? `${own.length ? week(own, true) : ''}<details class="ttold" id="ttold"><summary>${t('tt.old', { term: termLabel() })}</summary>${week(slots.filter((x) => !personal(x)), false)}</details>` : week(slots, st === 'on')}
      <label class="check card"><input type="checkbox" ${S.autoLectures ? 'checked' : ''} data-change="auto-lectures"> ${t('tt.lectures')}</label>
      <details class="card"><summary>+ ${t('tt.addSlot')}</summary>
        <form id="slotform" class="stack" onsubmit="return false">
          <label class="field">${t('tt.course')}<select name="course"><option value="">${t('tt.noCourse')}</option>${S.active.map((id) => { const c = course(id); return c ? `<option value="${id}">${esc(c.title)}</option>` : ''; }).join('')}</select></label>
          <input name="title" placeholder="${t('tt.label')}">
          <div class="two2"><label class="field">${t('tt.kind')}<select name="kind">${['exercise', 'lecture', 'other'].map((k) => `<option value="${k}">${t('tt.kind.' + k)}</option>`).join('')}</select></label>
          <label class="field">${t('tt.day')}<select name="day">${DAYS.map((d) => `<option value="${d}">${t('day.' + d)}</option>`).join('')}</select></label></div>
          <div class="two2"><label class="field">${t('tt.start')}${timeSel('start', '10:15')}</label><label class="field">${t('tt.end')}${timeSel('end', '12:00')}</label></div>
          <input name="room" placeholder="${t('tt.room')} (HG G 3)">
          <button class="btn" data-action="slot-add">${t('common.add')}</button></form></details>
      <section class="card"><h3>📥 ${t('tt.import')}</h3><p class="muted small">${t('tt.importHint')}</p>
        <label class="btn file">${t('tt.import').split('(')[0].trim()}<input type="file" accept=".ics,text/calendar" data-change="ics"></label>
        ${imported ? `<button class="btn ghost danger small" data-action="slots-clear-import">${t('tt.clearImport')} (${imported})</button>` : ''}</section>`,
    { tab: 'timetable' });
  }

  /* Legge un file .ics (per esempio l'orario esportato da myStudies) e ne ricava le ore settimanali. */
  function parseICS(txt) {
    const lines = txt.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
    const evs = []; let cur = null;
    for (const l of lines) {
      if (l === 'BEGIN:VEVENT') cur = {};
      else if (l === 'END:VEVENT') { if (cur) evs.push(cur); cur = null; }
      else if (cur) { const i = l.indexOf(':'); if (i > 0) cur[l.slice(0, i).split(';')[0].toUpperCase()] = l.slice(i + 1); }
    }
    const dt = (v) => {
      const m = /(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/.exec(v || ''); if (!m) return null;
      const d = /Z$/.test(v) ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])) : new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]);
      return { d, hm: pad(d.getHours()) + ':' + pad(d.getMinutes()) };
    };
    const un = (s) => String(s || '').replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim();
    const match = (title) => S.active.find((id) => {
      const c = course(id); if (!c) return false;
      const low = title.toLowerCase();
      return (c.number && low.includes(c.number.toLowerCase().replace(/l$/, ''))) || low.includes(c.title.replace(/\s*\(.*\)$/, '').toLowerCase());
    }) || '';
    const map = new Map();
    for (const e of evs) {
      const s = dt(e.DTSTART), en = dt(e.DTEND); if (!s || !en) continue;
      const day = dayKeyOf(s.d); if (!DAYS.includes(day)) continue;
      const title = un(e.SUMMARY), room = un(e.LOCATION);
      const key = [day, s.hm, en.hm, title].join('|');
      if (!map.has(key)) map.set(key, { id: uid(), day, start: s.hm, end: en.hm, title, room, imported: true,
        kind: /übung|uebung|exercise|exerc|\bU\b/i.test(title) ? 'exercise' : 'lecture', course: match(title) });
    }
    return [...map.values()];
  }

  /* ---------- Scadenze ---------- */
  const REM_SERIES = ['none', '1h', '3h', '1d', '2d'], REM_ADMIN = ['none', '1d', '3d', '1w'], REM_EXAM = ['none', '1d', '3d', '1w', '2w'];
  function viewDeadlines() {
    const list = deadlines({ admin: S.showAdmin, holidays: S.showHolidays });
    const months = [];
    list.forEach((x) => {
      const k = x.date.toLocaleDateString(LOCALE(), { month: 'long', year: 'numeric' });
      if (!months.length || months[months.length - 1][0] !== k) months.push([k, []]);
      months[months.length - 1][1].push(x);
    });
    const fresh = icsItems().filter((x) => !(S.calDone || []).includes(x.uid)).length;
    const exams = S.active.map(course).filter(Boolean).map((c) => {
      const e = custom(c.id).exam || {}, d = parseD(e.date), later = !d && H.JOINT[c.id] && term().kind === 'HS';
      return `<a class="row" href="#/course/${c.id}#exam"><span class="ico">🎯</span><span class="grow"><span class="lbl">${esc(examTitle(c.id))}</span>
        <span class="sub">${later ? t('ex.joint1', { c: esc(planById(H.JOINT[c.id]).title) }) : d ? fmtDate(d, true) + (e.room ? ' · ' + esc(e.room) : '') + (d >= startOfDay(new Date()) ? ' · <b>' + relDay(d) + '</b>' : '') : t('ex.missing')}</span></span><span class="chev">›</span></a>`;
    }).join('') + pendList().filter((x) => !x.mate).map((x) => `<a class="row" href="${x.href}"><span class="ico">🎯</span><span class="grow"><span class="lbl">${esc(x.c.title)}</span>
        <span class="sub">${x.d ? fmtDate(x.d, true) + (x.ex.room ? ' · ' + esc(x.ex.room) : '') + ' · <b>' + relDay(x.d) + '</b>' : t('ex.missing')}</span></span><span class="chev">›</span></a>`).join('');
    const cal = S.dlView === 'cal';
    layout(t('dl.title'), `
      <div class="seg" style="--cc:var(--eth)"><button class="${cal ? '' : 'on'}" data-action="dl-view" data-v="list">📋 ${t('cal.list')}</button><button class="${cal ? 'on' : ''}" data-action="dl-view" data-v="cal">📅 ${t('cal.cal')}</button></div>
      ${cal ? calendarHtml() : `${exams ? `<section class="card"><h3>${t('dl.exams')}</h3>${exams}<p class="muted small">${t('ex.hint')}</p></section>` : ''}
      <div class="card">
        <label class="check"><input type="checkbox" ${S.showAdmin ? 'checked' : ''} data-change="show-admin"> ${t('dl.showAdmin')}</label>
        ${S.showAdmin ? `<label class="check"><input type="checkbox" ${S.showHolidays ? 'checked' : ''} data-change="show-holidays"> ${t('dl.showHolidays')}</label>` : ''}</div>
      ${months.length ? months.map(([m, xs]) => `<section class="card"><h3 class="cap">${esc(m)}</h3>${xs.map(dlRow).join('')}</section>`).join('') : `<p class="card muted">${t('dl.empty')}</p>`}`}
      <section class="card"><h3>🔔 ${t('dl.cal')}</h3><p class="muted small">${t('dl.calText')}</p>
        <label class="field">${t('dl.remSeries')}<select data-change="rem-series">${REM_SERIES.map((k) => `<option value="${k}" ${S.remSeries === k ? 'selected' : ''}>${t('rem.' + k)}</option>`).join('')}</select></label>
        <label class="field">${t('dl.remAdmin')}<select data-change="rem-admin">${REM_ADMIN.map((k) => `<option value="${k}" ${S.remAdmin === k ? 'selected' : ''}>${t('rem.' + k)}</option>`).join('')}</select></label>
        <label class="field">${t('dl.remExam')}<select data-change="rem-exam">${REM_EXAM.map((k) => `<option value="${k}" ${S.remExam === k ? 'selected' : ''}>${k === 'none' || k === '1d' ? t('rem.' + k) : t('rem.exam', { x: t('rem.' + k) })}</option>`).join('')}</select></label>
        <button class="btn primary" data-action="cal-export" ${fresh ? '' : 'disabled'}>📅 ${t('dl.calGo')} (${fresh})</button>
        ${(S.calDone || []).length ? `<button class="btn ghost small" data-action="cal-export-all">${t('dl.calAll')}</button>` : ''}</section>
      ${linkRow(t('dl.source'), H.ADMIN_SOURCE, 'ethz.ch', '🏛️')}`, { tab: 'deadlines' });
  }

  /* Calendario .ics con promemoria (VALARM). */
  function icsItems() {
    return deadlines({ admin: S.showAdmin, holidays: S.showHolidays }).map((x) => Object.assign(x, {
      uid: x.s ? `mh-${x.course}-${x.s.id}-${x.s.due}@mathehub` : x.m ? `mh-m-${x.m.cm}-${x.date.getTime()}@mathehub` : x.type === 'exam' ? `mh-exam-${x.course}-${ymd(x.date)}T${pad(x.date.getHours())}${pad(x.date.getMinutes())}@mathehub` : `mh-adm-${x.a.id}@mathehub` }));
  }
  function icsText(items) {
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mathe Hub//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const e = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const loc = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    // Per le date ETH (giornata intera) l'avviso arriva alle 9:00 del giorno scelto.
    const trig = { exam: { '1d': '-P1D', '3d': '-P3D', '1w': '-P7D', '2w': '-P14D' }, series: { '1h': '-PT1H', '3h': '-PT3H', '1d': '-P1D', '2d': '-P2D' }, admin: { '1d': '-PT15H', '3d': '-P2DT15H', '1w': '-P6DT15H' } };
    const alarm = (kind, code, title) => trig[kind][code] ? ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(title), 'TRIGGER:' + trig[kind][code], 'END:VALARM'] : [];
    for (const x of items) {
      L.push('BEGIN:VEVENT', 'UID:' + x.uid, 'DTSTAMP:' + stamp);
      if (x.type === 'exam') {
        const mode = ((idx(x.course) || {}).exam || {}).mode || '', m = mode.match(/(\d+)\s*min/);
        const mins = m ? +m[1] : 120;
        L.push('DTSTART;TZID=Europe/Zurich:' + loc(x.date), 'DTEND;TZID=Europe/Zurich:' + loc(new Date(x.date.getTime() + mins * 60000)),
          'SUMMARY:' + e('🎯 ' + x.title), ...(x.room ? ['LOCATION:' + e(x.room)] : []), ...alarm('exam', S.remExam, x.title),
          ...(S.remExam !== 'none' && S.remExam !== '1d' ? alarm('exam', '1d', x.title) : []));
      } else if (x.s || x.m) {
        L.push('DTSTART;TZID=Europe/Zurich:' + loc(x.date), 'DTEND;TZID=Europe/Zurich:' + loc(new Date(x.date.getTime() + 15 * 60000)),
          'SUMMARY:' + e(({ quiz: '🧩 ', mquiz: '🧩 ', massign: '📤 ' }[x.type] || '📝 ') + x.title), ...alarm('series', S.remSeries, x.title));
      } else {
        const end = new Date(parseD(x.a.end || x.a.date).getTime() + 864e5);
        L.push('DTSTART;VALUE=DATE:' + x.a.date.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + ymd(end).replace(/-/g, ''),
          'SUMMARY:' + e('ETH · ' + x.title), 'TRANSP:TRANSPARENT', ...alarm('admin', S.remAdmin, x.title));
      }
      L.push('END:VEVENT');
    }
    L.push('END:VCALENDAR');
    return L.join('\r\n');
  }
  function exportCalendar(all) {
    const items = icsItems().filter((x) => all || !(S.calDone || []).includes(x.uid));
    if (!items.length) return;
    const file = new File([icsText(items)], 'mathehub-scadenze.ics', { type: 'text/calendar' });
    const url = URL.createObjectURL(file);
    if (isIPhone || isIPad) { if (!window.open(url, '_blank')) location.href = url; }
    else { const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    S.calDone = [...new Set((S.calDone || []).concat(items.map((x) => x.uid)))]; save(); render();
  }

  /* ---------- Altro ---------- */
  function viewMore() {
    layout(t('more.title'), `<section class="card">
      ${wrapOpen() ? `<a class="row" href="#/wrapped"><span class="ico">🎉</span><span class="grow lbl">${t('wr.more')} · ${esc(term().kind + ' ' + term().year)}</span><span class="chev">›</span></a>` : ''}
      ${archList().length ? `<a class="row" href="#/archive"><span class="ico">🗂️</span><span class="grow lbl">${t('ar.title')}</span><span class="chev">›</span></a>` : ''}
      <a class="row" href="#/campus"><span class="ico">🧭</span><span class="grow lbl">${t('cam.title')}</span><span class="chev">›</span></a>
      <a class="row" href="#/search"><span class="ico">🔎</span><span class="grow lbl">${t('s.title')}</span><span class="chev">›</span></a>
      <a class="row" href="#/offline"><span class="ico">📥</span><span class="grow lbl">${t('o.title')}</span><span class="chev">›</span></a>
      <a class="row" href="#/links"><span class="ico">🔗</span><span class="grow lbl">${t('links.title')}</span><span class="chev">›</span></a>
      <a class="row" href="#/contact"><span class="ico">✉</span><span class="grow lbl">${t('msg.title')}</span>${unreadReplies() ? `<span class="tag new">${unreadReplies()}</span>` : ''}<span class="chev">›</span></a>
      ${AC && AC.admin ? `<a class="row" href="#/inbox"><span class="ico">📥</span><span class="grow lbl">${t('msg.inbox')}</span><span class="chev">›</span></a>` : ''}
      <a class="row" href="#/guide"><span class="ico">❓</span><span class="grow lbl">${t('nav.guide')}</span><span class="chev">›</span></a>
      <a class="row" href="#/settings"><span class="ico">⚙️</span><span class="grow lbl">${t('set.title')}</span><span class="chev">›</span></a></section>
      <p class="muted small center">${t('app.name')} · ${t('set.version', { v: VERSION })}<br>${t('app.by')}</p><p class="muted small center disc">${t('app.disc')}</p>`, { tab: 'more' });
  }

  /* ---------- Archivio dei semestri passati ----------
     S.arch[semkez]: tutto quello che riguarda un semestre (corsi, serie, punti, bonus, orario, gruppi) più un riassunto
     già calcolato, così resta leggibile anche quando cataloghi e siti dei corsi sono cambiati. */
  function packTerm() {
    const st = wrapStats(), a = { term: S.term, semesterNo: S.semesterNo, closed: ymd(new Date()), active: S.active.slice(), custom: {}, pushC: {},
      slots: S.slots, wrc: S.wrc && S.wrc.term === S.term ? S.wrc : null,
      sum: { hours: st.hours, tot: st.tot, solved: st.solved, got: st.got, quiz: st.quiz, ects: st.ects }, courses: [] };
    S.active.forEach((id) => {
      const c = course(id); if (!c) return;
      const bc = bonusCalc(id), none = custom(id).bonus.none;
      a.courses.push({ id, title: c.title, number: c.number || '', ects: c.ects || 0, lecturers: c.lecturers || '', site: c.site || '', moodle: c.moodle || '', vvz: vvzUrl(c), color: ccol(id),
        P: bc.P, M: bc.M, bonus: none ? null : bc.bonus, max: none ? null : bc.max });
    });
    S.active.forEach((id) => { if (S.custom[id]) a.custom[id] = S.custom[id]; if ((S.pushC || {})[id]) a.pushC[id] = S.pushC[id]; });
    return a;
  }
  function switchTerm(sk, n) {
    S.arch = S.arch || {};
    const back = S.arch[sk];
    if (S.active.length) {
      const a = S.arch[S.term] = packTerm();
      a.active.forEach((id) => { delete S.custom[id]; if (S.pushC) delete S.pushC[id]; });
    }
    S.slots = S.slots.filter(personal); S.term = sk; S.active = []; S.wrc = null; H.CATNEXT = undefined; H.CTAB = {};
    if (back) {
      S.semesterNo = back.semesterNo; S.active = back.active; Object.assign(S.custom, back.custom); S.pushC = Object.assign({}, S.pushC, back.pushC);
      S.slots = S.slots.filter((x) => !back.slots.some((y) => y.id === x.id)).concat(back.slots); S.wrc = back.wrc; delete S.arch[sk];
    } else S.semesterNo = n;
    pick = null; save(); wrapCount(); loadIndex(); if (S.active.length) moodleSync(true);
  }
  /* Esami ancora da fare di un semestre archiviato: le prime parti dei corsi annuali (H.JOINT), gli esami con una data
     futura e quelli segnati a mano (S.pend['semkez/id'] = true/false). Restano in Corsi e Scadenze fino all'esame. */
  const jointFirst = (id) => Object.keys(H.JOINT).find((k) => H.JOINT[k] === id) || null;
  const pendOf = (sk, id) => {
    const a = (S.arch || {})[sk], c = a && a.courses.find((x) => x.id === id), m = (S.pend || {})[sk + '/' + id];
    if (!c || (S.plan[id] || {}).done || m === false || S.active.includes(id)) return null;
    const cu = a.custom[id] || {}, ex = cu.exam || {}, own = parseD(ex.date), today = startOfDay(new Date());
    // L'esame si dà insieme alla seconda parte, se la si segue: vale la sua data.
    const mate = H.JOINT[id] && S.active.includes(H.JOINT[id]) ? H.JOINT[id] : null;
    const d = mate ? parseD((custom(mate).exam || {}).date) : own;
    if (d && d < today) return null;
    if (!m && !(H.JOINT[id] && /W$/.test(sk) && S.term === nextTerm(sk)) && !d) return null;
    return { sk, id, c, d, ex, mate, href: `#/archive/${sk}#ar-${id}` };
  };
  const pendList = () => archList().flatMap((sk) => S.arch[sk].courses.map((c) => pendOf(sk, c.id))).filter(Boolean);
  const jointWith = (id) => { const f = jointFirst(id); return (f && pendList().find((x) => x.id === f)) || null; };
  const inArch = (id) => (S.active.includes(id) ? null : archList().find((sk) => S.arch[sk].active.includes(id)) || null);
  // Titolo dell'esame: «Analysis III (Measure Theory) + Analysis IV (…)» se le due parti si danno insieme.
  const examTitle = (id) => { const j = jointWith(id), c = course(id); return (j ? j.c.title.replace(/\s*\(.*\)$/, '') + ' + ' : '') + (c ? j ? c.title.replace(/\s*\(.*\)$/, '') : c.title : id); };
  // Materiale di un corso archiviato: l'indice dei file resta pubblicato, si scarica solo se serve.
  async function archFiles(sk, id) {
    const a = S.arch[sk], c = a && a.courses.find((x) => x.id === id), k = sk + '/' + id; if (!c || !c.number) return;
    H.AF = H.AF || {}; H.AF[k] = 'load'; keep(render);
    const d = await getJSON(`data/courses/${sk}/${c.number}.json`); H.AF[k] = d && d.files ? d.files : []; keep(render);
  }
  function archFilesHtml(sk, c) {
    const f = (H.AF || {})[sk + '/' + c.id]; if (!c.number) return '';
    if (!f) return `<button class="btn small" data-action="arch-files" data-sk="${sk}" data-id="${esc(c.id)}">${t('ar.files')}</button>`;
    if (f === 'load') return `<p class="muted small">${t('f.loading')}</p>`;
    const g = (k) => fileGroup(sk + '-' + c.id, k, f.filter((x) => x.cat === k).map((x) => Object.assign({ cid: c.id }, x)), '');
    return `<h4>${t('c.material')}</h4>` + (['notes', 'series', 'solutions', 'exams', 'other', 'ta'].map(g).join('') || `<p class="muted small">${t('f.none')}</p>`);
  }
  const archList = () => Object.keys(S.arch || {}).sort().reverse();
  function viewArchive(sk) {
    const a = (S.arch || {})[sk];
    if (!a) {
      const l = archList();
      return layout(t('ar.title'), l.length ? `<section class="card">${l.map((k) => { const x = S.arch[k]; return `<a class="row" href="#/archive/${k}"><span class="ico">🗂️</span><span class="grow"><span class="lbl">${tName(k)}</span>
        <span class="sub">${t('sem.n', { n: x.semesterNo })} · ${t(x.courses.length === 1 ? 'ar.nCourse' : 'ar.nCourses', { n: x.courses.length })} · ${fmt(x.sum.ects)} ${t('common.ects')}</span></span><span class="chev">›</span></a>`; }).join('')}</section>`
        : `<p class="card muted">${t('ar.empty')}</p>`, { back: '#/more', tab: 'more' });
    }
    const q = a.sum, tile = (v, l) => `<div><b>${v}</b><span>${l}</span></div>`, dec = (x) => num(x).toLocaleString(LOCALE(), { maximumFractionDigits: 3 });
    const items = (arr, pre) => arr.map((x) => `<div class="arow"><span class="grow">${esc(x.name)}</span>${filled(x) ? `<span class="muted small">${esc(x.got)}${num(x.max) ? ' / ' + esc(x.max) : ''}</span>` : ''}<span class="tag st-${esc(x.status)}">${t(pre + x.status)}</span></div>`).join('');
    const card = (c) => {
      const cu = a.custom[c.id] || {}, se = cu.series || [], qz = cu.quiz || [], ex = cu.exam && parseD(cu.exam.date), g = cu.group, inPlan = !!planById(c.id), ok = (S.plan[c.id] || {}).done, pd = pendOf(sk, c.id);
      const done = se.filter((x) => ['done', 'submitted', 'corrected'].includes(x.status) || filled(x)).length;
      return `<details class="card acourse" id="ar-${esc(c.id)}" style="--cc:${esc(c.color)}"><summary><span class="mono">${esc(mono(c.title))}</span><span class="grow"><b>${esc(c.title)}</b>
          <span class="sub">${[c.ects ? c.ects + ' ' + t('common.ects') : '', se.length ? t('ar.series', { a: done, b: se.length }) : '', c.bonus ? t('ar.bonus', { b: dec(c.bonus) }) : ''].filter(Boolean).join(' · ')}</span></span>${ok ? `<span class="tag st-corrected">${t('ar.passed')}</span>` : pd ? `<span class="tag">${t('ar.pendTag')}</span>` : ''}</summary>
        ${inPlan ? `<label class="check"><input type="checkbox" ${ok ? 'checked' : ''} data-action="arch-pass" data-id="${esc(c.id)}"> ${t('ar.pass')}</label>` : ''}
        ${ok ? '' : `<label class="check"><input type="checkbox" ${pd ? 'checked' : ''} data-action="arch-pend" data-sk="${sk}" data-id="${esc(c.id)}"> ${t('ar.pend')}</label>`}
        ${pd && pd.mate ? `<p class="small">${t('ar.mate', { c: esc(course(pd.mate).title) })} <a href="#/course/${pd.mate}#exam">${t('ar.mateGo')} ›</a></p>` : pd ? `<div class="two2"><label class="field">${t('ex.date')}<input type="datetime-local" value="${esc(pd.ex.date || '')}" data-change="arch-exam" data-sk="${sk}" data-id="${esc(c.id)}" data-f="date"></label>
        <label class="field">${t('ex.room')}<input value="${esc(pd.ex.room || '')}" data-change="arch-exam" data-sk="${sk}" data-id="${esc(c.id)}" data-f="room" placeholder="HG …"></label></div>` : ''}
        <dl class="kv">${c.number ? `<dt>${t('c.number')}</dt><dd>${esc(c.number)}</dd>` : ''}${c.lecturers ? `<dt>${t('c.lecturers')}</dt><dd>${esc(c.lecturers)}</dd>` : ''}
          ${c.M ? `<dt>${t('ar.points')}</dt><dd>${dec(c.P)} / ${dec(c.M)}</dd>` : ''}${c.max ? `<dt>${t('c.bonus')}</dt><dd>+${dec(c.bonus)} (max ${dec(c.max)})</dd>` : ''}
          ${ex && !(pd && pd.mate) ? `<dt>${t('ex.title')}</dt><dd>${fmtDate(ex, true)}</dd>` : ''}${g && g.ta ? `<dt>TA</dt><dd>${esc(g.ta)}</dd>` : ''}</dl>
        ${se.length ? `<h4>${t('series.title')}</h4>${items(se, 'st.')}` : ''}${qz.length ? `<h4>${t('quiz.title')}</h4>${items(qz, 'qst.')}` : ''}
        ${cu.bonus && cu.bonus.info ? `<h4>${t('b.notes')}</h4><p class="small pre">${esc(cu.bonus.info)}</p>` : ''}
        ${archFilesHtml(sk, c)}${linkRow(t('c.site'), c.site, '', '🌐')}${linkRow(t('c.moodle'), c.moodle, '', '🎓')}${linkRow('VVZ', c.vvz, '', 'ℹ️')}${(cu.links || []).map((l) => linkRow(l.label, l.url, '', '★')).join('')}</details>`;
    };
    layout(tName(sk), `<p class="muted small">${t('ar.closed', { d: parseD(a.closed).toLocaleDateString(LOCALE(), { day: 'numeric', month: 'long', year: 'numeric' }), n: a.semesterNo })}</p>
      <section class="card tiles">${tile(a.courses.length, t(a.courses.length === 1 ? 'wr.s1.l1' : 'wr.s1.l'))}${tile(fmt(q.ects), t('common.ects'))}${q.tot ? tile(`${q.solved}/${q.tot}`, t('ar.tSeries')) : ''}${q.got ? tile(dec(q.got), t('ar.tPoints')) : ''}${q.quiz ? tile(q.quiz, t('ar.tQuiz')) : ''}${q.hours ? tile(q.hours, t('ar.tHours')) : ''}</section>
      ${a.courses.map(card).join('')}
      <button class="btn ghost" data-action="arch-open" data-sk="${sk}">${t('ar.open')}</button><p class="muted small">${t('ar.openHint')}</p>`, { back: '#/archive', tab: 'more' });
  }

  /* ---------- Semester Wrapped: il semestre in numeri, dall'ultimo giorno di lezione ----------
     Usa solo dati già sul telefono: corsi, orario, serie, bonus, piano dei crediti e un contatore dei giorni d'uso. */
  const lecPeriod = () => (H.LECTURES || {})[S.term] || null;
  const wrapOpen = () => { const p = lecPeriod(); return !!p && S.active.length > 0 && ymd(new Date()) >= p[1]; };
  function wrapCount() {
    const d = ymd(new Date()); let w = S.wrc;
    if (!w || w.term !== S.term) w = S.wrc = { term: S.term, days: 0, last: '', cv: {} };
    if (w.last !== d) { w.days++; w.last = d; save(); }
  }
  const lecHours = (a, b) => { const m = (x) => +x.slice(0, 2) * 60 + +x.slice(3, 5); return Math.max(1, Math.round((m(b) - m(a) + 15) / 60)); };
  function wrapStats() {
    const p = lecPeriod(), list = S.active.map(course).filter(Boolean), now = new Date();
    const st = { term: termLabel(), short: term().kind + ' ' + term().year, courses: list, ects: list.reduce((s, c) => s + num(c.ects), 0) };
    // Orario: ore di lezione ed esercitazione su tutte le settimane del semestre
    const occ = {}; DAYS.forEach((d) => (occ[d] = 0));
    if (p) for (let d = parseD(p[0]), e = parseD(p[1]); d <= e; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) { const k = dayKeyOf(d); if (k in occ) occ[k]++; }
    const perDay = {}, perB = {}, rooms = new Set(); let hours = 0;
    weekSlots().forEach((x) => {
      if (!x.start || !x.end) return;
      const h = lecHours(x.start, x.end), n = h * (occ[x.day] || 0); hours += n; perDay[x.day] = (perDay[x.day] || 0) + h;
      const r = String(x.room || '').trim(); if (r) { rooms.add(r.toUpperCase()); const b = r.split(/\s+/)[0].toUpperCase(); perB[b] = (perB[b] || 0) + n; }
    });
    const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])[0];
    st.hours = hours; st.rooms = rooms.size;
    const bd = top(perDay); if (bd) st.day = { k: bd[0], h: bd[1] };
    const bb = top(perB); if (bb && hours && /^[A-Z]{1,4}$/.test(bb[0])) st.home = { b: bb[0], pct: Math.round((100 * bb[1]) / hours) };
    // Serie: quelle già scadute (o senza data), risolte o consegnate, e i punti delle serie corrette
    let tot = 0, solved = 0, got = 0, max = 0, quiz = 0; const per = [];
    S.active.forEach((id) => {
      const cu = custom(id); let g = 0, m = 0;
      cu.series.forEach((x) => {
        if (x.due && parseD(x.due) > now) return;
        tot++; if (['done', 'submitted', 'corrected'].includes(x.status) || filled(x)) solved++;
        if (filled(x) && num(x.max)) { g += num(x.got); m += num(x.max); }
      });
      quiz += (cu.quiz || []).filter((x) => x.status === 'passed').length;
      got += g; max += m; if (m >= 4) per.push({ id, pct: g / m });
    });
    Object.assign(st, { tot, solved, got: Math.round(got * 10) / 10, quiz });
    const best = per.sort((a, b) => b.pct - a.pct)[0]; if (best && per.length > 1) st.best = { c: course(best.id), pct: Math.round(best.pct * 100) };
    st.bonus = S.active.map((id) => ({ c: course(id), b: bonusCalc(id).bonus })).filter((x) => x.c && x.b > 0);
    // Crediti: quelli fatti e quelli dopo gli esami di questo semestre
    const r = calc(), now2 = r.items.filter((c) => c.planned && !c.done && (c.sem === S.semesterNo ? !(H.JOINT[c.id] && term().kind === 'HS') : pendList().some((x) => x.id === c.id))).reduce((s, c) => s + c.ects, 0);
    st.cr = { done: r.total.done, after: r.total.done + now2, total: H.TOTAL_MIN };
    // Uso dell'app (contato da questa versione in poi)
    const w = S.wrc && S.wrc.term === S.term ? S.wrc : null;
    if (w && w.days >= 3) { st.days = w.days; const f = top(w.cv || {}); if (f && course(f[0])) st.fav = course(f[0]); }
    const sess = H.ADMIN.find((a) => /^session/.test(a.id) && a.date >= ymd(now));
    if (sess) st.sess = parseD(sess.date);
    return st;
  }
  const wn = (n) => `<b class="wr-n" data-n="${n}">${n}</b>`;
  function wrapSlides(st) {
    const sl = [], ttl = (c) => esc(c.title.replace(/\s*\(.*\)\s*$/, ''));
    sl.push(['s0', `<p class="wr-k">${esc(st.term)}</p><h2 class="wr-h">${t('wr.s0.h')}</h2><p class="wr-p">${t('wr.s0.p', { n: S.semesterNo })}</p><p class="wr-tap">${t('wr.tap')}</p>`]);
    sl.push(['s1', `<p class="wr-k">${t('wr.s1.k')}</p><div class="wr-big">${wn(st.courses.length)}</div><p class="wr-l">${t(st.courses.length === 1 ? 'wr.s1.l1' : 'wr.s1.l')}</p>
      <div class="wr-chips">${st.courses.map((c) => `<span style="--cc:${ccol(c.id)}"><i>${esc(mono(c.title))}</i>${ttl(c)}</span>`).join('')}</div>
      ${st.ects ? `<p class="wr-p">${t('wr.s1.p', { n: st.ects })}</p>` : ''}`]);
    if (st.hours) sl.push(['s2', `<p class="wr-k">${t('wr.s2.k')}</p><div class="wr-big">${wn(st.hours)}</div><p class="wr-l">${t('wr.s2.l')}</p>
      ${st.rooms ? `<p class="wr-p">${t('wr.s2.rooms', { n: st.rooms })}</p>` : ''}${st.day ? `<p class="wr-p">${t('wr.s2.day', { d: t('day.' + st.day.k), h: st.day.h })}</p>` : ''}`]);
    if (st.home) sl.push(['s3', `<p class="wr-k">${t('wr.s3.k')}</p><div class="wr-big wr-b">${esc(st.home.b)}</div><p class="wr-l">${t('wr.s3.l', { p: st.home.pct })}</p>
      <p class="wr-p">${t('wr.s3.p')}</p>`]);
    if (st.tot) sl.push(['s4', `<p class="wr-k">${t('wr.s4.k')}</p><div class="wr-big">${wn(st.solved)}<small>/${st.tot}</small></div><p class="wr-l">${t('wr.s4.l')}</p>
      ${st.got ? `<p class="wr-p">${t('wr.s4.pts', { n: st.got.toLocaleString(LOCALE()) })}</p>` : ''}${st.quiz ? `<p class="wr-p">${t('wr.s4.quiz', { n: st.quiz })}</p>` : ''}
      ${st.best ? `<p class="wr-p">${t('wr.s4.best', { c: ttl(st.best.c), p: st.best.pct })}</p>` : ''}`]);
    if (st.bonus.length) sl.push(['s5', `<p class="wr-k">${t('wr.s5.k')}</p><div class="wr-big">${wn(st.bonus.length)}</div><p class="wr-l">${t(st.bonus.length === 1 ? 'wr.s5.l1' : 'wr.s5.l')}</p>
      <div class="wr-list">${st.bonus.map((x) => `<p><b>+${x.b.toLocaleString(LOCALE(), { maximumFractionDigits: 3 })}</b> ${ttl(x.c)}</p>`).join('')}</div>`]);
    if (st.days) sl.push(['s6', `<p class="wr-k">${t('wr.s6.k')}</p><div class="wr-big">${wn(st.days)}</div><p class="wr-l">${t('wr.s6.l')}</p>
      ${st.fav ? `<p class="wr-p">${t('wr.s6.fav', { c: ttl(st.fav) })}</p>` : ''}`]);
    const pct = Math.min(100, Math.round((100 * st.cr.after) / st.cr.total));
    if (st.cr.after) sl.push(['s7', `<p class="wr-k">${t('wr.s7.k')}</p><div class="wr-big">${wn(st.cr.after)}<small>/${st.cr.total}</small></div>
      <p class="wr-l">${t(st.cr.after > st.cr.done ? 'wr.s7.after' : 'wr.s7.done')}</p>
      <div class="wr-bar"><i style="width:${pct}%"></i></div><p class="wr-p">${t('wr.s7.p', { p: pct })}</p>`]);
    sl.push(['s8', `<p class="wr-k">${esc(st.term)}</p><h2 class="wr-h">${t('wr.s8.h')}</h2>
      ${st.sess ? `<p class="wr-p">${t('wr.s8.sess', { d: st.sess.toLocaleDateString(LOCALE(), { day: 'numeric', month: 'long' }) })}</p>` : ''}
      <div class="wr-btns"><button class="wr-share" data-w="share">${t('wr.share')}</button><button class="wr-close" data-w="close">${t('wr.close')}</button></div>`]);
    return sl;
  }
  // Immagine 1080×1920 da condividere (storie, chat)
  function wrapImage(st) {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
    const g = c.getContext('2d'), F = (w, s) => `${w} ${s}px -apple-system, system-ui, "Segoe UI", Roboto, sans-serif`;
    const gr = g.createLinearGradient(0, 0, 1080, 1920); gr.addColorStop(0, '#2c6fd1'); gr.addColorStop(0.55, '#3b3fb5'); gr.addColorStop(1, '#7a2fa8');
    g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.arc(950, 260, 330, 0, 7); g.fill(); g.beginPath(); g.arc(120, 1700, 380, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
    g.font = F(600, 40); g.globalAlpha = 0.8; g.fillText(st.term.toUpperCase(), 90, 200); g.globalAlpha = 1;
    g.font = F(800, 96); g.fillText(t('wr.img.h'), 90, 310);
    const rows = [[st.courses.length, t(st.courses.length === 1 ? 'wr.s1.l1' : 'wr.s1.l') + (st.ects ? ` · ${st.ects} ECTS` : '')]];
    if (st.hours) rows.push([st.hours, t('wr.s2.l')]);
    if (st.tot) rows.push([`${st.solved}/${st.tot}`, t('wr.s4.l')]);
    if (st.home) rows.push([st.home.b, t('wr.s3.k')]);
    if (st.bonus.length) rows.push([st.bonus.length, t(st.bonus.length === 1 ? 'wr.s5.l1' : 'wr.s5.l')]);
    if (st.cr.after) rows.push([`${st.cr.after}/${st.cr.total}`, t(st.cr.after > st.cr.done ? 'wr.s7.after' : 'wr.s7.done')]);
    let y = 520;
    rows.slice(0, 6).forEach(([n, l]) => {
      g.font = F(800, 120); g.fillText(String(n), 90, y);
      g.font = F(500, 42); g.globalAlpha = 0.85; wrapText(g, l, 90, y + 62, 900, 50); g.globalAlpha = 1; y += 215;
    });
    g.font = F(700, 46); g.fillText('Mathe Hub', 90, 1800); g.font = F(500, 36); g.globalAlpha = 0.75; g.fillText('mathehub.github.io', 90, 1850); g.globalAlpha = 1;
    return new Promise((res) => c.toBlob(res, 'image/png'));
  }
  function wrapText(g, s, x, y, w, lh) {
    let line = '';
    for (const word of s.split(' ')) { const tr = line ? line + ' ' + word : word; if (g.measureText(tr).width > w && line) { g.fillText(line, x, y); y += lh; line = word; } else line = tr; }
    if (line) g.fillText(line, x, y);
  }
  async function wrapShare(st) {
    const blob = await wrapImage(st); if (!blob) return;
    const file = new File([blob], `mathehub-${S.term}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(() => {}); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  function openWrapped() {
    if (document.getElementById('wr')) return;
    const st = wrapStats(), sl = wrapSlides(st);
    if (!(S.wrSeen || {})[S.term]) { S.wrSeen = Object.assign({}, S.wrSeen, { [S.term]: 1 }); save(); }
    const el = document.createElement('div'); el.id = 'wr'; el.className = 'wr'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', t('wr.more'));
    el.innerHTML = `<div class="wr-bars">${sl.map(() => '<i><b></b></i>').join('')}</div><button class="wr-x" data-w="close" aria-label="${t('wr.close')}">×</button><div class="wr-s"></div>`;
    document.body.appendChild(el); document.documentElement.classList.add('wr-on');
    let i = -1, timer = null;
    const show = (k) => {
      if (k < 0) k = 0; if (k >= sl.length) return;
      i = k; clearTimeout(timer);
      el.className = 'wr wr-' + sl[i][0]; el.querySelector('.wr-s').innerHTML = `<div class="wr-in">${sl[i][1]}</div>`;
      el.querySelectorAll('.wr-bars i').forEach((b, j) => { b.className = j < i ? 'done' : j === i ? 'run' : ''; });
      el.querySelectorAll('.wr-n').forEach((n) => {
        const to = +n.dataset.n, t0 = performance.now();
        const step = (now) => { const u = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - u, 3); n.textContent = Math.round(to * e); if (u < 1) requestAnimationFrame(step); };
        n.textContent = '0'; requestAnimationFrame(step);
      });
      if (i < sl.length - 1) timer = setTimeout(() => show(i + 1), 6500);
    };
    const close = () => { clearTimeout(timer); location.hash = H.WRBACK || '#/courses'; };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-w]');
      if (b) { e.stopPropagation(); if (b.dataset.w === 'close') close(); else if (b.dataset.w === 'share') wrapShare(st); return; }
      show(e.clientX < window.innerWidth * 0.3 ? i - 1 : i + 1);
    });
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    show(0);
  }
  function wrapCard() {
    if (!wrapOpen() || (S.wrSeen || {})[S.term]) return '';
    return `<section class="card wrcard"><button class="x" data-action="wr-dismiss" aria-label="close">×</button>
      <b>${t('wr.card.h', { term: H.lang === 'de' ? termLabel() : termLabel().charAt(0).toLowerCase() + termLabel().slice(1) })}</b><p>${t('wr.card.p')}</p><a class="btn small" href="#/wrapped">${t('wr.card.go')}</a></section>`;
  }

  /* Calendario mensile: scadenze, quiz, esami, date ETH, vacanze e (a scelta) lezioni. */
  const CALF = { work: true, exam: true, eth: true, hol: true, lec: false };
  const calF = () => Object.assign({}, CALF, S.calF || {});
  function calEvents(from, to) {
    const F = calF(), byDay = {};
    const add = (d, x) => { const k = ymd(d); (byDay[k] = byDay[k] || []).push(x); };
    for (const x of deadlines({ admin: true, holidays: true, past: true })) {
      const g = x.type === 'admin' ? (x.a.kind === 'holiday' ? 'hol' : 'eth') : x.type === 'exam' ? 'exam' : 'work';
      if (!F[g]) continue;
      x.g = g;
      const end = x.end || x.date;
      for (let d = startOfDay(x.date < from ? from : x.date); d <= end && d < to; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) add(d, x);
    }
    const L = H.LECTURES[S.term];
    if (F.lec && L) {
      const a = parseD(L[0]), b = parseD(L[1]), slots = weekSlots();
      const hol = H.ADMIN.filter((h) => h.kind === 'holiday').map((h) => [parseD(h.date), parseD(h.end || h.date)]);
      for (let d = new Date(Math.max(from, a)); d <= b && d < to; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
        if (hol.some(([p, q]) => d >= p && d <= q)) continue;
        slots.filter((s) => s.day === dayKeyOf(d)).forEach((s) => add(d, Object.assign({ g: 'lec', slot: true }, s)));
      }
    }
    return byDay;
  }
  function calDot(x) {
    if (x.g === 'work' || x.g === 'lec') return `<i class="dot ${x.g}" style="--cc:${ccol(x.course)}"></i>`;
    return `<i class="dot ${x.g} ${x.a && x.a.important ? 'imp' : ''}"></i>`;
  }
  function calendarHtml() {
    const now = new Date(), [y, mo] = (H.CALM || ymd(now).slice(0, 7)).split('-').map(Number);
    const first = new Date(y, mo - 1, 1), next = new Date(y, mo, 1);
    const lead = (first.getDay() + 6) % 7, days = Math.round((next - first) / 864e5);
    const ev = calEvents(first, next), today = ymd(now);
    let sel = H.CALD && H.CALD.slice(0, 7) === ymd(first).slice(0, 7) ? H.CALD : (today.slice(0, 7) === ymd(first).slice(0, 7) ? today : null);
    if (!sel) sel = Object.keys(ev).sort()[0] || ymd(first);
    const F = calF();
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push('<span class="cd pad"></span>');
    for (let d = 1; d <= days; d++) {
      const k = `${y}-${pad(mo)}-${pad(d)}`, xs = ev[k] || [];
      const hol = xs.some((x) => x.g === 'hol'), exam = xs.some((x) => x.g === 'exam' || (x.g === 'eth' && x.a.kind === 'exam' && x.end));
      const dots = xs.filter((x) => x.g !== 'hol' || !x.end).slice(0, 4).map(calDot).join('');
      cells.push(`<button class="cd ${k === today ? 'today' : ''} ${k === sel ? 'sel' : ''} ${hol ? 'hol' : ''} ${exam ? 'ses' : ''} ${(lead + d - 1) % 7 > 4 ? 'we' : ''}" data-action="cal-day" data-d="${k}">
        <b>${d}</b><span class="dots">${dots}</span></button>`);
    }
    const list = (ev[sel] || []).slice().sort((a, b) => (a.slot ? a.start : a.time ? pad(a.date.getHours()) + ':' + pad(a.date.getMinutes()) : '00:00')
      .localeCompare(b.slot ? b.start : b.time ? pad(b.date.getHours()) + ':' + pad(b.date.getMinutes()) : '00:00'));
    const selD = parseD(sel);
    const wk = [1, 2, 3, 4, 5, 6, 7].map((i) => `<span>${t('wd.' + i)}</span>`).join('');
    const chip = (k, i) => `<button class="chip ${F[k] ? 'on' : ''}" data-action="cal-f" data-k="${k}">${i} ${t('cal.f.' + k)}</button>`;
    return `<div class="chips small">${chip('work', '📝')}${chip('exam', '🎯')}${chip('eth', '🏛️')}${chip('hol', '🌴')}${chip('lec', '🎓')}</div>
      <section class="card cal">
        <div class="calhead"><button class="x" data-action="cal-move" data-n="-1" aria-label="‹">‹</button>
          <h3 class="cap">${first.toLocaleDateString(LOCALE(), { month: 'long', year: 'numeric' })}</h3>
          <button class="x" data-action="cal-move" data-n="1" aria-label="›">›</button></div>
        <div class="calgrid wk">${wk}</div><div class="calgrid">${cells.join('')}</div>
        ${today.slice(0, 7) !== ymd(first).slice(0, 7) ? `<button class="btn ghost small" data-action="cal-today">${t('dl.today')}</button>` : ''}</section>
      <section class="card"><h3 class="cap">${selD.toLocaleDateString(LOCALE(), { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
        ${list.length ? list.map((x) => x.slot ? slotRow(x, false) : dlRow(x)).join('') : `<p class="muted small">${t('cal.empty')}</p>`}</section>`;
  }

  /* ---------- Orientamento: edifici, piante (PolyMaps), biblioteche, spazi studio ---------- */
  const PM = 'https://arcgis-prd-web.ethz.ch/portal/apps/indoors/index.html?appid=603556f36a91438f8418f5d28c98bc1e';
  const pmLink = (src, field, id) => `${PM}&itemSourceKey=${src}&itemUniqueIdField=${field}&itemUniqueId=${encodeURIComponent(id)}`;
  const pmBuilding = (code) => pmLink('Facilities', 'FACILITY_ID', 'ETH.' + code);
  const pmFloor = (code, fl) => pmLink('Levels', 'LEVEL_ID', `ETH.${code}.${fl}`);
  const pmRoom = (name) => pmLink('Units', 'NAME', name);
  const GIS_UNITS = 'https://arcgis-prd-web.ethz.ch/server/rest/services/EGDB/Units/FeatureServer/3/query';
  const ethBuilding = (code) => H.lang === 'de' ? `https://ethz.ch/staffnet/de/service/raeume-gebaeude/orientierung/gebaeude.html?args0=${code}`
    : `https://ethz.ch/staffnet/en/service/rooms-and-buildings/building-orientation/gebaeude.html?args0=${code}`;
  const sitePlan = (code) => `https://ethz.ch/content/dam/ethz/common/images/arealplaene/gebaeudeorientierung/${code}.svg`;
  const directions = (b) => isIPhone ? `https://maps.apple.com/?daddr=${b.lat},${b.lon}&dirflg=r` : `https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lon}&travelmode=transit`;
  const AREAS = ['ZZ', 'ZH', 'ZO', 'X'];
  const CAMHOME = { ZZ: [47.3768, 8.5487, 16], ZH: [47.4086, 8.5077, 16] }; // HG e HIL al centro

  function loadCampus() {
    if (H.CAMPUS || H.CAMPUS_P) return H.CAMPUS_P;
    H.CAMPUS_P = fetch('data/campus.json').then((r) => r.json()).then((j) => {
      j.by = {}; j.buildings.forEach((b) => { j.by[b.c] = b; });
      H.CAMPUS = j; return j;
    }).catch(() => { H.CAMPUS_P = null; return null; });
    return H.CAMPUS_P;
  }
  const bldOf = (room) => (room || '').trim().split(/\s+/)[0].toUpperCase();
  // «hge5», «HG e 1.1», «hg-g-3» → «HG E 5», usando i piani noti dell'edificio.
  function normRoom(q) {
    const C = H.CAMPUS; if (!C) return null;
    const s = q.toUpperCase().replace(/[-_/]/g, ' ').replace(/\s+/g, ' ').trim();
    const codes = Object.keys(C.by).filter((c) => s.replace(/ /g, '').startsWith(c)).sort((a, b) => b.length - a.length);
    for (const code of codes) {
      let rest = s.startsWith(code + ' ') ? s.slice(code.length + 1) : s.slice(code.length);
      rest = rest.replace(/ /g, '');
      const fl = (C.by[code].fl || []).filter((f) => rest.startsWith(f)).sort((a, b) => b.length - a.length)[0];
      if (!fl) continue;
      const num = rest.slice(fl.length);
      if (/^\d+(\.\d+)?$/.test(num)) return `${code} ${fl} ${num}`;
      if (!num) return `${code} ${fl}`;
    }
    return null;
  }
  const ROOMTYPES = ['Hörsaal', 'Seminarraum', 'Übungsraum', 'Computerraum', 'Bibliothek', 'Arbeitsplatz', 'Verpflegung', 'Büro', 'Sitzungszimmer', 'Labor', 'Aufenthaltsraum'];
  const roomType = (u) => ROOMTYPES.includes(u) ? t('rt.' + ROOMTYPES.indexOf(u)) : (u || '');
  // Aule da PolyMaps (servizio pubblico ETH, risponde anche al sito di Mathe Hub).
  async function findRooms(prefix) {
    const where = `NAME LIKE '${prefix.replace(/'/g, "''")}%'`;
    const u = `${GIS_UNITS}?f=json&returnGeometry=false&outFields=NAME,USE_TYPE&orderByFields=NAME&resultRecordCount=40&where=${encodeURIComponent(where)}`;
    const j = await fetch(u).then((r) => r.json());
    const seen = new Set(), teach = ['Hörsaal', 'Seminarraum', 'Übungsraum', 'Computerraum', 'Bibliothek', 'Arbeitsplatz', 'Zeichensaal', 'Schulungsraum'];
    const rank = (a) => a.NAME === prefix ? 0 : teach.includes(a.USE_TYPE) ? 1 : 2;
    return (j.features || []).map((f) => f.attributes).filter((a) => a.NAME && !seen.has(a.NAME) && seen.add(a.NAME))
      .filter((a) => !/^(Betriebsraum|Schrank|Gang|Treppe|Aufzug|Lager)$/.test(a.USE_TYPE || ''))
      .sort((a, b) => rank(a) - rank(b) || a.NAME.localeCompare(b.NAME, 'de', { numeric: true })).slice(0, 10);
  }

  // Biblioteca aperta adesso? → [aperta, testo con l'orario di oggi]
  function libNow(l) {
    const d = new Date(), wd = d.getDay() || 7, hm = pad(d.getHours()) + ':' + pad(d.getMinutes());
    const today = l.h.find(([a, b]) => wd >= a && wd <= b);
    if (!today) return [false, t('cam.closedToday')];
    const open = hm >= today[2] && hm < today[3];
    return [open, (open ? t('cam.openUntil', { t: today[3] }) : hm < today[2] ? t('cam.opensAt', { t: today[2] }) : t('cam.closedNow'))];
  }
  const libHours = (l) => l.h.map(([a, b, f, u]) => `${t('wd.' + a)}${a !== b ? '–' + t('wd.' + b) : ''} ${f}–${u}`).join(', ');
  function libRow(l) {
    const [open, txt] = libNow(l);
    return `<a class="row" href="#/campus/${bldOf(l.room)}"><span class="ico">📚</span><span class="grow"><span class="lbl">${t('lib.' + l.id)}</span>
      <span class="sub">${esc(l.room)} · ${txt}</span></span><span class="tag ${open ? 'live' : ''}">${open ? t('cam.open') : t('cam.closed')}</span><span class="chev">›</span></a>`;
  }
  const bRow = (b, sub) => `<a class="row" href="#/campus/${encodeURIComponent(b.c)}"><span class="ico bcode">${esc(b.c)}</span><span class="grow"><span class="lbl">${esc(b.n || b.c)}</span>
    <span class="sub">${esc(sub || `${b.a}, ${b.z} ${b.o}`)}</span></span><span class="chev">›</span></a>`;
  const roomRow = (name, sub, ico) => `<a class="row link" href="${esc(pmRoom(name))}" target="_blank" rel="noopener"><span class="ico">${ico || '🚪'}</span>
    <span class="grow"><span class="lbl">${esc(name)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</span><span class="chev">↗</span></a>`;

  function campusMarkers(C, area) {
    const show = S.camShow || { b: true, lib: true, study: true };
    const libB = new Set(H.LIBS.map((l) => bldOf(l.room))), studyB = new Set(C.spaces.filter((s) => s.k === 'study').map((s) => bldOf(s.r)));
    return C.buildings.filter((b) => area === 'all' || b.ar === area).map((b) => {
      const lib = libB.has(b.c), st = studyB.has(b.c);
      if (!(show.b || (lib && show.lib) || (st && show.study))) return null;
      return { id: b.c, lat: b.lat, lon: b.lon, label: esc(b.c), title: b.c + ' ' + b.n, minLabel: lib || st ? 15 : 17,
        cls: lib && show.lib ? 'lib' : st && show.study ? 'study' : 'b' };
    }).filter(Boolean);
  }
  function viewCampus(code) {
    const C = H.CAMPUS;
    if (!C) {
      layout(t('cam.title'), `<p class="card muted">${t('m.loading')}</p>`, { tab: 'more', back: '#/more' });
      loadCampus().then((j) => { if ((location.hash || '').startsWith('#/campus')) { if (j) render(); else layout(t('cam.title'), `<p class="card muted">${t('cam.offline')}</p>`, { tab: 'more', back: '#/more' }); } });
      return;
    }
    if (code) return viewBuilding(code.toUpperCase());
    const area = S.camArea || 'ZZ', show = S.camShow || { b: true, lib: true, study: true };
    const inArea = (b) => area === 'all' || b.ar === area;
    const libs = H.LIBS.filter((l) => { const b = C.by[bldOf(l.room)]; return b && inArea(b); });
    const studyBy = {};
    C.spaces.filter((s) => s.k === 'study').forEach((s) => { const b = C.by[bldOf(s.r)]; if (b && inArea(b)) (studyBy[b.c] = studyBy[b.c] || []).push(s.r); });
    const chip = (k, on, attrs) => `<button class="chip ${on ? 'on' : ''}" ${attrs}>${k}</button>`;
    layout(t('cam.title'), `
      <div class="card"><input id="camq" type="search" inputmode="search" autocomplete="off" placeholder="${t('cam.ph')}" value="${esc(H.CAMQ || '')}">
        <div id="camres"></div></div>
      <div class="chips">${AREAS.map((a) => chip(t('cam.ar.' + a), area === a, `data-action="cam-area" data-a="${a}"`)).join('')}</div>
      <div id="cmap" class="mapbox"></div>
      <div class="chips small">${[['b', '🏛️'], ['lib', '📚'], ['study', '🪑']].map(([k, i]) => chip(`${i} ${t('cam.show.' + k)}`, show[k], `data-action="cam-show" data-k="${k}"`)).join('')}</div>
      <div id="camsel"></div>
      ${libs.length ? `<section class="card"><h3>📚 ${t('cam.libs')}</h3>${libs.map(libRow).join('')}
        <p class="muted small">${t('cam.libHint')} <a href="${H.LIB_HOURS}" target="_blank" rel="noopener">${t('cam.special')} ↗</a></p></section>` : ''}
      ${Object.keys(studyBy).length ? `<section class="card"><h3>🪑 ${t('cam.study')}</h3><p class="muted small">${t('cam.studyHint')}</p>
        ${Object.keys(studyBy).sort().map((c) => `<details class="sub-d"><summary>${bRowLite(C.by[c], t('cam.nSpaces', { n: studyBy[c].length }))}</summary>
          ${studyBy[c].map((r) => roomRow(r, '', '🪑')).join('')}<a class="small" href="#/campus/${c}">${t('cam.toBuilding', { c })} ›</a></details>`).join('')}</section>` : ''}
      <section class="card"><h3>🏛️ ${t('cam.buildings')} (${C.buildings.filter(inArea).length})</h3>
        <details><summary>${t('cam.allList')}</summary>${C.buildings.filter(inArea).map((b) => bRow(b)).join('')}</details></section>
      ${linkRow(t('cam.polymaps'), PM, t('cam.polymapsD'), '🗺️')}
      ${linkRow(t('cam.workspaces'), 'https://ethz.ch/students/' + (H.lang === 'de' ? 'de/campus/arbeitsplaetze-studierende.html' : 'en/campus/workspaces-for-students.html'), 'ethz.ch', '🪑')}
      <p class="muted small center">${t('cam.source', { d: fmtDate(parseD(C.updated)) })}</p>`, { tab: 'more', back: '#/more' });

    const el = document.getElementById('cmap'), V = H.CAMVIEW && H.CAMVIEW.area === area ? H.CAMVIEW : null;
    const m = H.map(el, { lat: 47.3764, lon: 8.548, zoom: 16, markers: campusMarkers(C, area), onTap: (id) => camSelect(id, m), onMove: () => { if (H.CAMMAP === m) H.CAMVIEW = Object.assign(m.view(), { area }); },
      onLocErr: () => alert(t('cam.locErr')) });
    if (V) m.setView(V.lat, V.lon, V.zoom);
    else if (CAMHOME[area]) m.setView(...CAMHOME[area]);
    else m.fit(C.buildings.filter((b) => b.ar === area && b.c !== 'HNE'), 16);
    H.CAMMAP = m; H.CAMVIEW = null;
    if (H.CAMSEL) camSelect(H.CAMSEL, m);
    const inp = document.getElementById('camq'); let tm = null;
    inp.addEventListener('input', () => { H.CAMQ = inp.value; clearTimeout(tm); tm = setTimeout(() => campusSearch(inp.value), 250); });
    if (H.CAMQ) campusSearch(H.CAMQ);
  }
  const bRowLite = (b, sub) => `<span class="row"><span class="ico bcode">${esc(b.c)}</span><span class="grow"><span class="lbl">${esc(b.n || b.c)}</span><span class="sub">${esc(sub)}</span></span></span>`;
  function camSelect(code, m) {
    const C = H.CAMPUS, b = C && C.by[code], box = document.getElementById('camsel'); if (!b || !box) return;
    H.CAMSEL = code;
    const libs = H.LIBS.filter((l) => bldOf(l.room) === code);
    box.innerHTML = `<section class="card selb"><button class="x" data-action="cam-unsel" aria-label="×">×</button>${bRow(b)}
      ${libs.map(libRow).join('')}
      <div class="btnrow">${b.pm ? `<a class="btn small" href="${esc(pmBuilding(code))}" target="_blank" rel="noopener">🗺️ ${t('cam.floors')}</a>` : ''}
      <a class="btn small" href="${esc(directions(b))}" target="_blank" rel="noopener">🧭 ${t('cam.route')}</a></div></section>`;
    if (m) m.setMarkers(campusMarkers(C, S.camArea || 'ZZ').map((x) => x.id === code ? Object.assign({}, x, { cls: x.cls + ' sel', big: true }) : x));
  }
  async function campusSearch(q) {
    const box = document.getElementById('camres'), C = H.CAMPUS; if (!box || !C) return;
    q = q.trim(); if (!q) { box.innerHTML = ''; return; }
    const seq = (H.CAMSEQ = (H.CAMSEQ || 0) + 1);
    const ql = q.toLowerCase(), Q = q.toUpperCase().replace(/\s+/g, ' ');
    const room = normRoom(q);
    // Edifici: codice esatto, poi codice che inizia così, poi nome / indirizzo / luogo.
    const score = (b) => b.c === Q ? 0 : b.c.startsWith(Q) ? 1 : (b.n + ' ' + b.a + ' ' + b.o).toLowerCase().includes(ql) ? 2 : 9;
    const bl = room && room.split(' ').length === 3 ? [] : C.buildings.map((b) => [score(b), b]).filter(([s]) => s < 9).sort((a, b) => a[0] - b[0] || a[1].c.localeCompare(b[1].c)).slice(0, 8).map(([, b]) => b);
    const libKw = /bibl|libr|lese|lern|stud|silent|ruhig|bücher|buch/i.test(q);
    const libName = (l) => ['it', 'de', 'en'].map((lg) => (H.STRINGS[lg]['lib.' + l.id] || '')).join(' ').toLowerCase();
    const libs = H.LIBS.filter((l) => libKw || libName(l).includes(ql) || ql.startsWith(l.id) || l.room.toLowerCase().startsWith(ql));
    const head = (txt) => `<h4>${txt}</h4>`;
    let html = '';
    if (room) html += head(t('cam.rooms')) + `<div id="camrooms">${roomRow(room, t('cam.openPm'))}</div>`;
    if (libs.length) html += head(t('cam.libs')) + libs.map(libRow).join('');
    if (bl.length) html += head(t('cam.buildings')) + bl.map((b) => bRow(b)).join('');
    if (!html) html = `<p class="muted small">${t('cam.none')}</p>`;
    box.innerHTML = html;
    if (room) {
      try {
        const list = await findRooms(room);
        const rb = document.getElementById('camrooms');
        if (seq !== H.CAMSEQ || !rb) return;
        rb.innerHTML = list.length ? list.map((u) => roomRow(u.NAME, roomType(u.USE_TYPE))).join('') : `<p class="muted small">${t('cam.noRoom', { r: esc(room) })}</p>${roomRow(room, t('cam.openPm'))}`;
      } catch (e) { /* offline: resta il link diretto */ }
    }
  }

  function viewBuilding(code) {
    const C = H.CAMPUS, b = C.by[code];
    if (!b) { layout(code, `<p class="card muted">${t('cam.unknown')}</p>`, { tab: 'more', back: '#/campus' }); return; }
    const libs = H.LIBS.filter((l) => bldOf(l.room) === code);
    const spaces = C.spaces.filter((s) => bldOf(s.r) === code && s.k === 'study');
    const fl = b.fl || [];
    layout(code, `
      <section class="card"><h3>${esc(b.n || code)}</h3><p class="muted">${esc(b.a)}, ${esc(b.z)} ${esc(b.o)}</p>
        <div id="bmap" class="mapbox small"></div>
        <div class="btnrow"><a class="btn small" href="${esc(directions(b))}" target="_blank" rel="noopener">🧭 ${t('cam.route')}</a>
        <a class="btn small" href="${esc(sitePlan(code))}" target="_blank" rel="noopener">📍 ${t('cam.siteplan')}</a></div></section>
      ${b.pm ? `<section class="card"><h3>🗺️ ${t('cam.floors')}</h3><p class="muted small">${t('cam.floorsHint')}</p>
        <a class="btn primary" href="${esc(pmBuilding(code))}" target="_blank" rel="noopener">${t('cam.openBuilding', { c: esc(code) })}</a>
        ${fl.length ? `<div class="chips">${fl.map((f) => `<a class="chip" href="${esc(pmFloor(code, f))}" target="_blank" rel="noopener">${esc(f)}</a>`).join('')}</div>` : ''}
        <form id="roomform" class="roomgo" onsubmit="return false">
          ${fl.length ? `<select name="fl">${fl.map((f) => `<option ${f === 'E' ? 'selected' : ''}>${esc(f)}</option>`).join('')}</select>` : ''}
          <input name="nr" inputmode="decimal" placeholder="${t('cam.roomNr')}" autocomplete="off">
          <button class="btn small" data-action="cam-room" data-b="${esc(code)}">${t('cam.find')}</button></form></section>` : ''}
      ${libs.length ? `<section class="card"><h3>📚 ${t('cam.libs')}</h3>${libs.map((l) => `${libRow(l).replace(/href="#\/campus\/[^"]*"/, `href="${esc(pmRoom(l.room))}" target="_blank" rel="noopener"`)}
        <p class="muted small">${libHours(l)} · ${t('lib.' + l.id + '.d')} <a href="${esc(l.url)}" target="_blank" rel="noopener">${t('cam.web')} ↗</a></p>`).join('')}</section>` : ''}
      ${spaces.length ? `<section class="card"><h3>🪑 ${t('cam.study')}</h3><p class="muted small">${t('cam.studyHint')}</p>${spaces.map((s) => roomRow(s.r, '', '🪑')).join('')}</section>` : ''}
      <section class="card">${b.isc ? `<p class="small">🛎️ ${t('cam.isc')}: <b>${esc(b.isc)}</b></p>` : ''}
        ${linkRow(t('cam.ethPage'), ethBuilding(code), 'ethz.ch', 'ℹ️')}</section>`, { tab: 'more', back: '#/campus' });
    H.map(document.getElementById('bmap'), { lat: b.lat, lon: b.lon, zoom: 17, markers: [{ id: code, lat: b.lat, lon: b.lon, label: esc(code), cls: 'sel', big: true }],
      onLocErr: () => alert(t('cam.locErr')) });
  }

  /* ---------- Link utili ---------- */
  function viewLinks() {
    const group = (g) => H.LINKS.filter((l) => l.group === g).map((l) => linkRow(t('link.' + l.id), l.url, t('link.' + l.id + '.d'))).join('');
    layout(t('links.title'), `<section class="card"><h3>${t('links.study')}</h3>${group('study')}</section>
      <section class="card"><h3>${t('links.campus')}</h3>${group('campus')}</section>`, { tab: 'more', back: '#/more' });
  }

  /* ---------- Guida ---------- */
  function viewGuide() {
    const g = H.GUIDE[H.lang] || H.GUIDE.it;
    const open = isIPad ? 'install-ipad' : isAndroid ? 'install-android' : isIPhone ? 'install-ios' : '';
    layout(g.title, `<p class="muted">${g.intro}</p>
      ${g.sections.map(([id, title, html], i) => `<details class="card guide" id="g-${id}" ${id === open && !isStandalone() ? 'open' : ''}>
        <summary>${id === 'faq' ? title : (i + 1) + '. ' + title.replace(/^\d+\.\s*/, '')}</summary><div class="gbody">${html}</div></details>`).join('')}`, { tab: 'more', back: '#/more' });
  }

  /* ---------- Impostazioni ---------- */
  function langSelect() {
    return `<select data-change="lang">${[['it', 'Italiano'], ['de', 'Deutsch'], ['en', 'English']].map(([k, n]) =>
      `<option value="${k}" ${H.lang === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  }
  function viewSettings() {
    layout(t('set.title'), `
      ${accountCard()}
      <section class="card"><label class="field">${t('set.lang')}${langSelect()}</label>
        <label class="field">${t('set.sem')}<select data-change="semester">${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${S.semesterNo === n ? 'selected' : ''}>${t('sem.n', { n })}</option>`).join('')}</select></label>
        ${nsCan() ? `<button class="btn" data-action="new-sem">${t('set.newSem')}</button>` : ''}<p class="muted small">${nsCan() ? t('ns.hint') : lecPeriod() ? t('ns.early', { d: dLong(lecPeriod()[1]) }) : ''}</p>
        ${archList().length ? `<a class="small" href="#/archive">${t('ar.title')} ›</a>` : ''}</section>
      <section class="card"><h3>${t('set.backup')}</h3><p class="muted small">${t('set.backupText')}</p>
        <button class="btn" data-action="export">⬆︎ ${t('set.export')}</button>
        <label class="btn ghost file">⬇︎ ${t('set.import')}<input type="file" accept="application/json,.json" data-change="import"></label></section>
      ${moodleCard()}
      ${pushCard()}
      <button class="btn ghost danger" data-action="reset">${t('set.reset')}</button>
      <p class="muted small center">${t('app.name')} · ${t('set.version', { v: VERSION })}<br>${t('app.by')}</p><p class="muted small center disc">${t('app.disc')}</p>`, { tab: 'more', back: '#/more' });
  }

  async function exportBackup() {
    const data = JSON.stringify(Object.assign({ app: 'mathehub', exported: new Date().toISOString() }, S), null, 1);
    const name = `mathehub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([data], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function importBackup(input) {
    const f = input.files && input.files[0]; if (!f) return;
    f.text().then((txt) => {
      const d = JSON.parse(txt);
      if (d.app !== 'mathehub' || typeof d.plan !== 'object') throw new Error('bad');
      delete d.app; delete d.exported;
      S = Object.assign(defaults(), d, { onboarded: true }); H.lang = S.lang; migrate(); save();
      alert(t('set.importOk')); location.hash = '#/courses'; render();
    }).catch(() => alert(t('set.importErr')));
  }

  /* ---------- Eventi ---------- */
  function formData(id) { const f = document.getElementById(id); return f ? Object.fromEntries(new FormData(f)) : {}; }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]'); if (!el) return;
    const a = el.dataset.action, id = el.dataset.id;
    e.preventDefault();
    switch (a) {
      case 'ob-sem': S.semesterNo = +el.dataset.n; pick = null; save(); render(); break;
      case 'pick-toggle': pick.has(id) ? pick.delete(id) : pick.add(id); render(); break;
      case 'pick-custom-add': {
        const d = formData('customform'); if (!d.title.trim()) return;
        const cid = 'c-' + uid();
        const k = H.CATALOG && H.CATALOG.courses ? H.CATALOG.courses.find((x) => x.title === d.title.trim() || x.number === d.number.trim()) : null;
        S.customCourses[cid] = { id: cid, title: d.title.trim(), number: d.number.trim() || (k ? k.number : ''), site: safeUrl(d.site.trim()), ects: k && k.ects ? k.ects : undefined };
        pick.add(cid); save(); render(); break;
      }
      case 'pick-finish': finishPick(); location.hash = el.dataset.next; loadIndex(); moodleSync(true); break;
      case 'course-remove': S.active = S.active.filter((x) => x !== id); save(); location.hash = '#/courses'; break;
      case 'link-add': {
        const d = formData('linkform');
        if (!d.label.trim() || !safeUrl(d.url.trim())) { document.querySelector('#linkform [name=url]').reportValidity(); return; }
        custom(id).links.push({ id: uid(), kind: d.kind, label: d.label.trim(), url: d.url.trim() }); save(); render(); break;
      }
      case 'link-del': custom(id).links = custom(id).links.filter((l) => l.id !== el.dataset.l); save(); render(); break;
      case 'item-add': { const L = el.dataset.list, s = custom(id)[L], last = s[s.length - 1];
        let due = ''; const d = last && parseD(last.due);
        if (d) { d.setDate(d.getDate() + 7); due = `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; }
        s.push({ id: uid(), name: t((L === 'quiz' ? 'quiz' : 'series') + '.name', { n: s.length + 1 }), due, status: 'todo', got: '', max: last ? last.max : '' }); save(); render(); break; }
      case 'item-del': custom(id)[el.dataset.list].splice(+el.dataset.i, 1); save(); render(); break;
      case 'item-status': { const L = el.dataset.list, arr = L === 'quiz' ? QST : ST, x = custom(id)[L][+el.dataset.i];
        x.status = arr[(arr.indexOf(x.status) + 1) % arr.length]; save(); keep(render); break; }
      case 'item-clear': if (confirm(t('series.clearConfirm'))) { custom(id)[el.dataset.list] = []; save(); render(); } break;
      case 'item-gen': {
        const L = el.dataset.list, d = formData('genform-' + L), first = parseD(d.first);
        if (!first) { document.querySelector(`#genform-${L} [name=first]`).reportValidity(); return; }
        const s = custom(id)[L], n0 = s.length, cnt = Math.min(20, Math.max(1, num(d.count) || 12));
        for (let k = 0; k < cnt; k++) {
          const x = new Date(first.getTime()); x.setDate(x.getDate() + 7 * k);
          s.push({ id: uid(), name: t((L === 'quiz' ? 'quiz' : 'series') + '.name', { n: n0 + k + 1 }), due: `${ymd(x)}T${pad(x.getHours())}:${pad(x.getMinutes())}`, status: 'todo', got: '', max: d.max || '' });
        }
        save(); render(); break;
      }
      case 'quiz-create': { const p = preset(id) || {}, q = custom(id).quiz;
        for (let k = 0; k < (p.quiz || 12); k++) q.push({ id: uid(), name: t('quiz.name', { n: k + 1 }), due: '', status: 'todo', got: '', max: p.quizMax ? String(p.quizMax) : '' });
        save(); keep(render); break; }
      case 'brule-reset': delete custom(id).bonus.rule; save(); keep(render); break;
      case 'slot-add': {
        const d = formData('slotform');
        if (!d.start || !d.end || d.end <= d.start) { document.querySelector('#slotform [name=end]').reportValidity(); return; }
        S.slots.push({ id: uid(), course: d.course, title: d.title.trim(), kind: d.kind, day: d.day, start: d.start, end: d.end, room: d.room.trim() });
        save(); render(); break;
      }
      case 'slot-del': S.slots = S.slots.filter((s) => s.id !== el.dataset.sid); save(); render(); break;
      case 'slots-clear-import': S.slots = S.slots.filter((s) => !s.imported); save(); render(); break;
      case 'cal-export': exportCalendar(false); break;
      case 'cal-export-all': exportCalendar(true); break;
      case 'pl-add': {
        const d = formData('plform'); if (!d.title.trim() || !num(d.ects)) return;
        const pid = 'x-' + uid();
        S.extraPlan.push({ id: pid, title: d.title.trim(), ects: num(d.ects), cat: d.cat, sem: +d.sem });
        S.plan[pid] = { planned: true, sem: +d.sem }; save(); render(); break;
      }
      case 'pl-del': S.extraPlan = S.extraPlan.filter((c) => c.id !== id); delete S.plan[id]; save(); render(); break;
      case 'sip-add': { const d = formData('sipform'); if (!d.title.trim() || !num(d.ects)) return;
        S.sip.push({ id: uid(), title: d.title.trim(), ects: num(d.ects), planned: true, done: false }); save(); render(); break; }
      case 'sip-del': S.sip = S.sip.filter((c) => c.id !== id); save(); render(); break;
      case 'new-sem': {
        if (!nsCan()) { alert(t('ns.early', { d: lecPeriod() ? dLong(lecPeriod()[1]) : '' })); return; }
        const nt = nextTerm(S.term), wantEven = /S$/.test(nt), back = (S.arch || {})[nt];
        let n = S.semesterNo + ((S.semesterNo % 2 === 0) === wantEven ? 0 : 1); if (n > 6) n = wantEven ? 6 : 5;
        if (!confirm(t(nsReady() ? 'ns.confirm' : 'ns.confirmEarly', { term: tName(nt), old: termLabel(), n: back ? back.semesterNo : n }))) return;
        switchTerm(nt, n); location.hash = back ? '#/courses' : '#/pick'; break;
      }
      case 'arch-open': {
        const sk = el.dataset.sk; if (!(S.arch || {})[sk] || !confirm(t('ar.openQ', { term: tName(sk), now: termLabel() }))) return;
        switchTerm(sk); location.hash = '#/courses'; break;
      }
      case 'arch-files': archFiles(el.dataset.sk, id); break;
      case 'arch-pend': S.pend = Object.assign({}, S.pend, { [el.dataset.sk + '/' + id]: !pendOf(el.dataset.sk, id) }); save(); keep(render); break;
      case 'arch-pass': { const pl = S.plan[id] || (S.plan[id] = {}); pl.done = !pl.done; if (pl.done) pl.planned = true; save(); keep(render); break; }
      case 'dl-view': S.dlView = el.dataset.v; save(); keep(render); break;
      case 'cal-f': S.calF = calF(); S.calF[el.dataset.k] = !S.calF[el.dataset.k]; save(); keep(render); break;
      case 'cal-move': { const [y, m] = (H.CALM || ymd(new Date()).slice(0, 7)).split('-').map(Number), d = new Date(y, m - 1 + +el.dataset.n, 1);
        H.CALM = ymd(d).slice(0, 7); H.CALD = null; keep(render); return; }
      case 'cal-today': H.CALM = null; H.CALD = null; keep(render); return;
      case 'cal-day': H.CALD = el.dataset.d; keep(render); return;
      case 'cam-area': S.camArea = el.dataset.a; H.CAMSEL = null; H.CAMVIEW = null; save(); keep(render); return;
      case 'cam-show': S.camShow = Object.assign({ b: true, lib: true, study: true }, S.camShow); S.camShow[el.dataset.k] = !S.camShow[el.dataset.k];
        save(); if (H.CAMMAP) H.CAMVIEW = Object.assign(H.CAMMAP.view(), { area: S.camArea || 'ZZ' }); keep(render); return;
      case 'cam-unsel': H.CAMSEL = null; { const b = document.getElementById('camsel'); if (b) b.innerHTML = ''; }
        if (H.CAMMAP && H.CAMPUS) H.CAMMAP.setMarkers(campusMarkers(H.CAMPUS, S.camArea || 'ZZ')); return;
      case 'cam-room': { const d = formData('roomform'), nr = (d.nr || '').trim().replace(/\s+/g, ''); if (!nr) return;
        window.open(pmRoom(`${el.dataset.b} ${d.fl ? d.fl + ' ' : ''}${nr}`), '_blank', 'noopener'); return; }
      case 'export': exportBackup(); break;
      case 'reset': if (confirm(t('set.resetConfirm'))) { localStorage.removeItem(KEY); caches.delete(OCACHE); H.OFF = {}; localStorage.removeItem(OKEY); MT = null; saveMT(); H.MD = {}; localStorage.removeItem(MDKEY); S = defaults(); H.lang = S.lang; location.hash = '#/welcome/1'; render(); } break;
      case 'mfile': openMFile(el.dataset.m, +el.dataset.k); break;
      case 'mshare': if (H.MBLOB) navigator.share({ files: [H.MBLOB.file] }).catch(() => {}); break;
      case 'sheet-close': { const d = document.getElementById('sheet'); if (d) d.hidden = true; break; }
      case 'moodle-connect': { const d = formData('moodleform'); if (!(d.token || '').trim()) return; el.disabled = true; el.textContent = '⏳'; moodleConnect(d.token); break; }
      case 'fsave': toggleSave(el.dataset.key); break;
      case 'fsave-all': saveCourse(id, courseFiles(id)); break;
      case 'ofile': openSaved(el.dataset.key); break;
      case 'odel': if (confirm(t('o.delOne', { t: (H.OFF[el.dataset.key] || {}).t || '' }))) delFiles([el.dataset.key]).then(() => render()); break;
      case 'odel-course': if (confirm(t('o.delCourseQ'))) delFiles(Object.keys(H.OFF).filter((k) => H.OFF[k].c === id)).then(() => render()); break;
      case 'odel-all': if (confirm(t('o.delAllQ'))) delFiles(Object.keys(H.OFF)).then(() => render()); break;
      case 'sopen': if (!openHit(el.dataset.key, +el.dataset.page || 0)) window.open(el.href, '_blank', 'noopener'); break;
      case 'ctab': (H.CTAB = H.CTAB || {})[id] = el.dataset.tab; history.replaceState(null, '', '#/course/' + encodeURIComponent(id)); render(); window.scrollTo(0, 0); return;
      case 'sfilter': (S.sf = S.sf || {})[id + '/' + el.dataset.list] = el.dataset.s; save(); keep(render); break;
      case 'ccol': (S.ccol = S.ccol || {})[id] = el.dataset.c; save(); keep(render); break;
      case 'group-edit': (H.GEDIT = H.GEDIT || {})[id] = true; render(); return;
      case 'group-cancel': if (H.GEDIT) delete H.GEDIT[id]; render(); return;
      case 'group-del': delete custom(id).group; if (H.GEDIT) delete H.GEDIT[id]; save(); keep(render); break;
      case 'group-save': {
        const d = formData('groupform');
        if (!d.from || !d.to || d.to <= d.from) { document.querySelector('#groupform [name=to]').reportValidity(); return; }
        custom(id).group = { day: d.day, from: d.from, to: d.to, room: d.room.trim(), ta: d.ta.trim(), link: safeUrl(d.link.trim()), manual: true };
        if (H.GEDIT) delete H.GEDIT[id]; save(); keep(render); break;
      }
      case 'moved-ok': localStorage.removeItem('mathehub.moved'); render(); break;
      case 'acc-create': accCreate(); break;
      case 'acc-login': accLogin(false); break;
      case 'acc-login-welcome': accLogin(true); break;
      case 'acc-sync': AC.dirty = AC.dirty || false; syncNow().then(() => keep(render)); keep(render); break;
      case 'acc-addkey': accAddPasskey(); break;
      case 'acc-code': accLogin(!!el.dataset.w, codeLogin); break;
      case 'acc-pwlogin': accLogin(!!el.dataset.w, pwLogin); break;
      case 'acc-pwnew': pwRegister(); break;
      case 'acc-pwset': pwSet(); break;
      case 'acc-pwdel': pwDel(); break;
      case 'acc-link': linkStart(); break;
      case 'acc-pkdel': if (confirm(t('acc.pkdelQ'))) api('/me/passkey-del', { id }).then(() => { H.ME = null; keep(render); }); break;
      case 'acc-logout': accLogout(); break;
      case 'acc-delete': accDelete(); break;
      case 'msg-send': sendMsg(el); break;
      case 'upd-req': sendUpdReq(el, id); break;
      case 'msg-reply': case 'msg-done': case 'msg-del': case 'msg-pushme': inboxAct(a, id, el); break;
      case 'push-on': pushOn(); break;
      case 'push-off': pushOff(); break;
      case 'push-test': pushTest(); break;
      case 'moodle-sync': moodleSync(true); break;
      case 'm-copyurl': navigator.clipboard.writeText(mLaunch()).then(() => { H.MCOPIED = true; keep(render); }, () => prompt(t('m.copyUrl'), mLaunch())); return;
      case 'moodle-paste': navigator.clipboard.readText().then((txt) => {
        const f = document.querySelector('#moodleform [name=token]'); if (f) f.value = txt || '';
        if (!(txt || '').trim()) { alert(t('m.pasteErr')); return; }
        el.disabled = true; el.textContent = '⏳'; moodleConnect(txt);
      }, () => alert(t('m.pasteErr'))); return;
      case 'moodle-off': if (confirm(t('m.offConfirm'))) { MT = null; saveMT(); H.MD = {}; localStorage.removeItem(MDKEY); H.MERR = ''; render(); } break;
      case 'dismiss-install': S.installDismissed = true; save(); render(); break;
      case 'pushc': { const pc = pushC(id); pc[el.dataset.k] = !pc[el.dataset.k]; S.pushC = Object.assign({}, S.pushC, { [id]: pc }); save(); keep(render); break; }
      case 'pushc-all': { const v = el.dataset.v === '1'; S.pushC = Object.assign({}, S.pushC, { [id]: { due: v, mat: v, ta: v, exam: v } }); save(); keep(render); break; }
      case 'wr-dismiss': S.wrSeen = Object.assign({}, S.wrSeen, { [S.term]: 1 }); save(); render(); break;
    }
  });

  document.addEventListener('change', (e) => {
    const el = e.target; const a = el.dataset.change; if (!a) return;
    const id = el.dataset.id, f = el.dataset.f;
    switch (a) {
      case 'lang': S.lang = H.lang = el.value; document.documentElement.lang = el.value; break;
      case 'semester': S.semesterNo = +el.value; break;
      case 'group-pick': { const g = ((idx(id) || {}).groups || [])[+el.value]; if (!g) return; custom(id).group = Object.assign({}, g); if (H.GEDIT) delete H.GEDIT[id]; break; }
      case 'import': importBackup(el); return;
      case 'bonus': custom(id).bonus[f] = el.type === 'checkbox' ? el.checked : el.value; break;
      case 'sitem': custom(id)[el.dataset.list || 'series'][+el.dataset.i][f] = el.value; break;
      case 'brule': { const r = bonusRule(id), b = custom(id).bonus;
        b.rule = { source: r.source, type: r.type, rate: r.rate, cap: r.cap, need: r.need, value: r.value, pct: r.pct, [f]: el.value }; break; }
      case 'arch-exam': { const cu = S.arch[el.dataset.sk].custom[id] || (S.arch[el.dataset.sk].custom[id] = {}); cu.exam = Object.assign(cu.exam || {}, { [f]: el.value });
        if (el.value) S.pend = Object.assign({}, S.pend, { [el.dataset.sk + '/' + id]: true }); break; }
      case 'exam': { const cu = custom(id); cu.exam = Object.assign(cu.exam || {}, { [f]: el.value }); break; }
      case 'push-pref': S.push = Object.assign(pushPrefs(), { [f]: el.type === 'checkbox' ? el.checked : el.value }); break;
      case 'moodle-course': custom(id).moodleId = el.value; save(); moodleSync(true); return;
      case 'auto-quiz': custom(id).autoQuiz = el.checked; if (el.checked) applyMoodle(id); break;
      case 'auto-series': custom(id).autoSeries = el.checked; if (el.checked) syncSeries(id); break;
      case 'rem-exam': S.remExam = el.value; break;
      case 'auto-lectures': S.autoLectures = el.checked; break;
      case 'show-admin': S.showAdmin = el.checked; break;
      case 'show-holidays': S.showHolidays = el.checked; break;
      case 'rem-series': S.remSeries = el.value; break;
      case 'rem-admin': S.remAdmin = el.value; break;
      case 'ics': {
        const file = el.files && el.files[0]; if (!file) return;
        file.text().then((txt) => {
          const slots = parseICS(txt);
          if (!slots.length) { alert(t('tt.importErr')); return; }
          S.slots = S.slots.filter((s) => !s.imported).concat(slots);
          S.autoLectures = false; save(); render(); alert(t('tt.importOk', { n: slots.length }));
        });
        return;
      }
      case 'pl-check': {
        const p = S.plan[id] || (S.plan[id] = {});
        p[f] = el.checked; if (f === 'done' && el.checked) p.planned = true; break;
      }
      case 'pl-sem': (S.plan[id] || (S.plan[id] = {})).sem = +el.value; break;
      case 'pl-filter': S.plannerFilter = el.value; break;
      case 'sip-check': { const c = S.sip.find((x) => x.id === id); c[f] = el.checked; if (f === 'done' && el.checked) c.planned = true; break; }
    }
    save();
    keep(render);
  });

  /* ---------- Router ---------- */
  // Le sezioni <details> aperte restano aperte quando la pagina si ridisegna.
  const OPEN = new Set();
  document.addEventListener('toggle', (e) => { const d = e.target; if (d.id) { if (d.open) OPEN.add(d.id); else OPEN.delete(d.id); } }, true);
  function keep(fn) { const y = window.scrollY; fn(); window.scrollTo(0, y); }
  function visitFromHash() { const [, r, a] = (location.hash || '').split('/'); const c = r === 'course' && a && decodeURIComponent(a.split('#')[0]); if (c && !inArch(c)) markVisit(c); }
  function render() {
    renderView();
    OPEN.forEach((k) => { const d = document.getElementById(k); if (d) d.open = true; });
  }
  function renderView() {
    document.documentElement.lang = H.lang;
    const [, route, arg] = (location.hash || '').split('/');
    if (!S.onboarded && route !== 'welcome' && route !== 'guide') { location.hash = '#/welcome/1'; return; }
    if (route !== 'wrapped') { const w = document.getElementById('wr'); if (w) { w.remove(); document.documentElement.classList.remove('wr-on'); } H.WRBACK = location.hash; }
    switch (route) {
      case 'wrapped': viewCourses(); return openWrapped();
      case 'welcome': return viewWelcome(arg);
      case 'course': { const cid = decodeURIComponent((arg || '').split('#')[0]), sk = inArch(cid); // un corso archiviato si apre nell'archivio
        if (sk) { location.replace(`#/archive/${sk}#ar-${cid}`); return; } return viewCourse(cid); }
      case 'pick': return viewPick();
      case 'planner': return viewPlanner();
      case 'timetable': return viewTimetable();
      case 'deadlines': return viewDeadlines();
      case 'more': return viewMore();
      case 'archive': { const [sk, an] = (arg || '').split('#'); viewArchive(sk); const d = an && document.getElementById(an); if (d && H.AOPEN !== location.hash) { d.open = true; } H.AOPEN = location.hash; return; }
      case 'links': return viewLinks();
      case 'campus': return viewCampus(decodeURIComponent(arg || ''));
      case 'guide': return viewGuide();
      case 'settings': return viewSettings();
      case 'search': return viewSearch();
      case 'offline': return viewOffline();
      case 'contact': return viewContact(decodeURIComponent(arg || ''));
      case 'inbox': return viewInbox();
      case 'login': return viewLogin();
      default: return viewCourses();
    }
  }
  window.addEventListener('hashchange', () => { visitFromHash(); render(); const a = location.hash.split('#')[2]; const el = a && document.getElementById(a); if (el) el.scrollIntoView(); else window.scrollTo(0, 0); });
  if (S.onboarded) wrapCount();
  if (S.active.map(syncSeries).some(Boolean)) save(); visitFromHash(); render();
  loadIndex(); moodleSync(); pushSync(false); syncNow(); loadMsgs();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { if (S.onboarded) wrapCount(); loadIndex(); moodleSync(); pushSync(false); syncNow(); loadMsgs(); }
    else if (AC && AC.dirty) { clearTimeout(H.syncT); syncNow({ keep: true }); } // l'app va in secondo piano: salva subito sull'account
  });
  // Tocco su una notifica: il service worker chiede di aprire la pagina giusta.
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && typeof e.data.go === 'string' && e.data.go.startsWith('#/')) location.hash = e.data.go; });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
