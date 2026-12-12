/* Mathe Hub – logica dell'app (senza dipendenze esterne). */
(function () {
  'use strict';
  const H = window.HUB, t = (k, v) => H.t(k, v);
  const VERSION = '0.2.0';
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
      slots: [], autoLectures: true, remSeries: '1d', remAdmin: '3d', showAdmin: true, showHolidays: false };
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
  function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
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
  const term = () => H.currentTerm();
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
      for (const s of custom(id).series) {
        const d = parseD(s.due);
        if (!d || d < now || s.status === 'submitted' || s.status === 'corrected') continue;
        out.push({ type: 'series', date: d, time: true, title: `${c.title} – ${s.name}`, course: id, s });
      }
    }
    if (opts.admin !== false) for (const a of H.ADMIN) {
      if (a.kind === 'holiday' && !opts.holidays) continue;
      const d = parseD(a.date), e = parseD(a.end || a.date);
      if (e < now) continue;
      out.push({ type: 'admin', date: d, end: a.end ? e : null, title: t('adm.' + a.id), a });
    }
    return out.sort((x, y) => x.date - y.date);
  }
  function dlRow(x) {
    const when = x.end ? `${fmtDate(x.date)} – ${fmtDate(x.end)}` : fmtDate(x.date, x.time);
    const rel = x.date >= startOfDay(new Date()) ? relDay(x.date) : '';
    const icon = x.type === 'series' ? '📝' : { exam: '🧑‍🎓', enrol: '🗂️', semester: '🏛️', holiday: '🌴' }[x.a.kind];
    const inner = `<span class="ico">${icon}</span><span class="grow"><span class="lbl">${esc(x.title)}</span>
      <span class="sub">${when}${rel ? ' · <b>' + rel + '</b>' : ''}</span></span>${x.type === 'series' ? `<span class="tag st-${x.s.status}">${t('st.' + x.s.status)}</span>` : ''}`;
    return x.type === 'series' ? `<a class="row" href="#/course/${x.course}">${inner}</a>` : `<div class="row ${x.a.important ? 'imp' : ''}">${inner}</div>`;
  }

  function linkRow(label, url, sub, icon) {
    if (!safeUrl(url)) return '';
    return `<a class="row link" href="${esc(url)}" target="_blank" rel="noopener">
      <span class="ico">${icon || '↗'}</span><span class="grow"><span class="lbl">${esc(label)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</span><span class="chev">›</span></a>`;
  }

  /* ---------- Corsi ---------- */
  const planById = (id) => H.PLAN.find((c) => c.id === id) || S.extraPlan.find((c) => c.id === id);
  function course(id) {
    const base = planById(id) || S.customCourses[id];
    if (!base) return null;
    const d = (H.DETAILS[term().semkez] || {})[id] || {};
    const cc = S.customCourses[id] || {};
    return Object.assign({ id, title: base.title, ects: base.ects, cat: base.cat }, d,
      cc.number ? { number: cc.number } : {}, cc.site ? { site: cc.site } : {});
  }
  function custom(id) {
    if (!S.custom[id]) S.custom[id] = { links: [], series: [], bonus: { info: '', threshold: '', none: false } };
    if (!S.custom[id].series) S.custom[id].series = [];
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

  /* ---------- Layout ---------- */
  const TABS = [['courses', '📚'], ['timetable', '🗓️'], ['deadlines', '⏰'], ['planner', '🎓'], ['more', '☰']];
  function layout(title, body, opts = {}) {
    document.title = title + ' · ' + t('app.name');
    const tab = opts.tab;
    document.getElementById('app').innerHTML = `
      <header class="top">${opts.back ? `<a class="back" href="${opts.back}">‹ ${t('common.back')}</a>` : '<span></span>'}
        <h1>${esc(title)}</h1><span></span></header>
      <main id="main" class="${opts.wide ? 'wide' : ''}">${body}</main>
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
          <input name="title" placeholder="${t('pick.customTitle')}" required>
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
    S.onboarded = true; pick = null; save();
  }

  /* ---------- I miei corsi ---------- */
  function viewCourses() {
    const list = S.active.map(course).filter(Boolean);
    const dayKey = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date().getDay()];
    const today = weekSlots().filter((x) => x.day === dayKey);
    const next = deadlines({ holidays: false }).filter((x) => x.date - new Date() < 8 * 864e5).slice(0, 5);
    const banner = (!isStandalone() && !S.installDismissed && (isIPhone || isIPad || isAndroid)) ?
      `<div class="card banner"><span>📲 ${t('install.banner')}</span><a href="#/guide">${t('install.how')}</a><button class="x" data-action="dismiss-install" aria-label="close">×</button></div>` : '';
    layout(t('courses.title'), `${banner}
      <p class="muted">${termLabel()} · ${t('sem.n', { n: S.semesterNo })}</p>
      ${['sat', 'sun'].includes(dayKey) ? '' : `<section class="card"><h3>${t('courses.today')} · ${t('day.' + dayKey)}</h3>
        ${today.length ? today.map(slotRow).join('') : `<p class="muted">${t('courses.noLectures')}</p>`}</section>`}
      ${next.length ? `<section class="card"><div class="rowhead"><h3>${t('dl.next')}</h3><a class="small" href="#/deadlines">${t('dl.all')} ›</a></div>${next.map(dlRow).join('')}</section>` : ''}
      ${list.length ? `<div class="cards">${list.map((c) => `<a class="card course" href="#/course/${c.id}">
          <span class="ctitle">${esc(c.title)}</span>
          <span class="meta">${c.number ? esc(c.number) + ' · ' : ''}${c.ects ? c.ects + ' ' + t('common.ects') : ''}${c.block ? ' · ' + t('c.block', { n: c.block }) : ''}</span>
          ${c.lecturers ? `<span class="meta">${esc(c.lecturers)}</span>` : ''}</a>`).join('')}</div>`
        : `<p class="card muted">${t('courses.empty')}</p>`}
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
    const cu = custom(id), b = cu.bonus;
    const mine = (kind) => cu.links.filter((l) => l.kind === kind).map((l) => linkRow(l.label, l.url, '', '★')).join('');
    const days = (c.schedule || []).map(([d, a, z, r]) => `${t('day.' + d)} ${a}–${z} · ${esc(r)}`).join('<br>');
    const isDmath = c.number && c.number.startsWith('401');

    // Serie (checklist) e bonus calcolato dai punti delle serie
    const series = cu.series;
    const counted = series.filter((x) => String(x.got).trim() !== '' && num(x.max) > 0);
    const got = counted.reduce((s, x) => s + num(x.got), 0), max = counted.reduce((s, x) => s + num(x.max), 0);
    const pct = max ? (got / max) * 100 : 0, thr = num(b.threshold);
    const seriesBody = `
      ${series.length ? `<p class="muted small">${t('series.hint')}</p>` + series.map((x, i) => `<div class="srow">
          <button class="stbtn st-${x.status}" data-action="series-status" data-id="${id}" data-i="${i}">${t('st.' + x.status)}</button>
          <input class="sname" value="${esc(x.name)}" data-change="sitem" data-id="${id}" data-i="${i}" data-f="name" aria-label="name">
          <button class="x" data-action="series-del" data-id="${id}" data-i="${i}" aria-label="${t('common.delete')}">×</button>
          <input type="datetime-local" value="${esc(x.due)}" data-change="sitem" data-id="${id}" data-i="${i}" data-f="due" aria-label="${t('series.due')}">
          <span class="pts"><input type="number" inputmode="decimal" placeholder="${t('series.points')}" value="${esc(x.got)}" data-change="sitem" data-id="${id}" data-i="${i}" data-f="got" aria-label="${t('c.bonusGot')}">/<input type="number" inputmode="decimal" placeholder="max" value="${esc(x.max)}" data-change="sitem" data-id="${id}" data-i="${i}" data-f="max" aria-label="${t('c.bonusMax')}"></span>
        </div>`).join('') : `<p class="muted small">${t('series.empty')}</p>`}
      <button class="btn small" data-action="series-add" data-id="${id}">+ ${t('series.add')}</button>
      <details class="gen"><summary>⚡ ${t('series.gen')}</summary>
        <form id="genform" class="stack" onsubmit="return false">
          <label class="field">${t('series.genFirst')}<input type="datetime-local" name="first" required></label>
          <div class="two2"><label class="field">${t('series.genCount')}<input type="number" name="count" value="12" min="1" max="20"></label>
          <label class="field">${t('series.genMax')}<input type="number" name="max" inputmode="decimal"></label></div>
          <button class="btn" data-action="series-gen" data-id="${id}">${t('series.genGo')}</button></form></details>
      ${series.length > 1 ? `<button class="btn ghost danger small" data-action="series-clear" data-id="${id}">${t('series.clear')}</button>` : ''}
      ${linkRow(t('c.seriesSite'), c.site || c.moodle, '', '🌐')}`;
    const bonusBody = b.none ? '' : `
      <label class="field">${t('c.bonusInfo')}<textarea data-change="bonus" data-id="${id}" data-f="info" rows="2" placeholder="${t('c.bonusInfoPh')}">${esc(b.info)}</textarea></label>
      <label class="field inline">${t('c.bonusThreshold')}<input type="number" inputmode="decimal" min="0" max="100" value="${esc(b.threshold)}" data-change="bonus" data-id="${id}" data-f="threshold"></label>
      <p class="muted small">${t('c.bonusFromSeries')}</p>
      ${counted.length ? `<div class="progress"><div style="width:${Math.min(100, pct)}%" class="${thr && pct >= thr ? 'ok' : ''}"></div>${thr ? `<i style="left:${Math.min(100, thr)}%"></i>` : ''}</div>
        <p><b>${t('c.bonusTotal', { got: fmt(got), max: fmt(max), pct: fmt(pct) })}</b><br>
        ${thr ? (pct >= thr ? t('c.bonusReached') : t('c.bonusMissing', { n: fmt(Math.max(0, thr / 100 * max - got)) })) : ''}</p>` : ''}`;

    const kinds = ['polyDoc', 'polyTA', 'exams', 'material', 'submit', 'other'];
    layout(c.title, `
      <section class="card"><h3>${t('c.info')}</h3>
        <dl class="kv">${c.number ? `<dt>${t('c.number')}</dt><dd>${esc(c.number)}</dd>` : ''}
          ${c.ects ? `<dt>${t('common.ects')}</dt><dd>${c.ects}</dd>` : ''}
          ${c.lecturers ? `<dt>${t('c.lecturers')}</dt><dd>${esc(c.lecturers)}</dd>` : ''}
          ${c.block ? `<dt></dt><dd>${t('c.block', { n: c.block })}</dd>` : ''}
          ${days ? `<dt>${t('c.schedule')}</dt><dd>${days}</dd>` : ''}</dl>
        ${linkRow(c.vvzId ? t('c.vvz') : t('c.vvzSearch'), vvzUrl(c), 'vvz.ethz.ch', 'ℹ️')}</section>
      <section class="card"><h3>${t('c.material')}</h3>
        ${linkRow(t('c.site'), c.site, c.site && new URL(c.site).host, '🌐')}
        ${linkRow(t('c.moodle'), c.moodle, 'moodle', '🎓')}${mine('material')}</section>
      <section class="card" id="series"><h3>${t('series.title')}</h3>${seriesBody}</section>
      <section class="card"><h3>${t('c.submit')}</h3>
        ${linkRow(t('c.samup'), c.submit || (isDmath ? 'https://sam-up.math.ethz.ch' : ''), 'sam-up.math.ethz.ch', '📤')}
        ${linkRow(t('c.moodleSubmit'), c.moodle, '', '📤')}${mine('submit')}</section>
      <section class="card"><h3>${t('c.bonus')}</h3>
        <label class="check"><input type="checkbox" ${b.none ? 'checked' : ''} data-change="bonus" data-id="${id}" data-f="none"> ${t('c.bonusNone')}</label>
        ${bonusBody}</section>
      <section class="card"><h3>${t('c.polybox')}</h3>${mine('polyDoc')}${mine('polyTA')}
        ${cu.links.some((l) => l.kind.startsWith('poly')) ? '' : `<p class="muted small">${t('c.polyboxHint')}</p>`}</section>
      <section class="card"><h3>${t('c.exams')}</h3>${mine('exams')}
        ${linkRow(t('c.vmpExams'), 'https://vmp.ethz.ch', 'vmp.ethz.ch', '🗂️')}
        ${cu.links.some((l) => l.kind === 'exams') ? '' : `<p class="muted small">${t('c.examsHint')}</p>`}</section>
      <section class="card"><h3>${t('c.video')}</h3>${linkRow(t('c.videoLink'), videoUrl(c) || 'https://video.ethz.ch/lectures.html', 'video.ethz.ch', '🎬')}</section>
      <section class="card"><h3>${t('c.myLinks')}</h3>
        ${cu.links.map((l) => `<div class="row"><span class="tag">${t('kind.' + l.kind)}</span><a class="grow" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>
          <button class="x" data-action="link-del" data-id="${id}" data-l="${l.id}" aria-label="${t('common.delete')}">×</button></div>`).join('')}
        <details><summary>+ ${t('c.addLink')}</summary>
          <form id="linkform" class="stack" onsubmit="return false">
            <label class="field">${t('c.linkKind')}<select name="kind">${kinds.map((k) => `<option value="${k}">${t('kind.' + k)}</option>`).join('')}</select></label>
            <input name="label" placeholder="${t('c.linkLabel')}" required>
            <input name="url" type="url" inputmode="url" placeholder="${t('c.linkUrl')}" required>
            <button class="btn" data-action="link-add" data-id="${id}">${t('common.save')}</button></form></details></section>
      <button class="btn ghost danger" data-action="course-remove" data-id="${id}">${t('c.removeCourse')}</button>`,
    { back: '#/courses', tab: 'courses' });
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

  function viewPlanner() {
    const r = calc(), rows = [];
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
            <span class="grow">${esc(c.title)} <span class="tag">${c.ects}</span>${c.extra ? ` <button class="x" data-action="pl-del" data-id="${c.id}" aria-label="${t('common.delete')}">×</button>` : ''}</span>${semSel(c)}</div>`).join('')}</div>`).join('')}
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
    S.slots.forEach((s) => { const c = s.course ? course(s.course) : null; out.push(Object.assign({}, s, { title: s.title || (c ? c.title : '') })); });
    return out.sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.start.localeCompare(b.start));
  }
  function slotRow(x, del) {
    const now = new Date(), hm = pad(now.getHours()) + ':' + pad(now.getMinutes());
    const live = x.day === dayKeyOf(now) && x.start <= hm && hm < x.end;
    const inner = `<b>${esc(x.start)}–${esc(x.end)}</b><span class="grow">${esc(x.title)} <span class="muted small">· ${t('tt.kind.' + (x.kind || 'other'))}</span>${live ? ` <span class="tag live">${t('tt.now')}</span>` : ''}</span>
      ${x.room ? `<span class="tag">${esc(x.room)}</span>` : ''}${del && !x.auto ? `<button class="x" data-action="slot-del" data-sid="${x.id}" aria-label="${t('common.delete')}">×</button>` : ''}`;
    return x.course ? `<a class="lesson" href="#/course/${x.course}">${inner}</a>` : `<div class="lesson">${inner}</div>`;
  }
  function viewTimetable() {
    const slots = weekSlots(), today = dayKeyOf(new Date());
    const timeSel = (name, def) => `<input type="time" name="${name}" value="${def}" step="900" required>`;
    const imported = S.slots.filter((s) => s.imported).length;
    layout(t('tt.title'), `
      ${DAYS.map((d) => { const list = slots.filter((s) => s.day === d); return `<section class="card ${d === today ? 'today' : ''}">
        <h3>${t('day.' + d)}</h3>${list.length ? list.map((x) => slotRow(x, true)).join('') : '<p class="muted small">—</p>'}</section>`; }).join('')}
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
  const REM_SERIES = ['none', '1h', '3h', '1d', '2d'], REM_ADMIN = ['none', '1d', '3d', '1w'];
  function viewDeadlines() {
    const list = deadlines({ admin: S.showAdmin, holidays: S.showHolidays });
    const months = [];
    list.forEach((x) => {
      const k = x.date.toLocaleDateString(LOCALE(), { month: 'long', year: 'numeric' });
      if (!months.length || months[months.length - 1][0] !== k) months.push([k, []]);
      months[months.length - 1][1].push(x);
    });
    const fresh = icsItems().filter((x) => !(S.calDone || []).includes(x.uid)).length;
    layout(t('dl.title'), `
      <div class="card">
        <label class="check"><input type="checkbox" ${S.showAdmin ? 'checked' : ''} data-change="show-admin"> ${t('dl.showAdmin')}</label>
        ${S.showAdmin ? `<label class="check"><input type="checkbox" ${S.showHolidays ? 'checked' : ''} data-change="show-holidays"> ${t('dl.showHolidays')}</label>` : ''}</div>
      ${months.length ? months.map(([m, xs]) => `<section class="card"><h3 class="cap">${esc(m)}</h3>${xs.map(dlRow).join('')}</section>`).join('') : `<p class="card muted">${t('dl.empty')}</p>`}
      <section class="card"><h3>🔔 ${t('dl.cal')}</h3><p class="muted small">${t('dl.calText')}</p>
        <label class="field">${t('dl.remSeries')}<select data-change="rem-series">${REM_SERIES.map((k) => `<option value="${k}" ${S.remSeries === k ? 'selected' : ''}>${t('rem.' + k)}</option>`).join('')}</select></label>
        <label class="field">${t('dl.remAdmin')}<select data-change="rem-admin">${REM_ADMIN.map((k) => `<option value="${k}" ${S.remAdmin === k ? 'selected' : ''}>${t('rem.' + k)}</option>`).join('')}</select></label>
        <button class="btn primary" data-action="cal-export" ${fresh ? '' : 'disabled'}>📅 ${t('dl.calGo')} (${fresh})</button>
        ${(S.calDone || []).length ? `<button class="btn ghost small" data-action="cal-export-all">${t('dl.calAll')}</button>` : ''}</section>
      ${linkRow(t('dl.source'), H.ADMIN_SOURCE, 'ethz.ch', '🏛️')}`, { tab: 'deadlines' });
  }

  /* Calendario .ics con promemoria (VALARM). */
  function icsItems() {
    return deadlines({ admin: S.showAdmin, holidays: S.showHolidays }).map((x) => Object.assign(x, {
      uid: x.type === 'series' ? `mh-${x.course}-${x.s.id}-${x.s.due}@mathehub` : `mh-adm-${x.a.id}@mathehub` }));
  }
  function icsText(items) {
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mathe Hub//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const e = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const loc = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    // Per le date ETH (giornata intera) l'avviso arriva alle 9:00 del giorno scelto.
    const trig = { series: { '1h': '-PT1H', '3h': '-PT3H', '1d': '-P1D', '2d': '-P2D' }, admin: { '1d': '-PT15H', '3d': '-P2DT15H', '1w': '-P6DT15H' } };
    const alarm = (kind, code, title) => trig[kind][code] ? ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(title), 'TRIGGER:' + trig[kind][code], 'END:VALARM'] : [];
    for (const x of items) {
      L.push('BEGIN:VEVENT', 'UID:' + x.uid, 'DTSTAMP:' + stamp);
      if (x.type === 'series') {
        L.push('DTSTART;TZID=Europe/Zurich:' + loc(x.date), 'DTEND;TZID=Europe/Zurich:' + loc(new Date(x.date.getTime() + 15 * 60000)),
          'SUMMARY:' + e('📝 ' + x.title), ...alarm('series', S.remSeries, x.title));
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
      <a class="row" href="#/links"><span class="ico">🔗</span><span class="grow lbl">${t('links.title')}</span><span class="chev">›</span></a>
      <a class="row" href="#/guide"><span class="ico">❓</span><span class="grow lbl">${t('nav.guide')}</span><span class="chev">›</span></a>
      <a class="row" href="#/settings"><span class="ico">⚙️</span><span class="grow lbl">${t('set.title')}</span><span class="chev">›</span></a></section>
      <p class="muted small center">${t('app.name')} · ${t('set.version', { v: VERSION })}</p>`, { tab: 'more' });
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
      <section class="card"><label class="field">${t('set.lang')}${langSelect()}</label>
        <label class="field">${t('set.sem')}<select data-change="semester">${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${S.semesterNo === n ? 'selected' : ''}>${t('sem.n', { n })}</option>`).join('')}</select></label>
        <button class="btn" data-action="new-sem">${t('set.newSem')}</button></section>
      <section class="card"><h3>${t('set.backup')}</h3><p class="muted small">${t('set.backupText')}</p>
        <button class="btn" data-action="export">⬆︎ ${t('set.export')}</button>
        <label class="btn ghost file">⬇︎ ${t('set.import')}<input type="file" accept="application/json,.json" data-change="import"></label></section>
      <button class="btn ghost danger" data-action="reset">${t('set.reset')}</button>
      <p class="muted small center">${t('app.name')} · ${t('set.version', { v: VERSION })}</p>`, { tab: 'more', back: '#/more' });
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
        S.customCourses[cid] = { id: cid, title: d.title.trim(), number: d.number.trim(), site: safeUrl(d.site.trim()) };
        pick.add(cid); save(); render(); break;
      }
      case 'pick-finish': finishPick(); location.hash = el.dataset.next; break;
      case 'course-remove': S.active = S.active.filter((x) => x !== id); save(); location.hash = '#/courses'; break;
      case 'link-add': {
        const d = formData('linkform');
        if (!d.label.trim() || !safeUrl(d.url.trim())) { document.querySelector('#linkform [name=url]').reportValidity(); return; }
        custom(id).links.push({ id: uid(), kind: d.kind, label: d.label.trim(), url: d.url.trim() }); save(); render(); break;
      }
      case 'link-del': custom(id).links = custom(id).links.filter((l) => l.id !== el.dataset.l); save(); render(); break;
      case 'series-add': { const s = custom(id).series, last = s[s.length - 1];
        let due = ''; const d = last && parseD(last.due);
        if (d) { d.setDate(d.getDate() + 7); due = `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; }
        s.push({ id: uid(), name: t('series.name', { n: s.length + 1 }), due, status: 'todo', got: '', max: last ? last.max : '' }); save(); render(); break; }
      case 'series-del': custom(id).series.splice(+el.dataset.i, 1); save(); render(); break;
      case 'series-status': { const x = custom(id).series[+el.dataset.i]; x.status = ST[(ST.indexOf(x.status) + 1) % ST.length]; save(); render(); break; }
      case 'series-clear': if (confirm(t('series.clearConfirm'))) { custom(id).series = []; save(); render(); } break;
      case 'series-gen': {
        const d = formData('genform'), first = parseD(d.first);
        if (!first) { document.querySelector('#genform [name=first]').reportValidity(); return; }
        const s = custom(id).series, n0 = s.length, cnt = Math.min(20, Math.max(1, num(d.count) || 12));
        for (let k = 0; k < cnt; k++) {
          const x = new Date(first.getTime()); x.setDate(x.getDate() + 7 * k);
          s.push({ id: uid(), name: t('series.name', { n: n0 + k + 1 }), due: `${ymd(x)}T${pad(x.getHours())}:${pad(x.getMinutes())}`, status: 'todo', got: '', max: d.max || '' });
        }
        save(); render(); break;
      }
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
      case 'new-sem': S.active = []; pick = null; save(); location.hash = '#/pick'; break;
      case 'export': exportBackup(); break;
      case 'reset': if (confirm(t('set.resetConfirm'))) { localStorage.removeItem(KEY); S = defaults(); H.lang = S.lang; location.hash = '#/welcome/1'; render(); } break;
      case 'dismiss-install': S.installDismissed = true; save(); render(); break;
    }
  });

  document.addEventListener('change', (e) => {
    const el = e.target; const a = el.dataset.change; if (!a) return;
    const id = el.dataset.id, f = el.dataset.f;
    switch (a) {
      case 'lang': S.lang = H.lang = el.value; document.documentElement.lang = el.value; break;
      case 'semester': S.semesterNo = +el.value; break;
      case 'import': importBackup(el); return;
      case 'bonus': custom(id).bonus[f] = el.type === 'checkbox' ? el.checked : el.value; break;
      case 'sitem': custom(id).series[+el.dataset.i][f] = el.value; break;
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
    const y = window.scrollY; render(); window.scrollTo(0, y);
  });

  /* ---------- Router ---------- */
  function render() {
    document.documentElement.lang = H.lang;
    const [, route, arg] = (location.hash || '').split('/');
    if (!S.onboarded && route !== 'welcome' && route !== 'guide') { location.hash = '#/welcome/1'; return; }
    switch (route) {
      case 'welcome': return viewWelcome(arg);
      case 'course': return viewCourse(decodeURIComponent(arg || ''));
      case 'pick': return viewPick();
      case 'planner': return viewPlanner();
      case 'timetable': return viewTimetable();
      case 'deadlines': return viewDeadlines();
      case 'more': return viewMore();
      case 'links': return viewLinks();
      case 'guide': return viewGuide();
      case 'settings': return viewSettings();
      default: return viewCourses();
    }
  }
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
  render();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
