# Architettura

## Visione d'insieme

Polyglot Elite è un monolite modulare in Next.js (App Router) con PostgreSQL. Una sola applicazione serve l'interfaccia, le API REST versionate (`/api/v1`) e la logica di dominio, separate per cartella. È una scelta deliberata: un solo deploy, transazioni reali sul database, nessuna latenza tra servizi. I confini tra moduli sono tracciati in modo che un servizio (per esempio il tutor) si possa estrarre in seguito.

```
Browser ── React (componenti client: esercizi, ripasso, chat)
   │  fetch JSON, cookie di sessione httpOnly
   ▼
Next.js
  ├─ src/app/(auth)       pagine pubbliche: accesso, registrazione, recupero password
  ├─ src/app/(app)        pagine dell'area personale (componenti server che leggono dai servizi)
  ├─ src/app/api/v1       route handler REST: validazione zod → servizi
  ├─ src/server/services  logica di dominio (apprendimento, ripasso, tutor, analisi, account)
  ├─ src/server/engine    algoritmi puri e testabili (valutazione, FSRS, test adattivo, vista pubblica)
  ├─ src/server/ai        adattatori dei fornitori LLM dietro l'interfaccia TutorProvider
  ├─ src/server/db        schema Drizzle e connessione
  └─ src/content          corsi come codice tipizzato, compilatore e validatore
   │
   ▼
PostgreSQL (contenuti pubblicati + dati degli studenti)
```

