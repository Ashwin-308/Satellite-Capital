/** Demo staff accounts. Replace with real accounts (created by an admin) before going live. */
export const DEMO_STAFF = [
  { phone: '9000000001', name: 'Anita (Lender)', role: 'lender' },
  { phone: '9000000002', name: 'Suresh (Field agent)', role: 'agent' },
  { phone: '9000000003', name: 'Priya (Admin)', role: 'admin' },
];

export async function seedStaff(db) {
  for (const u of DEMO_STAFF) {
    const found = await db.query('select id from users where phone = $1', [u.phone]);
    if (!found.rows.length) {
      await db.query('insert into users (phone, name, role) values ($1, $2, $3)', [u.phone, u.name, u.role]);
    }
  }
}
