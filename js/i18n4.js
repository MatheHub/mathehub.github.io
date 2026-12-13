/* Testi v0.5: collegamento a Moodle. */
(function () {
  const S = window.HUB.STRINGS;
  Object.assign(S.it, {
    'm.intro': 'Collega il tuo account Moodle per vedere qui file, consegne e quiz dei tuoi corsi, con i voti dei quiz per il bonus.',
    'm.s1': 'Apri la pagina «Chiavi di sicurezza» di Moodle qui sotto (fai il login se serve).',
    'm.s2': 'Copia la chiave della riga «Moodle mobile web service».',
    'm.s3': 'Incollala qui e tocca «Collega».',
    'm.keys': 'Moodle › Chiavi di sicurezza', 'm.ph': 'Chiave «Moodle mobile web service»', 'm.connect': 'Collega',
    'm.safe': 'La chiave dà accesso al tuo Moodle come l\'app ufficiale: resta solo su questo dispositivo, va solo a Moodle e non finisce nel backup. Non condividerla. Se vuoi bloccarla, sulla stessa pagina di Moodle tocca «Zurücksetzen» / «Reset».',
    'm.on': 'Collegato come {n}', 'm.syncing': 'Sto leggendo Moodle…', 'm.synced': 'Letto da Moodle {when}', 'm.sync': 'Aggiorna ora',
    'm.off': 'Scollega Moodle', 'm.offConfirm': 'Scollegare Moodle? La chiave e i dati di Moodle vengono tolti da questo dispositivo.',
    'm.bad': 'La chiave di Moodle non vale più (forse è stata rinnovata): incollane una nuova.',
    'm.invalid': 'Chiave non valida: controlla di aver copiato quella di «Moodle mobile web service».', 'm.net': 'Moodle non risponde: riprovo più tardi.',
    'm.close': 'Chiudi', 'm.loading': 'Scarico il file da Moodle…', 'm.open': 'Apri', 'm.share': 'Condividi o salva', 'm.inMoodle': 'Apri su Moodle',
    'm.dlErr': 'Non sono riuscito a scaricarlo: aprilo su Moodle.',
    'm.noFiles': 'Su Moodle questo corso non ha file.', 'm.notFound': 'Non trovo questo corso tra i tuoi corsi Moodle: sceglilo qui sotto.',
    'm.hint': 'Collega Moodle per vedere qui i file', 'm.which': 'Corso Moodle', 'm.auto': 'Automatico', 'm.none': 'Nessuno',
    'm.submitted': 'consegnato', 'm.todo': 'da consegnare', 'm.autoQuiz': 'Prendi quiz, scadenze e voti da Moodle',
  });
  Object.assign(S.de, {
    'm.intro': 'Verbinde dein Moodle-Konto, um hier Dateien, Abgaben und Quiz deiner Kurse zu sehen, mit den Quiz-Noten für den Bonus.',
    'm.s1': 'Öffne unten die Moodle-Seite «Sicherheitsschlüssel» (melde dich an, falls nötig).',
    'm.s2': 'Kopiere den Schlüssel der Zeile «Moodle mobile web service».',
    'm.s3': 'Füge ihn hier ein und tippe auf «Verbinden».',
    'm.keys': 'Moodle › Sicherheitsschlüssel', 'm.ph': 'Schlüssel «Moodle mobile web service»', 'm.connect': 'Verbinden',
    'm.safe': 'Der Schlüssel gibt Zugriff auf dein Moodle wie die offizielle App: Er bleibt nur auf diesem Gerät, geht nur an Moodle und kommt nicht ins Backup. Teile ihn nicht. Zum Sperren tippe auf derselben Moodle-Seite auf «Zurücksetzen».',
    'm.on': 'Verbunden als {n}', 'm.syncing': 'Lese Moodle…', 'm.synced': 'Von Moodle gelesen {when}', 'm.sync': 'Jetzt aktualisieren',
    'm.off': 'Moodle trennen', 'm.offConfirm': 'Moodle trennen? Schlüssel und Moodle-Daten werden von diesem Gerät entfernt.',
    'm.bad': 'Der Moodle-Schlüssel gilt nicht mehr (vielleicht wurde er erneuert): Füge einen neuen ein.',
    'm.invalid': 'Ungültiger Schlüssel: Prüfe, ob du den von «Moodle mobile web service» kopiert hast.', 'm.net': 'Moodle antwortet nicht: Ich versuche es später.',
    'm.close': 'Schliessen', 'm.loading': 'Lade die Datei von Moodle…', 'm.open': 'Öffnen', 'm.share': 'Teilen oder sichern', 'm.inMoodle': 'In Moodle öffnen',
    'm.dlErr': 'Herunterladen hat nicht geklappt: Öffne die Datei in Moodle.',
    'm.noFiles': 'Dieser Kurs hat auf Moodle keine Dateien.', 'm.notFound': 'Ich finde diesen Kurs nicht unter deinen Moodle-Kursen: Wähle ihn unten.',
    'm.hint': 'Moodle verbinden, um die Dateien hier zu sehen', 'm.which': 'Moodle-Kurs', 'm.auto': 'Automatisch', 'm.none': 'Keiner',
    'm.submitted': 'abgegeben', 'm.todo': 'offen', 'm.autoQuiz': 'Quiz, Termine und Noten von Moodle übernehmen',
  });
  Object.assign(S.en, {
    'm.intro': 'Connect your Moodle account to see your courses\' files, assignments and quizzes here, with quiz grades for the bonus.',
    'm.s1': 'Open Moodle\'s «Security keys» page below (log in if needed).',
    'm.s2': 'Copy the key in the «Moodle mobile web service» row.',
    'm.s3': 'Paste it here and tap «Connect».',
    'm.keys': 'Moodle › Security keys', 'm.ph': '«Moodle mobile web service» key', 'm.connect': 'Connect',
    'm.safe': 'The key gives access to your Moodle like the official app: it stays only on this device, goes only to Moodle and is not in the backup. Do not share it. To block it, tap «Reset» on the same Moodle page.',
    'm.on': 'Connected as {n}', 'm.syncing': 'Reading Moodle…', 'm.synced': 'Read from Moodle {when}', 'm.sync': 'Update now',
    'm.off': 'Disconnect Moodle', 'm.offConfirm': 'Disconnect Moodle? The key and the Moodle data are removed from this device.',
    'm.bad': 'The Moodle key is no longer valid (maybe it was reset): paste a new one.',
    'm.invalid': 'Invalid key: check that you copied the «Moodle mobile web service» one.', 'm.net': 'Moodle is not responding: I will try again later.',
    'm.close': 'Close', 'm.loading': 'Downloading the file from Moodle…', 'm.open': 'Open', 'm.share': 'Share or save', 'm.inMoodle': 'Open in Moodle',
    'm.dlErr': 'The download did not work: open it in Moodle.',
    'm.noFiles': 'This course has no files on Moodle.', 'm.notFound': 'I cannot find this course among your Moodle courses: pick it below.',
    'm.hint': 'Connect Moodle to see the files here', 'm.which': 'Moodle course', 'm.auto': 'Automatic', 'm.none': 'None',
    'm.submitted': 'submitted', 'm.todo': 'to submit', 'm.autoQuiz': 'Take quizzes, deadlines and grades from Moodle',
  });
  const G = {
    it: ['moodle', 'Collegare Moodle', `<p>Molti corsi tengono file, consegne e quiz su Moodle. Collegando il tuo account li vedi direttamente nella pagina del corso.</p>
      <ol class="steps"><li>Vai in <b>Altro › Impostazioni › 🎓 Moodle</b> e apri <b>Chiavi di sicurezza</b>.</li>
      <li>Copia la chiave della riga <b>Moodle mobile web service</b> e incollala nell'app.</li></ol>
      <ul><li><b>File</b>: divisi per sezione; toccane uno per aprirlo o salvarlo (su iPhone: <b>Condividi o salva</b> › Salva in File).</li>
      <li><b>Consegne</b>: compaiono in Scadenze; se la consegna è di una serie, la serie diventa «consegnata» da sola.</li>
      <li><b>Quiz del bonus</b>: scadenze e voti entrano nella lista dei quiz e nel calcolo del bonus.</li></ul>
      <p class="tip">🔒 La chiave resta solo sul tuo telefono e va solo a Moodle: non è nel backup e non la vede nessun altro. Non mandarla a nessuno.</p>`],
    de: ['moodle', 'Moodle verbinden', `<p>Viele Kurse haben Dateien, Abgaben und Quiz auf Moodle. Wenn du dein Konto verbindest, siehst du sie direkt auf der Kursseite.</p>
      <ol class="steps"><li>Gehe zu <b>Mehr › Einstellungen › 🎓 Moodle</b> und öffne <b>Sicherheitsschlüssel</b>.</li>
      <li>Kopiere den Schlüssel der Zeile <b>Moodle mobile web service</b> und füge ihn in der App ein.</li></ol>
      <ul><li><b>Dateien</b>: nach Abschnitten; tippe auf eine, um sie zu öffnen oder zu sichern (iPhone: <b>Teilen oder sichern</b> › In Dateien sichern).</li>
      <li><b>Abgaben</b>: erscheinen unter Termine; gehört eine Abgabe zu einer Serie, wird die Serie von selbst «abgegeben».</li>
      <li><b>Bonus-Quiz</b>: Termine und Noten kommen in die Quiz-Liste und in die Bonus-Berechnung.</li></ul>
      <p class="tip">🔒 Der Schlüssel bleibt nur auf deinem Handy und geht nur an Moodle: Er ist nicht im Backup und niemand sonst sieht ihn. Schicke ihn niemandem.</p>`],
    en: ['moodle', 'Connecting Moodle', `<p>Many courses keep files, assignments and quizzes on Moodle. Once you connect your account you see them right on the course page.</p>
      <ol class="steps"><li>Go to <b>More › Settings › 🎓 Moodle</b> and open <b>Security keys</b>.</li>
      <li>Copy the key in the <b>Moodle mobile web service</b> row and paste it into the app.</li></ol>
      <ul><li><b>Files</b>: grouped by section; tap one to open or save it (on iPhone: <b>Share or save</b> › Save to Files).</li>
      <li><b>Assignments</b>: show up in Deadlines; if an assignment belongs to a sheet, the sheet becomes «submitted» by itself.</li>
      <li><b>Bonus quizzes</b>: deadlines and grades go into the quiz list and the bonus calculation.</li></ul>
      <p class="tip">🔒 The key stays only on your phone and goes only to Moodle: it is not in the backup and nobody else sees it. Never send it to anyone.</p>`],
  };
  for (const l in G) {
    const s = window.HUB.GUIDE[l].sections, i = s.findIndex((q) => q[0] === 'files');
    s[i] = [s[i][0], s[i][1], s[i][2].replace(/<p class="tip">💡[^<]*Moodle[^<]*<\/p>/, '')];
    s.splice(i + 1, 0, G[l]);
  }
})();
