/**
 * Standalone entry point for the Cadence Express backend.
 * Run directly with: node server/index.js
 */

import 'dotenv/config';
import { createApiApp } from './app.js';
import { PORT } from './config.js';
import { getDatabaseMode } from './db/supabaseClient.js';

async function start() {
  const app = createApiApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cadence API listening on http://localhost:${PORT} (storage: ${getDatabaseMode()})`);
  });
}

start().catch((err) => {
  console.error('Failed to start Cadence server:', err);
  process.exit(1);
});
