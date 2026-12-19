import { randomInt } from 'node:crypto';
import { Router } from 'express';
import { wrap, HttpError } from '../core/http.js';
import { ROLES } from '../core/roles.js';

export default {
  name: 'auth',
  create({ db, auth, audit, firebaseAuth, config }) {
    const r = Router();
    const phoneOk = (p) => /^\d{10}$/.test(p || '');

    r.post('/request-otp', wrap(async (req, res) => {
      if (config.authProvider !== 'dev') throw new HttpError(404, 'Not found');
      const { phone } = req.body;
      if (!phoneOk(phone)) throw new HttpError(400, 'Enter a 10-digit mobile number.');
      const code = config.devOtp || String(randomInt(100000, 1000000));
      await db.query('delete from otps where phone = $1', [phone]);
      await db.query('insert into otps (phone, code, expires_at) values ($1, $2, $3)', [phone, code, new Date(Date.now() + 5 * 60e3).toISOString()]);
      res.json({ ok: true, ...(config.echoOtp ? { devCode: code } : {}) });
    }));

    r.post('/verify-otp', wrap(async (req, res) => {
      if (config.authProvider !== 'dev') throw new HttpError(404, 'Not found');
      const { phone, code, name } = req.body;
      if (!phoneOk(phone)) throw new HttpError(400, 'Enter a 10-digit mobile number.');
      const { rows } = await db.query('select code, expires_at from otps where phone = $1', [phone]);
      if (!rows[0] || rows[0].code !== String(code) || new Date(rows[0].expires_at) < new Date()) {
        throw new HttpError(400, 'That code is wrong or has expired. Request a new one.');
      }
      await db.query('delete from otps where phone = $1', [phone]);
      let user = (await db.query('select id, phone, name, role from users where phone = $1', [phone])).rows[0];
      if (!user) {
        if (!name || !name.trim()) throw new HttpError(400, 'Enter your name to create your account.', 'NAME_REQUIRED');
        const signupRole = Object.keys(ROLES).find((k) => ROLES[k].selfSignup);
        user = (await db.query('insert into users (phone, name, role) values ($1, $2, $3) returning id, phone, name, role', [phone, name.trim(), signupRole])).rows[0];
        await audit(user.id, 'user.signup', 'user', user.id, { role: user.role });
      }
      res.json({ token: auth.sign(user), user });
    }));

    r.post('/firebase', wrap(async (req, res) => {
      if (config.authProvider !== 'firebase') throw new HttpError(404, 'Not found');
      const { idToken, name } = req.body || {};
      if (typeof idToken !== 'string' || !idToken) throw new HttpError(400, 'A Firebase sign-in token is required.');

      let claims;

      try {
        claims = await firebaseAuth.verifyIdToken(idToken);
      } catch (error) {
        console.error('Firebase token verification failed:', {
          code: error.code,
          message: error.message,
        });

        throw new HttpError(
          401,
          'Your Firebase session is invalid or expired. Please sign in again.'
        );
      }

      const match = /^\+91(\d{10})$/.exec(claims.phone_number || '');
      if (!match) throw new HttpError(401, 'Verify an Indian mobile number before signing in.');
      const phone = match[1];
      let user = (await db.query('select id, phone, name, role from users where phone = $1', [phone])).rows[0];
      if (!user) {
        if (typeof name !== 'string' || !name.trim()) {
          throw new HttpError(400, 'Enter your name to create your account.', 'NAME_REQUIRED');
        }
        const signupRole = Object.keys(ROLES).find((k) => ROLES[k].selfSignup);
        user = (await db.query(
          'insert into users (phone, name, role) values ($1, $2, $3) returning id, phone, name, role',
          [phone, name.trim(), signupRole],
        )).rows[0];
        await audit(user.id, 'user.signup', 'user', user.id, { role: user.role });
      }
      res.json({ token: auth.sign(user), user });
    }));

    r.get('/me', auth.authenticate, (req, res) => res.json({ user: req.user }));
    return r;
  },
};
