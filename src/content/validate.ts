/**
 * Pedagogical & linguistic quality gate for course content.
 * Run with `npm run content:validate`; the seed refuses to publish content with errors.
 */
import type { CompiledCourse } from "./compile";
import { normalizeAnswer } from "@/lib/text";
import { cefrIndex } from "./cefr";
import type { CourseNlp } from "./nlp";
import { VOICES } from "./voices";
import { listeningAudioHash, PUBLIC_DIR, speakingAudioKey, speakingAudioScript, WER_MAX_LISTENING, WER_WARN_LINE, type AudioManifest } from "./listening-audio";
import { existsSync } from "node:fs";
import { join } from "node:path";

export interface ValidationReport {
  errors: string[];
  warnings: string[];
}

/** Unicode ranges that target-language strings must contain, per ISO 15924 script. */
const SCRIPT_PATTERNS: Record<string, RegExp> = {
  Jpan: /[\u3040-\u30ff\u4e00-\u9fff]/,
  Hans: /[\u4e00-\u9fff]/,
  Hant: /[\u4e00-\u9fff]/,
  Kore: /[\uac00-\ud7af\u1100-\u11ff]/,
  Arab: /[\u0600-\u06ff]/,
  Hebr: /[\u0590-\u05ff]/,
  Cyrl: /[\u0400-\u04ff]/,
  Grek: /[\u0370-\u03ff]/,
  Deva: /[\u0900-\u097f]/,
  Latn: /[A-Za-zÀ-ɏ]/,
};

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function validateCourse(c: CompiledCourse): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const { course } = c;
  const scriptRe = SCRIPT_PATTERNS[course.config.script.code];
  const norm = (s: string) => normalizeAnswer(s, course.config.orthography.extraIgnoredChars);

  const ids = new Set<string>();
  const dup = (id: string) => {
    if (ids.has(id)) errors.push(`Duplicate id: ${id}`);
    ids.add(id);
  };
  [...c.levels, ...c.modules, ...c.units, ...c.lessons, ...c.exercises, ...c.placement, ...c.readings, ...c.readings.flatMap((r) => r.questions), ...c.listenings, ...c.listenings.flatMap((l) => l.tasks), ...c.writingTasks, ...c.speakingTasks].forEach((x) => dup(x.id));
  c.vocab.forEach((v) => dup(v.globalId));

  // Level coherence: an exercise may not be above the level of its lesson.
  const lessonCefr = new Map(c.lessons.map((l) => [l.id, l.cefr]));
  for (const ex of c.exercises) {
    const lc = lessonCefr.get(ex.lessonId)!;
    if (cefrIndex(ex.cefr) > cefrIndex(lc)) errors.push(`${ex.id}: exercise level ${ex.cefr} above lesson level ${lc}`);
  }

  // Every authored topic tag needs a curated label (generated vocabulary topics are labelled from unit titles).
  const labels = course.topicLabels;
  const used = new Set<string>();
  for (const x of [...c.exercises, ...c.readings.flatMap((r) => r.questions), ...c.listenings.flatMap((l) => l.tasks)]) for (const t of x.topics) if (!t.startsWith(`${course.code}.vocab.`)) used.add(t);
  for (const t of used) {
    if (!t.startsWith(`${course.code}.`)) errors.push(`topic "${t}" does not belong to course ${course.code}`);
    if (!labels[t]) errors.push(`topic "${t}" has no label in topicLabels`);
  }

  for (const l of c.lessons) {
    const count = c.exercises.filter((e) => e.lessonId === l.id).length;
    const min = l.kind === "unit_test" ? 8 : 6;
    if (count < min) errors.push(`${l.id}: only ${count} exercises (min ${min})`);
    if (l.kind === "lesson" && l.explanation.length === 0) warnings.push(`${l.id}: lesson without explanation`);
  }

  const checkPayload = (id: string, p: CompiledCourse["exercises"][number]["payload"]) => {
    if (!p.explanation.it.trim()) errors.push(`${id}: missing explanation`);
    switch (p.type) {
      case "choice": {
        if (p.answer >= p.options.length) errors.push(`${id}: answer index out of range`);
        // Options are compared exactly: some exercises contrast punctuation/case on purpose.
        if (new Set(p.options.map((o) => o.normalize("NFC").trim())).size !== p.options.length) errors.push(`${id}: duplicate options`);
        for (const f of p.optionFeedback) {
          if (f.option === p.answer) errors.push(`${id}: feedback attached to the correct option`);
          if (f.option >= p.options.length) errors.push(`${id}: feedback for missing option ${f.option}`);
        }
        break;
      }
      case "cloze": {
        if (p.text.split("___").length !== 2) errors.push(`${id}: cloze must contain exactly one gap`);
        const acc = new Set(p.answers.map(norm));
        for (const e of p.commonErrors) if (acc.has(norm(e.answer))) errors.push(`${id}: common error "${e.answer}" is also an accepted answer`);
        break;
      }
      case "translate": {
        const acc = new Set(p.answers.map(norm));
        for (const e of p.commonErrors) if (acc.has(norm(e.answer))) errors.push(`${id}: common error "${e.answer}" is also an accepted answer`);
        if (scriptRe && !p.answers.some((a) => scriptRe.test(a))) errors.push(`${id}: no accepted answer in script ${course.config.script.code}`);
        break;
      }
      case "order": {
        for (const d of p.distractors) if (p.tokens.includes(d)) errors.push(`${id}: distractor "${d}" is also a token`);
        for (const alt of p.alternatives)
          if ([...alt].sort().join("|") !== [...p.tokens].sort().join("|")) errors.push(`${id}: alternative uses different tokens`);
        break;
      }
      case "match": {
        if (new Set(p.pairs.map((x) => x.left)).size !== p.pairs.length) errors.push(`${id}: duplicate left items`);
        if (new Set(p.pairs.map((x) => x.right.it)).size !== p.pairs.length) errors.push(`${id}: duplicate right items`);
        break;
      }
      case "select": {
        if (new Set(p.options.map((o) => o.normalize("NFC").trim())).size !== p.options.length) errors.push(`${id}: duplicate options`);
        if (new Set(p.answers).size !== p.answers.length) errors.push(`${id}: duplicate answers`);
        if (p.answers.some((a) => a >= p.options.length)) errors.push(`${id}: answer index out of range`);
        if (p.answers.length >= p.options.length - 1) errors.push(`${id}: a select needs at least two distractors`);
        break;
      }
      case "dictation":
      case "speak":
        break;
    }
  };
  c.exercises.forEach((e) => checkPayload(e.id, e.payload));
  c.placement.forEach((p) => checkPayload(p.id, p.payload));
  c.readings.forEach((r) => r.questions.forEach((q) => checkPayload(q.id, q.payload)));

  // Readings: glossed forms and annotated passages must really occur in the text.
  for (const r of c.readings) {
    const text = r.paragraphs.map((p) => p.text).join("\n");
    // The title is shown and glossed in the reader too.
    const lower = `${r.title}\n${text}`.toLocaleLowerCase();
    const occurs = (form: string) => new RegExp(`(^|[^\\p{L}])${escapeRe(form.toLocaleLowerCase())}($|[^\\p{L}])`, "u").test(lower);
    for (const g of r.glossary) if (!g.match.some(occurs)) errors.push(`${r.id}: glossary word "${g.term}" does not occur in the text (add the inflected form to match)`);
    for (const n of r.notes) if (!text.includes(n.anchor)) errors.push(`${r.id}: note anchor "${n.anchor}" not found verbatim in the text`);
    for (const p of r.paragraphs) {
      if (!p.translation.it.trim()) errors.push(`${r.id}: paragraph without translation`);
      if (scriptRe && !scriptRe.test(p.text)) errors.push(`${r.id}: paragraph not in script ${course.config.script.code}`);
    }
    if (r.questions.length < 3) errors.push(`${r.id}: at least 3 comprehension questions`);
  }

  // Listenings: speakers, voices, tasks that fit their kind, and claims checked against the script.
  const KIND_PAYLOAD = { gist: "choice", detail: "choice", conversation: "choice", inference: "choice", words: "select", dictation: "dictation" } as const;
  for (const l of c.listenings) {
    l.tasks.forEach((t) => checkPayload(t.id, t.payload));
    const transcript = l.lines.map((x) => x.text).join("\n");
    const lower = transcript.toLocaleLowerCase();
    const occurs = (form: string) => new RegExp(`(^|[^\\p{L}])${escapeRe(form.toLocaleLowerCase())}($|[^\\p{L}])`, "u").test(lower);
    const ids = new Set(l.speakers.map((sp) => sp.id));
    if (ids.size !== l.speakers.length) errors.push(`${l.id}: duplicate speaker ids`);
    for (const sp of l.speakers) {
      if (l.audio.kind !== "tts") continue;
      const v = (VOICES as Record<string, { language: string }>)[sp.voice];
      if (!v) errors.push(`${l.id}: speaker ${sp.id} has unknown voice "${sp.voice}" (see src/content/voices.ts)`);
      else if (v.language !== course.code) errors.push(`${l.id}: voice ${sp.voice} is not a ${course.code} voice`);
    }
    if (l.audio.kind === "tts" && l.speakers.length > 1 && new Set(l.speakers.map((sp) => sp.voice)).size !== l.speakers.length)
      errors.push(`${l.id}: two speakers share a voice: listeners could not tell them apart`);
    if (l.audio.kind === "recording" && l.audio.timings.length !== l.lines.length) errors.push(`${l.id}: recording timings must match the ${l.lines.length} lines`);
    l.lines.forEach((x, i) => {
      if (!ids.has(x.speaker)) errors.push(`${l.id}: line ${i} has unknown speaker "${x.speaker}"`);
      if (!x.translation.it.trim()) errors.push(`${l.id}: line ${i} without translation`);
      if (scriptRe && !scriptRe.test(x.text)) errors.push(`${l.id}: line ${i} not in script ${course.config.script.code}`);
    });
    for (const g of l.glossary) if (!g.match.some(occurs)) errors.push(`${l.id}: glossary word "${g.term}" is not said in the listening (add the inflected form to match)`);
    const kinds = new Set(l.tasks.map((t) => t.kind));
    if (kinds.size < 4) errors.push(`${l.id}: tasks must train at least 4 different listening skills (has ${[...kinds].join(", ")})`);
    for (const t of l.tasks) {
      if (t.skill !== "listening") errors.push(`${t.id}: listening tasks have skill "listening"`);
      if (t.payload.type !== KIND_PAYLOAD[t.kind]) errors.push(`${t.id}: a ${t.kind} task is a ${KIND_PAYLOAD[t.kind]} exercise, not ${t.payload.type}`);
      if (t.kind === "dictation") {
        const line = t.line === null ? undefined : l.lines[t.line];
        if (!line) errors.push(`${t.id}: dictation needs the index of an existing line`);
        else if (t.payload.type === "dictation" && norm(t.payload.answers[0]!) !== norm(line.text)) errors.push(`${t.id}: the first accepted answer must be the text of line ${t.line}`);
      } else if (t.line !== null) errors.push(`${t.id}: only dictations refer to a line`);
      // Word recognition: every expected word must really be said, and no distractor may be.
      if (t.payload.type === "select" && !t.payload.optionsNative) {
        const p = t.payload;
        p.options.forEach((o, i) => {
          const said = occurs(o);
          if (p.answers.includes(i) && !said) errors.push(`${t.id}: option "${o}" is marked as heard but is not in the script`);
          if (!p.answers.includes(i) && said) errors.push(`${t.id}: distractor "${o}" is actually said in the listening`);
        });
      }
    }
  }

  // Writing Lab and Speaking Studio tasks.
  const countWords = (t: string) => t.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length;
  for (const w of c.writingTasks) {
    if (w.words.min >= w.words.max) errors.push(`${w.id}: words.min must be below words.max`);
    const n = countWords(w.modelAnswer);
    if (n < w.words.min || n > Math.round(w.words.max * 1.1)) errors.push(`${w.id}: the model answer has ${n} words, outside ${w.words.min}-${w.words.max}`);
    if (w.genre === "summary" && !w.sourceText) errors.push(`${w.id}: a summary task needs the source text`);
    if (w.genre !== "sentences" && w.points.length < 2) errors.push(`${w.id}: list at least 2 content points`);
    if (w.usefulLanguage.length < 2) errors.push(`${w.id}: offer at least 2 useful phrases`);
    if (w.genre === "formal_letter" && w.register !== "formal") errors.push(`${w.id}: a formal letter has formal register`);
    if (scriptRe && !scriptRe.test(w.prompt)) errors.push(`${w.id}: prompt not in script ${course.config.script.code}`);
  }
  for (const t of c.speakingTasks) {
    const v = VOICES[t.voice as keyof typeof VOICES] as (typeof VOICES)[keyof typeof VOICES] | undefined;
    if (!v) errors.push(`${t.id}: unknown voice "${t.voice}"`);
    else if (v.language !== course.code) errors.push(`${t.id}: voice "${t.voice}" is not a ${course.code} voice`);
    if (t.kind === "read_aloud") {
      if (!t.text) errors.push(`${t.id}: read_aloud needs the text`);
      else if (/\d/.test(t.text)) errors.push(`${t.id}: write numbers in words in a text to read aloud`);
    }
    if (t.kind === "answer" && t.questions.length < 3) errors.push(`${t.id}: an answer task needs at least 3 questions`);
    if (t.kind === "roleplay" && !t.roleplay) errors.push(`${t.id}: a roleplay needs roles, goal and opening line`);
    if (["describe", "monologue", "argue"].includes(t.kind)) {
      if (t.points.length < 2) errors.push(`${t.id}: list at least 2 points to cover`);
      if (!t.modelAnswer) errors.push(`${t.id}: a ${t.kind} task needs a model answer`);
    }
    if (t.usefulLanguage.length < 2 && t.kind !== "read_aloud") errors.push(`${t.id}: offer at least 2 useful phrases`);
    if (t.speakSeconds > 300) errors.push(`${t.id}: speakSeconds is at most 300 (5 minutes per answer)`);
  }

  // Writing-system check: vocabulary must be written in the language's script.
  if (scriptRe) {
    for (const v of c.vocab) if (!scriptRe.test(v.term)) errors.push(`${v.globalId}: term "${v.term}" not in script ${course.config.script.code}`);
  }
  const terms = new Map<string, string>();
  for (const v of c.vocab) {
    const k = norm(v.term);
    const prev = terms.get(k);
    // A reading or listening glossary must not duplicate a word already in the course: it would create a second review card.
    if (prev && v.lessonId === null) errors.push(`${v.globalId}: glossary word "${v.term}" already exists as ${prev}`);
    else if (prev) warnings.push(`${v.globalId}: term "${v.term}" already introduced in ${prev}`);
    else terms.set(k, v.globalId);
  }

  // Placement coverage.
  if (course.status === "available") {
    for (const cefr of ["A1", "A2", "B1", "B2", "C1", "C2"] as const) {
      const n = c.placement.filter((p) => p.cefr === cefr).length;
      if (n < 3) errors.push(`placement: only ${n} items at ${cefr} (min 3)`);
    }
    const skills = new Set(c.placement.map((p) => p.skill));
    for (const s of ["grammar", "vocabulary", "reading", "listening"] as const)
      if (!skills.has(s)) errors.push(`placement: no ${s} items`);
    if (c.lessons.length === 0) errors.push("available course without lessons");
  }
  if (course.status !== "planned" && c.lessons.length === 0) errors.push(`${course.code}: status ${course.status} but no lessons`);

  return { errors, warnings };
}

