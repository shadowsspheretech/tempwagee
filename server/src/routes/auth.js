import { Router } from 'express';
import { db } from '../db.js';
import { createSession, destroySession, issueOtp, requireAuth, verifyOtp } from '../lib/auth.js';
import { toUser, toWorkerProfile } from '../lib/serialize.js';

export const authRouter = Router();

const normalise = (mobile = '') => String(mobile).replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
const isValidMobile = (m) => /^[6-9]\d{9}$/.test(m);

/** Create a worker or employer account, then send a verification code. */
authRouter.post('/register', (req, res) => {
  const { role, name, email, city } = req.body ?? {};
  const mobile = normalise(req.body?.mobile);

  if (!['worker', 'employer'].includes(role)) {
    return res.status(400).json({ error: 'Choose whether you are looking for work or hiring.' });
  }
  if (!name?.trim()) return res.status(400).json({ error: 'Enter your full name.' });
  if (!isValidMobile(mobile)) {
    return res.status(400).json({ error: 'Enter a valid 10-digit mobile number.' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE mobile = ?').get(mobile);
  if (existing) {
    return res.status(409).json({ error: 'An account already uses that number. Log in instead.' });
  }

  const info = db.prepare(
    `INSERT INTO users (role, name, mobile, email, city) VALUES (?, ?, ?, ?, ?)`,
  ).run(role, name.trim(), mobile, email?.trim() ?? null, city?.trim() ?? 'Bengaluru');

  if (role === 'worker') {
    db.prepare('INSERT INTO worker_profiles (user_id) VALUES (?)').run(info.lastInsertRowid);
  }

  const code = issueOtp(mobile);
  res.status(201).json({ mobile, devCode: code });
});

/** Request a code for an existing account. */
authRouter.post('/request-otp', (req, res) => {
  const mobile = normalise(req.body?.mobile);
  if (!isValidMobile(mobile)) {
    return res.status(400).json({ error: 'Enter a valid 10-digit mobile number.' });
  }

  const user = db.prepare('SELECT id FROM users WHERE mobile = ?').get(mobile);
  if (!user) {
    return res.status(404).json({ error: 'No account uses that number. Create one first.' });
  }

  const code = issueOtp(mobile);
  res.json({ mobile, devCode: code });
});

/** Exchange a code for a session token. */
authRouter.post('/verify-otp', (req, res) => {
  const mobile = normalise(req.body?.mobile);
  const { code } = req.body ?? {};

  const result = verifyOtp(mobile, code);
  if (!result.ok) return res.status(400).json({ error: result.reason });

  const user = db.prepare('SELECT * FROM users WHERE mobile = ?').get(mobile);
  if (!user) return res.status(404).json({ error: 'That account no longer exists.' });
  if (user.status === 'suspended') {
    return res.status(403).json({ error: 'This account is suspended.' });
  }

  db.prepare('UPDATE users SET mobile_verified = 1 WHERE id = ?').run(user.id);

  res.json({ token: createSession(user.id), user: toUser(user) });
});

authRouter.post('/logout', requireAuth, (req, res) => {
  destroySession(req.token);
  res.json({ ok: true });
});

/** Current user, with the worker profile or owned business attached. */
authRouter.get('/me', requireAuth, (req, res) => {
  const payload = { user: toUser(req.user) };

  if (req.user.role === 'worker') {
    payload.profile = toWorkerProfile(
      db.prepare('SELECT * FROM worker_profiles WHERE user_id = ?').get(req.user.id),
    );
  }
  if (req.user.role === 'employer') {
    payload.business =
      db.prepare('SELECT * FROM businesses WHERE owner_id = ?').get(req.user.id) ?? null;
  }

  res.json(payload);
});
