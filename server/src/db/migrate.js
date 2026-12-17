import { createDb } from './index.js';
const db = await createDb();
console.log('Migrations are up to date.');
await db.pool.end?.();
