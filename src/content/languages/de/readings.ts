/**
 * Reading Studio — German graded texts.
 * Originals are written for the course; the C1 text is the opening of Kafka's
 * "Die Verwandlung" (public domain).
 */
import type { ReadingDef } from "../../types";
import { T, gloss, rq, vocab } from "../../dsl";

const G = "de.lettura.globale";
const D = "de.lettura.dettagli";
const I = "de.lettura.inferenza";
const L = "de.lettura.lessico";

export const deReadings: ReadingDef[] = [
  {
    id: "jonas-tag",
    cefr: "A1",
    title: "Ein Tag von Jonas",
    subtitle: T("La giornata tipo di uno studente di Lipsia: verbi separabili e ordine delle parole."),
    genre: "narrative",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Verbi separabili e parentesi verbale"), T("Posizione del verbo (V2) e inversione"), T("Accusativo con «anrufen»")],
      comprehension: [T("Capire la routine quotidiana di una persona"), T("Trovare orari e luoghi nel testo")],
    },
    paragraphs: [
      {
        text: "Jonas ist 22 Jahre alt und studiert Informatik in Leipzig. Er wohnt in einer WG mit zwei Freundinnen. Die Wohnung ist alt, aber sie ist hell und gemütlich.",
        translation: T("Jonas ha 22 anni e studia informatica a Lipsia. Abita in un appartamento condiviso con due amiche. L'appartamento è vecchio, ma è luminoso e accogliente."),
      },
      {
        text: "Jonas steht jeden Tag um sieben Uhr auf. Zuerst trinkt er einen Kaffee, dann fährt er mit dem Fahrrad zur Uni. Die Vorlesung fängt um neun Uhr an.",
        translation: T("Jonas si alza ogni giorno alle sette. Prima beve un caffè, poi va all'università in bicicletta. La lezione comincia alle nove."),
      },
      {
        text: "Am Nachmittag arbeitet er in einem Café. Am Abend kocht er oft mit seinen Mitbewohnerinnen. Am Wochenende ruft er seine Eltern an. Sie wohnen in Dresden.",
        translation: T("Il pomeriggio lavora in un bar. La sera cucina spesso con le sue coinquiline. Nel fine settimana telefona ai genitori. Abitano a Dresda."),
      },
    ],
    glossary: [
      gloss(vocab("wg", "die WG", "noun", "l'appartamento condiviso", { gender: "f", notes: "Abbreviazione di «Wohngemeinschaft»; si pronuncia [veː ˈɡeː]. Molto comune tra gli studenti." }), "WG"),
      gloss(vocab("gemuetlich", "gemütlich", "adjective", "accogliente, confortevole", { notes: "Parola tipicamente tedesca: indica un'atmosfera calda e rilassata." })),
      gloss(vocab("aufstehen", "aufstehen", "verb", "alzarsi (dal letto)", { forms: [["er", "steht … auf"], ["Perfekt", "ist aufgestanden"]], notes: "Verbo separabile: il prefisso «auf» va in fondo alla frase." }), "steht"),
      gloss(vocab("fahrrad", "das Fahrrad", "noun", "la bicicletta", { gender: "n", forms: [["plurale", "die Fahrräder"]], coll: ["mit dem Fahrrad fahren"] }), "Fahrrad"),
      gloss(vocab("vorlesung", "die Vorlesung", "noun", "la lezione universitaria", { gender: "f", forms: [["plurale", "die Vorlesungen"]] }), "Vorlesung"),
      gloss(vocab("anfangen", "anfangen", "verb", "cominciare", { forms: [["er/sie/es", "fängt … an"], ["Perfekt", "hat angefangen"]], notes: "Separabile e con Umlaut alla 2ª e 3ª persona: du fängst an, er fängt an." }), "fängt"),
      gloss(vocab("mitbewohnerin", "die Mitbewohnerin", "noun", "la coinquilina", { gender: "f", forms: [["maschile", "der Mitbewohner"], ["plurale", "die Mitbewohnerinnen"]] }), "Mitbewohnerinnen"),
      gloss(vocab("anrufen", "anrufen", "verb", "telefonare a", { forms: [["er", "ruft … an"], ["Perfekt", "hat angerufen"]], notes: "Vuole l'accusativo: «Er ruft seine Eltern an» (non il dativo come in italiano «telefonare a»)." }), "ruft"),
    ],
    notes: [
      { anchor: "Jonas steht jeden Tag um sieben Uhr auf.", kind: "grammar", note: T("Verbo separabile «aufstehen»: la parte coniugata («steht») sta in seconda posizione, il prefisso («auf») chiude la frase. Tra i due si forma la «parentesi verbale» (Satzklammer).") },
      { anchor: "dann fährt er mit dem Fahrrad zur Uni", kind: "grammar", note: T("Se la frase comincia con un avverbio («dann»), il verbo resta al secondo posto e il soggetto va dopo: inversione (V2).") },
      { anchor: "Am Wochenende ruft er seine Eltern an.", kind: "grammar", note: T("«anrufen» regge l'accusativo: seine Eltern. È un errore frequente per gli italofoni usare il dativo.") },
    ],
    questions: [
      rq("q1", [G], { q: "Di che cosa parla il testo?", native: true, options: ["Della giornata tipica di uno studente", "Di un viaggio da Lipsia a Dresda", "Di un problema con la casa"], why: "Il testo segue Jonas dalla sveglia alla sera: la sua routine." }),
      rq("q2", [D], { q: "Come va all'università Jonas?", native: true, options: ["In bicicletta", "In autobus", "A piedi"], why: "«dann fährt er mit dem Fahrrad zur Uni»." }),
      rq("q3", [D], { q: "Dove abitano i genitori di Jonas?", native: true, options: ["A Dresda", "A Lipsia", "Nella sua stessa WG"], why: "«Sie wohnen in Dresden»: «sie» qui si riferisce ai genitori." }),
      rq("q4", [L], { q: "Una «WG» è…", native: true, options: ["un appartamento condiviso tra coinquilini", "un'aula universitaria", "un bar per studenti"], why: "WG = Wohngemeinschaft: Jonas vive lì con due «Mitbewohnerinnen»." }),
    ],
  },
  {
    id: "mail-vermieterin",
    cefr: "A2",
    title: "Eine E-Mail an die Vermieterin",
    subtitle: T("Un'email formale per segnalare un problema in casa: Perfekt, «weil» e «Sie»."),
    genre: "email",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Perfekt con haben e sein"), T("Subordinate con «weil» e «dass» (verbo in fondo)"), T("Forma di cortesia «Sie» e formule della lettera formale")],
      comprehension: [T("Capire scopo e richiesta di un'email formale"), T("Riconoscere il registro formale")],
    },
    paragraphs: [
      {
        text: "Sehr geehrte Frau Hoffmann,\nich schreibe Ihnen, weil die Heizung in meiner Wohnung seit Montag nicht funktioniert. Ich habe schon zweimal versucht, Sie anzurufen, aber ich habe Sie leider nicht erreicht.",
        translation: T("Gentile signora Hoffmann,\nLe scrivo perché il riscaldamento del mio appartamento non funziona da lunedì. Ho già provato due volte a telefonarLe, ma purtroppo non sono riuscito a raggiungerLa."),
      },
      {
        text: "Am Wochenende war es sehr kalt, und ich habe in der Küche mit dem Backofen geheizt. Das ist natürlich keine gute Lösung. Mein Nachbar hat gesagt, dass seine Heizung auch kaputt ist.",
        translation: T("Nel fine settimana ha fatto molto freddo e ho scaldato la cucina con il forno. Naturalmente non è una buona soluzione. Il mio vicino ha detto che anche il suo riscaldamento è rotto."),
      },
      {
        text: "Könnten Sie bitte so bald wie möglich einen Techniker schicken? Ich bin von Montag bis Freitag ab 17 Uhr zu Hause. Am Samstag bin ich den ganzen Tag da.\nVielen Dank im Voraus.\nMit freundlichen Grüßen\nPaolo Rinaldi",
        translation: T("Potrebbe mandare un tecnico il prima possibile? Sono a casa dal lunedì al venerdì dalle 17. Il sabato ci sono tutto il giorno.\nGrazie in anticipo.\nCordiali saluti\nPaolo Rinaldi"),
      },
    ],
    glossary: [
      gloss(vocab("vermieterin", "die Vermieterin", "noun", "la padrona di casa (che affitta)", { gender: "f", forms: [["maschile", "der Vermieter"]], family: ["vermieten", "der Mieter", "die Miete"] }), "Vermieterin"),
      gloss(vocab("heizung", "die Heizung", "noun", "il riscaldamento; il termosifone", { gender: "f", family: ["heizen"] }), "Heizung"),
      gloss(vocab("versuchen", "versuchen", "verb", "provare, tentare", { forms: [["Perfekt", "hat versucht"]], notes: "Con «zu» + infinito: versuchen, Sie anzurufen." }), "versucht"),
      gloss(vocab("erreichen", "erreichen", "verb", "raggiungere (anche al telefono)", { forms: [["Perfekt", "hat erreicht"]] }), "erreicht"),
      gloss(vocab("backofen", "der Backofen", "noun", "il forno", { gender: "m", forms: [["plurale", "die Backöfen"]] }), "Backofen"),
      gloss(vocab("loesung", "die Lösung", "noun", "la soluzione", { gender: "f", family: ["lösen"] }), "Lösung"),
      gloss(vocab("kaputt", "kaputt", "adjective", "rotto, guasto", { register: "informal" })),
      gloss(vocab("so-bald-wie-moeglich", "so bald wie möglich", "phrase", "il prima possibile")),
      gloss(vocab("im-voraus", "im Voraus", "phrase", "in anticipo")),
    ],
    notes: [
      { anchor: "Sehr geehrte Frau Hoffmann,", kind: "culture", note: T("Apertura standard delle lettere formali. Dopo la virgola la frase successiva comincia con la minuscola: «ich schreibe…».") },
      { anchor: "weil die Heizung in meiner Wohnung seit Montag nicht funktioniert", kind: "grammar", note: T("Frase secondaria con «weil»: il verbo coniugato va in fondo («funktioniert»). «Seit» + dativo con il presente: l'azione dura ancora.") },
      { anchor: "Könnten Sie bitte", kind: "grammar", note: T("Konjunktiv II di «können» per una richiesta cortese: più gentile di «Können Sie…?».") },
      { anchor: "Mit freundlichen Grüßen", kind: "culture", note: T("Chiusura standard della corrispondenza formale, senza virgola finale. Abbreviata in «MfG» solo in contesti informali.") },
    ],
    questions: [
      rq("q1", [G], { q: "Qual è lo scopo dell'email?", native: true, options: ["Chiedere alla padrona di casa di mandare un tecnico", "Disdire il contratto d'affitto", "Lamentarsi di un vicino rumoroso"], why: "La richiesta centrale è «Könnten Sie bitte … einen Techniker schicken?»." }),
      rq("q2", [D], { q: "Da quando il riscaldamento non funziona?", native: true, options: ["Da lunedì", "Dal fine settimana", "Da sabato"], why: "«seit Montag nicht funktioniert»." }),
      rq("q3", [I], { q: "Perché Paolo cita il vicino?", native: true, options: ["Per far capire che il guasto riguarda forse tutto l'edificio", "Perché il vicino è un tecnico", "Perché il vicino ha rotto il riscaldamento"], why: "Anche la caldaia del vicino è «kaputt»: il problema potrebbe essere centrale, il che rende l'intervento più urgente." }),
      rq("q4", [L], { q: "«Ich habe Sie leider nicht erreicht» significa…", native: true, options: ["purtroppo non sono riuscito a parlarLe al telefono", "purtroppo non L'ho raggiunta a piedi", "purtroppo non Le ho scritto"], why: "«jemanden erreichen» al telefono = riuscire a contattare qualcuno." }),
    ],
  },
  {
    id: "stadt-kurze-wege",
    cefr: "B2",
    title: "Die Stadt der kurzen Wege",
    subtitle: T("Articolo sull'urbanistica di prossimità: passivo, Konjunktiv II e composti."),
    genre: "article",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Passivo con «werden» (wird getestet, wurden umgewandelt)"), T("Konjunktiv I nel discorso indiretto (funktioniere, fehle) e Konjunktiv II per le ipotesi (wäre, hätten)"), T("Parole composte (Großstadt, Grünflächen)")],
      comprehension: [T("Individuare problema, proposta e obiezioni"), T("Distinguere fatti e valutazioni dell'autore")],
    },
    paragraphs: [
      {
        text: "Wer in einer Großstadt lebt, verbringt oft mehr als eine Stunde täglich im Verkehr. Stadtplaner diskutieren deshalb seit einigen Jahren über ein Modell, das in Paris als „Stadt der Viertelstunde“ bekannt geworden ist: Alles, was man für den Alltag braucht, soll innerhalb von fünfzehn Minuten zu Fuß oder mit dem Rad erreichbar sein.",
        translation: T("Chi vive in una grande città trascorre spesso più di un'ora al giorno nel traffico. Per questo da alcuni anni gli urbanisti discutono di un modello che a Parigi è diventato noto come «città dei quindici minuti»: tutto ciò che serve nella vita quotidiana dovrebbe essere raggiungibile entro quindici minuti a piedi o in bicicletta."),
      },
      {
        text: "In mehreren deutschen Städten wird das Konzept bereits getestet. In Teilen von Hamburg wurden Parkplätze in Grünflächen umgewandelt, und in Wohnvierteln werden neue Geschäfte, Arztpraxen und Kitas angesiedelt. Die Bewohner sollen nicht mehr für jeden Einkauf ins Auto steigen müssen.",
        translation: T("In diverse città tedesche il concetto viene già sperimentato. In alcune zone di Amburgo dei parcheggi sono stati trasformati in aree verdi, e nei quartieri residenziali si insediano nuovi negozi, studi medici e asili nido. Gli abitanti non dovrebbero più essere costretti a prendere l'auto per ogni spesa."),
      },
      {
        text: "Kritiker wenden ein, dass das Modell vor allem für wohlhabende Innenstädte funktioniere. Am Stadtrand fehle oft die nötige Infrastruktur, und steigende Mieten könnten Familien mit geringem Einkommen verdrängen.",
        translation: T("I critici obiettano che il modello funzionerebbe soprattutto nei centri benestanti. In periferia spesso mancherebbero le infrastrutture necessarie, e l'aumento degli affitti potrebbe allontanare le famiglie a basso reddito."),
      },
      {
        text: "Trotzdem zeigen erste Ergebnisse, dass die Lebensqualität steigt, wenn Wege kürzer werden. Wäre der öffentliche Raum überall so gestaltet, hätten Städte nicht nur weniger Lärm, sondern auch mehr Orte, an denen sich Nachbarn tatsächlich begegnen.",
        translation: T("Ciononostante i primi risultati mostrano che la qualità della vita migliora quando i tragitti si accorciano. Se lo spazio pubblico fosse progettato così ovunque, le città avrebbero non solo meno rumore, ma anche più luoghi in cui i vicini si incontrano davvero."),
      },
    ],
    glossary: [
      gloss(vocab("stadtplaner", "der Stadtplaner", "noun", "l'urbanista", { gender: "m", forms: [["plurale", "die Stadtplaner"]], notes: "Composto: Stadt (città) + Planer (pianificatore). In tedesco il genere è quello dell'ultimo elemento." }), "Stadtplaner"),
      gloss(vocab("alltag", "der Alltag", "noun", "la vita quotidiana", { gender: "m", family: ["alltäglich"] }), "Alltag"),
      gloss(vocab("erreichbar", "erreichbar", "adjective", "raggiungibile", { family: ["erreichen"], notes: "Suffisso -bar = -bile: machbar (fattibile), lesbar (leggibile)." })),
      gloss(vocab("umwandeln", "umwandeln", "verb", "trasformare", { forms: [["Partizip II", "umgewandelt"]], coll: ["etwas in etwas umwandeln"] }), "umgewandelt"),
      gloss(vocab("kita", "die Kita", "noun", "l'asilo nido", { gender: "f", forms: [["plurale", "die Kitas"]], notes: "Abbreviazione di «Kindertagesstätte»." }), "Kitas"),
      gloss(vocab("ansiedeln", "ansiedeln", "verb", "insediare, stabilire", { forms: [["Partizip II", "angesiedelt"]] }), "angesiedelt"),
      gloss(vocab("einwenden", "einwenden", "verb", "obiettare", { forms: [["sie (pl.)", "wenden … ein"]], register: "formal", family: ["der Einwand"] }), "wenden"),
      gloss(vocab("wohlhabend", "wohlhabend", "adjective", "benestante", { syn: ["reich"], register: "formal" }), "wohlhabende"),
      gloss(vocab("verdraengen", "verdrängen", "verb", "soppiantare, scacciare; rimuovere (psicologia)", { notes: "Nel lessico urbano indica l'espulsione dei residenti per l'aumento dei prezzi (gentrificazione)." }), "verdrängen"),
      gloss(vocab("begegnen", "begegnen", "verb", "incontrare (per caso)", { notes: "Regge il dativo e forma il Perfekt con «sein»: Ich bin ihm begegnet." }), "begegnen"),
    ],
    notes: [
      { anchor: "Wer in einer Großstadt lebt, verbringt", kind: "grammar", note: T("Relativa libera con «wer» (chi): la secondaria fa da soggetto e occupa la prima posizione, quindi il verbo principale («verbringt») segue subito dopo la virgola.") },
      { anchor: "wird das Konzept bereits getestet", kind: "grammar", note: T("Passivo di processo (Vorgangspassiv): werden + participio II. Mette in primo piano l'azione, non chi la compie.") },
      { anchor: "wurden Parkplätze in Grünflächen umgewandelt", kind: "grammar", note: T("Passivo al Präteritum: wurden + participio. In italiano: sono stati trasformati.") },
      { anchor: "dass das Modell vor allem für wohlhabende Innenstädte funktioniere", kind: "grammar", note: T("Konjunktiv I («funktioniere», «fehle») nel discorso indiretto: il giornalista riporta l'opinione dei critici senza farla propria. È tipico del linguaggio giornalistico.") },
      { anchor: "Wäre der öffentliche Raum überall so gestaltet, hätten Städte", kind: "grammar", note: T("Periodo ipotetico con Konjunktiv II e senza «wenn»: il verbo va in prima posizione («Wäre…»). Equivale a «Wenn der öffentliche Raum … gestaltet wäre».") },
    ],
    questions: [
      rq("q1", [G], { q: "Worum geht es in dem Artikel?", options: ["Um ein Stadtmodell, in dem alles Wichtige in kurzer Zeit erreichbar ist, mit Vorteilen und Kritik.", "Um die Geschichte der Stadt Paris.", "Um ein Verbot von Autos in allen deutschen Städten."], why: "L'articolo presenta la «città dei quindici minuti», gli esperimenti in Germania e le obiezioni." }),
      rq("q2", [D], { q: "Was ist in Teilen von Hamburg passiert?", options: ["Parkplätze wurden zu Grünflächen.", "Neue Autobahnen wurden gebaut.", "Die Mieten sind gesunken."], why: "«In Teilen von Hamburg wurden Parkplätze in Grünflächen umgewandelt»." }),
      rq("q3", [I], { q: "Warum steht der dritte Absatz im Konjunktiv I?", options: ["Weil der Autor die Meinung der Kritiker wiedergibt, ohne sie zu übernehmen.", "Weil die Kritik in der Zukunft liegt.", "Weil es sich um einen Wunsch des Autors handelt."], why: "«funktioniere», «fehle»: discorso indiretto, distanza del giornalista dall'opinione riportata." }),
      rq("q4", [L], { q: "„Steigende Mieten könnten Familien verdrängen“ bedeutet, dass Familien…", options: ["wegziehen müssen, weil das Wohnen zu teuer wird", "ihre Probleme vergessen", "mehr Platz bekommen"], why: "«verdrängen» = scacciare: gli affitti alti costringono le famiglie ad andarsene." }),
    ],
  },
  {
    id: "verwandlung",
    cefr: "C1",
    title: "Die Verwandlung — Kapitel I",
    subtitle: T("L'incipit di Kafka: la trasformazione di Gregor Samsa raccontata con calma burocratica."),
    genre: "literary",
    source: { kind: "public_domain", author: "Franz Kafka", work: "Die Verwandlung", year: 1915 },
    objectives: {
      grammar: [T("Präteritum narrativo (erwachte, fand, lag)"), T("Attributi participiali estesi (von bogenförmigen Versteifungen geteilten Bauch)"), T("Subordinate con «als» e «wenn», relativa con «dessen»")],
      comprehension: [T("Cogliere il contrasto tra evento assurdo e tono calmo"), T("Inferire lo stato d'animo di Gregor")],
    },
    paragraphs: [
      {
        text: "Als Gregor Samsa eines Morgens aus unruhigen Träumen erwachte, fand er sich in seinem Bett zu einem ungeheueren Ungeziefer verwandelt. Er lag auf seinem panzerartig harten Rücken und sah, wenn er den Kopf ein wenig hob, seinen gewölbten, braunen, von bogenförmigen Versteifungen geteilten Bauch, auf dessen Höhe sich die Bettdecke, zum gänzlichen Niedergleiten bereit, kaum noch erhalten konnte. Seine vielen, im Vergleich zu seinem sonstigen Umfang kläglich dünnen Beine flimmerten ihm hilflos vor den Augen.",
        translation: T("Quando Gregor Samsa si svegliò una mattina da sogni inquieti, si ritrovò nel suo letto trasformato in un mostruoso insetto. Giaceva sulla schiena, dura come una corazza, e, sollevando un poco la testa, vedeva il suo ventre bruno e convesso, diviso da nervature arcuate, sulla cui sommità la coperta, pronta a scivolare giù del tutto, si reggeva a stento. Le sue numerose zampe, pietosamente sottili rispetto al resto del corpo, gli tremolavano impotenti davanti agli occhi."),
      },
      {
        text: "»Was ist mit mir geschehen?«, dachte er. Es war kein Traum. Sein Zimmer, ein richtiges, nur etwas zu kleines Menschenzimmer, lag ruhig zwischen den vier wohlbekannten Wänden.",
        translation: T("«Che cosa mi è successo?» pensò. Non era un sogno. La sua stanza, una vera stanza da essere umano, solo un po' troppo piccola, stava tranquilla tra le quattro ben note pareti."),
      },
    ],
    glossary: [
      gloss(vocab("unruhig", "unruhig", "adjective", "inquieto, agitato", { ant: ["ruhig"] }), "unruhigen"),
      gloss(vocab("erwachen", "erwachen", "verb", "svegliarsi (letterario)", { register: "literary", syn: ["aufwachen"], forms: [["Präteritum", "erwachte"]] }), "erwachte"),
      gloss(vocab("ungeheuer", "ungeheuer", "adjective", "enorme, mostruoso", { family: ["das Ungeheuer (il mostro)"], notes: "Kafka scrive la forma arcaica «ungeheueren»." }), "ungeheueren"),
      gloss(vocab("ungeziefer", "das Ungeziefer", "noun", "gli insetti nocivi, i parassiti", { gender: "n", notes: "Termine collettivo e spregiativo, senza un animale preciso: Kafka evita volutamente di dire che cosa sia Gregor. In origine indicava l'animale impuro, non adatto al sacrificio." }), "Ungeziefer"),
      gloss(vocab("panzer", "panzerartig", "adjective", "simile a una corazza", { notes: "Composto: der Panzer (corazza) + -artig (simile a)." })),
      gloss(vocab("gewoelbt", "gewölbt", "adjective", "convesso, a volta", { family: ["das Gewölbe (la volta)"] }), "gewölbten"),
      gloss(vocab("klaeglich", "kläglich", "adverb", "miseramente, pietosamente")),
      gloss(vocab("flimmern", "flimmern", "verb", "tremolare, sfarfallare", { forms: [["Präteritum", "flimmerten"]] }), "flimmerten"),
      gloss(vocab("geschehen", "geschehen", "verb", "accadere", { forms: [["Präteritum", "geschah"], ["Perfekt", "ist geschehen"]], register: "formal", syn: ["passieren"] })),
    ],
    notes: [
      { anchor: "Als Gregor Samsa eines Morgens aus unruhigen Träumen erwachte", kind: "grammar", note: T("«Als» per un singolo evento nel passato (mentre «wenn» indica ripetizione). «Eines Morgens» è un genitivo avverbiale: una mattina.") },
      { anchor: "fand er sich in seinem Bett zu einem ungeheueren Ungeziefer verwandelt", kind: "style", note: T("L'evento più assurdo è riferito nella prima frase, con tono neutro e preciso, senza stupore del narratore: è la cifra dello stile kafkiano.") },
      { anchor: "auf dessen Höhe", kind: "grammar", note: T("«dessen» è il pronome relativo al genitivo (il cui), riferito a «Bauch»: sulla cui sommità.") },
      { anchor: "von bogenförmigen Versteifungen geteilten Bauch", kind: "grammar", note: T("Attributo esteso (erweitertes Attribut): un participio con i suoi complementi si colloca prima del nome. In italiano diventa una relativa o un participio posposto.") },
      { anchor: "Es war kein Traum.", kind: "style", note: T("Frase brevissima dopo un periodo lungo e complesso: chiude ogni via di fuga, per il personaggio e per il lettore.") },
    ],
    questions: [
      rq("q1", [I], { q: "Was ist an der Art, wie Kafka die Verwandlung erzählt, auffällig?", options: ["Das Unglaubliche wird ruhig und sachlich beschrieben, ohne Erklärung.", "Der Erzähler zeigt großes Entsetzen und viele Gefühle.", "Die Verwandlung wird als Traum aufgeklärt."], why: "Nessuna spiegazione, descrizione minuziosa e tono neutro; anzi, «Es war kein Traum»." }),
      rq("q2", [D], { q: "Wie sieht Gregor seinen Körper?", options: ["Mit hartem Rücken, gewölbtem Bauch und vielen dünnen Beinen.", "Mit Flügeln und einem langen Schwanz.", "Genauso wie vorher, nur kleiner."], why: "«panzerartig harten Rücken», «gewölbten … Bauch», «vielen … dünnen Beine»." }),
      rq("q3", [L], { q: "Das Wort „Ungeziefer“ bezeichnet…", options: ["lästige oder schädliche Tiere ganz allgemein, ohne eine bestimmte Art zu nennen", "einen bestimmten Käfer", "ein Fabelwesen aus Märchen"], why: "È un collettivo generico e spregiativo: Kafka non precisa la specie." }),
      rq("q4", [I], { q: "Welche Wirkung hat die Beschreibung des Zimmers im zweiten Absatz?", options: ["Die vertraute, normale Umgebung macht die Verwandlung noch beunruhigender.", "Sie zeigt, dass Gregor in einem fremden Haus ist.", "Sie erklärt, warum Gregor sich verwandelt hat."], why: "«ein richtiges … Menschenzimmer», «wohlbekannten Wänden»: la normalità attorno rende l'assurdo più inquietante." }),
    ],
  },
];
