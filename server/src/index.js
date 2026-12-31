import express from 'express';
import cors from 'cors';

import { migrate, DB_PATH } from './db.js';
import { attachUser } from './lib/auth.js';

import { authRouter } from './routes/auth.js';
import { jobsRouter } from './routes/jobs.js';
import { workerRouter } from './routes/worker.js';
import { employerRouter } from './routes/employer.js';
import { applicationsRouter } from './routes/applications.js';
import { conversationsRouter } from './routes/conversations.js';
import { adminRouter } from './routes/admin.js';

migrate();

const app = express();
const PORT = Number(process.env.PORT ?? 4000);

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(attachUser);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'tempwage-api', db: DB_PATH });
});

app.use('/api/auth', authRouter);
app.use('/api/jobs', jobsRouter);
app.use('/api/worker', workerRouter);
app.use('/api/employer', employerRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/conversations', conversationsRouter);
app.use('/api/admin', adminRouter);

app.use((req, res) => {
  res.status(404).json({ error: `No route for ${req.method} ${req.path}` });
});

// Express 5 forwards async rejections here.
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status ?? 500;
  res.status(status).json({
    error: status === 500 ? 'Something went wrong on our side.' : err.message,
  });
});

app.listen(PORT, () => {
  console.log(`TempWage API listening on http://localhost:${PORT}`);
});
