/* Mathe Hub – logica dell'app (senza dipendenze esterne). */
(function () {
  'use strict';
  const H = window.HUB, t = (k, v) => H.t(k, v);
  const VERSION = '0.1.0';
  const KEY = 'mathehub.v1';
  const $main = () => document.getElementById('main');

  /* ---------- Stato salvato sul dispositivo ---------- */
  function guessLang() {
    const l = (navigator.language || 'it').slice(0, 2);
    return ['it', 'de', 'en'].includes(l) ? l : 'en';
  }
  function defaults() {
    return { v: 1, lang: guessLang(), onboarded: false, semesterNo: 1, active: [], plan: {}, extraPlan: [],
      sip: [], custom: {}, customCourses: {}, plannerFilter: 'all', installDismissed: false };
  }
  let S;
  try { S = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = defaults(); }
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
    if (!S.custom[id]) S.custom[id] = { links: [], bonus: { info: '', threshold: '', none: false, items: [] } };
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
  const TABS = [['courses', '📚'], ['planner', '🎓'], ['links', '🔗'], ['guide', '❓'], ['settings', '⚙️']];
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
    const today = [];
    list.forEach((c) => (c.schedule || []).forEach(([d, a, b, room]) => { if (d === dayKey) today.push({ c, a, b, room }); }));
    today.sort((x, y) => x.a.localeCompare(y.a));
    const banner = (!isStandalone() && !S.installDismissed && (isIPhone || isIPad || isAndroid)) ?
      `<div class="card banner"><span>📲 ${t('install.banner')}</span><a href="#/guide">${t('install.how')}</a><button class="x" data-action="dismiss-install" aria-label="close">×</button></div>` : '';
    layout(t('courses.title'), `${banner}
      <p class="muted">${termLabel()} · ${t('sem.n', { n: S.semesterNo })}</p>
      ${['sat', 'sun'].includes(dayKey) ? '' : `<section class="card"><h3>${t('courses.today')} · ${t('day.' + dayKey)}</h3>
        ${today.length ? today.map((x) => `<a class="lesson" href="#/course/${x.c.id}"><b>${x.a}–${x.b}</b><span>${esc(x.c.title)}</span><span class="tag">${esc(x.room)}</span></a>`).join('') : `<p class="muted">${t('courses.noLectures')}</p>`}</section>`}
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

    // Bonus
    const got = b.items.reduce((s, x) => s + num(x.got), 0), max = b.items.reduce((s, x) => s + num(x.max), 0);
    const pct = max ? (got / max) * 100 : 0, thr = num(b.threshold);
    const bonusBody = b.none ? '' : `
      <label class="field">${t('c.bonusInfo')}<textarea data-change="bonus" data-id="${id}" data-f="info" rows="2" placeholder="${t('c.bonusInfoPh')}">${esc(b.info)}</textarea></label>
      <label class="field inline">${t('c.bonusThreshold')}<input type="number" inputmode="decimal" min="0" max="100" value="${esc(b.threshold)}" data-change="bonus" data-id="${id}" data-f="threshold"></label>
      ${b.items.length ? `<table class="tbl"><thead><tr><th>${t('c.bonusSeries')}</th><th>${t('c.bonusGot')}</th><th>${t('c.bonusMax')}</th><th></th></tr></thead><tbody>
        ${b.items.map((x, i) => `<tr><td><input value="${esc(x.name)}" data-change="bitem" data-id="${id}" data-i="${i}" data-f="name"></td>
          <td><input type="number" inputmode="decimal" value="${esc(x.got)}" data-change="bitem" data-id="${id}" data-i="${i}" data-f="got"></td>
          <td><input type="number" inputmode="decimal" value="${esc(x.max)}" data-change="bitem" data-id="${id}" data-i="${i}" data-f="max"></td>
          <td><button class="x" data-action="bonus-del" data-id="${id}" data-i="${i}" aria-label="${t('common.delete')}">×</button></td></tr>`).join('')}
        </tbody></table>
        <div class="progress"><div style="width:${Math.min(100, pct)}%" class="${thr && pct >= thr ? 'ok' : ''}"></div>${thr ? `<i style="left:${Math.min(100, thr)}%"></i>` : ''}</div>
        <p><b>${t('c.bonusTotal', { got: fmt(got), max: fmt(max), pct: fmt(pct) })}</b><br>
        ${thr ? (pct >= thr ? t('c.bonusReached') : t('c.bonusMissing', { n: fmt(Math.max(0, thr / 100 * max - got)) })) : ''}</p>` : ''}
      <button class="btn small" data-action="bonus-add" data-id="${id}">+ ${t('c.bonusAdd')}</button>`;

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
      <section class="card"><h3>${t('c.series')}</h3><p class="muted small">${t('c.seriesHint')}</p>
        ${linkRow(t('c.site'), c.site, '', '📝')}</section>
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

  /* ---------- Link utili ---------- */
  function viewLinks() {
    const group = (g) => H.LINKS.filter((l) => l.group === g).map((l) => linkRow(t('link.' + l.id), l.url, t('link.' + l.id + '.d'))).join('');
    layout(t('links.title'), `<section class="card"><h3>${t('links.study')}</h3>${group('study')}</section>
      <section class="card"><h3>${t('links.campus')}</h3>${group('campus')}</section>`, { tab: 'links' });
  }

  /* ---------- Guida ---------- */
  function viewGuide() {
    const g = H.GUIDE[H.lang] || H.GUIDE.it;
    const open = isIPad ? 'install-ipad' : isAndroid ? 'install-android' : isIPhone ? 'install-ios' : '';
    layout(g.title, `<p class="muted">${g.intro}</p>
      ${g.sections.map(([id, title, html]) => `<details class="card guide" id="g-${id}" ${id === open && !isStandalone() ? 'open' : ''}>
        <summary>${title}</summary><div class="gbody">${html}</div></details>`).join('')}`, { tab: 'guide' });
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
      <p class="muted small center">${t('app.name')} · ${t('set.version', { v: VERSION })}</p>`, { tab: 'settings' });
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
      S = Object.assign(defaults(), d, { onboarded: true }); H.lang = S.lang; save();
      alert(t('set.importOk')); location.hash = '#/courses'; render();
    }).catch(() => alert(t('set.importErr')));
  }

  /* ---------- Eventi ---------- */
  function formData(id) { const f = document.getElementById(id); return f ? Object.fromEntries(new FormData(f)) : {}; }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]'); if (!el) return;
    const a = el.dataset.action, id = el.dataset.id;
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
      case 'bonus-add': { const b = custom(id).bonus; b.items.push({ name: String(b.items.length + 1), got: '', max: '' }); save(); render(); break; }
      case 'bonus-del': custom(id).bonus.items.splice(+el.dataset.i, 1); save(); render(); break;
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
      case 'bitem': custom(id).bonus.items[+el.dataset.i][f] = el.value; break;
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
