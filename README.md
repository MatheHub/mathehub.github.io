# Mathe Hub

Web app installabile (PWA) per il Bachelor in matematica all'ETH: corsi del semestre, materiale, serie, bonus,
vecchi esami, video, pianificatore dei crediti e guida alla configurazione. Italiano, tedesco e inglese.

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
| `data/sources.json` | Pagine dei corsi (e ID VVZ) da leggere ogni semestre |
| `data/index.json` | Elenco dei file e delle scadenze, generato da `indexer/index.rb` |
| `.github/workflows/index.yml` | Esegue l'indicizzatore ogni 3 ore su GitHub Actions |

I dati dell'utente restano solo nel browser (`localStorage`); in Impostazioni si esporta e importa un backup JSON.

## Nuovo semestre
1. In `js/data.js` aggiungi in `HUB.DETAILS` una voce per il nuovo semestre (`'2027S'`, `'2027W'`, …) con numero VVZ,
   `vvzId`, docenti, sito del corso, Moodle e orario.
2. Aggiorna `data/sources.json` (pagine dei corsi e ID VVZ) e in `HUB.BONUS` le regole del bonus.
3. Aggiorna in `HUB.ADMIN` le date ufficiali ETH (dalla pagina «Dates and Deadlines for Students» del calendario accademico).
4. Aumenta la versione in `js/app.js` (`VERSION`), in `sw.js` (`CACHE`) e nei `?v=` di `index.html`.

## Provare in locale
```bash
ruby -run -e httpd eth-hub -p 8765
```
Poi apri http://localhost:8765.
