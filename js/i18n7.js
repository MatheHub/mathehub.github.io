/* Testi v0.8: account con passkey, sincronizzazione, messaggi. */
(function () {
  const S = window.HUB.STRINGS;
  Object.assign(S.it, {
    'acc.title': 'Account', 'acc.text': 'Con un account semestre, corsi, serie e piano sono uguali su tutti i tuoi dispositivi, senza esportare e importare.',
    'acc.name': 'Nome (lo vedi solo tu e chi legge i tuoi messaggi)', 'acc.namePh': 'Es. Giulia', 'acc.create': 'Crea account con passkey', 'acc.login': 'Accedi con passkey',
    'acc.haveAccount': 'Ho già un account: accedi', 'acc.privacy': 'Niente password né email: entri con Face ID, Touch ID o l\'impronta. La chiave Moodle resta solo su questo dispositivo.',
    'acc.unsupported': 'Questo browser non supporta le passkey: per avere i dati su più dispositivi usa il backup.',
    'acc.as': 'Connesso come <b>{n}</b>', 'acc.synced': 'Sincronizzato {when}', 'acc.pending': 'Modifiche da sincronizzare…', 'acc.syncing': 'Sincronizzo…', 'acc.syncNow': 'Sincronizza ora',
    'acc.passkeys': 'Passkey', 'acc.passkey': 'Passkey', 'acc.addKey': 'Aggiungi una passkey su questo dispositivo',
    'acc.addKeyHint': 'Su iPhone, iPad e Mac la passkey arriva da sola tramite iCloud. Su un dispositivo Android o Windows: accedi una volta col QR mostrato dall\'iPhone, poi aggiungi qui una passkey sua.',
    'acc.logout': 'Esci da questo dispositivo', 'acc.delete': 'Elimina account', 'acc.logoutQ': 'Uscire dall\'account su questo dispositivo? I dati restano qui e sull\'account.',
    'acc.deleteQ': 'Eliminare l\'account e la copia dei dati sul server? I dati su questo dispositivo restano. Non si può annullare.', 'acc.deleted': 'Account eliminato.',
    'acc.pkdelQ': 'Togliere questa passkey? Da quel dispositivo non potrai più accedere con essa.',
    'acc.created': 'Account creato: ora i dati sono salvati anche sull\'account.', 'acc.added': 'Passkey aggiunta.',
    'acc.useRemote': 'L\'account ha già dei dati. Vuoi usare quelli dell\'account su questo dispositivo? (Annulla = tieni quelli di questo dispositivo e salvali sull\'account)',
    'acc.cancelled': 'Operazione annullata.', 'acc.unknown': 'Questa passkey non appartiene a nessun account (forse è stato eliminato).', 'acc.wait': 'Troppi tentativi: riprova tra un po\'.', 'acc.err': 'Non ha funzionato: controlla la rete e riprova.',
    'msg.title': 'Scrivi a Mathe Hub', 'msg.intro': 'Un problema, una domanda, un corso con pagina sbagliata o incompleta, un\'idea: il messaggio arriva al gestore dell\'app e la risposta compare qui.',
    'msg.kind': 'Di cosa si tratta', 'msg.k.bug': 'Qualcosa non funziona', 'msg.k.course': 'Aggiornare la pagina di un corso', 'msg.k.question': 'Domanda', 'msg.k.idea': 'Idea o richiesta',
    'msg.course': 'Corso (se riguarda un corso)', 'msg.noCourse': 'Nessun corso', 'msg.text': 'Messaggio', 'msg.textPh': 'Es. in Algebra I manca la Serie 5, oppure il link delle soluzioni non apre…',
    'msg.contact': 'Contatto (facoltativo)', 'msg.contactPh': 'Email o Telegram, se vuoi una risposta anche fuori dall\'app', 'msg.send': 'Invia',
    'msg.sent': 'Messaggio inviato. La risposta arriverà qui (e con una notifica, se le hai attive).', 'msg.err': 'Invio non riuscito: controlla la rete e riprova.', 'msg.wait': 'Hai mandato molti messaggi: riprova più tardi.',
    'msg.mine': 'I tuoi messaggi', 'msg.reply': 'Risposta', 'msg.waiting': 'In attesa di risposta', 'msg.doneNoReply': 'Letto e sistemato',
    'msg.reportCourse': 'Segnala un problema con questa pagina', 'msg.inbox': 'Messaggi ricevuti', 'msg.open': '{n} da gestire su {all}', 'msg.notAdmin': 'Questa pagina è solo per il gestore dell\'app.',
    'msg.pushMe': 'Notificami i nuovi messaggi su questo dispositivo', 'msg.pushFirst': 'Prima attiva le notifiche in Impostazioni.', 'msg.pushOk': 'Fatto: i nuovi messaggi arriveranno come notifica.',
    'msg.hasPush': 'riceve notifica', 'msg.replyPh': 'Risposta…', 'msg.replyBtn': 'Rispondi', 'msg.markDone': 'Fatto', 'msg.reopen': 'Riapri', 'msg.delQ': 'Eliminare il messaggio?',
  });
  Object.assign(S.de, {
    'acc.title': 'Konto', 'acc.text': 'Mit einem Konto sind Semester, Kurse, Serien und Plan auf allen deinen Geräten gleich, ohne Export und Import.',
    'acc.name': 'Name (siehst nur du und wer deine Nachrichten liest)', 'acc.namePh': 'z. B. Lena', 'acc.create': 'Konto mit Passkey erstellen', 'acc.login': 'Mit Passkey anmelden',
    'acc.haveAccount': 'Ich habe schon ein Konto: anmelden', 'acc.privacy': 'Kein Passwort, keine E-Mail: Du meldest dich mit Face ID, Touch ID oder Fingerabdruck an. Der Moodle-Schlüssel bleibt nur auf diesem Gerät.',
    'acc.unsupported': 'Dieser Browser unterstützt keine Passkeys: Für mehrere Geräte nutze das Backup.',
    'acc.as': 'Angemeldet als <b>{n}</b>', 'acc.synced': 'Synchronisiert {when}', 'acc.pending': 'Änderungen werden synchronisiert…', 'acc.syncing': 'Synchronisiere…', 'acc.syncNow': 'Jetzt synchronisieren',
    'acc.passkeys': 'Passkeys', 'acc.passkey': 'Passkey', 'acc.addKey': 'Passkey auf diesem Gerät hinzufügen',
    'acc.addKeyHint': 'Auf iPhone, iPad und Mac kommt der Passkey automatisch über iCloud. Auf Android oder Windows: einmal mit dem QR-Code vom iPhone anmelden, dann hier einen eigenen Passkey hinzufügen.',
    'acc.logout': 'Auf diesem Gerät abmelden', 'acc.delete': 'Konto löschen', 'acc.logoutQ': 'Auf diesem Gerät abmelden? Die Daten bleiben hier und im Konto.',
    'acc.deleteQ': 'Konto und Datenkopie auf dem Server löschen? Die Daten auf diesem Gerät bleiben. Das lässt sich nicht rückgängig machen.', 'acc.deleted': 'Konto gelöscht.',
    'acc.pkdelQ': 'Diesen Passkey entfernen? Von jenem Gerät kannst du dich damit nicht mehr anmelden.',
    'acc.created': 'Konto erstellt: Die Daten sind jetzt auch im Konto gespeichert.', 'acc.added': 'Passkey hinzugefügt.',
    'acc.useRemote': 'Das Konto hat schon Daten. Sollen die Daten des Kontos auf diesem Gerät verwendet werden? (Abbrechen = die Daten dieses Geräts behalten und ins Konto speichern)',
    'acc.cancelled': 'Abgebrochen.', 'acc.unknown': 'Dieser Passkey gehört zu keinem Konto (vielleicht wurde es gelöscht).', 'acc.wait': 'Zu viele Versuche: Versuche es später nochmals.', 'acc.err': 'Hat nicht geklappt: Prüfe die Verbindung und versuche es nochmals.',
    'msg.title': 'Mathe Hub schreiben', 'msg.intro': 'Ein Problem, eine Frage, ein Kurs mit falscher oder unvollständiger Seite, eine Idee: Die Nachricht geht an den Betreiber der App, die Antwort erscheint hier.',
    'msg.kind': 'Worum geht es', 'msg.k.bug': 'Etwas funktioniert nicht', 'msg.k.course': 'Kursseite aktualisieren', 'msg.k.question': 'Frage', 'msg.k.idea': 'Idee oder Wunsch',
    'msg.course': 'Kurs (falls es um einen Kurs geht)', 'msg.noCourse': 'Kein Kurs', 'msg.text': 'Nachricht', 'msg.textPh': 'Z. B. in Algebra I fehlt Serie 5, oder der Link zu den Lösungen öffnet nicht…',
    'msg.contact': 'Kontakt (freiwillig)', 'msg.contactPh': 'E-Mail oder Telegram, falls du auch ausserhalb der App eine Antwort willst', 'msg.send': 'Senden',
    'msg.sent': 'Nachricht gesendet. Die Antwort kommt hierher (und als Mitteilung, wenn aktiviert).', 'msg.err': 'Senden fehlgeschlagen: Prüfe die Verbindung und versuche es nochmals.', 'msg.wait': 'Du hast viele Nachrichten gesendet: Versuche es später.',
    'msg.mine': 'Deine Nachrichten', 'msg.reply': 'Antwort', 'msg.waiting': 'Wartet auf Antwort', 'msg.doneNoReply': 'Gelesen und erledigt',
    'msg.reportCourse': 'Problem mit dieser Seite melden', 'msg.inbox': 'Erhaltene Nachrichten', 'msg.open': '{n} offen von {all}', 'msg.notAdmin': 'Diese Seite ist nur für den Betreiber der App.',
    'msg.pushMe': 'Neue Nachrichten auf diesem Gerät melden', 'msg.pushFirst': 'Aktiviere zuerst die Mitteilungen in den Einstellungen.', 'msg.pushOk': 'Erledigt: Neue Nachrichten kommen als Mitteilung.',
    'msg.hasPush': 'erhält Mitteilungen', 'msg.replyPh': 'Antwort…', 'msg.replyBtn': 'Antworten', 'msg.markDone': 'Erledigt', 'msg.reopen': 'Wieder öffnen', 'msg.delQ': 'Nachricht löschen?',
  });
  Object.assign(S.en, {
    'acc.title': 'Account', 'acc.text': 'With an account your semester, courses, series and plan are the same on all your devices, without export and import.',
    'acc.name': 'Name (only you and whoever reads your messages see it)', 'acc.namePh': 'e.g. Sam', 'acc.create': 'Create account with passkey', 'acc.login': 'Sign in with passkey',
    'acc.haveAccount': 'I already have an account: sign in', 'acc.privacy': 'No password, no email: you sign in with Face ID, Touch ID or fingerprint. The Moodle key stays on this device only.',
    'acc.unsupported': 'This browser does not support passkeys: to use several devices, use the backup.',
    'acc.as': 'Signed in as <b>{n}</b>', 'acc.synced': 'Synced {when}', 'acc.pending': 'Changes waiting to sync…', 'acc.syncing': 'Syncing…', 'acc.syncNow': 'Sync now',
    'acc.passkeys': 'Passkeys', 'acc.passkey': 'Passkey', 'acc.addKey': 'Add a passkey on this device',
    'acc.addKeyHint': 'On iPhone, iPad and Mac the passkey arrives by itself through iCloud. On Android or Windows: sign in once with the QR code shown by the iPhone, then add a passkey of its own here.',
    'acc.logout': 'Sign out on this device', 'acc.delete': 'Delete account', 'acc.logoutQ': 'Sign out on this device? The data stays here and in the account.',
    'acc.deleteQ': 'Delete the account and the data copy on the server? The data on this device stays. This cannot be undone.', 'acc.deleted': 'Account deleted.',
    'acc.pkdelQ': 'Remove this passkey? That device will no longer be able to sign in with it.',
    'acc.created': 'Account created: your data is now saved in the account too.', 'acc.added': 'Passkey added.',
    'acc.useRemote': 'The account already has data. Use the account\'s data on this device? (Cancel = keep this device\'s data and save it to the account)',
    'acc.cancelled': 'Cancelled.', 'acc.unknown': 'This passkey belongs to no account (maybe it was deleted).', 'acc.wait': 'Too many attempts: try again later.', 'acc.err': 'That did not work: check your connection and try again.',
    'msg.title': 'Write to Mathe Hub', 'msg.intro': 'A problem, a question, a course with a wrong or incomplete page, an idea: the message goes to the app\'s maintainer and the reply shows up here.',
    'msg.kind': 'What is it about', 'msg.k.bug': 'Something does not work', 'msg.k.course': 'Update a course page', 'msg.k.question': 'Question', 'msg.k.idea': 'Idea or request',
    'msg.course': 'Course (if it is about a course)', 'msg.noCourse': 'No course', 'msg.text': 'Message', 'msg.textPh': 'E.g. Algebra I is missing Series 5, or the solutions link does not open…',
    'msg.contact': 'Contact (optional)', 'msg.contactPh': 'Email or Telegram, if you also want a reply outside the app', 'msg.send': 'Send',
    'msg.sent': 'Message sent. The reply will appear here (and as a notification, if they are on).', 'msg.err': 'Sending failed: check your connection and try again.', 'msg.wait': 'You sent many messages: try again later.',
    'msg.mine': 'Your messages', 'msg.reply': 'Reply', 'msg.waiting': 'Waiting for a reply', 'msg.doneNoReply': 'Read and handled',
    'msg.reportCourse': 'Report a problem with this page', 'msg.inbox': 'Received messages', 'msg.open': '{n} open of {all}', 'msg.notAdmin': 'This page is only for the app\'s maintainer.',
    'msg.pushMe': 'Notify me of new messages on this device', 'msg.pushFirst': 'First turn on notifications in Settings.', 'msg.pushOk': 'Done: new messages will arrive as notifications.',
    'msg.hasPush': 'gets notifications', 'msg.replyPh': 'Reply…', 'msg.replyBtn': 'Reply', 'msg.markDone': 'Done', 'msg.reopen': 'Reopen', 'msg.delQ': 'Delete the message?',
  });
  const G = {
    it: ['account', 'Account e messaggi', `<ul><li><b>Account</b> (Impostazioni): crealo con una passkey, cioè Face ID, Touch ID o impronta, senza password né email. Da quel momento i dati si sincronizzano da soli su tutti i dispositivi in cui accedi.</li>
      <li>Su un altro iPhone, iPad o Mac con lo stesso Apple ID la passkey c'è già: tocca <b>Accedi con passkey</b>. Su Android o Windows scegli di usare un altro dispositivo e inquadra il QR con l'iPhone.</li>
      <li><b>Scrivi a Mathe Hub</b> (in Altro, o in fondo alla pagina di un corso): per problemi, domande o una pagina di corso da aggiornare. La risposta compare lì.</li></ul>
      <p class="tip">💡 La chiave Moodle non va mai sull'account: su un nuovo dispositivo collega Moodle di nuovo.</p>`],
    de: ['account', 'Konto und Nachrichten', `<ul><li><b>Konto</b> (Einstellungen): Erstelle es mit einem Passkey, also Face ID, Touch ID oder Fingerabdruck, ohne Passwort und E-Mail. Danach synchronisieren sich die Daten von selbst auf allen Geräten, auf denen du angemeldet bist.</li>
      <li>Auf einem anderen iPhone, iPad oder Mac mit derselben Apple-ID ist der Passkey schon da: Tippe auf <b>Mit Passkey anmelden</b>. Auf Android oder Windows wähle ein anderes Gerät und scanne den QR-Code mit dem iPhone.</li>
      <li><b>Mathe Hub schreiben</b> (unter Mehr oder unten auf einer Kursseite): für Probleme, Fragen oder eine Kursseite, die aktualisiert werden soll. Die Antwort erscheint dort.</li></ul>
      <p class="tip">💡 Der Moodle-Schlüssel kommt nie ins Konto: Auf einem neuen Gerät verbinde Moodle nochmals.</p>`],
    en: ['account', 'Account and messages', `<ul><li><b>Account</b> (Settings): create it with a passkey, that is Face ID, Touch ID or fingerprint, with no password or email. From then on your data syncs by itself on every device where you sign in.</li>
      <li>On another iPhone, iPad or Mac with the same Apple ID the passkey is already there: tap <b>Sign in with passkey</b>. On Android or Windows choose another device and scan the QR code with the iPhone.</li>
      <li><b>Write to Mathe Hub</b> (under More, or at the bottom of a course page): for problems, questions or a course page that needs updating. The reply appears there.</li></ul>
      <p class="tip">💡 The Moodle key never goes into the account: on a new device, connect Moodle again.</p>`],
  };
  for (const l in G) { const s = window.HUB.GUIDE[l].sections, i = s.findIndex((q) => q[0] === 'faq'); s.splice(i < 0 ? s.length : i, 0, G[l]); }
})();
Object.assign(window.HUB.STRINGS.it, { 'c.nextDue': 'Prossima scadenza' });
Object.assign(window.HUB.STRINGS.de, { 'c.nextDue': 'Nächste Abgabe' });
Object.assign(window.HUB.STRINGS.en, { 'c.nextDue': 'Next deadline' });
Object.assign(window.HUB.STRINGS.it, { 'acc.origin': 'Account e messaggi funzionano solo aprendo Mathe Hub dal suo indirizzo: https://wsdvvkfjjs-code.github.io/mathe-hub/' });
Object.assign(window.HUB.STRINGS.de, { 'acc.origin': 'Konto und Nachrichten funktionieren nur, wenn du Mathe Hub über seine Adresse öffnest: https://wsdvvkfjjs-code.github.io/mathe-hub/' });
Object.assign(window.HUB.STRINGS.en, { 'acc.origin': 'Account and messages only work when you open Mathe Hub from its address: https://wsdvvkfjjs-code.github.io/mathe-hub/' });
