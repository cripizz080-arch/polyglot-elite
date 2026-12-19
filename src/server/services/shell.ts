/** Data needed by every signed-in page: the user, their courses and the active one. */
import "server-only";
import { redirect } from "next/navigation";
import { getDb } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { listEnrollments } from "./learning";

export async function loadShell() {
  const user = await requireUser();
  const courses = await listEnrollments(getDb(), user.id);
  const active = courses.find((c) => c.language.code === user.activeLanguage) ?? courses[0] ?? null;
  return { user, courses, active };
}

/** For pages that only make sense inside a course: sends learners without one to course selection. */
export async function requireActiveCourse() {
  const shell = await loadShell();
  if (!shell.active) redirect("/languages");
  return { ...shell, active: shell.active };
}
