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
  await placeSample(`http://localhost:${port}`, u.rows[0].id);
  console.log('sample loaded');
});
/**
 * Put the invented sites on the map at their town's centre (approximate, no
 * lookup), through site.place like the app. Two are left unplaced, so the
 * preview shows "Not placed yet".
 */
const TOWNS = {
  'Whangārei': [-35.725, 174.323, 'Northland'], Auckland: [-36.86, 174.77, 'Auckland'], Manukau: [-36.99, 174.88, 'Auckland'],
  Hamilton: [-37.787, 175.279, 'Waikato'], Tauranga: [-37.687, 176.165, 'Bay of Plenty'], Rotorua: [-38.137, 176.251, 'Bay of Plenty'],
  'New Plymouth': [-39.057, 174.075, 'Taranaki'], Napier: [-39.49, 176.912, "Hawke's Bay"], 'Palmerston North': [-40.356, 175.611, 'Manawatū-Whanganui'],
  Wellington: [-41.286, 174.776, 'Wellington'], 'Lower Hutt': [-41.209, 174.908, 'Wellington'], Nelson: [-41.271, 173.284, 'Nelson'],
  Blenheim: [-41.514, 173.954, 'Marlborough'], Christchurch: [-43.532, 172.637, 'Canterbury'], Ashburton: [-43.905, 171.745, 'Canterbury'],
  Timaru: [-44.396, 171.255, 'Canterbury'], Dunedin: [-45.879, 170.503, 'Otago'], Queenstown: [-45.031, 168.663, 'Otago'],
  Invercargill: [-46.413, 168.354, 'Southland'], Gisborne: [-38.662, 178.018, 'Gisborne'],
};
async function placeSample(base, userId) {
  const headers = { 'content-type': 'application/json', 'x-device-id': 'sample-seed', 'x-user-id': String(userId) };
  const { places } = await (await fetch(`${base}/api/places`, { headers })).json();
  const events = [];
  for (const [i, p] of places.entries()) {
    if (i === 3 || i === 9) continue;
    const town = Object.keys(TOWNS).find((t) => p.address.endsWith(t));
    if (!town) continue;
    const [lat, lon, region] = TOWNS[town];
    events.push({ id: crypto.randomUUID(), type: 'site.place', occurredAt: new Date().toISOString(),
      payload: { siteId: p.siteId, lat: lat + (i % 3) * 0.004, lon: lon + (i % 2) * 0.004, region, source: 'hand' } });
  }
  const r = await (await fetch(`${base}/api/sync`, { method: 'POST', headers, body: JSON.stringify({ deviceId: 'sample-seed', events }) })).json();
  console.log(`placed ${r.applied?.length ?? 0} sample sites`);
}

for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => server.close(() => db.close().then(() => process.exit(0))));
