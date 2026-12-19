/**
 * "What to study next, and why": a small rule-based planner over the learner model.
 * Each suggestion carries the evidence that triggered it, so the learner can judge it.
 * Pure function (unit-tested); the inputs come from getDashboard().
 */
import type { Skill } from "@/server/db/schema";
import { SKILLS } from "@/content/types";

export interface RecommendInput {
  languageCode: string;
  placementStatus: "pending" | "completed" | "skipped";
  due: number;
  weak: { label: string; mastery: number }[];
  errors: { label: string; errorType: string; occurrences: number }[];
  skills: Partial<Record<Skill, { score: number; evidence: number } | null>>;
  next: { id: string; title: string; status: string } | null;
  /** First unread text at the learner's level, if any. */
  reading?: { id: string; title: string; cefr: string } | null;
  todayXp: number;
  dailyGoal: number;
}

export interface Recommendation {
  kind: "placement" | "review" | "weak_points" | "lesson" | "reading" | "balance" | "tutor";
  title: string;
  reason: string;
  href: string;
}

const SKILL_IT: Record<Skill, string> = { reading: "lettura", listening: "ascolto", speaking: "parlato", writing: "scrittura", grammar: "grammatica", vocabulary: "lessico" };

export function recommendNext(i: RecommendInput): Recommendation[] {
  const out: Recommendation[] = [];
  if (i.placementStatus === "pending")
    out.push({ kind: "placement", title: "Fai il test d'ingresso", reason: "Senza una stima iniziale il percorso parte da A0: il test adattivo dura circa 10 minuti e ti evita lezioni che già conosci.", href: `/placement/${i.languageCode}` });
  if (i.due > 0)
    out.push({
      kind: "review",
      title: `Ripassa ${i.due} ${i.due === 1 ? "parola" : "parole"}`,
      reason: "Sono arrivate alla scadenza calcolata dall'algoritmo FSRS: richiamarle adesso, quando stanno per essere dimenticate, è ciò che le fissa nella memoria a lungo termine.",
      href: "/vocabulary",
    });
  const weakest = i.weak[0];
  if (weakest)
    out.push({
      kind: "weak_points",
      title: `Consolida: ${weakest.label}`,
      reason: `La tua padronanza è al ${Math.round(weakest.mastery * 100)}% sulle risposte al primo tentativo${i.weak.length > 1 ? `, insieme ad altri ${i.weak.length - 1} argomenti sotto il 60%` : ""}. Procedere senza consolidarlo rende più difficili le strutture che ne dipendono.`,
      href: "/practice",
    });
  if (i.next)
    out.push({
      kind: "lesson",
      title: `${i.next.status === "in_progress" ? "Riprendi" : "Prossima lezione"}: ${i.next.title}`,
      reason: i.todayXp < i.dailyGoal ? `È il passo successivo del percorso. Oggi sei a ${i.todayXp} punti su un obiettivo di ${i.dailyGoal}.` : "È il passo successivo del percorso; l'obiettivo di oggi è già raggiunto, quindi puoi anche fermarti qui.",
      href: `/lesson/${i.next.id}`,
    });
  if (i.reading)
    out.push({
      kind: "reading",
      title: `Leggi: ${i.reading.title}`,
      reason: `È un testo ${i.reading.cefr}, al tuo livello o appena sopra: abbastanza comprensibile da leggerlo per intero, abbastanza nuovo da farti incontrare parole e strutture in contesto. Le domande finali misurano la comprensione.`,
      href: `/reading/${encodeURIComponent(i.reading.id)}`,
    });
  // Skill imbalance: compare skills with enough evidence.
  const measured = SKILLS.map((k) => ({ k, s: i.skills[k] })).filter((x): x is { k: Skill; s: { score: number; evidence: number } } => !!x.s && x.s.evidence >= 5);
  if (measured.length >= 3) {
    const sorted = [...measured].sort((a, b) => a.s.score - b.s.score);
    const low = sorted[0]!;
    const high = sorted[sorted.length - 1]!;
    if (high.s.score - low.s.score >= 0.25)
      out.push({
        kind: "balance",
        title: `Allena la ${SKILL_IT[low.k]}`,
        reason: `È la competenza più debole (${Math.round(low.s.score * 100)}%) rispetto alla ${SKILL_IT[high.k]} (${Math.round(high.s.score * 100)}%). Un profilo sbilanciato rallenta il passaggio di livello, che richiede tutte le competenze.`,
        href: low.k === "speaking" || low.k === "writing" ? "/professor" : low.k === "reading" ? "/reading" : "/practice",
      });
  }
  const recurring = i.errors[0];
  if (recurring && recurring.occurrences >= 3)
    out.push({
      kind: "tutor",
      title: `Discuti con il tutor l'errore ricorrente in ${recurring.label}`,
      reason: `Lo hai commesso ${recurring.occurrences} volte. Il tutor lo conosce già e può farti produrre frasi mirate e spiegarti la regola da un'altra angolazione.`,
      href: "/professor",
    });
  return out.slice(0, 4);
}
