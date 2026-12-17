import { createDb } from './index.js';
import { seedStaff } from './seedStaff.js';

const db = await createDb();
await seedStaff(db);
console.log('Seeded demo staff accounts.');
await db.pool.end?.();
