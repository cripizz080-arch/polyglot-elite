# Linee guida per i contenuti

La qualità dei contenuti viene prima della quantità. Un esercizio sbagliato insegna un errore: per questo ogni contenuto pubblicato è scritto da un autore, tipizzato, validato automaticamente e versionato.

## Dove stanno i contenuti

```
src/content/
  types.ts          schema zod di corsi, livelli, moduli, unità, lezioni, esercizi, vocabolario
  dsl.ts            funzioni per scrivere esercizi in modo compatto (choice, cloze, translate, order, match, dictation, speak)
  cefr.ts           descrittori «can do» A0–C2 e difficoltà dei livelli per il test d'ingresso
  compile.ts        trasforma la definizione in righe di database con id stabili
  validate.ts       controlli di qualità
  topics.ts         etichette leggibili degli argomenti
  languages/<codice>/
    index.ts        configurazione linguistica del corso
    a0.ts, a1.ts    livelli
    placement.ts    item del test d'ingresso
    readings.ts     testi del Reading Studio
    topics.ts       etichetta italiana di ogni argomento usato
```

## Principi didattici

1. **Ogni lingua ha il suo percorso.** Le unità seguono le difficoltà reali di quella lingua per un italofono: l'alfabeto cirillico e la frase senza «essere» al presente in russo, il genere e la posizione del verbo in tedesco, ser/estar e i falsi amici in spagnolo, l'articolo a/an e il pronome soggetto obbligatorio in inglese. Non si traduce un curriculum da una lingua all'altra.
2. **Teoria prima della pratica.** Una lezione apre con spiegazioni strutturate: paragrafi, regole, tabelle, esempi con audio, note «da ricordare» e «lingua e cultura». Le spiegazioni dicono il *perché*, con confronti con l'italiano quando aiutano.
3. **Dal riconoscimento alla produzione.** Prima scelta e abbinamento, poi completamento, riordino, traduzione, dettato, pronuncia.
4. **Ogni esercizio insegna.** Ogni esercizio ha una spiegazione del ragionamento linguistico, mostrata dopo la risposta, giusta o sbagliata.
5. **Gli errori prevedibili hanno un feedback mirato.** Se un italofono sbaglierà in un modo tipico, quell'errore va previsto (`commonErrors` o `optionFeedback`) con il suo tipo (grammatica, lessico, sintassi, ortografia…) e una spiegazione specifica.
6. **Più risposte corrette quando la lingua lo consente.** Tutte le varianti accettabili vanno elencate (`answers`, ordini alternativi nel riordino); un'alternativa corretta segnata come sbagliata è un errore di contenuto.
7. **Livelli coerenti.** Un esercizio non può superare il livello della sua lezione; il lessico usato negli esercizi deve essere stato introdotto.
8. **Ogni competenza.** Ogni lezione indica le competenze allenate; il test d'ingresso deve campionare grammatica, lessico, lettura e ascolto a ogni livello.

## Struttura di una lezione

- `title`, `objectives` (obiettivi verificabili), `explanation` (blocchi di teoria: `paragraph`, `rule`, `examples`, `table`, `tip`, `culture`);
- `vocab`: parole con traduzione, categoria grammaticale, genere, IPA, forme flesse, collocazioni, sinonimi, contrari, famiglia lessicale, etimologia, registro, frequenza, esempi;
- `exercises`: almeno 6 per lezione, almeno 8 per i test di fine unità; ognuno con competenza e argomenti (`topics`);
- esercizi di lessico generati automaticamente dal vocabolario (riconoscimento del significato, abbinamenti, produzione), in modo deterministico: nessuna frase inventata, solo parole e traduzioni verificate;
- `passThreshold`: 0,8 di default.

## Argomenti

Ogni esercizio dichiara uno o più argomenti con un tag `<lingua>.<ambito>.<argomento>` (per esempio `de.satzbau.nebensatz`). I tag alimentano Knowledge Map, punti deboli, errori ricorrenti e suggerimenti. **Ogni tag deve avere un'etichetta italiana** in `languages/<codice>/topics.ts`: il validatore blocca la pubblicazione se ne manca una.

## Controlli automatici

```bash
npm run content:validate
```

Errori bloccanti (il seed rifiuta la pubblicazione):

- id duplicati;
- esercizio di livello superiore alla sua lezione;
- lezioni con troppi pochi esercizi;
- spiegazione mancante;
- scelta multipla: indice della risposta fuori intervallo, opzioni duplicate, feedback associato all'opzione corretta;
- completamento con un numero di spazi diverso da uno;
- errore previsto che coincide con una risposta accettata;
- traduzione senza nessuna risposta nel sistema di scrittura della lingua (per esempio una risposta russa in caratteri latini);
- riordino: distrattore uguale a una parola della soluzione, alternativa con parole diverse;
- abbinamento con elementi duplicati;
- parola del vocabolario non scritta nel sistema di scrittura del corso;
- test d'ingresso con meno di 3 item per livello o senza una competenza;
- argomento senza etichetta;
- testo del Reading Studio: parola del glossario che non compare nel titolo o nel testo (le forme flesse vanno elencate in `match`), parola del glossario già presente nel corso (creerebbe una seconda scheda di ripasso), nota il cui passaggio non compare alla lettera nel testo, paragrafo senza traduzione o in un altro sistema di scrittura, meno di 3 domande.

