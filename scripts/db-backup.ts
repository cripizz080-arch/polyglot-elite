/**
 * Database backup: `npm run db:backup`.
 *
 * Writes a pg_dump archive (custom format: compressed, restorable table by table)
 * of the database in DATABASE_URL to BACKUP_DIR (default `backups/`, ignored by git),
 * then keeps only the newest BACKUP_KEEP archives (default 14).
 *
 * Needs the PostgreSQL client tools (pg_dump) of the same major version as the server.
 * Restore with `npm run db:restore -- <file>`. See docs/OPERATIONS.md.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { join, resolve } from "node:path";
import { loadEnv } from "./env";

loadEnv();

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const dir = resolve(process.env.BACKUP_DIR ?? "backups");
const keep = Math.max(1, Number(process.env.BACKUP_KEEP ?? 14) || 14);
mkdirSync(dir, { recursive: true });

const dbName = new URL(url).pathname.replace(/^\//, "") || "db";
const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const file = join(dir, `${dbName}-${stamp}.dump`);

const run = spawnSync("pg_dump", ["--format=custom", "--no-owner", "--no-privileges", `--file=${file}`, url], {
  stdio: ["ignore", "inherit", "inherit"],
});
if (run.error || run.status !== 0) {
  console.error(run.error ? `pg_dump could not start: ${run.error.message}` : `pg_dump failed (exit ${run.status}).`);
  process.exit(1);
}

// Integrity check: the archive must list its contents.
const check = spawnSync("pg_restore", ["--list", file], { encoding: "utf8" });
if (check.status !== 0 || !check.stdout.includes("TABLE DATA")) {
  console.error(`Backup written but it does not read back as a valid archive: ${file}`);
  process.exit(1);
}

const archives = readdirSync(dir)
  .filter((f) => f.startsWith(`${dbName}-`) && f.endsWith(".dump"))
  .sort()
  .reverse();
for (const old of archives.slice(keep)) unlinkSync(join(dir, old));

const kb = Math.round(statSync(file).size / 1024);
console.log(`Backup written: ${file} (${kb} KB). Kept ${Math.min(archives.length, keep)} of ${archives.length}.`);
