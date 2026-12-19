# Database

PostgreSQL con Drizzle ORM. Lo schema è in `src/server/db/schema.ts`, le migrazioni SQL in `drizzle/`.

## Migrazioni

Dopo una modifica allo schema, genera la migrazione e applicala:

```bash
npm run db:generate -- --name descrizione_breve
```

```bash
npm run db:migrate
```

Le migrazioni sono file SQL versionati nel repository: non si modifica una migrazione già applicata, se ne aggiunge una nuova.

| Migrazione | Contenuto |
|---|---|
| `0000_init` | schema iniziale |
| `0001_vocab_details` | dettagli lessicali (IPA, forme, collocazioni, sinonimi, contrari, famiglia, etimologia, registro, frequenza) |
| `0002_voice_consent` | `users.voice_consent_at`, consenso all'uso del microfono |
| `0003_readings` | `readings` e `reading_progress` (Reading Studio) |
| `0004_nlp_lexicon_personal_vocab` | `lexicon_entries` (lessico Wiktionary per lemma); `readings.objectives`, `profile`, `analysis`; in `vocab_items` le parole personali: `origin`, `owner_id` (con `ON DELETE CASCADE`), `context`, `created_at` |
| `0005_listening_lab` | `listenings` e `listening_progress` (Listening Lab) |

## Due parti dello schema

1. **Contenuti** (scritti solo dalla pubblicazione, `npm run db:seed`): la struttura dei corsi e gli esercizi, con versione.
Eccezione: `vocab_items` contiene sia il vocabolario del corso (`owner_id` nullo) sia le parole salvate dagli studenti (`origin = 'personal'`, `owner_id` valorizzato). La pubblicazione non tocca mai le parole personali; dizionario e testi mostrano a ciascuno solo le proprie. Per questo i dati degli studenti si cancellano con `DELETE FROM users` e mai con `TRUNCATE … CASCADE`, che svuoterebbe anche il vocabolario del corso.

