import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

let server, base;
test.before(async () => {
  const { app } = await createApp({
    ...(await import('../src/config.js')).config,
    databaseUrl: '',
    authProvider: 'dev',
    devOtp: '123456',
    echoOtp: true,
  });
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
test.after(() => server.close());

const call = async (method, path, body, token) => {
  const r = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const login = async (phone, name) => {
  await call('POST', '/auth/request-otp', { phone });
  const r = await call('POST', '/auth/verify-otp', { phone, code: '123456', name });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  return r.body.token;
};

const squareA = [[0, 0], [100, 0], [100, 80], [0, 80]];
const overlapsA = [[50, 40], [150, 40], [150, 120], [50, 120]];
const big = [[1000, 1000], [1300, 1000], [1300, 1200], [1000, 1200]]; // 6 ha, above the product size limit

test('farmer to lender happy path', async () => {
  const farmer = await login('8000000001', 'Ramesh');
  const lender = await login('9000000001');

  const early = await call('POST', '/applications', { plotId: 1, inflow: 20000, emi: 0 }, farmer);
  assert.ok([400, 404].includes(early.status));

  const plot = await call('POST', '/plots', { name: 'North field', crop: 'wheat', polygon: squareA }, farmer);
  assert.equal(plot.status, 201);
  assert.ok(Math.abs(plot.body.areaHa - 0.8) < 0.001);

  const noConsent = await call('POST', '/applications', { plotId: plot.body.id, inflow: 20000, emi: 0 }, farmer);
  assert.equal(noConsent.body.code, 'CONSENT_REQUIRED');

  assert.equal((await call('PUT', '/consents', { purposes: ['satellite', 'bank_data'] }, farmer)).status, 200);
  const app = await call('POST', '/applications', { plotId: plot.body.id, inflow: 20000, emi: 0 }, farmer);
  assert.equal(app.status, 201, JSON.stringify(app.body));
  assert.equal(app.body.status, 'pending');
  assert.ok(app.body.analysis.limit > 0);
  assert.equal(app.body.analysis.seasons.length, 3);

  const dup = await call('POST', '/applications', { plotId: plot.body.id, inflow: 20000, emi: 0 }, farmer);
  assert.equal(dup.status, 409);

  assert.equal((await call('POST', `/applications/${app.body.id}/decision`, { decision: 'approve' }, farmer)).status, 403);
  assert.equal((await call('POST', `/applications/${app.body.id}/decision`, { decision: 'reject' }, lender)).status, 400);
  const ok = await call('POST', `/applications/${app.body.id}/decision`, { decision: 'approve' }, lender);
  assert.equal(ok.body.status, 'approved');

  const mine = await call('GET', '/applications', null, farmer);
  assert.equal(mine.body.length, 1);
  const queue = await call('GET', '/applications?status=approved', null, lender);
  assert.equal(queue.body.length, 1);
});

test('overlapping plots are blocked and farmers cannot see each other', async () => {
  const other = await login('8000000002', 'Sita');
  const clash = await call('POST', '/plots', { name: 'Mine', crop: 'wheat', polygon: overlapsA }, other);
  assert.equal(clash.status, 409);
  assert.equal(clash.body.code, 'OVERLAP');
  const mine = await call('GET', '/plots', null, other);
  assert.equal(mine.body.length, 0);
  const peek = await call('GET', '/applications/1', null, other);
  assert.equal(peek.status, 404);
});

test('real-world map polygons retain longitude and latitude and block overlaps', async () => {
  const farmer = await login('8000000010', 'Lakshmi');
  const polygon = [[77, 12], [77.001, 12], [77.001, 12.001], [77, 12.001]];
  const plot = await call('POST', '/plots', {
    name: 'Mapped field',
    crop: 'wheat',
    polygon,
    crs: 'wgs84',
  }, farmer);
  assert.equal(plot.status, 201, JSON.stringify(plot.body));
  assert.deepEqual(plot.body.polygon, polygon);
  assert.equal(plot.body.crs, 'wgs84');
  assert.ok(plot.body.areaHa > 1 && plot.body.areaHa < 1.3);

  const overlap = await call('POST', '/plots', {
    name: 'Overlapping field',
    crop: 'wheat',
    polygon: [[77.0005, 12.0005], [77.0015, 12.0005], [77.0015, 12.0015], [77.0005, 12.0015]],
    crs: 'wgs84',
  }, farmer);
  assert.equal(overlap.status, 409);

  const invalid = await call('POST', '/plots', {
    name: 'Invalid field',
    crop: 'wheat',
    polygon: [[190, 12], [190.001, 12], [190.001, 12.001]],
    crs: 'wgs84',
  }, farmer);
  assert.equal(invalid.status, 400);
});

test('oversized plots go to field verification and the agent can clear them', async () => {
  const farmer = await login('8000000003', 'Mohan');
  const agent = await login('9000000002');
  const lender = await login('9000000001');
  await call('PUT', '/consents', { purposes: ['satellite', 'bank_data'] }, farmer);
  const plot = await call('POST', '/plots', { name: 'Big', crop: 'maize', polygon: big }, farmer);
  assert.equal(plot.status, 201, JSON.stringify(plot.body));
  const app = await call('POST', '/applications', { plotId: plot.body.id, inflow: 20000, emi: 0 }, farmer);
  assert.equal(app.body.status, 'verification');

  const tasks = await call('GET', '/tasks', null, agent);
  const task = tasks.body.find((t) => t.applicationId === app.body.id);
  assert.ok(task);
  assert.equal((await call('GET', '/tasks', null, farmer)).status, 403);
  assert.equal((await call('POST', `/tasks/${task.id}/complete`, { verified: true, note: 'ok' }, agent)).status, 409);
  assert.equal((await call('POST', `/tasks/${task.id}/claim`, null, agent)).status, 200);
  const done = await call('POST', `/tasks/${task.id}/complete`, { verified: true, note: 'Crop is standing, boundary matches.' }, agent);
  assert.equal(done.body.applicationStatus, 'pending');
  const after = await call('POST', `/applications/${app.body.id}/decision`, { decision: 'approve' }, lender);
  assert.equal(after.body.status, 'approved');
});

test('admin manages staff and reads the audit log; others cannot', async () => {
  const admin = await login('9000000003');
  const farmer = await login('8000000004', 'Geeta');
  assert.equal((await call('GET', '/admin/users', null, farmer)).status, 403);
  const created = await call('POST', '/admin/users', { phone: '9111111111', name: 'New lender', role: 'lender' }, admin);
  assert.equal(created.status, 201);
  assert.equal((await call('POST', '/admin/users', { phone: '9111111111', name: 'Dup', role: 'lender' }, admin)).status, 409);
  const audit = await call('GET', '/admin/audit', null, admin);
  assert.ok(audit.body.length > 0);
  assert.equal((await call('GET', '/applications/1', null)).status, 401);
});