/**
 * Checks the offline NLP analysis against the texts: every reading must have an analysis
 * computed from its current wording (same hash), and every analysed lemma that is a content
 * word should be in the lexicon. Re-run `npm run nlp:analyze` after editing a text.
 */
export function validateNlp(c: CompiledCourse, nlp: CourseNlp | null, hashOf: (r: CompiledCourse["readings"][number]) => string): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (c.readings.length === 0) return { errors, warnings };
  if (!nlp) {
    errors.push(`${c.course.code}: no NLP analysis for the readings (run npm run nlp:analyze)`);
    return { errors, warnings };
  }
  for (const r of c.readings) {
    const local = r.id.slice(`${c.course.code}.r.`.length);
    const a = nlp.texts[local];
    if (!a) errors.push(`${r.id}: no NLP analysis (run npm run nlp:analyze)`);
    else if (a.hash !== hashOf(r)) errors.push(`${r.id}: NLP analysis is out of date, the text changed (run npm run nlp:analyze)`);
    else if (a.paragraphs.length !== r.paragraphs.length) errors.push(`${r.id}: NLP analysis has ${a.paragraphs.length} paragraphs, text has ${r.paragraphs.length}`);
    else {
      const texts = [r.title, ...r.paragraphs.map((p) => p.text)];
      [a.title, ...a.paragraphs].forEach((tokens, k) => {
        const text = texts[k]!;
        const bad = tokens.find((t) => t.s < 0 || t.e > text.length || t.s >= t.e);
        if (bad) errors.push(`${r.id}: NLP token ${bad.s}-${bad.e} outside ${k === 0 ? "the title" : `paragraph ${k}`}`);
      });
      const uncertain = a.paragraphs.flat().filter((t) => t.c === 0).length;
      const total = a.paragraphs.flat().length;
      if (total && uncertain / total > 0.15) warnings.push(`${r.id}: ${Math.round((uncertain / total) * 100)}% of words have an uncertain analysis`);
    }
  }
  return { errors, warnings };
}

