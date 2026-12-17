import { Router } from 'express';
import { wrap, HttpError } from '../core/http.js';
import { can } from '../core/roles.js';
import { missingConsents } from '../core/consent.js';
import { analyse } from '../scoring/engine.js';

const SELECT = `select a.*, u.name as farmer_name, p.name as plot_name, p.crop, p.area_ha, p.polygon, p.crs
  from applications a join users u on u.id = a.user_id join plots p on p.id = a.plot_id`;

const present = (a) => ({
  id: a.id,
  status: a.status,
  decisionNote: a.decision_note,
  createdAt: a.created_at,
  inflow: Number(a.inflow),
  emi: Number(a.emi),
  analysis: a.analysis,
  farmer: { name: a.farmer_name },
  plot: { id: a.plot_id, name: a.plot_name, crop: a.crop, areaHa: Number(a.area_ha), polygon: a.polygon, crs: a.crs },
});

export default {
  name: 'applications',
  create({ db, auth, audit, providers, policy }) {
    const r = Router();
    r.use(auth.authenticate);

    // Farmer: apply for a loan on one of their plots.
    r.post('/', auth.requirePerm('application:create'), wrap(async (req, res) => {
      const plotId = Number(req.body.plotId);
      const inflow = Number(req.body.inflow);
      const emi = Number(req.body.emi);
      if (!Number.isFinite(inflow) || inflow < 0 || !Number.isFinite(emi) || emi < 0) throw new HttpError(400, 'Enter your monthly income and existing loan payments as numbers.');
      const plot = (await db.query('select * from plots where id = $1 and user_id = $2', [plotId, req.user.id])).rows[0];
      if (!plot) throw new HttpError(404, 'Plot not found.');
      const missing = await missingConsents(db, req.user.id, policy.consentRequired);
      if (missing.length) throw new HttpError(400, 'We need your permission to use satellite and income data before we can assess you.', 'CONSENT_REQUIRED');
      const open = await db.query("select 1 from applications where plot_id = $1 and status in ('pending','verification','approved')", [plotId]);
      if (open.rows.length) throw new HttpError(409, 'You already have an application for this plot.');

      const obs = await providers.satellite.getObservations({ polygon: plot.polygon, crs: plot.crs, crop: plot.crop });
      const analysis = analyse({ seasons: obs.seasons, areaHa: Number(plot.area_ha), crop: plot.crop, inflow, emi }, policy);
      analysis.dataSource = obs.source;

      let status = 'pending';
      let note = '';
      if (analysis.limit <= 0) { status = 'declined'; note = 'Policy: no eligible loan limit for these details.'; }
      else if (analysis.flags.length) status = 'verification';

      const created = (await db.query(
        'insert into applications (user_id, plot_id, inflow, emi, analysis, status, decision_note) values ($1, $2, $3, $4, $5, $6, $7) returning id',
        [req.user.id, plotId, inflow, emi, JSON.stringify(analysis), status, note],
      )).rows[0];
      if (status === 'verification') {
        await db.query('insert into verification_tasks (application_id) values ($1)', [created.id]);
      }
      await audit(req.user.id, 'application.create', 'application', created.id, { status, score: analysis.score, band: analysis.band, limit: analysis.limit });
      const row = (await db.query(`${SELECT} where a.id = $1`, [created.id])).rows[0];
      res.status(201).json(present(row));
    }));

    // Farmers see their own; lenders and admins see everything (optionally filtered by ?status=).
    r.get('/', wrap(async (req, res) => {
      const all = can(req.user.role, 'application:read:all');
      if (!all && !can(req.user.role, 'application:read:own')) throw new HttpError(403, 'You do not have access to this.');
      const where = [];
      const params = [];
      if (!all) { params.push(req.user.id); where.push(`a.user_id = $${params.length}`); }
      if (req.query.status) { params.push(String(req.query.status)); where.push(`a.status = $${params.length}`); }
      const sql = `${SELECT} ${where.length ? 'where ' + where.join(' and ') : ''} order by a.id desc`;
      res.json((await db.query(sql, params)).rows.map(present));
    }));

    r.get('/:id', wrap(async (req, res) => {
      const row = (await db.query(`${SELECT} where a.id = $1`, [Number(req.params.id)])).rows[0];
      const allowed = row && (can(req.user.role, 'application:read:all') || (can(req.user.role, 'application:read:own') && row.user_id === req.user.id));
      if (!allowed) throw new HttpError(404, 'Application not found.');
      res.json(present(row));
    }));

    // Lender: approve, reject (reason required) or send for a field check.
    r.post('/:id/decision', auth.requirePerm('application:decide'), wrap(async (req, res) => {
      const { decision, note = '' } = req.body;
      const app = (await db.query('select * from applications where id = $1', [Number(req.params.id)])).rows[0];
      if (!app) throw new HttpError(404, 'Application not found.');
      if (app.status !== 'pending') throw new HttpError(409, 'This application is not waiting for a decision.');
      let status;
      if (decision === 'approve') {
        if (!(app.analysis.limit > 0)) throw new HttpError(400, 'Policy blocks approval: the eligible limit is zero.');
        status = 'approved';
      } else if (decision === 'reject') {
        if (!note.trim()) throw new HttpError(400, 'Give a reason when rejecting.');
        status = 'rejected';
      } else if (decision === 'verify') {
        status = 'verification';
        await db.query('insert into verification_tasks (application_id) values ($1)', [app.id]);
      } else throw new HttpError(400, 'Choose approve, reject or verify.');
      await db.query('update applications set status = $1, decision_note = $2, decided_by = $3, updated_at = now() where id = $4', [status, note.trim(), req.user.id, app.id]);
      await audit(req.user.id, `application.${decision}`, 'application', app.id, { note: note.trim() });
      const row = (await db.query(`${SELECT} where a.id = $1`, [app.id])).rows[0];
      res.json(present(row));
    }));
    return r;
  },
};
