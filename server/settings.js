import db from './db.js';
import { logger } from './logger.js';
import { queryAll, withTransaction } from './postgres-adapter.js';

/**
 * Institutional System Settings Store
 */

export async function getSettings() {
  try {
    const rows = await queryAll(db, 'SELECT key, value FROM system_settings');
    const settings = {};
    for (const r of rows) {
      settings[r.key] = r.value;
    }
    // Set fallback defaults if missing
    if (!settings.attendance_warning_threshold) settings.attendance_warning_threshold = '75';
    if (!settings.institution_name) settings.institution_name = 'Aura Academy of Advanced Sciences';
    if (!settings.active_semester) settings.active_semester = 'Spring 2026';
    if (!settings.honor_roll_gpa_threshold) settings.honor_roll_gpa_threshold = '3.50';
    return settings;
  } catch (err) {
    logger.error('Failed to get system settings', { error: err.message });
    return {
      institution_name: 'Aura Academy of Advanced Sciences',
      attendance_warning_threshold: '75',
      active_semester: 'Spring 2026',
      honor_roll_gpa_threshold: '3.50'
    };
  }
}

export async function updateSettings(updates = {}) {
  try {
    const upsertSql = `
      INSERT INTO system_settings (key, value, updated_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
    `;

    await withTransaction(db, async (tx) => {
      for (const [key, value] of Object.entries(updates)) {
        if (value !== undefined && value !== null) {
          await tx.execute(upsertSql, [key, String(value)]);
        }
      }
    });

    logger.info('[Settings] Updated institutional system settings', { keys: Object.keys(updates) });
    return await getSettings();
  } catch (err) {
    logger.error('Failed to update system settings', { error: err.message });
    throw err;
  }
}
