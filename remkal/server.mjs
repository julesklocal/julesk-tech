import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { openDatabase } from './src/db.mjs';
import { loadDefinitions, syncAgents, listAgents, getAgent } from './src/agents.mjs';
import { createForage, runForage } from './src/runtime.mjs';
import {
  listForages,
  listForagesForAgent,
  getForage,
  getForageEvents,
  tracks
} from './src/forages.mjs';
import { redirect, notFound } from './src/http-helpers.mjs';
import { denPage, agentsPage, agentDetailPage, foragePage, tracksPage } from './src/pages.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 4000);
const DATABASE_PATH = process.env.DATABASE_PATH || join(__dirname, 'data/remkal.sqlite');
const DEFINITIONS_DIR = process.env.REMKAL_DEFINITIONS_DIR || join(__dirname, 'agents/definitions');
const PROMPTS_DIR = process.env.REMKAL_PROMPTS_DIR || join(__dirname, 'agents/prompts');

const db = openDatabase(DATABASE_PATH);
syncAgents(db, loadDefinitions(DEFINITIONS_DIR, PROMPTS_DIR));

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(body);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = url;
  const method = req.method;

  try {
    if (method === 'GET' && pathname === '/') {
      return send(res, 200, denPage({ tracks: tracks(db), agents: listAgents(db), forages: listForages(db, 15) }));
    }

    if (method === 'GET' && pathname === '/agents') {
      return send(res, 200, agentsPage({ agents: listAgents(db) }));
    }

    if (method === 'GET' && pathname === '/tracks') {
      return send(res, 200, tracksPage({ tracks: tracks(db) }));
    }

    const agentMatch = pathname.match(/^\/agents\/([^/]+)$/);
    if (agentMatch && method === 'GET') {
      const agent = getAgent(db, decodeURIComponent(agentMatch[1]));
      if (!agent) return notFound(res);
      return send(res, 200, agentDetailPage({ agent, forages: listForagesForAgent(db, agent.name) }));
    }

    const runMatch = pathname.match(/^\/agents\/([^/]+)\/run$/);
    if (runMatch && method === 'POST') {
      const agent = getAgent(db, decodeURIComponent(runMatch[1]));
      if (!agent) return notFound(res);
      const forageId = createForage(db, agent.name, 'manual');
      // Fire and forget: the stub runtime advances the forage asynchronously.
      runForage(db, forageId, agent).catch((err) => console.error('forage error', err));
      return redirect(res, `/forages/${forageId}`);
    }

    const forageMatch = pathname.match(/^\/forages\/(\d+)$/);
    if (forageMatch && method === 'GET') {
      const forage = getForage(db, Number(forageMatch[1]));
      if (!forage) return notFound(res);
      return send(
        res,
        200,
        foragePage({ forage, agent: getAgent(db, forage.agent_name), events: getForageEvents(db, forage.id) })
      );
    }

    return notFound(res);
  } catch (err) {
    console.error(err);
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Something went wrong.');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`RemKal listening on http://${HOST}:${PORT}`);
});
