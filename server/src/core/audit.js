/** Append-only record of who did what. Call it from every state-changing action. */
export function makeAudit(db) {
  return (actorId, action, entity, entityId, details = {}) =>
    db.query('insert into audit_log (actor_id, action, entity, entity_id, details) values ($1, $2, $3, $4, $5)', [
      actorId ?? null, action, entity, entityId ?? null, JSON.stringify(details),
    ]);
}
