# Stato del progetto

Ultimo aggiornamento: 19 dicembre 2026. Questo file è la memoria del progetto tra una sessione di lavoro e l'altra: va aggiornato alla fine di ogni intervento.

## In sintesi

Polyglot Elite è un'applicazione Next.js + PostgreSQL funzionante, con cui una persona può:

1. registrarsi, accedere, recuperare la password;
2. scegliere una o più delle quattro lingue (inglese, spagnolo, tedesco, russo), ciascuna con profilo indipendente;
3. sostenere un test d'ingresso adattivo e ricevere un livello stimato con errore di misura;
4. seguire il percorso: teoria, esercizi interattivi corretti sul server con spiegazione, riepilogo di sessione;
5. avanzare solo superando le lezioni (80% al primo tentativo);
6. ripassare il lessico con FSRS e consultare il dizionario del corso;
7. leggere testi graduati dall'A1 al C2 nel Reading Studio (dieci per lingua, tra cui due testi autentici di pubblico dominio), con glossario al clic, analisi di qualsiasi parola nel contesto (forma base, forma grammaticale, significato, frequenza), salvataggio delle parole con il proprio significato, note, audio, traduzione su richiesta e domande di comprensione;
8. allenare l'ascolto nel Listening Lab: sei registrazioni per lingua dall'A1 al C2 con voci neurali distinte e accenti diversi, velocità regolabile, riascolto di ogni battuta, sottotitoli e trascrizione solo su richiesta, sei tipi di attività (senso globale, dettagli, conversazione, informazioni implicite, riconoscimento delle parole, dettato) e analisi degli errori;
9. scrivere nel Writing Lab: dodici consegne per lingua dall'A1 al C2 (messaggi, email, lettere formali, recensioni, riassunti, articoli, relazioni, testi argomentativi, saggi), con un controllo che mostra dove sono gli errori e di che tipo senza correggerli, il conteggio degli errori corretti da soli, la valutazione per criteri e un testo modello alla consegna;
10. parlare nello Speaking Studio: dodici compiti per lingua dall'A1 al C2 (lettura ad alta voce, domande ascoltate, descrizione, esposizione, argomentazione, conversazioni simulate con l'AI), con registrazione trascritta sul server, misure di fluidità e intelligibilità, allineamento parola per parola della lettura e un rapporto finale con i criteri e gli errori da correggere;
11. sostenere simulazioni d'esame nell'Examination Center dall'A1 al C2: quattro sezioni a tempo (comprensione scritta, comprensione orale con due ascolti, produzione scritta, produzione orale), tempo tenuto dal server, nessuna correzione durante la prova, punteggio per sezione e complessivo, soglia del 60%, punti deboli, correzione dettagliata e storico;
12. vedere Knowledge Map, punti deboli, errori ricorrenti, analisi e suggerimenti motivati su cosa studiare, e il proprio livello per competenza: una stima dinamica basata su qualità, quantità e stabilità nel tempo delle prestazioni in lezioni, laboratori ed esami, che spiega che cosa manca per il livello successivo;
13. far entrare nel ripasso le parole incontrate in tutti i laboratori (anche dalle correzioni dei propri testi e delle risposte orali) e vedere per ciascuna quante volte è stata incontrata, usata, ricordata o dimenticata;
14. conversare con il tutor AI (se una chiave è configurata);
15. esportare i propri dati ed eliminare l'account.

Il percorso completo, con lettura, ascolto, scrittura, l'avvio di un compito orale e una sezione d'esame, è verificato da un test end-to-end nel browser (`tests/e2e/main-flow.spec.ts`).

## Repository, backup e CI

- Il codice è su GitHub, repository **pubblico**: https://github.com/cripizz080-arch/polyglot-elite (ramo `main`). `.env.local` e le chiavi non sono nel repository; prima della pubblicazione tutta la cronologia è stata controllata per escludere segreti.
- `npm run db:backup` e `npm run db:restore` salvano e ripristinano il database; procedura provata. Dettagli in [docs/OPERATIONS.md](docs/OPERATIONS.md).
- `docker-compose.yml` avvia un PostgreSQL locale con dati persistenti.
- Pubblicazione online: `deploy/huggingface/` contiene lo Space Docker di Hugging Face (database, LanguageTool, Whisper e app in un container, backup del database in un dataset privato). Immagine costruita e provata in locale: registrazione, percorso, letture, audio, correzione con LanguageTool, trascrizione con Whisper, copia e ripristino del database. Lo Space non è ancora online: la chiave Hugging Face salvata nell'ambiente viene rifiutata (401). Dettagli in [docs/OPERATIONS.md](docs/OPERATIONS.md).
- GitHub Actions (`.github/workflows/ci.yml`) esegue a ogni push tutti i controlli: typecheck, lint, contenuti, test, build, end-to-end. Per il test end-to-end la CI avvia un vero LanguageTool (servizio Docker), come in locale; i test unitari e di integrazione usano correttore, riconoscitore e AI finti.

