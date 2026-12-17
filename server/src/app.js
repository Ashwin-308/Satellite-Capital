import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { config as defaultConfig } from './config.js';
import { createDb } from './db/index.js';
import { seedStaff } from './db/seedStaff.js';
import { makeAuth } from './core/auth.js';
import { makeAudit } from './core/audit.js';
import { errorHandler } from './core/http.js';
import { policy } from './scoring/policy.js';
import { createSatelliteProvider } from './providers/satellite.js';
import { createFirebaseAuth } from './providers/firebase.js';
import { modules } from './modules/index.js';

const here = path.dirname(fileURLToPath(import.meta.url));

export async function createApp(config = defaultConfig, dependencies = {}) {
  const db = await createDb(config.databaseUrl);
  if (!config.databaseUrl) await seedStaff(db); // in-memory dev database starts empty
  const firebaseAuth = dependencies.firebaseAuth
    || (config.authProvider === 'firebase' ? createFirebaseAuth(config.firebaseProjectId) : null);
  const ctx = {
    db, config, policy,
    audit: makeAudit(db),
    auth: makeAuth({ db, config }),
    firebaseAuth,
    providers: { satellite: createSatelliteProvider() },
  };

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '200kb' }));
  app.get('/api/health', (req, res) => res.json({ ok: true }));
  for (const m of modules) app.use(`/api/${m.name}`, m.create(ctx));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

  // In production the built client is served from the same server.
  const dist = path.resolve(here, '../../client/dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get(/^\/(?!api).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.use(errorHandler);
  return { app, db, ctx };
}
