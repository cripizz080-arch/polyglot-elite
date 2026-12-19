# Operazioni: persistenza, backup, ripristino, segreti

## Dove vivono i dati

| Dato | Dove | Come si ricostruisce |
|---|---|---|
| Codice, contenuti didattici, migrazioni | repository Git | `git clone` |
| Corsi pubblicati (lezioni, esercizi, testi, vocabolario) | PostgreSQL | `npm run db:setup` li ripubblica dal codice, in modo idempotente |
| Audio degli ascolti | repository Git (`public/audio`, ~1–2 MB per lingua) | `npm run audio:generate` (serve `npm run audio:setup`) |
| Dati degli studenti (account, progressi, ripasso, conversazioni, esami) | PostgreSQL | **solo da un backup** |
| Segreti (chiavi AI, password del database) | variabili d'ambiente / `.env.local` | non sono mai nel repository |

Solo i dati degli studenti vanno protetti con i backup: il resto si ricostruisce dal repository.

## Database persistente

**In locale** usa `docker-compose.yml`. I dati stanno in un volume Docker e sopravvivono ai riavvii:

```bash
docker compose up -d
```

`DATABASE_URL=postgres://postgres:polyglot@localhost:5432/polyglot` in `.env.local`, poi `npm run db:setup`.

**In produzione** usa un PostgreSQL gestito con backup automatici e ripristino a un istante preciso (point-in-time recovery), per esempio Supabase, Neon, Amazon RDS o Google Cloud SQL. L'app non dipende da un fornitore: basta `DATABASE_URL`. Attiva TLS nella stringa di connessione (`?sslmode=require`).

Il container cloud in cui è stato sviluppato il progetto è temporaneo: il suo database serve solo allo sviluppo e ai test.

## Backup

```bash
npm run db:backup
```

- Crea un archivio `pg_dump` compresso in `backups/` (ignorata da Git), per esempio `backups/polyglot-20261219-015800.dump`.
- Verifica che l'archivio si rilegga; in caso contrario esce con errore.
- Tiene gli ultimi 14 archivi (`BACKUP_KEEP`); la cartella si cambia con `BACKUP_DIR`.
- Servono i client PostgreSQL (`pg_dump`, `pg_restore`) della stessa versione principale del server.

Per un backup giornaliero su un server, con cron:

```bash
15 3 * * * cd /srv/polyglot && npm run -s db:backup >> backups/backup.log 2>&1
```

Copia la cartella `backups/` fuori dal server (object storage, un altro disco): un backup sulla stessa macchina non protegge da un guasto della macchina. Gli archivi contengono dati personali: cifrali e limitane l'accesso (GDPR).

## Ripristino

```bash
npm run db:restore -- backups/polyglot-20261219-015800.dump
```

Senza `--yes` mostra soltanto cosa farebbe. Con `--yes` sostituisce il contenuto del database di `DATABASE_URL` con quello dell'archivio, in un'unica transazione: se qualcosa fallisce, il database resta com'era.

```bash
npm run db:restore -- backups/polyglot-20261219-015800.dump --yes
```

Prima di ripristinare fai un backup dello stato attuale. Dopo il ripristino esegui `npm run db:migrate` se l'archivio è più vecchio del codice.

La procedura è stata provata ripristinando lo stesso archivio due volte in un database vuoto: stessi conteggi di righe dell'originale.

## Segreti

- Le chiavi stanno in `.env.local` (in locale) o nelle variabili d'ambiente del server. `.env*` è in `.gitignore`; nel repository c'è solo `.env.example`, senza valori.
- Le chiavi non arrivano mai al browser: tutte le chiamate ai servizi AI partono dal server.
- La CI (`.github/workflows/ci.yml`) non usa segreti: il tutor gira in modalità «non configurato».

## Audio del Listening Lab

L'app non sintetizza audio: i file MP3 degli ascolti sono generati da chi scrive i contenuti e versionati nel repository insieme a `src/content/languages/<lingua>/listening-audio.json`.

1. `npm run audio:setup` (una volta): crea `.venv-tts` con Piper 1.9.2 e faster-whisper, scarica le voci di `content/voices.ts` da Hugging Face (`rhasspy/piper-voices`) e il modello Whisper «small». Servono `python3` e `ffmpeg`. Cartelle `.venv-tts` e `.cache` escluse da Git.
2. `npm run audio:generate -- --lang de` (circa 6 minuti per lingua su CPU): genera solo gli ascolti cambiati, controlla ogni file con Whisper e registra nel manifest la percentuale di parole non riconosciute. `content:validate` (e quindi la pubblicazione) rifiuta un ascolto oltre il 15%.
3. `npm run content:validate`, poi `npm run db:seed` per pubblicare.

Le voci hanno licenze libere (CC0, CC BY, CC BY-SA, Apache 2.0, pubblico dominio), registrate con i crediti in `voices.ts` e mostrate sotto ogni ascolto. Nessuna chiave è necessaria: tutto gira in locale.

## Servizi linguistici: correttore e riconoscitore vocale

