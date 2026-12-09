import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

function createDb() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL must be configured before accessing the database.');
  }

  return drizzle(neon(databaseUrl), { schema });
}

let database: ReturnType<typeof createDb> | undefined;

/** Lazily creates the Neon client so static builds do not require database access. */
export function getDb() {
  database ??= createDb();
  return database;
}
