/* Tour guidato (evidenzia i veri pulsanti dell'app, passo per passo) e mini-video della Guida
   (schermate vere dell'app che scorrono, con un cerchio dove si tocca). */
(function () {
  const H = window.HUB;
  const L = () => (['it', 'de', 'en'].includes(H.lang) ? H.lang : 'it');
  const state = () => { try { return JSON.parse(localStorage.getItem('mathehub.v1') || '{}'); } catch (e) { return {}; } };
  const firstCourse = () => (state().active || [])[0];
  const TXT = {
    it: { next: 'Avanti', back: 'Indietro', skip: 'Chiudi', done: 'Fatto', of: '{a} di {n}', offer: 'Vuoi un giro guidato di un minuto? Ti mostro dove si configura tutto.', start: 'Inizia il giro', later: 'Più tardi' },
    de: { next: 'Weiter', back: 'Zurück', skip: 'Schliessen', done: 'Fertig', of: '{a} von {n}', offer: 'Kurze Tour von einer Minute? Ich zeige dir, wo du alles einrichtest.', start: 'Tour starten', later: 'Später' },
    en: { next: 'Next', back: 'Back', skip: 'Close', done: 'Done', of: '{a} of {n}', offer: 'Want a one-minute guided tour? I\'ll show you where everything is set up.', start: 'Start the tour', later: 'Later' },
  };
  // Passi: pagina, elemento da evidenziare, eventuale clic per prepararlo, testo nelle tre lingue.
  const STEPS = [
    { go: '#/courses', sel: '.card.course', t: {
      it: ['I tuoi corsi', 'Ogni corso ha il suo colore e la sua sigla. Tocca un corso per aprirne la pagina; «Modifica i corsi» in fondo aggiunge o toglie corsi.'],
      de: ['Deine Kurse', 'Jeder Kurs hat seine Farbe und sein Kürzel. Tippe auf einen Kurs, um seine Seite zu öffnen; «Kurse bearbeiten» unten fügt Kurse hinzu oder entfernt sie.'],
      en: ['Your courses', 'Each course has its own colour and initials. Tap a course to open its page; «Edit courses» at the bottom adds or removes courses.'] } },
    { go: () => '#/course/' + firstCourse(), sel: '.seg', click: '[data-tab=ov]', t: {
      it: ['Quattro schede', 'Panoramica (orari, la tua Übungsstunde, esame), Serie (stato, consegne, bonus), Materiale (file e cose salvate) e Link.'],
      de: ['Vier Reiter', 'Übersicht (Zeiten, deine Übungsstunde, Prüfung), Serien (Status, Abgaben, Bonus), Material (Dateien) und Links.'],
      en: ['Four tabs', 'Overview (times, your exercise class, exam), Series (status, hand-ins, bonus), Material (files) and Links.'] } },
    { go: () => '#/course/' + firstCourse(), sel: '#group', click: '[data-tab=ov]', t: {
      it: ['La tua Übungsstunde', 'Scegli il gruppo dalla lista (o inseriscilo a mano): compare nell\'orario con aula e ora, e il materiale del tuo TA va in cima.'],
      de: ['Deine Übungsstunde', 'Wähle die Gruppe aus der Liste (oder trage sie ein): Sie erscheint im Stundenplan mit Raum und Zeit, das Material deiner TA kommt nach oben.'],
      en: ['Your exercise class', 'Pick the group from the list (or enter it): it shows in the timetable with room and time, and your TA\'s material goes to the top.'] } },
    { go: () => '#/course/' + firstCourse(), sel: '#series', click: '[data-tab=ser]', t: {
      it: ['Le serie', 'Tocca lo stato di una serie per farlo avanzare (da fare → svolta → consegnata → corretta). I filtri in alto mostrano solo quelle che ti interessano.'],
      de: ['Die Serien', 'Tippe auf den Status einer Serie, um ihn weiterzuschalten (offen → gelöst → abgegeben → korrigiert). Die Filter oben zeigen nur die gewünschten.'],
      en: ['The series', 'Tap a series\' status to move it on (to do → done → handed in → corrected). The filters at the top show only the ones you want.'] } },
    { go: '#/timetable', sel: 'main .card', t: {
      it: ['Orario', 'Lezioni dal VVZ e la tua Übungsstunde, giorno per giorno, con l\'aula. Da qui puoi anche aggiungere altre ore o importare l\'orario di myStudies.'],
      de: ['Stundenplan', 'Vorlesungen aus dem VVZ und deine Übungsstunde, Tag für Tag, mit Raum. Hier kannst du auch Stunden hinzufügen oder myStudies importieren.'],
      en: ['Timetable', 'Lectures from the VVZ and your exercise class, day by day, with the room. You can also add hours or import your myStudies timetable here.'] } },
    { go: '#/settings', sel: '#account', t: {
      it: ['Account', 'Crea l\'account con una passkey (Face ID): i tuoi dati restano uguali su iPhone, iPad e Mac, senza password.'],
      de: ['Konto', 'Erstelle das Konto mit einem Passkey (Face ID): Deine Daten bleiben auf iPhone, iPad und Mac gleich, ohne Passwort.'],
      en: ['Account', 'Create the account with a passkey (Face ID): your data stays the same on iPhone, iPad and Mac, with no password.'] } },
    { go: '#/settings', sel: '#moodle', t: {
      it: ['Moodle', 'Collega Moodle una volta: file, consegne e quiz dei corsi Moodle arrivano nell\'app. La chiave resta solo su questo dispositivo.'],
      de: ['Moodle', 'Verbinde Moodle einmal: Dateien, Abgaben und Quiz der Moodle-Kurse kommen in die App. Der Schlüssel bleibt nur auf diesem Gerät.'],
      en: ['Moodle', 'Connect Moodle once: files, hand-ins and quizzes from Moodle courses arrive in the app. The key stays on this device only.'] } },
    { go: '#/settings', sel: '#notif', t: {
      it: ['Notifiche', 'Attivale per sapere di serie nuove, scadenze ed esami anche ad app chiusa (su iPhone serve l\'app sulla schermata Home).'],
      de: ['Mitteilungen', 'Aktiviere sie für neue Serien, Abgaben und Prüfungen auch bei geschlossener App (auf dem iPhone muss die App auf dem Home-Bildschirm sein).'],
      en: ['Notifications', 'Turn them on to hear about new series, deadlines and exams even with the app closed (on iPhone the app must be on the Home Screen).'] } },
    { go: '#/more', sel: 'main .card', t: {
      it: ['Altro', 'Cerca nel testo di tutti i PDF, file salvati per l\'uso offline, la Guida con i mini-video e «Scrivi a Mathe Hub» se qualcosa non va.'],
      de: ['Mehr', 'Suche im Text aller PDFs, gespeicherte Dateien für offline, die Anleitung mit Kurzvideos und «Mathe Hub schreiben», wenn etwas nicht stimmt.'],
      en: ['More', 'Search the text of all PDFs, files saved for offline use, the Guide with short videos and «Write to Mathe Hub» if something is wrong.'] } },
  ];

  let i = -1, box = null;
  const T = () => TXT[L()];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function show(n) {
    const steps = STEPS.filter((s) => !s.go.call || firstCourse());
    if (n < 0 || n >= steps.length) return stop(true);
    i = n;
    const s = steps[n], go = typeof s.go === 'function' ? s.go() : s.go;
    if (location.hash.split('#').slice(0, 2).join('#') !== go) { location.hash = go; await wait(350); }
    if (s.click) { const b = document.querySelector(s.click); if (b && !b.classList.contains('on')) { b.click(); await wait(250); } }
    const el = document.querySelector(s.sel);
    if (!el) return show(n + 1 < steps.length ? n + 1 : -1);
    const h0 = el.getBoundingClientRect().height;
    if (h0 > innerHeight * 0.45) window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 80); else el.scrollIntoView({ block: 'center' });
    await wait(200);
    draw(el, s, n, steps.length);
  }
  function draw(el, s, n, tot) {
    if (!box) {
      box = document.createElement('div'); box.className = 'tour';
      box.innerHTML = '<div class="tour-spot"></div><div class="tour-tip" role="dialog" aria-live="polite"></div>';
      document.body.appendChild(box);
      box.addEventListener('click', (e) => {
        const a = e.target.closest('[data-tour]'); if (!a) return;
        e.preventDefault(); e.stopPropagation();
        if (a.dataset.tour === 'next') show(i + 1); else if (a.dataset.tour === 'back') show(i - 1); else stop(false);
      });
    }
    const r = el.getBoundingClientRect(), pad = 6;
    const spot = box.querySelector('.tour-spot'), tip = box.querySelector('.tour-tip');
    Object.assign(spot.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + 2 * pad + 'px', height: Math.min(r.height, innerHeight * 0.5) + 2 * pad + 'px' });
    const [title, text] = s.t[L()];
    tip.innerHTML = `<p class="tour-n">${T().of.replace('{a}', n + 1).replace('{n}', tot)}</p><h3>${title}</h3><p>${text}</p>
      <div class="tour-btns"><button class="btn small ghost" data-tour="skip">${T().skip}</button><span class="grow"></span>
      ${n ? `<button class="btn small" data-tour="back">${T().back}</button>` : ''}<button class="btn small primary" data-tour="next">${n + 1 === tot ? T().done : T().next}</button></div>`;
    const below = r.top + Math.min(r.height, innerHeight * 0.5) + 16;
    tip.style.top = (below + 180 < innerHeight ? below : Math.max(12, r.top - 200)) + 'px';
  }
  function stop(finished) {
    if (box) { box.remove(); box = null; }
    i = -1; localStorage.setItem('mathehub.tour', finished ? 'done' : 'closed');
  }
  H.tourStart = (n) => { const o = document.querySelector('.tour-offer'); if (o) o.remove(); show(+n || 0); };
  addEventListener('resize', () => { if (box && i >= 0) show(i); });

  // Prima apertura in assoluto (configurazione appena finita): il tour parte da solo sulla pagina dei corsi, una volta sola.
  // Per chi usava già l'app: solo la proposta del tour (una volta sola).
  function offer() {
    if (localStorage.getItem('mathehub.tourAuto') && state().onboarded && /^#\/courses|^$|^#$/.test(location.hash) && document.querySelector('#main .card')) {
      localStorage.removeItem('mathehub.tourAuto'); localStorage.setItem('mathehub.tour', 'auto');
      setTimeout(() => { if (i < 0) H.tourStart(0); }, 600); return;
    }
    if (localStorage.getItem('mathehub.tour') || !state().onboarded || !/^#\/courses|^$|^#$/.test(location.hash) || document.querySelector('.tour-offer')) return;
    const main = document.getElementById('main'); if (!main) return;
    main.insertAdjacentHTML('afterbegin', `<div class="card tour-offer"><p>${T().offer}</p><div class="btnrow">
      <button class="btn small primary" data-tour-start="0">${T().start}</button><button class="btn small ghost" data-tour-later>${T().later}</button></div></div>`);
  }
  document.addEventListener('click', (e) => {
    const s = e.target.closest('[data-tour-start]'), l = e.target.closest('[data-tour-later]');
    if (s) { e.preventDefault(); H.tourStart(s.dataset.tourStart); }
    if (l) { e.preventDefault(); localStorage.setItem('mathehub.tour', 'later'); l.closest('.tour-offer').remove(); }
  });

  /* Mini-video: fotogrammi (schermate vere) che scorrono con un cerchio dove si tocca. */
  function player(el) {
    if (el.dataset.ready) return;
    const v = (H.MV || {})[el.dataset.mv]; if (!v) return;
    el.dataset.ready = '1';
    const lang = L(), frames = v.frames;
    el.innerHTML = `<div class="mv-screen">${frames.map((f, k) => `<figure class="mv-f ${k ? '' : 'on'}"><img src="media/tour/${f.img}" alt="" loading="lazy">
      ${f.tap ? `<span class="mv-tap" style="left:${f.tap[0]}%;top:${f.tap[1]}%"></span>` : ''}</figure>`).join('')}</div>
      <p class="mv-cap">${frames[0].cap[lang]}</p><div class="mv-bar">${frames.map((_, k) => `<i class="${k ? '' : 'on'}"></i>`).join('')}</div>`;
    let k = 0;
    const step = () => {
      if (!document.body.contains(el)) return clearInterval(timer);
      const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; // fuori schermo: in pausa
      k = (k + 1) % frames.length;
      el.querySelectorAll('.mv-f').forEach((f, j) => f.classList.toggle('on', j === k));
      el.querySelectorAll('.mv-bar i').forEach((f, j) => f.classList.toggle('on', j === k));
      el.querySelector('.mv-cap').textContent = frames[k].cap[lang];
    };
    const timer = setInterval(step, 2800);
    el.addEventListener('click', step);
  }
  new MutationObserver(() => { document.querySelectorAll('.mv:not([data-ready])').forEach(player); offer(); })
    .observe(document.body, { childList: true, subtree: true });
})();
