import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomBytes } from 'node:crypto';
import { GUIDES } from './guides.mjs';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  escalated INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id),
  sender TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS replies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id),
  body TEXT NOT NULL,
  approved_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_messages_ticket ON messages(ticket_id);
CREATE INDEX IF NOT EXISTS idx_replies_ticket ON replies(ticket_id);
`;

export function openDatabase(path) {
  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true });
  }
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(SCHEMA);
  return db;
}

export function seedDemoData(db) {
  const count = db.prepare('SELECT COUNT(*) AS n FROM tickets').get().n;
  if (count > 0) return;

  const now = new Date().toISOString();
  const insertTicket = db.prepare(
    `INSERT INTO tickets (token, name, subject, category, status, escalated, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const insertMessage = db.prepare(
    `INSERT INTO messages (ticket_id, sender, body, created_at) VALUES (?, ?, ?, ?)`
  );

  const demoToken = randomBytes(18).toString('base64url');
  const result = insertTicket.run(
    demoToken,
    'Demo Customer',
    "Can't log in after password reset",
    'login',
    'open',
    0,
    now
  );
  insertMessage.run(
    Number(result.lastInsertRowid),
    'customer',
    "I reset my password an hour ago and I still can't sign in. It just says 'invalid credentials' every time.",
    now
  );

  return demoToken;
}

export function categories() {
  return Object.keys(GUIDES);
}

export function guideFor(category) {
  return GUIDES[category] ?? null;
}
