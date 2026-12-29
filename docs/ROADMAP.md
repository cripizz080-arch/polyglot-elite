# Roadmap

Stato per milestone. «Fatto» significa implementato e coperto da test; «parziale» indica cosa manca.

## Milestone 1: Core Platform (fatta)

- Architettura modulare, PostgreSQL con migrazioni, autenticazione con sessioni lato server.
- Design system (chiaro e scuro, responsive, tipografia latina e cirillica).
- Overview, selezione delle quattro lingue, profili indipendenti per lingua, lingua attiva.

## Milestone 2: Learning Engine (parziale)

Fatto:
- Struttura A0–C2 con descrittori «can do» per ogni livello e lingua.
- Lezioni con teoria strutturata (regole, tabelle, esempi con audio, note culturali) ed esercizi di 7 tipi.
- Progressione per padronanza, ripresentazione degli errori, test di fine unità.
- Knowledge Map con 6 stati e prerequisiti.
- Recupero dei punti deboli (sessioni mirate sugli argomenti sotto il 60%).
- Stima dinamica del livello per competenza da tutte le attività valutate (lezioni, letture, ascolti, scrittura, parlato, esami), basata su qualità, quantità e stabilità nel tempo; il livello del corso sale solo con un profilo affidabile.

Manca:
- A1 completo nelle quattro lingue (presente, famiglia, giornata e orari, cibo e acquisti, città e indicazioni). A2 avviato con il passato (Perfekt; pretérito perfecto e indefinido; passato e aspetto in russo; past simple). Seconda unità A2: dativo (tedesco, russo), pronomi complemento (spagnolo), futuro (inglese). Terza unità A2: verbi modali e Präteritum (tedesco), imperfecto e racconto (spagnolo), futuro e verbi di moto (russo), comparativi e superlativi (inglese). Quarta unità A2: comparativo e superlativo (tedesco, spagnolo, russo), present perfect (inglese). Quinta unità A2: frasi secondarie (tedesco), futuro e condizionale (spagnolo), genitivo e strumentale (russo), obblighi e consigli (inglese). Prossime unità A2: casa e salute, verbi riflessivi e preposizioni a due casi (tedesco), imperativo informale (spagnolo), verbi di moto con prefisso (russo), passato continuo e used to (inglese); poi B1.
- Contenuti A2, B1, B2, C1, C2 (priorità assoluta).
- Esami di fine modulo e di fine livello.

## Milestone 3: Grammar & Vocabulary (parziale)

Fatto:
- Grammar Academy: consultazione per lingua, livello e unità; panoramica grammaticale e fonologica della lingua.
- Vocabulary Lab: dizionario del corso (IPA, genere, forme flesse, collocazioni, sinonimi, contrari, famiglia lessicale, etimologia, registro), ripasso FSRS in riconoscimento e produzione, archivio con stabilità della memoria, ripassi giusti e sbagliati, esposizioni nelle letture e negli ascolti, usi nei propri testi e nelle risposte orali, padronanza (fragile, in consolidamento, stabile, attiva). Le parole entrano dal percorso e da tutti i laboratori, anche dalle correzioni.

Manca:
- Laboratorio di analisi della frase e albero sintattico.
- Grammatica contrastiva tra le quattro lingue.
- Distinzione nel ripasso tra riconoscere, pronunciare, usare in contesto e distinguere da parole simili (oggi: riconoscimento e produzione scritta).

## Milestone 4: AI Professor (fatta, con una dipendenza esterna)

- Tutor indipendente dal fornitore (Anthropic o compatibile OpenAI), output strutturato e validato.
- 15 modalità: lezione privata, socratica, professore, madrelingua, esaminatore, conversazione libera, quotidiana, roleplay con scenari, filosofia, scienza, professionale, accademica, letteratura, storia e politica, solo lingua target.
- Analisi degli errori in 10 categorie con spiegazione, regola, alternative e consiglio per non ripeterlo; memoria degli errori ricorrenti e dei punti deboli.
- Limite giornaliero per utente per il controllo dei costi.

Serve una chiave API per le risposte reali (vedi AI_SYSTEM.md).

## Milestone 5: Immersion (parziale)

Fatto: **Reading Studio**. Dieci testi per lingua dall'A1 al C2, ordinati per livello (originali del corso in undici generi e due testi di pubblico dominio per lingua: Austen e Mill, Cervantes e Unamuno, Kafka e Kant, Tolstoj e Dostoevskij), proposti secondo il livello stimato (testi del livello e di quello appena sopra). Lettura assistita: glossario al clic anche per espressioni di più parole, analisi morfologica di ogni altra parola (lemma, forma nel testo, significato, frequenza, esempi da altri testi) e salvataggio con il proprio significato, note su grammatica, lessico, cultura e stile ancorate al testo, audio con voce lenta, traduzione per paragrafo su richiesta, aggiunta delle parole al ripasso FSRS. Domande di comprensione (senso globale, dettagli, significati impliciti, lessico nel contesto) corrette sul server; conta solo il primo tentativo. Il testo successivo consigliato compare tra i suggerimenti della panoramica.

Fatto: **Listening Lab**. Sei ascolti per lingua dall'A1 al C2 (dialoghi, messaggi vocali, interviste, discussioni, lezioni, podcast, due testi letterari autentici), con voci neurali distinte per accento e genere, velocità regolabile, riascolto per battuta, sottotitoli e trascrizione solo su richiesta, sei tipi di attività, analisi del dettato e degli errori, suggerimento del prossimo ascolto. L'audio è generato offline (Piper) e ogni file è verificato con un riconoscitore vocale (Whisper).

Fatto: **Writing Lab** (12 consegne per lingua A1–C2, controllo con errori tipizzati senza correzione, autocorrezione misurata, valutazione automatica o AI, testi modello) e **Speaking Studio** (12 compiti per lingua A1–C2, registrazione trascritta sul server, fluidità e intelligibilità misurate, lettura allineata parola per parola, conversazioni simulate con l'AI, rapporto a sei criteri). Servizi locali: LanguageTool e faster-whisper.

Manca: modalità Full Immersion con interfaccia nella lingua studiata, audio registrato da parlanti nativi (Reading e Listening), più ascolti e più testi per livello (oggi 10 per lingua, obiettivo 220), traduzione contestuale con l'AI.

## Milestone 6: Assessment (parziale)

Fatto: test d'ingresso adattivo, test di fine unità, storico delle valutazioni, analisi per competenza. **Examination Center**: simulazioni dall'A1 al C2 sulle quattro abilità, a tempo (scadenza controllata dal server), con punteggio per sezione e complessivo, soglia del 60% per sezione e di media, punti deboli, correzione dettagliata e storico. Dichiarate come stime, non certificazioni.

Manca: formati separati per sistema (Cambridge/IELTS/TOEFL, DELE/SIELE, Goethe/telc, TORFL) con punteggi propri, più materiali d'esame per livello, report esportabili in PDF.

## Milestone 7: Advanced Mastery (da fare)

Contenuti C1–C2, letteratura, filosofia, cultura, linguaggio accademico, sfumature.

## Milestone 8: Production Quality (parziale)

Fatto: test automatici (unit, integrazione su database reale, end-to-end), lint, build di produzione, protezione CSRF, limitazione dei tentativi di accesso, esportazione ed eliminazione dei dati.

Manca: monitoraggio e logging strutturato, rate limiting generale delle API, backup automatici, audit di accessibilità con strumenti, deploy documentato.
