import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, '..', 'data', 'aura.db');
const BACKUPS_DIR = path.join(__dirname, '..', 'backups');

export async function createDatabaseBackup() {
  if (!fs.existsSync(BACKUPS_DIR)) {
    fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  }

  if (!fs.existsSync(DB_PATH)) {
    throw new Error(`Source database not found at ${DB_PATH}`);
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const tempBackupPath = path.join(BACKUPS_DIR, `aura_backup_${timestamp}.db`);
  const finalGzipPath = `${tempBackupPath}.gz`;

  console.log(`[Backup] Initiating online atomic snapshot of ${DB_PATH}...`);

  const db = new Database(DB_PATH);
  
  // Use better-sqlite3's online backup API (safe with WAL concurrency)
  await db.backup(tempBackupPath, {
    progress({ totalPages, remainingPages }) {
      if (totalPages > 0) {
        const percent = (((totalPages - remainingPages) / totalPages) * 100).toFixed(0);
        process.stdout.write(`\r[Backup] Progress: ${percent}%`);
      }
    }
  });
  console.log('\n[Backup] Snapshot captured. Compressing with gzip...');
  db.close();

  // Compress snapshot with gzip
  const sourceStream = fs.createReadStream(tempBackupPath);
  const gzipStream = zlib.createGzip({ level: 9 });
  const destStream = fs.createWriteStream(finalGzipPath);

  await new Promise((resolve, reject) => {
    sourceStream
      .pipe(gzipStream)
      .pipe(destStream)
      .on('finish', resolve)
      .on('error', reject);
  });

  // Clean up uncompressed snapshot
  fs.unlinkSync(tempBackupPath);

  const stats = fs.statSync(finalGzipPath);
  const sizeMb = (stats.size / 1024 / 1024).toFixed(3);
  console.log(`[Backup] Backup completed successfully: ${path.basename(finalGzipPath)} (${sizeMb} MB)`);

  // Enforce retention policy: keep last 10 backups
  cleanOldBackups(10);

  return finalGzipPath;
}

function cleanOldBackups(maxKeep = 10) {
  try {
    const files = fs.readdirSync(BACKUPS_DIR)
      .filter(f => f.startsWith('aura_backup_') && f.endsWith('.db.gz'))
      .map(f => ({
        name: f,
        path: path.join(BACKUPS_DIR, f),
        time: fs.statSync(path.join(BACKUPS_DIR, f)).mtimeMs
      }))
      .sort((a, b) => b.time - a.time);

    if (files.length > maxKeep) {
      const toDelete = files.slice(maxKeep);
      for (const item of toDelete) {
        fs.unlinkSync(item.path);
        console.log(`[Backup Retention] Purged old archive: ${item.name}`);
      }
    }
  } catch (err) {
    console.error('[Backup Retention Error]:', err.message);
  }
}

// Allow direct CLI invocation
if (process.argv[1] === __filename) {
  createDatabaseBackup()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Backup Failed]:', err);
      process.exit(1);
    });
}
