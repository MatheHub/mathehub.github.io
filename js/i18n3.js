/* Testi della versione 0.3: file dei corsi, bonus flessibile, date d'esame. */
(function () {
  const S = window.HUB.STRINGS;
  Object.assign(S.it, {
    'f.series': 'Testi delle serie', 'f.solutions': 'Soluzioni', 'f.notes': 'Appunti, script e slide', 'f.exams': 'Vecchi esami',
    'f.ta': 'Polybox degli assistenti', 'f.other': 'Altri file', 'f.new': 'nuovo', 'f.newFiles': '🆕 {n} nuovi file',
    'f.updated': 'Elenco letto dal sito del corso · controllato {when}',
    'f.moodle': 'I file di questo corso sono su Moodle: lì serve il login, quindi l\'app non può elencarli. Aprili da Moodle.',
    'f.none': 'Nessun file trovato sul sito pubblico del corso.', 'f.loading': 'Carico l\'elenco dei file…',
    'f.text': 'Testo', 'f.sol': 'Soluzione', 'f.login': 'login ETH', 'f.allSeries': 'Tutti i file delle serie',
    'f.error': 'Ultimo controllo del sito non riuscito: l\'elenco potrebbe non essere aggiornato.',
    'series.auto': 'Aggiorna serie e scadenze dal sito del corso',
    'quiz.title': 'Quiz ed esercizi bonus', 'quiz.name': 'Quiz {n}', 'quiz.empty': 'Nessun quiz ancora.',
    'quiz.create': 'Crea {n} quiz', 'quiz.gen': 'Genera i quiz settimanali', 'quiz.add': 'Aggiungi un quiz',
    'quiz.hint': 'Tocca lo stato per cambiarlo. Un quiz superato vale 1 punto, oppure i punti che inserisci.',
    'qst.todo': 'Da fare', 'qst.done': 'Fatto', 'qst.passed': 'Superato', 'qst.failed': 'Non superato',
    'b.site': 'Dal sito del corso', 'b.siteNew': 'Il testo è cambiato dall\'ultima volta che l\'hai letto',
    'b.ruleEdit': 'Modifica la regola', 'b.ruleReset': 'Ripristina la regola del corso', 'b.custom': 'regola modificata da te',
    'b.source': 'Contano', 'b.src.series': 'i punti delle serie', 'b.src.quiz': 'i quiz / esercizi bonus',
    'b.type': 'Formula', 'b.t.linear': 'Punti × fattore, fino a un massimo', 'b.t.threshold': 'Bonus fisso da una soglia di punti',
    'b.t.prop': 'Proporzionale fino a un obiettivo', 'b.t.percent': 'Soglia in % dei punti', 'b.t.unknown': 'Non nota',
    'b.rate': 'Bonus per punto', 'b.cap': 'Bonus massimo', 'b.need': 'Punti necessari', 'b.value': 'Bonus sul voto', 'b.pct': 'Soglia (%)',
    'b.d.linear': 'Bonus = min({rate} × punti; {cap})', 'b.d.threshold': 'Con almeno {need} punti: +{value} sul voto',
    'b.d.prop': '+{value} sul voto con {need} punti, in proporzione se sono meno', 'b.d.percent': 'Serve almeno il {pct}% dei punti',
    'b.d.unknown': 'La regola non è sul sito pubblico: guardala su Moodle o alla prima lezione e impostala qui sotto.',
    'b.points': 'Punti: {p}', 'b.now': 'Bonus attuale: +{b} sul voto', 'b.max': 'massimo +{m}', 'b.left': 'mancano {n} punti',
    'b.reached': 'Obiettivo raggiunto 🎉', 'b.notes': 'Note', 'b.valid': 'Validità',
    'ex.title': 'Esame', 'ex.date': 'Data e ora', 'ex.room': 'Aula', 'ex.kind': 'Tipo', 'ex.written': 'Scritto', 'ex.oral': 'Orale',
    'ex.hint': 'Data, ora e aula sono nel tuo piano degli esami su myStudies (definitivo poco prima della sessione).',
    'ex.mystudies': 'Piano degli esami su myStudies', 'ex.missing': 'data non inserita', 'ex.event': 'Esame: {c}',
    'dl.exams': 'I tuoi esami', 'dl.remExam': 'Promemoria per gli esami', 'rem.2w': '2 settimane prima',
    'rem.exam': '{x} e il giorno prima',
  });
  Object.assign(S.de, {
    'f.series': 'Übungsblätter', 'f.solutions': 'Lösungen', 'f.notes': 'Notizen, Skript und Folien', 'f.exams': 'Alte Prüfungen',
    'f.ta': 'Polybox der Assistierenden', 'f.other': 'Weitere Dateien', 'f.new': 'neu', 'f.newFiles': '🆕 {n} neue Dateien',
    'f.updated': 'Liste von der Kurswebseite · geprüft {when}',
    'f.moodle': 'Die Dateien dieses Kurses liegen auf Moodle: Dort braucht es ein Login, deshalb kann die App sie nicht auflisten. Öffne sie in Moodle.',
    'f.none': 'Keine Dateien auf der öffentlichen Kurswebseite gefunden.', 'f.loading': 'Dateiliste wird geladen…',
    'f.text': 'Aufgaben', 'f.sol': 'Lösung', 'f.login': 'ETH-Login', 'f.allSeries': 'Alle Dateien der Serien',
    'f.error': 'Die letzte Prüfung der Webseite ist fehlgeschlagen: Die Liste ist eventuell nicht aktuell.',
    'series.auto': 'Serien und Abgaben von der Kurswebseite übernehmen',
    'quiz.title': 'Quiz und Bonusaufgaben', 'quiz.name': 'Quiz {n}', 'quiz.empty': 'Noch keine Quiz.',
    'quiz.create': '{n} Quiz erstellen', 'quiz.gen': 'Wöchentliche Quiz erstellen', 'quiz.add': 'Quiz hinzufügen',
    'quiz.hint': 'Tippe auf den Status, um ihn zu ändern. Ein bestandenes Quiz zählt 1 Punkt oder die Punkte, die du einträgst.',
    'qst.todo': 'Offen', 'qst.done': 'Erledigt', 'qst.passed': 'Bestanden', 'qst.failed': 'Nicht bestanden',
    'b.site': 'Von der Kurswebseite', 'b.siteNew': 'Der Text hat sich seit dem letzten Mal geändert',
    'b.ruleEdit': 'Regel bearbeiten', 'b.ruleReset': 'Regel des Kurses wiederherstellen', 'b.custom': 'von dir geänderte Regel',
    'b.source': 'Es zählen', 'b.src.series': 'die Punkte der Serien', 'b.src.quiz': 'die Quiz / Bonusaufgaben',
    'b.type': 'Formel', 'b.t.linear': 'Punkte × Faktor, bis zu einem Maximum', 'b.t.threshold': 'Fester Bonus ab einer Punktzahl',
    'b.t.prop': 'Proportional bis zu einem Ziel', 'b.t.percent': 'Schwelle in % der Punkte', 'b.t.unknown': 'Unbekannt',
    'b.rate': 'Bonus pro Punkt', 'b.cap': 'Maximaler Bonus', 'b.need': 'Nötige Punkte', 'b.value': 'Notenbonus', 'b.pct': 'Schwelle (%)',
    'b.d.linear': 'Bonus = min({rate} × Punkte; {cap})', 'b.d.threshold': 'Ab {need} Punkten: +{value} auf die Note',
    'b.d.prop': '+{value} auf die Note mit {need} Punkten, darunter proportional', 'b.d.percent': 'Mindestens {pct}% der Punkte nötig',
    'b.d.unknown': 'Die Regel steht nicht auf der öffentlichen Webseite: Schau auf Moodle nach und stelle sie unten ein.',
    'b.points': 'Punkte: {p}', 'b.now': 'Aktueller Bonus: +{b} auf die Note', 'b.max': 'maximal +{m}', 'b.left': 'noch {n} Punkte',
    'b.reached': 'Ziel erreicht 🎉', 'b.notes': 'Notizen', 'b.valid': 'Gültigkeit',
    'ex.title': 'Prüfung', 'ex.date': 'Datum und Zeit', 'ex.room': 'Raum', 'ex.kind': 'Art', 'ex.written': 'Schriftlich', 'ex.oral': 'Mündlich',
    'ex.hint': 'Datum, Zeit und Raum stehen in deinem Prüfungsplan auf myStudies (definitiv kurz vor der Session).',
    'ex.mystudies': 'Prüfungsplan auf myStudies', 'ex.missing': 'Datum fehlt', 'ex.event': 'Prüfung: {c}',
    'dl.exams': 'Deine Prüfungen', 'dl.remExam': 'Erinnerung an Prüfungen', 'rem.2w': '2 Wochen vorher',
    'rem.exam': '{x} und am Vortag',
  });
  Object.assign(S.en, {
    'f.series': 'Exercise sheets', 'f.solutions': 'Solutions', 'f.notes': 'Notes, script and slides', 'f.exams': 'Old exams',
    'f.ta': 'Teaching assistants\' Polybox', 'f.other': 'Other files', 'f.new': 'new', 'f.newFiles': '🆕 {n} new files',
    'f.updated': 'List read from the course website · checked {when}',
    'f.moodle': 'This course keeps its files on Moodle, which needs a login, so the app cannot list them. Open them in Moodle.',
    'f.none': 'No files found on the public course website.', 'f.loading': 'Loading the file list…',
    'f.text': 'Sheet', 'f.sol': 'Solution', 'f.login': 'ETH login', 'f.allSeries': 'All exercise files',
    'f.error': 'The last check of the website failed: the list may be out of date.',
    'series.auto': 'Take sheets and due dates from the course website',
    'quiz.title': 'Quizzes and bonus exercises', 'quiz.name': 'Quiz {n}', 'quiz.empty': 'No quizzes yet.',
    'quiz.create': 'Create {n} quizzes', 'quiz.gen': 'Generate weekly quizzes', 'quiz.add': 'Add a quiz',
    'quiz.hint': 'Tap the status to change it. A passed quiz counts 1 point, or the points you enter.',
    'qst.todo': 'To do', 'qst.done': 'Done', 'qst.passed': 'Passed', 'qst.failed': 'Failed',
    'b.site': 'From the course website', 'b.siteNew': 'The text has changed since you last read it',
    'b.ruleEdit': 'Edit the rule', 'b.ruleReset': 'Restore the course rule', 'b.custom': 'rule changed by you',
    'b.source': 'What counts', 'b.src.series': 'exercise sheet points', 'b.src.quiz': 'quizzes / bonus exercises',
    'b.type': 'Formula', 'b.t.linear': 'Points × factor, up to a maximum', 'b.t.threshold': 'Fixed bonus above a point threshold',
    'b.t.prop': 'Proportional up to a target', 'b.t.percent': 'Threshold in % of points', 'b.t.unknown': 'Unknown',
    'b.rate': 'Bonus per point', 'b.cap': 'Maximum bonus', 'b.need': 'Points needed', 'b.value': 'Grade bonus', 'b.pct': 'Threshold (%)',
    'b.d.linear': 'Bonus = min({rate} × points; {cap})', 'b.d.threshold': 'With at least {need} points: +{value} on the grade',
    'b.d.prop': '+{value} on the grade with {need} points, proportional below', 'b.d.percent': 'At least {pct}% of the points needed',
    'b.d.unknown': 'The rule is not on the public website: check Moodle and set it below.',
    'b.points': 'Points: {p}', 'b.now': 'Current bonus: +{b} on the grade', 'b.max': 'maximum +{m}', 'b.left': '{n} points to go',
    'b.reached': 'Target reached 🎉', 'b.notes': 'Notes', 'b.valid': 'Valid for',
    'ex.title': 'Exam', 'ex.date': 'Date and time', 'ex.room': 'Room', 'ex.kind': 'Type', 'ex.written': 'Written', 'ex.oral': 'Oral',
    'ex.hint': 'Date, time and room are in your exam schedule on myStudies (final shortly before the session).',
    'ex.mystudies': 'Exam schedule on myStudies', 'ex.missing': 'no date yet', 'ex.event': 'Exam: {c}',
    'dl.exams': 'Your exams', 'dl.remExam': 'Exam reminders', 'rem.2w': '2 weeks before',
    'rem.exam': '{x} and the day before',
  });
})();
(function () {
  const S = window.HUB.STRINGS;
  Object.assign(S.it, {
    'bn.ana3': 'Un esercizio bonus a settimana su Moodle (13 in tutto), 1 punto solo se completamente corretto. Il bonus vale per le sessioni Estate 2027 e Inverno 2028.',
    'bn.complex': 'Due esercizi con l\'asterisco per serie, fino a 1 punto ciascuno. Con almeno 8 punti si ha diritto al bonus, fino a 0.25. Secondo il VVZ il bonus cresce in modo lineare tra due soglie di punti fissate dalla docente: qui l\'app mostra il bonus pieno da 8 punti.',
    'bn.alg1': 'Un quiz ogni venerdì (6:00–24:00), individuale e senza aiuti. Con 10 quiz superati: +0.25; con meno, in proporzione.',
    'bn.theoinf': 'Nessun bonus sul voto: con il 50% dei punti delle serie (fino alla data della prova) sei ammesso a ciascuna delle due Zwischenklausuren facoltative. A fine semestre scegli tra la media delle Zwischenklausuren e l\'esame di sessione.',
    'bn.num1': 'Bonus di 0.25 per la partecipazione attiva alle esercitazioni e la presentazione delle soluzioni. I dettagli sono su Moodle.',
  });
  Object.assign(S.de, {
    'bn.ana3': 'Jede Woche eine Bonusaufgabe auf Moodle (insgesamt 13), 1 Punkt nur bei vollständig richtiger Lösung. Der Bonus gilt für die Sessionen Sommer 2027 und Winter 2028.',
    'bn.complex': 'Zwei Sternaufgaben pro Serie, je bis zu 1 Punkt. Ab 8 Punkten gibt es einen Bonus von bis zu 0.25. Laut VVZ steigt der Bonus linear zwischen zwei Punktgrenzen, die die Dozentin festlegt: Die App zeigt den vollen Bonus ab 8 Punkten.',
    'bn.alg1': 'Jeden Freitag (6:00–24:00) ein Quiz, einzeln und ohne Hilfsmittel. Mit 10 bestandenen Quiz: +0.25, darunter anteilmässig.',
    'bn.theoinf': 'Kein Notenbonus: Mit 50% der Übungspunkte (bis zum jeweiligen Termin) bist du zu den zwei freiwilligen Zwischenklausuren zugelassen. Am Semesterende wählst du zwischen der Note der Zwischenklausuren und der Sessionsprüfung.',
    'bn.num1': 'Bonus von 0.25 für aktive Teilnahme an den Übungen und das Vorstellen von Lösungen. Details auf Moodle.',
  });
  Object.assign(S.en, {
    'bn.ana3': 'One bonus exercise per week on Moodle (13 in total), 1 point only for a fully correct solution. The bonus is valid for the Summer 2027 and Winter 2028 sessions.',
    'bn.complex': 'Two starred exercises per sheet, up to 1 point each. With at least 8 points you get a bonus of up to 0.25. According to the VVZ the bonus grows linearly between two point thresholds set by the lecturer: the app shows the full bonus from 8 points.',
    'bn.alg1': 'A quiz every Friday (6:00–24:00), individual and without aids. With 10 passed quizzes: +0.25; fewer give a proportional bonus.',
    'bn.theoinf': 'No grade bonus: with 50% of the exercise points (up to each date) you are admitted to each of the two optional midterms. At the end you choose between the midterm average and the session exam.',
    'bn.num1': 'A 0.25 bonus for actively taking part in the exercise classes and presenting solutions. Details on Moodle.',
  });
})();
(function () {
  const S = window.HUB.STRINGS;
  Object.assign(S.it, {
    'b.guess': 'proposta automatica', 'b.guessHint': 'Regola ricavata in automatico dal testo del sito o del VVZ: controllala qui sotto («Dal sito del corso») e correggila se serve.',
    'pick.catHint': 'Inizia a scrivere: l\'app suggerisce i corsi del semestre nel VVZ e ne prende da sola numero, sito, orario e file.',
  });
  Object.assign(S.de, {
    'b.guess': 'automatischer Vorschlag', 'b.guessHint': 'Regel automatisch aus dem Text der Webseite oder des VVZ abgeleitet: Prüfe sie unten («Von der Kurswebseite») und korrigiere sie bei Bedarf.',
    'pick.catHint': 'Beginne zu tippen: Die App schlägt die Kurse des Semesters aus dem VVZ vor und übernimmt Nummer, Webseite, Stundenplan und Dateien selbst.',
  });
  Object.assign(S.en, {
    'b.guess': 'automatic suggestion', 'b.guessHint': 'Rule derived automatically from the website or VVZ text: check it below («From the course website») and correct it if needed.',
    'pick.catHint': 'Start typing: the app suggests this semester\'s VVZ courses and takes their number, website, timetable and files by itself.',
  });
})();
