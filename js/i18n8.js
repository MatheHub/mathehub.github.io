/* Testi v0.9: schede del corso, Übungsstunde, filtro delle serie, colori. */
(function () {
  const S = window.HUB.STRINGS;
  Object.assign(S.it, {
    'c.tab.ov': 'Panoramica', 'c.tab.ser': 'Serie', 'c.tab.mat': 'Materiale', 'c.tab.lnk': 'Link', 'c.tabEmpty': 'Niente qui per ora.', 'c.color': 'Colore',
    'g.title': 'La mia Übungsstunde', 'g.intro': 'Scegli il tuo gruppo di esercitazione: compare nell\'orario con aula e ora, e il materiale del tuo TA viene messo in primo piano.',
    'g.pick': 'Gruppi pubblicati sul sito del corso', 'g.choose': 'Scegli il tuo gruppo…', 'g.noList': 'Il sito del corso non pubblica i gruppi in modo leggibile: inserisci il tuo qui sotto.',
    'g.manual': 'Inserisci a mano', 'g.ta': 'Assistente (TA)', 'g.taPh': 'Nome del TA', 'g.link': 'Link al materiale del TA (facoltativo)', 'g.taPage': 'Materiale del mio TA',
    'g.change': 'Cambia gruppo', 'g.remove': 'Togli gruppo', 'g.taFiles': 'Dal tuo TA · {n}',
    'sf.label': 'Mostra', 'sf.all': 'Tutte', 'sf.open': 'Da consegnare', 'sf.none': 'Nessuna serie con questo stato.',
  });
  Object.assign(S.de, {
    'c.tab.ov': 'Übersicht', 'c.tab.ser': 'Serien', 'c.tab.mat': 'Material', 'c.tab.lnk': 'Links', 'c.tabEmpty': 'Hier ist noch nichts.', 'c.color': 'Farbe',
    'g.title': 'Meine Übungsstunde', 'g.intro': 'Wähle deine Übungsgruppe: Sie erscheint im Stundenplan mit Raum und Zeit, und das Material deiner TA kommt nach vorne.',
    'g.pick': 'Gruppen von der Kurswebseite', 'g.choose': 'Gruppe wählen…', 'g.noList': 'Die Kurswebseite veröffentlicht die Gruppen nicht lesbar: Trage deine unten ein.',
    'g.manual': 'Von Hand eintragen', 'g.ta': 'Assistent:in (TA)', 'g.taPh': 'Name der TA', 'g.link': 'Link zum Material der TA (freiwillig)', 'g.taPage': 'Material meiner TA',
    'g.change': 'Gruppe ändern', 'g.remove': 'Gruppe entfernen', 'g.taFiles': 'Von deiner TA · {n}',
    'sf.label': 'Zeigen', 'sf.all': 'Alle', 'sf.open': 'Noch abzugeben', 'sf.none': 'Keine Serie mit diesem Status.',
  });
  Object.assign(S.en, {
    'c.tab.ov': 'Overview', 'c.tab.ser': 'Series', 'c.tab.mat': 'Material', 'c.tab.lnk': 'Links', 'c.tabEmpty': 'Nothing here yet.', 'c.color': 'Colour',
    'g.title': 'My exercise class', 'g.intro': 'Pick your exercise group: it shows in the timetable with room and time, and your TA\'s material comes first.',
    'g.pick': 'Groups published on the course site', 'g.choose': 'Pick your group…', 'g.noList': 'The course site does not publish groups in a readable way: enter yours below.',
    'g.manual': 'Enter by hand', 'g.ta': 'Teaching assistant (TA)', 'g.taPh': 'TA\'s name', 'g.link': 'Link to the TA\'s material (optional)', 'g.taPage': 'My TA\'s material',
    'g.change': 'Change group', 'g.remove': 'Remove group', 'g.taFiles': 'From your TA · {n}',
    'sf.label': 'Show', 'sf.all': 'All', 'sf.open': 'To hand in', 'sf.none': 'No series with this status.',
  });
})();

