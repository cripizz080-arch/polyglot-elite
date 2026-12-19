/** Prepares the test database: migrations + published content. Learner data is wiped per file. */
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { getDb, closeDb } from "@/server/db";
import { publishCourse } from "@/server/content/publish";
import { COURSES } from "@/content/registry";

export default async function setup() {
  process.env.DATABASE_URL ??= "postgres://postgres@localhost:5432/polyglot_test";
  const db = getDb();
  await migrate(db, { migrationsFolder: "./drizzle" });
  for (const c of COURSES) await publishCourse(db, c);
  await closeDb();
}
