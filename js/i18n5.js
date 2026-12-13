/* Testi v0.6: notifiche push. */
(function () {
  const S = window.HUB.STRINGS;
  Object.assign(S.it, {
    'push.title': 'Notifiche', 'push.soon': 'Le notifiche arrivano con il prossimo aggiornamento.',
    'push.install': 'Su iPhone e iPad le notifiche funzionano solo se Mathe Hub è aggiunta alla schermata Home (iOS 16.4 o più recente). Aprila da lì e torna qui.',
    'push.howInstall': 'Come aggiungerla', 'push.unsupported': 'Questo browser non supporta le notifiche push.',
    'push.k.files': '📚 Serie e file nuovi sui siti dei miei corsi', 'push.k.deadlines': '📝 Scadenze di serie, quiz e consegne', 'push.k.exams': '🎯 Esami e scadenze ETH',
    'push.when': 'Avvisami prima della scadenza', 'push.r.3h': '3 ore prima', 'push.r.1d': 'il giorno prima', 'push.r.1d_3h': 'il giorno prima e 3 ore prima',
    'push.enable': 'Attiva le notifiche', 'push.on': 'Notifiche attive su questo dispositivo.', 'push.test': 'Invia una notifica di prova', 'push.off': 'Disattiva le notifiche',
    'push.err.denied': 'Hai negato il permesso. Riattivalo in Impostazioni › Notifiche › Mathe Hub e riprova.', 'push.err.fail': 'Attivazione non riuscita: riprova tra poco.',
    'push.privacy': 'Il server delle notifiche riceve solo i corsi che segui e i promemoria da inviare (titolo e ora). Niente chiave Moodle, voti o backup.',
    'push.due': 'Scadenza: {when}',
  });
  Object.assign(S.de, {
    'push.title': 'Mitteilungen', 'push.soon': 'Mitteilungen kommen mit dem nächsten Update.',
    'push.install': 'Auf iPhone und iPad funktionieren Mitteilungen nur, wenn Mathe Hub zum Home-Bildschirm hinzugefügt ist (ab iOS 16.4). Öffne sie von dort und komm hierher zurück.',
    'push.howInstall': 'So fügst du sie hinzu', 'push.unsupported': 'Dieser Browser unterstützt keine Push-Mitteilungen.',
    'push.k.files': '📚 Neue Serien und Dateien auf den Webseiten meiner Kurse', 'push.k.deadlines': '📝 Abgaben von Serien, Quiz und Aufgaben', 'push.k.exams': '🎯 Prüfungen und ETH-Termine',
    'push.when': 'Erinnere mich vor der Abgabe', 'push.r.3h': '3 Stunden vorher', 'push.r.1d': 'am Vortag', 'push.r.1d_3h': 'am Vortag und 3 Stunden vorher',
    'push.enable': 'Mitteilungen aktivieren', 'push.on': 'Mitteilungen auf diesem Gerät aktiv.', 'push.test': 'Test-Mitteilung senden', 'push.off': 'Mitteilungen ausschalten',
    'push.err.denied': 'Du hast die Erlaubnis verweigert. Schalte sie unter Einstellungen › Mitteilungen › Mathe Hub ein und versuche es erneut.', 'push.err.fail': 'Aktivieren hat nicht geklappt: Versuche es gleich nochmals.',
    'push.privacy': 'Der Mitteilungs-Server erhält nur die Kurse, denen du folgst, und die zu sendenden Erinnerungen (Titel und Zeit). Keinen Moodle-Schlüssel, keine Noten, kein Backup.',
    'push.due': 'Abgabe: {when}',
  });
  Object.assign(S.en, {
    'push.title': 'Notifications', 'push.soon': 'Notifications come with the next update.',
    'push.install': 'On iPhone and iPad notifications only work if Mathe Hub is added to the Home Screen (iOS 16.4 or later). Open it from there and come back here.',
    'push.howInstall': 'How to add it', 'push.unsupported': 'This browser does not support push notifications.',
    'push.k.files': '📚 New sheets and files on my courses\' websites', 'push.k.deadlines': '📝 Deadlines of sheets, quizzes and assignments', 'push.k.exams': '🎯 Exams and ETH deadlines',
    'push.when': 'Remind me before the deadline', 'push.r.3h': '3 hours before', 'push.r.1d': 'the day before', 'push.r.1d_3h': 'the day before and 3 hours before',
    'push.enable': 'Turn on notifications', 'push.on': 'Notifications are on for this device.', 'push.test': 'Send a test notification', 'push.off': 'Turn off notifications',
    'push.err.denied': 'You denied the permission. Allow it in Settings › Notifications › Mathe Hub and try again.', 'push.err.fail': 'Could not turn them on: try again shortly.',
    'push.privacy': 'The notification server only receives the courses you follow and the reminders to send (title and time). No Moodle key, grades or backup.',
    'push.due': 'Due: {when}',
  });
  const G = {
    it: ['push', 'Notifiche sul telefono', `<p>Mathe Hub può avvisarti anche ad app chiusa.</p>
      <ol class="steps"><li>Su iPhone, prima aggiungi l'app alla schermata Home (vedi sopra) e aprila da lì.</li>
      <li>Vai in <b>Altro › Impostazioni › 🔔 Notifiche</b>, scegli cosa vuoi ricevere e tocca <b>Attiva le notifiche</b>; poi consenti.</li>
      <li>Arriva subito una notifica di prova.</li></ol>
      <ul><li><b>Serie e file nuovi</b>: quando compaiono sul sito di un tuo corso (i file di Moodle restano visibili solo nell'app).</li>
      <li><b>Scadenze</b>: il giorno prima e/o 3 ore prima.</li><li><b>Esami</b>: una settimana e un giorno prima; scadenze ETH il giorno prima.</li></ul>
      <p class="tip">💡 Se usi anche «Aggiungi al Calendario», gli avvisi possono arrivare due volte: tieni attivi quelli che preferisci.</p>`],
    de: ['push', 'Mitteilungen auf dem Handy', `<p>Mathe Hub kann dich auch bei geschlossener App benachrichtigen.</p>
      <ol class="steps"><li>Auf dem iPhone füge die App zuerst zum Home-Bildschirm hinzu (siehe oben) und öffne sie von dort.</li>
      <li>Gehe zu <b>Mehr › Einstellungen › 🔔 Mitteilungen</b>, wähle, was du erhalten willst, und tippe auf <b>Mitteilungen aktivieren</b>; dann erlauben.</li>
      <li>Sofort kommt eine Test-Mitteilung.</li></ol>
      <ul><li><b>Neue Serien und Dateien</b>: wenn sie auf der Webseite eines deiner Kurse erscheinen (Moodle-Dateien siehst du nur in der App).</li>
      <li><b>Abgaben</b>: am Vortag und/oder 3 Stunden vorher.</li><li><b>Prüfungen</b>: eine Woche und einen Tag vorher; ETH-Termine am Vortag.</li></ul>
      <p class="tip">💡 Wenn du auch «Zum Kalender hinzufügen» nutzt, kommen Erinnerungen eventuell doppelt: Behalte die, die dir lieber sind.</p>`],
    en: ['push', 'Notifications on your phone', `<p>Mathe Hub can notify you even when the app is closed.</p>
      <ol class="steps"><li>On iPhone, first add the app to the Home Screen (see above) and open it from there.</li>
      <li>Go to <b>More › Settings › 🔔 Notifications</b>, choose what you want and tap <b>Turn on notifications</b>; then allow.</li>
      <li>A test notification arrives right away.</li></ol>
      <ul><li><b>New sheets and files</b>: when they appear on one of your courses' websites (Moodle files are only shown in the app).</li>
      <li><b>Deadlines</b>: the day before and/or 3 hours before.</li><li><b>Exams</b>: one week and one day before; ETH deadlines the day before.</li></ul>
      <p class="tip">💡 If you also use «Add to Calendar», reminders may arrive twice: keep the ones you prefer.</p>`],
  };
  for (const l in G) { const s = window.HUB.GUIDE[l].sections, i = s.findIndex((q) => q[0] === 'moodle'); s.splice(i + 1, 0, G[l]); }
})();
