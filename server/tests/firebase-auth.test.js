import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { config } from '../src/config.js';

test('Firebase tokens are verified before issuing the application token', async () => {
  const { app, db } = await createApp(
    { ...config, authProvider: 'firebase', firebaseProjectId: 'test-project' },
    {
      firebaseAuth: {
        async verifyIdToken(token) {
          if (token !== 'valid-firebase-token') throw new Error('invalid token');
          return { phone_number: '+918000000099' };
        },
      },
    },
  );
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = (path, body) => fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

  try {
    const invalid = await call('/auth/firebase', { idToken: 'invalid' });
    assert.equal(invalid.status, 401);

    const needsName = await call('/auth/firebase', { idToken: 'valid-firebase-token' });
    assert.equal(needsName.status, 400);
    assert.equal((await needsName.json()).code, 'NAME_REQUIRED');

    const signedIn = await call('/auth/firebase', { idToken: 'valid-firebase-token', name: 'Asha' });
    const result = await signedIn.json();
    assert.equal(signedIn.status, 200);
    assert.equal(result.user.phone, '8000000099');

    const devOtp = await call('/auth/request-otp', { phone: '8000000099' });
    assert.equal(devOtp.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await db.pool.end?.();
  }
});
