import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../lib/auth.js';
import { toApplication, toJob } from '../lib/serialize.js';

export const jobsRouter = Router();

const JOB_SELECT = `
  SELECT j.*, b.name AS business_name, b.verification_status,
         (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS applicant_count
  FROM jobs j
  JOIN businesses b ON b.id = j.business_id
`;

/** Public job board with filters. */
jobsRouter.get('/', (req, res) => {
  const { duration, maxDistance, minPay, category, q } = req.query;

  const where = ["j.status IN ('live', 'approved')"];
  const params = {};

  if (duration && duration !== 'All durations') {
    where.push('j.duration = @duration');
    params.duration = duration;
  }
  if (maxDistance) {
    where.push('j.distance_km <= @maxDistance');
    params.maxDistance = Number(maxDistance);
  }
  if (category && category !== 'All categories') {
    where.push('j.category = @category');
    params.category = category;
  }
  if (q) {
    where.push('(j.title LIKE @q OR b.name LIKE @q OR j.area LIKE @q)');
    params.q = `%${q}%`;
  }
  // Monthly pay is normalised to a daily rate over a 26-day month.
  if (minPay) {
    where.push(
      '(CASE WHEN j.pay_unit = \'month\' THEN j.pay_amount / 26.0 ELSE j.pay_amount END) >= @minPay',
    );
    params.minPay = Number(minPay);
  }

  const rows = db
    .prepare(`${JOB_SELECT} WHERE ${where.join(' AND ')} ORDER BY j.created_at DESC, j.id DESC`)
    .all(params);

  res.json({ jobs: rows.map(toJob), total: rows.length });
});

jobsRouter.get('/:id', (req, res) => {
  const row = db.prepare(`${JOB_SELECT} WHERE j.id = ?`).get(req.params.id);
  if (!row) return res.status(404).json({ error: 'That opportunity is no longer listed.' });

  const job = toJob(row);

  // Tell a signed-in worker whether they have already applied.
  if (req.user?.role === 'worker') {
    const application = db
      .prepare('SELECT * FROM applications WHERE job_id = ? AND worker_id = ?')
      .get(row.id, req.user.id);
    job.myApplication = application ? toApplication(application) : null;
  }

  res.json({ job });
});

/** Employers post work against their own business. */
jobsRouter.post('/', requireAuth, requireRole('employer'), (req, res) => {
  const business = db.prepare('SELECT * FROM businesses WHERE owner_id = ?').get(req.user.id);
  if (!business) {
    return res.status(400).json({ error: 'Add your business details before posting work.' });
  }

  const {
    title, category = 'Other', area = business.area, duration = 'One-day',
    payAmount, payUnit = 'day', startsOn = '', hours = '', description = '',
  } = req.body ?? {};

  if (!title?.trim()) return res.status(400).json({ error: 'Give the role a title.' });
  if (!Number.isFinite(Number(payAmount)) || Number(payAmount) <= 0) {
    return res.status(400).json({ error: 'Enter the pay as a number greater than zero.' });
  }
  if (!['One-day', 'Short-term', 'One-month'].includes(duration)) {
    return res.status(400).json({ error: 'Choose a valid duration.' });
  }

  // Unverified businesses go to the moderation queue rather than straight live.
  const status = business.verification_status === 'approved' ? 'live' : 'needs_review';

  const info = db.prepare(
    `INSERT INTO jobs (business_id, title, category, area, city, distance_km, pay_amount,
                       pay_unit, duration, starts_on, hours, description, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    business.id, title.trim(), category, area, business.city,
    Number((Math.random() * 9 + 1).toFixed(1)),
    Math.round(Number(payAmount)), payUnit, duration, startsOn, hours, description, status,
  );

  const row = db.prepare(`${JOB_SELECT} WHERE j.id = ?`).get(info.lastInsertRowid);
  res.status(201).json({ job: toJob(row) });
});

/** Workers apply. One application per job. */
jobsRouter.post('/:id/apply', requireAuth, requireRole('worker'), (req, res) => {
  const job = db.prepare("SELECT * FROM jobs WHERE id = ? AND status IN ('live','approved')")
    .get(req.params.id);
  if (!job) return res.status(404).json({ error: 'That opportunity is no longer open.' });

  const already = db.prepare('SELECT id FROM applications WHERE job_id = ? AND worker_id = ?')
    .get(job.id, req.user.id);
  if (already) return res.status(409).json({ error: 'You have already applied for this shift.' });

  const info = db.prepare('INSERT INTO applications (job_id, worker_id) VALUES (?, ?)')
    .run(job.id, req.user.id);

  // Open a conversation so employer and worker can talk straight away.
  const employerId = db.prepare(
    'SELECT owner_id FROM businesses WHERE id = ?',
  ).get(job.business_id).owner_id;

  db.prepare(
    `INSERT OR IGNORE INTO conversations (job_id, worker_id, employer_id) VALUES (?, ?, ?)`,
  ).run(job.id, req.user.id, employerId);

  const row = db.prepare('SELECT * FROM applications WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ application: toApplication(row) });
});

/** Applicants for one of the employer's own jobs. */
jobsRouter.get('/:id/applications', requireAuth, requireRole('employer', 'admin'), (req, res) => {
  const job = db.prepare(
    `SELECT j.*, b.owner_id FROM jobs j JOIN businesses b ON b.id = j.business_id WHERE j.id = ?`,
  ).get(req.params.id);

  if (!job) return res.status(404).json({ error: 'That job no longer exists.' });
  if (req.user.role === 'employer' && job.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'That job belongs to another business.' });
  }

  const rows = db.prepare(
    `SELECT a.*, u.name AS worker_name, w.rating AS worker_rating,
            w.completed_jobs AS worker_completed
     FROM applications a
     JOIN users u ON u.id = a.worker_id
     LEFT JOIN worker_profiles w ON w.user_id = a.worker_id
     WHERE a.job_id = ?
     ORDER BY a.created_at DESC`,
  ).all(job.id);

  res.json({ applications: rows.map(toApplication) });
});
