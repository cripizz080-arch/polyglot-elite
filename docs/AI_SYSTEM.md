# Sistema AI

L'intelligenza artificiale in Polyglot Elite ha un ruolo preciso: il **tutor** (AI Professor). La correzione degli esercizi delle lezioni non usa l'AI: è deterministica, sul server, rispetto a soluzioni scritte e verificate da autori (vedi ARCHITECTURE.md). Così ogni correzione è riproducibile e senza costi per risposta.

## Architettura

```
services/tutor.ts ── costruisce il prompt (profilo, modalità, errori ricorrenti, punti deboli)
        │             salva messaggi e analisi, aggiorna errori ricorrenti, applica il limite giornaliero
        ▼
ai/index.ts ─────── sceglie il fornitore dalle variabili d'ambiente
        │
        ├─ ai/anthropic.ts           SDK ufficiale Anthropic, output strutturato
        └─ ai/openai-compatible.ts   API OpenAI o qualsiasi server compatibile (Ollama, vLLM…)
```

Ogni fornitore implementa `TutorProvider.generateTurn({ system, messages })` e restituisce un oggetto che rispetta `tutorTurnSchema` (`ai/types.ts`), validato con zod. Cambiare modello o fornitore non richiede modifiche al resto dell'app.

## Configurazione

Variabili in `.env.local` (sviluppo) o nell'ambiente del server (produzione). Mai nel codice, mai nel repository.

### Anthropic (predefinito)

```
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-opus-5-5
ANTHROPIC_EFFORT=low
```

In locale, invece della chiave puoi accedere con il browser tramite la CLI `ant`; l'SDK legge le credenziali da solo:

```bash
ant auth login
```

In produzione usa una chiave API (`ANTHROPIC_API_KEY`), creata nella Claude Console.

Dettagli dell'integrazione (`ai/anthropic.ts`):

- modello `claude-opus-5-5`, ragionamento adattivo, `effort` configurabile (`low` di default: le risposte di conversazione non ne traggono vantaggio a livelli più alti e costano di più);
- output strutturato con lo schema `tutorTurnSchema`;
- prompt di sistema in cache (`cache_control`) per ridurre costi e latenza nelle conversazioni lunghe;
- **fallback lato server in caso di rifiuto attivato** (beta `server-side-fallback-2026-07-01`, `fallbacks: "default"`): se i filtri di sicurezza del modello rifiutano una richiesta legittima, l'API la ripete su un modello alternativo invece di fallire. Se il rifiuto resta, l'utente vede un messaggio chiaro;
- risposta troncata o rifiuto vengono gestiti come errori espliciti, mai mostrati come risposte valide.

### Compatibile OpenAI

```
AI_PROVIDER=openai
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-5-mini
OPENAI_BASE_URL=
```

Con `OPENAI_BASE_URL` puoi usare un server locale (Ollama, vLLM) anche senza chiave. La qualità delle correzioni dipende molto dal modello: un modello piccolo produce analisi meno affidabili.

### Senza configurazione

Se nessun fornitore è configurato, la sezione AI Professor lo dice chiaramente e l'API risponde `503 not_configured`. Il resto dell'app funziona normalmente.

## Il tutor

### Contesto dato al modello

Per ogni risposta il prompt di sistema contiene: lingua studiata e lingua madre, livello stimato, nome dello studente, modalità e scenario, tratti grammaticali della lingua (dalla configurazione del corso), argomenti acquisiti e in corso, errori ricorrenti con l'ultimo esempio, argomenti deboli. Della conversazione vengono inviati gli ultimi 24 messaggi.

### Modalità

| Gruppo | Modalità | Livello minimo |
|---|---|---|
| Metodo | Lezione privata, Socratica (guida con domande, non dà subito la soluzione), Professore (spiegazioni rigorose), Madrelingua (conversazione naturale e idiomatica, B1), Esaminatore (valutazione severa) | A0–B1 |
| Conversazione | Conversazione libera, Vita quotidiana, Situazione reale (roleplay con scenari), Solo lingua target (nessuna spiegazione in italiano) | A0–A2 |
| Specialistiche | Conversazione professionale (B1); Dibattito filosofico, Discussione scientifica, Simulazione accademica, Analisi letteraria, Storia e politica (B2) | B1–B2 |

Le modalità sopra il livello stimato dello studente sono disattivate nell'interfaccia.

### Analisi degli errori

Ogni risposta del tutor include l'analisi dell'**ultimo** messaggio dello studente:

- correzioni classificate in 10 tipi: grammaticale, morfologico, sintattico, lessicale, semantico, pragmatico, ortografico, fonetico, di registro, «corretto ma poco naturale»;
- per ciascuna: frammento originale, forma corretta, che cosa non funziona e perché, regola coinvolta, alternative, come evitare di ripetere l'errore;
- versione migliorata dell'intero messaggio, lessico utile, suggerimento su cosa esercitare.

Le correzioni alimentano gli errori ricorrenti (`error_patterns`) usati dalla dashboard, dai suggerimenti e dalle conversazioni successive. In modalità socratica l'analisi è chiusa di default, per lasciare allo studente il tempo di ragionare.

## Writing Lab e Speaking Studio

L'AI non è indispensabile in nessuno dei due laboratori: senza, la valutazione è solo automatica e lo dice.

- **Writing Lab.** Al primo controllo di un testo l'AI segnala dove sono i problemi (frammento, categoria, un suggerimento), senza la correzione, che resta sul server finché lo studente non la chiede o non consegna. Ai controlli successivi l'AI non viene chiamata: si confrontano i problemi ancora presenti. Alla consegna valuta cinque criteri (svolgimento 0,25, coerenza 0,2, lessico 0,2, grammatica 0,25, registro 0,1), i punti della consegna coperti, punti di forza, priorità e il livello dimostrato. Output strutturati validati con zod (`writing_check`, `writing_final_review`).
- **Speaking Studio.** Nelle conversazioni simulate l'AI fa l'interlocutore: risponde nel ruolo, al livello del compito, annota gli errori della battuta senza correggere dentro la risposta e dice quando l'obiettivo è raggiunto (`speaking_roleplay_turn`). A fine sessione valuta grammatica, lessico, coerenza e adeguatezza da 0 a 5 rispetto al livello, elenca gli errori reali e stima il livello dimostrato (`speaking_final_review`). Al modello si dice che il testo viene da un riconoscitore vocale: non deve segnalare ortografia e punteggiatura e deve trattare una parola strana come possibile errore di riconoscimento. Fluidità e pronuncia non sono mai giudicate dall'AI: sono misurate sui tempi e sull'affidabilità delle parole.
- Le letture ad alta voce non vanno all'AI.

- **Examination Center.** Non ha prompt propri: la produzione scritta e orale passano dalle valutazioni del Writing Lab e dello Speaking Studio in modalità esame (nessun testo modello, nessun controllo durante la prova). Senza AI quelle sezioni hanno solo i criteri misurabili e il punteggio è segnato come provvisorio; le conversazioni simulate non vengono scelte per l'esame.

- **Stima del livello.** L'AI non stima il livello dello studente: il livello «dimostrato» che l'AI indica in una valutazione è mostrato come commento, ma la stima dinamica (`engine/level-estimate.ts`) usa solo i punteggi. Una valutazione con AI pesa di più (1) di una solo automatica (0,6), perché copre anche svolgimento, coerenza e registro.

Le chiamate di tutor, Writing Lab, Speaking Studio ed Examination Center contano in un unico limite giornaliero per utente (`AI_DAILY_LIMIT`, tabella `ai_usage`). Oltre il limite la valutazione resta automatica e lo studente ne viene avvisato; le conversazioni simulate si fermano fino al giorno dopo.

## Costi e limiti

- Limite giornaliero di messaggi per utente: `TUTOR_DAILY_LIMIT` (predefinito 80). L'interfaccia mostra l'uso del giorno.
- Messaggi fino a 2000 caratteri, cronologia limitata agli ultimi 24 messaggi.
- Cache del prompt di sistema.

## Privacy

I messaggi al tutor vengono inviati al fornitore configurato solo per generare la risposta; le conversazioni sono salvate nel database di Polyglot, incluse nell'esportazione dei dati e cancellate con l'account. Le impostazioni lo dichiarano.

## Limiti dichiarati

- Le correzioni del tutor sono generate da un modello: sono di norma affidabili ai livelli A0–B2 per le quattro lingue, ma possono contenere errori. Non sostituiscono i contenuti validati delle lezioni.
- Il tutor non genera esercizi pubblicati nel percorso. La generazione di esercizi con l'AI è prevista solo con revisione umana prima della pubblicazione (CONTENT_GUIDELINES.md).
- Nessuna conversazione vocale in tempo reale: la voce passa dal riconoscimento vocale del browser al testo, con consenso esplicito.
