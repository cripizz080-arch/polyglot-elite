"use client";

/**
 * Writing workspace: the task, an editor with word count and autosave, the check (where the
 * problems are, with a hint, never the fix), the self-correction loop and the final review.
 */
import Link from "next/link";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import type { getWritingTask, PublicWritingIssue, checkWriting, submitWriting } from "@/server/services/writing";
import { api, errorMessage } from "@/lib/client/api";
import { Keyboard, insertAt } from "@/components/exercise";
import { Button, CefrTag, Meter, Notice } from "@/components/ui";
import { SaveCorrectionWord } from "@/components/save-word";
import { CATEGORY_STYLE, CRITERION_LABEL, REGISTER_LABEL, WRITING_GENRE_LABEL } from "@/lib/writing-labels";

type Data = Awaited<ReturnType<typeof getWritingTask>>;
type Submission = NonNullable<Data["draft"]>;
type CheckResult = Awaited<ReturnType<typeof checkWriting>>;
type SubmitResult = Awaited<ReturnType<typeof submitWriting>>;

const pct = (v: number) => `${Math.round(v * 100)}%`;
const countWords = (t: string) => t.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length;

/** Splits the text into plain runs and highlighted issues (overlaps are skipped). */
function segments(text: string, issues: PublicWritingIssue[]) {
  const out: { text: string; issue: PublicWritingIssue | null; n: number }[] = [];
  let at = 0;
  issues.forEach((i, n) => {
    if (i.offset < at || i.offset + i.length > text.length) return;
    if (i.offset > at) out.push({ text: text.slice(at, i.offset), issue: null, n: -1 });
    out.push({ text: text.slice(i.offset, i.offset + i.length), issue: i, n });
    at = i.offset + i.length;
  });
  if (at < text.length) out.push({ text: text.slice(at), issue: null, n: -1 });
  return out;
}

