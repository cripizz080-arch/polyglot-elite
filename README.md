# Polyglot Elite

Piattaforma per imparare **inglese, spagnolo, tedesco e russo** dal livello A0 al C2, con un percorso indipendente per ogni lingua, un modello dell'apprendente basato sulle prestazioni reali, la ripetizione dilazionata (FSRS) e un tutor AI.

Il livello mostrato dall'app è una **stima**, non una certificazione QCER ufficiale.

Documentazione:

| Documento | Contenuto |
|---|---|
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | Stato attuale: cosa funziona, cosa manca, problemi noti, prossimi passi |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Le 8 milestone e il loro stato |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architettura, motori didattici, sicurezza, decisioni |
| [docs/DATABASE.md](docs/DATABASE.md) | Schema dati e migrazioni |
| [docs/AI_SYSTEM.md](docs/AI_SYSTEM.md) | Tutor AI: provider, configurazione, costi, limiti |
| [docs/CONTENT_GUIDELINES.md](docs/CONTENT_GUIDELINES.md) | Come si scrivono, validano e pubblicano i contenuti, testi del Reading Studio compresi |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Database persistente, backup e ripristino, segreti, integrazione continua |

## Requisiti

- Node.js 22 o successivo
- PostgreSQL 15 o successivo

## Avvio in locale

```bash
npm install
```

```bash
cp .env.example .env.local
```

Modifica `DATABASE_URL` in `.env.local` se il tuo PostgreSQL non è su `localhost:5432` con utente `postgres`, poi crea il database:

```bash
createdb polyglot
```

```bash
npm run db:setup
```

```bash
npm run dev
```

L'app è su http://localhost:3000.

`db:setup` applica le migrazioni e pubblica i contenuti dei corsi. Rieseguirlo è sicuro: la pubblicazione è idempotente e aggiorna solo i contenuti cambiati.

## Integrazioni esterne (tutte opzionali)

Nessuna chiave va mai nel codice o nel repository: solo in `.env.local` (escluso da git) o nelle variabili d'ambiente del server.

| Servizio | Variabili | Senza configurazione |
|---|---|---|
| Tutor AI (Anthropic o compatibile OpenAI) | `AI_PROVIDER`, `ANTHROPIC_API_KEY` oppure `OPENAI_API_KEY`, `OPENAI_BASE_URL` | La sezione AI Professor mostra che il tutor non è configurato; tutto il resto funziona |
| Email (Resend) | `RESEND_API_KEY`, `EMAIL_FROM` | I link di recupero password vengono scritti nel log del server (solo sviluppo) |
| Promemoria giornalieri | job pianificato `npm run reminders:send` + email | Il promemoria si può attivare nelle impostazioni ma non viene inviato |

Dettagli del tutor in [docs/AI_SYSTEM.md](docs/AI_SYSTEM.md). Per i promemoria, pianifica ogni 15 minuti:

```bash
npm run reminders:send
```

(`npm run reminders:send -- --dry-run` mostra chi riceverebbe un promemoria senza inviare nulla.)

Sintesi e riconoscimento vocale usano la Web Speech API del browser: nessuna chiave, ma la disponibilità dipende da browser e voci installate (vedi [ARCHITECTURE.md](docs/ARCHITECTURE.md#voce)).

## Test

```bash
npm run typecheck
```

```bash
npm run lint
```

```bash
npm run content:validate
```

```bash
createdb polyglot_test
```

```bash
npm test
```

```bash
npm run test:e2e
```

I test di integrazione usano `polyglot_test` (o `TEST_DATABASE_URL`). Il test end-to-end avvia `npm run dev` se non trova già un server sulla porta 3000, e richiede il database di sviluppo inizializzato con `db:setup`.
