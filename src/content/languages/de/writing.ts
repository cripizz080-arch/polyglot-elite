/**
 * Writing Lab — German. Two tasks per level, A1 to C2, each with a model answer written for the
 * course (shown only after the learner submits). Task types follow the progression of
 * CEFR-aligned German exams: Notizen, Nachrichten, persönliche E-Mails, formelle Briefe und
 * Beschwerden, Forumsbeiträge, Zusammenfassungen, Erörterungen und Berichte.
 */
import type { WritingTaskDef } from "@/content/types";

const p = (text: string, it: string) => ({ text, translation: { it } });

export const deWritingTasks: WritingTaskDef[] = [
  {
    id: "notiz-mitbewohner",
    cefr: "A1",
    genre: "message",
    title: { it: "Un biglietto per il coinquilino" },
    prompt:
      "Sie wohnen mit Jonas in einer WG. Sie gehen heute früh weg und sehen ihn nicht. Schreiben Sie ihm eine Notiz: Wo sind Sie? Wann kommen Sie zurück? Was soll er für das Abendessen kaufen?",
    promptTranslation: {
      it: "Vivi con Jonas in un appartamento condiviso. Oggi esci presto e non lo vedi. Scrivigli un biglietto: dove sei? Quando torni? Che cosa deve comprare per la cena?",
    },
    points: ["wo Sie sind", "wann Sie zurückkommen", "was Jonas kaufen soll"],
    register: "informal",
    words: { min: 20, max: 50 },
    minutes: 10,
    focus: [{ it: "Il verbo al secondo posto: Heute bin ich…" }, { it: "Verbi separabili: zurückkommen, einkaufen" }, { it: "Kannst du…? per chiedere un favore" }],
    usefulLanguage: [p("Ich bin heute in/bei…", "Oggi sono a / da…"), p("Ich komme um … Uhr zurück.", "Torno alle…"), p("Kannst du bitte … kaufen?", "Puoi comprare… per favore?"), p("Danke!", "Grazie!"), p("Bis später!", "A dopo!")],
    acceptWords: ["Jonas", "WG"],
    modelAnswer:
      "Hallo Jonas, ich bin heute den ganzen Tag an der Uni. Am Nachmittag arbeite ich in der Bibliothek. Ich komme um sieben Uhr zurück. Kannst du bitte Brot, Käse und zwei Tomaten kaufen? Ich koche heute Abend. Danke! Bis später, Lena",
  },
  {
    id: "vorstellung-tandem",
    cefr: "A1",
    genre: "paragraph",
    title: { it: "Presentati per un tandem linguistico" },
    prompt:
      "Sie suchen einen Tandempartner in Wien. Schreiben Sie einen kurzen Text über sich: Name und Alter, Wohnort, Beruf oder Studium und Hobbys.",
    promptTranslation: {
      it: "Cerchi un partner per un tandem linguistico a Vienna. Scrivi un breve testo su di te: nome ed età, dove vivi, lavoro o studi e hobby.",
    },
    points: ["Name und Alter", "Wohnort", "Beruf oder Studium", "Hobbys"],
    register: "neutral",
    words: { min: 30, max: 60 },
    minutes: 15,
    focus: [{ it: "Presente: ich wohne, ich arbeite, ich studiere" }, { it: "gern + verbo: Ich lese gern" }, { it: "Sein per l'età: Ich bin 25 Jahre alt" }],
    usefulLanguage: [p("Ich heiße… und bin … Jahre alt.", "Mi chiamo… e ho … anni."), p("Ich wohne in…", "Vivo a…"), p("Ich studiere…", "Studio…"), p("Ich arbeite als…", "Lavoro come…"), p("In meiner Freizeit … ich gern.", "Nel tempo libero mi piace…")],
    acceptWords: ["Wien"],
    modelAnswer:
      "Hallo! Ich heiße Sofia und bin vierundzwanzig Jahre alt. Ich komme aus Italien und wohne in Verona. Dort studiere ich Musik und am Wochenende arbeite ich in einem Café. In meiner Freizeit spiele ich gern Klavier und ich wandere gern in den Bergen. Ich möchte mein Deutsch verbessern und Wien kennenlernen!",
  },
  {
    id: "email-umzug",
    cefr: "A2",
    genre: "email",
    title: { it: "Un'email dopo il trasloco" },
    prompt:
      "Sie sind vor zwei Wochen in eine neue Stadt umgezogen. Schreiben Sie Ihrer Freundin Anna eine E-Mail: Wie ist die neue Wohnung? Was haben Sie schon gemacht? Was gefällt Ihnen, was nicht? Laden Sie Anna ein.",
    promptTranslation: {
      it: "Due settimane fa ti sei trasferito/a in una nuova città. Scrivi un'email alla tua amica Anna: com'è il nuovo appartamento? Che cosa hai già fatto? Che cosa ti piace e che cosa no? Invita Anna.",
    },
    points: ["die neue Wohnung", "was Sie schon gemacht haben", "was Ihnen gefällt und was nicht", "eine Einladung"],
    register: "informal",
    words: { min: 60, max: 100 },
    minutes: 20,
    focus: [{ it: "Perfekt con haben e sein" }, { it: "Gefallen + dativo: Die Stadt gefällt mir" }, { it: "Weil con il verbo in fondo" }],
    usefulLanguage: [p("Liebe Anna,", "Cara Anna,"), p("Ich bin vor zwei Wochen umgezogen.", "Mi sono trasferito/a due settimane fa."), p("Die Wohnung gefällt mir sehr, weil…", "L'appartamento mi piace molto perché…"), p("Hast du Lust, mich zu besuchen?", "Ti va di venirmi a trovare?"), p("Viele Grüße", "Tanti saluti")],
    acceptWords: ["Anna", "Leipzig"],
    modelAnswer:
      "Liebe Anna,\n\nwie geht es dir? Ich bin vor zwei Wochen nach Leipzig umgezogen und habe jetzt endlich Zeit zu schreiben. Meine Wohnung ist klein, aber sehr hell und sie hat einen Balkon. Ich habe schon die Altstadt besucht und am Samstag bin ich mit Kollegen in einen Park gegangen. Die Stadt gefällt mir sehr, weil es viele Konzerte und Cafés gibt. Nur das Wetter ist nicht so toll: Es regnet oft! Hast du Lust, mich im Mai zu besuchen? Du kannst bei mir schlafen.\n\nViele Grüße\nGiulia",
  },
  {
    id: "termin-absagen",
    cefr: "A2",
    genre: "message",
    title: { it: "Disdire un appuntamento" },
    prompt:
      "Sie haben am Donnerstag um 15 Uhr einen Termin bei Frau Schulz, Ihrer Deutschlehrerin, aber Sie können nicht kommen. Schreiben Sie ihr eine kurze Nachricht: Entschuldigen Sie sich, nennen Sie den Grund und schlagen Sie einen neuen Termin vor.",
    promptTranslation: {
      it: "Giovedì alle 15 hai un appuntamento con la signora Schulz, la tua insegnante di tedesco, ma non puoi andare. Scrivile un breve messaggio: scusati, spiega il motivo e proponi un nuovo appuntamento.",
    },
    points: ["eine Entschuldigung", "der Grund", "ein neuer Termin"],
    register: "formal",
    words: { min: 40, max: 80 },
    minutes: 15,
    focus: [{ it: "La forma di cortesia Sie" }, { it: "Verbi modali: können, müssen" }, { it: "Le preposizioni di tempo: am, um" }],
    usefulLanguage: [p("Liebe Frau Schulz,", "Gentile signora Schulz,"), p("Leider kann ich am … nicht kommen.", "Purtroppo … non posso venire."), p("Ich muss…", "Devo…"), p("Geht es vielleicht am…?", "Andrebbe bene forse…?"), p("Viele Grüße", "Cordiali saluti")],
    acceptWords: ["Schulz", "Bianchi"],
    modelAnswer:
      "Liebe Frau Schulz,\n\nleider kann ich am Donnerstag um 15 Uhr nicht kommen. Mein Chef hat eine wichtige Besprechung geplant und ich muss im Büro bleiben. Es tut mir sehr leid! Geht es vielleicht am Freitag um 16 Uhr oder am Montag um 15 Uhr? Bitte schreiben Sie mir, welcher Termin für Sie passt.\n\nViele Grüße\nMarco Bianchi",
  },
  {
    id: "beschwerde-sprachkurs",
    cefr: "B1",
    genre: "formal_letter",
    title: { it: "Reclamo per un corso di lingua" },
    prompt:
      "Sie haben in Freiburg einen zweiwöchigen Deutschkurs besucht. Vieles war anders als im Prospekt beschrieben. Schreiben Sie eine Beschwerde an die Sprachschule: Beschreiben Sie die Probleme und sagen Sie, was Sie jetzt erwarten.",
    promptTranslation: {
      it: "Hai frequentato a Friburgo un corso di tedesco di due settimane. Molte cose erano diverse da come le descriveva il dépliant. Scrivi un reclamo alla scuola: descrivi i problemi e di' che cosa ti aspetti ora.",
    },
    points: ["welchen Kurs Sie besucht haben", "mindestens zwei Probleme", "was im Prospekt stand", "was Sie erwarten"],
    register: "formal",
    words: { min: 100, max: 150 },
    minutes: 30,
    focus: [{ it: "Formule della lettera formale" }, { it: "Präteritum e Perfekt per i fatti" }, { it: "Subordinate con obwohl, dass, weil" }],
    usefulLanguage: [p("Sehr geehrte Damen und Herren,", "Gentili Signore e Signori,"), p("ich möchte mich über … beschweren.", "desidero presentare un reclamo riguardo a…"), p("Im Prospekt stand, dass…", "Nel dépliant c'era scritto che…"), p("Ich erwarte, dass Sie…", "Mi aspetto che voi…"), p("Mit freundlichen Grüßen", "Distinti saluti")],
    acceptWords: ["Freiburg", "Ferri"],
    modelAnswer:
      "Sehr geehrte Damen und Herren,\n\nvom 3. bis 14. Juni habe ich an Ihrer Schule in Freiburg den Intensivkurs B1 besucht. Leider muss ich mich über mehrere Punkte beschweren.\n\nIm Prospekt stand, dass in jeder Klasse höchstens acht Teilnehmer sind. In meinem Kurs waren wir aber sechzehn, deshalb konnte ich kaum sprechen. Außerdem hatten wir in zwei Wochen drei verschiedene Lehrer. Auch die Ausflüge am Nachmittag, die im Preis inbegriffen waren, sind zweimal ohne Erklärung ausgefallen.\n\nObwohl ich viel Geld für den Kurs bezahlt habe, habe ich nicht die versprochene Leistung bekommen. Ich erwarte daher, dass Sie mir einen Teil der Kursgebühr zurückzahlen.\n\nIch freue mich auf Ihre Antwort.\n\nMit freundlichen Grüßen\nPaolo Ferri",
  },
  {
    id: "forum-handy-schule",
    cefr: "B1",
    genre: "argumentative",
    title: { it: "Un post in un forum: cellulari a scuola" },
    prompt:
      "In einem Online-Forum wird diskutiert: «Sollen Handys in der Schule verboten werden?» Schreiben Sie einen Beitrag. Nennen Sie Ihre Meinung, Argumente und ein Beispiel.",
    promptTranslation: {
      it: "In un forum online si discute: «I cellulari devono essere vietati a scuola?» Scrivi un intervento. Esprimi la tua opinione, argomenti e un esempio.",
    },
    points: ["Ihre Meinung", "Argumente dafür", "Argumente dagegen", "ein Beispiel", "ein Fazit"],
    register: "neutral",
    words: { min: 120, max: 170 },
    minutes: 30,
    focus: [{ it: "Connettivi: einerseits… andererseits, außerdem, trotzdem" }, { it: "Meiner Meinung nach + inversione" }, { it: "Subordinate con dass e wenn" }],
    usefulLanguage: [p("Meiner Meinung nach…", "Secondo me…"), p("Einerseits…, andererseits…", "Da un lato…, dall'altro…"), p("Ein wichtiges Argument ist, dass…", "Un argomento importante è che…"), p("Zum Beispiel…", "Per esempio…"), p("Zusammenfassend kann man sagen, dass…", "In sintesi si può dire che…")],
    acceptWords: [],
    modelAnswer:
      "Meiner Meinung nach sollte man Handys in der Schule nicht ganz verbieten, aber es braucht klare Regeln.\n\nEinerseits verstehe ich die Lehrer. Wenn Schüler im Unterricht ständig auf ihr Handy schauen, können sie sich nicht konzentrieren. Außerdem gibt es in den Pausen oft weniger Gespräche, weil alle nur am Bildschirm sitzen.\n\nAndererseits kann das Handy auch beim Lernen helfen. Zum Beispiel hat meine Lehrerin im Englischunterricht mit uns Apps für Vokabeln benutzt und wir haben kurze Videos gedreht. Das hat allen Spaß gemacht. Zudem wollen viele Eltern ihre Kinder nach der Schule erreichen können.\n\nZusammenfassend kann man sagen, dass ein totales Verbot keine gute Lösung ist. Die Handys sollten während des Unterrichts in der Tasche bleiben, aber die Lehrer sollten sie benutzen dürfen, wenn es sinnvoll ist.",
  },
  {
    id: "brief-stadtverwaltung",
    cefr: "B2",
    genre: "formal_letter",
    title: { it: "Lettera al comune sulle piste ciclabili" },
    prompt:
      "Ihre Stadt will die geplanten Radwege im Zentrum aus Kostengründen streichen. Schreiben Sie einen Brief an die Stadtverwaltung: Erklären Sie, warum Sie dagegen sind, welche Folgen die Entscheidung hätte, und machen Sie einen Vorschlag.",
    promptTranslation: {
      it: "La tua città vuole cancellare per motivi di costo le piste ciclabili previste in centro. Scrivi una lettera all'amministrazione comunale: spiega perché sei contrario/a, quali conseguenze avrebbe la decisione e fai una proposta.",
    },
    points: ["der Anlass des Briefes", "warum die Radwege wichtig sind", "die Folgen der Entscheidung", "ein Vorschlag", "eine Bitte"],
    register: "formal",
    words: { min: 150, max: 220 },
    minutes: 40,
    focus: [{ it: "Konjunktiv II per le conseguenze ipotetiche" }, { it: "Nominalizzazione tipica del registro formale" }, { it: "Connettivi: zwar… aber, sowohl… als auch" }],
    usefulLanguage: [p("mit großer Sorge habe ich erfahren, dass…", "ho appreso con grande preoccupazione che…"), p("Zwar verstehe ich, dass…, aber…", "Capisco certo che…, ma…"), p("Dies hätte zur Folge, dass…", "Questo avrebbe come conseguenza che…"), p("Ich schlage daher vor,…", "Propongo quindi di…"), p("Ich bitte Sie, Ihre Entscheidung zu überdenken.", "Vi chiedo di riconsiderare la vostra decisione.")],
    acceptWords: ["Moretti"],
    modelAnswer:
      "Sehr geehrte Damen und Herren,\n\nmit großer Sorge habe ich in der Zeitung gelesen, dass die geplanten Radwege in der Innenstadt aus Kostengründen gestrichen werden sollen.\n\nZwar verstehe ich, dass die Stadt sparen muss, aber ich halte diese Entscheidung für einen Fehler. Schon heute fahren täglich Tausende Menschen mit dem Rad zur Arbeit oder zur Schule, obwohl sie sich den Platz mit Autos und Bussen teilen müssen. Erst letzten Monat ist in der Bahnhofstraße ein Schüler schwer verletzt worden.\n\nOhne sichere Radwege würden viele Bürgerinnen und Bürger wieder auf das Auto umsteigen. Dies hätte zur Folge, dass sowohl der Verkehr als auch die Luftverschmutzung im Zentrum weiter zunehmen würden. Langfristig wären die Kosten für Straßen, Parkplätze und Gesundheit wahrscheinlich höher als die Einsparungen.\n\nIch schlage daher vor, das Projekt in zwei Phasen umzusetzen und zunächst nur die gefährlichsten Abschnitte auszubauen. Außerdem könnte die Stadt Fördermittel des Landes beantragen, die für solche Projekte zur Verfügung stehen.\n\nIch bitte Sie, Ihre Entscheidung zu überdenken und die Bürger in die weitere Planung einzubeziehen.\n\nMit freundlichen Grüßen\nElena Moretti",
  },
  {
    id: "rezension-film",
    cefr: "B2",
    genre: "review",
    title: { it: "Recensione di un film tedesco" },
    prompt:
      "Ein Online-Magazin sucht Rezensionen von Filmen, die ein Stück Geschichte erzählen. Schreiben Sie eine Rezension eines Films, den Sie gesehen haben: Worum geht es? Was ist besonders gelungen, was weniger? Wem würden Sie ihn empfehlen?",
    promptTranslation: {
      it: "Una rivista online cerca recensioni di film che raccontano un pezzo di storia. Scrivi la recensione di un film che hai visto: di che cosa parla? Che cosa è particolarmente riuscito e che cosa meno? A chi lo consiglieresti?",
    },
    points: ["Inhalt des Films", "was gelungen ist", "eine Schwäche", "eine Empfehlung"],
    register: "neutral",
    words: { min: 150, max: 220 },
    minutes: 40,
    focus: [{ it: "Lessico della recensione: Handlung, Darsteller, spannend" }, { it: "Frasi relative" }, { it: "Presente storico per la trama" }],
    usefulLanguage: [p("Der Film spielt im Jahr…", "Il film è ambientato nell'anno…"), p("Im Mittelpunkt steht…", "Al centro c'è…"), p("Besonders gelungen ist…", "Particolarmente riuscito è…"), p("Einziger Kritikpunkt:…", "Unico punto critico:…"), p("Ich kann den Film allen empfehlen, die…", "Posso consigliare il film a tutti quelli che…")],
    acceptWords: ["Wiesler", "Dreyman", "Stasi", "Mühe", "Donnersmarck", "Henckel"],
    modelAnswer:
      "«Das Leben der Anderen» von Florian Henckel von Donnersmarck gehört zu den bekanntesten deutschen Filmen der letzten Jahrzehnte. Der Film spielt im Jahr 1984 in Ost-Berlin. Im Mittelpunkt steht Gerd Wiesler, ein Offizier der Stasi, der den Schriftsteller Georg Dreyman und seine Freundin abhören soll. Je länger Wiesler ihr Leben beobachtet, desto mehr beginnt er, an seinem eigenen System zu zweifeln.\n\nBesonders gelungen ist die Darstellung der ständigen Angst, die das Leben in der DDR prägte. Der Film braucht keine großen Effekte: Ein Blick, ein Geräusch im Treppenhaus oder eine Schreibmaschine genügen, um Spannung zu erzeugen. Ulrich Mühe spielt Wiesler mit so wenigen Gesten, dass man jede kleine Veränderung in seinem Gesicht bemerkt.\n\nEinziger Kritikpunkt: Manche Historiker meinen, dass die Wandlung des Stasi-Offiziers nicht sehr realistisch ist, weil es solche Fälle kaum gab.\n\nTrotzdem ist der Film ein bewegendes Werk über Überwachung, Kunst und Gewissen. Ich kann ihn allen empfehlen, die sich für die deutsche Geschichte interessieren, aber auch allen, die einfach einen intelligenten und spannenden Film sehen möchten.",
  },
  {
    id: "zusammenfassung-ehrenamt",
    cefr: "C1",
    genre: "summary",
    title: { it: "Riassunto di un testo sul volontariato" },
    prompt:
      "Lesen Sie den folgenden Text und fassen Sie seine zentralen Aussagen für einen Newsletter zusammen. Verwenden Sie möglichst eigene Formulierungen und geben Sie keine eigene Meinung wieder.",
    promptTranslation: {
      it: "Leggi il testo seguente e riassumine le affermazioni centrali per una newsletter. Usa il più possibile parole tue e non esprimere opinioni personali.",
    },
    sourceText:
      "Fast jeder dritte Mensch in Deutschland engagiert sich ehrenamtlich, sei es im Sportverein, bei der Feuerwehr, in der Flüchtlingshilfe oder in der Nachbarschaft. Ohne diese unbezahlte Arbeit wären viele Bereiche des gesellschaftlichen Lebens kaum vorstellbar: In ländlichen Regionen etwa besteht die Feuerwehr fast ausschließlich aus Freiwilligen. Allerdings hat sich die Art des Engagements in den letzten Jahren deutlich verändert. Immer weniger Menschen sind bereit, sich langfristig an einen Verein zu binden und dort ein Amt zu übernehmen. Stattdessen engagieren sie sich lieber projektbezogen und zeitlich begrenzt, zum Beispiel bei einer einmaligen Aktion oder über digitale Plattformen. Vereine klagen deshalb zunehmend über Nachwuchsprobleme, vor allem bei Vorstandsposten. Experten raten den Organisationen, flexiblere Formen der Mitarbeit anzubieten und Verwaltungsaufgaben zu vereinfachen, damit das Ehrenamt auch für Berufstätige und junge Menschen attraktiv bleibt.",
    points: ["die Bedeutung des Ehrenamts", "der Wandel des Engagements", "die Folgen für die Vereine", "die Empfehlungen der Experten"],
    register: "academic",
    words: { min: 90, max: 140 },
    minutes: 35,
    focus: [{ it: "Parafrasi e nominalizzazione" }, { it: "Discorso indiretto con Konjunktiv I" }, { it: "Connettivi di sintesi: allerdings, infolgedessen" }],
    usefulLanguage: [p("Der Text befasst sich mit…", "Il testo tratta di…"), p("Dem Text zufolge…", "Secondo il testo…"), p("Infolgedessen…", "Di conseguenza…"), p("Es wird darauf hingewiesen, dass…", "Si fa notare che…"), p("Experten empfehlen,…", "Gli esperti raccomandano di…")],
    acceptWords: ["Ehrenamt"],
    modelAnswer:
      "Der Text befasst sich mit dem ehrenamtlichen Engagement in Deutschland. Etwa ein Drittel der Bevölkerung arbeitet freiwillig und unbezahlt, etwa in Vereinen, bei der Feuerwehr oder in der Nachbarschaftshilfe. Ohne diese Tätigkeiten könnten viele gesellschaftliche Bereiche, besonders auf dem Land, nicht funktionieren. Dem Text zufolge hat sich das Engagement jedoch gewandelt: Die Menschen wollen sich heute seltener dauerhaft binden und bevorzugen kurzfristige, projektbezogene Einsätze, oft auch über das Internet. Infolgedessen fehlt es vielen Vereinen an Nachwuchs, insbesondere für Leitungsaufgaben. Experten empfehlen deshalb flexiblere Beteiligungsformen und weniger Bürokratie, damit das Ehrenamt auch für junge und berufstätige Menschen attraktiv bleibt.",
  },
  {
    id: "eroerterung-tempolimit",
    cefr: "C1",
    genre: "essay",
    title: { it: "Saggio argomentativo: il limite di velocità in autostrada" },
    prompt:
      "Deutschland ist eines der wenigen Länder ohne allgemeines Tempolimit auf Autobahnen. Schreiben Sie eine Erörterung: Wägen Sie die Argumente für und gegen ein Tempolimit ab und kommen Sie zu einem begründeten Urteil.",
    promptTranslation: {
      it: "La Germania è uno dei pochi paesi senza un limite generale di velocità in autostrada. Scrivi un saggio argomentativo: valuta gli argomenti a favore e contro un limite di velocità e arriva a un giudizio motivato.",
    },
    points: ["eine Einleitung", "Argumente für ein Tempolimit", "Argumente dagegen", "ein begründetes Urteil"],
    register: "academic",
    words: { min: 200, max: 280 },
    minutes: 50,
    focus: [{ it: "Struttura dell'Erörterung dialettica" }, { it: "Costruzioni participiali e nominali" }, { it: "Konjunktiv I per riportare le posizioni altrui" }],
    usefulLanguage: [p("Kaum ein Thema wird so kontrovers diskutiert wie…", "Pochi temi sono discussi in modo così controverso come…"), p("Befürworter argumentieren, …", "I sostenitori argomentano che…"), p("Dem steht entgegen, dass…", "A ciò si oppone il fatto che…"), p("Wägt man die Argumente ab, …", "Se si soppesano gli argomenti, …"), p("Aus diesen Gründen bin ich der Auffassung, dass…", "Per questi motivi sono dell'opinione che…")],
    acceptWords: ["Tempolimit", "Autobahnen"],
    modelAnswer:
      "Kaum ein verkehrspolitisches Thema wird in Deutschland so leidenschaftlich diskutiert wie das Tempolimit auf Autobahnen. Während in fast allen europäischen Ländern eine Höchstgeschwindigkeit gilt, gibt es hierzulande auf vielen Abschnitten lediglich eine Richtgeschwindigkeit von 130 Kilometern pro Stunde.\n\nBefürworter eines Tempolimits verweisen zunächst auf die Verkehrssicherheit. Bei hohen Geschwindigkeiten verlängert sich der Bremsweg erheblich, und Unfälle haben schwerere Folgen. Hinzu kommt der Klimaschutz: Ein Tempolimit würde den Kraftstoffverbrauch und damit den Ausstoß von Kohlendioxid sofort und nahezu kostenlos senken. Schließlich, so wird argumentiert, würde der Verkehr gleichmäßiger fließen, was Staus verringern könne.\n\nGegner halten dem entgegen, dass deutsche Autobahnen bereits heute zu den sichersten Straßen Europas gehörten. Die meisten tödlichen Unfälle ereigneten sich auf Landstraßen, nicht auf Autobahnen. Zudem sei der Beitrag zum Klimaschutz im Vergleich zu anderen Maßnahmen gering. Nicht zuletzt wird das Recht auf freie Fahrt als Ausdruck persönlicher Freiheit verstanden.\n\nWägt man die Argumente ab, so erscheint mir der Hinweis auf die Freiheit am wenigsten überzeugend, denn Freiheit endet dort, wo andere gefährdet werden. Auch wenn der Klimaeffekt begrenzt sein mag, handelt es sich um eine Maßnahme, die kaum etwas kostet und schnell wirkt.\n\nAus diesen Gründen bin ich der Auffassung, dass ein maßvolles Tempolimit sinnvoll wäre. Es würde Leben schützen, die Umwelt entlasten und Deutschland an die Regeln seiner Nachbarländer angleichen.",
  },
  {
    id: "essay-sprache-denken",
    cefr: "C2",
    genre: "article",
    title: { it: "Articolo: la lingua plasma il pensiero?" },
    prompt:
      "Eine Kulturzeitschrift bittet Sie um einen Essay mit dem Titel «Denken wir in unserer Sprache?». Setzen Sie sich mit der Frage auseinander, inwieweit die Sprache, die wir sprechen, unser Denken prägt, und beziehen Sie klar Stellung.",
    promptTranslation: {
      it: "Una rivista culturale ti chiede un saggio dal titolo «Pensiamo nella nostra lingua?». Rifletti su quanto la lingua che parliamo influenzi il nostro pensiero e prendi una posizione chiara.",
    },
    points: ["ein origineller Einstieg", "die These von der sprachlichen Prägung", "Gegenargumente", "eine eigene Position", "ein pointierter Schluss"],
    register: "academic",
    words: { min: 260, max: 360 },
    minutes: 60,
    focus: [{ it: "Registro saggistico: periodi complessi ma chiari" }, { it: "Attributi estesi e participi" }, { it: "Precisione lessicale e varietà" }],
    usefulLanguage: [p("Man stelle sich vor, …", "Si immagini che…"), p("Bereits Wilhelm von Humboldt vertrat die Ansicht, …", "Già Wilhelm von Humboldt sosteneva che…"), p("So verlockend diese These auch sein mag, …", "Per quanto allettante possa essere questa tesi, …"), p("Es spricht vieles dafür, dass…", "Molto fa pensare che…"), p("Letztlich…", "In definitiva…")],
    acceptWords: ["Humboldt", "Sapir", "Whorf"],
    modelAnswer:
      "Denken wir in unserer Sprache?\n\nMan stelle sich vor, man müsste jedes Mal, wenn man von einem Freund erzählt, entscheiden, ob es sich um einen Mann oder eine Frau handelt, ob man das Erzählte selbst gesehen oder nur gehört hat und ob die Person anwesend ist. In manchen Sprachen ist genau das grammatisch vorgeschrieben. Liegt es da nicht nahe anzunehmen, dass ihre Sprecher die Welt anders wahrnehmen?\n\nBereits Wilhelm von Humboldt vertrat die Ansicht, jede Sprache enthalte eine eigene «Weltansicht». Im zwanzigsten Jahrhundert spitzten Edward Sapir und Benjamin Lee Whorf diesen Gedanken zu: Die Sprache bestimme, was wir überhaupt denken können. So verlockend diese These auch sein mag, sie hält einer genaueren Prüfung kaum stand. Wäre unser Denken tatsächlich in den Grenzen unserer Sprache gefangen, könnten wir weder übersetzen noch neue Begriffe erfinden, und Kinder könnten nichts denken, bevor sie sprechen.\n\nDennoch wäre es voreilig, die Frage damit für erledigt zu halten. Neuere Experimente deuten darauf hin, dass die Sprache zwar nicht festlegt, was wir denken können, wohl aber, worauf wir gewohnheitsmäßig achten. Wer eine Sprache spricht, die zwischen hellem und dunklem Blau zwei eigene Wörter unterscheidet, erkennt den Unterschied ein wenig schneller. Wer im Deutschen ständig das Verb ans Satzende stellen muss, gewöhnt sich daran, Gedanken bis zum Schluss offenzuhalten.\n\nEs spricht also vieles dafür, die Sprache nicht als Gefängnis, sondern als Gewohnheit zu verstehen: Sie lenkt unsere Aufmerksamkeit, ohne sie einzusperren. Gerade darin liegt der Reiz des Sprachenlernens. Wer eine neue Sprache lernt, erwirbt nicht nur neue Wörter, sondern auch neue Arten, die Welt zu ordnen.\n\nLetztlich denken wir also nicht in unserer Sprache, aber wir denken mit ihr, und mit jeder weiteren Sprache ein wenig freier.",
  },
  {
    id: "bericht-umfrage-mensa",
    cefr: "C2",
    genre: "report",
    title: { it: "Rapporto su un sondaggio sulla mensa universitaria" },
    prompt:
      "Das Studierendenwerk hat 600 Studierende zur Mensa befragt. Verfassen Sie für den Verwaltungsrat einen Bericht, der die wichtigsten Ergebnisse zusammenfasst (siehe unten), sie interpretiert und Empfehlungen ausspricht.\n\nErgebnisse: 71 % essen mindestens dreimal pro Woche in der Mensa; 64 % wünschen sich mehr vegetarische und vegane Gerichte; 57 % kritisieren die Wartezeiten zwischen 12 und 13 Uhr; nur 18 % nutzen die App zur Vorbestellung, davon sind 85 % zufrieden; die Preise werden von 76 % als angemessen bewertet.",
    promptTranslation: {
      it: "L'ente per il diritto allo studio ha intervistato 600 studenti sulla mensa. Scrivi per il consiglio di amministrazione un rapporto che riassuma i risultati principali (vedi sopra), li interpreti e formuli raccomandazioni.",
    },
    points: ["Zweck des Berichts", "die wichtigsten Ergebnisse", "eine Interpretation", "konkrete Empfehlungen", "ein Fazit"],
    register: "formal",
    words: { min: 200, max: 300 },
    minutes: 60,
    focus: [{ it: "Struttura del Bericht con titoli" }, { it: "Lessico statistico: knapp zwei Drittel, weniger als ein Fünftel" }, { it: "Passivo e costruzioni impersonali" }],
    usefulLanguage: [p("Ziel dieses Berichts ist es, …", "Scopo di questo rapporto è…"), p("Knapp zwei Drittel der Befragten…", "Quasi due terzi degli intervistati…"), p("Dies lässt darauf schließen, dass…", "Ciò fa supporre che…"), p("Es wird empfohlen, …", "Si raccomanda di…"), p("Abschließend ist festzuhalten, dass…", "In conclusione va rilevato che…")],
    acceptWords: ["Mensa", "Studierendenwerk", "Vorbestellungs-App"],
    modelAnswer:
      "Bericht über die Befragung zur Mensa\n\nEinleitung\nZiel dieses Berichts ist es, die Ergebnisse der Befragung von 600 Studierenden zusammenzufassen und daraus Empfehlungen für die Weiterentwicklung der Mensa abzuleiten.\n\nErgebnisse\nDie Mensa spielt im Alltag der Studierenden eine zentrale Rolle: 71 % essen dort mindestens dreimal pro Woche. Auch die Preise stoßen mit 76 % Zustimmung auf breite Akzeptanz. Kritik gibt es dagegen in zwei Bereichen. Knapp zwei Drittel der Befragten wünschen sich ein größeres vegetarisches und veganes Angebot, und mehr als die Hälfte bemängelt die langen Wartezeiten zur Mittagszeit.\n\nAuffällig ist das Ergebnis zur Vorbestellungs-App. Weniger als ein Fünftel der Befragten nutzt sie, doch von diesen sind 85 % zufrieden. Dies lässt darauf schließen, dass das Angebot funktioniert, aber zu wenig bekannt ist.\n\nEmpfehlungen\nEs wird empfohlen, an jedem Tag mindestens zwei vegetarische und ein veganes Hauptgericht anzubieten und die Nachfrage nach drei Monaten erneut zu überprüfen. Um die Wartezeiten zu verkürzen, sollte die App deutlich stärker beworben werden, etwa durch Plakate an den Kassen und einen Preisnachlass für Vorbestellungen in der Hauptzeit. Darüber hinaus wäre zu prüfen, ob die Öffnungszeiten der Ausgabe auf 11 bis 14 Uhr ausgeweitet werden können, damit sich der Andrang besser verteilt.\n\nFazit\nAbschließend ist festzuhalten, dass die Mensa insgesamt positiv bewertet wird. Die Wünsche der Studierenden sind konkret und mit vertretbarem Aufwand umsetzbar. Ihre Berücksichtigung würde die Zufriedenheit weiter erhöhen.",
  },
];
