import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  RecaptchaVerifier,
  sendEmailVerification,
  signInWithPhoneNumber,
  updateProfile,
  verifyBeforeUpdateEmail,
} from '@firebase/auth';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { ErrorMsg } from '../ui.jsx';
import { firebaseAuth, firebaseAuthEnabled } from '../firebase.js';

export default function Login() {
  const { login } = useAuth();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [pendingLogin, setPendingLogin] = useState(null);
  const [emailSentTo, setEmailSentTo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const recaptchaVerifier = useRef(null);

  useEffect(() => () => recaptchaVerifier.current?.clear(), []);

  async function run(fn) {
    setError(''); setBusy(true);
    try { await fn(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  const request = (e) => {
    e.preventDefault();
    run(async () => {
      if (!firebaseAuthEnabled) {
        setSent(await api('/auth/request-otp', { method: 'POST', body: { phone } }));
        return;
      }
      if (!/^\d{10}$/.test(phone)) throw new Error('Enter a 10-digit mobile number.');
      try {
        recaptchaVerifier.current ||= new RecaptchaVerifier(firebaseAuth, 'recaptcha-container', { size: 'invisible' });
        setConfirmation(await signInWithPhoneNumber(firebaseAuth, `+91${phone}`, recaptchaVerifier.current));
        setSent({ ok: true });
      } catch (error) {
        recaptchaVerifier.current?.clear();
        recaptchaVerifier.current = null;
        throw error;
      }
    });
  };

  const verify = (e) => {
    e.preventDefault();
    run(async () => {
      if (!firebaseAuthEnabled) {
        const result = await api('/auth/verify-otp', { method: 'POST', body: { phone, code, name } });
        login(result.token, result.user);
        return;
      }

      const signedInUser = firebaseUser || (await confirmation.confirm(code)).user;
      if (!firebaseUser) setFirebaseUser(signedInUser);
      if (name.trim()) await updateProfile(signedInUser, { displayName: name.trim() });
      const result = await api('/auth/firebase', {
        method: 'POST',
        body: { idToken: await signedInUser.getIdToken(), name: name.trim() },
      });

      const address = email.trim();
      if (address && address.toLowerCase() !== signedInUser.email?.toLowerCase()) {
        await verifyBeforeUpdateEmail(signedInUser, address);
        setEmailSentTo(address);
        setPendingLogin(result);
        return;
      }
      if (address && !signedInUser.emailVerified) {
        await sendEmailVerification(signedInUser);
        setEmailSentTo(address);
        setPendingLogin(result);
        return;
      }
      login(result.token, result.user);
    });
  };

  const changeNumber = () => {
    recaptchaVerifier.current?.clear();
    recaptchaVerifier.current = null;
    setSent(null);
    setConfirmation(null);
    setFirebaseUser(null);
    setCode('');
    setEmail('');
  };

  return (
    <main className="page narrow">
      <Link className="login-back" to="/">← Back to satcap-able</Link>
      <h1>satcap-able</h1>
      <p className="muted">Crop loans assessed from satellite and income data.</p>
      {pendingLogin ? (
        <section className="card">
          <p>Phone verified. A verification link was sent to {emailSentTo}. Email verification is optional; you can continue now.</p>
          <button className="primary" onClick={() => login(pendingLogin.token, pendingLogin.user)}>Continue</button>
        </section>
      ) : !sent ? (
        <form className="card" onSubmit={request}>
          <label>Mobile number<input value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} inputMode="numeric" maxLength={10} autoFocus /></label>
          {firebaseAuthEnabled && <div id="recaptcha-container" />}
          <button className="primary" disabled={busy}>Send code</button>
          <ErrorMsg error={error} />
          {import.meta.env.DEV && <p className="muted small">Demo staff numbers: lender 9000000001, field agent 9000000002, admin 9000000003. Farmers sign up with any 10-digit number. Development code: 123456.</p>}
        </form>
      ) : (
        <form className="card" onSubmit={verify}>
          <p>{firebaseUser ? `Phone ${phone} verified.` : `We sent a code to ${phone}.`}{sent.devCode && <> Development code: <b>{sent.devCode}</b></>}</p>
          {!firebaseUser && <label>Code<input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" maxLength={6} autoFocus /></label>}
          <label>Your name (only if you’re new)<input value={name} onChange={(e) => setName(e.target.value)} /></label>
          {firebaseAuthEnabled && <label>Email (optional; verification link)<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>}
          <button className="primary" disabled={busy}>{firebaseUser ? 'Continue' : 'Verify and log in'}</button>
          <button type="button" className="link" onClick={changeNumber}>Use a different number</button>
          <ErrorMsg error={error} />
        </form>
      )}
    </main>
  );
}
