import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../config.js';

const here = path.dirname(fileURLToPath(import.meta.url));

/** Returns { query(text, params) } backed by real Postgres (DATABASE_URL) or pg-mem. */
export async function createDb(databaseUrl = config.databaseUrl) {
  let pool;
  if (databaseUrl) {
    const pg = await import('pg');
    pool = new pg.default.Pool({ connectionString: databaseUrl });
  } else {
    const { newDb } = await import('pg-mem');
    const { Pool } = newDb().adapters.createPg();
    pool = new Pool();
  }
  const db = { query: (text, params) => pool.query(text, params), pool, supportsPostgis: Boolean(databaseUrl) };
  await migrate(db);
  return db;
}

/** Runs every .sql file in ./migrations once, in filename order. */
export async function migrate(db) {
  await db.query('create table if not exists schema_migrations (name text primary key)');
  const dir = path.join(here, 'migrations');
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    if (file.endsWith('.postgis.sql') && !db.supportsPostgis) continue;
    const done = await db.query('select 1 from schema_migrations where name = $1', [file]);
    if (done.rows.length) continue;
    const statements = fs.readFileSync(path.join(dir, file), 'utf8').split(/;\s*\n/).map((s) => s.trim()).filter(Boolean);
    for (const sql of statements) await db.query(sql);
    await db.query('insert into schema_migrations (name) values ($1)', [file]);
  }
}