Avvisi (da controllare a mano): lezione senza teoria, parola già introdotta in un'altra lezione.

Anche i test unitari (`tests/unit/content.test.ts`) compilano e validano tutti i corsi.

## Pubblicazione e versioni

```bash
npm run db:seed
```

La pubblicazione è transazionale e idempotente. Ogni corso ha un `contentVersion` da incrementare quando cambiano contenuti già pubblicati; ogni pubblicazione registra versione, checksum e statistiche in `content_releases`. Ogni esercizio salva la propria versione e l'origine:

- `authored`: scritto e rivisto da un autore;
- `generated`: derivato in modo deterministico da vocabolario verificato.

## Contenuti generati dall'AI

Oggi nessun contenuto pubblicato è generato da un LLM. Quando verrà introdotta la generazione assistita, il flusso sarà: bozza generata → stato `draft` → controlli automatici di questo documento → revisione di un esperto nel pannello amministrativo → pubblicazione con origine `ai_reviewed`. Un contenuto non rivisto non entra mai nel percorso e non viene presentato come nativo.

## Testi del Reading Studio

Ogni testo (`readings.ts`, funzioni `gloss` e `rq` del DSL) ha:

- livello (A1–C2), titolo nella lingua studiata, sottotitolo italiano, genere, fonte;
- paragrafi con la traduzione italiana del corso, rivelata solo su richiesta;
- obiettivi grammaticali e di comprensione (`objectives`), verificati sul testo: ogni struttura citata deve comparirvi;
- un glossario di almeno 3 parole o espressioni nuove per il corso, con le forme flesse che compaiono nel testo; le parole già insegnate nelle lezioni si trovano comunque con la ricerca al clic;
- note brevi ancorate a un passaggio esatto, di quattro tipi: grammatica, lessico, cultura, stile;
- almeno 3 domande di comprensione che coprano senso globale, dettagli, significati impliciti e lessico nel contesto, ognuna con spiegazione che rimanda al passaggio del testo. Fino all'A2 domande e risposte sono in italiano (`native: true`, che marca anche le opzioni come italiane); dal B1 sono nella lingua studiata.

Il russo si stampa senza accenti tonici, come nei testi reali: l'accento sta nel campo `reading` di ogni voce del glossario.

Le opzioni di una scelta multipla scritte in italiano vanno marcate con `nativeOptions: true` (`optionsNative` nel payload): l'interfaccia non le presenta come testo nella lingua studiata e la sintesi vocale e i lettori di schermo non le leggono con la pronuncia sbagliata.

## Ascolti del Listening Lab

Ogni ascolto (`listenings.ts`, funzioni `listeningTasks(code)` del DSL: `L.q`, `L.words`, `L.dict`) ha:

- livello, titolo, sottotitolo, genere (dialogo, messaggio vocale, intervista, discussione, lezione, podcast, racconto), fonte, situazione in italiano, obiettivi di comprensione e di lingua;
- ritmo: lento fino all'A1, naturale, rapido solo dal C1;
- parlanti con voci del catalogo `content/voices.ts`: due parlanti non possono avere la stessa voce, e conviene alternare genere o accento perché si distinguano anche senza vedere i nomi;
- battute brevi (una o due frasi), ognuna con traduzione italiana;
- glossario con le forme davvero pronunciate (il validatore le cerca come parole intere nel copione) e senza parole già presenti nel corso;
- almeno quattro tipi di attività su sei: senso globale, dettagli, conversazione (chi dice cosa, come reagisce), informazioni implicite, riconoscimento delle parole, dettato. Il riconoscimento delle parole deve avere tra le parole «sentite» solo parole dette e tra i distrattori solo parole non dette (controllo automatico), scelte tra parole simili per suono o per tema. Il dettato si riferisce a una battuta e la prima risposta accettata è il testo della battuta.

Consegne di scrittura e compiti orali (`writing.ts`, `speaking.ts` di ogni lingua): due per livello dall'A1 al C2. Ogni testo modello deve passare LanguageTool senza segnalazioni (i nomi propri vanno in `acceptWords`) e restare nell'intervallo di parole della consegna; tedesco e russo usano meno parole per dire la stessa cosa, quindi i loro intervalli sono più bassi. Nei testi da leggere i numeri si scrivono in lettere. L'audio delle domande, delle battute iniziali e delle letture modello si genera come quello degli ascolti e deve superare lo stesso controllo del riconoscitore: una battuta breve con una forma regionale o contratta («Grüß Gott! Was darf's sein?») può non superarlo, e conviene la forma standard.

