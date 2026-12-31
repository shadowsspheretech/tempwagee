import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../lib/auth.js';
import { toBusiness, toJob } from '../lib/serialize.js';

export const employerRouter = Router();

employerRouter.use(requireAuth, requireRole('employer'));

const ownBusiness = (userId) =>
  db.prepare('SELECT * FROM businesses WHERE owner_id = ?').get(userId);

employerRouter.get('/business', (req, res) => {
  const business = ownBusiness(req.user.id);
  res.json({ business: business ? toBusiness(business) : null });
});

/** Create or update the employer's business and submit it for verification. */
employerRouter.put('/business', (req, res) => {
  const {
    name, category = 'Other', area = '', city = 'Bengaluru',
    contactName = req.user.name, registrationNo = '', document = '',
  } = req.body ?? {};

  if (!name?.trim()) return res.status(400).json({ error: 'Enter your business name.' });

  const existing = ownBusiness(req.user.id);

  if (existing) {
    db.prepare(
      `UPDATE businesses SET name = ?, category = ?, area = ?, city = ?,
              contact_name = ?, registration_no = ?, document = ?
       WHERE id = ?`,
    ).run(name.trim(), category, area, city, contactName, registrationNo, document, existing.id);
  } else {
    db.prepare(
      `INSERT INTO businesses (owner_id, name, category, area, city, contact_name,
                               registration_no, document, verification_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    ).run(req.user.id, name.trim(), category, area, city, contactName, registrationNo, document);
  }

  res.json({ business: toBusiness(ownBusiness(req.user.id)) });
});

/** Dashboard counts plus this employer's listings. */
employerRouter.get('/dashboard', (req, res) => {
  const business = ownBusiness(req.user.id);
  if (!business) {
    return res.json({
      business: null,
      stats: { openRoles: 0, applicants: 0, shiftsFilled: 0 },
      jobs: [],
    });
  }

  const jobs = db.prepare(
    `SELECT j.*, b.name AS business_name, b.verification_status,
            (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS applicant_count
     FROM jobs j JOIN businesses b ON b.id = j.business_id
     WHERE j.business_id = ?
     ORDER BY j.created_at DESC, j.id DESC`,
  ).all(business.id);

  const applicants = db.prepare(
    `SELECT COUNT(*) AS n FROM applications a
     JOIN jobs j ON j.id = a.job_id WHERE j.business_id = ?`,
  ).get(business.id).n;

  const filled = db.prepare(
    `SELECT COUNT(*) AS n FROM applications a
     JOIN jobs j ON j.id = a.job_id
     WHERE j.business_id = ? AND a.status IN ('accepted', 'completed')`,
  ).get(business.id).n;

  res.json({
    business: toBusiness(business),
    stats: {
      openRoles: jobs.filter((j) => j.status === 'live' || j.status === 'approved').length,
      applicants,
      shiftsFilled: filled,
    },
    jobs: jobs.map(toJob),
  });
});
