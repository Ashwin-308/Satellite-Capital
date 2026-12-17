import { Router } from 'express';
import { wrap, HttpError } from '../core/http.js';
import { ROLES } from '../core/roles.js';

export default {
  name: 'admin',
  create({ db, auth, audit }) {
    const r = Router();
    r.use(auth.authenticate);

    r.get('/users', auth.requirePerm('user:manage'), wrap(async (req, res) => {
      const { rows } = await db.query('select id, phone, name, role, created_at from users order by id');
      res.json(rows);
    }));

    // Staff accounts (lenders, agents, admins) are created here, never by self-signup.
    r.post('/users', auth.requirePerm('user:manage'), wrap(async (req, res) => {
      const { phone, name, role } = req.body;
      if (!/^\d{10}$/.test(phone || '')) throw new HttpError(400, 'Enter a 10-digit mobile number.');
      if (!name || !name.trim()) throw new HttpError(400, 'Enter a name.');
      if (!ROLES[role]) throw new HttpError(400, 'Choose a valid role.');
      const exists = await db.query('select 1 from users where phone = $1', [phone]);
      if (exists.rows.length) throw new HttpError(409, 'A user with this number already exists.');
      const { rows } = await db.query('insert into users (phone, name, role) values ($1, $2, $3) returning id, phone, name, role', [phone, name.trim(), role]);
      await audit(req.user.id, 'user.create', 'user', rows[0].id, { role });
      res.status(201).json(rows[0]);
    }));

    r.get('/audit', auth.requirePerm('audit:read'), wrap(async (req, res) => {
      const { rows } = await db.query('select a.id, a.action, a.entity, a.entity_id, a.details, a.created_at, u.name as actor from audit_log a left join users u on u.id = a.actor_id order by a.id desc limit 200');
      res.json(rows);
    }));
    return r;
  },
};
