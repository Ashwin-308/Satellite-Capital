import { Router } from 'express';
import { wrap, HttpError } from '../core/http.js';
import { can } from '../core/roles.js';

const SELECT = `select t.*, u.name as farmer_name, p.name as plot_name, p.crop, p.area_ha, p.polygon, p.crs
  from verification_tasks t join applications a on a.id = t.application_id
  join users u on u.id = a.user_id join plots p on p.id = a.plot_id`;

const present = (t) => ({
  id: t.id,
  applicationId: t.application_id,
  status: t.status,
  assignedTo: t.assigned_to,
  resultNote: t.result_note,
  createdAt: t.created_at,
  farmerName: t.farmer_name,
  plot: { name: t.plot_name, crop: t.crop, areaHa: Number(t.area_ha), polygon: t.polygon, crs: t.crs },
});

/** Field verification tasks. Created when an application needs a physical check. */
export default {
  name: 'tasks',
  create({ db, auth, audit }) {
    const r = Router();
    r.use(auth.authenticate, auth.requirePerm('task:read', 'task:work'));

    r.get('/', wrap(async (req, res) => {
      // Agents see open tasks plus their own. Lenders and admins see all.
      const mine = can(req.user.role, 'task:work') && !can(req.user.role, 'application:read:all');
      const sql = mine ? `${SELECT} where t.status = 'open' or t.assigned_to = $1 order by t.id desc` : `${SELECT} order by t.id desc`;
      res.json((await db.query(sql, mine ? [req.user.id] : [])).rows.map(present));
    }));

    r.post('/:id/claim', auth.requirePerm('task:work'), wrap(async (req, res) => {
      const { rows } = await db.query("update verification_tasks set assigned_to = $1, status = 'claimed' where id = $2 and status = 'open' returning id", [req.user.id, Number(req.params.id)]);
      if (!rows.length) throw new HttpError(409, 'This task has already been taken.');
      await audit(req.user.id, 'task.claim', 'task', rows[0].id);
      res.json({ ok: true });
    }));

    r.post('/:id/complete', auth.requirePerm('task:work'), wrap(async (req, res) => {
      const { verified, note = '' } = req.body;
      const task = (await db.query('select * from verification_tasks where id = $1', [Number(req.params.id)])).rows[0];
      if (!task || task.assigned_to !== req.user.id || task.status !== 'claimed') throw new HttpError(409, 'You can only complete a task you have claimed.');
      if (typeof verified !== 'boolean') throw new HttpError(400, 'Say whether the plot was verified.');
      if (!note.trim()) throw new HttpError(400, 'Add a short note about what you found.');
      await db.query("update verification_tasks set status = 'done', result_note = $1, completed_at = now() where id = $2", [note.trim(), task.id]);
      const status = verified ? 'pending' : 'rejected';
      const text = `${verified ? 'Field check passed' : 'Field check failed'}: ${note.trim()}`;
      await db.query('update applications set status = $1, decision_note = $2, updated_at = now() where id = $3', [status, text, task.application_id]);
      await audit(req.user.id, 'task.complete', 'task', task.id, { verified, applicationId: task.application_id });
      res.json({ ok: true, applicationStatus: status });
    }));
    return r;
  },
};
