/* Arrivo dal vecchio indirizzo (wsdvvkfjjs-code.github.io/mathe-hub): il vecchio sito ha depositato
   i dati sul server sotto un codice usabile una volta; qui li ritiriamo e li mettiamo al loro posto. */
(function () {
  const m = location.hash.match(/^#\/move\/([\w-]{10,40})$/);
  if (!m) return;
  window.HUB_MOVING = true; // app.js non parte finché il trasloco non è finito
  const L = (navigator.language || 'it').slice(0, 2), msg = { it: 'Trasferisco i tuoi dati…', de: 'Deine Daten werden übertragen…', en: 'Moving your data…' }[L] || 'Trasferisco i tuoi dati…';
  const show = () => { document.body.innerHTML = `<main class="moving"><div class="spinner"></div><p>${msg}</p></main>`; };
  if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
  const done = () => { location.replace(location.pathname + '#/courses'); location.reload(); };
  (async () => {
    try {
      const r = await fetch(window.HUB.PUSH_URL + '/move/take', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: m[1] }) });
      const d = await r.json();
      if (r.ok && !d.data && d.token) {
        // Solo l'account (accesso con la vecchia passkey): i dati li porta l'app sincronizzando all'avvio.
        localStorage.setItem('mathehub.account', JSON.stringify({ token: d.token, uid: d.uid, name: d.name, rev: 0, dirty: false }));
        localStorage.setItem('mathehub.moved', JSON.stringify({ acc: true, moodle: !!d.moodle, push: !!d.push, at: new Date().toISOString() }));
      } else if (r.ok && d.data) {
        let cur = null; try { cur = JSON.parse(localStorage.getItem('mathehub.v1') || 'null'); } catch (e) { /* niente */ }
        const ask = { it: 'Su questo indirizzo c\'è già una configurazione. Sostituirla con quella del vecchio indirizzo?', de: 'Hier gibt es schon Daten. Durch die der alten Adresse ersetzen?', en: 'There is already data here. Replace it with the data from the old address?' }[L];
        if (!(cur && cur.onboarded) || confirm(ask)) {
          localStorage.setItem('mathehub.v1', JSON.stringify(d.data));
          if (d.token) localStorage.setItem('mathehub.account', JSON.stringify(Object.assign({}, d.acc || {}, { token: d.token, uid: d.uid, name: d.name })));
          if (d.tour) localStorage.setItem('mathehub.tour', d.tour);
          localStorage.setItem('mathehub.moved', JSON.stringify({ acc: !!d.token, moodle: !!d.moodle, push: !!d.push, at: new Date().toISOString() }));
        }
      }
    } catch (e) { /* senza rete: si parte comunque, i dati restano sul vecchio indirizzo e sull'account */ }
    done();
  })();
})();
