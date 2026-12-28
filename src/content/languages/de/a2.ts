/** Deutsch A2 — Perfekt mit haben und sein, Partizip II (schwach, stark, trennbar, untrennbar, -ieren). */
import type { ModuleDef } from "../../types";
import { T, choice, cloze, translate, order, match, speak, vocab } from "../../dsl";

export const deA2: ModuleDef[] = [
  {
    id: "a2-erzaehlen",
    title: T("Raccontare che cosa è successo"),
    description: T("Il Perfekt: il passato del parlato, con haben o sein e il participio in fondo alla frase."),
    units: [
      {
        id: "u10-perfekt",
        title: T("Il Perfekt: raccontare il passato"),
        goal: T("Formare il Perfekt con haben e con sein, costruire i participi regolari, irregolari, separabili e senza ge-, e mettere il participio in fondo alla frase."),
        lessons: [
          {
            id: "l1-perfekt-haben",
            title: T("Ich habe Pizza gegessen: il Perfekt con haben"),
            objectives: [T("Formare il Perfekt con haben + participio"), T("Costruire il participio dei verbi regolari (gemacht) e irregolari (gegessen)"), T("Mettere il participio alla fine della frase")],
            estimatedMinutes: 20,
            explanation: [
              {
                type: "paragraph",
                text: T(
                  "Nel tedesco parlato il passato si racconta quasi sempre con il Perfekt, che si costruisce come il passato prossimo italiano: ausiliare + participio. «Ich habe gearbeitet» = ho lavorato. Ma lo usa anche dove l'italiano scritto userebbe il passato remoto o l'imperfetto narrativo: «Gestern habe ich einen Film gesehen».",
                ),
              },
              {
                type: "rule",
                title: T("La parentesi verbale"),
                text: T(
                  "L'ausiliare coniugato sta in seconda posizione, il participio va in fondo alla frase. Tutto il resto sta in mezzo: «Ich habe gestern mit meiner Schwester im Park Tennis gespielt». È la stessa parentesi dei verbi separabili e dei modali: una delle strutture più tipiche del tedesco.",
                ),
              },
              {
                type: "table",
                caption: T("Il participio II"),
                headers: [T("Tipo"), T("Formazione"), T("Esempi")],
                rows: [
                  ["regolare (debole)", "ge- + radice + -t", "machen → gemacht, kaufen → gekauft, spielen → gespielt"],
                  ["radice in -t / -d", "ge- + radice + -et", "arbeiten → gearbeitet, warten → gewartet"],
                  ["irregolare (forte)", "ge- + radice (spesso con vocale diversa) + -en", "sehen → gesehen, essen → gegessen, trinken → getrunken, schreiben → geschrieben"],
                  ["misto", "ge- + radice cambiata + -t", "bringen → gebracht, denken → gedacht, wissen → gewusst"],
                ],
                speakColumns: [2],
              },
              {
                type: "rule",
                title: T("Come sapere se un verbo è irregolare"),
                text: T(
                  "Non c'è una regola sicura: i participi forti si imparano insieme al verbo, come in italiano «prendere → preso». Quelli frequenti sono pochi e tornano sempre: gegessen, getrunken, gesehen, gelesen, geschrieben, genommen, gefunden, gesprochen, geschlafen. Nei dizionari compaiono in tre forme: nehmen – nahm – genommen.",
                ),
              },
              {
                type: "examples",
                items: [
                  { target: "Was hast du am Wochenende gemacht? — Ich habe viel gelesen.", translation: T("Che cosa hai fatto nel fine settimana? — Ho letto molto.") },
                  { target: "Wir haben im Restaurant gegessen und Wein getrunken.", translation: T("Abbiamo mangiato al ristorante e bevuto vino.") },
                  { target: "Hast du schon die E-Mail geschrieben? — Nein, noch nicht.", translation: T("Hai già scritto l'email? — No, non ancora.") },
                ],
              },
              { type: "tip", text: T("Con sein e haben, e con i verbi modali, il parlato preferisce il Präteritum: «Ich war in Berlin», «Ich hatte keine Zeit». «Ich bin in Berlin gewesen» è corretto, ma meno frequente.") },
            ],
            vocab: [
              vocab("gestern", "gestern", "adverb", "ieri", { coll: ["gestern Abend", "gestern Morgen"] }),
              vocab("letzte-woche", "letzte Woche", "phrase", "la settimana scorsa", { notes: "Senza preposizione: «letzte Woche», «letztes Jahr», «letzten Montag»." }),
              vocab("schon", "schon", "adverb", "già", { ant: ["noch nicht"] }),
              vocab("noch-nicht", "noch nicht", "phrase", "non ancora", {}),
              vocab("gegessen", "gegessen", "verb", "mangiato (participio di essen)", { notes: "essen – aß – hat gegessen." }),
              vocab("getrunken", "getrunken", "verb", "bevuto (participio di trinken)", { notes: "trinken – trank – hat getrunken." }),
              vocab("geschrieben", "geschrieben", "verb", "scritto (participio di schreiben)", { notes: "schreiben – schrieb – hat geschrieben." }),
              vocab("gesehen", "gesehen", "verb", "visto (participio di sehen)", { notes: "sehen – sah – hat gesehen." }),
            ],
            generate: ["meaning_choice", "match"],
            exercises: [
              cloze("gemacht", "grammar", ["de.perfekt", "de.partizip"], { text: "Was hast du gestern ___? (machen)", answers: ["gemacht"], tr: "Che cosa hai fatto ieri?", why: "Verbo regolare: ge- + mach + -t.", errors: [["gemachen", "morphology", "machen è regolare: il participio finisce in -t, «gemacht»."]] }),
              cloze("gearbeitet", "grammar", ["de.partizip"], { text: "Ich habe bis acht Uhr ___. (arbeiten)", answers: ["gearbeitet"], tr: "Ho lavorato fino alle otto.", why: "Radice in -t: si aggiunge -et, gearbeitet.", errors: [["gearbeitt", "spelling", "Dopo una radice in -t serve una e: «gearbeitet»."]] }),
              cloze("gegessen", "grammar", ["de.partizip"], { text: "Wir haben Pizza ___. (essen)", answers: ["gegessen"], tr: "Abbiamo mangiato la pizza.", why: "essen è irregolare: gegessen.", errors: [["geesst", "morphology", "essen è un verbo forte: il participio è «gegessen»."]] }),
              cloze("getrunken", "grammar", ["de.partizip"], { text: "Hast du schon Kaffee ___? (trinken)", answers: ["getrunken"], tr: "Hai già bevuto il caffè?", why: "trinken → getrunken (i → u).", errors: [["getrinkt", "morphology", "trinken è un verbo forte: «getrunken»."]] }),
              cloze("hat-gelesen", "grammar", ["de.perfekt"], { text: "Anna ___ das Buch gelesen.", answers: ["hat"], tr: "Anna ha letto il libro.", why: "Ausiliare haben coniugato: sie hat.", errors: [["ist", "grammar", "lesen forma il Perfekt con haben: «hat gelesen»."]] }),
              choice("gebracht", "grammar", ["de.partizip"], { q: "Il participio di bringen è:", native: true, options: ["gebracht", "gebringt", "gebrungen"], why: "bringen è un verbo misto: gebracht." }),
              choice("klammer", "grammar", ["de.perfekt", "de.satzbau.verbzweit"], { q: "Quale frase è corretta?", native: true, options: ["Ich habe gestern einen Film gesehen.", "Ich habe gesehen gestern einen Film.", "Ich gestern habe einen Film gesehen."], why: "Ausiliare in seconda posizione, participio in fondo.", wrong: { 1: ["syntax", "Il participio va alla fine della frase: «… einen Film gesehen»."], 2: ["syntax", "Il verbo coniugato deve stare al secondo posto: «Ich habe gestern…»."] } }),
              match("partizipien", ["de.partizip"], [["schreiben", "geschrieben"], ["nehmen", "genommen"], ["finden", "gefunden"], ["sprechen", "gesprochen"], ["schlafen", "geschlafen"]], "Participi forti frequenti: si imparano a memoria insieme al verbo."),
              order("hast-du-gesehen", ["de.perfekt"], { tokens: ["Hast", "du", "den", "Film", "schon", "gesehen?"], distractors: ["gesieht"], tr: "Hai già visto il film?", why: "Domanda sì/no: ausiliare in prima posizione, participio in fondo." }),
              translate("wochenende", "writing", ["de.perfekt", "de.partizip"], {
                src: "Nel fine settimana ho giocato a tennis.",
                answers: ["Am Wochenende habe ich Tennis gespielt.", "Ich habe am Wochenende Tennis gespielt."],
                why: "Perfekt con haben; participio regolare gespielt in fondo.",
                errors: [["Am Wochenende ich habe Tennis gespielt.", "syntax", "Dopo «Am Wochenende» il verbo va al secondo posto: «Am Wochenende habe ich…»."], ["Am Wochenende habe ich Tennis gespielen.", "morphology", "spielen è regolare: «gespielt»."]],
              }),
              choice("listen-wochenende", "listening", ["de.perfekt"], {
                nativeOptions: true,
                native: true,
                instr: "Ascolta e rispondi.",
                audio: "Am Samstag habe ich lange geschlafen. Dann habe ich mit meiner Mutter telefoniert und am Nachmittag habe ich für die Prüfung gelernt. Am Abend habe ich nur noch ferngesehen.",
                q: "🔊 Che cosa ha fatto il pomeriggio?",
                options: ["Ha studiato per l'esame", "Ha dormito", "Ha guardato la televisione"],
                why: "«am Nachmittag habe ich für die Prüfung gelernt».",
              }),
              speak("speak-perfekt", ["de.perfekt"], { text: "Was hast du gestern gemacht? Ich habe ein Buch gelesen.", tr: "Che cosa hai fatto ieri? Ho letto un libro.", why: "Il prefisso ge- non è mai accentato: ge-MACHT, ge-LE-sen." }),
            ],
          },
          {
            id: "l2-perfekt-sein",
            title: T("Ich bin nach Wien gefahren: sein, separabili, -ieren"),
            objectives: [T("Scegliere sein con i verbi di movimento e di cambiamento"), T("Formare il participio dei verbi separabili (eingekauft)"), T("Riconoscere i participi senza ge- (studiert, besucht, verstanden)")],
            estimatedMinutes: 20,
            explanation: [
              {
                type: "rule",
                title: T("haben o sein?"),
                text: T(
                  "Quasi tutti i verbi usano haben. Usano sein i verbi che indicano uno spostamento da un luogo a un altro (gehen, fahren, kommen, fliegen, laufen) o un cambiamento di stato (aufstehen, einschlafen, werden, sterben), più sein e bleiben. Non coincide con l'italiano: «ho viaggiato» ma «ich bin gereist»; «sono stato» = «ich bin gewesen», ma «ho dormito» = «ich habe geschlafen».",
                ),
              },
              {
                type: "table",
                caption: T("Verbi con sein"),
                headers: [T("Infinito"), T("Perfekt")],
                rows: [
                  ["gehen", "ich bin gegangen"],
                  ["fahren", "ich bin gefahren"],
                  ["kommen", "ich bin gekommen"],
                  ["fliegen", "ich bin geflogen"],
                  ["aufstehen", "ich bin aufgestanden"],
                  ["bleiben", "ich bin geblieben"],
                  ["sein", "ich bin gewesen"],
                ],
                speakColumns: [1],
              },
              {
                type: "rule",
                title: T("Separabili e inseparabili"),
                text: T(
                  "Nei verbi separabili ge- va tra il prefisso e la radice: einkaufen → eingekauft, fernsehen → ferngesehen, anrufen → angerufen. I verbi con prefisso inseparabile (be-, ver-, er-, ent-, emp-, ge-, zer-) non prendono ge-: besuchen → besucht, verstehen → verstanden, erzählen → erzählt, bekommen → bekommen.",
                ),
              },
              {
                type: "rule",
                title: T("I verbi in -ieren"),
                text: T("I verbi in -ieren, quasi tutti di origine latina o francese, non prendono ge-: studieren → studiert, telefonieren → telefoniert, fotografieren → fotografiert, passieren → ist passiert (con sein)."),
              },
              {
                type: "examples",
                items: [
                  { target: "Letztes Jahr sind wir nach Wien gefahren und dort zwei Wochen geblieben.", translation: T("L'anno scorso siamo andati a Vienna e siamo rimasti lì due settimane.") },
                  { target: "Ich bin um sechs aufgestanden und habe im Supermarkt eingekauft.", translation: T("Mi sono alzato alle sei e ho fatto la spesa al supermercato.") },
                  { target: "Was ist passiert? — Ich habe die Frage nicht verstanden.", translation: T("Che cosa è successo? — Non ho capito la domanda.") },
                ],
              },
              { type: "tip", text: T("fahren usa sein quando si va da qualche parte («Ich bin nach Rom gefahren»), ma haben quando ha un complemento oggetto: «Ich habe das Auto gefahren» (ho guidato la macchina).") },
            ],
            vocab: [
              vocab("gegangen", "gegangen", "verb", "andato (participio di gehen)", { notes: "gehen – ging – ist gegangen." }),
              vocab("gefahren", "gefahren", "verb", "andato con un mezzo (participio di fahren)", { notes: "fahren – fuhr – ist gefahren." }),
              vocab("geblieben", "geblieben", "verb", "rimasto (participio di bleiben)", { notes: "bleiben – blieb – ist geblieben." }),
              vocab("gewesen", "gewesen", "verb", "stato (participio di sein)", { notes: "sein – war – ist gewesen." }),
              vocab("reise", "die Reise", "noun", "viaggio", { gender: "f", forms: [["plurale", "die Reisen"]], coll: ["eine Reise machen"] }),
              vocab("zurueck", "zurück", "adverb", "indietro, di ritorno", { coll: ["zurückkommen", "hin und zurück"] }),
              vocab("passieren", "passieren", "verb", "succedere", { forms: [["Perfekt", "ist passiert"]] }),
              vocab("letztes-jahr", "letztes Jahr", "phrase", "l'anno scorso", {}),
            ],
            generate: ["meaning_choice", "match", "produce"],
            exercises: [
              cloze("bin-gefahren", "grammar", ["de.perfekt.sein"], { text: "Letzten Sommer ___ ich nach Spanien gefahren.", answers: ["bin"], tr: "L'estate scorsa sono andato in Spagna.", why: "Spostamento: Perfekt con sein.", errors: [["habe", "grammar", "fahren nel senso di andare da qualche parte usa sein: «bin gefahren»."]] }),
              cloze("sind-gekommen", "grammar", ["de.perfekt.sein"], { text: "Wann ___ ihr nach Hause gekommen?", answers: ["seid"], tr: "Quando siete tornati a casa?", why: "kommen → sein; ihr seid.", errors: [["habt", "grammar", "kommen usa sein: «seid gekommen»."], ["sind", "grammar", "Con ihr: «seid»."]] }),
              cloze("hat-geschlafen", "grammar", ["de.perfekt.sein", "de.perfekt"], { text: "Das Baby ___ zehn Stunden geschlafen.", answers: ["hat"], tr: "Il bambino ha dormito dieci ore.", why: "schlafen non indica spostamento né cambiamento: haben." }),
              cloze("eingekauft", "grammar", ["de.partizip", "de.verben.trennbar"], { text: "Ich habe schon ___. (einkaufen)", answers: ["eingekauft"], tr: "Ho già fatto la spesa.", why: "Separabile: ge- tra prefisso e radice.", errors: [["geeinkauft", "morphology", "Nei separabili ge- va dopo il prefisso: «eingekauft»."]] }),
              cloze("besucht", "grammar", ["de.partizip"], { text: "Wir haben unsere Großeltern ___. (besuchen)", answers: ["besucht"], tr: "Siamo andati a trovare i nonni.", why: "Prefisso inseparabile be-: niente ge-.", errors: [["gebesucht", "morphology", "I verbi con be- non prendono ge-: «besucht»."]] }),
              cloze("studiert", "grammar", ["de.partizip"], { text: "Sie hat in Bologna Medizin ___. (studieren)", answers: ["studiert"], tr: "Ha studiato medicina a Bologna.", why: "Verbi in -ieren: niente ge-.", errors: [["gestudiert", "morphology", "I verbi in -ieren non prendono ge-: «studiert»."]] }),
              choice("aufgestanden", "grammar", ["de.perfekt.sein", "de.verben.trennbar"], { q: "Heute ___ ich um sechs ___.", options: ["bin … aufgestanden", "habe … aufgestanden", "bin … aufgesteht"], why: "aufstehen è un cambiamento di stato (sein) e un verbo forte separabile: aufgestanden.", wrong: { 1: ["grammar", "aufstehen usa sein: «bin aufgestanden»."] } }),
              choice("verstanden", "grammar", ["de.partizip"], { q: "Il participio di verstehen è:", native: true, options: ["verstanden", "geverstanden", "verstehen"], why: "Prefisso inseparabile ver- e verbo forte: verstanden." }),
              order("sind-geblieben", ["de.perfekt.sein"], { tokens: ["Wir", "sind", "zwei", "Wochen", "in", "Wien", "geblieben."], distractors: ["haben"], tr: "Siamo rimasti due settimane a Vienna.", why: "bleiben usa sein." }),
              translate("was-passiert", "writing", ["de.perfekt.sein", "de.partizip"], {
                src: "Che cosa è successo ieri?",
                answers: ["Was ist gestern passiert?", "Was ist denn gestern passiert?"],
                why: "passieren: Perfekt con sein, participio senza ge-.",
                errors: [["Was hat gestern passiert?", "grammar", "passieren usa sein: «Was ist passiert?»."], ["Was ist gestern gepassiert?", "morphology", "I verbi in -ieren non prendono ge-: «passiert»."]],
              }),
              choice("listen-reise", "listening", ["de.perfekt.sein"], {
                nativeOptions: true,
                native: true,
                instr: "Ascolta e rispondi.",
                audio: "Im Mai bin ich mit dem Zug nach Hamburg gefahren. Ich bin bei meinem Bruder geblieben, wir haben viel gesehen. Zurück bin ich dann geflogen, weil es schneller war.",
                q: "🔊 Come è tornato a casa?",
                options: ["In aereo", "In treno", "In macchina con il fratello"],
                why: "«Zurück bin ich dann geflogen».",
              }),
              speak("speak-sein", ["de.perfekt.sein"], { text: "Am Sonntag bin ich zu Hause geblieben.", tr: "Domenica sono rimasto a casa.", why: "«geblieben»: ie si pronuncia [iː] lunga." }),
            ],
          },
          {
            id: "test",
            kind: "unit_test",
            title: T("Verifica: il Perfekt"),
            objectives: [T("Dimostrare di saper formare il Perfekt con l'ausiliare e il participio corretti")],
            estimatedMinutes: 12,
            exercises: [
              cloze("t-gekauft", "grammar", ["de.partizip"], { text: "Ich habe ein neues Handy ___. (kaufen)", answers: ["gekauft"], tr: "Ho comprato un cellulare nuovo.", why: "Regolare: gekauft." }),
              cloze("t-geschrieben", "grammar", ["de.partizip"], { text: "Hast du die Karte ___? (schreiben)", answers: ["geschrieben"], tr: "Hai scritto la cartolina?", why: "Forte: geschrieben." }),
              cloze("t-bin", "grammar", ["de.perfekt.sein"], { text: "Ich ___ gestern spät nach Hause gegangen.", answers: ["bin"], tr: "Ieri sono tornato a casa tardi.", why: "gehen → sein." }),
              cloze("t-angerufen", "grammar", ["de.partizip", "de.verben.trennbar"], { text: "Hat dich Paul ___? (anrufen)", answers: ["angerufen"], tr: "Ti ha chiamato Paul?", why: "Separabile e forte: angerufen." }),
              cloze("t-erzaehlt", "grammar", ["de.partizip"], { text: "Sie hat mir alles ___. (erzählen)", answers: ["erzählt"], tr: "Mi ha raccontato tutto.", why: "Prefisso er-: niente ge-." }),
              choice("t-hilfsverb", "grammar", ["de.perfekt.sein"], { q: "Quale verbo forma il Perfekt con sein?", native: true, options: ["fliegen", "schlafen", "arbeiten"], why: "fliegen indica uno spostamento." }),
              choice("t-wortstellung", "grammar", ["de.perfekt"], { q: "Quale frase è corretta?", native: true, options: ["Gestern haben wir lange gearbeitet.", "Gestern wir haben lange gearbeitet.", "Gestern haben wir gearbeitet lange."], why: "Verbo al secondo posto, participio in fondo." }),
              translate("t-wien", "writing", ["de.perfekt.sein", "de.perfekt"], {
                src: "L'anno scorso siamo andati a Vienna e abbiamo visitato molti musei.",
                answers: ["Letztes Jahr sind wir nach Wien gefahren und haben viele Museen besucht.", "Wir sind letztes Jahr nach Wien gefahren und haben viele Museen besucht.", "Letztes Jahr sind wir nach Wien gereist und haben viele Museen besucht.", "Wir sind letztes Jahr nach Wien gereist und haben viele Museen besucht."],
                why: "fahren → sein; besuchen → haben, senza ge-.",
                errors: [["Letztes Jahr haben wir nach Wien gefahren und haben viele Museen besucht.", "grammar", "fahren (andare da qualche parte) usa sein: «sind … gefahren»."], ["Letztes Jahr sind wir nach Wien gefahren und haben viele Museen gebesucht.", "morphology", "besuchen non prende ge-: «besucht»."]],
              }),
              choice("t-listen", "listening", ["de.perfekt"], {
                nativeOptions: true,
                native: true,
                instr: "Ascolta e rispondi.",
                audio: "Entschuldigung, dass ich zu spät bin! Ich habe den Bus verpasst und dann bin ich zu Fuß gekommen.",
                q: "🔊 Perché è in ritardo?",
                options: ["Ha perso l'autobus", "Si è svegliato tardi", "Ha avuto un incidente"],
                why: "«Ich habe den Bus verpasst».",
              }),
              speak("t-speak", ["de.perfekt", "de.perfekt.sein"], { text: "Ich bin nach Berlin gefahren und habe meine Freunde besucht.", tr: "Sono andato a Berlino e ho visitato i miei amici.", why: "Due ausiliari diversi nella stessa frase: bin gefahren, habe besucht." }),
            ],
          },
        ],
      },
    ],
  },
];
