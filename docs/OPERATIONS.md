# Operazioni: persistenza, backup, ripristino, segreti

## Dove vivono i dati

| Dato | Dove | Come si ricostruisce |
|---|---|---|
| Codice, contenuti didattici, migrazioni | repository Git | `git clone` |
| Corsi pubblicati (lezioni, esercizi, testi, vocabolario) | PostgreSQL | `npm run db:setup` li ripubblica dal codice, in modo idempotente |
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

## Integrazione continua

A ogni push GitHub Actions esegue typecheck, lint, validazione dei contenuti, test unitari e di integrazione su un PostgreSQL reale, build di produzione e test end-to-end.
