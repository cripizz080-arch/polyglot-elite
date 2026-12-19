/**
 * Reading Studio — German library, second set: dialogue, biography, informative, history,
 * science and philosophy, from A1 to C2. Originals written for the course, except the C2 text:
 * the opening of Kant's "Beantwortung der Frage: Was ist Aufklärung?" (1784, public domain,
 * modern spelling).
 */
import type { ReadingDef } from "../../types";
import { T, gloss, rq, vocab } from "../../dsl";

const G = "de.lettura.globale";
const D = "de.lettura.dettagli";
const I = "de.lettura.inferenza";
const L = "de.lettura.lessico";

export const deLibrary: ReadingDef[] = [
  {
    id: "beim-baecker",
    cefr: "A1",
    title: "Beim Bäcker",
    subtitle: T("Un dialogo in panetteria: ordinare, chiedere il prezzo, pagare."),
    genre: "dialogue",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Formule per ordinare: «Ich hätte gern…», «Was darf es sein?»"), T("Domande con verbo modale: «Kann ich mit Karte zahlen?»"), T("Prezzi e numeri in euro")],
      comprehension: [T("Seguire un breve dialogo di acquisto"), T("Trovare prezzi e quantità")],
    },
    paragraphs: [
      {
        text: "Verkäuferin: Guten Morgen! Was darf es sein?\nLuca: Guten Morgen. Ich hätte gern zwei Brötchen und ein Roggenbrot, bitte.\nVerkäuferin: Das Roggenbrot ganz oder geschnitten?\nLuca: Geschnitten, bitte.",
        translation: T("Commessa: Buongiorno! Che cosa desidera?\nLuca: Buongiorno. Vorrei due panini e un pane di segale, per favore.\nCommessa: Il pane di segale intero o affettato?\nLuca: Affettato, per favore."),
      },
      {
        text: "Verkäuferin: Sonst noch etwas?\nLuca: Ja, ein Stück Apfelkuchen. Was kostet das?\nVerkäuferin: Das Brot kostet 3,80 Euro, die Brötchen kosten zusammen 1,20 Euro und der Kuchen 2,50 Euro. Das macht 7,50 Euro.\nLuca: Kann ich mit Karte zahlen?\nVerkäuferin: Leider nein, nur bar.",
        translation: T("Commessa: Desidera altro?\nLuca: Sì, una fetta di torta di mele. Quanto costa?\nCommessa: Il pane costa 3,80 euro, i panini costano insieme 1,20 euro e la torta 2,50 euro. In tutto sono 7,50 euro.\nLuca: Posso pagare con la carta?\nCommessa: Purtroppo no, solo in contanti."),
      },
      {
        text: "Luca: Kein Problem. Hier sind zehn Euro.\nVerkäuferin: Und 2,50 Euro zurück. Schönen Tag noch!\nLuca: Danke, gleichfalls!",
        translation: T("Luca: Nessun problema. Ecco dieci euro.\nCommessa: E 2,50 euro di resto. Buona giornata!\nLuca: Grazie, altrettanto!"),
      },
    ],
    glossary: [
      gloss(vocab("baecker", "der Bäcker", "noun", "il fornaio; (beim Bäcker) in panetteria", { gender: "m", forms: [["plurale", "die Bäcker"]], family: ["die Bäckerei", "backen"] }), "Bäcker"),
      gloss(vocab("broetchen", "das Brötchen", "noun", "il panino", { gender: "n", forms: [["plurale", "die Brötchen"]], notes: "Diminutivo di «Brot» con -chen: i diminutivi in -chen sono sempre neutri e prendono spesso l'Umlaut." }), "Brötchen"),
      gloss(vocab("roggenbrot", "das Roggenbrot", "noun", "il pane di segale", { gender: "n", notes: "Composto: der Roggen (segale) + das Brot. Il genere è quello dell'ultimo elemento." }), "Roggenbrot"),
      gloss(vocab("schneiden", "schneiden", "verb", "tagliare", { forms: [["Partizip II", "geschnitten"]] }), "geschnitten"),
      gloss(vocab("was-darf-es-sein", "Was darf es sein?", "phrase", "Che cosa desidera? (nei negozi)", { register: "formal" }), "Was darf es sein"),
      gloss(vocab("sonst-noch-etwas", "Sonst noch etwas?", "phrase", "Desidera altro?"), "Sonst noch etwas"),
      gloss(vocab("bar", "bar", "adverb", "in contanti", { coll: ["bar zahlen", "mit Karte zahlen"] })),
      gloss(vocab("gleichfalls", "gleichfalls", "adverb", "altrettanto", { notes: "Risposta cortese a un augurio: «Schönen Tag noch!» – «Danke, gleichfalls!»" })),
    ],
    notes: [
      { anchor: "Ich hätte gern zwei Brötchen", kind: "grammar", note: T("«Ich hätte gern…» (vorrei) è la formula più comune e cortese per ordinare. «Ich will…» suona brusco.") },
      { anchor: "Leider nein, nur bar.", kind: "culture", note: T("In Germania il contante è ancora molto usato: alcuni piccoli negozi e panetterie non accettano la carta. Conviene chiedere prima.") },
      { anchor: "Schönen Tag noch!", kind: "culture", note: T("Saluto tipico alla fine di un acquisto: «(Ich wünsche Ihnen einen) schönen Tag noch».") },
    ],
    questions: [
      rq("q1", [G], { q: "Dove si svolge il dialogo?", native: true, options: ["In una panetteria", "In un ristorante", "In un supermercato"], why: "Luca compra panini, pane e una fetta di torta: siamo «beim Bäcker»." }),
      rq("q2", [D], { q: "Quanto paga Luca in tutto?", native: true, options: ["7,50 euro", "10 euro", "2,50 euro"], why: "«Das macht 7,50 Euro»: dà dieci euro e riceve 2,50 euro di resto." }),
      rq("q3", [I], { q: "Perché Luca paga con una banconota da dieci euro?", native: true, options: ["Perché nel negozio non si può pagare con la carta", "Perché non ha la carta con sé", "Perché la commessa vuole una mancia"], why: "Chiede «Kann ich mit Karte zahlen?» e la risposta è «nur bar»." }),
      rq("q4", [L], { q: "«Danke, gleichfalls!» significa…", native: true, options: ["Grazie, altrettanto!", "Grazie, è tutto!", "Grazie, a domani!"], why: "«gleichfalls» ricambia l'augurio «Schönen Tag noch!»." }),
    ],
  },
  {
    id: "einstein",
    cefr: "A2",
    title: "Albert Einstein",
    subtitle: T("Breve biografia di un fisico famoso: il Perfekt per raccontare una vita."),
    genre: "biography",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Perfekt con «haben» e con «sein» (ist aufgewachsen, ist gezogen)"), T("Frasi con «weil» e «dass»: il verbo va in fondo"), T("Date e anni (1879, im Jahr 1905)")],
      comprehension: [T("Ricostruire le tappe di una biografia"), T("Collegare eventi e cause")],
    },
    paragraphs: [
      {
        text: "Albert Einstein wurde 1879 in Ulm geboren, aber er ist in München aufgewachsen. Man erzählt, dass er als Kind spät sprechen gelernt hat. Die Schule hat ihm nicht gefallen, weil die Lehrer sehr streng waren.",
        translation: T("Albert Einstein è nato nel 1879 a Ulma, ma è cresciuto a Monaco. Si racconta che da bambino abbia imparato a parlare tardi. La scuola non gli piaceva, perché gli insegnanti erano molto severi."),
      },
      {
        text: "Später hat er in Zürich Physik und Mathematik studiert. Nach dem Studium hat er keine Stelle an der Universität gefunden. Deshalb hat er im Patentamt in Bern gearbeitet. In seiner Freizeit hat er über Physik nachgedacht, und 1905 hat er mehrere berühmte Artikel veröffentlicht, zum Beispiel über die Relativitätstheorie.",
        translation: T("Più tardi ha studiato fisica e matematica a Zurigo. Dopo gli studi non ha trovato un posto all'università. Per questo ha lavorato all'ufficio brevetti di Berna. Nel tempo libero rifletteva di fisica, e nel 1905 ha pubblicato diversi articoli famosi, per esempio sulla teoria della relatività."),
      },
      {
        text: "Den Nobelpreis für Physik hat er für das Jahr 1921 bekommen. Im Jahr 1933 ist er nicht mehr nach Deutschland zurückgekehrt, weil er als Jude dort nicht mehr sicher war. Er ist in die USA gezogen und hat bis zu seinem Tod 1955 in Princeton gelebt.",
        translation: T("Ha ricevuto il premio Nobel per la fisica relativo all'anno 1921. Nel 1933 non è più tornato in Germania, perché come ebreo lì non era più al sicuro. Si è trasferito negli Stati Uniti e ha vissuto a Princeton fino alla morte, nel 1955."),
      },
    ],
    glossary: [
      gloss(vocab("aufwachsen", "aufwachsen", "verb", "crescere (da bambino)", { forms: [["er", "wächst … auf"], ["Perfekt", "ist aufgewachsen"]] }), "aufgewachsen"),
      gloss(vocab("streng", "streng", "adjective", "severo", { ant: ["locker", "nachsichtig"] })),
      gloss(vocab("stelle", "die Stelle", "noun", "il posto (di lavoro); il punto", { gender: "f", forms: [["plurale", "die Stellen"]], coll: ["eine Stelle finden", "an deiner Stelle"] }), "Stelle"),
      gloss(vocab("patentamt", "das Patentamt", "noun", "l'ufficio brevetti", { gender: "n", notes: "Composto: das Patent + das Amt (ufficio pubblico)." }), "Patentamt"),
      gloss(vocab("nachdenken", "nachdenken", "verb", "riflettere, pensare", { forms: [["Perfekt", "hat nachgedacht"]], coll: ["über etwas nachdenken"] }), "nachgedacht"),
      gloss(vocab("veroeffentlichen", "veröffentlichen", "verb", "pubblicare", { forms: [["Perfekt", "hat veröffentlicht"]], family: ["öffentlich", "die Veröffentlichung"] }), "veröffentlicht"),
      gloss(vocab("zurueckkehren", "zurückkehren", "verb", "tornare", { forms: [["Perfekt", "ist zurückgekehrt"]], register: "formal", syn: ["zurückkommen"] }), "zurückgekehrt"),
      gloss(vocab("ziehen", "ziehen", "verb", "trasferirsi (con sein); tirare (con haben)", { forms: [["Perfekt", "ist gezogen / hat gezogen"]], notes: "«Er ist nach Berlin gezogen» = si è trasferito a Berlino." }), "gezogen"),
    ],
    notes: [
      { anchor: "Albert Einstein wurde 1879 in Ulm geboren", kind: "grammar", note: T("Per le persone in vita si dice «ich bin 1990 geboren»; per chi è morto si usa «wurde … geboren». Gli anni si dicono senza preposizione («1879») oppure con «im Jahr 1879», mai «in 1879».") },
      { anchor: "Deshalb hat er im Patentamt in Bern gearbeitet.", kind: "grammar", note: T("Dopo «deshalb» (per questo) il verbo coniugato resta al secondo posto e il soggetto lo segue: inversione.") },
      { anchor: "ist er nicht mehr nach Deutschland zurückgekehrt", kind: "grammar", note: T("I verbi di movimento da un luogo a un altro formano il Perfekt con «sein»: ist zurückgekehrt, ist gezogen, ist gegangen.") },
    ],
    questions: [
      rq("q1", [G], { q: "Che tipo di testo è?", native: true, options: ["Una breve biografia", "Un'intervista", "Un articolo scientifico sulla relatività"], why: "Il testo racconta in ordine le tappe della vita di Einstein, dalla nascita alla morte." }),
      rq("q2", [D], { q: "Dove lavorava Einstein quando pubblicò gli articoli del 1905?", native: true, options: ["All'ufficio brevetti di Berna", "All'università di Zurigo", "A Princeton"], why: "«Deshalb hat er im Patentamt in Bern gearbeitet … und 1905 hat er … veröffentlicht»." }),
      rq("q3", [I], { q: "Perché Einstein lavorava all'ufficio brevetti?", native: true, options: ["Perché non aveva trovato un posto all'università", "Perché la fisica non gli interessava più", "Perché a Berna pagavano di più"], why: "«Nach dem Studium hat er keine Stelle an der Universität gefunden. Deshalb…»." }),
      rq("q4", [L], { q: "«veröffentlichen» significa…", native: true, options: ["pubblicare", "leggere", "correggere"], why: "Viene da «öffentlich» (pubblico): rendere pubblico." }),
    ],
  },
  {
    id: "muelltrennung",
    cefr: "B1",
    title: "Mülltrennung: Ordnung muss sein",
    subtitle: T("Come si separano i rifiuti in Germania: testo informativo con passivo, «obwohl» e «wenn»."),
    genre: "informative",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Passivo presente con «werden» (wird abgeholt, wird wiederverwertet)"), T("Subordinate concessive e condizionali: «obwohl», «wenn»"), T("Verbi di posizione e direzione: in die Tonne werfen, in der Küche stehen")],
      comprehension: [T("Ricavare istruzioni pratiche da un testo informativo"), T("Distinguere informazione e valutazione finale")],
    },
    paragraphs: [
      {
        text: "Wer zum ersten Mal in Deutschland wohnt, ist oft überrascht: In der Küche stehen nicht ein, sondern drei oder vier Mülleimer. Die Deutschen trennen ihren Müll sehr genau, und viele sind stolz darauf.",
        translation: T("Chi abita per la prima volta in Germania spesso si stupisce: in cucina non c'è un solo bidone della spazzatura, ma tre o quattro. I tedeschi separano i rifiuti con molta precisione, e molti ne vanno fieri."),
      },
      {
        text: "Papier und Karton kommen in die blaue Tonne. Verpackungen aus Plastik und Metall, zum Beispiel Joghurtbecher oder Konservendosen, gehören in die gelbe Tonne oder in den gelben Sack. Essensreste und Kaffeesatz werfen viele Haushalte in die Biotonne, die meistens braun ist. Was übrig bleibt, landet im Restmüll.",
        translation: T("Carta e cartone vanno nel bidone blu. Gli imballaggi di plastica e metallo, per esempio i vasetti dello yogurt o le scatolette, vanno nel bidone giallo o nel sacco giallo. Gli avanzi di cibo e i fondi di caffè molte famiglie li buttano nel bidone dell'organico, che di solito è marrone. Quello che resta finisce nell'indifferenziata."),
      },
      {
        text: "Glas wird nicht vor der Haustür abgeholt. Man bringt es selbst zu Containern, die nach Farben getrennt sind: Weißglas, Grünglas und Braunglas. Für viele Flaschen und Dosen zahlt man außerdem Pfand. Wenn man sie in den Supermarkt zurückbringt, bekommt man das Geld zurück – bei Einwegflaschen sind das 25 Cent pro Stück.",
        translation: T("Il vetro non viene ritirato davanti a casa. Lo si porta da sé ai contenitori, separati per colore: vetro bianco, verde e marrone. Per molte bottiglie e lattine si paga inoltre un deposito. Se le si riporta al supermercato, si riavranno i soldi: per le bottiglie a perdere sono 25 centesimi l'una."),
      },
      {
        text: "Obwohl das System kompliziert wirkt, funktioniert es ziemlich gut: Ein großer Teil der Verpackungen wird wiederverwertet. Kritiker erinnern allerdings daran, dass der beste Müll der ist, der gar nicht entsteht.",
        translation: T("Anche se il sistema sembra complicato, funziona piuttosto bene: buona parte degli imballaggi viene riciclata. I critici ricordano però che il rifiuto migliore è quello che non viene prodotto affatto."),
      },
    ],
    glossary: [
      gloss(vocab("muelltrennung", "die Mülltrennung", "noun", "la raccolta differenziata", { gender: "f", family: ["der Müll", "trennen"] }), "Mülltrennung"),
      gloss(vocab("ueberrascht", "überrascht", "adjective", "sorpreso", { family: ["überraschen", "die Überraschung"] })),
      gloss(vocab("tonne", "die Tonne", "noun", "il bidone (dei rifiuti); la tonnellata", { gender: "f", forms: [["plurale", "die Tonnen"]], coll: ["die gelbe Tonne", "die Biotonne"] }), "Tonne"),
      gloss(vocab("verpackung", "die Verpackung", "noun", "l'imballaggio, la confezione", { gender: "f", forms: [["plurale", "die Verpackungen"]], family: ["verpacken", "packen"] }), "Verpackungen"),
      gloss(vocab("kaffeesatz", "der Kaffeesatz", "noun", "i fondi di caffè", { gender: "m" }), "Kaffeesatz"),
      gloss(vocab("uebrig-bleiben", "übrig bleiben", "verb", "restare, avanzare", { forms: [["er", "bleibt … übrig"], ["Perfekt", "ist übrig geblieben"]] }), "übrig bleibt"),
      gloss(vocab("pfand", "das Pfand", "noun", "il deposito (cauzione su bottiglie e lattine)", { gender: "n", coll: ["Pfand zahlen", "die Pfandflasche"] }), "Pfand"),
      gloss(vocab("wiederverwerten", "wiederverwerten", "verb", "riciclare", { forms: [["Partizip II", "wiederverwertet"]], syn: ["recyceln"] }), "wiederverwertet"),
      gloss(vocab("entstehen", "entstehen", "verb", "nascere, formarsi, prodursi", { forms: [["Perfekt", "ist entstanden"]] }), "entsteht"),
    ],
    notes: [
      { anchor: "Wer zum ersten Mal in Deutschland wohnt, ist oft überrascht", kind: "grammar", note: T("«Wer…, (der) ist…»: la relativa con «wer» fa da soggetto della frase principale. Il verbo della secondaria va in fondo («wohnt»).") },
      { anchor: "Glas wird nicht vor der Haustür abgeholt.", kind: "grammar", note: T("Passivo presente: werden + participio II. Interessa l'azione (il ritiro), non chi la compie.") },
      { anchor: "Für viele Flaschen und Dosen zahlt man außerdem Pfand.", kind: "culture", note: T("Il «Pfand» è un deposito che si recupera riportando il vuoto: i supermercati hanno macchine che lo restituiscono come buono da usare alla cassa.") },
      { anchor: "Obwohl das System kompliziert wirkt, funktioniert es", kind: "grammar", note: T("«Obwohl» (benché) apre una subordinata con il verbo in fondo. Poiché la secondaria occupa il primo posto, la principale comincia con il verbo: «funktioniert es».") },
    ],
    questions: [
      rq("q1", [G], { q: "Was ist das Hauptthema des Textes?", options: ["Wie man in Deutschland den Müll trennt", "Warum Glas teurer ist als Plastik", "Wie man in Deutschland eine Wohnung findet"], why: "Il testo spiega quale rifiuto va in quale bidone e come funziona il deposito." }),
      rq("q2", [D], { q: "Wohin gehört ein leerer Joghurtbecher?", options: ["In die gelbe Tonne oder in den gelben Sack", "In die blaue Tonne", "In die Biotonne"], why: "«Verpackungen aus Plastik und Metall, zum Beispiel Joghurtbecher … gehören in die gelbe Tonne»." }),
      rq("q3", [D], { q: "Was bekommt man, wenn man eine Einwegflasche in den Supermarkt zurückbringt?", options: ["25 Cent", "Eine neue Flasche", "Nichts, man muss Pfand zahlen"], why: "«bei Einwegflaschen sind das 25 Cent pro Stück»." }),
      rq("q4", [I], { q: "Was meinen die Kritiker mit dem letzten Satz?", options: ["Weniger Müll zu produzieren ist besser, als ihn zu trennen.", "Das deutsche System funktioniert gar nicht.", "Man sollte mehr Mülleimer kaufen."], why: "«der beste Müll ist der, der gar nicht entsteht»: la priorità è ridurre i rifiuti." }),
    ],
  },
  {
    id: "mauerfall",
    cefr: "B1",
    title: "Die Nacht, in der die Mauer fiel",
    subtitle: T("Il 9 novembre 1989 a Berlino: testo storico al Präteritum."),
    genre: "history",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Präteritum nel racconto scritto (begann, gingen, öffneten)"), T("Discorso indiretto con Konjunktiv II («dass sie reisen könnten»)"), T("Subordinate temporali con «als»")],
      comprehension: [T("Ordinare gli eventi nel tempo"), T("Capire cause e conseguenze di un evento storico")],
    },
    paragraphs: [
      {
        text: "Am 13. August 1961 begann die DDR, mitten durch Berlin eine Mauer zu bauen. Fast drei Jahrzehnte lang war die Stadt geteilt. Familien und Freunde konnten sich oft jahrelang nicht sehen, und wer in den Westen fliehen wollte, riskierte sein Leben.",
        translation: T("Il 13 agosto 1961 la DDR cominciò a costruire un muro nel mezzo di Berlino. Per quasi tre decenni la città restò divisa. Famiglie e amici spesso non poterono vedersi per anni, e chi voleva fuggire a Ovest rischiava la vita."),
      },
      {
        text: "Im Herbst 1989 gingen in vielen Städten der DDR Hunderttausende Menschen auf die Straße. Sie forderten Freiheit und das Recht, ins Ausland zu reisen. Die Regierung geriet immer mehr unter Druck.",
        translation: T("Nell'autunno del 1989 in molte città della DDR centinaia di migliaia di persone scesero in piazza. Chiedevano libertà e il diritto di viaggiare all'estero. Il governo si trovò sempre più sotto pressione."),
      },
      {
        text: "Am Abend des 9. November erklärte der Politiker Günter Schabowski auf einer Pressekonferenz, dass die Bürger der DDR künftig ohne besondere Gründe in den Westen reisen könnten. Als ein Journalist fragte, ab wann das gelte, antwortete er: „Das tritt nach meiner Kenntnis … ist das sofort, unverzüglich.“ Eigentlich sollte die neue Regel erst am nächsten Tag beginnen.",
        translation: T("La sera del 9 novembre il politico Günter Schabowski dichiarò in una conferenza stampa che i cittadini della DDR d'ora in poi avrebbero potuto viaggiare a Ovest senza motivi particolari. Quando un giornalista chiese da quando valesse, rispose: «Entra in vigore, per quanto ne so… è immediatamente, senza indugio». In realtà la nuova regola sarebbe dovuta entrare in vigore solo il giorno dopo."),
      },
      {
        text: "Noch in derselben Nacht strömten Tausende Ostberliner zu den Grenzübergängen. Gegen halb zwölf öffneten die Grenzsoldaten an der Bornholmer Straße die Schranken. Menschen aus Ost und West lagen sich in den Armen, viele weinten vor Freude. Knapp ein Jahr später, am 3. Oktober 1990, war Deutschland wiedervereinigt.",
        translation: T("Già quella stessa notte migliaia di berlinesi dell'Est si riversarono ai valichi di frontiera. Verso le undici e mezza i soldati di confine della Bornholmer Straße aprirono le sbarre. Persone dell'Est e dell'Ovest si abbracciavano, molti piangevano di gioia. Neanche un anno dopo, il 3 ottobre 1990, la Germania era riunificata."),
      },
    ],
    glossary: [
      gloss(vocab("fliehen", "fliehen", "verb", "fuggire", { forms: [["Präteritum", "floh"], ["Perfekt", "ist geflohen"]], family: ["die Flucht", "der Flüchtling"] }), "fliehen"),
      gloss(vocab("fordern", "fordern", "verb", "esigere, rivendicare", { forms: [["Präteritum", "forderte"]], family: ["die Forderung"] }), "forderten"),
      gloss(vocab("unter-druck-geraten", "unter Druck geraten", "phrase", "finire sotto pressione", { forms: [["Präteritum", "geriet unter Druck"], ["Perfekt", "ist unter Druck geraten"]] }), "geriet"),
      gloss(vocab("kuenftig", "künftig", "adverb", "in futuro, d'ora in poi", { register: "formal", family: ["die Zukunft"] })),
      gloss(vocab("unverzueglich", "unverzüglich", "adverb", "senza indugio, immediatamente", { register: "formal", syn: ["sofort"] })),
      gloss(vocab("stroemen", "strömen", "verb", "affluire, riversarsi", { forms: [["Präteritum", "strömte"]], family: ["der Strom"] }), "strömten"),
      gloss(vocab("grenzuebergang", "der Grenzübergang", "noun", "il valico di frontiera", { gender: "m", forms: [["plurale", "die Grenzübergänge"]] }), "Grenzübergängen"),
      gloss(vocab("schranke", "die Schranke", "noun", "la sbarra", { gender: "f", forms: [["plurale", "die Schranken"]] }), "Schranken"),
      gloss(vocab("sich-in-den-armen-liegen", "sich in den Armen liegen", "phrase", "abbracciarsi (per l'emozione)"), "lagen sich in den Armen"),
      gloss(vocab("wiedervereinigt", "wiedervereinigt", "adjective", "riunificato", { family: ["die Wiedervereinigung"] })),
    ],
    notes: [
      { anchor: "Am 13. August 1961 begann die DDR", kind: "grammar", note: T("Nei testi scritti di storia si usa il Präteritum (begann, war, konnten), mentre nella lingua parlata prevale il Perfekt.") },
      { anchor: "Fast drei Jahrzehnte lang war die Stadt geteilt.", kind: "culture", note: T("La DDR (Repubblica Democratica Tedesca) controllava Berlino Est; Berlino Ovest apparteneva di fatto alla Repubblica Federale. Il muro circondava completamente Berlino Ovest.") },
      { anchor: "dass die Bürger der DDR künftig ohne besondere Gründe in den Westen reisen könnten", kind: "grammar", note: T("Discorso indiretto: il giornalista riporta le parole di Schabowski con il congiuntivo («könnten»), senza garantirne la verità.") },
      { anchor: "Als ein Journalist fragte, ab wann das gelte", kind: "grammar", note: T("«Als» introduce un singolo evento del passato; «gelte» è il Konjunktiv I di «gelten» nella domanda indiretta.") },
    ],
    questions: [
      rq("q1", [G], { q: "Welches Ereignis steht im Mittelpunkt des Textes?", options: ["Die Öffnung der Berliner Mauer", "Der Bau der Berliner Mauer", "Die Gründung der DDR"], why: "Il testo culmina nella notte del 9 novembre 1989, quando le sbarre vengono aperte." }),
      rq("q2", [D], { q: "Wann sollte die neue Reiseregel eigentlich in Kraft treten?", options: ["Am 10. November", "Sofort am 9. November", "Am 3. Oktober 1990"], why: "«Eigentlich sollte die neue Regel erst am nächsten Tag beginnen», cioè il 10 novembre." }),
      rq("q3", [I], { q: "Warum hatte Schabowskis Antwort so große Folgen?", options: ["Die Menschen verstanden sie wörtlich und gingen noch in der Nacht zur Grenze.", "Er hatte die Grenzsoldaten persönlich informiert.", "Die Journalisten hatten die Regel selbst geschrieben."], why: "Dopo «sofort, unverzüglich» migliaia di persone si riversarono ai valichi «noch in derselben Nacht»." }),
      rq("q4", [L], { q: "„Sie lagen sich in den Armen“ bedeutet:", options: ["Sie umarmten sich.", "Sie schliefen auf der Straße.", "Sie hatten sich verletzt."], why: "«sich in den Armen liegen» = abbracciarsi, di solito per una forte emozione." }),
    ],
  },
  {
    id: "warum-wir-schlafen",
    cefr: "C1",
    title: "Warum wir schlafen",
    subtitle: T("Divulgazione scientifica sul sonno: stile nominale, passivo e cautela argomentativa."),
    genre: "science",
    source: { kind: "original" },
    objectives: {
      grammar: [T("Frasi soggettive con «dass» in prima posizione"), T("Passivo e alternative: «sich lassen» + infinito"), T("Espressioni di cautela scientifica: scheinen … zu, gilt als umstritten")],
      comprehension: [T("Distinguere risultati consolidati e ipotesi"), T("Riconoscere la tesi e gli argomenti a sostegno")],
    },
    paragraphs: [
      {
        text: "Rund ein Drittel unseres Lebens verbringen wir im Schlaf – eine Zeit, in der wir weder Nahrung suchen noch uns vor Gefahren schützen können. Dass die Evolution einen solchen Zustand dennoch hervorgebracht und bei nahezu allen Tieren mit Nervensystem erhalten hat, legt nahe, dass er unverzichtbare Funktionen erfüllt.",
        translation: T("Trascorriamo dormendo circa un terzo della nostra vita: un tempo in cui non possiamo né cercare cibo né proteggerci dai pericoli. Che l'evoluzione abbia comunque prodotto uno stato simile e lo abbia conservato in quasi tutti gli animali dotati di sistema nervoso fa pensare che esso svolga funzioni indispensabili."),
      },
      {
        text: "Eine dieser Funktionen betrifft das Gedächtnis. Während des Tiefschlafs werden im Hippocampus die Erlebnisse des Tages gewissermaßen erneut abgespielt und schrittweise in die Großhirnrinde übertragen, wo sie langfristig gespeichert werden. Wer nach dem Lernen ausreichend schläft, erinnert sich in Versuchen deutlich besser als jemand, der wach bleibt.",
        translation: T("Una di queste funzioni riguarda la memoria. Durante il sonno profondo, le esperienze della giornata vengono per così dire riprodotte di nuovo nell'ippocampo e trasferite gradualmente alla corteccia cerebrale, dove vengono conservate a lungo termine. Negli esperimenti, chi dorme a sufficienza dopo aver studiato ricorda decisamente meglio di chi resta sveglio."),
      },
      {
        text: "Darüber hinaus scheint der Schlaf eine Art Reinigung des Gehirns zu ermöglichen. Untersuchungen an Mäusen haben gezeigt, dass sich im Schlaf die Zwischenräume zwischen den Nervenzellen erweitern, sodass Stoffwechselprodukte schneller abtransportiert werden können – darunter Eiweiße, die mit der Alzheimer-Krankheit in Verbindung gebracht werden. Ob sich diese Ergebnisse vollständig auf den Menschen übertragen lassen, ist allerdings noch umstritten.",
        translation: T("Inoltre il sonno sembra permettere una sorta di pulizia del cervello. Studi sui topi hanno mostrato che durante il sonno gli spazi tra le cellule nervose si allargano, così che i prodotti del metabolismo possono essere rimossi più rapidamente: tra questi, proteine associate al morbo di Alzheimer. Se questi risultati siano del tutto trasferibili all'essere umano è però ancora controverso."),
      },
      {
        text: "Umso bedenklicher ist, dass viele Erwachsene regelmäßig weniger als die empfohlenen sieben Stunden schlafen. Chronischer Schlafmangel beeinträchtigt nicht nur Konzentration und Stimmung, sondern wird auch mit einem erhöhten Risiko für Herz-Kreislauf-Erkrankungen in Verbindung gebracht. Schlaf ist demnach kein Luxus, sondern eine biologische Notwendigkeit.",
        translation: T("Tanto più preoccupante è che molti adulti dormano regolarmente meno delle sette ore raccomandate. La mancanza cronica di sonno non compromette solo concentrazione e umore, ma è associata anche a un rischio maggiore di malattie cardiovascolari. Il sonno non è dunque un lusso, ma una necessità biologica."),
      },
    ],
    glossary: [
      gloss(vocab("hervorbringen", "hervorbringen", "verb", "produrre, generare", { forms: [["Perfekt", "hat hervorgebracht"]], register: "formal" }), "hervorgebracht"),
      gloss(vocab("nahelegen", "nahelegen", "verb", "far pensare, suggerire", { forms: [["er", "legt … nahe"]], notes: "«Das legt nahe, dass…» = ciò fa supporre che…: formula tipica dell'argomentazione scientifica." }), "legt nahe"),
      gloss(vocab("unverzichtbar", "unverzichtbar", "adjective", "indispensabile", { family: ["verzichten (auf)"], syn: ["unentbehrlich"] }), "unverzichtbare"),
      gloss(vocab("gewissermassen", "gewissermaßen", "adverb", "per così dire, in un certo senso", { register: "formal" })),
      gloss(vocab("grosshirnrinde", "die Großhirnrinde", "noun", "la corteccia cerebrale", { gender: "f", notes: "Composto: groß + das Hirn + die Rinde (corteccia, anche dell'albero)." }), "Großhirnrinde"),
      gloss(vocab("stoffwechselprodukt", "das Stoffwechselprodukt", "noun", "il prodotto del metabolismo", { gender: "n", family: ["der Stoffwechsel (il metabolismo)"] }), "Stoffwechselprodukte"),
      gloss(vocab("umstritten", "umstritten", "adjective", "controverso", { family: ["der Streit", "streiten"] })),
      gloss(vocab("bedenklich", "bedenklich", "adjective", "preoccupante, discutibile", { family: ["bedenken", "die Bedenken"] }), "bedenklicher"),
      gloss(vocab("beeintraechtigen", "beeinträchtigen", "verb", "compromettere, pregiudicare", { register: "formal", forms: [["er", "beeinträchtigt"]] }), "beeinträchtigt"),
      gloss(vocab("schlafmangel", "der Schlafmangel", "noun", "la mancanza di sonno", { gender: "m", family: ["der Mangel (an)"] }), "Schlafmangel"),
    ],
    notes: [
      { anchor: "legt nahe, dass er unverzichtbare Funktionen erfüllt", kind: "vocabulary", note: T("Tutta la subordinata «Dass die Evolution … erhalten hat» è il soggetto di «legt nahe». Le frasi soggettive con «dass» in prima posizione sono frequenti nello stile scientifico e saggistico.") },
      { anchor: "werden im Hippocampus die Erlebnisse des Tages gewissermaßen erneut abgespielt", kind: "grammar", note: T("Passivo con «werden»: conta il processo, non chi lo compie. «gewissermaßen» segnala che l'immagine della «riproduzione» è una metafora.") },
      { anchor: "scheint der Schlaf eine Art Reinigung des Gehirns zu ermöglichen", kind: "style", note: T("«scheinen … zu» + infinito attenua l'affermazione: l'autore presenta un'ipotesi, non un fatto accertato. È una forma di cautela tipica dei testi scientifici.") },
      { anchor: "Ob sich diese Ergebnisse vollständig auf den Menschen übertragen lassen", kind: "grammar", note: T("«sich lassen» + infinito esprime la possibilità passiva: «lassen sich übertragen» = possono essere trasferiti.") },
    ],
    questions: [
      rq("q1", [G], { q: "Welche These vertritt der Text?", options: ["Schlaf erfüllt lebenswichtige Funktionen für Gehirn und Körper.", "Schlaf ist ein Überbleibsel der Evolution ohne echten Nutzen.", "Erwachsene schlafen heute zu viel."], why: "Il testo argomenta che il sonno serve alla memoria e alla «pulizia» del cervello e conclude: «eine biologische Notwendigkeit»." }),
      rq("q2", [D], { q: "Was geschieht laut Text im Tiefschlaf mit den Erlebnissen des Tages?", options: ["Sie werden vom Hippocampus in die Großhirnrinde übertragen.", "Sie werden vollständig gelöscht.", "Sie werden in Träume verwandelt und vergessen."], why: "«schrittweise in die Großhirnrinde übertragen, wo sie langfristig gespeichert werden»." }),
      rq("q3", [I], { q: "Warum verwendet der Autor im dritten Absatz Formulierungen wie „scheint … zu ermöglichen“ und „ist noch umstritten“?", options: ["Weil die Befunde vorläufig sind und vor allem aus Versuchen an Mäusen stammen.", "Weil er die Forschung für falsch hält.", "Weil er die Leser beruhigen will."], why: "I dati provengono da studi sui topi e non è certo che valgano per l'uomo: da qui la cautela." }),
      rq("q4", [L], { q: "„Schlafmangel beeinträchtigt die Konzentration“ bedeutet, dass er die Konzentration…", options: ["verschlechtert", "verbessert", "nicht verändert"], why: "«beeinträchtigen» = compromettere, influire negativamente." }),
    ],
  },
  {
    id: "was-ist-aufklaerung",
    cefr: "C2",
    title: "Beantwortung der Frage: Was ist Aufklärung?",
    subtitle: T("L'apertura del saggio di Kant: la definizione dell'illuminismo e il coraggio di pensare da sé."),
    genre: "philosophy",
    source: { kind: "public_domain", author: "Immanuel Kant", work: "Beantwortung der Frage: Was ist Aufklärung?", year: 1784 },
    objectives: {
      grammar: [T("Genitivo retto da verbo: «sich seines Verstandes bedienen»"), T("Pronome dimostrativo arcaico «derselben» e periodo ipotetico con verbo in prima posizione («Habe ich ein Buch…, so…»)"), T("Nominalizzazioni filosofiche: Unmündigkeit, Unvermögen, Entschließung")],
      comprehension: [T("Ricostruire una definizione e la sua argomentazione"), T("Riconoscere l'ironia e il tono polemico")],
    },
    paragraphs: [
      {
        text: "Aufklärung ist der Ausgang des Menschen aus seiner selbstverschuldeten Unmündigkeit. Unmündigkeit ist das Unvermögen, sich seines Verstandes ohne Leitung eines anderen zu bedienen. Selbstverschuldet ist diese Unmündigkeit, wenn die Ursache derselben nicht am Mangel des Verstandes, sondern der Entschließung und des Mutes liegt, sich seiner ohne Leitung eines andern zu bedienen. Sapere aude! Habe Mut, dich deines eigenen Verstandes zu bedienen! ist also der Wahlspruch der Aufklärung.",
        translation: T("L'illuminismo è l'uscita dell'uomo dallo stato di minorità che egli deve imputare a sé stesso. Minorità è l'incapacità di servirsi del proprio intelletto senza la guida di un altro. Imputabile a sé stessi è questa minorità quando la sua causa non sta nella mancanza di intelletto, ma nella mancanza di decisione e di coraggio di servirsene senza la guida di un altro. Sapere aude! Abbi il coraggio di servirti del tuo proprio intelletto! È questo dunque il motto dell'illuminismo."),
      },
      {
        text: "Faulheit und Feigheit sind die Ursachen, warum ein so großer Teil der Menschen, nachdem sie die Natur längst von fremder Leitung freigesprochen (naturaliter maiorennes), dennoch gerne zeitlebens unmündig bleiben; und warum es anderen so leicht wird, sich zu deren Vormündern aufzuwerfen. Es ist so bequem, unmündig zu sein. Habe ich ein Buch, das für mich Verstand hat, einen Seelsorger, der für mich Gewissen hat, einen Arzt, der für mich die Diät beurteilt usw., so brauche ich mich ja nicht selbst zu bemühen. Ich habe nicht nötig zu denken, wenn ich nur bezahlen kann; andere werden das verdrießliche Geschäft schon für mich übernehmen.",
        translation: T("Pigrizia e viltà sono le cause per cui una parte così grande degli uomini, dopo che la natura li ha da tempo affrancati da una guida altrui (naturaliter maiorennes), rimane tuttavia volentieri minorenne per tutta la vita; e per cui ad altri riesce così facile ergersi a loro tutori. È così comodo essere minorenni. Se ho un libro che ragiona per me, un direttore spirituale che ha coscienza per me, un medico che decide per me la dieta, e così via, non ho certo bisogno di darmi pena io stesso. Non ho bisogno di pensare, purché possa pagare: altri si assumeranno per me questa noiosa incombenza."),
      },
    ],
    glossary: [
      gloss(vocab("aufklaerung", "die Aufklärung", "noun", "l'illuminismo; il chiarimento", { gender: "f", family: ["aufklären", "klar"], notes: "Indica sia l'epoca storica (XVIII secolo) sia, in senso generale, il chiarire, lo spiegare." }), "Aufklärung"),
      gloss(vocab("unmuendigkeit", "die Unmündigkeit", "noun", "la minorità, lo stato di chi non è autonomo", { gender: "f", family: ["mündig (maggiorenne, autonomo)", "der Mund"], notes: "Termine giuridico: «mündig» è chi può agire da sé. Kant lo usa in senso intellettuale." }), "Unmündigkeit"),
      gloss(vocab("selbstverschuldet", "selbstverschuldet", "adjective", "di cui si è colpevoli da sé", { family: ["die Schuld", "verschulden"] }), "selbstverschuldeten"),
      gloss(vocab("unvermoegen", "das Unvermögen", "noun", "l'incapacità", { gender: "n", register: "formal", family: ["vermögen (essere in grado)", "das Vermögen (il patrimonio)"] }), "Unvermögen"),
      gloss(vocab("sich-bedienen", "sich bedienen", "verb", "servirsi di (+ genitivo)", { register: "formal", notes: "Regge il genitivo: sich seines Verstandes bedienen. Senza «sich» significa servire (al tavolo)." }), "bedienen"),
      gloss(vocab("entschliessung", "die Entschließung", "noun", "la risoluzione, la decisione", { gender: "f", register: "formal", family: ["sich entschließen"] }), "Entschließung"),
      gloss(vocab("wahlspruch", "der Wahlspruch", "noun", "il motto", { gender: "m", syn: ["das Motto", "die Devise"] }), "Wahlspruch"),
      gloss(vocab("feigheit", "die Feigheit", "noun", "la viltà", { gender: "f", family: ["feige (vile)"], ant: ["der Mut"] }), "Feigheit"),
      gloss(vocab("vormund", "der Vormund", "noun", "il tutore (legale)", { gender: "m", forms: [["plurale", "die Vormünder"]] }), "Vormündern"),
      gloss(vocab("sich-aufwerfen", "sich aufwerfen zu", "verb", "ergersi a, autoproclamarsi", { register: "literary" }), "aufzuwerfen"),
      gloss(vocab("verdriesslich", "verdrießlich", "adjective", "fastidioso, uggioso", { register: "literary", family: ["der Verdruss"] }), "verdrießliche"),
    ],
    notes: [
      { anchor: "sich seines Verstandes ohne Leitung eines anderen zu bedienen", kind: "grammar", note: T("«sich bedienen» regge il genitivo: «seines Verstandes». Il genitivo retto da verbi è raro nel tedesco di oggi e caratterizza il registro alto e la lingua del Settecento.") },
      { anchor: "wenn die Ursache derselben nicht am Mangel des Verstandes", kind: "grammar", note: T("«derselben» (= di essa, cioè della minorità) è un dimostrativo oggi sentito come burocratico o arcaico; il tedesco moderno direbbe «ihre Ursache».") },
      { anchor: "Sapere aude!", kind: "culture", note: T("Citazione da Orazio (Epistole I, 2): «osa sapere». Kant ne fa il motto dell'illuminismo e la traduce subito dopo in un imperativo rivolto al lettore.") },
      { anchor: "Es ist so bequem, unmündig zu sein.", kind: "style", note: T("Frase breve e apparentemente comprensiva, in realtà ironica: Kant smaschera la comodità come causa della minorità.") },
      { anchor: "Habe ich ein Buch, das für mich Verstand hat", kind: "grammar", note: T("Periodo ipotetico senza «wenn»: il verbo va in prima posizione («Habe ich…») e la principale si apre con «so». Gli esempi in serie (libro, direttore spirituale, medico) costruiscono un crescendo polemico.") },
    ],
    questions: [
      rq("q1", [G], { q: "Wie definiert Kant die Aufklärung?", options: ["Als den Ausgang des Menschen aus einer Unmündigkeit, an der er selbst schuld ist", "Als die Verbreitung wissenschaftlicher Bücher", "Als die Abschaffung jeder Autorität"], why: "«Aufklärung ist der Ausgang des Menschen aus seiner selbstverschuldeten Unmündigkeit»." }),
      rq("q2", [D], { q: "Wann ist die Unmündigkeit nach Kant „selbstverschuldet“?", options: ["Wenn es nicht am Verstand fehlt, sondern an Entschlossenheit und Mut", "Wenn jemand zu wenig gelernt hat", "Wenn ein Vormund es verbietet, selbst zu denken"], why: "«wenn die Ursache derselben nicht am Mangel des Verstandes, sondern der Entschließung und des Mutes liegt»." }),
      rq("q3", [I], { q: "Welche Funktion hat der Satz „Es ist so bequem, unmündig zu sein“?", options: ["Er ist ironisch: Kant entlarvt die Bequemlichkeit als Ursache der Unmündigkeit.", "Er drückt Kants persönliche Vorliebe für die Unmündigkeit aus.", "Er widerspricht der Definition im ersten Absatz."], why: "Dopo aver indicato «Faulheit und Feigheit» come cause, la frase finge comprensione ma accusa." }),
      rq("q4", [I], { q: "Was kritisiert Kant mit den Beispielen Buch, Seelsorger und Arzt?", options: ["Dass Menschen ihr eigenes Urteil bequem an andere abgeben", "Dass Bücher, Seelsorger und Ärzte zu teuer sind", "Dass Ärzte keine Ahnung von Ernährung haben"], why: "Ognuno pensa, giudica o decide «für mich»: il punto è la rinuncia a pensare da sé, «wenn ich nur bezahlen kann»." }),
    ],
  },
];
