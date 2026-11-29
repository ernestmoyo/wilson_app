#!/usr/bin/env node
/**
 * Local preview of the Overview with invented sample data (docs/20261129-landing, B1, B7).
 *
 *   node scripts/preview-sample.mjs <web-build-dir>
 *
 * In-process PGlite only (refuses when a database URL is set). Serves the web
 * build you pass, which should be built OUTSIDE apps/server/public, so a
 * preview bundle can never ship with a deploy.
 */
import { existsSync } from 'fs';
import { join, resolve } from 'path';
import express from 'express';

import { connect, migrate, seedDefaults } from '../src/db.mjs';
import { buildApp } from '../src/app.mjs';
import { assertLocalOnly, seedSample } from './sample-data.mjs';

assertLocalOnly();
const webDir = process.argv[2] ? resolve(process.argv[2]) : null;
const port = Number(process.env.PORT ?? 8124);

const db = await connect({ url: null });
await migrate(db);
await seedDefaults(db);
const app = buildApp(db, {});
if (webDir && existsSync(webDir)) {
  app.use(express.static(webDir, { index: 'index.html' }));
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(join(webDir, 'index.html')));
}
const server = app.listen(port, async () => {
  const u = await db.query(`SELECT id FROM app_user WHERE role = 'certifier' ORDER BY id LIMIT 1`);
  console.log(`sample preview on http://localhost:${port} (PGlite, invented data)`);
  await seedSample(`http://localhost:${port}`, u.rows[0].id, { log: console.log });
  console.log('sample loaded');
});
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => server.close(() => db.close().then(() => process.exit(0))));