Dopo aver modificato copione o voci si rigenera l'audio (`npm run audio:setup` una volta, poi `npm run audio:generate -- --lang xx`): la generazione verifica ogni file con il riconoscitore Whisper e segnala le battute capite male. Se una battuta supera il 30% di parole diverse va riletta: spesso un numero, una sigla o un nome proprio vanno scritti come si pronunciano. Le voci sono sintetiche e l'interfaccia lo dichiara sempre; registrazioni di parlanti reali entrano solo con licenza e con i tempi delle battute (`audio: { kind: "recording", … }`).

## Analisi morfologica dei testi

Ogni testo del Reading Studio ha un'analisi automatica parola per parola, generata in anticipo e versionata accanto ai contenuti:

- `src/content/languages/<lingua>/reading-analysis.json`: per ogni parola lemma, categoria (Universal Dependencies), tratti morfologici, frequenza, eventuali alternative; più le statistiche lessicali del testo;
- `src/content/languages/<lingua>/lexicon.json`: per ogni lemma dei testi, IPA, definizioni, tag grammaticali, sinonimi, contrari, traduzioni italiane (solo inglese) ed esempi da altri testi.

Dopo aver scritto o modificato un testo:

```bash
npm run nlp:setup
```

```bash
npm run nlp:analyze
```

Il primo comando crea l'ambiente Python (`.venv-nlp`) con i modelli spaCy e scarica ed estrae Wiktionary (circa 3 GB, una volta sola, in `.cache/`). Il secondo rigenera i due file JSON. `content:validate` rifiuta un testo cambiato senza nuova analisi (controllo con hash), un'analisi con parole fuori dal testo, e avvisa sopra il 15% di parole incerte.

Come viene scelto il lemma: si tiene quello di spaCy se Wiktionary lo conosce con una categoria compatibile; altrimenti decidono le tabelle di flessione di Wiktionary, e se offrono più lemmi vince il più frequente (wordfreq) solo se lo è nettamente, altrimenti la parola è segnata come incerta con le alternative. Verbi separabili tedeschi e phrasal verb inglesi sono uniti; i composti tedeschi sono scomposti quando le parti sono nel dizionario.

Correzioni riviste a mano: quando l'analisi automatica sbaglia (forme arcaiche come lo spagnolo «quedóse», omografi, parole che spaCy etichetta male), la correzione va in `src/content/languages/<lingua>/analysis-corrections.json` con testo, forma, lemma, categoria, tag e una nota sul perché. `nlp:analyze` la applica a ogni occorrenza della forma in quel testo, segna la parola come rivista (lo studente lo vede nel pannello) e si ferma se una correzione non trova più la sua forma. Per i testi nuovi, rivedere almeno le parole incerte e quelle il cui lemma è stato cambiato da Wiktionary.

Licenze: i dati Wiktionary (CC BY-SA 4.0) sono attribuiti nell'interfaccia. Il modello spaCy spagnolo è GPL-3.0 ed è usato solo offline per generare i file, non è distribuito con l'applicazione.

## Fonti e testi autentici

I testi delle lezioni e i testi originali del Reading Studio sono scritti per il corso. Testi autentici entrano solo in pubblico dominio (autore morto da più di 70 anni) o con licenza compatibile, con fonte registrata accanto al contenuto (`source`: autore, opera, anno; per testi sotto licenza `kind: "licensed"` con licenza e URL) e mostrata allo studente. Oggi i testi autentici sono gli incipit di *Pride and Prejudice* (1813), *Don Quijote* (1605, grafia modernizzata, omissioni segnate con […]), *Die Verwandlung* (1915), *Anna Karenina* (1877, ortografia moderna), *Niebla* di Unamuno (1914), *Записки из подполья* di Dostoevskij (1864, con «ё»), l'inizio di *Was ist Aufklärung?* di Kant (1784, grafia moderna) e un passo del capitolo II di *On Liberty* di Mill (1859). Nel Listening Lab: inizio e fine di *Vor dem Gesetz* di Kafka (1915, grafia moderna, parte centrale omessa e dichiarata nella situazione) e l'inizio di *Дама с собачкой* di Čechov (1899, ortografia moderna). Le traduzioni italiane sono del corso, non di traduttori editi.

## Revisione linguistica

Ogni nuova lezione va riletta da una persona con padronanza nativa o C2 della lingua, con attenzione a: naturalezza degli esempi, varianti regionali (inglese britannico e americano, spagnolo europeo e latinoamericano, tedesco di Germania, Austria e Svizzera), accento tonico nel russo, registro.
