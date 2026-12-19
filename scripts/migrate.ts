/** Applies SQL migrations from ./drizzle to DATABASE_URL. */
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { getDb, closeDb } from "@/server/db";
import { loadEnv } from "./env";

loadEnv();
await migrate(getDb(), { migrationsFolder: "./drizzle" });
console.log("Migrations applied to", process.env.DATABASE_URL?.replace(/:[^:@/]+@/, ":***@"));
await closeDb();
