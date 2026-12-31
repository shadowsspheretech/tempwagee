/**
 * Seeds the database with the records shown in the TempWage design file.
 * Safe to re-run: it clears the tables it owns first.
 */

import { db, migrate, DB_PATH } from './db.js';

migrate();

const clear = db.transaction(() => {
  for (const table of [
    'dispute_events', 'disputes', 'reports', 'messages', 'conversations',
    'applications', 'jobs', 'businesses', 'worker_profiles', 'shift_completions',
    'sessions', 'otp_codes', 'users',
  ]) {
    db.prepare(`DELETE FROM ${table}`).run();
  }
  db.prepare(`DELETE FROM sqlite_sequence`).run();
});
clear();

const insertUser = db.prepare(
  `INSERT INTO users (role, name, mobile, email, city, status, mobile_verified)
   VALUES (@role, @name, @mobile, @email, @city, @status, 1)`,
);
const insertWorkerProfile = db.prepare(
  `INSERT INTO worker_profiles (user_id, skills, experience, availability, rating, completed_jobs)
   VALUES (@user_id, @skills, @experience, @availability, @rating, @completed_jobs)`,
);
const insertBusiness = db.prepare(
  `INSERT INTO businesses
     (owner_id, name, category, area, city, contact_name, registration_no, document,
      verification_status, doc_received, contact_confirmed, address_supplied, submitted_at)
   VALUES
     (@owner_id, @name, @category, @area, @city, @contact_name, @registration_no, @document,
      @verification_status, @doc_received, @contact_confirmed, @address_supplied, @submitted_at)`,
);
const insertJob = db.prepare(
  `INSERT INTO jobs
     (business_id, title, category, area, city, distance_km, pay_amount, pay_unit,
      duration, starts_on, hours, description, status)
   VALUES
     (@business_id, @title, @category, @area, @city, @distance_km, @pay_amount, @pay_unit,
      @duration, @starts_on, @hours, @description, @status)`,
);

