# Mathe Hub

Web app installabile (PWA) per il Bachelor in matematica all'ETH: corsi del semestre, materiale, serie, bonus,
vecchi esami, video, pianificatore dei crediti e guida alla configurazione. Italiano, tedesco e inglese.

**Indirizzo dell'app: https://mathehub.github.io/** (fino a dicembre 2026 era wsdvvkfjjs-code.github.io/mathe-hub, che ora rimanda qui portando con sé i dati: vedi `js/move.js` e le richieste `/move/*` del server).

Nessuna dipendenza e nessun passo di build: sono solo file statici.

## Struttura
| File | Contenuto |
|---|---|
| `index.html` | Pagina principale |
| `js/data.js` | **Dati**: catalogo dei corsi (regolamento 2024), dettagli dei corsi per semestre, link utili |
| `js/i18n.js`, `js/i18n2.js`, `js/i18n3.js` | Testi dell'interfaccia (it/de/en) |
| `js/guide.js` | Guida alla configurazione (it/de/en) |
| `js/app.js` | Logica dell'app |
| `css/app.css` | Stile (chiaro e scuro) |
| `sw.js` | Service worker: funzionamento offline e aggiornamenti |
| `data/programs.json` | Programmi di studio i cui corsi entrano nel catalogo (oggi: Mathematics Bachelor) |
| `data/overrides.json` | Correzioni a mano per singoli corsi (ora di consegna, Moodle, abbinamenti) |
| `data/catalog/<semkez>.json` | Catalogo del semestre dal VVZ: numero, docenti, sito, orario, esame (creato da `indexer/discover.rb`) |
| `data/courses/<semkez>/<numero>.json` | File, serie e bonus di ogni corso (creati da `indexer/index.rb`) |
| `.github/workflows/index.yml` | Esegue `indexer/index.rb` ogni 3 ore su GitHub Actions |

I dati dell'utente restano solo nel browser (`localStorage`); in Impostazioni si esporta e importa un backup JSON.

## Nuovo semestre
1. Crea il catalogo del nuovo semestre da un computer normale (il VVZ blocca i server di GitHub), per esempio per FS27:
   ```bash
   ruby indexer/discover.rb 2027S
   ```
   Lo script dice quali corsi del catalogo dell'app non ha trovato: se un corso è offerto ma con un titolo diverso,
   aggiungi in `data/overrides.json` `"<numero>": { "plan": "<id>" }` e rilancialo.
2. Fai commit e push: GitHub Actions legge subito i siti dei corsi, e poi ogni 3 ore.
3. Aggiorna in `js/data.js` le date ufficiali ETH (`HUB.ADMIN`) e, se vuoi, le regole del bonus verificate a mano (`HUB.BONUS`);
   per gli altri corsi l'app propone una regola ricavata dal testo del sito.
4. Aumenta la versione in `js/app.js` (`VERSION`), in `sw.js` (`CACHE`) e nei `?v=` di `index.html`.

## Provare in locale
```bash
ruby -run -e httpd eth-hub -p 8765
```
Poi apri http://localhost:8765.

## Notifiche push (server/)
Il server è un Cloudflare Worker gratuito (`server/worker.js`, `server/webpush.js`), con un archivio KV per le iscrizioni
e un timer ogni 15 minuti che invia i promemoria e avvisa dei file nuovi letti da `data/courses/`.
L'indirizzo e la chiave pubblica sono in `js/data.js` (`HUB.PUSH_URL`, `HUB.PUSH_KEY`); la chiave privata è solo su Cloudflare.

Per ripubblicarlo dopo una modifica (serve Node.js):
```bash
cd server && npm install && npx wrangler login && npx wrangler deploy
```
Le chiavi si creano una sola volta con `node keys.mjs | npx wrangler secret put VAPID_PRIVATE`
(poi la chiave pubblica di `vapid-public.txt` va in `wrangler.toml` e in `js/data.js`): cambiarle obbliga tutti a riattivare le notifiche.

## Account, sincronizzazione e messaggi (0.8)
- **Account con passkey** (`server/account.js`): nessuna password né email. Il server verifica le passkey
  (WebAuthn, ES256/RS256) da solo; le sfide sono firmate con il segreto `AUTH_SECRET` (`wrangler secret put AUTH_SECRET`).
  Nel KV: `user:`, `cred:`, `ses:` (sessioni, scadono da sole), `data:` (copia dei dati dell'app con numero di revisione).
  La chiave Moodle non viene mai sincronizzata.
- **Sincronizzazione**: l'app invia le modifiche 6 s dopo l'ultima (subito se va in secondo piano) dicendo su quale
  revisione si basano; se un altro dispositivo ha scritto nel frattempo vince la modifica più recente.
- **Messaggi**: «Scrivi a Mathe Hub» (anche senza account) → `msg:` nel KV. Il gestore li legge in «Messaggi ricevuti».
  Chi è gestore lo decide la variabile `ADMIN_UIDS` in `server/wrangler.toml` (uid dell'account, separati da virgola):
  dopo averla cambiata, `npx wrangler deploy`. Con «Notificami i nuovi messaggi» arriva una notifica per ogni messaggio.
- Il piano gratuito di Cloudflare KV ha 1000 scritture al giorno: basta per qualche decina di utenti.

## Übungsstunde, filtri, tour guidato (0.9)

- **La mia Übungsstunde**: nella Panoramica di ogni corso si sceglie il gruppo di esercitazione. L'indicizzatore (`indexer/groups.rb`) legge le tabelle dei gruppi dai siti dei corsi (giorno, ora, aula, TA); se il sito non le pubblica si inserisce tutto a mano. Il gruppo compare nell'orario e, con il link del TA, i suoi file vanno in cima a «Materiale».
- **Pagina del corso a schede**: Panoramica, Serie, Materiale, Link. Ogni corso ha un colore (scelta nella Panoramica) e una sigla.
- **Filtro delle serie e dei quiz** per stato (tutte, da consegnare, da fare, svolte, consegnate, corrette).
- **Tour guidato** (`js/tour.js`): proposto una volta dopo il primo avvio e avviabile dalla Guida. La Guida ha quattro mini-video fatti di schermate vere dell'app (`media/tour/`, con dati di esempio).