/* Mini-video della Guida: schermate vere dell'app (dati di esempio), con il punto da toccare. */
(function () {
  const c = (it, de, en) => ({ it, de, en });
  window.HUB.MV = {
    first: { frames: [
      { img: 'first-1.jpg', tap: [26, 35], cap: c('Scegli il tuo semestre.', 'Wähle dein Semester.', 'Pick your semester.') },
      { img: 'first-2.jpg', tap: [50, 42], cap: c('I corsi obbligatori sono già spuntati: aggiungi le materie a scelta.', 'Die Pflichtfächer sind schon angehakt: Füge deine Wahlfächer hinzu.', 'Compulsory courses are already ticked: add your electives.') },
      { img: 'first-3.jpg', tap: [50, 23], cap: c('Ecco i tuoi corsi, ognuno con il suo colore. Toccane uno per aprirlo.', 'Hier sind deine Kurse, jeder mit seiner Farbe. Tippe einen an, um ihn zu öffnen.', 'Here are your courses, each with its colour. Tap one to open it.') }] },
    group: { frames: [
      { img: 'group-1.jpg', tap: [50, 55], cap: c('Nella Panoramica del corso: scegli il gruppo dalla lista o tocca «Inserisci a mano».', 'In der Kursübersicht: Wähle die Gruppe aus der Liste oder tippe auf «Von Hand eintragen».', 'In the course overview: pick the group from the list or tap «Enter by hand».') },
      { img: 'group-2.jpg', tap: [50, 90], cap: c('Giorno, ora, aula e TA (il link al materiale del TA è facoltativo). Poi «Salva».', 'Tag, Zeit, Raum und TA (der Link zum TA-Material ist freiwillig). Dann «Speichern».', 'Day, time, room and TA (the link to the TA\'s material is optional). Then «Save».') },
      { img: 'group-3.jpg', cap: c('Fatto: la tua Übungsstunde è in cima alla pagina del corso.', 'Fertig: Deine Übungsstunde steht oben auf der Kursseite.', 'Done: your exercise class is at the top of the course page.') },
      { img: 'group-4.jpg', tap: [50, 58], cap: c('E compare nell\'orario, con aula e TA.', 'Und sie erscheint im Stundenplan, mit Raum und TA.', 'And it shows in the timetable, with room and TA.') }] },
    series: { frames: [
      { img: 'series-1.jpg', tap: [41, 14], cap: c('Apri la scheda «Serie» del corso (il numero indica le serie aperte).', 'Öffne den Reiter «Serien» (die Zahl zeigt die offenen Serien).', 'Open the course\'s «Series» tab (the number shows open series).') },
      { img: 'series-2.jpg', tap: [47, 36], cap: c('I filtri mostrano solo le serie che ti interessano, per esempio quelle da consegnare.', 'Die Filter zeigen nur die gewünschten Serien, zum Beispiel die noch abzugebenden.', 'The filters show only the series you want, for example those still to hand in.') },
      { img: 'series-3.jpg', tap: [17, 63], cap: c('Tocca lo stato di una serie per farlo avanzare.', 'Tippe auf den Status einer Serie, um ihn weiterzuschalten.', 'Tap a series\' status to move it on.') },
      { img: 'series-4.jpg', cap: c('Serie 4 è ora «Svolta». I contatori si aggiornano da soli.', 'Serie 4 ist jetzt «Gelöst». Die Zähler passen sich an.', 'Series 4 is now «Done». The counters update by themselves.') }] },
    setup: { frames: [
      { img: 'setup-1.jpg', tap: [50, 39], cap: c('Altro › Impostazioni: crea l\'account con una passkey, per avere tutto su ogni dispositivo.', 'Mehr › Einstellungen: Erstelle das Konto mit einem Passkey, damit alles auf jedem Gerät ist.', 'More › Settings: create the account with a passkey, to have everything on every device.') },
      { img: 'setup-2.jpg', tap: [50, 54], cap: c('Collega Moodle: segui i quattro passi e incolla il link copiato.', 'Moodle verbinden: Folge den vier Schritten und füge den kopierten Link ein.', 'Connect Moodle: follow the four steps and paste the copied link.') },
      { img: 'setup-3.jpg', tap: [50, 62], cap: c('Scegli quali notifiche vuoi e tocca «Attiva le notifiche».', 'Wähle die gewünschten Mitteilungen und tippe auf «Mitteilungen aktivieren».', 'Choose which notifications you want and tap «Turn on notifications».') }] },
  };

  const V = (id, title) => `<p><b>${title}</b></p><div class="mv" data-mv="${id}"></div>`;
  const G = {
    it: [['tour', 'Giro guidato e mini-video', `<p>Il giro guidato ti porta tra le pagine vere dell'app ed evidenzia, uno per uno, i pulsanti per configurare tutto. Dura un minuto.</p>
      <p><button class="btn primary" data-tour-start="0">Inizia il giro guidato</button></p>
      <p class="muted small">I mini-video qui sotto scorrono da soli; tocca un video per passare al fotogramma successivo.</p>
      ${V('first', 'Primo avvio: semestre e corsi')}${V('group', 'La tua Übungsstunde')}${V('series', 'Serie e filtri')}${V('setup', 'Account, Moodle e notifiche')}`],
      ['group', 'La tua Übungsstunde', `<ol><li>Apri un corso: nella scheda <b>Panoramica</b> c'è «La mia Übungsstunde».</li>
      <li>Se il sito del corso pubblica i gruppi, scegli il tuo dalla lista. Altrimenti tocca <b>Inserisci a mano</b> e scrivi giorno, ora, aula e TA.</li>
      <li>Facoltativo: incolla il link alla cartella Polybox o alla pagina del tuo TA. I file che stanno lì compaiono per primi nella scheda <b>Materiale</b>, sotto «Dal tuo TA».</li></ol>
      <p>L'Übungsstunde compare nell'orario come «Esercitazione», con aula e TA. Per cambiarla tocca <b>Cambia gruppo</b>.</p>`]],
    de: [['tour', 'Geführte Tour und Kurzvideos', `<p>Die Tour führt dich durch die echten Seiten der App und hebt nacheinander die Knöpfe hervor, mit denen du alles einrichtest. Sie dauert eine Minute.</p>
      <p><button class="btn primary" data-tour-start="0">Tour starten</button></p>
      <p class="muted small">Die Kurzvideos laufen von selbst; tippe auf ein Video, um zum nächsten Bild zu springen.</p>
      ${V('first', 'Erster Start: Semester und Kurse')}${V('group', 'Deine Übungsstunde')}${V('series', 'Serien und Filter')}${V('setup', 'Konto, Moodle und Mitteilungen')}`],
      ['group', 'Deine Übungsstunde', `<ol><li>Öffne einen Kurs: Im Reiter <b>Übersicht</b> steht «Meine Übungsstunde».</li>
      <li>Wenn die Kurswebseite die Gruppen veröffentlicht, wähle deine aus der Liste. Sonst tippe auf <b>Von Hand eintragen</b> und gib Tag, Zeit, Raum und TA ein.</li>
      <li>Freiwillig: Füge den Link zum Polybox-Ordner oder zur Seite deiner TA ein. Die Dateien dort erscheinen im Reiter <b>Material</b> zuerst, unter «Von deiner TA».</li></ol>
      <p>Die Übungsstunde erscheint im Stundenplan als «Übung», mit Raum und TA. Zum Ändern tippe auf <b>Gruppe ändern</b>.</p>`]],
    en: [['tour', 'Guided tour and short videos', `<p>The tour takes you through the app's real pages and highlights, one by one, the buttons for setting everything up. It takes a minute.</p>
      <p><button class="btn primary" data-tour-start="0">Start the guided tour</button></p>
      <p class="muted small">The short videos play by themselves; tap a video to jump to the next frame.</p>
      ${V('first', 'First start: semester and courses')}${V('group', 'Your exercise class')}${V('series', 'Series and filters')}${V('setup', 'Account, Moodle and notifications')}`],
      ['group', 'Your exercise class', `<ol><li>Open a course: the <b>Overview</b> tab has «My exercise class».</li>
      <li>If the course site publishes the groups, pick yours from the list. Otherwise tap <b>Enter by hand</b> and type day, time, room and TA.</li>
      <li>Optional: paste the link to your TA's Polybox folder or page. The files there come first in the <b>Material</b> tab, under «From your TA».</li></ol>
      <p>The exercise class shows in the timetable as «Exercise class», with room and TA. To change it tap <b>Change group</b>.</p>`]],
  };
  for (const l in G) {
    const s = window.HUB.GUIDE[l].sections;
    s.splice(0, 0, G[l][0]);
    const i = s.findIndex((q) => q[0] === 'bonus');
    s.splice(i < 0 ? s.length - 1 : i, 0, G[l][1]);
  }
})();