const seed = db.transaction(() => {
  // ── people ───────────────────────────────────────────────────────────
  const admin = insertUser.run({
    role: 'admin', name: 'Operations Admin', mobile: '9000000000',
    email: 'ops@tempwage.example', city: 'Bengaluru', status: 'active',
  }).lastInsertRowid;

  const workers = [
    { name: 'Arjun Kumar',  mobile: '9876543210', email: 'arjun.kumar@example.com',
      skills: ['Events', 'Hospitality', 'Retail'], experience: '1–2 years',
      availability: ['One-day', 'Short-term'], rating: 4.8, completed: 12 },
    { name: 'Meera Patel',  mobile: '9876543211', email: 'meera.patel@example.com',
      skills: ['Retail', 'Warehouse'], experience: '3+ years',
      availability: ['Short-term', 'One-month'], rating: 4.7, completed: 9 },
    { name: 'Ananya Rao',   mobile: '9876543212', email: 'ananya.rao@example.com',
      skills: ['Events', 'Delivery'], experience: 'Under 1 year',
      availability: ['One-day'], rating: 4.6, completed: 4 },
    { name: 'Ravi Singh',   mobile: '9876543213', email: 'ravi.singh@example.com',
      skills: ['Retail', 'Cleaning'], experience: '1–2 years',
      availability: ['One-day', 'Short-term'], rating: 4.9, completed: 17 },
  ];

  const workerIds = workers.map((w) => {
    const id = insertUser.run({
      role: 'worker', name: w.name, mobile: w.mobile, email: w.email,
      city: 'Bengaluru', status: 'active',
    }).lastInsertRowid;
    insertWorkerProfile.run({
      user_id: id, skills: JSON.stringify(w.skills), experience: w.experience,
      availability: JSON.stringify(w.availability), rating: w.rating, completed_jobs: w.completed,
    });
    return id;
  });

  // ── businesses ───────────────────────────────────────────────────────
  const employers = [
    { owner: 'Priya Sharma',  mobile: '9845012345', email: 'priya@localtable.example',
      name: 'The Local Table', category: 'Food & hospitality', area: 'Koramangala',
      reg: 'TLT-DEMO-012', doc: 'local-table-registration.pdf',
      status: 'approved', checks: [1, 1, 1], submitted: '2026-11-28' },
    { owner: 'Neha Rao',      mobile: '9845012346', email: 'neha@urbanbites.example',
      name: 'Urban Bites', category: 'Food & hospitality', area: 'HSR Layout',
      reg: 'UB-DEMO-104', doc: 'urban-bites-registration.pdf',
      status: 'pending', checks: [1, 1, 1], submitted: '2026-12-07' },
    { owner: 'Rahul Menon',   mobile: '9845012347', email: 'rahul@cityevents.example',
      name: 'City Events Co.', category: 'Events', area: 'Indiranagar',
      reg: 'CEC-DEMO-211', doc: 'city-events-registration.pdf',
      status: 'pending', checks: [1, 1, 0], submitted: '2026-12-07' },
    { owner: 'Sita Iyer',     mobile: '9845012348', email: 'sita@greenbasket.example',
      name: 'Green Basket', category: 'Retail & grocery', area: 'Jayanagar',
      reg: 'GB-DEMO-078', doc: 'green-basket-registration.pdf',
      status: 'needs_document', checks: [0, 1, 1], submitted: '2026-12-06' },
  ];

  const businessIds = {};
  for (const e of employers) {
    const ownerId = insertUser.run({
      role: 'employer', name: e.owner, mobile: e.mobile, email: e.email,
      city: 'Bengaluru', status: 'active',
    }).lastInsertRowid;

    businessIds[e.name] = insertBusiness.run({
      owner_id: ownerId, name: e.name, category: e.category, area: e.area, city: 'Bengaluru',
      contact_name: e.owner, registration_no: e.reg, document: e.doc,
      verification_status: e.status,
      doc_received: e.checks[0], contact_confirmed: e.checks[1], address_supplied: e.checks[2],
      submitted_at: e.submitted,
    }).lastInsertRowid;
  }

  // ── jobs ─────────────────────────────────────────────────────────────
  const jobs = [
    { biz: 'City Events Co.', title: 'Event crew', category: 'Events & hospitality',
      area: 'Indiranagar', km: 2.4, pay: 900, unit: 'day', duration: 'One-day',
      starts: 'Tomorrow', hours: '8 hours per day · 10 am – 6 pm', status: 'live',
      desc: 'Set up, guest assistance and pack-down for a corporate evening event.' },
    { biz: 'Green Basket', title: 'Store helper', category: 'Retail & sales',
      area: 'HSR Layout', km: 4.1, pay: 850, unit: 'day', duration: 'Short-term',
      starts: 'Mon, 4 Jan', hours: '8 hours per day · 10 am – 6 pm', status: 'live',
      desc: 'Shelf stocking, customer help and billing support across a two-week period.' },
    { biz: 'Urban Bites', title: 'Warehouse assistant', category: 'Delivery & logistics',
      area: 'Whitefield', km: 8.6, pay: 19500, unit: 'month', duration: 'One-month',
      starts: 'Mon, 4 Jan', hours: '9 hours per day · 9 am – 6 pm', status: 'live',
      desc: 'Order picking, packing and dispatch for a central kitchen operation.' },
    { biz: 'The Local Table', title: 'Banquet server', category: 'Events & hospitality',
      area: 'Koramangala', km: 3.2, pay: 1100, unit: 'day', duration: 'One-day',
      starts: 'Sat, 2 Jan', hours: '6 hours per day · 6 pm – 12 am', status: 'live',
      desc: 'Table service for a private banquet. Uniform provided.' },
    { biz: 'Green Basket', title: 'Delivery partner', category: 'Delivery & logistics',
      area: 'Jayanagar', km: 6.9, pay: 780, unit: 'day', duration: 'Short-term',
      starts: 'Fri, 1 Jan', hours: '7 hours per day · 11 am – 6 pm', status: 'live',
      desc: 'Local grocery delivery on a company two-wheeler.' },
    { biz: 'City Events Co.', title: 'Retail floor staff', category: 'Retail & sales',
      area: 'MG Road', km: 1.8, pay: 920, unit: 'day', duration: 'One-day',
      starts: 'Tomorrow', hours: '8 hours per day · 11 am – 7 pm', status: 'live',
      desc: 'Pop-up store staffing during a weekend brand activation.' },
    { biz: 'Urban Bites', title: 'Night shift packer', category: 'Delivery & logistics',
      area: 'Whitefield', km: 8.9, pay: 1100, unit: 'day', duration: 'Short-term',
      starts: 'Wed, 6 Jan', hours: '8 hours per night · 10 pm – 6 am', status: 'needs_review',
      desc: 'Overnight packing shift.' },
    { biz: 'City Events Co.', title: 'Promo staff', category: 'Events & hospitality',
      area: 'Indiranagar', km: 2.6, pay: 950, unit: 'day', duration: 'One-day',
      starts: 'Sun, 3 Jan', hours: '6 hours per day · 12 pm – 6 pm', status: 'needs_review',
      desc: 'Brand sampling and flyer distribution.' },
  ];

  const jobIds = jobs.map((j) =>
    insertJob.run({
      business_id: businessIds[j.biz], title: j.title, category: j.category,
      area: j.area, city: 'Bengaluru', distance_km: j.km, pay_amount: j.pay,
      pay_unit: j.unit, duration: j.duration, starts_on: j.starts, hours: j.hours,
      description: j.desc, status: j.status,
    }).lastInsertRowid,
  );

  // ── applications ─────────────────────────────────────────────────────
  const apply = db.prepare(
    'INSERT INTO applications (job_id, worker_id, status) VALUES (?, ?, ?)',
  );
  apply.run(jobIds[0], workerIds[0], 'shortlisted');
  apply.run(jobIds[0], workerIds[2], 'applied');
  apply.run(jobIds[1], workerIds[1], 'accepted');
  apply.run(jobIds[3], workerIds[3], 'applied');

  // ── conversations ────────────────────────────────────────────────────
  const employerOf = db.prepare(
    'SELECT owner_id FROM businesses WHERE id = (SELECT business_id FROM jobs WHERE id = ?)',
  );
  const convId = db.prepare(
    'INSERT INTO conversations (job_id, worker_id, employer_id) VALUES (?, ?, ?)',
  ).run(jobIds[0], workerIds[0], employerOf.get(jobIds[0]).owner_id).lastInsertRowid;

  const msg = db.prepare(
    'INSERT INTO messages (conversation_id, sender_id, body) VALUES (?, ?, ?)',
  );
  const employerId = employerOf.get(jobIds[0]).owner_id;
  msg.run(convId, employerId, 'Hi Arjun! Thanks for applying. Are you available for the full shift tomorrow?');
  msg.run(convId, workerIds[0], "Yes, I'm available from 10 am to 6 pm. Looking forward to it!");
  msg.run(convId, employerId, "Great. Please arrive 15 minutes early. I'll share the final details here.");

  // ── reports ──────────────────────────────────────────────────────────
  const report = db.prepare(
    `INSERT INTO reports (reference, reason, priority, status, detail, reporter_role, job_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  report.run('#RP-301', 'Misleading job description', 'High', 'open',
    'The shift hours shared in chat are different from those in the listing.', 'worker', jobIds[1]);
  report.run('#RP-302', 'Unresponsive employer', 'Medium', 'open',
    'No reply after the application was accepted.', 'worker', jobIds[0]);
  report.run('#RP-303', 'Duplicate listing', 'Low', 'resolved',
    'The same shift appears twice in search results.', 'employer', jobIds[2]);

  // ── disputes ─────────────────────────────────────────────────────────
  const dispute = db.prepare(
    `INSERT INTO disputes (case_ref, job_id, worker_id, business_id, amount, reason, status)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  const event = db.prepare(
    'INSERT INTO dispute_events (dispute_id, time_label, event, sort_order) VALUES (?, ?, ?, ?)',
  );

  const d1 = dispute.run('#TW-1042', jobIds[1], workerIds[3], businessIds['Green Basket'],
    750, 'Payment not received', 'under_review').lastInsertRowid;
  [['09:00', 'Worker checked in'], ['17:00', 'Shift marked complete'],
   ['18:30', 'Worker requested payment'], ['7 Dec', 'Case opened']]
    .forEach(([time, text], i) => event.run(d1, time, text, i));

  const d2 = dispute.run('#TW-1043', jobIds[0], workerIds[2], businessIds['City Events Co.'],
    900, 'Hours disputed', 'awaiting_evidence').lastInsertRowid;
  [['10:00', 'Worker checked in'], ['16:00', 'Employer marked early finish'],
   ['7 Dec', 'Case opened']]
    .forEach(([time, text], i) => event.run(d2, time, text, i));

  const d3 = dispute.run('#TW-1039', jobIds[2], workerIds[1], businessIds['Urban Bites'],
    800, 'Partial payment', 'resolved_worker').lastInsertRowid;
  [['09:00', 'Worker checked in'], ['18:00', 'Shift marked complete'],
   ['4 Dec', "Resolved in worker's favour"]]
    .forEach(([time, text], i) => event.run(d3, time, text, i));

  // ── completed shifts, for the analytics charts ───────────────────────
  const completion = db.prepare(
    'INSERT INTO shift_completions (job_id, day, completed) VALUES (?, ?, 1)',
  );
  const today = new Date();
  for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
    const d = new Date(today);
    d.setDate(d.getDate() - daysAgo);
    const iso = d.toISOString().slice(0, 10);
    const weekday = d.getDay();
    // Weekend peak, matching the shape in the design.
    const base = weekday === 6 ? 84 : weekday === 0 ? 56 : 38 + ((daysAgo * 7) % 26);
    for (let n = 0; n < base; n++) {
      completion.run(jobIds[n % jobIds.length], iso);
    }
  }
});

seed();

const count = (t) => db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;
console.log(`Seeded ${DB_PATH}`);
for (const t of ['users', 'businesses', 'jobs', 'applications', 'conversations',
                 'messages', 'reports', 'disputes', 'shift_completions']) {
  console.log(`  ${t.padEnd(18)} ${count(t)}`);
}
