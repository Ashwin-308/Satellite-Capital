/**
 * MODULE LIST. Each module exports { name, create(ctx) } and is mounted at /api/<name>.
 * To add a feature: copy any module, export it here. ctx gives you db, auth, audit, providers, policy.
 */
import auth from './auth.js';
import meta from './meta.js';
import consents from './consents.js';
import plots from './plots.js';
import applications from './applications.js';
import tasks from './tasks.js';
import admin from './admin.js';

export const modules = [auth, meta, consents, plots, applications, tasks, admin];
