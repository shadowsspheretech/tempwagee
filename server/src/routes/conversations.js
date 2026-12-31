import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../lib/auth.js';
import { toConversation, toMessage } from '../lib/serialize.js';

export const conversationsRouter = Router();

conversationsRouter.use(requireAuth);

/** Threads this user takes part in, newest activity first. */
conversationsRouter.get('/', (req, res) => {
  const rows = db.prepare(
    `SELECT c.*, j.title AS job_title,
            CASE WHEN c.worker_id = @me THEN emp.name ELSE wrk.name END AS counterpart_name,
            (SELECT body FROM messages m WHERE m.conversation_id = c.id
             ORDER BY m.id DESC LIMIT 1) AS last_message,
            (SELECT created_at FROM messages m WHERE m.conversation_id = c.id
             ORDER BY m.id DESC LIMIT 1) AS last_message_at
     FROM conversations c
     JOIN jobs j ON j.id = c.job_id
     JOIN users wrk ON wrk.id = c.worker_id
     JOIN users emp ON emp.id = c.employer_id
     WHERE c.worker_id = @me OR c.employer_id = @me
     ORDER BY COALESCE(last_message_at, c.created_at) DESC`,
  ).all({ me: req.user.id });

  res.json({ conversations: rows.map(toConversation) });
});

const loadThread = (id, userId) =>
  db.prepare(
    `SELECT c.*, j.title AS job_title,
            CASE WHEN c.worker_id = @me THEN emp.name ELSE wrk.name END AS counterpart_name
     FROM conversations c
     JOIN jobs j ON j.id = c.job_id
     JOIN users wrk ON wrk.id = c.worker_id
     JOIN users emp ON emp.id = c.employer_id
     WHERE c.id = @id AND (c.worker_id = @me OR c.employer_id = @me)`,
  ).get({ id, me: userId });

conversationsRouter.get('/:id/messages', (req, res) => {
  const thread = loadThread(req.params.id, req.user.id);
  if (!thread) return res.status(404).json({ error: 'That conversation is not available.' });

  const rows = db.prepare(
    `SELECT m.*, u.name AS sender_name FROM messages m
     JOIN users u ON u.id = m.sender_id
     WHERE m.conversation_id = ? ORDER BY m.id ASC`,
  ).all(thread.id);

  res.json({ conversation: toConversation(thread), messages: rows.map(toMessage) });
});

conversationsRouter.post('/:id/messages', (req, res) => {
  const thread = loadThread(req.params.id, req.user.id);
  if (!thread) return res.status(404).json({ error: 'That conversation is not available.' });

  const body = String(req.body?.body ?? '').trim();
  if (!body) return res.status(400).json({ error: 'Write a message first.' });
  if (body.length > 2000) return res.status(400).json({ error: 'That message is too long.' });

  const info = db.prepare(
    'INSERT INTO messages (conversation_id, sender_id, body) VALUES (?, ?, ?)',
  ).run(thread.id, req.user.id, body);

  const row = db.prepare(
    `SELECT m.*, u.name AS sender_name FROM messages m
     JOIN users u ON u.id = m.sender_id WHERE m.id = ?`,
  ).get(info.lastInsertRowid);

  res.status(201).json({ message: toMessage(row) });
});
