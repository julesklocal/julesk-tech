import { setTimeout as sleep } from 'node:timers/promises';

// Stubbed local runtime. A real runtime would launch a container/microVM and
// stream callbacks; this simulates the same lifecycle (pending -> launched ->
// running -> completed) and event trail so the whole control plane and Den
// dashboard are exercisable end to end. Swap this module for a real executor
// later behind the same createForage/runForage contract.

function stepDelay() {
  return Number(process.env.WARREN_STEP_DELAY_MS ?? 350);
}

function addEvent(db, forageId, kind, message) {
  db.prepare(
    'INSERT INTO forage_events (forage_id, kind, message, created_at) VALUES (?, ?, ?, ?)'
  ).run(forageId, kind, message, new Date().toISOString());
}

function setStatus(db, forageId, status, extra = {}) {
  const cols = ['status = ?'];
  const vals = [status];
  if (extra.launched_at) {
    cols.push('launched_at = ?');
    vals.push(extra.launched_at);
  }
  if (extra.finished_at) {
    cols.push('finished_at = ?');
    vals.push(extra.finished_at);
  }
  if (extra.cost_usd !== undefined) {
    cols.push('cost_usd = ?');
    vals.push(extra.cost_usd);
  }
  vals.push(forageId);
  db.prepare(`UPDATE forages SET ${cols.join(', ')} WHERE id = ?`).run(...vals);
}

export function createForage(db, agentName, cue = 'manual') {
  const now = new Date().toISOString();
  const result = db
    .prepare('INSERT INTO forages (agent_name, status, cue, created_at) VALUES (?, ?, ?, ?)')
    .run(agentName, 'pending', cue, now);
  const id = Number(result.lastInsertRowid);
  addEvent(db, id, 'status', `Forage created from ${cue} cue`);
  return id;
}

export async function runForage(db, forageId, agent) {
  try {
    setStatus(db, forageId, 'launched', { launched_at: new Date().toISOString() });
    addEvent(db, forageId, 'status', `Launched on ${agent.runtime} runtime`);
    await sleep(stepDelay());

    setStatus(db, forageId, 'running');
    addEvent(db, forageId, 'status', 'Running');

    const instincts = agent.instincts.length ? agent.instincts : ['reasoning_step'];
    for (const instinct of instincts) {
      await sleep(stepDelay());
      addEvent(db, forageId, 'instinct', `Ran instinct: ${instinct}`);
    }

    await sleep(stepDelay());
    addEvent(db, forageId, 'output', `${agent.display_name} completed its forage and produced output.`);

    const cost = Math.round((0.04 + Math.random() * 0.26) * 100) / 100;
    setStatus(db, forageId, 'completed', { finished_at: new Date().toISOString(), cost_usd: cost });
    addEvent(db, forageId, 'status', `Completed · $${cost.toFixed(2)}`);
  } catch (err) {
    setStatus(db, forageId, 'failed', { finished_at: new Date().toISOString() });
    addEvent(db, forageId, 'status', `Failed: ${err.message}`);
  }
}
