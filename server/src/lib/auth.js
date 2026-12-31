import crypto from 'node:crypto';
import { db } from '../db.js';

const OTP_TTL_MS = 5 * 60 * 1000;

/**
 * Fixed code in development so the flow is testable without an SMS gateway.
 * Set TEMPWAGE_RANDOM_OTP=1 to generate real random codes.
 */
export function issueOtp(mobile) {
  const code = process.env.TEMPWAGE_RANDOM_OTP
    ? String(crypto.randomInt(1000, 10000))
    : '2468';

  db.prepare(
    `INSERT INTO otp_codes (mobile, code, expires_at) VALUES (?, ?, ?)
     ON CONFLICT(mobile) DO UPDATE SET code = excluded.code, expires_at = excluded.expires_at`,
  ).run(mobile, code, Date.now() + OTP_TTL_MS);

  return code;
}

export function verifyOtp(mobile, code) {
  const row = db.prepare('SELECT code, expires_at FROM otp_codes WHERE mobile = ?').get(mobile);
  if (!row) return { ok: false, reason: 'No code was requested for this number.' };
  if (Date.now() > row.expires_at) return { ok: false, reason: 'That code has expired.' };
  if (row.code !== String(code)) return { ok: false, reason: 'That code is incorrect.' };

  db.prepare('DELETE FROM otp_codes WHERE mobile = ?').run(mobile);
  return { ok: true };
}

export function createSession(userId) {
  const token = crypto.randomBytes(24).toString('hex');
  db.prepare('INSERT INTO sessions (token, user_id) VALUES (?, ?)').run(token, userId);
  return token;
}

export function destroySession(token) {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function userForToken(token) {
  if (!token) return null;
  return db
    .prepare(
      `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`,
    )
    .get(token) ?? null;
}

/** Attaches req.user when a valid bearer token is present. Never rejects. */
export function attachUser(req, _res, next) {
  const header = req.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  req.token = token;
  req.user = userForToken(token);
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Sign in to continue.' });
  if (req.user.status === 'suspended') {
    return res.status(403).json({ error: 'This account is suspended.' });
  }
  next();
}

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Sign in to continue.' });
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'You do not have access to this area.' });
  }
  next();
};
