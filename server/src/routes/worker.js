import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../lib/auth.js';
import { toApplication, toWorkerProfile } from '../lib/serialize.js';

export const workerRouter = Router();

workerRouter.use(requireAuth, requireRole('worker'));

workerRouter.get('/profile', (req, res) => {
  const row = db.prepare('SELECT * FROM worker_profiles WHERE user_id = ?').get(req.user.id);
  res.json({ profile: toWorkerProfile(row ?? {}) });
});

workerRouter.put('/profile', (req, res) => {
  const { city, skills = [], experience = '', availability = [] } = req.body ?? {};

  if (!Array.isArray(skills) || !Array.isArray(availability)) {
    return res.status(400).json({ error: 'Skills and availability must be lists.' });
  }

  db.prepare(
    `INSERT INTO worker_profiles (user_id, skills, experience, availability)
     VALUES (@id, @skills, @experience, @availability)
     ON CONFLICT(user_id) DO UPDATE SET
       skills = excluded.skills,
       experience = excluded.experience,
       availability = excluded.availability`,
  ).run({
    id: req.user.id,
    skills: JSON.stringify(skills),
    experience,
    availability: JSON.stringify(availability),
  });

  if (city?.trim()) {
    db.prepare('UPDATE users SET city = ? WHERE id = ?').run(city.trim(), req.user.id);
  }

  const row = db.prepare('SELECT * FROM worker_profiles WHERE user_id = ?').get(req.user.id);
  res.json({ profile: toWorkerProfile(row) });
});

/** Everything this worker has applied for. */
workerRouter.get('/applications', (req, res) => {
  const rows = db.prepare(
    `SELECT a.*, j.title, j.category, j.area, j.city, j.distance_km, j.pay_amount,
            j.pay_unit, j.duration, j.starts_on, j.hours, j.status AS job_status,
            j.business_id, b.name AS business_name, b.verification_status
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN businesses b ON b.id = j.business_id
     WHERE a.worker_id = ?
     ORDER BY a.created_at DESC`,
  ).all(req.user.id);

  res.json({ applications: rows.map(toApplication) });
});
