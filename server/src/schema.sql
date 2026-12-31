PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- ───────────────────────────────────────────────────────────── identity

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  role          TEXT    NOT NULL CHECK (role IN ('worker', 'employer', 'admin')),
  name          TEXT    NOT NULL,
  mobile        TEXT    NOT NULL UNIQUE,
  email         TEXT,
  city          TEXT,
  status        TEXT    NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  mobile_verified INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS worker_profiles (
  user_id      INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  skills       TEXT    NOT NULL DEFAULT '[]',   -- JSON array
  experience   TEXT    NOT NULL DEFAULT '',
  availability TEXT    NOT NULL DEFAULT '[]',   -- JSON array
  rating       REAL    NOT NULL DEFAULT 0,
  completed_jobs INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS otp_codes (
  mobile     TEXT PRIMARY KEY,
  code       TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ───────────────────────────────────────────────────────────── business

CREATE TABLE IF NOT EXISTS businesses (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id            INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name                TEXT    NOT NULL,
  category            TEXT    NOT NULL DEFAULT 'Other',
  area                TEXT    NOT NULL DEFAULT '',
  city                TEXT    NOT NULL DEFAULT 'Bengaluru',
  contact_name        TEXT    NOT NULL DEFAULT '',
  registration_no     TEXT    NOT NULL DEFAULT '',
  document            TEXT    NOT NULL DEFAULT '',
  verification_status TEXT    NOT NULL DEFAULT 'pending'
                      CHECK (verification_status IN ('pending', 'approved', 'needs_document')),
  doc_received        INTEGER NOT NULL DEFAULT 1,
  contact_confirmed   INTEGER NOT NULL DEFAULT 1,
  address_supplied    INTEGER NOT NULL DEFAULT 1,
  submitted_at        TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- ───────────────────────────────────────────────────────────── jobs

CREATE TABLE IF NOT EXISTS jobs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  title       TEXT    NOT NULL,
  category    TEXT    NOT NULL DEFAULT 'Other',
  area        TEXT    NOT NULL DEFAULT '',
  city        TEXT    NOT NULL DEFAULT 'Bengaluru',
  distance_km REAL    NOT NULL DEFAULT 0,
  pay_amount  INTEGER NOT NULL,
  pay_unit    TEXT    NOT NULL DEFAULT 'day' CHECK (pay_unit IN ('day', 'month')),
  duration    TEXT    NOT NULL CHECK (duration IN ('One-day', 'Short-term', 'One-month')),
  starts_on   TEXT    NOT NULL DEFAULT '',
  hours       TEXT    NOT NULL DEFAULT '',
  description TEXT    NOT NULL DEFAULT '',
  status      TEXT    NOT NULL DEFAULT 'live'
              CHECK (status IN ('live', 'needs_review', 'approved', 'removed', 'filled')),
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_jobs_status   ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_duration ON jobs(duration);

CREATE TABLE IF NOT EXISTS applications (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id     INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  worker_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status     TEXT    NOT NULL DEFAULT 'applied'
             CHECK (status IN ('applied', 'shortlisted', 'accepted', 'declined', 'completed')),
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (job_id, worker_id)
);

-- ───────────────────────────────────────────────────────────── messaging

CREATE TABLE IF NOT EXISTS conversations (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id      INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  worker_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  employer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (job_id, worker_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body            TEXT    NOT NULL,
  created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);

-- ───────────────────────────────────────────────────────────── trust & safety

CREATE TABLE IF NOT EXISTS reports (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  reference   TEXT    NOT NULL UNIQUE,
  reason      TEXT    NOT NULL,
  priority    TEXT    NOT NULL DEFAULT 'Medium' CHECK (priority IN ('High', 'Medium', 'Low')),
  status      TEXT    NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'escalated', 'resolved')),
  detail      TEXT    NOT NULL DEFAULT '',
  reporter_role TEXT  NOT NULL DEFAULT 'worker',
  job_id      INTEGER REFERENCES jobs(id) ON DELETE SET NULL,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS disputes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  case_ref    TEXT    NOT NULL UNIQUE,
  job_id      INTEGER REFERENCES jobs(id) ON DELETE SET NULL,
  worker_id   INTEGER REFERENCES users(id) ON DELETE SET NULL,
  business_id INTEGER REFERENCES businesses(id) ON DELETE SET NULL,
  amount      INTEGER NOT NULL DEFAULT 0,
  reason      TEXT    NOT NULL DEFAULT '',
  status      TEXT    NOT NULL DEFAULT 'under_review'
              CHECK (status IN ('under_review', 'awaiting_evidence', 'resolved_worker', 'resolved_employer')),
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS dispute_events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  dispute_id INTEGER NOT NULL REFERENCES disputes(id) ON DELETE CASCADE,
  time_label TEXT    NOT NULL,
  event      TEXT    NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- ───────────────────────────────────────────────────────────── analytics

CREATE TABLE IF NOT EXISTS shift_completions (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id    INTEGER REFERENCES jobs(id) ON DELETE SET NULL,
  day       TEXT    NOT NULL,          -- YYYY-MM-DD
  completed INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_completions_day ON shift_completions(day);