/* 0.9.1: bonus con serie e quiz sommati (Theoretische Informatik) */
Object.assign(window.HUB.STRINGS.it, {
  'b.src.both': 'serie e quiz insieme', 'b.split': 'serie {s} + quiz {q}',
  'c.bonusBoth': 'Contano insieme i punti delle serie corrette (scheda Serie) e quelli dei quiz qui sotto. Con Moodle collegato arrivano da soli.',
  'bn.theoinf': 'Nessun bonus sul voto. Per essere ammesso a ciascuna delle due Zwischenklausuren facoltative serve il 50% dei punti delle Übungen fino a quella data: punti delle serie corrette più punti dei quiz su Moodle. A fine semestre scegli tra la media delle Zwischenklausuren e l\'esame di sessione.',
});
Object.assign(window.HUB.STRINGS.de, {
  'b.src.both': 'Serien und Quiz zusammen', 'b.split': 'Serien {s} + Quiz {q}',
  'c.bonusBoth': 'Es zählen die Punkte der korrigierten Serien (Reiter Serien) und der Quiz unten zusammen. Mit verbundenem Moodle kommen sie von selbst.',
  'bn.theoinf': 'Kein Notenbonus. Für die Zulassung zu jeder der zwei freiwilligen Zwischenklausuren brauchst du 50% der Übungspunkte bis zu diesem Termin: Punkte der korrigierten Serien plus Punkte der Moodle-Quiz. Am Semesterende wählst du zwischen der Note der Zwischenklausuren und der Sessionsprüfung.',
});
Object.assign(window.HUB.STRINGS.en, {
  'b.src.both': 'series and quizzes together', 'b.split': 'series {s} + quizzes {q}',
  'c.bonusBoth': 'Points from corrected series (Series tab) and from the quizzes below count together. With Moodle connected they arrive by themselves.',
  'bn.theoinf': 'No grade bonus. To be admitted to each of the two optional midterms you need 50% of the exercise points up to that date: corrected series points plus Moodle quiz points. At the end you choose between the midterm average and the session exam.',
});