## Contenuti pubblicati

| Lingua | Lezioni | Esercizi (scritti a mano) | Parole (lezioni + glossari) | Item del test d'ingresso | Testi del Reading Studio |
|---|---|---|---|---|---|
| Inglese | 38 | 534 (399) | 316 | 31 | 10: 2 A1, 2 A2, 1 B1, 2 B2, 2 C1 (Austen), 1 C2 (Mill) |
| Spagnolo | 40 | 553 (404) | 342 | 32 | 10: 2 A1, 2 A2, 2 B1, 1 B2, 2 C1 (Cervantes), 1 C2 (Unamuno) |
| Tedesco | 40 | 558 (408) | 342 | 30 | 10: 2 A1, 2 A2, 2 B1, 1 B2, 2 C1 (Kafka), 1 C2 (Kant) |
| Russo | 39 | 561 (415) | 342 | 30 | 10: 2 A1, 2 A2, 2 B1, 1 B2, 2 C1 (Tolstoj), 1 C2 (Dostoevskij) |

Listening Lab: sei ascolti per lingua, uno per livello dall'A1 al C2 (24 in tutto). Due sono testi autentici letti da una voce sintetica: l'inizio e la fine di *Vor dem Gesetz* di Kafka (1915) e l'inizio di *Дама с собачкой* di Čechov (1899).

| Lingua | Ascolti | Voci e accenti |
|---|---|---|
| Inglese | A coffee in London (A1), A message from Emma (A2), From the office to the oven (B1), Car-free city centres? (B2), Why memory is not a recording (C1), A modest defence of small talk (C2) | 4 voci: britannico del sud e del nord, americano (f, m) |
| Spagnolo | En la estación de autobuses (A1), Un mensaje de voz de Lucía (A2), De México a Madrid (B1), ¿Semana laboral de cuatro días? (B2), El cerebro bilingüe (C1), Elogio de la prisa (C2) | 5 voci: Spagna (3), Messico, Argentina |
| Tedesco | Beim Bäcker (A1), Eine Nachricht von Paul (A2), Von Berlin aufs Land (B1), Handyverbot an Schulen? (B2), Warum hat das Deutsche so lange Wörter? (C1), Vor dem Gesetz (C2) | 2 voci: tedesco standard (m, f) |
| Russo | Как пройти к метро? (A1), Сообщение от Игоря (A2), На велосипеде до Байкала (B1), Нужно ли учить детей писать от руки? (B2), Зачем русскому глаголу два вида? (C1), Дама с собачкой (C2) | 2 voci: russo standard (m, f) |

