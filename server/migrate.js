import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Migration runner for AuraAcademy
 * Tracks applied migrations in `schema_migrations` and applies pending migrations sequentially.
 *
 * @param {import('better-sqlite3').Database} db
 */
export function runMigrations(db) {
  // Ensure schema_migrations table exists
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const migrationsDir = path.resolve(__dirname, 'migrations');
  if (!fs.existsSync(migrationsDir)) {
    return;
  }

  // Get all .sql files in order, excluding postgres-specific schema
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql') && !f.startsWith('postgres_'))
    .sort();

  // Fetch already applied migrations
  const appliedRows = db.prepare('SELECT name FROM schema_migrations').all();
  const appliedSet = new Set(appliedRows.map((r) => r.name));

  // Ensure schema columns needed by newer migrations exist before running pending SQL files
  ensureColumnExists(db, 'students', 'bio', 'TEXT DEFAULT ""');
  ensureColumnExists(db, 'students', 'semester', "TEXT DEFAULT 'Spring 2026'");
  ensureColumnExists(db, 'students', 'section', "TEXT DEFAULT ''");
  ensureColumnExists(db, 'students', 'exam_roll_no', "TEXT DEFAULT ''");

  let newlyApplied = 0;

  for (const file of files) {
    if (appliedSet.has(file)) {
      continue;
    }

    const filePath = path.join(migrationsDir, file);
    const sqlContent = fs.readFileSync(filePath, 'utf-8');

    console.log(`[Database Migration] Applying: ${file}...`);

    const applyTx = db.transaction(() => {
      db.exec(sqlContent);
      db.prepare('INSERT INTO schema_migrations (name) VALUES (?)').run(file);
    });

    applyTx();
    newlyApplied++;
    console.log(`[Database Migration] Successfully applied: ${file}`);
  }

  // Idempotent column check for existing databases (SQLite compatibility)
  ensureColumnExists(db, 'students', 'bio', 'TEXT DEFAULT ""');
  ensureColumnExists(db, 'students', 'semester', "TEXT DEFAULT 'Spring 2026'");
  ensureColumnExists(db, 'invoices', 'due_date', 'TEXT');
  ensureColumnExists(db, 'invoices', 'payment_method', 'TEXT');
  ensureColumnExists(db, 'invoices', 'transaction_id', 'TEXT');
  ensureColumnExists(db, 'invoices', 'receipt_number', 'TEXT');

  if (newlyApplied === 0) {
    console.log('[Database Migration] Schema is up to date.');
  } else {
    console.log(`[Database Migration] Finished applying ${newlyApplied} pending migrations.`);
  }
}

function ensureColumnExists(db, table, column, definition) {
  try {
    const columns = db.prepare(`PRAGMA table_info(${table})`).all();
    const exists = columns.some((c) => c.name.toLowerCase() === column.toLowerCase());
    if (!exists) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
      console.log(`[Database Migration] Added missing column ${table}.${column}`);
    }
  } catch (err) {
    console.error(`[Database Migration] Column check error on ${table}.${column}:`, err.message);
  }
}

// Standalone execution support: node server/migrate.js
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  import('./db.js').then(({ default: db }) => {
    runMigrations(db);
    process.exit(0);
  });
}