2. **Dati degli studenti**: tutto ciò che riguarda una persona. Ogni tabella ha `user_id` con `ON DELETE CASCADE`: eliminare un utente elimina tutti i suoi dati (diritto all'oblio).

## Contenuti

| Tabella | Contenuto |
|---|---|
| `languages` | lingua: nome, nome nativo, stato (`available`, `beta`, `planned`), configurazione linguistica (JSON), versione dei contenuti |
| `content_releases` | storico delle pubblicazioni: versione, checksum, statistiche |
| `levels` | livelli A0–C2 per lingua, con descrittori «can do» |
| `modules`, `units` | struttura del percorso |
| `lessons` | lezione o test di fine unità: obiettivi, teoria (JSON di blocchi), soglia di superamento, ordine nel corso |
| `vocab_items` | parole con traduzione e dettagli lessicali |
| `exercises` | esercizio con soluzione completa (JSON, mai inviato così al browser), competenza, livello, argomenti, origine (`authored` o `generated`), versione |
| `placement_items` | item del test d'ingresso con difficoltà Rasch |
| `readings` | testi del Reading Studio: livello, titolo, genere, fonte (originale o pubblico dominio con autore, opera, anno), paragrafi con traduzione, note ancorate al testo, glossario (riferimenti a `vocab_items` con le forme che compaiono nel testo), domande di comprensione con soluzione (mai inviata al browser), numero di parole, versione |
| `listenings` | ascolti del Listening Lab: livello, titolo, genere, fonte, situazione, obiettivi, ritmo, parlanti (voce, accento, genere, licenza), battute con traduzione, glossario, attività con tipo e soluzione (mai inviate al browser), `media` (file audio, durata, inizio e fine di ogni battuta, motore e risultato del controllo con il riconoscitore), numero di parole, versione |

Gli id dei contenuti sono testuali e stabili (`ru.u1-alfavit.l1-znakomye.dict-kot`), così i progressi restano agganciati anche dopo una ripubblicazione.

## Account

| Tabella | Contenuto |
|---|---|
| `users` | email, hash scrypt della password, nome, lingua madre, obiettivo giornaliero, ritmo, fuso orario, promemoria, lingua attiva, consenso al microfono |
| `sessions` | sessioni di accesso: l'id è l'hash SHA-256 del token del cookie, con scadenza |
| `password_reset_tokens` | token monouso (solo hash) con scadenza |
| `auth_throttle` | tentativi di accesso falliti e blocco temporaneo |

## Apprendimento

| Tabella | Contenuto |
|---|---|
| `enrollments` | iscrizione a una lingua: livello stimato (non una certificazione), stato del test d'ingresso, punti esperienza |
| `placement_sessions` | test d'ingresso: risposte, item corrente, risultato (abilità, errore standard, livello, competenze) |
| `lesson_progress` | stato per lezione: in corso o completata, miglior punteggio, tentativi |
| `lesson_attempts` | sessione di lezione o di recupero dei punti deboli: esercizi presentati, punteggio, superata o no |
| `exercise_attempts` | ogni risposta: risposta data, verdetto, punteggio, tipo di errore, argomenti, tempo di risposta, primo tentativo o no |
| `skill_scores` | padronanza per competenza (media mobile) |
| `topic_mastery` | padronanza per argomento (media mobile), risposte corrette e totali, ultima risposta; la Knowledge Map ricava giorni distinti e arco di ritenzione da `exercise_attempts` |
| `error_patterns` | errori ricorrenti per tipo e argomento, con numero di occorrenze e ultimo esempio leggibile |
| `srs_cards` | schede di ripasso FSRS: stato, stabilità, difficoltà, scadenza, ripetizioni, dimenticanze |
| `srs_reviews` | storico dei ripassi (voto, intervallo trascorso), usato per la ritenzione |
| `assessment_results` | risultati di test d'ingresso e test di fine unità |
| `daily_activity` | punti, esercizi, risposte corrette e ripassi per giorno (nel fuso orario dell'utente) |
| `achievements` | traguardi ottenuti |
| `bookmarks` | lezioni salvate |
| `reading_progress` | testi letti: punteggio medio al primo tentativo, miglior punteggio, tentativi. Le singole risposte alle domande sono in `exercise_attempts` (senza `lesson_attempt_id`) |
| `listening_progress` | ascolti fatti: numero di riproduzioni, velocità più lenta usata, momento della prima richiesta di sottotitoli o trascrizione (`transcript_at`: le risposte successive non contano), punteggio del primo giro completo, miglior punteggio, primo giro senza aiuti (`unaided`), tentativi. Le risposte alle attività sono in `exercise_attempts` |
| `tutor_conversations` | conversazioni con il tutor: lingua, modalità, scenario, livello |
| `tutor_messages` | messaggi, con l'analisi strutturata delle correzioni |

## Writing Lab e Speaking Studio (migrazione 0006)

- `writing_tasks`, `speaking_tasks`: consegne pubblicate dai contenuti (dati JSON validati, livello, posizione, versione); le consegne orali hanno anche `media`, l'audio di domande, battuta iniziale o lettura modello.
- `writing_submissions`: un testo per consegna e modalità (`lab` o `exam`, con `exam_attempt_id`). Contiene la bozza, il numero di controlli, i problemi del primo controllo (cosa lo studente ha scritto da solo), quelli dell'ultimo, gli indici dei problemi di cui ha chiesto la correzione, la cronologia delle versioni, la valutazione e il punteggio.
- `speaking_sessions`, `speaking_turns`: una sessione per tentativo; ogni turno conserva la domanda, la trascrizione, il motore di riconoscimento, le misure (durata, fluidità, chiarezza, allineamento della lettura), gli errori trovati, l'analisi e la risposta dell'interlocutore AI, la lingua riconosciuta. L'audio non c'è: non viene salvato.
- `ai_usage`: una riga per chiamata all'AI (utente, tipo, momento), per il limite giornaliero.

Tutte queste tabelle sono incluse nell'esportazione dei dati e cancellate con l'account.

## Examination Center (migrazione 0007)

- `exam_attempts`: una simulazione d'esame per riga (utente, lingua, livello, stato `active`/`done`/`abandoned`). `plan` è fissato all'avvio: il testo, l'ascolto, la consegna scritta e il compito orale scelti, con il tempo di ogni sezione e il numero massimo di ascolti. `sections` contiene lo stato di ogni sezione: quando è stata aperta e consegnata, le risposte salvate, gli ascolti fatti, la bozza scritta, i collegamenti alla consegna (`writing_submissions`) e alla sessione orale (`speaking_sessions`, modalità `exam`), il punteggio, se è provvisorio e se è arrivata dopo la scadenza. `result` contiene punteggi, esito, soglia, punti deboli e livelli mostrati. Un solo esame attivo per lingua (controllato dal servizio).

La tabella è inclusa nell'esportazione dei dati e cancellata con l'account.

## Motore adattivo (migrazione 0008)

- `level_evidence`: una riga per ogni attività valutata, con competenza, livello QCER del materiale, punteggio, peso e fonte (`lesson`, `reading`, `listening`, `writing`, `speaking`, `exam`) e il riferimento all'esercizio, alla domanda, al testo o all'esame. Da qui si calcola la stima dinamica del livello (`engine/level-estimate.ts`). Indice su utente, lingua e data.
- `srs_cards` guadagna `exposures` e `last_seen_at` (letture e ascolti completati in cui la parola compare), `uses` e `last_used_at` (testi scritti e risposte orali dello studente che la contengono).
- `vocab_items.context.source` può valere anche `writing` o `speaking`, con `refId` (consegna o sessione) per le parole salvate da una correzione.

`level_evidence` è inclusa nell'esportazione dei dati e cancellata con l'account.

## Indici e vincoli principali

- Unicità di `(user_id, language_code)` sulle iscrizioni; chiavi primarie composte su `lesson_progress`, `skill_scores`, `topic_mastery`, `error_patterns`.
- Indici sulle tabelle lette per utente (`lesson_attempts`, `exercise_attempts`, `srs_cards` per scadenza) e sul lessico per ricerca (`vocab_items.term`).

## Backup

Non è configurato un backup automatico nel progetto: in produzione va attivato sul servizio PostgreSQL (snapshot giornalieri e point-in-time recovery). L'esportazione JSON per utente non sostituisce il backup.
