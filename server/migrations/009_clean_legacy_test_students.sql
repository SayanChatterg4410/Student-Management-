-- Migration 009: Remove leftover unlinked test scholar accounts so directory contains strictly the 86 3rd Sem students
DELETE FROM students WHERE id IN ('STU-2026-087', 'STU-2026-088', 'STU-2026-089');
DELETE FROM users WHERE id IN ('USR-103135', 'USR-116051', 'USR-962922');

