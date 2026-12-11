import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS agents (
  name TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  trigger_type TEXT NOT NULL DEFAULT 'manual',
  trigger_cron TEXT,
  runtime TEXT NOT NULL DEFAULT 'local',
  instincts_json TEXT NOT NULL DEFAULT '[]',
  prompt TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS forages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_name TEXT NOT NULL REFERENCES agents(name),
  status TEXT NOT NULL DEFAULT 'pending',
  cue TEXT NOT NULL DEFAULT 'manual',
  cost_usd REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  launched_at TEXT,
  finished_at TEXT
);

CREATE TABLE IF NOT EXISTS forage_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  forage_id INTEGER NOT NULL REFERENCES forages(id),
  kind TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_forages_agent ON forages(agent_name);
CREATE INDEX IF NOT EXISTS idx_events_forage ON forage_events(forage_id);
`;

export function openDatabase(path) {
  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true });
  }
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  return db;
}
