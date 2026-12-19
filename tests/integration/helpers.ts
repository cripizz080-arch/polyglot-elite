import { sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import * as s from "@/server/db/schema";
import type { ExercisePayload } from "@/content/types";
import type { PublicExercise } from "@/server/engine/public-view";
import { registerUser } from "@/server/services/auth";

export const db = () => getDb();

/**
 * Removes every learner and their data. DELETE (not TRUNCATE … CASCADE): TRUNCATE would empty
 * whole tables that reference users, including vocab_items, which also holds the course vocabulary
 * next to learners' personal words. Row-level ON DELETE CASCADE removes only learner rows.
 */
export async function resetLearnerData() {
  await getDb().execute(sql`delete from users`);
  await getDb().execute(sql`truncate table auth_throttle restart identity`);
}

let n = 0;
export async function newUser(name = "Test") {
  n++;
  return registerUser(getDb(), { email: `user${n}-${Date.now()}@example.com`, password: "password123", displayName: name });
}

/** Builds the correct answer for an exercise, expressed with the public view's ids. */
export function solve(payload: ExercisePayload, view: PublicExercise): unknown {
  switch (payload.type) {
    case "choice":
      return { index: payload.answer };
    case "select":
      return { indices: payload.answers };
    case "cloze":
    case "translate":
    case "dictation":
      return { text: payload.answers[0] };
    case "order":
      return { tokens: payload.tokens };
    case "match": {
      if (view.type !== "match") throw new Error("view mismatch");
      return { pairs: payload.pairs.map((p, l) => [l, view.right.find((r) => r.text === p.right.it)!.id]) };
    }
    case "speak":
      return { transcript: payload.text, confidence: 0.9 };
  }
}

/** A plausible wrong answer. */
export function wrong(payload: ExercisePayload): unknown {
  switch (payload.type) {
    case "choice":
      return { index: (payload.answer + 1) % payload.options.length };
    case "select":
      return { indices: payload.options.map((_, i) => i).filter((i) => !payload.answers.includes(i)) };
    case "order":
      return { tokens: [...payload.tokens].reverse() };
    case "match":
      return { pairs: payload.pairs.map((_, l) => [l, (l + 1) % payload.pairs.length]) };
    case "speak":
      return { transcript: "zzz qqq" };
    default:
      return { text: "zzzz qqqq" };
  }
}

export async function payloadOf(id: string) {
  const ex = await getDb().query.exercises.findFirst({ where: (e, { eq }) => eq(e.id, id) });
  if (!ex) throw new Error(`exercise ${id} not found`);
  return ex.payload;
}

export { s };
