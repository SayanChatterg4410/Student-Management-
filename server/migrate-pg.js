import dotenv from 'dotenv';
import { runPostgresMigrations, getPostgresPool } from './postgres-adapter.js';

dotenv.config();

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('ERROR: DATABASE_URL is not set in environment or .env file.');
    console.error('Usage: DATABASE_URL=postgresql://user:pass@localhost:5432/aura_db node server/migrate-pg.js');
    process.exit(1);
  }

  try {
    console.log('[PostgreSQL Migration] Connecting to PostgreSQL database...');
    await runPostgresMigrations();
    const pool = getPostgresPool();
    await pool.end();
    console.log('[PostgreSQL Migration] Completed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('[PostgreSQL Migration Failed]:', err.message);
    process.exit(1);
  }
}

main();
