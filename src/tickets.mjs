import { randomBytes } from 'node:crypto';

export function createTicket(db, { name, subject, category, message }) {
  const now = new Date().toISOString();
  const token = randomBytes(18).toString('base64url');
  const result = db
    .prepare(
      `INSERT INTO tickets (token, name, subject, category, status, escalated, created_at)
       VALUES (?, ?, ?, ?, 'open', 0, ?)`
    )
    .run(token, name, subject, category, now);
  const ticketId = Number(result.lastInsertRowid);
  db.prepare(`INSERT INTO messages (ticket_id, sender, body, created_at) VALUES (?, 'customer', ?, ?)`).run(
    ticketId,
    message,
    now
  );
  return { id: ticketId, token };
}

export function getTicketByToken(db, token) {
  return db.prepare('SELECT * FROM tickets WHERE token = ?').get(token) ?? null;
}

export function getTicketById(db, id) {
  return db.prepare('SELECT * FROM tickets WHERE id = ?').get(id) ?? null;
}

export function listTickets(db) {
  return db
    .prepare(
      `SELECT * FROM tickets ORDER BY escalated DESC, status = 'open' DESC, created_at DESC`
    )
    .all();
}

export function addCustomerMessage(db, ticketId, body) {
  const now = new Date().toISOString();
  db.prepare(`INSERT INTO messages (ticket_id, sender, body, created_at) VALUES (?, 'customer', ?, ?)`).run(
    ticketId,
    body,
    now
  );
  db.prepare(`UPDATE tickets SET status = 'open' WHERE id = ?`).run(ticketId);
}

export function approveReply(db, ticketId, body) {
  const now = new Date().toISOString();
  db.prepare(`INSERT INTO replies (ticket_id, body, approved_at) VALUES (?, ?, ?)`).run(ticketId, body, now);
  db.prepare(`UPDATE tickets SET status = 'replied' WHERE id = ?`).run(ticketId);
}

export function setEscalated(db, ticketId, escalated) {
  db.prepare('UPDATE tickets SET escalated = ? WHERE id = ?').run(escalated ? 1 : 0, ticketId);
}

export function getTimeline(db, ticketId) {
  const messages = db
    .prepare(`SELECT 'customer' AS kind, body, created_at FROM messages WHERE ticket_id = ?`)
    .all(ticketId);
  const replies = db
    .prepare(`SELECT 'staff' AS kind, body, approved_at AS created_at FROM replies WHERE ticket_id = ?`)
    .all(ticketId);
  return [...messages, ...replies].sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export function latestCustomerMessage(db, ticketId) {
  return db
    .prepare(`SELECT body FROM messages WHERE ticket_id = ? ORDER BY created_at DESC LIMIT 1`)
    .get(ticketId);
}
