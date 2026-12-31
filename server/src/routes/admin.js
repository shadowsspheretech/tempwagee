import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../lib/auth.js';
import { toBusiness, toDispute, toJob, toReport, toUser } from '../lib/serialize.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin'));

const scalar = (sql, ...params) => db.prepare(sql).get(...params).n;

/* ───────────────────────────────────────────────────────────── overview */

adminRouter.get('/stats', (_req, res) => {
  const allUsers = scalar('SELECT COUNT(*) AS n FROM users');
  const activeWorkers = scalar(
    "SELECT COUNT(*) AS n FROM users WHERE role = 'worker' AND status = 'active'",
  );
  const verifiedEmployers = scalar(
    "SELECT COUNT(*) AS n FROM businesses WHERE verification_status = 'approved'",
  );
  const flagged = scalar("SELECT COUNT(*) AS n FROM users WHERE status = 'suspended'")
    + scalar("SELECT COUNT(*) AS n FROM reports WHERE status != 'resolved'");

  res.json({
    stats: { allUsers, activeWorkers, verifiedEmployers, flagged },
    queues: {
      verification: scalar(
        "SELECT COUNT(*) AS n FROM businesses WHERE verification_status != 'approved'",
      ),
      reports: scalar("SELECT COUNT(*) AS n FROM reports WHERE status = 'open'"),
      disputes: scalar(
        "SELECT COUNT(*) AS n FROM disputes WHERE status IN ('under_review','awaiting_evidence')",
      ),
      moderation: scalar("SELECT COUNT(*) AS n FROM jobs WHERE status = 'needs_review'"),
    },
  });
});

/* ──────────────────────────────────────────────────────────────── users */

adminRouter.get('/users', (req, res) => {
  const { q } = req.query;
  const rows = q
    ? db.prepare(
        `SELECT * FROM users WHERE name LIKE @q OR mobile LIKE @q OR email LIKE @q
         ORDER BY created_at DESC`,
      ).all({ q: `%${q}%` })
    : db.prepare('SELECT * FROM users ORDER BY created_at DESC').all();

  const withDetail = rows.map((r) => ({
    ...toUser(r),
    completedJobs:
      db.prepare('SELECT completed_jobs AS n FROM worker_profiles WHERE user_id = ?').get(r.id)?.n
      ?? 0,
  }));

  res.json({ users: withDetail });
});

adminRouter.patch('/users/:id', (req, res) => {
  const { status } = req.body ?? {};
  if (!['active', 'suspended'].includes(status)) {
    return res.status(400).json({ error: 'Status must be active or suspended.' });
  }

  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!target) return res.status(404).json({ error: 'That account no longer exists.' });
  if (target.role === 'admin') {
    return res.status(403).json({ error: 'Admin accounts cannot be suspended here.' });
  }

  db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, target.id);
  // Suspending someone ends their active sessions.
  if (status === 'suspended') {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(target.id);
  }

  res.json({ user: toUser(db.prepare('SELECT * FROM users WHERE id = ?').get(target.id)) });
});

/* ───────────────────────────────────────────────────────── verification */

adminRouter.get('/verifications', (_req, res) => {
  const rows = db.prepare('SELECT * FROM businesses ORDER BY submitted_at DESC').all();
  res.json({ verifications: rows.map(toBusiness) });
});

adminRouter.patch('/verifications/:id', (req, res) => {
  const { status } = req.body ?? {};
  if (!['pending', 'approved', 'needs_document'].includes(status)) {
    return res.status(400).json({ error: 'That is not a valid verification status.' });
  }

  const business = db.prepare('SELECT * FROM businesses WHERE id = ?').get(req.params.id);
  if (!business) return res.status(404).json({ error: 'That business no longer exists.' });

  db.prepare('UPDATE businesses SET verification_status = ? WHERE id = ?')
    .run(status, business.id);

  // Approving a business releases its queued listings.
  if (status === 'approved') {
    db.prepare("UPDATE jobs SET status = 'live' WHERE business_id = ? AND status = 'needs_review'")
      .run(business.id);
  }

  res.json({
    verification: toBusiness(db.prepare('SELECT * FROM businesses WHERE id = ?').get(business.id)),
  });
});

