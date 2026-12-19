/** Validates every course: schema + pedagogical lint. Exits 1 on errors. */
import { COURSES } from "@/content/registry";
import { compileCourse } from "@/content/compile";
import { validateCourse, validateListeningAudio, validateNlp } from "@/content/validate";
import { loadAudioManifest } from "@/content/listening-audio";
import { loadCourseNlp } from "@/content/nlp";
import { readingHash } from "@/content/reading-hash";

let failed = false;
for (const def of COURSES) {
  try {
    const compiled = compileCourse(def);
    const { errors, warnings } = validateCourse(compiled);
    const nlpReport = validateNlp(compiled, loadCourseNlp(def.code), readingHash);
    errors.push(...nlpReport.errors);
    warnings.push(...nlpReport.warnings);
    const audioReport = validateListeningAudio(compiled, loadAudioManifest(def.code));
    errors.push(...audioReport.errors);
    warnings.push(...audioReport.warnings);
    const s = compiled.stats;
    console.log(`\n[${def.code}] ${def.status} v${def.contentVersion} · ${s.lessons} lessons · ${s.exercises} exercises (${s.authoredExercises} authored) · ${s.vocab} words · ${s.placementItems} placement items · ${s.readings} readings · ${s.listenings} listenings · ${s.writingTasks} writing tasks · ${s.speakingTasks} speaking tasks`);
    warnings.forEach((w) => console.log(`  ⚠ ${w}`));
    errors.forEach((e) => console.log(`  ✖ ${e}`));
    if (errors.length) failed = true;
  } catch (err) {
    failed = true;
    console.log(`\n[${def.code}] ✖ schema error`);
    console.log(err instanceof Error ? err.message.slice(0, 2000) : err);
  }
}
if (failed) {
  console.log("\nContent validation FAILED");
  process.exit(1);
}
console.log("\nContent validation passed");