/* Trasloco su mathehub.github.io */
Object.assign(window.HUB.STRINGS.it, {
  'mv.title': 'Benvenuto al nuovo indirizzo', 'mv.intro': 'Mathe Hub ora vive su mathehub.github.io. Corsi, serie, punti e impostazioni sono arrivati con te. Restano un paio di cose da fare su questo dispositivo:',
  'mv.introDone': 'Mathe Hub ora vive su mathehub.github.io. Corsi, serie, punti e impostazioni sono arrivati con te: non devi fare altro.',
  'mv.home': 'Aggiungi l\'app alla schermata Home da qui e cancella la vecchia icona.', 'mv.passkey': 'Crea una passkey per il nuovo indirizzo: quella vecchia vale solo per l\'indirizzo precedente.', 'mv.passkeyBtn': 'Crea passkey',
  'mv.moodle': 'Ricollega Moodle: la chiave non lascia mai il telefono, quindi non è stata trasferita.', 'mv.push': 'Riattiva le notifiche.', 'mv.go': 'Vai', 'mv.ok': 'Fatto, chiudi',
});
Object.assign(window.HUB.STRINGS.de, {
  'mv.title': 'Willkommen an der neuen Adresse', 'mv.intro': 'Mathe Hub ist jetzt auf mathehub.github.io. Kurse, Serien, Punkte und Einstellungen sind mitgekommen. Auf diesem Gerät bleibt noch Folgendes:',
  'mv.introDone': 'Mathe Hub ist jetzt auf mathehub.github.io. Kurse, Serien, Punkte und Einstellungen sind mitgekommen: Du musst nichts weiter tun.',
  'mv.home': 'Füge die App von hier zum Home-Bildschirm hinzu und lösche das alte Symbol.', 'mv.passkey': 'Erstelle einen Passkey für die neue Adresse: Der alte gilt nur für die frühere Adresse.', 'mv.passkeyBtn': 'Passkey erstellen',
  'mv.moodle': 'Verbinde Moodle neu: Der Schlüssel verlässt das Telefon nie und wurde deshalb nicht übertragen.', 'mv.push': 'Aktiviere die Mitteilungen wieder.', 'mv.go': 'Los', 'mv.ok': 'Erledigt, schliessen',
});
Object.assign(window.HUB.STRINGS.en, {
  'mv.title': 'Welcome to the new address', 'mv.intro': 'Mathe Hub now lives at mathehub.github.io. Your courses, series, points and settings came with you. A couple of things are left on this device:',
  'mv.introDone': 'Mathe Hub now lives at mathehub.github.io. Your courses, series, points and settings came with you: nothing else to do.',
  'mv.home': 'Add the app to the Home Screen from here and delete the old icon.', 'mv.passkey': 'Create a passkey for the new address: the old one only works for the previous address.', 'mv.passkeyBtn': 'Create passkey',
  'mv.moodle': 'Reconnect Moodle: the key never leaves the phone, so it was not moved.', 'mv.push': 'Turn notifications back on.', 'mv.go': 'Go', 'mv.ok': 'Done, close',
});

