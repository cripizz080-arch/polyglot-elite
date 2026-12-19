/** Publishes all course content (validated) into the database. Idempotent. */
import { getDb, closeDb } from "@/server/db";
import { publishCourse } from "@/server/content/publish";
import { COURSES } from "@/content/registry";
import { loadEnv } from "./env";

loadEnv();
const db = getDb();
for (const course of COURSES) {
  const r = await publishCourse(db, course);
  console.log(`${r.code.padEnd(3)} ${r.changed ? "published" : "unchanged"} · ${r.stats.lessons} lessons · ${r.stats.exercises} exercises · ${r.stats.placementItems} placement items`);
}
await closeDb();