/**
 * Checks every listening against the audio manifest: the file must exist and have been rendered
 * from the current lines and voices, and its intelligibility check must be within the thresholds.
 * Run `npm run audio:generate` after editing a listening.
 */
export function validateListeningAudio(c: CompiledCourse, manifest: AudioManifest | null): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const code = c.course.code;
  for (const l of c.listenings) {
    const a = manifest?.audio[l.id.slice(`${code}.l.`.length)];
    if (!a) {
      errors.push(`${l.id}: no audio (run npm run audio:generate)`);
      continue;
    }
    if (a.hash !== listeningAudioHash(l)) errors.push(`${l.id}: audio is out of date, lines or voices changed (run npm run audio:generate)`);
    if (!existsSync(join(PUBLIC_DIR, a.file))) errors.push(`${l.id}: audio file ${a.file} is missing`);
    if (a.lines.length !== l.lines.length) errors.push(`${l.id}: audio has timings for ${a.lines.length} lines, the script has ${l.lines.length}`);
    if (a.lines.some(([s, e], i) => e <= s || (i > 0 && s < a.lines[i - 1]![1]))) errors.push(`${l.id}: audio line timings are not in order`);
    if (!a.check) warnings.push(`${l.id}: audio not checked with the speech recogniser`);
    else {
      if (a.check.wer > WER_MAX_LISTENING) errors.push(`${l.id}: the recogniser understood only ${Math.round((1 - a.check.wer) * 100)}% of the words: check the voices and the text`);
      for (const x of a.check.lines) if (x.wer > WER_WARN_LINE) warnings.push(`${l.id}: line ${x.line} heard as «${x.heard}» (WER ${x.wer.toFixed(2)})`);
    }
  }
  for (const t of c.speakingTasks) {
    const script = speakingAudioScript(t);
    if (!script) continue;
    const key = speakingAudioKey(t.id.slice(`${code}.s.`.length));
    const a = manifest?.audio[key];
    if (!a) {
      errors.push(`${t.id}: no audio for its prompts (run npm run audio:generate)`);
      continue;
    }
    if (a.hash !== listeningAudioHash(script)) errors.push(`${t.id}: prompt audio is out of date (run npm run audio:generate)`);
    if (!existsSync(join(PUBLIC_DIR, a.file))) errors.push(`${t.id}: audio file ${a.file} is missing`);
    if (a.lines.length !== script.lines.length) errors.push(`${t.id}: audio has timings for ${a.lines.length} lines, the script has ${script.lines.length}`);
    if (a.check && a.check.wer > WER_MAX_LISTENING) errors.push(`${t.id}: the recogniser understood only ${Math.round((1 - a.check.wer) * 100)}% of the words of the prompts`);
    if (a.check) for (const x of a.check.lines) if (x.wer > WER_WARN_LINE) warnings.push(`${t.id}: prompt ${x.line} heard as «${x.heard}» (WER ${x.wer.toFixed(2)})`);
  }
  return { errors, warnings };
}
