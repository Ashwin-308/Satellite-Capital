import { Router } from 'express';
import { wrap, HttpError } from '../core/http.js';
import { CONSENT_PURPOSES } from '../core/consent.js';

export default {
  name: 'consents',
  create({ db, auth, audit }) {
    const r = Router();
    r.use(auth.authenticate, auth.requirePerm('consent:own'));

    r.get('/', wrap(async (req, res) => {
      const { rows } = await db.query('select purpose, created_at from consents where user_id = $1', [req.user.id]);
      res.json(rows);
    }));

    r.put('/', wrap(async (req, res) => {
      const purposes = req.body.purposes;
      if (!Array.isArray(purposes) || purposes.some((p) => !CONSENT_PURPOSES[p])) throw new HttpError(400, 'Unknown consent purpose.');
      for (const p of purposes) {
        const has = await db.query('select 1 from consents where user_id = $1 and purpose = $2', [req.user.id, p]);
        if (!has.rows.length) await db.query('insert into consents (user_id, purpose) values ($1, $2)', [req.user.id, p]);
      }
      await audit(req.user.id, 'consent.grant', 'user', req.user.id, { purposes });
      res.json({ ok: true });
    }));

    r.delete('/:purpose', wrap(async (req, res) => {
      await db.query('delete from consents where user_id = $1 and purpose = $2', [req.user.id, req.params.purpose]);
      await audit(req.user.id, 'consent.withdraw', 'user', req.user.id, { purpose: req.params.purpose });
      res.json({ ok: true });
    }));
    return r;
  },
};