Object.assign(window.HUB.STRINGS.it, { 'mv.oldLogin': 'Account creato prima del 13 dicembre 2026? Accedi da qui' });
Object.assign(window.HUB.STRINGS.de, { 'mv.oldLogin': 'Konto vor dem 13. Dezember 2026 erstellt? Hier anmelden' });
Object.assign(window.HUB.STRINGS.en, { 'mv.oldLogin': 'Account created before 13 December 2026? Sign in here' });

/* Bonus FS27 (dal VVZ) */
Object.assign(window.HUB.STRINGS.it, {
  'bn.ana4': 'In ogni serie c\'è un esercizio bonus: in base a quanti ne risolvi correttamente ottieni fino a +0.125 per semestre, che con Analysis III fanno fino a +0.25 sul voto finale. Il valore di ogni esercizio è stimato come in Analysis III: controllalo sul sito del corso.',
  'bn.topo': 'Brevi quiz durante circa un\'Übungsstunde su due: contano i 5 migliori, per un bonus fino a +0.25 sul voto finale.',
  'bn.num2': 'Mid-term ed end-term durante il semestre (60 punti ciascuno, facoltativi, senza ripetizione): con almeno 80 punti in tutto +0.25, altrimenti nulla. Inserisci i punti nei due «quiz».',
  'bn.msnl': 'Fino a +0.25 consegnando alcune soluzioni dei compiti; i dettagli saranno annunciati nel corso.',
});
Object.assign(window.HUB.STRINGS.de, {
  'bn.ana4': 'In jeder Serie gibt es eine Bonusaufgabe: Je nach Anzahl richtig gelöster Aufgaben gibt es bis zu +0.125 pro Semester, zusammen mit Analysis III bis zu +0.25 auf die Endnote. Der Wert pro Aufgabe ist wie in Analysis III geschätzt: Prüfe ihn auf der Kurswebseite.',
  'bn.topo': 'Kurze Quiz in etwa jeder zweiten Übungsstunde: Die 5 besten zählen, für einen Bonus von bis zu +0.25 auf die Endnote.',
  'bn.num2': 'Mid-term und End-term während des Semesters (je 60 Punkte, freiwillig, ohne Wiederholung): mit mindestens 80 Punkten insgesamt +0.25, sonst nichts. Trage die Punkte in die zwei «Quiz» ein.',
  'bn.msnl': 'Bis zu +0.25 durch Abgabe einiger Hausaufgaben; Details werden im Kurs bekanntgegeben.',
});
Object.assign(window.HUB.STRINGS.en, {
  'bn.ana4': 'Every problem set has a bonus exercise: depending on how many you solve correctly you get up to +0.125 per semester, together with Analysis III up to +0.25 on the final grade. The value per exercise is estimated as in Analysis III: check it on the course site.',
  'bn.topo': 'Short quizzes in about every second exercise class: the best 5 count, for a bonus of up to +0.25 on the final grade.',
  'bn.num2': 'Mid-term and end-term during the semester (60 points each, optional, no repetition): with at least 80 points in total +0.25, otherwise nothing. Enter the points in the two «quizzes».',
  'bn.msnl': 'Up to +0.25 by handing in a few homework solutions; details will be announced in the course.',
});

/* Nuovo semestre */
Object.assign(window.HUB.STRINGS.it, {
  'ns.confirm': 'Iniziare il {term} (semestre {n})? I corsi di adesso spariscono dalla pagina Corsi, ma le loro pagine, serie e punti restano salvati. Conviene farlo dopo gli esami.',
  'ns.banner': 'È arrivato il {term}. Quando hai finito gli esami, passa al nuovo semestre: ti propongo i corsi giusti con orari e siti nuovi.',
});
Object.assign(window.HUB.STRINGS.de, {
  'ns.confirm': '{term} beginnen (Semester {n})? Die jetzigen Kurse verschwinden von der Kursseite, ihre Seiten, Serien und Punkte bleiben aber gespeichert. Am besten nach den Prüfungen.',
  'ns.banner': 'Das {term} ist da. Wenn du mit den Prüfungen fertig bist, wechsle ins neue Semester: Ich schlage dir die richtigen Kurse mit neuen Zeiten und Webseiten vor.',
});
Object.assign(window.HUB.STRINGS.en, {
  'ns.confirm': 'Start {term} (semester {n})? Your current courses leave the Courses page, but their pages, series and points stay saved. Best done after your exams.',
  'ns.banner': '{term} has arrived. When you are done with your exams, move to the new semester: you get the right courses with new times and sites.',
});

