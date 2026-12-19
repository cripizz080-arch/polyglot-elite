import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type DB = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __polyglotPool?: Pool; __polyglotDb?: DB };

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and configure PostgreSQL.");
  return new Pool({ connectionString, max: 10 });
}

/** Lazily-created singleton (survives Next.js hot reloads in development). */
export function getDb(): DB {
  if (!globalForDb.__polyglotDb) {
    globalForDb.__polyglotPool ??= createPool();
    globalForDb.__polyglotDb = drizzle(globalForDb.__polyglotPool, { schema });
  }
  return globalForDb.__polyglotDb;
}

export async function closeDb(): Promise<void> {
  await globalForDb.__polyglotPool?.end();
  globalForDb.__polyglotPool = undefined;
  globalForDb.__polyglotDb = undefined;
}

export { schema };