/* ────────────────────────────────────────────────────────────── reports */

adminRouter.get('/reports', (_req, res) => {
  const rows = db.prepare(
    `SELECT r.*, (j.title || ' · ' || b.name) AS related_listing
     FROM reports r
     LEFT JOIN jobs j ON j.id = r.job_id
     LEFT JOIN businesses b ON b.id = j.business_id
     ORDER BY CASE r.priority WHEN 'High' THEN 0 WHEN 'Medium' THEN 1 ELSE 2 END,
              r.created_at DESC`,
  ).all();

  res.json({ reports: rows.map(toReport) });
});

adminRouter.patch('/reports/:id', (req, res) => {
  const { status } = req.body ?? {};
  if (!['open', 'escalated', 'resolved'].includes(status)) {
    return res.status(400).json({ error: 'That is not a valid report status.' });
  }

  const row = db.prepare('SELECT id FROM reports WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'That report no longer exists.' });

  db.prepare('UPDATE reports SET status = ? WHERE id = ?').run(status, row.id);

  const updated = db.prepare(
    `SELECT r.*, (j.title || ' · ' || b.name) AS related_listing
     FROM reports r
     LEFT JOIN jobs j ON j.id = r.job_id
     LEFT JOIN businesses b ON b.id = j.business_id
     WHERE r.id = ?`,
  ).get(row.id);

  res.json({ report: toReport(updated) });
});

/* ───────────────────────────────────────────────────────────── disputes */

const DISPUTE_SELECT = `
  SELECT d.*, u.name AS worker_name, b.name AS business_name, j.title AS job_title
  FROM disputes d
  LEFT JOIN users u ON u.id = d.worker_id
  LEFT JOIN businesses b ON b.id = d.business_id
  LEFT JOIN jobs j ON j.id = d.job_id
`;

const eventsFor = (id) =>
  db.prepare('SELECT * FROM dispute_events WHERE dispute_id = ? ORDER BY sort_order').all(id);

adminRouter.get('/disputes', (_req, res) => {
  const rows = db.prepare(`${DISPUTE_SELECT} ORDER BY d.created_at DESC`).all();
  res.json({ disputes: rows.map((r) => toDispute(r, eventsFor(r.id))) });
});

adminRouter.patch('/disputes/:id', (req, res) => {
  const { status } = req.body ?? {};
  const valid = ['under_review', 'awaiting_evidence', 'resolved_worker', 'resolved_employer'];
  if (!valid.includes(status)) {
    return res.status(400).json({ error: 'That is not a valid dispute status.' });
  }

  const row = db.prepare('SELECT * FROM disputes WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'That case no longer exists.' });

  db.prepare('UPDATE disputes SET status = ? WHERE id = ?').run(status, row.id);

  // Record the decision on the evidence timeline.
  const label = {
    awaiting_evidence: 'More evidence requested',
    resolved_worker: "Resolved in worker's favour",
    resolved_employer: "Resolved in employer's favour",
    under_review: 'Reopened for review',
  }[status];

  const nextOrder = db.prepare(
    'SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM dispute_events WHERE dispute_id = ?',
  ).get(row.id).n;

  db.prepare(
    'INSERT INTO dispute_events (dispute_id, time_label, event, sort_order) VALUES (?, ?, ?, ?)',
  ).run(row.id, new Date().toISOString().slice(5, 10), label, nextOrder);

  const updated = db.prepare(`${DISPUTE_SELECT} WHERE d.id = ?`).get(row.id);
  res.json({ dispute: toDispute(updated, eventsFor(row.id)) });
});

/* ─────────────────────────────────────────────────────────── moderation */

adminRouter.get('/moderation', (_req, res) => {
  const rows = db.prepare(
    `SELECT j.*, b.name AS business_name, b.verification_status
     FROM jobs j JOIN businesses b ON b.id = j.business_id
     WHERE j.status IN ('needs_review', 'approved', 'removed')
     ORDER BY CASE j.status WHEN 'needs_review' THEN 0 ELSE 1 END, j.created_at DESC`,
  ).all();

  res.json({ jobs: rows.map(toJob) });
});

adminRouter.patch('/jobs/:id', (req, res) => {
  const { status } = req.body ?? {};
  if (!['live', 'needs_review', 'approved', 'removed'].includes(status)) {
    return res.status(400).json({ error: 'That is not a valid job status.' });
  }

  const row = db.prepare('SELECT id FROM jobs WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'That job no longer exists.' });

  db.prepare('UPDATE jobs SET status = ? WHERE id = ?').run(status, row.id);

  const updated = db.prepare(
    `SELECT j.*, b.name AS business_name, b.verification_status
     FROM jobs j JOIN businesses b ON b.id = j.business_id WHERE j.id = ?`,
  ).get(row.id);

  res.json({ job: toJob(updated) });
});

/* ──────────────────────────────────────────────────────────── analytics */

adminRouter.get('/analytics', (req, res) => {
  const days = req.query.period === '30d' ? 30 : 7;

  const completions = db.prepare(
    `SELECT day, COUNT(*) AS total FROM shift_completions
     WHERE day >= date('now', ?) GROUP BY day ORDER BY day ASC`,
  ).all(`-${days - 1} days`);

  const applications = scalar(
    `SELECT COUNT(*) AS n FROM applications WHERE created_at >= date('now', ?)`,
    `-${days} days`,
  );
  const hires = scalar(
    `SELECT COUNT(*) AS n FROM applications
     WHERE status IN ('accepted','completed') AND created_at >= date('now', ?)`,
    `-${days} days`,
  );

  const totalBusinesses = scalar('SELECT COUNT(*) AS n FROM businesses');
  const repeatBusinesses = scalar(
    `SELECT COUNT(*) AS n FROM (
       SELECT business_id FROM jobs GROUP BY business_id HAVING COUNT(*) > 1
     )`,
  );

  const rating = db.prepare(
    "SELECT ROUND(AVG(rating), 1) AS r FROM worker_profiles WHERE rating > 0",
  ).get().r ?? 0;

  const mix = db.prepare(
    `SELECT category AS label, COUNT(*) AS n FROM jobs GROUP BY category ORDER BY n DESC`,
  ).all();
  const mixTotal = mix.reduce((sum, row) => sum + row.n, 0) || 1;

  const applicationToHire = applications ? (hires / applications) * 100 : 0;
  const totalApplications = scalar('SELECT COUNT(*) AS n FROM applications');
  const completed = scalar(
    "SELECT COUNT(*) AS n FROM applications WHERE status IN ('accepted','completed')",
  );

  res.json({
    period: days === 30 ? 'Last 30 days' : 'Last 7 days',
    kpis: [
      { label: 'Application-to-hire', value: `${applicationToHire.toFixed(1)}%`,
        caption: `${hires} of ${applications} applications` },
      { label: 'Shift completion', value: totalApplications
          ? `${((completed / totalApplications) * 100).toFixed(1)}%` : '0%',
        caption: 'Across all applications' },
      { label: 'Repeat employers', value: totalBusinesses
          ? `${Math.round((repeatBusinesses / totalBusinesses) * 100)}%` : '0%',
        caption: `${repeatBusinesses} of ${totalBusinesses} businesses` },
      { label: 'Average rating', value: `${rating} / 5`, caption: 'Across completed shifts' },
    ],
    completions: completions.map((row) => ({ day: row.day, total: row.total })),
    workMix: mix.map((row) => ({
      label: row.label,
      share: Math.round((row.n / mixTotal) * 100),
    })),
  });
});