/* Richiesta di aggiornamento della pagina del corso */
Object.assign(window.HUB.STRINGS.it, {
  'upd.title': 'Manca qualcosa in questa pagina?',
  'upd.text': 'Serie, soluzioni, file, orari o regole del bonus non aggiornati? Con un tocco mandi la richiesta: il sito del corso viene ricontrollato e la pagina sistemata. La risposta arriva in «Scrivi a Mathe Hub».',
  'upd.btn': 'Chiedi di aggiornare la pagina',
  'upd.btnSent': 'Richiesta inviata',
  'upd.sent': 'Richiesta inviata ({when}). Riceverai la risposta in «Scrivi a Mathe Hub»; puoi rimandarla tra un giorno.',
  'upd.write': 'Vuoi spiegare cosa manca? Scrivi un messaggio',
  'upd.confirm': 'Mandare la richiesta di aggiornare la pagina di {c}?',
  'upd.msg': '🔄 Richiesta di aggiornare la pagina del corso {c}.',
  'upd.site': 'Sito: {u}', 'upd.noSite': 'Sito: nessuno nell\'app',
  'upd.state': 'Nell\'app: {f} file, {s} serie · ultimo controllo del sito: {d}',
});
Object.assign(window.HUB.STRINGS.de, {
  'upd.title': 'Fehlt etwas auf dieser Seite?',
  'upd.text': 'Serien, Lösungen, Dateien, Zeiten oder Bonusregeln nicht aktuell? Mit einem Tipp schickst du die Anfrage: Die Kurswebseite wird neu geprüft und die Seite korrigiert. Die Antwort kommt in «Mathe Hub schreiben».',
  'upd.btn': 'Aktualisierung der Seite anfragen',
  'upd.btnSent': 'Anfrage gesendet',
  'upd.sent': 'Anfrage gesendet ({when}). Die Antwort kommt in «Mathe Hub schreiben»; erneut senden kannst du in einem Tag.',
  'upd.write': 'Willst du erklären, was fehlt? Schreib eine Nachricht',
  'upd.confirm': 'Anfrage senden, die Seite von {c} zu aktualisieren?',
  'upd.msg': '🔄 Anfrage, die Kursseite {c} zu aktualisieren.',
  'upd.site': 'Webseite: {u}', 'upd.noSite': 'Webseite: keine in der App',
  'upd.state': 'In der App: {f} Dateien, {s} Serien · letzte Prüfung der Webseite: {d}',
});
Object.assign(window.HUB.STRINGS.en, {
  'upd.title': 'Something missing on this page?',
  'upd.text': 'Series, solutions, files, times or bonus rules out of date? One tap sends the request: the course site gets checked again and the page fixed. The reply arrives in «Write to Mathe Hub».',
  'upd.btn': 'Ask to update this page',
  'upd.btnSent': 'Request sent',
  'upd.sent': 'Request sent ({when}). The reply arrives in «Write to Mathe Hub»; you can send it again in a day.',
  'upd.write': 'Want to explain what is missing? Write a message',
  'upd.confirm': 'Send a request to update the page of {c}?',
  'upd.msg': '🔄 Request to update the course page {c}.',
  'upd.site': 'Site: {u}', 'upd.noSite': 'Site: none in the app',
  'upd.state': 'In the app: {f} files, {s} series · last site check: {d}',
});

