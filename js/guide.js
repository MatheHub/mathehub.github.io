/* Guida passo-passo per configurare l'app, nelle tre lingue.
   Ogni sezione: [id, titolo, HTML]. */
window.HUB = window.HUB || {};

const SHARE = '<span class="kbd" aria-label="share">⬆︎</span>';

HUB.GUIDE = {
  it: {
    title: 'Guida alla configurazione',
    intro: 'Segui le sezioni in ordine: ognuna richiede pochi minuti. Tocca un titolo per aprirla.',
    sections: [
      ['install-ios', '1. Installa l\'app su iPhone', `
        <ol class="steps">
          <li>Apri questa pagina in <b>Safari</b> (l'app con la bussola blu).</li>
          <li>Tocca il pulsante <b>Condividi</b> ${SHARE} in basso al centro. Se non vedi la barra, tocca una volta in fondo allo schermo.</li>
          <li>Scorri l'elenco verso il basso e tocca <b>Aggiungi alla schermata Home</b>.</li>
          <li>Lascia attiva l'opzione <b>Apri come app web</b>, se c'è, e tocca <b>Aggiungi</b> in alto a destra.</li>
          <li>Da ora apri l'app dall'icona sulla schermata Home, non più da Safari.</li>
        </ol>
        <p class="tip">💡 L'app installata ha una memoria tutta sua: i dati inseriti in Safari prima dell'installazione non ci sono. Installala quindi <b>prima</b> di configurarla.</p>`],
      ['install-ipad', '2. Installa l\'app su iPad', `
        <ol class="steps">
          <li>Apri questa pagina in <b>Safari</b>.</li>
          <li>Tocca <b>Condividi</b> ${SHARE} in alto a destra, accanto alla barra degli indirizzi.</li>
          <li>Tocca <b>Aggiungi alla schermata Home</b> e poi <b>Aggiungi</b>.</li>
          <li>Per avere gli stessi dati dell'iPhone, segui la sezione «Trasferisci i dati su un altro dispositivo».</li>
        </ol>`],
      ['install-android', '3. Installa l\'app su Android', `
        <ol class="steps">
          <li>Apri questa pagina in <b>Chrome</b>.</li>
          <li>Tocca il menu <b>⋮</b> in alto a destra.</li>
          <li>Tocca <b>Installa app</b> (o <b>Aggiungi a schermata Home</b>) e conferma.</li>
          <li>L'icona compare nella schermata Home e nell'elenco delle app.</li>
        </ol>`],
      ['first', '4. Primo avvio', `
        <ol class="steps">
          <li>Scegli la <b>lingua</b>. Puoi cambiarla quando vuoi in <b>Impostazioni</b>.</li>
          <li>Indica <b>in che semestre sei</b>: l'app seleziona in automatico i corsi consigliati.</li>
          <li>Controlla l'elenco dei corsi: tocca un corso per selezionarlo o deselezionarlo. Se un corso manca, usa <b>Aggiungi un corso non in lista</b>.</li>
        </ol>`],
      ['course', '5. Completa la pagina di un corso', `
        <p>Ogni corso ha già i link principali (VVZ, sito del corso, Moodle, video). Alcuni link sono personali o cambiano ogni semestre, per esempio quelli <b>Polybox</b> di docente e TA: aggiungili tu una volta sola.</p>
        <ol class="steps">
          <li>Sul sito del corso (o nell'email del docente) <b>tieni premuto il link</b> Polybox e scegli <b>Copia link</b>.</li>
          <li>Nell'app apri il corso e scorri fino a <b>I miei link</b>.</li>
          <li>Tocca <b>Aggiungi un link</b>, scegli la sezione (per esempio <i>Polybox TA</i>), scrivi un nome e incolla l'indirizzo tenendo premuto nel campo → <b>Incolla</b>.</li>
          <li>Tocca <b>Salva</b>: il link compare nella sezione giusta della pagina.</li>
        </ol>
        <p class="tip">💡 Allo stesso modo puoi aggiungere raccolte di vecchi esami o altro materiale.</p>`],
      ['bonus', '6. Tieni traccia del bonus', `
        <ol class="steps">
          <li>Nella pagina del corso apri la sezione <b>Bonus</b>.</li>
          <li>Scrivi in breve come funziona il bonus (di solito è spiegato sul sito del corso) e la <b>soglia</b> in percentuale.</li>
          <li>Dopo ogni correzione tocca <b>Aggiungi una serie</b> e inserisci i punti ottenuti e i punti massimi.</li>
          <li>L'app calcola il totale e ti dice se sei sopra la soglia.</li>
        </ol>`],
      ['planner', '7. Pianifica i crediti', `
        <ol class="steps">
          <li>Apri la scheda <b>Crediti</b>.</li>
          <li>Per ogni corso spunta <b>Fatto</b> se l'hai superato e <b>Piano</b> se vuoi seguirlo. Puoi cambiare il semestre in cui pensi di seguirlo.</li>
          <li>In alto vedi il riepilogo: per ogni categoria del regolamento quanti crediti hai e quanti ne mancano.</li>
          <li>Per i corsi <b>Science in Perspective</b> aggiungi a mano quelli che ti interessano, perché l'offerta cambia ogni semestre.</li>
        </ol>`],
      ['login', '8. Login ETH più veloce', `
        <p>Moodle, SAM-up, Video Portal, Polybox e myStudies si aprono nel browser e chiedono il login ETH.</p>
        <ul class="steps">
          <li>Quando l'iPhone propone di <b>salvare la password</b>, accetta: le volte successive basta Face ID.</li>
          <li>Su Android, Chrome propone la stessa cosa con Google Password Manager.</li>
          <li>L'app non vede né salva mai la tua password ETH.</li>
        </ul>`],
      ['backup', '9. Trasferisci i dati su un altro dispositivo (e backup)', `
        <p>I tuoi dati (corsi, link, bonus, crediti) restano <b>solo sul dispositivo</b>. Per non perderli e per averli anche sull'iPad:</p>
        <ol class="steps">
          <li>In <b>Impostazioni</b> tocca <b>Esporta backup</b>.</li>
          <li>Salva il file in <b>File → iCloud Drive</b>, oppure mandalo all'altro dispositivo con <b>AirDrop</b>.</li>
          <li>Sull'altro dispositivo apri l'app, vai in <b>Impostazioni → Importa backup</b> e scegli il file.</li>
        </ol>
        <p class="tip">⚠️ Se elimini l'icona dell'app dalla schermata Home, iOS cancella anche i suoi dati. Fai un backup ogni tanto, per esempio a fine semestre.</p>`],
      ['semester', '10. Inizio di un nuovo semestre', `
        <ol class="steps">
          <li>In <b>Impostazioni</b> aggiorna <b>Il mio semestre</b>.</li>
          <li>Tocca <b>Inizia un nuovo semestre</b> e scegli i nuovi corsi.</li>
          <li>Nel pianificatore spunta <b>Fatto</b> per i corsi superati.</li>
        </ol>`],
      ['notif', '11. Notifiche (in arrivo)', `
        <p>In una prossima versione l'app potrà avvisarti quando esce una nuova serie, prima delle scadenze di consegna e per il bonus. Su iPhone le notifiche funzionano solo se l'app è <b>installata sulla schermata Home</b> (sezione 1) e con iOS 16.4 o successivo.</p>`],
      ['faq', 'Problemi frequenti', `
        <dl class="faq">
          <dt>Non vedo le novità dell'app.</dt><dd>Chiudi l'app (scorri verso l'alto dal fondo e togli la scheda) e riaprila.</dd>
          <dt>Un link non funziona più.</dt><dd>Siti e link cambiano ogni semestre: aggiornalo in <b>I miei link</b> e avvisa chi gestisce l'app.</dd>
          <dt>Ho perso i dati.</dt><dd>Importa l'ultimo backup da <b>Impostazioni → Importa backup</b>.</dd>
        </dl>`],
    ],
  },
  de: {
    title: 'Anleitung zur Einrichtung',
    intro: 'Geh die Abschnitte der Reihe nach durch: Jeder dauert nur ein paar Minuten. Tippe auf einen Titel, um ihn zu öffnen.',
    sections: [
      ['install-ios', '1. App auf dem iPhone installieren', `
        <ol class="steps">
          <li>Öffne diese Seite in <b>Safari</b> (die App mit dem blauen Kompass).</li>
          <li>Tippe unten in der Mitte auf <b>Teilen</b> ${SHARE}. Wenn du die Leiste nicht siehst, tippe einmal unten auf den Bildschirm.</li>
          <li>Scrolle nach unten und tippe auf <b>Zum Home-Bildschirm</b>.</li>
          <li>Lass die Option <b>Als Web-App öffnen</b> eingeschaltet, falls vorhanden, und tippe oben rechts auf <b>Hinzufügen</b>.</li>
          <li>Öffne die App ab jetzt über das Symbol auf dem Home-Bildschirm, nicht mehr über Safari.</li>
        </ol>
        <p class="tip">💡 Die installierte App hat einen eigenen Speicher: Daten, die du vorher in Safari eingegeben hast, sind dort nicht vorhanden. Installiere sie also <b>bevor</b> du sie einrichtest.</p>`],
      ['install-ipad', '2. App auf dem iPad installieren', `
        <ol class="steps">
          <li>Öffne diese Seite in <b>Safari</b>.</li>
          <li>Tippe oben rechts neben der Adressleiste auf <b>Teilen</b> ${SHARE}.</li>
          <li>Tippe auf <b>Zum Home-Bildschirm</b> und dann auf <b>Hinzufügen</b>.</li>
          <li>Um dieselben Daten wie auf dem iPhone zu haben, folge dem Abschnitt «Daten auf ein anderes Gerät übertragen».</li>
        </ol>`],
      ['install-android', '3. App auf Android installieren', `
        <ol class="steps">
          <li>Öffne diese Seite in <b>Chrome</b>.</li>
          <li>Tippe oben rechts auf das Menü <b>⋮</b>.</li>
          <li>Tippe auf <b>App installieren</b> (oder <b>Zum Startbildschirm hinzufügen</b>) und bestätige.</li>
          <li>Das Symbol erscheint auf dem Startbildschirm und in der App-Liste.</li>
        </ol>`],
      ['first', '4. Erster Start', `
        <ol class="steps">
          <li>Wähle die <b>Sprache</b>. Du kannst sie jederzeit in den <b>Einstellungen</b> ändern.</li>
          <li>Gib an, <b>in welchem Semester du bist</b>: Die App wählt die empfohlenen Kurse automatisch aus.</li>
          <li>Prüfe die Kursliste: Tippe auf einen Kurs, um ihn an- oder abzuwählen. Fehlt ein Kurs, nutze <b>Kurs hinzufügen, der nicht in der Liste ist</b>.</li>
        </ol>`],
      ['course', '5. Kursseite ergänzen', `
        <p>Jeder Kurs hat schon die wichtigsten Links (VVZ, Kurswebseite, Moodle, Videos). Manche Links sind persönlich oder ändern jedes Semester, zum Beispiel die <b>Polybox</b>-Links der Dozierenden und TAs: Füge sie einmal selbst hinzu.</p>
        <ol class="steps">
          <li>Auf der Kurswebseite (oder in der E-Mail) den Polybox-Link <b>gedrückt halten</b> und <b>Link kopieren</b> wählen.</li>
          <li>In der App den Kurs öffnen und bis <b>Meine Links</b> scrollen.</li>
          <li>Auf <b>Link hinzufügen</b> tippen, den Bereich wählen (zum Beispiel <i>Polybox TAs</i>), einen Namen schreiben und die Adresse einfügen (Feld gedrückt halten → <b>Einsetzen</b>).</li>
          <li>Auf <b>Speichern</b> tippen: Der Link erscheint im passenden Bereich der Seite.</li>
        </ol>
        <p class="tip">💡 Genauso kannst du Prüfungssammlungen oder anderes Material hinzufügen.</p>`],
      ['bonus', '6. Bonus verfolgen', `
        <ol class="steps">
          <li>Öffne auf der Kursseite den Abschnitt <b>Bonus</b>.</li>
          <li>Schreib kurz, wie der Bonus funktioniert (steht meist auf der Kurswebseite), und die <b>Schwelle</b> in Prozent.</li>
          <li>Tippe nach jeder Korrektur auf <b>Serie hinzufügen</b> und trage die erreichten und die maximalen Punkte ein.</li>
          <li>Die App rechnet das Total aus und zeigt, ob du über der Schwelle bist.</li>
        </ol>`],
      ['planner', '7. Credits planen', `
        <ol class="steps">
          <li>Öffne den Tab <b>Credits</b>.</li>
          <li>Hake bei jedem Kurs <b>Erledigt</b> an, wenn du ihn bestanden hast, und <b>Plan</b>, wenn du ihn belegen willst. Du kannst das geplante Semester ändern.</li>
          <li>Oben siehst du die Übersicht: pro Kategorie des Reglements, wie viele Credits du hast und wie viele fehlen.</li>
          <li>Kurse aus <b>Wissenschaft im Kontext</b> fügst du selbst hinzu, weil das Angebot jedes Semester ändert.</li>
        </ol>`],
      ['login', '8. Schneller ETH-Login', `
        <p>Moodle, SAM-up, Video Portal, Polybox und myStudies öffnen sich im Browser und verlangen den ETH-Login.</p>
        <ul class="steps">
          <li>Wenn das iPhone anbietet, das <b>Passwort zu sichern</b>, nimm an: Danach genügt Face ID.</li>
          <li>Auf Android bietet Chrome dasselbe mit dem Google Passwortmanager an.</li>
          <li>Die App sieht und speichert dein ETH-Passwort nie.</li>
        </ul>`],
      ['backup', '9. Daten auf ein anderes Gerät übertragen (und Backup)', `
        <p>Deine Daten (Kurse, Links, Bonus, Credits) bleiben <b>nur auf dem Gerät</b>. Damit nichts verloren geht und du sie auch auf dem iPad hast:</p>
        <ol class="steps">
          <li>Tippe in den <b>Einstellungen</b> auf <b>Backup exportieren</b>.</li>
          <li>Sichere die Datei in <b>Dateien → iCloud Drive</b> oder schicke sie per <b>AirDrop</b> aufs andere Gerät.</li>
          <li>Öffne auf dem anderen Gerät die App, geh zu <b>Einstellungen → Backup importieren</b> und wähle die Datei.</li>
        </ol>
        <p class="tip">⚠️ Wenn du das App-Symbol vom Home-Bildschirm löschst, löscht iOS auch ihre Daten. Mach ab und zu ein Backup, zum Beispiel am Semesterende.</p>`],
      ['semester', '10. Beginn eines neuen Semesters', `
        <ol class="steps">
          <li>Aktualisiere in den <b>Einstellungen</b> <b>Mein Semester</b>.</li>
          <li>Tippe auf <b>Neues Semester beginnen</b> und wähle die neuen Kurse.</li>
          <li>Hake im Planer <b>Erledigt</b> für bestandene Kurse an.</li>
        </ol>`],
      ['notif', '11. Benachrichtigungen (folgen bald)', `
        <p>In einer nächsten Version kann dich die App benachrichtigen, wenn eine neue Serie erscheint, vor Abgabeterminen und für den Bonus. Auf dem iPhone funktionieren Benachrichtigungen nur, wenn die App <b>auf dem Home-Bildschirm installiert</b> ist (Abschnitt 1), ab iOS 16.4.</p>`],
      ['faq', 'Häufige Probleme', `
        <dl class="faq">
          <dt>Ich sehe die Neuerungen der App nicht.</dt><dd>Schliesse die App (vom unteren Rand nach oben wischen und wegschieben) und öffne sie neu.</dd>
          <dt>Ein Link funktioniert nicht mehr.</dt><dd>Webseiten und Links ändern jedes Semester: Aktualisiere ihn unter <b>Meine Links</b> und sag es der Person, die die App betreut.</dd>
          <dt>Meine Daten sind weg.</dt><dd>Importiere das letzte Backup unter <b>Einstellungen → Backup importieren</b>.</dd>
        </dl>`],
    ],
  },
  en: {
    title: 'Setup guide',
    intro: 'Go through the sections in order: each takes a few minutes. Tap a title to open it.',
    sections: [
      ['install-ios', '1. Install the app on iPhone', `
        <ol class="steps">
          <li>Open this page in <b>Safari</b> (the app with the blue compass).</li>
          <li>Tap the <b>Share</b> button ${SHARE} at the bottom centre. If you don't see the bar, tap once at the bottom of the screen.</li>
          <li>Scroll down the list and tap <b>Add to Home Screen</b>.</li>
          <li>Leave <b>Open as Web App</b> switched on, if it is there, and tap <b>Add</b> at the top right.</li>
          <li>From now on, open the app from its Home Screen icon, not from Safari.</li>
        </ol>
        <p class="tip">💡 The installed app has its own storage: anything you entered in Safari before installing is not there. So install it <b>before</b> setting it up.</p>`],
      ['install-ipad', '2. Install the app on iPad', `
        <ol class="steps">
          <li>Open this page in <b>Safari</b>.</li>
          <li>Tap <b>Share</b> ${SHARE} at the top right, next to the address bar.</li>
          <li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li>
          <li>To have the same data as on your iPhone, follow the section «Move your data to another device».</li>
        </ol>`],
      ['install-android', '3. Install the app on Android', `
        <ol class="steps">
          <li>Open this page in <b>Chrome</b>.</li>
          <li>Tap the <b>⋮</b> menu at the top right.</li>
          <li>Tap <b>Install app</b> (or <b>Add to Home screen</b>) and confirm.</li>
          <li>The icon appears on your Home screen and in the app list.</li>
        </ol>`],
      ['first', '4. First launch', `
        <ol class="steps">
          <li>Choose the <b>language</b>. You can change it any time in <b>Settings</b>.</li>
          <li>Say <b>which semester you are in</b>: the app selects the recommended courses for you.</li>
          <li>Check the course list: tap a course to select or deselect it. If a course is missing, use <b>Add a course that is not listed</b>.</li>
        </ol>`],
      ['course', '5. Complete a course page', `
        <p>Every course already has the main links (VVZ, course website, Moodle, videos). Some links are personal or change every semester, such as the lecturer's and TAs' <b>Polybox</b> links: add them yourself once.</p>
        <ol class="steps">
          <li>On the course website (or in the lecturer's email), <b>press and hold</b> the Polybox link and choose <b>Copy Link</b>.</li>
          <li>In the app, open the course and scroll to <b>My links</b>.</li>
          <li>Tap <b>Add a link</b>, pick the section (for example <i>TAs' Polybox</i>), type a name and paste the address (press and hold in the field → <b>Paste</b>).</li>
          <li>Tap <b>Save</b>: the link appears in the right section of the page.</li>
        </ol>
        <p class="tip">💡 You can add old exam collections or other material the same way.</p>`],
      ['bonus', '6. Track the bonus', `
        <ol class="steps">
          <li>On the course page, open the <b>Bonus</b> section.</li>
          <li>Write briefly how the bonus works (usually explained on the course website) and the <b>threshold</b> as a percentage.</li>
          <li>After each correction, tap <b>Add a sheet</b> and enter the points you got and the maximum points.</li>
          <li>The app adds them up and tells you whether you are above the threshold.</li>
        </ol>`],
      ['planner', '7. Plan your credits', `
        <ol class="steps">
          <li>Open the <b>Credits</b> tab.</li>
          <li>For each course, tick <b>Done</b> if you passed it and <b>Plan</b> if you intend to take it. You can change the semester you plan to take it in.</li>
          <li>At the top you see the summary: for each category of the regulations, how many credits you have and how many are missing.</li>
          <li>Add <b>Science in Perspective</b> courses yourself, because the offering changes every semester.</li>
        </ol>`],
      ['login', '8. Faster ETH login', `
        <p>Moodle, SAM-up, the Video Portal, Polybox and myStudies open in the browser and ask for your ETH login.</p>
        <ul class="steps">
          <li>When your iPhone offers to <b>save the password</b>, accept: next time Face ID is enough.</li>
          <li>On Android, Chrome offers the same with Google Password Manager.</li>
          <li>The app never sees or stores your ETH password.</li>
        </ul>`],
      ['backup', '9. Move your data to another device (and back it up)', `
        <p>Your data (courses, links, bonus, credits) stays <b>on the device only</b>. To keep it safe and to have it on your iPad too:</p>
        <ol class="steps">
          <li>In <b>Settings</b>, tap <b>Export backup</b>.</li>
          <li>Save the file to <b>Files → iCloud Drive</b>, or send it to the other device with <b>AirDrop</b>.</li>
          <li>On the other device, open the app, go to <b>Settings → Import backup</b> and choose the file.</li>
        </ol>
        <p class="tip">⚠️ If you delete the app's icon from the Home Screen, iOS deletes its data too. Make a backup now and then, for example at the end of each semester.</p>`],
      ['semester', '10. Starting a new semester', `
        <ol class="steps">
          <li>In <b>Settings</b>, update <b>My semester</b>.</li>
          <li>Tap <b>Start a new semester</b> and choose the new courses.</li>
          <li>In the planner, tick <b>Done</b> for the courses you passed.</li>
        </ol>`],
      ['notif', '11. Notifications (coming soon)', `
        <p>In a later version the app will be able to notify you when a new exercise sheet comes out, before submission deadlines and about the bonus. On iPhone, notifications only work if the app is <b>installed on the Home Screen</b> (section 1), on iOS 16.4 or later.</p>`],
      ['faq', 'Common problems', `
        <dl class="faq">
          <dt>I don't see the app's new features.</dt><dd>Close the app (swipe up from the bottom and swipe it away) and open it again.</dd>
          <dt>A link no longer works.</dt><dd>Websites and links change every semester: update it in <b>My links</b> and tell whoever maintains the app.</dd>
          <dt>My data is gone.</dt><dd>Import your latest backup from <b>Settings → Import backup</b>.</dd>
        </dl>`],
    ],
  },
};