Stack: Next.js 16, React 19, TypeScript 5.9, Tailwind CSS 4, Drizzle ORM, zod 4, Vitest, Playwright. Font self-hosted (Inter per l'interfaccia, Source Serif 4 per i testi in lingua straniera, entrambi con cirillico).

## Struttura delle cartelle

| Cartella | Contenuto |
|---|---|
| `src/app` | Pagine e API. Ogni pagina dell'area personale è un componente server; le parti interattive sono componenti client nella stessa cartella. |
| `src/components` | Design system (`ui.tsx`), shell di navigazione, esercizi, teoria, grafici. |
| `src/lib` | Normalizzazione del testo (condivisa da client e server), client API, voce, hook. |
| `src/server` | Tutto ciò che non deve mai arrivare al browser (`server-only`). |
| `src/content` | Definizione dei corsi, DSL per gli esercizi, compilatore, validatore, etichette degli argomenti. |
| `scripts` | Migrazioni, pubblicazione contenuti, validazione, invio promemoria. |
| `tests` | `unit`, `integration` (PostgreSQL reale), `e2e` (Playwright). |

## Contenuti come codice

Ogni corso è un modulo TypeScript (`src/content/languages/<codice>`) con la propria configurazione linguistica: sistema di scrittura, fonologia, tratti grammaticali, ordine delle parole, registri, ortografia (diacritici significativi o no, caratteri ignorati come l'accento tonico U+0301 del russo), tastiera a schermo, varianti per la voce. Nessuna regola di una lingua viene applicata alle altre: il motore legge solo la configurazione.

Pipeline: definizione → `compileCourse` (id stabili, esercizi di lessico generati in modo deterministico da vocabolario verificato) → `validateCourse` → pubblicazione transazionale e idempotente con versione e checksum (`content_releases`). Il seed rifiuta contenuti con errori. Dettagli in [CONTENT_GUIDELINES.md](CONTENT_GUIDELINES.md).

## Motore didattico

### Valutazione delle risposte

`engine/evaluate.ts` corregge ogni risposta sul server rispetto alla soluzione scritta dall'autore. Il risultato non è solo giusto o sbagliato:

- `correct`, `almost` (refuso, accento grafico mancante, pronuncia quasi riconosciuta: punteggio parziale), `incorrect`, `skipped`;
- tipo di errore (grammatica, lessico, sintassi, ortografia, accento, comprensione, pronuncia…);
- feedback mirato per gli errori previsti dall'autore (`commonErrors`, `optionFeedback`);
- spiegazione del ragionamento linguistico, forma attesa, differenza parola per parola.

Una risposta «Non lo so» è un errore senza tipo: mostra la soluzione e la spiegazione, conta come sbagliata, non genera un errore ricorrente.

### Vista pubblica degli esercizi

`engine/public-view.ts` toglie le soluzioni prima di inviare un esercizio al browser e rimescola le opzioni in modo deterministico per tentativo, con identificatori opachi per abbinamenti e riordino. Eccezione dichiarata: negli esercizi di ascolto e dettato il testo da pronunciare deve arrivare al browser, perché la sintesi vocale avviene lì; uno studente che ispeziona il codice della pagina può leggerlo. Con un servizio di sintesi lato server (audio preregistrato) questa eccezione sparisce.

### Sessioni e progressione

- Una sessione di lezione presenta gli esercizi in ordine didattico (prima riconoscimento, poi produzione).
- Le risposte sbagliate o quasi giuste vengono ripresentate una volta nella stessa sessione; i secondi tentativi sono registrati ma non cambiano il punteggio.
- Una lezione è superata con almeno l'80% al primo tentativo. Le lezioni si sbloccano in sequenza; il test d'ingresso sblocca il percorso fino al livello stimato.
- Le sessioni «punti deboli» raccolgono esercizi sugli argomenti con padronanza sotto il 60%.

### Modello dell'apprendente

Aggiornato a ogni risposta al primo tentativo (`services/learner-model.ts`):

- punteggio per competenza (lettura, ascolto, parlato, scrittura, grammatica, lessico): media mobile esponenziale;
- padronanza per argomento (tag come `ru.sintaksis.bez-svyazki`, con etichetta italiana in `content/languages/*/topics.ts`);
- errori ricorrenti per tipo e argomento, con l'ultimo esempio leggibile (risposta data e forma corretta);
- attività giornaliera, punti esperienza, serie di giorni.

### Stima dinamica del livello

Ogni attività valutata lascia una prova legata al livello del materiale (`level_evidence`, scritta da `recordEvidence` in `services/learner-model.ts`):

| Fonte | Peso |
|---|---|
| esercizio di lezione (primo tentativo) | 0,2 |
| domanda di lettura o di ascolto (primo tentativo, ascolto senza testo) | 0,25 |
| testo del Writing Lab, sessione dello Speaking Studio | 1 con AI, 0,6 senza (solo criteri misurabili) |
| sezione d'esame | 3, o 2 se provvisoria |

Scrittura e parlato fatti dentro un esame non contano due volte: vale solo la sezione.

`engine/level-estimate.ts` (funzioni pure, test in `tests/unit/level-estimate.test.ts`) calcola, per competenza e per livello, peso, media e dispersione delle prove (le prove perdono metà del peso ogni 90 giorni) e il numero di giorni diversi. Un livello è dimostrato con peso almeno 3, media almeno 70%, prove in almeno 2 giorni e dispersione al massimo 0,3, oppure con una sezione d'esame superata a quel livello, se il lavoro di laboratorio allo stesso livello non la smentisce (media sotto il 50%). Il livello della competenza è il più alto dimostrato; se un livello inferiore ha risultati chiaramente insufficienti (peso almeno 2, media sotto il 50%) la stima si ferma sotto di esso ed è segnata come instabile. Senza prove vale il test d'ingresso. La stima complessiva è il livello raggiunto da almeno tre quarti delle competenze principali misurate (lettura, ascolto, scrittura, parlato), con almeno tre misurate; altrimenti resta quella di partenza. Ogni stima dice perché e che cosa manca per il livello successivo.

`services/level.ts` alza il livello del corso (`enrollments.estimated_level`, che sblocca il percorso e orienta i suggerimenti) quando la stima complessiva è più alta e affidabile (tre competenze misurate, confidenza non bassa). Non lo abbassa mai: un periodo difficile non chiude lezioni già aperte, ma il profilo per competenza lo mostra. Il controllo avviene dopo ogni lezione, lettura e ascolto completati, testo consegnato, sessione orale e sezione d'esame. Il profilo è nella pagina Analytics.

### Lessico tra i laboratori

Le parole entrano nel ripasso dalle lezioni, dai glossari di letture e ascolti, dalle parole salvate nel Reading Studio e dalle correzioni lessicali e ortografiche del Writing Lab e dello Speaking Studio (`services/personal-words.ts`). `services/word-tracking.ts` conta, per ogni parola del ripasso, le esposizioni (prima lettura o primo ascolto completato che la contiene) e gli usi (testi scritti e risposte orali dello studente, esclusa la lettura ad alta voce). Una parola si riconosce dai lemmi dell'analisi del testo, quando c'è, o dalle forme flesse elencate da Wiktionary per quel lemma (`lexicon_entries`): una forma che il dizionario non elenca non viene contata, quindi i conteggi possono essere bassi, mai inventati. Il Vocabulary Lab mostra per ogni parola data di ingresso, ripassi giusti e sbagliati, esposizioni, usi, esempio nel contesto, prossimo ripasso e padronanza: da imparare, fragile (stabilità sotto 7 giorni), in consolidamento (sotto 21), stabile, attiva (stabile e usata dallo studente).

### Knowledge Map

Ogni argomento del corso riceve uno stato calcolato dalle evidenze, mai dal solo completamento (`services/knowledge.ts`):

| Stato | Condizione |
|---|---|
| Non affrontato | nessuna risposta e lezione mai aperta |
| Introdotto | lezione aperta, meno di 3 risposte |
| In acquisizione | almeno 3 risposte, padronanza sotto 0,6 |
| In consolidamento | padronanza almeno 0,6 ma non ancora stabile |
| Acquisito | padronanza almeno 0,8 con almeno 6 risposte in almeno 2 giorni diversi |
| Padronanza avanzata | padronanza almeno 0,9 con almeno 10 risposte in almeno 3 giorni, recuperata correttamente in un arco di almeno 7 giorni |

I prerequisiti di un argomento sono i due argomenti dello stesso ambito (per esempio «alfavit», «sintaksis») introdotti subito prima nel percorso. È un'approssimazione: un grafo di dipendenze scritto dagli autori è previsto con i contenuti A2.

### Ripetizione dilazionata

FSRS v4.5 con i parametri pubblicati e ritenzione obiettivo 0,9 (`engine/fsrs.ts`, funzioni pure). Le parole entrano nel ripasso quando una lezione è superata. Il ripasso alterna riconoscimento (autovalutazione 1–4) e produzione scritta (corretta sul server, che deriva il voto dalla correttezza).

### Test d'ingresso adattivo

`engine/placement.ts`: modello di Rasch, stima dell'abilità con EAP su griglia e prior normale, selezione dell'item di massima informazione con rotazione delle competenze, da 10 a 18 item, arresto quando l'errore standard scende sotto 0,5. Il livello è il più alto i cui item lo studente risolverebbe con probabilità almeno del 60%, confrontato con l'accuratezza osservata. Il risultato mostra l'errore di misura ed è dichiarato come stima.

### Suggerimenti

`services/recommend.ts` (funzione pura) propone fino a quattro azioni, ognuna con la motivazione: test d'ingresso, ripasso in scadenza, punti deboli, lezione successiva, testo consigliato del Reading Studio, riequilibrio di una competenza molto più debole delle altre, errore ricorrente da discutere con il tutor.

### Reading Studio

`services/reading.ts` calcola la posizione di ogni testo rispetto al livello stimato (`readingFit`: facile, consigliato se è del livello o di quello sopra, impegnativo oltre), restituisce il testo con il glossario arricchito dalle voci di `vocab_items` e le domande in vista pubblica, e corregge le risposte con lo stesso `evaluate` delle lezioni. Solo la prima risposta a ogni domanda aggiorna competenza di lettura, errori ricorrenti e attività; la padronanza per argomento non cambia, perché alimenta le sessioni sui punti deboli, che usano solo esercizi delle lezioni. Quando tutte le domande hanno una risposta si registra `reading_progress`.

Analisi morfologica. È calcolata offline da `scripts/nlp/analyze.py` (spaCy per lingua, lemmi verificati sulle tabelle di flessione di Wiktionary, frequenze wordfreq) e pubblicata con il corso: `readings.analysis` contiene le parole di ogni paragrafo con posizione, lemma e tratti, `lexicon_entries` il lessico per lemma. Si è scelto il calcolo offline perché i modelli NLP non girano bene in una funzione serverless, perché la qualità si verifica una volta sola prima della pubblicazione e perché la lettura non dipende da servizi esterni. Il server invia al lettore l'analisi, il lessico dei lemmi del testo e le voci di vocabolario corrispondenti (corso e parole personali dell'utente); `lib/morphology.ts` traduce i tratti in descrizioni italiane («3ª persona singolare, pretérito indefinido indicativo», «Konjunktiv II», «aspetto perfettivo»). La scheda della parola (`reading/[id]/word-panel.tsx`) mostra forma base, categoria, forma nel testo, frequenza, verbo separabile o composto, segnalazione di incertezza, significati (corso, personale, Wiktionary), sinonimi, contrari ed esempi da altri testi. `savePersonalWord` salva la parola con il significato scritto dallo studente e la frase del testo, e la aggiunge al ripasso FSRS.

Nel browser `lib/reading-segments.ts` divide ogni paragrafo in segmenti: forme del glossario (anche espressioni di più parole, la più lunga vince), parole semplici e passaggi annotati, con confini di parola Unicode validi per alfabeto latino e cirillico. Le parole del glossario sono pulsanti raggiungibili da tastiera; le altre parole aprono la scheda di analisi al clic, e l'elenco di note e glossario nel pannello laterale offre lo stesso accesso da tastiera. Su schermi stretti il pannello diventa un foglio in basso.

### Listening Lab

Un ascolto (`listenings.ts` di ogni lingua, funzioni `listeningTasks` del DSL) è un copione: battute con parlante, testo e traduzione, parlanti con una voce del catalogo `content/voices.ts` (modello, accento, genere, licenza, crediti), ritmo (lento, naturale, rapido), glossario e attività. L'audio non è generato dall'app: `npm run audio:generate` (in `scripts/audio`) sintetizza ogni battuta con Piper, la ricompone con le pause, la codifica in MP3 in `public/audio/<lingua>/` e scrive in `listening-audio.json` file, durata, inizio e fine di ogni battuta e un'impronta (`listeningAudioHash`) di tutto ciò che determina il suono. Poi riconosce il file con faster-whisper e calcola la percentuale di parole diverse dal copione (WER), per ascolto e per battuta. `validateListeningAudio` rifiuta la pubblicazione se l'audio manca, se il copione o le voci sono cambiati dopo la generazione (impronta diversa) o se il WER supera il 15%. Le traduzioni e le attività non fanno parte dell'impronta: si correggono senza rigenerare l'audio. Il modello accetta anche registrazioni vere (`audio.kind: "recording"` con i tempi delle battute).

`services/listening.ts` invia al lettore solo il file, la durata e i tempi delle battute con il parlante: né il copione né le soluzioni. Il testo arriva con `revealTranscript`, che registra il momento della prima richiesta in `listening_progress.transcript_at`; da allora le risposte sono «assistite»: ricevono correzione e spiegazione ma non aggiornano competenza di ascolto, errori ricorrenti e attività. Il dettato si riferisce a una battuta: la vista pubblica sostituisce il testo con il tratto di audio da trascrivere. La correzione usa lo stesso `evaluate`: il dettato confronta parola per parola e distingue parole non sentite (errore di comprensione) da sole differenze di scrittura o di accento; il riconoscimento delle parole (`select`) toglie un punto per ogni parola segnata ma non detta. `suggestNext` propone l'ascolto successivo: dopo un primo giro debole o assistito resta allo stesso livello e consiglia di partire a 0,85×, dopo giri riusciti senza aiuti passa a un ascolto nuovo del livello o di quello sopra. `listeningAnalysis` riassume i punteggi al primo tentativo per tipo di attività e gli errori di dettato per tipo.

Il lettore (`listening/[id]/player.tsx`) usa un elemento `<audio>` con `preservesPitch` per cambiare velocità senza cambiare il tono, una traccia dei turni (una riga per voce) per riascoltare ogni battuta e `requestAnimationFrame` per fermarsi alla fine di un tratto. Prima di mostrare testo chiede conferma, spiegando che le risposte successive non conteranno.

### Writing Lab

`services/writing.ts`. Una consegna (`writing.ts` di ogni lingua) ha genere, registro, intervallo di parole, punti da coprire, espressioni utili e un testo modello, mostrato solo dopo la consegna. Il controllo unisce gli errori di LanguageTool (`language/grammar.ts`, categorie: grammatica, lessico, sintassi, ortografia, punteggiatura, registro, coerenza, stile) e, al primo controllo, quelli dell'AI; alla pagina arrivano posizione, categoria e un suggerimento, non la correzione. Un problema del primo controllo che sparisce in una versione successiva conta come corretto da solo, a meno che lo studente non abbia chiesto la correzione. Alla consegna: senza AI il punteggio è precisione 0,5 (errori pesati ogni 100 parole), lunghezza 0,2, varietà lessicale 0,15, connettivi 0,15; con l'AI, cinque criteri (vedi AI_SYSTEM). Gli errori del primo testo entrano negli errori ricorrenti (argomenti `xx.writing.<categoria>`) e il punteggio nella competenza di scrittura.

### Speaking Studio

`services/speaking.ts`, `speech/stt.ts`, `speech/metrics.ts`. Sei tipi di compito: lettura ad alta voce, domande ascoltate una alla volta, descrizione, esposizione, argomentazione, conversazione simulata con l'AI. Ogni risposta registrata (MediaRecorder) arriva al server come corpo grezzo, viene trascritta dal riconoscitore e scartata. Per ogni turno si calcolano:

- fluidità (`fluencyMetrics`): tempo di parola, velocità, lunghezza media dei tratti senza pause, pause lunghe, esitazioni («ehm»), quota di tempo parlato;
- chiarezza (`clarityMetrics`): affidabilità media del riconoscitore e parole incerte;
- per la lettura, l'allineamento parola per parola con il testo (`alignReadAloud`: giusta, quasi giusta, incerta, capita come un'altra parola, saltata, aggiunta);
- gli errori di LanguageTool sulla trascrizione, tenendo solo grammatica, lessico, sintassi e registro (ortografia e punteggiatura sono artefatti del riconoscitore).