/* Accesso con codice di collegamento o password (0.9.7) */
Object.assign(window.HUB.STRINGS.it, {
  'acc.otherWays': 'Altri modi', 'acc.nameShort': 'Il tuo nome (es. Giulia)',
  'acc.codeHave': 'Ho un codice da un altro dispositivo',
  'acc.codeHow': 'Sul dispositivo dove sei già connesso apri Impostazioni → Account → «Mostra un codice» e scrivi qui le 6 cifre (valgono 5 minuti).',
  'acc.enter': 'Entra', 'acc.pwLogin': 'Accedi con nome utente e password', 'acc.user': 'Nome utente', 'acc.pw': 'Password',
  'acc.pwCreate': 'Crea un account con password',
  'acc.pwCreateText': 'Per dispositivi senza passkey, come un PC Windows. Puoi aggiungere una passkey anche dopo.',
  'acc.userNew': 'Nome utente (3–30 caratteri: lettere, cifre, . _ -)', 'acc.pwNew': 'Password (almeno 8 caratteri)', 'acc.pwCreateBtn': 'Crea account',
  'acc.loginTitle': 'Accedi', 'acc.loginText': 'Scegli come entrare nel tuo account: i tuoi corsi, serie e piano arrivano su questo dispositivo.',
  'acc.noPasskey': 'Questo browser non supporta le passkey: entra con un codice da un altro dispositivo o con una password.',
  'acc.privacy2': 'Niente email. La password non viene mai salvata in chiaro e la chiave Moodle resta solo su questo dispositivo.',
  'acc.addKeyHint2': 'Su iPhone, iPad e Mac la passkey arriva da sola tramite iCloud. Su un PC Windows o un telefono Android è più semplice entrare con un codice o una password.',
  'acc.linkTitle': 'Collega un altro dispositivo',
  'acc.linkText': 'Per entrare su un PC, un tablet o un altro telefono senza password: tocca il bottone e scrivi il codice sull\'altro dispositivo.',
  'acc.linkBtn': 'Mostra un codice', 'acc.linkLeft': 'Valido ancora {t}',
  'acc.linkThere': 'Sull\'altro dispositivo: apri Mathe Hub → «Ho già un account» (oppure Impostazioni → Account) → «Ho un codice da un altro dispositivo».',
  'acc.linkUsed': 'Dispositivo collegato.',
  'acc.pwTitle': 'Password', 'acc.pwIs': 'Puoi entrare anche con il nome utente <b>{u}</b> e la tua password.',
  'acc.pwNone': 'Facoltativa: serve per entrare dove non hai una passkey e nessun dispositivo collegato a portata di mano.',
  'acc.pwSetBtn': 'Imposta una password', 'acc.pwChange': 'Cambia nome utente o password', 'acc.pwDel': 'Togli la password',
  'acc.pwSaved': 'Password salvata. Nome utente: {u}', 'acc.pwDelQ': 'Togliere la password? Potrai entrare solo con le passkey o con un codice.',
  'acc.pwWrong': 'Nome utente o password sbagliati.', 'acc.codeBad': 'Codice sbagliato o scaduto: fanne mostrare uno nuovo.',
  'acc.taken': 'Questo nome utente è già preso: scegline un altro.', 'acc.userBad': 'Nome utente non valido: 3–30 caratteri tra lettere, cifre, punto, trattino e trattino basso.',
  'acc.pwBad': 'La password deve avere almeno 8 caratteri.', 'acc.pwLast': 'Serve almeno un modo per entrare: aggiungi prima una passkey.',
});
Object.assign(window.HUB.STRINGS.de, {
  'acc.otherWays': 'Andere Wege', 'acc.nameShort': 'Dein Name (z. B. Lena)',
  'acc.codeHave': 'Ich habe einen Code von einem anderen Gerät',
  'acc.codeHow': 'Öffne auf dem Gerät, auf dem du angemeldet bist, Einstellungen → Konto → «Code anzeigen» und gib hier die 6 Ziffern ein (5 Minuten gültig).',
  'acc.enter': 'Anmelden', 'acc.pwLogin': 'Mit Benutzername und Passwort anmelden', 'acc.user': 'Benutzername', 'acc.pw': 'Passwort',
  'acc.pwCreate': 'Konto mit Passwort erstellen',
  'acc.pwCreateText': 'Für Geräte ohne Passkey, z. B. einen Windows-PC. Einen Passkey kannst du später hinzufügen.',
  'acc.userNew': 'Benutzername (3–30 Zeichen: Buchstaben, Ziffern, . _ -)', 'acc.pwNew': 'Passwort (mindestens 8 Zeichen)', 'acc.pwCreateBtn': 'Konto erstellen',
  'acc.loginTitle': 'Anmelden', 'acc.loginText': 'Wähle, wie du dich anmeldest: Deine Kurse, Serien und dein Plan kommen auf dieses Gerät.',
  'acc.noPasskey': 'Dieser Browser unterstützt keine Passkeys: Melde dich mit einem Code von einem anderen Gerät oder mit einem Passwort an.',
  'acc.privacy2': 'Keine E-Mail. Das Passwort wird nie im Klartext gespeichert, und der Moodle-Schlüssel bleibt nur auf diesem Gerät.',
  'acc.addKeyHint2': 'Auf iPhone, iPad und Mac kommt der Passkey automatisch über iCloud. Auf einem Windows-PC oder Android-Telefon geht es einfacher mit einem Code oder Passwort.',
  'acc.linkTitle': 'Anderes Gerät verbinden',
  'acc.linkText': 'Um dich ohne Passwort auf einem PC, Tablet oder anderen Telefon anzumelden: Tippe auf den Knopf und gib den Code auf dem anderen Gerät ein.',
  'acc.linkBtn': 'Code anzeigen', 'acc.linkLeft': 'Noch {t} gültig',
  'acc.linkThere': 'Auf dem anderen Gerät: Mathe Hub öffnen → «Ich habe schon ein Konto» (oder Einstellungen → Konto) → «Ich habe einen Code von einem anderen Gerät».',
  'acc.linkUsed': 'Gerät verbunden.',
  'acc.pwTitle': 'Passwort', 'acc.pwIs': 'Du kannst dich auch mit dem Benutzernamen <b>{u}</b> und deinem Passwort anmelden.',
  'acc.pwNone': 'Freiwillig: zum Anmelden, wo du keinen Passkey und kein verbundenes Gerät zur Hand hast.',
  'acc.pwSetBtn': 'Passwort festlegen', 'acc.pwChange': 'Benutzername oder Passwort ändern', 'acc.pwDel': 'Passwort entfernen',
  'acc.pwSaved': 'Passwort gespeichert. Benutzername: {u}', 'acc.pwDelQ': 'Passwort entfernen? Dann meldest du dich nur noch mit Passkeys oder einem Code an.',
  'acc.pwWrong': 'Benutzername oder Passwort falsch.', 'acc.codeBad': 'Code falsch oder abgelaufen: Lass dir einen neuen anzeigen.',
  'acc.taken': 'Dieser Benutzername ist schon vergeben: Wähle einen anderen.', 'acc.userBad': 'Ungültiger Benutzername: 3–30 Zeichen aus Buchstaben, Ziffern, Punkt, Bindestrich und Unterstrich.',
  'acc.pwBad': 'Das Passwort braucht mindestens 8 Zeichen.', 'acc.pwLast': 'Es braucht mindestens einen Weg zum Anmelden: Füge zuerst einen Passkey hinzu.',
});
Object.assign(window.HUB.STRINGS.en, {
  'acc.otherWays': 'Other ways', 'acc.nameShort': 'Your name (e.g. Sam)',
  'acc.codeHave': 'I have a code from another device',
  'acc.codeHow': 'On the device where you are signed in, open Settings → Account → «Show a code» and type the 6 digits here (valid for 5 minutes).',
  'acc.enter': 'Sign in', 'acc.pwLogin': 'Sign in with username and password', 'acc.user': 'Username', 'acc.pw': 'Password',
  'acc.pwCreate': 'Create an account with a password',
  'acc.pwCreateText': 'For devices without passkeys, such as a Windows PC. You can add a passkey later.',
  'acc.userNew': 'Username (3–30 characters: letters, digits, . _ -)', 'acc.pwNew': 'Password (at least 8 characters)', 'acc.pwCreateBtn': 'Create account',
  'acc.loginTitle': 'Sign in', 'acc.loginText': 'Choose how to sign in: your courses, series and plan come to this device.',
  'acc.noPasskey': 'This browser does not support passkeys: sign in with a code from another device or with a password.',
  'acc.privacy2': 'No email. The password is never stored in plain text, and the Moodle key stays on this device only.',
  'acc.addKeyHint2': 'On iPhone, iPad and Mac the passkey arrives by itself through iCloud. On a Windows PC or Android phone, a code or a password is easier.',
  'acc.linkTitle': 'Link another device',
  'acc.linkText': 'To sign in on a PC, tablet or another phone without a password: tap the button and type the code on the other device.',
  'acc.linkBtn': 'Show a code', 'acc.linkLeft': 'Valid for {t}',
  'acc.linkThere': 'On the other device: open Mathe Hub → «I already have an account» (or Settings → Account) → «I have a code from another device».',
  'acc.linkUsed': 'Device linked.',
  'acc.pwTitle': 'Password', 'acc.pwIs': 'You can also sign in with the username <b>{u}</b> and your password.',
  'acc.pwNone': 'Optional: for signing in where you have no passkey and no linked device at hand.',
  'acc.pwSetBtn': 'Set a password', 'acc.pwChange': 'Change username or password', 'acc.pwDel': 'Remove the password',
  'acc.pwSaved': 'Password saved. Username: {u}', 'acc.pwDelQ': 'Remove the password? You will only be able to sign in with passkeys or a code.',
  'acc.pwWrong': 'Wrong username or password.', 'acc.codeBad': 'Wrong or expired code: show a new one.',
  'acc.taken': 'This username is taken: choose another one.', 'acc.userBad': 'Invalid username: 3–30 characters from letters, digits, dot, dash and underscore.',
  'acc.pwBad': 'The password needs at least 8 characters.', 'acc.pwLast': 'You need at least one way to sign in: add a passkey first.',
});
