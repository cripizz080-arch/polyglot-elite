/** Prepares the test database: migrations + published content. Learner data is wiped per file. */
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { getDb, closeDb } from "@/server/db";
import { publishCourse } from "@/server/content/publish";
import { COURSES } from "@/content/registry";

export default async function setup() {
  // Global setup runs in the main process, where vitest's `test.env` does not apply: point it at
  // the test database explicitly, never at DATABASE_URL (the development database).
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://postgres@localhost:5432/polyglot_test";
  const db = getDb();
  await migrate(db, { migrationsFolder: "./drizzle" });
  for (const c of COURSES) await publishCourse(db, c);
  await closeDb();
}
