import path from 'path';
import fs from 'fs';
import express from 'express';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import app from './app.js';
import { startAlertScheduler, scanInstitutionalAlerts } from './notifications.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.resolve(__dirname, '../dist');

// Serve static assets if dist exists
app.use(express.static(distPath));

// Express 5 compliant fallback for Single Page Application client-side routing
// (Avoids path-to-regexp v6+ wildcard '*' crashes in Express 5)
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api')) {
    const indexPath = path.join(distPath, 'index.html');
    if (fs.existsSync(indexPath)) {
      return res.sendFile(indexPath);
    }
  }
  next();
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`[AuraAcademy] Production Server running on http://localhost:${PORT}`);
  scanInstitutionalAlerts({ force: false });
  startAlertScheduler();
});
