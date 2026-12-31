import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../lib/auth.js';
import { toApplication } from '../lib/serialize.js';

export const applicationsRouter = Router();

const VALID = ['applied', 'shortlisted', 'accepted', 'declined', 'completed'];

/** Employers move applicants through the hiring states. */
applicationsRouter.patch('/:id', requireAuth, requireRole('employer', 'admin'), (req, res) => {
  const { status } = req.body ?? {};
  if (!VALID.includes(status)) {
    return res.status(400).json({ error: 'That is not a valid application status.' });
  }

  const row = db.prepare(
    `SELECT a.*, b.owner_id FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN businesses b ON b.id = j.business_id
     WHERE a.id = ?`,
  ).get(req.params.id);

  if (!row) return res.status(404).json({ error: 'That application no longer exists.' });
  if (req.user.role === 'employer' && row.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'That application belongs to another business.' });
  }

  db.prepare('UPDATE applications SET status = ? WHERE id = ?').run(status, row.id);

  // Accepting someone counts as a completed shift for the analytics charts.
  if (status === 'accepted') {
    db.prepare(
      `INSERT INTO shift_completions (job_id, day) VALUES (?, date('now'))`,
    ).run(row.job_id);
  }

  const updated = db.prepare('SELECT * FROM applications WHERE id = ?').get(row.id);
  res.json({ application: toApplication(updated) });
});
