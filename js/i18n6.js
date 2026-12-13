/* Testi v0.7: file salvati sul telefono e ricerca nel testo. */
(function () {
  const S = window.HUB.STRINGS;
  Object.assign(S.it, {
    'o.title': 'File salvati', 'o.save': 'Salva sul telefono', 'o.del': 'Togli dal telefono', 'o.saveAll': 'Salva tutto il corso',
    'o.count': '{a} di {n} file salvati sul telefono', 'o.progress': 'Salvo i file: {a} di {n}…', 'o.someFail': '{n} file non si sono potuti salvare (il sito non li dà). Gli altri sono salvati.',
    'o.err': 'Non sono riuscito a salvare il file: riprova con la rete, o aprilo dal sito.', 'o.delOne': 'Togliere «{t}» dal telefono?',
    'o.delCourse': 'Togli i file di questo corso', 'o.delCourseQ': 'Togliere dal telefono tutti i file salvati di questo corso?',
    'o.delAll': 'Togli tutti i file salvati', 'o.delAllQ': 'Togliere dal telefono tutti i file salvati?',
    'o.total': '{n} file salvati · {s}', 'o.quota': 'Spazio disponibile per l\'app: circa {s}.',
    'o.hint': 'I file salvati si aprono anche senza rete. Se iOS ha poco spazio può cancellarli: in quel caso salvali di nuovo.',
    'o.savedCopy': 'copia salvata sul telefono', 'o.online': 'Apri la versione online',
    's.title': 'Cerca nel materiale', 's.ph': 'Cerca: teorema, Lemma 3.2, Fourier…', 's.min': 'Scrivi almeno 3 lettere.', 's.searching': 'Cerco…',
    's.hint': 'Cerca nei titoli e nel testo dei PDF dei tuoi corsi: siti e Polybox sempre, Moodle per i file salvati sul telefono.',
    's.none': 'Nessun risultato.', 's.pages': 'pagina {p}', 's.inTitle': 'nel titolo', 's.page': 'pagina {n}',
  });
  Object.assign(S.de, {
    'o.title': 'Gespeicherte Dateien', 'o.save': 'Auf dem Handy speichern', 'o.del': 'Vom Handy entfernen', 'o.saveAll': 'Ganzen Kurs speichern',
    'o.count': '{a} von {n} Dateien auf dem Handy', 'o.progress': 'Speichere Dateien: {a} von {n}…', 'o.someFail': '{n} Dateien liessen sich nicht speichern (die Webseite gibt sie nicht her). Die anderen sind gespeichert.',
    'o.err': 'Speichern hat nicht geklappt: Versuche es mit Netz nochmals oder öffne die Datei auf der Webseite.', 'o.delOne': '«{t}» vom Handy entfernen?',
    'o.delCourse': 'Dateien dieses Kurses entfernen', 'o.delCourseQ': 'Alle gespeicherten Dateien dieses Kurses vom Handy entfernen?',
    'o.delAll': 'Alle gespeicherten Dateien entfernen', 'o.delAllQ': 'Alle gespeicherten Dateien vom Handy entfernen?',
    'o.total': '{n} gespeicherte Dateien · {s}', 'o.quota': 'Verfügbarer Speicher für die App: etwa {s}.',
    'o.hint': 'Gespeicherte Dateien öffnen sich auch ohne Netz. Wenn iOS wenig Platz hat, kann es sie löschen: dann speichere sie erneut.',
    'o.savedCopy': 'auf dem Handy gespeichert', 'o.online': 'Online-Version öffnen',
    's.title': 'Im Material suchen', 's.ph': 'Suche: Satz, Lemma 3.2, Fourier…', 's.min': 'Schreibe mindestens 3 Buchstaben.', 's.searching': 'Suche…',
    's.hint': 'Sucht in Titeln und im Text der PDFs deiner Kurse: Webseiten und Polybox immer, Moodle für die auf dem Handy gespeicherten Dateien.',
    's.none': 'Keine Treffer.', 's.pages': 'Seite {p}', 's.inTitle': 'im Titel', 's.page': 'Seite {n}',
  });
  Object.assign(S.en, {
    'o.title': 'Saved files', 'o.save': 'Save on phone', 'o.del': 'Remove from phone', 'o.saveAll': 'Save the whole course',
    'o.count': '{a} of {n} files saved on the phone', 'o.progress': 'Saving files: {a} of {n}…', 'o.someFail': '{n} files could not be saved (the website does not provide them). The others are saved.',
    'o.err': 'Could not save the file: try again with a connection, or open it on the website.', 'o.delOne': 'Remove «{t}» from the phone?',
    'o.delCourse': 'Remove this course\'s files', 'o.delCourseQ': 'Remove all saved files of this course from the phone?',
    'o.delAll': 'Remove all saved files', 'o.delAllQ': 'Remove all saved files from the phone?',
    'o.total': '{n} saved files · {s}', 'o.quota': 'Space available to the app: about {s}.',
    'o.hint': 'Saved files open without a connection too. If iOS runs low on space it may delete them: then save them again.',
    'o.savedCopy': 'saved on the phone', 'o.online': 'Open the online version',
    's.title': 'Search the material', 's.ph': 'Search: theorem, Lemma 3.2, Fourier…', 's.min': 'Type at least 3 letters.', 's.searching': 'Searching…',
    's.hint': 'Searches titles and the text of your courses\' PDFs: websites and Polybox always, Moodle for files saved on the phone.',
    's.none': 'No results.', 's.pages': 'page {p}', 's.inTitle': 'in the title', 's.page': 'page {n}',
  });
  const G = {
    it: ['offline', 'File sul telefono e ricerca', `<ul><li><b>Salvare</b>: accanto a ogni file c'è ⬇︎; toccalo e il file resta sul telefono (📥), anche senza rete. Nella pagina del corso, <b>Salva tutto il corso</b> li scarica tutti.</li>
      <li><b>File salvati</b> (in Altro): spazio usato, apertura e cancellazione.</li>
      <li><b>Cerca nel materiale</b> (in Altro): cerca una parola o una frase nel testo di tutti i PDF dei tuoi corsi e ti dice la pagina. I PDF di Moodle entrano nella ricerca quando li salvi.</li></ul>
      <p class="tip">💡 I file pubblici passano dal server di Mathe Hub solo per arrivare al telefono: il server non li conserva.</p>`],
    de: ['offline', 'Dateien auf dem Handy und Suche', `<ul><li><b>Speichern</b>: Neben jeder Datei steht ⬇︎; tippe darauf und die Datei bleibt auf dem Handy (📥), auch ohne Netz. Auf der Kursseite lädt <b>Ganzen Kurs speichern</b> alle herunter.</li>
      <li><b>Gespeicherte Dateien</b> (unter Mehr): belegter Platz, öffnen und löschen.</li>
      <li><b>Im Material suchen</b> (unter Mehr): sucht ein Wort oder einen Satz im Text aller PDFs deiner Kurse und zeigt die Seite. Moodle-PDFs kommen in die Suche, wenn du sie speicherst.</li></ul>
      <p class="tip">💡 Öffentliche Dateien laufen nur auf dem Weg zum Handy über den Server von Mathe Hub: Er bewahrt sie nicht auf.</p>`],
    en: ['offline', 'Files on the phone and search', `<ul><li><b>Saving</b>: next to every file there is ⬇︎; tap it and the file stays on the phone (📥), even offline. On the course page, <b>Save the whole course</b> downloads them all.</li>
      <li><b>Saved files</b> (under More): space used, opening and deleting.</li>
      <li><b>Search the material</b> (under More): finds a word or phrase in the text of all your courses' PDFs and tells you the page. Moodle PDFs join the search when you save them.</li></ul>
      <p class="tip">💡 Public files only pass through the Mathe Hub server on their way to the phone: the server does not keep them.</p>`],
  };
  for (const l in G) { const s = window.HUB.GUIDE[l].sections, i = s.findIndex((q) => q[0] === 'files'); s.splice(i + 1, 0, G[l]); }
})();