Le lezioni coprono **A0 e A1** per intero e le prime cinque unità dell'**A2**. Ogni lingua ha ora anche un'unità A1 sul presente dei verbi, scritta secondo la propria grammatica: in tedesco il Präsens regolare, haben e i verbi con cambio vocalico, con il verbo in seconda posizione; in spagnolo il presente regolare, i verbi con dittongo e quelli irregolari alla prima persona; in russo la prima e la seconda coniugazione, жить e любить; in inglese il present simple con la -s della terza persona, do / does e gli avverbi di frequenza. Seguono la famiglia in tedesco (articoli possessivi, accusativo, kein), russo (мой / моя / моё / мои, его / её / их, plurale, у меня есть / нет) e inglese (possessivi, 's, have got); lo spagnolo, che aveva già la famiglia, ha ora cibo e acquisti (gustar, quantità, prezzi, formule di cortesia). Poi la giornata e gli orari: in tedesco l'ora colloquiale e ufficiale (con la trappola di «halb»), um / am e i verbi separabili; in spagnolo l'ora, i giorni con l'articolo e i verbi riflessivi; in russo l'accordo dei numeri con час e минута, i giorni con в + accusativo e i verbi in -ся; in inglese l'ora, at / on / in e il present continuous. Poi cibo e acquisti, anche qui con la grammatica di ciascuna lingua: in tedesco gern / mögen / möchten e le quantità senza «von» (ein Kilo Äpfel); in russo l'accusativo singolare, хотеть, рубль / рубля / рублей e il genitivo dopo le quantità; in inglese numerabili e non numerabili, some / any, how much / how many e le richieste cortesi. Infine la città e le indicazioni: in tedesco es gibt, il dativo di luogo (in der, im, am, neben dem), zum / zur e l'imperativo con Sie; in spagnolo hay contro está, le preposizioni di luogo con al / del e l'imperativo di usted (con la trappola derecho / derecha); in russo il prepositivo in -е e -и, в o на, где contro куда e l'imperativo con вы; in inglese there is / there are, le preposizioni di luogo, in / on / at con i luoghi e l'imperativo. Con questa unità l'A1 copre i temi previsti in tutte e quattro le lingue. I nomi tedeschi del vocabolario A1 sono ora tutti con l'articolo («der Fisch»), come nelle prime unità, perché il genere si impara insieme alla parola.

L'A2 comincia dal passato, anche qui secondo la lingua: in tedesco il Perfekt con haben e sein e tutti i tipi di participio (gemacht, gegessen, eingekauft, besucht, studiert); in spagnolo il pretérito perfecto con i participi irregolari e l'indefinido con ser / ir, tener, estar, hacer, e la scelta tra i due in Spagna e in America Latina; in russo il passato che si accorda nel genere (читал / читала), был, шёл, мог, у меня был / не было e l'aspetto nel passato (читал / прочитал); in inglese was / were, il past simple regolare con la scrittura e la pronuncia di -ed, gli irregolari e did / didn't. La seconda unità affronta il punto più difficile di ogni lingua a questo livello: il dativo in tedesco (articoli, preposizioni aus / bei / mit / nach / seit / von / zu, pronomi, helfen / gefallen / gehören, ordine dei complementi); i pronomi complemento in spagnolo (lo / la / le, se lo, posizione con infinito e imperativo, leísmo); il dativo in russo (desinenze, pronomi, к / по, нравиться, надо / нужен, età e frasi impersonali); il futuro in inglese (going to, present continuous per gli appuntamenti, will). La terza unità: in tedesco i verbi modali (können, müssen, wollen, dürfen, sollen, con la trappola nicht müssen / nicht dürfen) e il Präteritum di sein, haben e dei modali; in spagnolo l'imperfecto (regolari, era / iba / veía, abitudini e descrizioni) e il racconto con imperfecto e indefinido, estar + gerundio, mientras / de repente; in russo il futuro imperfettivo (буду + infinito) e perfettivo, e i verbi di moto идти / ходить, ехать / ездить; in inglese comparativi e superlativi con le regole ortografiche, than, as … as, in / of. La quarta unità: il confronto in tedesco (-er con Umlaut, als / so … wie, lieber, am -sten e der -ste), spagnolo (más / menos … que, tan / tanto … como, mejor / mayor, superlativo con «de», -ísimo) e russo (comparativo in -ее e irregolare, чем o genitivo, самый, лучше всех / всего); in inglese il present perfect (esperienze con ever / never, been / gone, contrasto con il past simple, just / already / yet, for / since contro il presente italiano). La quinta unità: in tedesco le frasi secondarie con il verbo in fondo (weil / denn, dass, wenn, ob e le domande indirette); in spagnolo il futuro e il condizionale con le radici irregolari, il futuro di probabilità, si + presente, richieste e consigli; in russo il genitivo (possesso, из / от / до / после / без / для / у / около) e lo strumentale (с, работать врачом, заниматься, стать); in inglese must / have to, mustn't contro don't have to, should e could.

Un test automatico (tests/unit/content-answers.test.ts) invia al correttore ogni risposta prevista di ogni esercizio scritto a mano e controlla che sia accettata, e che ogni errore previsto sia segnalato: 2.589 verifiche, tutte superate. I livelli A2–C2 hanno obiettivi «can do» definiti e compaiono nel percorso come «in preparazione». Il test d'ingresso contiene item fino al C2, quindi stima correttamente anche studenti avanzati. Uno studente intermedio o avanzato oggi trova, oltre al tutor e al ripasso, i testi del Reading Studio fino al C2 (dieci per lingua, tra cui due testi autentici di pubblico dominio), ma le lezioni si fermano alla quinta unità dell'A2. Questo resta il limite principale del prodotto.

## Funzionalità completate e verificate

| Area | Stato | Verifica |
|---|---|---|
| Autenticazione (registrazione, login, logout, recupero e cambio password, blocco dopo 5 tentativi) | completa | test di integrazione, e2e |
| Quattro corsi con configurazione linguistica propria (scrittura, fonologia, grammatica, tastiera, registri) | completa | `content:validate` |
| Test d'ingresso adattivo (Rasch/EAP, 10–18 item, rotazione delle competenze) | completo | unit, integrazione, e2e |
| Motore lezioni: 7 tipi di esercizio, correzione sul server, errori tipizzati, ripresentazione degli errori | completo | unit, integrazione, e2e |
| Progressione per padronanza e sblocco sequenziale | completa | integrazione |
| Ripetizione dilazionata FSRS v4.5 (riconoscimento e produzione) | completa | unit, integrazione |
| Modello dell'apprendente: competenze, argomenti, errori ricorrenti | completo | integrazione |
| Knowledge Map a 6 stati basata sulle evidenze | completa | unit, integrazione |
| Grammar Academy (consultazione per lingua, livello, unità) | completa per i contenuti esistenti | manuale nel browser |
| Vocabulary Lab (ripasso, dizionario con IPA, forme, collocazioni, etimologia; archivio) | completo | manuale nel browser |
| Analisi morfologica dei testi: lemma, categoria e forma nel testo di ogni parola (spaCy per lingua, lemmi verificati su Wiktionary), verbi separabili e phrasal verb uniti, composti tedeschi scomposti, analisi incerte segnalate; lessico Wiktionary con IPA, definizioni, sinonimi, contrari, esempi da altri testi; parole personali salvate con il significato nel contesto, private per utente | completa per i 40 testi, con correzioni riviste a mano (`analysis-corrections.json`) | unit (`morphology`, `validateNlp`), integrazione (salvataggio, privacy, esportazione), e2e, screenshot desktop e mobile |
| Reading Studio: elenco calibrato sul livello (i+1), lettura assistita (glossario e frasi idiomatiche al clic, ricerca nel dizionario per le altre parole, note su grammatica, lessico, cultura e stile), audio per paragrafo e intero testo con voce lenta, traduzione su richiesta, aggiunta delle parole al ripasso, domande di comprensione corrette sul server (conta solo il primo tentativo), suggerimento nella panoramica | completo | unit (segmentazione, suggerimenti), integrazione, e2e, screenshot desktop, mobile e tema scuro |
| Listening Lab: elenco per livello con suggerimento motivato del prossimo ascolto (e della velocità), lettore con velocità da 0,75× a 1,25× senza cambiare il tono, riascolto di ogni battuta dalla traccia dei turni, −5 s, sottotitoli e trascrizione con traduzione solo su richiesta (il testo non arriva al browser prima); sei tipi di attività corretti sul server; dettato con analisi parola per parola (parole non sentite, mancanti, in più, errori di scrittura o di accento); conta solo la prima risposta data senza testo; analisi per tipo di attività e degli errori di dettato; parole del glossario al ripasso; audio generato offline con Piper e controllato con il riconoscitore Whisper | completo per i 24 ascolti | unit (correzione, regole dei contenuti, impronta audio, suggerimenti), integrazione, e2e, prova nel browser desktop e mobile |
| Servizi linguistici: LanguageTool (grammatica e ortografia) e faster-whisper (trascrizione con tempi e affidabilità delle parole), locali, avviati con `npm run services:start`; facoltativi | completi | unit (categorie, unione degli errori), integrazione con servizi finti, prova reale nel browser |
| Writing Lab: 12 consegne per lingua A1–C2 con testo modello verificato da LanguageTool; bozza salvata da sola, controllo con errori tipizzati (grammatica, lessico, sintassi, ortografia, punteggiatura, registro, coerenza, stile) mostrati senza correzione, correzione su richiesta, conteggio dell'autocorrezione, consegna con valutazione automatica o AI, analisi per categoria | completo | unit, integrazione (6 test), e2e |
| Speaking Studio: 12 compiti per lingua A1–C2, consenso al microfono, preparazione a tempo, registrazione con livello del microfono, trascrizione sul server (audio mai salvato) o, in mancanza, del browser; fluidità, intelligibilità, lettura allineata parola per parola, errori di grammatica e lessico sulla trascrizione, rilevamento della lingua sbagliata, rifacimento dell'ultima risposta, conversazioni simulate con l'interlocutore AI, rapporto finale a sei criteri | completo; conversazioni simulate e criteri di coerenza e adeguatezza richiedono una chiave AI | unit, integrazione (7 test con riconoscitore e AI finti), e2e, prova nel browser con microfono simulato e riconoscitore reale |
| Examination Center: simulazioni A1–C2 composte dai materiali dei laboratori (preferendo quelli non ancora usati), quattro sezioni a tempo con scadenza controllata dal server e consegna automatica, ascolto limitato a due riproduzioni, scrittura e parlato senza aiuti né testi modello, punteggio per sezione e complessivo, soglia del 60% per sezione e di media, esito «non determinato» se una sezione non è valutabile, sezioni provvisorie senza AI, punti deboli, correzione dettagliata, storico, abbandono; dichiarazione che non è una certificazione | completo | integrazione (4 test: composizione, esame intero, scadenza sul server, esito non determinato), e2e, prova nel browser con riconoscitore e correttore reali |
| Stima dinamica del livello per competenza: prove pesate per livello da lezioni, letture, ascolti, scrittura, parlato ed esami; livello dimostrato solo con media, quantità, giorni diversi e costanza sufficienti (o sezione d'esame superata); decadimento nel tempo; livello inferiore insufficiente che ferma la stima; stima complessiva sul profilo equilibrato; livello del corso alzato solo da un profilo affidabile, mai abbassato; motivazione e passi mancanti mostrati in Analytics | completa | unit (11 test sul calcolo), integrazione (prove dai laboratori e dagli esami, aggiornamento del livello del corso, esportazione), screenshot chiaro, scuro e mobile |
| Lessico tra i laboratori: esposizioni nelle letture e negli ascolti completati, usi nei testi scritti e nelle risposte orali, ripassi giusti e sbagliati, padronanza (fragile, in consolidamento, stabile, attiva), esempio nel contesto; parole salvate dalle correzioni del Writing Lab e dello Speaking Studio | completo | unit (riconoscimento delle forme), integrazione, prova nel browser |
| Identità visiva dei laboratori: un colore d'accento per laboratorio sul sistema comune, chiaro e scuro, contrasto verificato | completa | screenshot chiaro e scuro |
| AI Professor: 15 modalità, analisi degli errori in 10 categorie, memoria degli errori ricorrenti, limite giornaliero | completo; risposte reali richiedono una chiave | integrazione con provider finto |
| Overview, Analytics, suggerimenti motivati | completi | unit (`recommend`), manuale |
| Impostazioni: profilo, obiettivo, ritmo, fuso orario, tema, promemoria | complete | manuale |
| GDPR: esportazione JSON, eliminazione account con password, consenso al microfono revocabile | complete | integrazione, e2e, browser |
| Design system chiaro/scuro, responsive, tastiera cirillica a schermo | completo | screenshot desktop e mobile |

Test: 184 test Vitest (unit e integrazione su PostgreSQL reale) e 1 test end-to-end Playwright (registrazione, test d'ingresso, lezione, Reading Studio, Listening Lab, Writing Lab, Speaking Studio, Examination Center, esportazione ed eliminazione dei dati). `typecheck`, `lint`, `content:validate` e `next build` passano.

## Funzionalità non ancora sviluppate

Le sezioni che non esistono non compaiono nella navigazione: nessun pulsante porta a una pagina vuota.

- Speaking Studio: descrizione di immagini (non ci sono immagini con licenza nei contenuti: le descrizioni sono di situazioni e luoghi), analisi fonetica strumentale (accento, intonazione).
- Listening Lab: registrazioni di parlanti reali (il modello dei contenuti le accetta già, `audio.kind: "recording"`, ma non ce ne sono), altri ascolti oltre ai sei per lingua, video.
- Immersion come ambiente a sé (modalità con interfaccia nella lingua studiata, contenuti autentici audio e video). La lettura assistita esiste nel Reading Studio.
- Examination Center: formati separati per sistema di certificazione (oggi un formato comune ispirato a tutti), report esportabile in PDF, prove orali a coppie.
- Sezione Cultura.
- Laboratorio di analisi sintattica, albero sintattico, grammatica contrastiva tra le quattro lingue.
- Pannello amministrativo di revisione dei contenuti (oggi la revisione avviene nel codice con `content:validate`).
- Contenuti A2–C2.
- Generazione di esercizi con l'AI (prevista solo con revisione umana: vedi CONTENT_GUIDELINES).
- Conversazione vocale in tempo reale con il tutor; analisi fonetica strumentale.
- Modalità offline, notifiche push.

## Problemi noti e limiti

- Sintesi e riconoscimento vocale dipendono dal browser: Firefox non ha riconoscimento vocale; su Linux spesso mancano voci per russo e tedesco. L'interfaccia lo dichiara e propone alternative.
- Il riconoscimento vocale misura l'intelligibilità (il browser ha capito la frase?), non l'accuratezza fonetica: l'interfaccia lo dice esplicitamente.
- Le spiegazioni sono scritte solo in italiano (`SUPPORTED_NATIVE_LANGUAGES`).
- I promemoria email richiedono un job pianificato esterno: non esiste uno scheduler interno.
- Analisi morfologica: è automatica e calcolata in anticipo, non in tempo reale. Parole incerte: inglese e spagnolo 0,1%, tedesco 1,2%, russo 1,4%; l'interfaccia le segnala con le alternative. Le parole latine nel testo di Kant restano segnate come incerte. Gli errori trovati nella revisione a campione dei nuovi testi (forme arcaiche come «quedóse», omografi come «palma» letto come verbo) sono corretti a mano in `analysis-corrections.json`, ma la revisione non è stata fatta parola per parola: errori «sicuri» dell'analisi automatica possono restare. Errori noti: alcune forme ambigue (tedesco «funktioniert», presente o participio) seguono la lettura di spaCy, che può sbagliare; il «Sie» di cortesia è segnalato come incerto. Le definizioni Wiktionary sono in inglese: traduzioni italiane per accezione esistono solo per l'inglese, per le altre lingue l'interfaccia lo dichiara e lo studente scrive il proprio significato. L'audio dei testi è la sintesi vocale del browser, non una registrazione di parlanti nativi.
- Reading Studio: dieci testi per lingua (40 in tutto) sono ancora lontani dall'obiettivo di 220 per lingua. Ogni testo è scritto e verificato a mano (traduzione, glossario, note, domande): ho preferito pochi testi curati a molti testi ripetitivi. Le traduzioni italiane sono del corso. I fatti dei testi informativi e biografici sono verificati sulle conoscenze generali, non su fonti citate nel testo.
- Listening Lab: le voci sono sintetiche (Piper, modelli neurali con licenza libera), non parlanti reali; l'interfaccia lo dichiara sotto ogni ascolto. L'intonazione è meno varia di quella naturale e le voci non si interrompono né si sovrappongono come in una conversazione vera. Il tedesco ha solo due voci, entrambe di Germania (nessuna voce austriaca o svizzera libera di qualità sufficiente) e la voce femminile «kerstin» è di qualità ridotta (16 kHz); il russo ha una voce maschile e una femminile, di russo standard: la terza voce disponibile («dmitri») è stata scartata perché il riconoscitore sbagliava da 3 a 10 volte più parole che con le altre (consonanti poco nitide). Ogni file è riconosciuto da Whisper e confrontato con il testo: la soglia è il 15% di parole diverse per ascolto. Whisper riconosce peggio l'accento argentino, quindi su quella voce il controllo è più severo del necessario. I brani di Kafka e Čechov: l'inizio di Čechov è stato confrontato con un corpus di letteratura russa (coincide, salvo «у Верне», che il corpus scrive «у Берне»: ho tenuto «Верне», il caffè Vernet di Jalta, come nelle edizioni accademiche); il testo di Kafka non è stato confrontato con un'edizione, perché le fonti online non sono raggiungibili da questo ambiente.
- Writing Lab: LanguageTool è un correttore a regole, quindi trova molti errori ma non tutti (casi dopo le preposizioni, scelta dei tempi, coerenza); senza AI l'interfaccia lo dice e non valuta contenuto e registro. Le consegne sono 12 per lingua.
- Speaking Studio: «pronuncia» è l'intelligibilità per il riconoscitore Whisper (modello «small», su CPU: qualche secondo per risposta), non un'analisi fonetica. Whisper corregge in parte gli errori mentre trascrive, quindi qualche errore grammaticale detto può sparire dalla trascrizione. Le conversazioni simulate richiedono l'AI. Le domande e le battute iniziali sono voci sintetiche; le risposte successive dell'interlocutore usano la sintesi vocale del browser.
- Examination Center: ogni livello ha pochi materiali (in media due testi, un ascolto, due consegne e due compiti orali per livello e lingua), quindi dopo due o tre simulazioni allo stesso livello i materiali si ripetono, e possono essere già stati visti nei laboratori (in quel caso la simulazione misura meno). Senza AI la produzione scritta e orale è valutata solo su criteri misurabili: un testo corretto ma fuori tema o una risposta orale fluida ma non pertinente possono prendere un punteggio alto; per questo quelle sezioni sono segnate come provvisorie. I dettati brevi dentro l'ascolto si possono riascoltare senza limite. Le soglie (60%) sono una scelta del progetto, non quelle di un ente certificatore.
- Stima del livello: le soglie (70% di media, peso 3, due giorni, dispersione 0,3, tre quarti delle competenze) e i pesi delle fonti sono scelte del progetto, ragionevoli ma non calibrate su dati reali di studenti; vanno riviste quando ci saranno dati. Le prove raccolte prima di questa versione (risposte e testi già fatti) non sono state convertite: il profilo parte da zero per tutti. Senza AI scrittura e parlato contano meno (peso 0,6) perché valutati solo su criteri misurabili.
- Lessico tra i laboratori: il dizionario Wiktionary importato copre circa 600 lemmi per lingua (quelli dei testi del Reading Studio), quindi per le altre parole si riconosce solo la forma base; una forma flessa non elencata non conta come esposizione o uso. Per le parole salvate da una correzione la categoria grammaticale non è analizzata.
- Writing Lab: corretto un difetto per cui un salvataggio automatico della bozza partito durante la consegna poteva aprire una seconda bozza con lo stesso testo (il test end-to-end lo ha fatto emergere una volta).
- Next.js rigenera `AGENTS.md` a ogni `next dev`: il file è versionato per tenere pulito l'albero di lavoro.

## Decisioni architetturali principali

Dettagli e motivazioni in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

- Monolite modulare Next.js (App Router): UI, API REST `/api/v1` e servizi nello stesso progetto, separati per cartella.
- Drizzle ORM con migrazioni SQL versionate.
- Contenuti come codice TypeScript tipizzato, validati e pubblicati nel database con versione e checksum.
- La soluzione degli esercizi non lascia mai il server.
- Tutor dietro un'interfaccia `TutorProvider` indipendente dal fornitore.

## Prossimi interventi

Programma «Polyglot Elite 2.0», in quest'ordine:

1. Protezione del progetto: fatta (repository GitHub, backup e ripristino provati, CI). CI su GitHub Actions verde.
2. Reading Studio come biblioteca: metadati fatti; 10 testi per lingua dall'A1 al C2, con generi nuovi (dialogo, lettera, biografia, testo informativo, storico, scientifico, argomentativo, filosofico, letterario). Obiettivo 220 per lingua: mancano circa 210 testi per lingua, da scrivere a lotti con la stessa revisione.
3. Motore morfologico: fatto. Prossimi passi: traduzione contestuale su richiesta con l'AI (solo con chiave, con cache), collocazioni da corpus.
4. Listening Lab: fatto (24 ascolti, sei per lingua). Prossimi passi: più ascolti per livello, registrazioni di parlanti reali con licenza, voci austriache e svizzere se ne esisteranno di libere.
5. Writing Lab e Speaking Studio: fatti (48 consegne e 48 compiti orali). Prossimi passi: più consegne per livello, immagini con licenza per la descrizione.
6. Examination Center: fatto (simulazioni A1–C2, quattro sezioni a tempo, soglie, storico). Prossimi passi: più materiali per livello, formati per sistema di certificazione, report PDF.
7. Motore adattivo esteso a tutti i laboratori e stima del livello basata sulla stabilità delle prestazioni: fatto. Prossimi passi: calibrare soglie e pesi sui dati, suggerimenti che usano i passi mancanti del profilo, esercizi di richiamo attivo generati dalle parole fragili usate nei laboratori.
8. Pubblicazione online su Hugging Face Spaces: pacchetto pronto e provato, manca una chiave Hugging Face valida per creare lo Space.
9. Contenuti A2 e oltre per il percorso a lezioni; più testi, ascolti, consegne e compiti orali per livello.