Writing Lab e Speaking Studio usano due servizi che girano accanto all'app, sulla stessa macchina o in rete privata. Nessuno dei due è obbligatorio: senza, l'app funziona e dichiara cosa manca.

| Servizio | A cosa serve | Variabile | Senza il servizio |
|---|---|---|---|
| LanguageTool 6.8 (LGPL), porta 8081 | trova errori di grammatica, lessico, ortografia, registro nei testi scritti e nelle trascrizioni | `LANGUAGETOOL_URL` | nessuna correzione automatica; con l'AI configurata resta la revisione AI |
| faster-whisper, modello «small» (MIT), porta 8082 | trascrive le registrazioni dello Speaking Studio con i tempi e l'affidabilità di ogni parola | `STT_URL` (facoltativo `STT_TOKEN`) | la trascrizione la fa il browser (Chrome, Edge, Safari): niente misure di fluidità e pronuncia |

Installazione e avvio:

1. `npm run services:setup` (una volta; servono Java 17+, Maven e python3): scarica LanguageTool da Maven Central in `.cache/languagetool` e crea `.venv-stt` con faster-whisper e il modello in `.cache/hf`.
2. `npm run services:start`: avvia entrambi in primo piano su 127.0.0.1 e li ferma insieme.
3. In `.env.local`: `LANGUAGETOOL_URL=http://127.0.0.1:8081` e `STT_URL=http://127.0.0.1:8082`.

In produzione si avviano come servizi di sistema (systemd o container) non esposti a internet. In alternativa: l'API pubblica di LanguageTool (`LANGUAGETOOL_USERNAME`, `LANGUAGETOOL_API_KEY`; i testi degli studenti escono dal server) e un'API di trascrizione compatibile OpenAI (`STT_PROVIDER=openai` con `OPENAI_API_KEY`, `OPENAI_STT_MODEL`; dà i tempi delle parole ma non la loro affidabilità, quindi niente misura di intelligibilità).

Le registrazioni arrivano al server (al massimo 15 MB), vengono trascritte in memoria e scartate: non sono mai scritte su disco né nel database. Il servizio di trascrizione non registra le richieste nei log. Si conservano solo trascrizione e misure. Il riconoscitore scrive i numeri in lettere (i token con cifre sono soppressi): così una lettura si confronta parola per parola con il testo e le desinenze dei numerali russi e tedeschi restano visibili.

I test non usano i servizi: correttore e riconoscitore sono sostituiti da versioni finte (`setGrammarCheckerForTests`, `setTranscriberForTests`), quindi la CI non li installa.

## Integrazione continua

A ogni push GitHub Actions esegue typecheck, lint, validazione dei contenuti, test unitari e di integrazione su un PostgreSQL reale, build di produzione e test end-to-end.

## Pubblicazione online (Hugging Face Spaces)

L'app online gira in uno Space Docker gratuito di Hugging Face. I file sono in `deploy/huggingface/`; allo Space serve solo il Dockerfile, che clona questo repository al ramo o commit indicato in `ARG COMMIT` (predefinito `main`), prende da lì `start.sh` e `backup.py`, installa PostgreSQL 16, LanguageTool, il riconoscitore Whisper e Node 22, poi fa `npm ci` e `npm run build`. `start.sh` avvia tutto in un solo container: database, migrazioni e contenuti (`db:migrate`, `db:seed`), i due servizi linguistici su 127.0.0.1 e l'app sulla porta 7860.

Il disco di uno Space si azzera a ogni riavvio e lo Space gratuito si sospende dopo 48 ore senza visite. Per non perdere account e progressi `backup.py` salva il database (SQL compresso, `polyglot.sql.gz`) in un dataset privato (`BACKUP_REPO`) ogni `BACKUP_EVERY` secondi (300) solo se è cambiato, e allo spegnimento; all'avvio lo ripristina. Servono il secret `HF_TOKEN` (token con permesso di scrittura) e la variabile `BACKUP_REPO`; senza, l'app parte lo stesso ma i dati non sopravvivono a un riavvio. Se lo Space si ferma in modo brusco si perdono al massimo le modifiche degli ultimi cinque minuti.

L'app va aperta dal suo indirizzo diretto (`https://<utente>-<space>.hf.space`): dentro la pagina di huggingface.co gira in un iframe di un altro sito e il browser può bloccare il cookie di sessione.

Il tutor AI e le valutazioni AI si attivano aggiungendo il secret `ANTHROPIC_API_KEY`; senza, la correzione della scrittura usa LanguageTool e il parlato usa Whisper.

Aggiornare la versione online: Settings → Factory rebuild nello Space ricostruisce l'immagine dall'ultimo `main` (circa 10 minuti); per fissare una versione si scrive un commit in `ARG COMMIT`. Per provare l'immagine prima, `LOCAL_CA=<file CA> bash deploy/huggingface/build-local.sh <commit>` costruisce `polyglot-space` dietro un proxy HTTPS con CA propria; poi `docker run -p 7860:7860 polyglot-space`.
