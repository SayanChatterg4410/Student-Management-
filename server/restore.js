import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, '..', 'data', 'aura.db');
const BACKUPS_DIR = path.join(__dirname, '..', 'backups');

export async function restoreDatabase(targetBackupFile) {
  let backupGzPath = targetBackupFile;

  if (!backupGzPath) {
    // Pick the most recent backup by default
    const files = fs.readdirSync(BACKUPS_DIR)
      .filter(f => f.startsWith('aura_backup_') && f.endsWith('.db.gz'))
      .map(f => ({
        name: f,
        path: path.join(BACKUPS_DIR, f),
        time: fs.statSync(path.join(BACKUPS_DIR, f)).mtimeMs
      }))
      .sort((a, b) => b.time - a.time);

    if (files.length === 0) {
      throw new Error(`No backups found in ${BACKUPS_DIR}`);
    }

    backupGzPath = files[0].path;
  }

  console.log(`[Restore] Target backup archive: ${backupGzPath}`);

  // Create temporary decompressed file
  const tempRestorePath = `${DB_PATH}.restore_temp`;
  const sourceStream = fs.createReadStream(backupGzPath);
  const gunzipStream = zlib.createGunzip();
  const destStream = fs.createWriteStream(tempRestorePath);

  await new Promise((resolve, reject) => {
    sourceStream
      .pipe(gunzipStream)
      .pipe(destStream)
      .on('finish', resolve)
      .on('error', reject);
  });

  // Verify integrity of decompressed database
  const testDb = new Database(tempRestorePath, { readonly: true });
  const check = testDb.pragma('integrity_check');
  testDb.close();

  if (!check || check[0]?.integrity_check !== 'ok') {
    fs.unlinkSync(tempRestorePath);
    throw new Error('Integrity check failed on restored database file.');
  }

  // Atomically replace target database
  fs.copyFileSync(tempRestorePath, DB_PATH);
  fs.unlinkSync(tempRestorePath);

  console.log(`[Restore] Successfully restored database to ${DB_PATH} (Integrity: OK)`);
}

// Allow direct CLI invocation
if (process.argv[1] === __filename) {
  const fileArg = process.argv[2];
  restoreDatabase(fileArg)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Restore Failed]:', err);
      process.exit(1);
    });
}