Il rapporto finale ha sei criteri: grammatica 0,2, lessico 0,2, fluidità 0,2, coerenza 0,15, pronuncia 0,15, adeguatezza 0,1. I pesi si rinormalizzano sui criteri valutati, quindi un criterio non valutato non abbassa il punteggio. Ogni criterio dice se è misurato o valutato dall'AI. «Pronuncia» significa intelligibilità per il riconoscitore, non analisi fonetica: l'interfaccia lo scrive. Se il riconoscitore sente un'altra lingua (probabilità ≥ 0,6) il turno è segnalato. Senza riconoscitore sul server il browser fornisce solo il testo: fluidità e pronuncia risultano «non misurate». Gli errori entrano negli errori ricorrenti (`xx.speaking.<categoria>`), le parole incerte negli errori di pronuncia, i punteggi negli argomenti di fluidità, pronuncia, grammatica e lessico e nella competenza orale.

### Examination Center

`services/exam.ts`, `services/exam-time.ts`, API `/api/v1/exams`. Simulazioni dall'A1 al C2 con quattro sezioni: comprensione scritta, comprensione orale, produzione scritta, produzione orale.

- **Composizione.** All'avvio si sceglie, al livello dell'esame, un testo del Reading Studio, un ascolto del Listening Lab, una consegna del Writing Lab e un compito dello Speaking Studio, preferendo materiali che lo studente non ha ancora usato (altrimenti i meno recenti). Per la prova orale si preferiscono domande, descrizione, argomentazione ed esposizione; la lettura ad alta voce solo se manca altro; le conversazioni simulate solo con l'AI. Il piano resta fisso per tutto l'esame. Un solo esame attivo per lingua.
- **Tempo.** Ogni sezione ha il suo tempo: lettura da 15 (A1) a 40 minuti (C2); ascolto = due volte la durata + 90 s per domanda + 2 minuti; scrittura = i minuti della consegna; parlato = preparazione + risposte + margine. Il tempo parte quando la sezione viene aperta e lo tiene il server: dopo la scadenza (più 30 s di tolleranza) le risposte non si salvano più, una consegna tardiva conta solo quanto salvato in tempo, la sessione orale rifiuta nuove risposte. Allo scadere la pagina consegna da sola.
- **Svolgimento.** Comprensione: le domande arrivano senza soluzione; le risposte si salvano una per una e si possono cambiare; la correzione avviene alla consegna con lo stesso motore dei laboratori (seme `exam:<id>:<domanda>`), le domande senza risposta valgono zero. L'ascolto si riproduce al massimo due volte (contate dal server), senza trascrizione né sottotitoli. Scrittura: bozza salvata da sola, nessun controllo durante la prova; alla consegna passa dal Writing Lab in modalità `exam` (nessun testo modello); sotto il minimo di parole il punteggio scende in proporzione, fino alla metà. Parlato: la sessione dello Speaking Studio in modalità `exam`; le risposte non si possono rifare e la sessione si chiude solo consegnando la sezione.
- **Esito.** Punteggio per sezione e media delle quattro; soglia 60% in ogni sezione e di media. Se una sezione non può essere valutata (né correttore né AI sul server) l'esito resta «non determinato», mai superato per difetto. Le sezioni scritta e orale valutate senza AI sono segnate come provvisorie. Punti deboli: sezioni sotto la soglia, tipi di attività d'ascolto sotto la soglia, priorità o criteri più bassi di scrittura e parlato. Le risposte aggiornano il modello dell'apprendente (competenze, errori ricorrenti) ma non i progressi dei laboratori.
- **Dichiarazione.** L'interfaccia dice che il formato si ispira alle certificazioni ufficiali (Cambridge, DELE, Goethe-Zertifikat, TORFL) ma che il risultato è una stima senza valore legale.

