import jwt from 'jsonwebtoken';
import { can } from './roles.js';

export function makeAuth({ db, config }) {
  const sign = (user) => jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, { expiresIn: '7d' });

  /** Loads req.user from the Bearer token. Roles are re-read from the database on every request. */
  async function authenticate(req, res, next) {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) return res.status(401).json({ error: 'Please log in.' });
    try {
      const payload = jwt.verify(header.slice(7), config.jwtSecret);
      const { rows } = await db.query('select id, phone, name, role from users where id = $1', [payload.sub]);
      if (!rows[0]) return res.status(401).json({ error: 'Account not found.' });
      req.user = rows[0];
      next();
    } catch {
      res.status(401).json({ error: 'Your session has expired. Please log in again.' });
    }
  }

  /** Allows the request if the user's role has ANY of the listed permissions. */
  const requirePerm = (...perms) => (req, res, next) =>
    perms.some((p) => can(req.user.role, p)) ? next() : res.status(403).json({ error: 'You do not have access to this.' });

  return { sign, authenticate, requirePerm };
}
