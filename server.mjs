import { createServer } from 'node:http';
import { openDatabase, seedDemoData, categories } from './src/db.mjs';
import {
  createTicket,
  getTicketByToken,
  getTicketById,
  listTickets,
  addCustomerMessage,
  approveReply,
  setEscalated,
  getTimeline
} from './src/tickets.mjs';
import { draftReply } from './src/fox.mjs';
import { readFormBody, redirect, notFound } from './src/http-helpers.mjs';
import { constantTimeEquals, isStaffAuthenticated, logInStaff, logOutStaff } from './src/auth.mjs';
import {
  newTicketPage,
  ticketCreatedPage,
  ticketViewPage,
  staffLoginPage,
  staffQueuePage,
  staffTicketPage
} from './src/pages.mjs';

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 3000);
const STAFF_PASSWORD = process.env.STAFF_PASSWORD;
const STAFF_NAME = process.env.STAFF_NAME || 'Support Team';
const DATABASE_PATH = process.env.DATABASE_PATH || 'data/app.sqlite';
const APP_ORIGIN = process.env.APP_ORIGIN || '';
const SECURE_COOKIES = APP_ORIGIN.startsWith('https://');

if (!STAFF_PASSWORD || STAFF_PASSWORD.length < 16) {
  console.error('STAFF_PASSWORD must be set to a value of at least 16 characters.');
  process.exit(1);
}

const db = openDatabase(DATABASE_PATH);
if (process.env.SEED_DEMO === '1') {
  seedDemoData(db);
}

function send(res, status, body, contentType = 'text/html; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': contentType });
  res.end(body);
}

function requireStaff(req, res) {
  if (!isStaffAuthenticated(req)) {
    redirect(res, '/staff/login');
    return false;
  }
  return true;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = url;
  const method = req.method;

  try {
    // --- Customer portal ---
    if (method === 'GET' && pathname === '/') {
      return send(res, 200, newTicketPage());
    }

    if (method === 'POST' && pathname === '/tickets') {
      const form = await readFormBody(req);
      const name = (form.get('name') || '').trim();
      const subject = (form.get('subject') || '').trim();
      const category = form.get('category') || '';
      const message = (form.get('message') || '').trim();

      if (!name || !subject || !message || !categories().includes(category)) {
        return send(res, 400, newTicketPage({ error: 'Please fill in every field with a valid category.' }));
      }

      const ticket = createTicket(db, { name, subject, category, message });
      return send(res, 200, ticketCreatedPage({ token: ticket.token }));
    }

    const ticketMatch = pathname.match(/^\/t\/([^/]+)$/);
    if (ticketMatch && method === 'GET') {
      const ticket = getTicketByToken(db, ticketMatch[1]);
      if (!ticket) return notFound(res);
      const timeline = getTimeline(db, ticket.id);
      const notice = url.searchParams.get('sent') ? 'Sent.' : null;
      return send(res, 200, ticketViewPage({ ticket, timeline, staffName: STAFF_NAME, notice }));
    }

    const ticketMessageMatch = pathname.match(/^\/t\/([^/]+)\/messages$/);
    if (ticketMessageMatch && method === 'POST') {
      const ticket = getTicketByToken(db, ticketMessageMatch[1]);
      if (!ticket) return notFound(res);
      const form = await readFormBody(req);
      const body = (form.get('body') || '').trim();
      if (body) addCustomerMessage(db, ticket.id, body);
      return redirect(res, `/t/${encodeURIComponent(ticket.token)}?sent=1`);
    }

    // --- Staff auth ---
    if (method === 'GET' && pathname === '/staff/login') {
      if (isStaffAuthenticated(req)) return redirect(res, '/staff');
      return send(res, 200, staffLoginPage());
    }

    if (method === 'POST' && pathname === '/staff/login') {
      const form = await readFormBody(req);
      const username = form.get('username') || '';
      const password = form.get('password') || '';
      if (constantTimeEquals(username, 'staff') && constantTimeEquals(password, STAFF_PASSWORD)) {
        logInStaff(res, SECURE_COOKIES);
        return redirect(res, '/staff');
      }
      return send(res, 401, staffLoginPage({ error: 'Incorrect username or password.' }));
    }

    if (method === 'POST' && pathname === '/staff/logout') {
      logOutStaff(req, res, SECURE_COOKIES);
      return redirect(res, '/staff/login');
    }

    // --- Staff workspace (Otter/Owl/Fox/Lynx) ---
    if (method === 'GET' && pathname === '/staff') {
      if (!requireStaff(req, res)) return;
      return send(res, 200, staffQueuePage({ tickets: listTickets(db) }));
    }

    const staffTicketMatch = pathname.match(/^\/staff\/tickets\/(\d+)$/);
    if (staffTicketMatch && method === 'GET') {
      if (!requireStaff(req, res)) return;
      const ticket = getTicketById(db, Number(staffTicketMatch[1]));
      if (!ticket) return notFound(res);
      const timeline = getTimeline(db, ticket.id);
      const draft = draftReply({ ticket, staffName: STAFF_NAME });
      const notice = url.searchParams.get('approved') ? 'Reply approved and sent.' : null;
      return send(res, 200, staffTicketPage({ ticket, timeline, draft, staffName: STAFF_NAME, notice }));
    }

    const approveMatch = pathname.match(/^\/staff\/tickets\/(\d+)\/approve$/);
    if (approveMatch && method === 'POST') {
      if (!requireStaff(req, res)) return;
      const ticket = getTicketById(db, Number(approveMatch[1]));
      if (!ticket) return notFound(res);
      const form = await readFormBody(req);
      const body = (form.get('body') || '').trim();
      if (body) approveReply(db, ticket.id, body);
      return redirect(res, `/staff/tickets/${ticket.id}?approved=1`);
    }

    const escalateMatch = pathname.match(/^\/staff\/tickets\/(\d+)\/escalate$/);
    if (escalateMatch && method === 'POST') {
      if (!requireStaff(req, res)) return;
      const ticket = getTicketById(db, Number(escalateMatch[1]));
      if (!ticket) return notFound(res);
      const form = await readFormBody(req);
      setEscalated(db, ticket.id, form.get('escalated') === '1');
      return redirect(res, `/staff/tickets/${ticket.id}`);
    }

    return notFound(res);
  } catch (err) {
    console.error(err);
    send(res, 500, 'Something went wrong.', 'text/plain');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`julesk.tech listening on http://${HOST}:${PORT}`);
});