/* Sezioni della Fase 2: serie, orario, scadenze e promemoria. */
(function () {
  const extra = {
    it: {
      bonus: ['bonus', 'Tieni traccia del bonus', `
        <ol class="steps">
          <li>Nella pagina del corso apri la sezione <b>Bonus</b>.</li>
          <li>Scrivi in breve come funziona il bonus (di solito è spiegato sul sito del corso) e la <b>soglia</b> in percentuale.</li>
          <li>Dopo ogni correzione inserisci i punti nella serie corrispondente (sezione <b>Serie</b>): l'app calcola il totale e ti dice se sei sopra la soglia.</li>
        </ol>`],
      add: [
        ['series', 'Checklist delle serie', `
          <ol class="steps">
            <li>Nella pagina del corso, sezione <b>Serie</b>, tocca <b>⚡ Genera le serie settimanali</b>.</li>
            <li>Inserisci la <b>prima scadenza</b> (giorno e ora di consegna della Serie 1) e quante serie ci sono: l'app crea tutte le serie, una a settimana.</li>
            <li>Tocca lo <b>stato</b> di una serie per farlo avanzare: <i>Da fare → Svolta → Consegnata → Corretta</i>.</li>
            <li>Se una scadenza cambia (vacanze, settimana di ripasso), correggila direttamente nella serie.</li>
          </ol>`],
        ['timetable', 'Orario settimanale', `
          <p>La scheda <b>Orario</b> mostra già le lezioni dei tuoi corsi prese dal VVZ.</p>
          <ol class="steps">
            <li>Per aggiungere la tua <b>Übungsstunde</b> tocca <b>Aggiungi un'ora</b>, scegli corso, giorno, orario e aula.</li>
            <li>In alternativa importa l'orario completo da <b>myStudies</b>: esportalo come file <b>.ics</b>, poi in <b>Orario</b> tocca <b>Importa</b> e scegli il file.</li>
            <li>Nella scheda <b>Corsi</b> trovi ogni giorno le lezioni di oggi.</li>
          </ol>`],
        ['deadlines', 'Scadenze e promemoria', `
          <p>La scheda <b>Scadenze</b> raccoglie le consegne delle serie e le date ufficiali dell'ETH (iscrizione agli esami, ritiro, sessioni, inizio del semestre…).</p>
          <ol class="steps">
            <li>Scegli quando vuoi essere avvisato per le serie e per le date ETH.</li>
            <li>Tocca <b>📅 Aggiungi al Calendario</b> e conferma con <b>Aggiungi tutti</b>: le scadenze finiscono nell'app Calendario con i loro avvisi.</li>
            <li>Quando aggiungi nuove serie, tocca di nuovo il pulsante: vengono aggiunte solo quelle nuove.</li>
          </ol>
          <p class="tip">💡 Su iPhone controlla in <b>Impostazioni → Calendario</b> che le notifiche del Calendario siano attive.</p>`],
      ],
      notif: ['notif', 'Notifiche automatiche (in arrivo)', `
        <p>Per ora i promemoria passano dal <b>Calendario</b> (sezione «Scadenze e promemoria»). In una prossima versione l'app potrà anche avvisarti appena esce una nuova serie. Su iPhone queste notifiche funzioneranno solo con l'app <b>installata sulla schermata Home</b> e con iOS 16.4 o successivo.</p>`],
    },
    de: {
      bonus: ['bonus', 'Bonus verfolgen', `
        <ol class="steps">
          <li>Öffne auf der Kursseite den Abschnitt <b>Bonus</b>.</li>
          <li>Schreib kurz, wie der Bonus funktioniert (steht meist auf der Kurswebseite), und die <b>Schwelle</b> in Prozent.</li>
          <li>Trage nach jeder Korrektur die Punkte bei der entsprechenden Serie ein (Abschnitt <b>Serien</b>): Die App rechnet das Total aus und zeigt, ob du über der Schwelle bist.</li>
        </ol>`],
      add: [
        ['series', 'Checkliste der Serien', `
          <ol class="steps">
            <li>Tippe auf der Kursseite im Abschnitt <b>Serien</b> auf <b>⚡ Wöchentliche Serien erzeugen</b>.</li>
            <li>Gib die <b>erste Abgabe</b> (Tag und Uhrzeit der Serie 1) und die Anzahl Serien ein: Die App erstellt alle Serien, eine pro Woche.</li>
            <li>Tippe auf den <b>Status</b> einer Serie, um ihn weiterzuschalten: <i>Offen → Gelöst → Abgegeben → Korrigiert</i>.</li>
            <li>Ändert sich eine Abgabe (Ferien, Repetitionswoche), korrigiere sie direkt bei der Serie.</li>
          </ol>`],
        ['timetable', 'Wochenplan', `
          <p>Der Tab <b>Stundenplan</b> zeigt schon die Vorlesungen deiner Kurse aus dem VVZ.</p>
          <ol class="steps">
            <li>Für deine <b>Übungsstunde</b> tippe auf <b>Lektion hinzufügen</b> und wähle Kurs, Tag, Zeit und Raum.</li>
            <li>Oder importiere den ganzen Stundenplan aus <b>myStudies</b>: Exportiere ihn als <b>.ics</b>-Datei, tippe im <b>Stundenplan</b> auf <b>Importieren</b> und wähle die Datei.</li>
            <li>Im Tab <b>Kurse</b> siehst du jeden Tag die heutigen Lektionen.</li>
          </ol>`],
        ['deadlines', 'Termine und Erinnerungen', `
          <p>Der Tab <b>Termine</b> sammelt die Abgaben der Serien und die offiziellen ETH-Termine (Prüfungsanmeldung, Abmeldung, Sessionen, Semesterbeginn…).</p>
          <ol class="steps">
            <li>Wähle, wann du für Serien und ETH-Termine erinnert werden willst.</li>
            <li>Tippe auf <b>📅 Zum Kalender hinzufügen</b> und bestätige mit <b>Alle hinzufügen</b>: Die Termine landen mit Erinnerungen in der Kalender-App.</li>
            <li>Wenn du neue Serien erfasst, tippe erneut: Es werden nur die neuen hinzugefügt.</li>
          </ol>
          <p class="tip">💡 Prüfe auf dem iPhone unter <b>Einstellungen → Kalender</b>, dass Mitteilungen des Kalenders eingeschaltet sind.</p>`],
      ],
      notif: ['notif', 'Automatische Benachrichtigungen (folgen bald)', `
        <p>Vorerst laufen die Erinnerungen über den <b>Kalender</b> (Abschnitt «Termine und Erinnerungen»). In einer nächsten Version kann dich die App auch benachrichtigen, sobald eine neue Serie erscheint. Auf dem iPhone funktioniert das nur, wenn die App <b>auf dem Home-Bildschirm installiert</b> ist, ab iOS 16.4.</p>`],
    },
    en: {
      bonus: ['bonus', 'Track the bonus', `
        <ol class="steps">
          <li>On the course page, open the <b>Bonus</b> section.</li>
          <li>Write briefly how the bonus works (usually explained on the course website) and the <b>threshold</b> as a percentage.</li>
          <li>After each correction, enter the points in the matching sheet (<b>Exercise sheets</b> section): the app adds them up and tells you whether you are above the threshold.</li>
        </ol>`],
      add: [
        ['series', 'Exercise sheet checklist', `
          <ol class="steps">
            <li>On the course page, in <b>Exercise sheets</b>, tap <b>⚡ Generate weekly sheets</b>.</li>
            <li>Enter the <b>first deadline</b> (day and time Sheet 1 is due) and how many sheets there are: the app creates all of them, one per week.</li>
            <li>Tap a sheet's <b>status</b> to move it on: <i>To do → Solved → Submitted → Corrected</i>.</li>
            <li>If a deadline changes (holidays, revision week), edit it directly in the sheet.</li>
          </ol>`],
        ['timetable', 'Weekly timetable', `
          <p>The <b>Timetable</b> tab already shows your courses' lectures from the VVZ.</p>
          <ol class="steps">
            <li>To add your <b>exercise class</b>, tap <b>Add a lesson</b> and pick course, day, time and room.</li>
            <li>Or import your whole timetable from <b>myStudies</b>: export it as an <b>.ics</b> file, then in <b>Timetable</b> tap <b>Import</b> and choose the file.</li>
            <li>The <b>Courses</b> tab shows today's lessons every day.</li>
          </ol>`],
        ['deadlines', 'Deadlines and reminders', `
          <p>The <b>Deadlines</b> tab collects exercise submissions and official ETH dates (exam registration, deregistration, sessions, semester start…).</p>
          <ol class="steps">
            <li>Choose when you want to be reminded about sheets and about ETH dates.</li>
            <li>Tap <b>📅 Add to Calendar</b> and confirm with <b>Add All</b>: the deadlines go into the Calendar app with their reminders.</li>
            <li>When you add new sheets, tap the button again: only the new ones are added.</li>
          </ol>
          <p class="tip">💡 On iPhone, check in <b>Settings → Calendar</b> that Calendar notifications are on.</p>`],
      ],
      notif: ['notif', 'Automatic notifications (coming soon)', `
        <p>For now, reminders go through your <b>Calendar</b> (section «Deadlines and reminders»). In a later version the app will also be able to notify you as soon as a new sheet comes out. On iPhone this only works with the app <b>installed on the Home Screen</b>, on iOS 16.4 or later.</p>`],
    },
  };
  for (const l in extra) {
    const s = HUB.GUIDE[l].sections, x = extra[l];
    const bi = s.findIndex((q) => q[0] === 'bonus'); s[bi] = x.bonus; s.splice(bi + 1, 0, ...x.add);
    const ni = s.findIndex((q) => q[0] === 'notif'); s[ni] = x.notif;
  }
})();

