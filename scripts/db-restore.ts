/**
 * Database restore: `npm run db:restore -- <backup.dump> [--yes]`.
 *
 * Replaces the contents of the database in DATABASE_URL with the archive
 * (objects in the archive are dropped and recreated). Without --yes it only
 * prints what it would do, because a restore overwrites current data.
 * Take a fresh backup first (`npm run db:backup`). See docs/OPERATIONS.md.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { loadEnv } from "./env";

loadEnv();

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const confirmed = args.includes("--yes");
const url = process.env.DATABASE_URL;

if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}
if (!file || !existsSync(file)) {
  console.error("Usage: npm run db:restore -- <backup.dump> [--yes]");
  process.exit(1);
}

const list = spawnSync("pg_restore", ["--list", file], { encoding: "utf8" });
if (list.status !== 0) {
  console.error(`Not a valid pg_dump archive: ${file}`);
  process.exit(1);
}
const tables = list.stdout.split("\n").filter((l) => l.includes("TABLE DATA")).length;
const target = new URL(url);
const where = `${target.hostname}${target.port ? `:${target.port}` : ""}${target.pathname}`;

if (!confirmed) {
  console.log(`Would restore ${file} (${tables} tables) into ${where}, replacing its current data.`);
  console.log("Run again with --yes to do it.");
  process.exit(0);
}

const run = spawnSync(
  "pg_restore",
  ["--clean", "--if-exists", "--no-owner", "--no-privileges", "--single-transaction", `--dbname=${url}`, file],
  { stdio: ["ignore", "inherit", "inherit"] },
);
if (run.error || run.status !== 0) {
  console.error(run.error ? `pg_restore could not start: ${run.error.message}` : `pg_restore failed (exit ${run.status}); nothing was changed.`);
  process.exit(1);
}
console.log(`Restored ${file} (${tables} tables) into ${where}.`);