## Identità visiva dei laboratori

Ogni laboratorio ha un proprio colore d'accento sullo stesso sistema (carta, inchiostro, caratteri): Grammar Academy indaco, Vocabulary Lab viridiano, Reading Studio blu, Listening Lab petrolio, Writing Lab bacca, Speaking Studio terracotta, AI Professor viola, Examination Center grafite. Il colore è impostato da `data-lab` sull'area principale secondo la pagina (`components/shell.tsx`) e ridefinisce `--accent`, `--accent-soft` e `--accent-ink` (`globals.css`), in chiaro e in scuro, con contrasto di almeno 4,5:1. Lo stesso colore segna la voce del laboratorio nella navigazione e una breve linea sopra il titolo.

## Voce

Gli ascolti del Listening Lab usano audio generato in anticipo (sopra). Negli esercizi delle lezioni e nel Reading Studio, sintesi (TTS) e riconoscimento (STT) usano la Web Speech API del browser (`lib/client/speech.ts`):

- nessun costo e nessuna chiave; l'audio del riconoscimento non passa dai server di Polyglot (alcuni browser, come Chrome, lo inviano al proprio servizio di riconoscimento online: le impostazioni lo dichiarano);
- la disponibilità dipende da browser e voci installate: l'interfaccia la rileva e, se manca, lo dice e propone un'alternativa (saltare l'esercizio di pronuncia, leggere il testo);
- il riconoscimento misura l'**intelligibilità** (il motore ha capito la frase attesa?), non l'accuratezza fonetica né la vicinanza a un accento nativo. L'interfaccia lo dichiara; nessun punteggio fonetico viene presentato come misura scientifica.

Integrazione futura: generare anche l'audio delle lezioni e dei testi con la stessa pipeline; un adattatore TTS/STT lato server con valutazione della pronuncia a livello di fonema, dove il fornitore lo supporta in modo affidabile.

## Sicurezza e privacy

- Password con scrypt e sale casuale; sessioni lato server (nel database si salva solo l'hash SHA-256 del token), cookie `httpOnly`, `SameSite=Lax`, `Secure` in produzione, durata 30 giorni.
- Cambio password: chiude tutte le altre sessioni. Recupero password: token monouso a scadenza.
- Blocco di 15 minuti dopo 5 accessi falliti per indirizzo email.
- Difesa CSRF: oltre a `SameSite`, ogni richiesta che modifica dati deve avere `Origin` uguale all'host.
- Tutti gli input delle API validati con zod; errori di dominio mappati su codici HTTP.
- Nessuna chiave nel codice: solo variabili d'ambiente lato server.
- GDPR: esportazione completa in JSON (`GET /api/v1/me/export`, senza hash della password), eliminazione dell'account con conferma della password e cancellazione a cascata di tutti i dati; consenso esplicito all'uso del microfono prima del primo esercizio vocale o della dettatura, salvato sull'account (`users.voice_consent_at`) e revocabile nelle impostazioni; informativa su fornitore AI e riconoscimento vocale nelle impostazioni.
- Costi AI: limite giornaliero di messaggi al tutor per utente.

## Promemoria

`services/reminders.ts` seleziona gli utenti con promemoria attivo, nell'intervallo di 15 minuti dall'ora scelta nel loro fuso orario, che oggi non hanno ancora studiato. `scripts/send-reminders.ts` li invia per email. Va eseguito da un job pianificato ogni 15 minuti (cron, scheduler della piattaforma di deploy).

## Decisioni e alternative scartate

| Decisione | Motivo | Alternativa scartata |
|---|---|---|
| Drizzle invece di Prisma | SQL esplicito, tipi senza generazione di codice, nessun motore binario | Prisma |
| PostgreSQL senza Supabase | nessuna dipendenza da un fornitore; Supabase resta un hosting possibile per lo stesso schema | Supabase Auth e RLS |
| Sessioni nel database invece di JWT | revoca immediata (logout, cambio password, eliminazione account) | JWT senza stato |
| Contenuti in TypeScript | tipi, revisione nel controllo di versione, validazione prima della pubblicazione | CMS esterno (previsto più avanti come pannello di revisione) |
| Correzione deterministica sul server, AI solo per il tutor | correzioni riproducibili e verificabili; nessun costo per esercizio | correzione di ogni risposta con un LLM |
| Voce nel browser | costo zero e nessuna chiave per iniziare | servizio cloud fin da subito |
