export const CONSENT_PURPOSES = {
  satellite: 'Use satellite images of my plot to assess my crop',
  bank_data: 'Use my income and bank information for this loan assessment',
};

export async function missingConsents(db, userId, required) {
  const { rows } = await db.query('select purpose from consents where user_id = $1', [userId]);
  const have = new Set(rows.map((r) => r.purpose));
  return required.filter((p) => !have.has(p));
}