/* Versione 0.3: file dei corsi, bonus con regole per corso, date d'esame. */
(function () {
  const v3 = {
    it: {
      bonus: ['bonus', 'Tieni traccia del bonus', `
        <p>Ogni corso ha la sua regola: nella sezione <b>Bonus</b> trovi già quella del tuo corso, letta dal sito e dal VVZ (per esempio «+0.25 con 10 quiz superati, in proporzione se sono meno»).</p>
        <ol class="steps">
          <li>Se il bonus viene dalle <b>serie</b>, inserisci i punti di ogni serie corretta nella sezione <b>Serie</b>.</li>
          <li>Se viene da <b>quiz o esercizi bonus</b> (Moodle, Metaphor…), tocca <b>Crea i quiz</b> e segna ogni quiz come <i>Superato</i> o <i>Non superato</i>.</li>
          <li>L'app calcola i punti e il bonus sul voto che hai già guadagnato.</li>
          <li>In <b>📄 Dal sito del corso</b> c'è il testo originale, aggiornato da solo: se cambia, compare un avviso. In <b>⚙️ Modifica la regola</b> puoi correggerla.</li>
        </ol>`],
      files: ['files', 'File del corso: serie, soluzioni, appunti ed esami', `
        <p>Ogni poche ore l'app legge i siti pubblici dei corsi e le cartelle Polybox degli assistenti e prepara l'elenco dei file: li apri con un tocco dalla pagina del corso.</p>
        <ul>
          <li><b>Materiale</b>: appunti, script e slide.</li>
          <li><b>Serie</b>: le serie vengono aggiunte da sole con la loro scadenza, con i link 📄 al testo e ✅ alla soluzione.</li>
          <li><b>Polybox</b>: i file degli assistenti, divisi per persona.</li>
          <li><b>Vecchi esami</b>: quelli pubblicati sul sito del corso.</li>
        </ul>
        <p>I file nuovi hanno l'etichetta <b>nuovo</b>, e nella lista dei corsi vedi quanti ne sono usciti dall'ultima volta.</p>
        <p class="tip">💡 I file su Moodle richiedono il login, quindi l'app non può elencarli: per quei corsi trovi il link a Moodle.</p>`],
      exam: ['exam', 'Date degli esami', `
        <ol class="steps">
          <li>Quando esce il piano degli esami su <b>myStudies</b>, apri la pagina del corso e inserisci in <b>🎯 Esame</b> data, ora e aula.</li>
          <li>Gli esami compaiono in <b>Scadenze</b> con il conto alla rovescia.</li>
          <li>Con <b>📅 Aggiungi al Calendario</b> finiscono nel Calendario con due promemoria (quello che scegli e il giorno prima).</li>
        </ol>`],
    },
    de: {
      bonus: ['bonus', 'Bonus verfolgen', `
        <p>Jeder Kurs hat seine eigene Regel: Im Abschnitt <b>Bonus</b> steht schon die Regel deines Kurses, gelesen von der Kurswebseite und aus dem VVZ (zum Beispiel «+0.25 mit 10 bestandenen Quiz, darunter proportional»).</p>
        <ol class="steps">
          <li>Kommt der Bonus aus den <b>Serien</b>, trage bei jeder korrigierten Serie die Punkte ein (Abschnitt <b>Serien</b>).</li>
          <li>Kommt er aus <b>Quiz oder Bonusaufgaben</b> (Moodle, Metaphor…), tippe auf <b>Quiz erstellen</b> und markiere jedes Quiz als <i>Bestanden</i> oder <i>Nicht bestanden</i>.</li>
          <li>Die App rechnet die Punkte und den bereits erreichten Notenbonus aus.</li>
          <li>Unter <b>📄 Von der Kurswebseite</b> steht der Originaltext, automatisch aktualisiert: Ändert er sich, erscheint ein Hinweis. Unter <b>⚙️ Regel bearbeiten</b> kannst du sie anpassen.</li>
        </ol>`],
      files: ['files', 'Kursdateien: Serien, Lösungen, Skripte und Prüfungen', `
        <p>Alle paar Stunden liest die App die öffentlichen Kurswebseiten und die Polybox-Ordner der Assistierenden und erstellt die Dateiliste: Du öffnest die Dateien mit einem Tipp auf der Kursseite.</p>
        <ul>
          <li><b>Material</b>: Notizen, Skript und Folien.</li>
          <li><b>Serien</b>: werden mit ihrer Abgabe automatisch hinzugefügt, mit Links 📄 zu den Aufgaben und ✅ zur Lösung.</li>
          <li><b>Polybox</b>: die Dateien der Assistierenden, nach Person geordnet.</li>
          <li><b>Alte Prüfungen</b>: die auf der Kurswebseite veröffentlichten.</li>
        </ul>
        <p>Neue Dateien sind mit <b>neu</b> markiert, und in der Kursliste siehst du, wie viele seit dem letzten Mal dazugekommen sind.</p>
        <p class="tip">💡 Dateien auf Moodle brauchen ein Login, deshalb kann die App sie nicht auflisten: Für diese Kurse gibt es den Link zu Moodle.</p>`],
      exam: ['exam', 'Prüfungsdaten', `
        <ol class="steps">
          <li>Sobald der Prüfungsplan auf <b>myStudies</b> erscheint, öffne die Kursseite und trage unter <b>🎯 Prüfung</b> Datum, Zeit und Raum ein.</li>
          <li>Die Prüfungen erscheinen unter <b>Termine</b> mit Countdown.</li>
          <li>Mit <b>📅 Zum Kalender hinzufügen</b> landen sie mit zwei Erinnerungen im Kalender (die gewählte und am Vortag).</li>
        </ol>`],
    },
    en: {
      bonus: ['bonus', 'Track the bonus', `
        <p>Every course has its own rule: the <b>Bonus</b> section already shows your course's rule, read from the course website and the VVZ (for example «+0.25 with 10 passed quizzes, proportional below»).</p>
        <ol class="steps">
          <li>If the bonus comes from the <b>exercise sheets</b>, enter the points of each corrected sheet in <b>Exercise sheets</b>.</li>
          <li>If it comes from <b>quizzes or bonus exercises</b> (Moodle, Metaphor…), tap <b>Create quizzes</b> and mark each one as <i>Passed</i> or <i>Failed</i>.</li>
          <li>The app adds up the points and the grade bonus you have already earned.</li>
          <li><b>📄 From the course website</b> shows the original text, updated automatically: if it changes you get a notice. In <b>⚙️ Edit the rule</b> you can correct it.</li>
        </ol>`],
      files: ['files', 'Course files: sheets, solutions, notes and exams', `
        <p>Every few hours the app reads the public course websites and the teaching assistants' Polybox folders and builds the file list: open any file with one tap from the course page.</p>
        <ul>
          <li><b>Material</b>: notes, script and slides.</li>
          <li><b>Exercise sheets</b>: added automatically with their due date, with links 📄 to the sheet and ✅ to the solution.</li>
          <li><b>Polybox</b>: the assistants' files, grouped by person.</li>
          <li><b>Old exams</b>: those published on the course website.</li>
        </ul>
        <p>New files are tagged <b>new</b>, and the course list shows how many appeared since your last visit.</p>
        <p class="tip">💡 Files on Moodle need a login, so the app cannot list them: for those courses you get the Moodle link.</p>`],
      exam: ['exam', 'Exam dates', `
        <ol class="steps">
          <li>When your exam schedule appears on <b>myStudies</b>, open the course page and enter date, time and room under <b>🎯 Exam</b>.</li>
          <li>Exams show up in <b>Deadlines</b> with a countdown.</li>
          <li>With <b>📅 Add to Calendar</b> they go into Calendar with two reminders (the one you choose and the day before).</li>
        </ol>`],
    },
  };
  for (const l in v3) {
    const s = HUB.GUIDE[l].sections, x = v3[l];
    const bi = s.findIndex((q) => q[0] === 'bonus'); s[bi] = x.bonus;
    const ci = s.findIndex((q) => q[0] === 'course'); s.splice(ci + 1, 0, x.files);
    const di = s.findIndex((q) => q[0] === 'deadlines'); s.splice(di + 1, 0, x.exam);
    // La checklist ora si riempie da sola: lo diciamo all'inizio della sezione.
    const si = s.findIndex((q) => q[0] === 'series');
    if (si >= 0) s[si] = [s[si][0], s[si][1], ({ it: '<p>Per i corsi con un sito pubblico le serie compaiono da sole, con la scadenza. Per gli altri:</p>', de: '<p>Bei Kursen mit öffentlicher Webseite erscheinen die Serien von selbst, mit Abgabetermin. Für die anderen:</p>', en: '<p>For courses with a public website the sheets appear by themselves, with their due date. For the others:</p>' })[l] + s[si][2]];
  }
})();
