import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * PostgreSQL Connection Pool & Dual-Engine Adapter for AuraAcademy
 * Provides horizontal scalability, dialect translation, connection pooling,
 * and unified query execution across PostgreSQL (production) and SQLite (local/test).
 */
let pool = null;

export function isPostgresEnabled() {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
}

export function getDatabaseDialect() {
  return isPostgresEnabled() ? 'postgresql' : 'sqlite';
}

export function getPostgresPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is required to initialize PostgreSQL adapter.');
    }

    pool = new Pool({
      connectionString,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      max: parseInt(process.env.PG_MAX_POOL || '20', 10),
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000
    });

    pool.on('error', (err) => {
      console.error('[PostgreSQL Pool Error]: Unexpected client error', err);
    });
  }
  return pool;
}

/**
 * Converts standard SQL `?` positional placeholders to PostgreSQL `$1, $2, ...`
 * while skipping `?` characters inside single-quoted string literals.
 */
export function convertPlaceholders(sql) {
  let paramIndex = 1;
  let out = '';
  let inSingleQuote = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      out += ch;
      if (inSingleQuote && sql[i + 1] === "'") {
        out += "'";
        i++;
      } else {
        inSingleQuote = !inSingleQuote;
      }
      continue;
    }
    if (ch === '?' && !inSingleQuote) {
      out += `$${paramIndex++}`;
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Translates common SQLite idioms into PostgreSQL-compatible SQL before parameterization.
 */
export function translateSqlForPostgres(sql) {
  let translated = sql;

  // INSERT OR IGNORE INTO table ... -> INSERT INTO table ... ON CONFLICT DO NOTHING
  if (/^\s*INSERT\s+OR\s+IGNORE\s+INTO\b/i.test(translated)) {
    translated = translated.replace(/^\s*INSERT\s+OR\s+IGNORE\s+INTO\b/i, 'INSERT INTO');
    if (!/\bON\s+CONFLICT\b/i.test(translated)) {
      translated = translated.replace(/;\s*$/, '') + ' ON CONFLICT DO NOTHING';
    }
  }

  // SQLite datetime('now', '-N hours') -> PostgreSQL NOW() - INTERVAL 'N hours'
  translated = translated.replace(
    /datetime\(\s*'now'\s*,\s*'-(\d+)\s+(hour|hours|minute|minutes|day|days)'\s*\)/gi,
    (_, n, unit) => `(NOW() - INTERVAL '${n} ${unit}')`
  );

  // SQLite datetime(col) -> (col)::timestamptz
  translated = translated.replace(/\bdatetime\(\s*([^)]+?)\s*\)/gi, '($1)::timestamptz');

  // SQLite date('now') / date(expr) -> CURRENT_DATE / NULLIF(CAST(expr AS TEXT), '')::date
  translated = translated.replace(/\bdate\(\s*'now'\s*\)/gi, 'CURRENT_DATE');
  translated = translated.replace(/\bdate\(\s*([^)]+?)\s*\)/gi, "NULLIF(CAST($1 AS TEXT), '')::date");

  return convertPlaceholders(translated);
}

/**
 * Unified PostgreSQL Query Runner
 */
export async function queryPostgres(sql, params = [], client = null) {
  const executor = client || getPostgresPool();
  const pgSql = translateSqlForPostgres(sql);
  return executor.query(pgSql, params);
}

/**
 * Unified Dual-Mode Query Helpers (PostgreSQL when DATABASE_URL is set, SQLite fallback otherwise)
 */
export async function queryAll(sqliteDb, sql, params = []) {
  if (isPostgresEnabled()) {
    const res = await queryPostgres(sql, params);
    return res.rows;
  }
  return sqliteDb.prepare(sql).all(...params);
}

export async function queryGet(sqliteDb, sql, params = []) {
  if (isPostgresEnabled()) {
    const res = await queryPostgres(sql, params);
    return res.rows[0] || null;
  }
  return sqliteDb.prepare(sql).get(...params) || null;
}

export async function executeWrite(sqliteDb, sql, params = []) {
  if (isPostgresEnabled()) {
    const res = await queryPostgres(sql, params);
    return {
      rows: res.rows || [],
      rowCount: res.rowCount || 0,
      changes: res.rowCount || 0
    };
  }
  const info = sqliteDb.prepare(sql).run(...params);
  return {
    rows: [],
    rowCount: info.changes || 0,
    changes: info.changes || 0
  };
}

/**
 * Dual-mode transaction helper supporting both async PostgreSQL clients and SQLite transactions.
 */
let sqliteTxQueue = Promise.resolve();

export async function withTransaction(sqliteDb, callback) {
  if (isPostgresEnabled()) {
    const p = getPostgresPool();
    const client = await p.connect();
    try {
      await client.query('BEGIN');
      const tx = {
        queryAll: async (sql, params = []) => (await queryPostgres(sql, params, client)).rows,
        queryGet: async (sql, params = []) => (await queryPostgres(sql, params, client)).rows[0] || null,
        execute: async (sql, params = []) => {
          const res = await queryPostgres(sql, params, client);
          return { rows: res.rows || [], rowCount: res.rowCount || 0, changes: res.rowCount || 0 };
        }
      };
      const result = await callback(tx);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  // Serialize async callbacks on the single SQLite connection so BEGIN/COMMIT stays atomic across awaits
  const run = sqliteTxQueue.then(async () => {
    sqliteDb.exec('BEGIN IMMEDIATE');
    try {
      const tx = {
        queryAll: async (sql, params = []) => sqliteDb.prepare(sql).all(...params),
        queryGet: async (sql, params = []) => sqliteDb.prepare(sql).get(...params) || null,
        execute: async (sql, params = []) => {
          const info = sqliteDb.prepare(sql).run(...params);
          return { rows: [], rowCount: info.changes || 0, changes: info.changes || 0 };
        }
      };
      const result = await callback(tx);
      sqliteDb.exec('COMMIT');
      return result;
    } catch (err) {
      try {
        sqliteDb.exec('ROLLBACK');
      } catch {
        // Ignore rollback failure if transaction was already aborted by SQLite
      }
      throw err;
    }
  });

  sqliteTxQueue = run.catch(() => {});
  return run;
}

/**
 * Checks connectivity and latency for the active database dialect.
 */
export async function checkDatabaseHealth(sqliteDb) {
  const start = process.hrtime.bigint();
  const type = getDatabaseDialect();
  try {
    if (isPostgresEnabled()) {
      await getPostgresPool().query('SELECT 1');
    } else {
      sqliteDb.prepare('SELECT 1').get();
    }
    const latencyMs = Number(process.hrtime.bigint() - start) / 1_000_000;
    return {
      type,
      status: 'connected',
      latencyMs: Number(latencyMs.toFixed(2))
    };
  } catch {
    const latencyMs = Number(process.hrtime.bigint() - start) / 1_000_000;
    return {
      type,
      status: 'disconnected',
      latencyMs: Number(latencyMs.toFixed(2))
    };
  }
}

/**
 * Run PostgreSQL Migrations from server/migrations/postgres_schema.sql
 */
export async function runPostgresMigrations() {
  const p = getPostgresPool();
  const schemaPath = path.resolve(__dirname, 'migrations/postgres_schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf-8');

  console.log('[PostgreSQL Migration] Applying enterprise schema to PostgreSQL cluster...');
  const client = await p.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
    console.log('[PostgreSQL Migration] Schema successfully migrated and indexed.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[PostgreSQL Migration Failed]:', err);
    throw err;
  } finally {
    client.release();
  }
}
