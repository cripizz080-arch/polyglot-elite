/**
 * Listening Lab against the real test database: the player payload hides the text, revealing
 * the transcript makes later answers "assisted" (not counted in the learner model), plays are
 * recorded, and a complete round stores the first-listening score by kind.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { closeDb } from "@/server/db";
import { enroll } from "@/server/services/learning";
import { checkListeningAnswer, getListening, listeningAnalysis, listListenings, recordPlay, revealTranscript } from "@/server/services/listening";
import { db, newUser, resetLearnerData, s, solve, wrong } from "./helpers";

beforeAll(resetLearnerData);
afterAll(closeDb);

const ID = "es.l.estacion-de-autobuses";

async function tasksOf(id: string) {
  const row = await db().query.listenings.findFirst({ where: eq(s.listenings.id, id) });
  return row!.tasks;
}

describe("listening lab", () => {
  it("requires enrollment", async () => {
    const user = await newUser();
    await expect(getListening(db(), user, ID)).rejects.toMatchObject({ code: "forbidden" });
  });

  it("lists every level and sends no text before the learner asks", async () => {
    const user = await newUser();
    await enroll(db(), user, "es");
    const list = await listListenings(db(), user, "es");
    expect(new Set(list.listenings.map((l) => l.cefr))).toEqual(new Set(["A1", "A2", "B1", "B2", "C1", "C2"]));

    const data = await getListening(db(), user, ID);
    expect(data.media.file).toMatch(/^\/audio\/es\/.+\.mp3$/);
    expect(data.media.segments.length).toBeGreaterThan(3);
    const json = JSON.stringify(data);
    const row = await db().query.listenings.findFirst({ where: eq(s.listenings.id, ID) });
    // Neither the script nor the solutions reach the player.
    for (const line of row!.lines) expect(json).not.toContain(line.text);
    expect(json).not.toMatch(/"answers?"/);
    expect(json).not.toMatch(/explanation/);
    const dict = data.tasks.find((t) => t.kind === "dictation")!;
    expect(dict.view).toMatchObject({ type: "dictation", audio: "", clip: { src: data.media.file } });
  });

  it("counts unaided first answers, then treats answers after the transcript as assisted", async () => {
    const user = await newUser();
    await enroll(db(), user, "es");
    const tasks = await tasksOf(ID);
    const data = await getListening(db(), user, ID);
    const view = (id: string) => data.tasks.find((t) => t.id === id)!.view;

    await recordPlay(db(), user, ID, 1);
    await recordPlay(db(), user, ID, 0.75);
    const [t1, t2, ...rest] = tasks;

    const first = await checkListeningAnswer(db(), user, { listeningId: ID, taskId: t1!.id, answer: wrong(t1!.payload), responseMs: 4000 });
    expect(first).toMatchObject({ firstTry: true, counted: true, xp: 0 });
    expect(first.explanation).toBeTruthy();
    const second = await checkListeningAnswer(db(), user, { listeningId: ID, taskId: t2!.id, answer: solve(t2!.payload, view(t2!.id)) });
    expect(second).toMatchObject({ verdict: "correct", counted: true, xp: 6 });

    const transcript = await revealTranscript(db(), user, ID);
    expect(transcript.lines[0]!.text).toBeTruthy();
    expect(transcript.lines[0]!.translation).toBeTruthy();

    let last;
    for (const t of rest) {
      last = await checkListeningAnswer(db(), user, { listeningId: ID, taskId: t.id, answer: solve(t.payload, view(t.id)) });
      expect(last).toMatchObject({ firstTry: true, counted: false, xp: 0 });
    }
    const n = tasks.length;
    // The first task was never retried, so the best round is the first one too.
    expect(last!.completion).toMatchObject({ unaided: false });
    expect(last!.completion!.firstScore).toBeCloseTo((n - 1) / n, 5);
    expect(last!.completion!.bestScore).toBeCloseTo((n - 1) / n, 5);
    expect(Object.keys(last!.completion!.byKind).length).toBeGreaterThanOrEqual(4);

    const progress = await db().query.listeningProgress.findFirst({ where: and(eq(s.listeningProgress.userId, user.id), eq(s.listeningProgress.listeningId, ID)) });
    expect(progress).toMatchObject({ plays: 2, minRate: 0.75, unaided: false });
    expect(progress!.transcriptAt).not.toBeNull();

    // Only the two unaided answers reached the learner model.
    const [skill] = await db().select().from(s.skillScores).where(and(eq(s.skillScores.userId, user.id), eq(s.skillScores.languageCode, "es"), eq(s.skillScores.skill, "listening")));
    expect(skill!.evidence).toBe(2);

    const list = await listListenings(db(), user, "es");
    expect(list.listenings.find((l) => l.id === ID)).toMatchObject({ done: true, unaided: false });
    const analysis = await listeningAnalysis(db(), user, "es");
    expect(analysis.answered).toBe(n);
  });

  it("rejects a task from another listening", async () => {
    const user = await newUser();
    await enroll(db(), user, "es");
    const other = (await tasksOf("es.l.mensaje-de-lucia"))[0]!;
    await expect(checkListeningAnswer(db(), user, { listeningId: ID, taskId: other.id, answer: { index: 0 } })).rejects.toMatchObject({ code: "invalid" });
  });
});