export function Workspace({ data, language }: { data: Data; language: { code: string; name: string; keyboard: string[][] } }) {
  const t = data.task;
  const [text, setText] = useState(data.draft?.text ?? "");
  const [sub, setSub] = useState<Submission | null>(data.draft);
  const [checkedText, setCheckedText] = useState<string | null>(data.draft && data.draft.checks > 0 ? data.draft.text : null);
  const [notes, setNotes] = useState<string[]>([]);
  const [fixed, setFixed] = useState<number | null>(null);
  const [final, setFinal] = useState<SubmitResult | null>(null);
  const [busy, setBusy] = useState<"check" | "submit" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showIt, setShowIt] = useState(false);
  const [showPhrases, setShowPhrases] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const editor = useRef<HTMLTextAreaElement | null>(null);
  const saved = useRef(text);
  const started = useRef<number | null>(null);
  const [elapsed, setElapsed] = useState(0);

  const words = countWords(text);
  const inRange = words >= t.words.min && words <= t.words.max;
  const issues = useMemo(() => sub?.issues ?? [], [sub]);
  const stale = checkedText !== null && checkedText !== text;
  const canCheck = data.services.grammar || data.services.ai;

  // Autosave the draft two seconds after the last keystroke (not while the text is being submitted).
  useEffect(() => {
    if (final || busy === "submit" || text === saved.current) return;
    const id = setTimeout(() => {
      api(`/writing/${encodeURIComponent(t.id)}/draft`, { method: "PUT", body: { text } })
        .then(() => (saved.current = text))
        .catch(() => {});
    }, 2000);
    return () => clearTimeout(id);
  }, [text, t.id, final, busy]);

  useEffect(() => {
    started.current ??= Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - (started.current ?? Date.now())) / 60000)), 15000);
    return () => clearInterval(id);
  }, []);

  async function check() {
    setBusy("check");
    setError(null);
    try {
      const r = await api<CheckResult>(`/writing/${encodeURIComponent(t.id)}/check`, { body: { text } });
      setSub(r.submission);
      setCheckedText(text);
      saved.current = text;
      setNotes(r.notes);
      setFixed(r.fixedSinceFirst);
      setActive(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  async function reveal(issueId: string) {
    try {
      const updated = await api<PublicWritingIssue>(`/writing/${encodeURIComponent(t.id)}/reveal`, { body: { issueId } });
      setSub((s) => (s ? { ...s, issues: s.issues.map((i) => (i.id === issueId ? updated : i)) } : s));
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function submit() {
    setBusy("submit");
    setError(null);
    setConfirmSubmit(false);
    try {
      const r = await api<SubmitResult>(`/writing/${encodeURIComponent(t.id)}/submit`, { body: { text } });
      setFinal(r);
      setSub(r.submission);
      setCheckedText(text);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  function restart() {
    setFinal(null);
    setSub(null);
    setCheckedText(null);
    setText("");
    saved.current = "";
    setFixed(null);
    setNotes([]);
    started.current = Date.now();
  }

  return (
    <article className="max-w-5xl" data-lab="writing">
      <nav className="text-sm text-muted">
        <Link href="/writing" className="hover:text-ink">
          Writing Lab
        </Link>
      </nav>
      <header className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <CefrTag level={t.cefr} />
        <h1 className="text-[1.9rem] leading-tight font-semibold tracking-tight">{t.title.it}</h1>
      </header>
      <p className="mt-2 text-sm text-muted">
        {WRITING_GENRE_LABEL[t.genre]}, {REGISTER_LABEL[t.register]}, {t.words.min}–{t.words.max} parole, circa {t.minutes} minuti
      </p>

      {final ? (
        <Review result={final} langCode={language.code} onRestart={restart} />
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
          <div className="min-w-0">
            <section aria-labelledby="task-title" className="rounded-lg border border-rule bg-surface px-5 py-5">
              <h2 id="task-title" className="text-sm text-muted">
                Consegna
              </h2>
              <p lang={language.code} className="lang mt-2 text-[1.1rem] leading-relaxed">
                {t.prompt}
              </p>
              {showIt && <p className="mt-3 border-l-2 border-rule pl-3 text-[0.9375rem] leading-relaxed text-muted">{t.promptTranslation.it}</p>}
              <button type="button" onClick={() => setShowIt((v) => !v)} className="mt-3 text-sm text-muted underline underline-offset-4 hover:text-ink" aria-expanded={showIt}>
                {showIt ? "Nascondi la traduzione" : "Mostra la consegna in italiano"}
              </button>
              {t.sourceText && (
                <details className="mt-4 rounded-md bg-surface-2 px-4 py-3">
                  <summary className="cursor-pointer text-sm font-medium">Testo di partenza</summary>
                  <p lang={language.code} className="lang mt-3 text-[1rem] leading-relaxed">
                    {t.sourceText}
                  </p>
                </details>
              )}
            </section>

            <div className="mt-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label htmlFor="writing-editor" className="text-sm font-medium">
                  Il tuo testo
                </label>
                <span className={`text-sm tabular-nums ${words === 0 ? "text-muted" : inRange ? "text-accent" : "text-warn"}`} aria-live="polite">
                  {words} {words === 1 ? "parola" : "parole"} (richieste {t.words.min}–{t.words.max})
                </span>
              </div>
              <textarea
                id="writing-editor"
                ref={editor}
                lang={language.code}
                spellCheck={false}
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={14}
                className="lang mt-2 block w-full resize-y rounded-md border border-rule bg-surface px-4 py-3 text-[1.05rem] leading-relaxed focus:border-accent focus:outline-none"
                placeholder={`Scrivi qui in ${language.name.toLowerCase()}…`}
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
                <span>{elapsed > 0 ? `${elapsed} min su circa ${t.minutes}` : `Tempo consigliato: ${t.minutes} minuti`}. La bozza si salva da sola.</span>
                {language.keyboard.length > 0 && (
                  <button type="button" onClick={() => setShowKeyboard((v) => !v)} className="underline underline-offset-4 hover:text-ink" aria-expanded={showKeyboard}>
                    {showKeyboard ? "Nascondi i caratteri speciali" : "Caratteri speciali"}
                  </button>
                )}
              </div>
              {showKeyboard && <Keyboard rows={language.keyboard} disabled={false} onKey={(ch) => insertAt(editor.current, text, ch, setText)} />}
            </div>

            {error && (
              <div className="mt-4">
                <Notice tone="danger">{error}</Notice>
              </div>
            )}
            {notes.map((n) => (
              <p key={n} className="mt-3 text-sm text-muted">
                {n}
              </p>
            ))}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {canCheck && (
                <Button variant="secondary" onClick={check} disabled={busy !== null || words < 3 || (sub?.checks ?? 0) >= (sub?.maxChecks ?? 99)}>
                  {busy === "check" ? "Controllo in corso…" : sub && sub.checks > 0 ? "Controlla di nuovo" : "Controlla il testo"}
                </Button>
              )}
              <Button onClick={() => setConfirmSubmit(true)} disabled={busy !== null || words < 3}>
                {busy === "submit" ? "Valutazione in corso…" : "Consegna"}
              </Button>
              {sub && sub.checks > 0 && (
                <span className="text-sm text-muted">
                  Controlli usati: {sub.checks} di {sub.maxChecks}
                </span>
              )}
            </div>
            {confirmSubmit && (
              <div className="mt-4 rounded-md border border-rule bg-surface px-4 py-4" role="dialog" aria-labelledby="confirm-title">
                <p id="confirm-title" className="font-medium">
                  Consegnare il testo?
                </p>
                <p className="mt-1 text-[0.9375rem] text-muted">
                  {!inRange ? `Il testo ha ${words} parole: la consegna ne chiede ${t.words.min}–${t.words.max}, e la lunghezza conta nella valutazione. ` : ""}
                  Dopo la consegna vedrai la valutazione, tutte le correzioni e il testo modello. Potrai poi riscriverlo da capo.
                </p>
                <div className="mt-3 flex gap-3">
                  <Button onClick={submit}>Consegna</Button>
                  <Button variant="ghost" onClick={() => setConfirmSubmit(false)}>
                    Continua a scrivere
                  </Button>
                </div>
              </div>
            )}

            {sub && sub.checks > 0 && checkedText !== null && (
              <section aria-labelledby="check-title" className="mt-10">
                <h2 id="check-title" className="text-lg font-semibold">
                  {issues.length === 0 ? "Nessun problema trovato" : issues.length === 1 ? "Un punto da rivedere" : `${issues.length} punti da rivedere`}
                </h2>
                <p className="mt-1 text-[0.9375rem] text-muted">
                  {issues.length === 0
                    ? data.services.ai
                      ? "Né il correttore né la revisione AI hanno trovato errori. Puoi consegnare."
                      : "Il correttore automatico non ha trovato errori; ricorda che non li trova tutti. Rileggi il testo, poi consegna."
                    : "Ogni segno indica dove guardare e di che tipo è il problema. Prova a correggere nel testo qui sopra, poi controlla di nuovo."}
                  {fixed !== null && fixed > 0 && ` Dal primo controllo hai già corretto ${fixed} ${fixed === 1 ? "problema" : "problemi"}.`}
                </p>
                {stale && <p className="mt-2 text-sm text-warn">Hai modificato il testo dopo il controllo: i segni si riferiscono alla versione controllata.</p>}
                {issues.length > 0 && (
                  <>
                    <div lang={language.code} className="lang mt-5 rounded-md border border-rule bg-surface px-4 py-4 text-[1.05rem] leading-[1.9] whitespace-pre-wrap">
                      {segments(checkedText, issues).map((sg, i) =>
                        sg.issue ? (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setActive(sg.issue!.id)}
                            className={`rounded-sm px-0.5 underline decoration-2 underline-offset-4 ${CATEGORY_STYLE[sg.issue.category]?.mark ?? ""} ${active === sg.issue.id ? "outline outline-2 outline-accent" : ""}`}
                            aria-label={`${sg.issue.categoryLabel}: «${sg.text}». Problema ${sg.n + 1}`}
                          >
                            {sg.text}
                          </button>
                        ) : (
                          <Fragment key={i}>{sg.text}</Fragment>
                        ),
                      )}
                    </div>
                    <ol className="mt-5 space-y-3">
                      {issues.map((i, n) => (
                        <IssueCard key={i.id} issue={i} n={n} active={active === i.id} onSelect={() => setActive(i.id)} onReveal={() => reveal(i.id)} langCode={language.code} />
                      ))}
                    </ol>
                  </>
                )}
              </section>
            )}
          </div>

          <aside className="space-y-6 text-[0.9375rem]">
            {t.points.length > 0 && (
              <section>
                <h2 className="text-sm text-muted">Punti da sviluppare</h2>
                <ul lang={language.code} className="lang mt-2 list-disc space-y-1 pl-5">
                  {t.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </section>
            )}
            <section>
              <h2 className="text-sm text-muted">Cosa alleni</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {t.focus.map((f) => (
                  <li key={f.it}>{f.it}</li>
                ))}
              </ul>
            </section>
            {t.usefulLanguage.length > 0 && (
              <section>
                <button type="button" onClick={() => setShowPhrases((v) => !v)} className="text-sm text-muted underline underline-offset-4 hover:text-ink" aria-expanded={showPhrases}>
                  {showPhrases ? "Nascondi le espressioni utili" : `Espressioni utili (${t.usefulLanguage.length})`}
                </button>
                {showPhrases && (
                  <dl className="mt-3 space-y-2">
                    {t.usefulLanguage.map((u) => (
                      <div key={u.text}>
                        <dt lang={language.code} className="lang font-medium">
                          {u.text}
                        </dt>
                        <dd className="text-sm text-muted">{u.translation.it}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </section>
            )}
            <section className="text-sm text-muted">
              <h2 className="text-sm text-muted">Come funziona la correzione</h2>
              <p className="mt-2 leading-relaxed">
                {data.services.ai
                  ? "Il controllo unisce il correttore automatico LanguageTool e una revisione AI. Vedi dove sono i problemi, non la soluzione: puoi chiederla per un singolo punto, ma allora non conta come correzione tua."
                  : data.services.grammar
                    ? "Il controllo usa il correttore automatico LanguageTool: trova molti errori di grammatica e ortografia, non tutti, e non giudica contenuto e coerenza. Vedi dove sono i problemi, non la soluzione."
                    : "Su questo server la correzione non è configurata: puoi scrivere e consegnare, ma senza segnalazioni."}
              </p>
            </section>
            {data.history.length > 0 && (
              <section>
                <h2 className="text-sm text-muted">Consegne precedenti</h2>
                <ul className="mt-2 space-y-1">
                  {data.history.map((h) => (
                    <li key={h.id} className="tabular-nums">
                      {h.submittedAt ? new Date(h.submittedAt).toLocaleDateString("it-IT") : ""}: {h.score !== null ? pct(h.score) : "—"}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      )}
    </article>
  );
}

/** Corrections of these kinds are words worth keeping: they can be saved to review. */
const WORD_CATEGORIES = new Set(["lexical", "spelling"]);

function IssueCard({ issue: i, n, active, onSelect, onReveal, langCode, saveFrom }: { issue: PublicWritingIssue; n: number; active: boolean; onSelect: () => void; onReveal: () => void; langCode: string; saveFrom?: string }) {
  return (
    <li className={`rounded-md border px-4 py-3 ${active ? "border-accent bg-surface" : "border-rule"}`} onClick={onSelect}>
      <p className="flex flex-wrap items-center gap-x-2 text-sm">
        <span aria-hidden className={`size-2.5 rounded-full ${CATEGORY_STYLE[i.category]?.dot ?? "bg-muted"}`} />
        <span className="font-medium">
          {n + 1}. {i.categoryLabel}
        </span>
        <span lang={langCode} className="lang text-muted">
          «{i.fragment}»
        </span>
      </p>
      <p className="mt-1.5 text-[0.9375rem] leading-relaxed">{i.hint}</p>
      {i.message && (
        <p lang={langCode} className="lang mt-1 text-sm text-muted">
          Il correttore: {i.message}
        </p>
      )}
      {(i.correction || i.explanation) && (
        <div className="mt-2 border-l-2 border-accent pl-3 text-[0.9375rem]">
          {i.correction && (
            <p>
              Correzione:{" "}
              <span lang={langCode} className="lang font-medium">
                {i.correction}
              </span>
            </p>
          )}
          {i.explanation && <p className="mt-1 text-muted">{i.explanation}</p>}
          {saveFrom && i.correction && WORD_CATEGORIES.has(i.category) && <SaveCorrectionWord source="writing" refId={saveFrom} term={i.correction} langCode={langCode} />}
        </div>
      )}
      {i.canReveal && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onReveal();
          }}
          className="mt-2 text-sm text-muted underline underline-offset-4 hover:text-ink"
        >
          Mostra la correzione
        </button>
      )}
    </li>
  );
}

function Review({ result, langCode, onRestart }: { result: SubmitResult; langCode: string; onRestart: () => void }) {
  const sub = result.submission;
  const r = sub.review!;
  const criteria = Object.entries(r.criteria) as [string, { score: number | null; comment: string | null }][];
  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
      <div className="min-w-0">
        <section aria-labelledby="score-title" className="rounded-lg border border-rule bg-surface px-5 py-5">
          <h2 id="score-title" className="text-sm text-muted">
            Valutazione
          </h2>
          <p className="mt-1 text-[2.4rem] leading-none font-semibold tabular-nums">{sub.score !== null ? pct(sub.score) : "—"}</p>
          <p className="mt-2 text-[0.9375rem] text-muted">
            {r.ai
              ? `Revisione AI su cinque criteri, rispetto a quanto richiesto al livello della consegna.${r.levelShown ? ` Il testo dimostra un livello stimato ${r.levelShown}.` : ""} È una stima dell'app, non una certificazione.`
              : "Valutazione automatica: precisione (errori trovati dal correttore), lunghezza, varietà lessicale e connettivi. Contenuto, coerenza e registro non sono valutati, perché richiedono la revisione AI, non configurata su questo server."}
          </p>
          <dl className="mt-5 space-y-4">
            {criteria.map(([k, c]) => (
              <div key={k}>
                <dt className="flex items-baseline justify-between gap-3 text-sm">
                  <span>{CRITERION_LABEL[k] ?? k}</span>
                  <span className="text-muted tabular-nums">{c.score === null ? "non valutato" : pct(c.score)}</span>
                </dt>
                <dd className="mt-1.5">
                  {c.score !== null ? <Meter value={c.score} label={`${CRITERION_LABEL[k]}: ${pct(c.score)}`} /> : <div className="h-1.5 rounded-full bg-surface-2" />}
                  {c.comment && <p className="mt-1.5 text-sm text-muted">{c.comment}</p>}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {(r.strengths.length > 0 || r.priorities.length > 0) && (
          <section className="mt-8 grid gap-6 sm:grid-cols-2">
            {r.strengths.length > 0 && (
              <div>
                <h2 className="text-sm text-muted">Punti di forza</h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.9375rem]">
                  {r.strengths.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            )}
            {r.priorities.length > 0 && (
              <div>
                <h2 className="text-sm text-muted">Su cosa lavorare</h2>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-[0.9375rem]">
                  {r.priorities.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ol>
              </div>
            )}
          </section>
        )}

        <section className="mt-10" aria-labelledby="remaining-title">
          <h2 id="remaining-title" className="text-lg font-semibold">
            {sub.issues.length === 0 ? "Nessun errore rimasto" : `Errori rimasti: ${sub.issues.length}`}
          </h2>
          {sub.issues.length > 0 && (
            <ol className="mt-4 space-y-3">
              {sub.issues.map((i, n) => (
                <IssueCard key={i.id} issue={i} n={n} active={false} onSelect={() => {}} onReveal={() => {}} langCode={langCode} saveFrom={sub.id} />
              ))}
            </ol>
          )}
        </section>

        {result.modelAnswer && (
          <details className="mt-10 rounded-lg border border-rule bg-surface px-5 py-4" open>
            <summary className="cursor-pointer font-semibold">Testo modello</summary>
            <p className="mt-1 text-sm text-muted">Uno dei tanti modi di svolgere la consegna, scritto per il corso. Confrontalo con il tuo: struttura, connettivi, espressioni.</p>
            <p lang={langCode} className="lang mt-3 text-[1.05rem] leading-relaxed whitespace-pre-wrap">
              {result.modelAnswer}
            </p>
          </details>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <Button onClick={onRestart}>Riscrivi da capo</Button>
          <Link href="/writing" className="inline-flex h-11 items-center px-3 text-sm text-muted underline underline-offset-4 hover:text-ink">
            Torna al Writing Lab
          </Link>
        </div>
      </div>
      <aside className="space-y-6 text-[0.9375rem]">
        <section>
          <h2 className="text-sm text-muted">Il tuo testo in numeri</h2>
          <dl className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1">
            <dt>Parole</dt>
            <dd className="tabular-nums">{r.measures.words}</dd>
            <dt>Frasi</dt>
            <dd className="tabular-nums">{r.measures.sentences}</dd>
            <dt>Paragrafi</dt>
            <dd className="tabular-nums">{r.measures.paragraphs}</dd>
            <dt>Parole per frase</dt>
            <dd className="tabular-nums">{String(r.measures.meanSentenceLength).replace(".", ",")}</dd>
            <dt>Varietà lessicale</dt>
            <dd className="tabular-nums">{pct(r.measures.lexicalVariety)}</dd>
            <dt>Errori ogni 100 parole</dt>
            <dd className="tabular-nums">{String(r.measures.errorsPer100Words).replace(".", ",")}</dd>
          </dl>
          {r.measures.connectors.length > 0 && (
            <p className="mt-2 text-sm text-muted">
              Connettivi:{" "}
              <span lang={langCode} className="lang">
                {r.measures.connectors.join(", ")}
              </span>
            </p>
          )}
        </section>
        <section>
          <h2 className="text-sm text-muted">Autocorrezione</h2>
          <p className="mt-2">
            {sub.firstIssueCount === null || sub.checks === 0
              ? "Hai consegnato senza controlli intermedi."
              : `Al primo controllo c'erano ${sub.firstIssueCount} ${sub.firstIssueCount === 1 ? "problema" : "problemi"}: ne hai corretti da solo ${r.selfCorrected}.`}
          </p>
        </section>
        {r.pointsCovered && (
          <section>
            <h2 className="text-sm text-muted">Punti della consegna</h2>
            <ul className="mt-2 space-y-1">
              {r.pointsCovered.map((pt) => (
                <li key={pt.point} className="flex gap-2">
                  <span aria-hidden>{pt.covered ? "✓" : "✗"}</span>
                  <span lang={langCode} className="lang">
                    {pt.point}
                  </span>
                  <span className="sr-only">{pt.covered ? "sviluppato" : "mancante"}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </div>
  );
}
