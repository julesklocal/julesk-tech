export function listForages(db, limit = 50) {
  return db.prepare('SELECT * FROM forages ORDER BY created_at DESC, id DESC LIMIT ?').all(limit);
}

export function listForagesForAgent(db, agentName, limit = 25) {
  return db
    .prepare('SELECT * FROM forages WHERE agent_name = ? ORDER BY created_at DESC, id DESC LIMIT ?')
    .all(agentName, limit);
}

export function getForage(db, id) {
  return db.prepare('SELECT * FROM forages WHERE id = ?').get(id) ?? null;
}

export function getForageEvents(db, id) {
  return db.prepare('SELECT * FROM forage_events WHERE forage_id = ? ORDER BY id').all(id);
}

// Tracks: aggregate run metrics for the analytics view.
export function tracks(db) {
  const row = db
    .prepare(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
         SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed,
         SUM(CASE WHEN status IN ('pending','launched','running') THEN 1 ELSE 0 END) AS active,
         COALESCE(SUM(cost_usd), 0) AS spend,
         COALESCE(AVG(CASE WHEN finished_at IS NOT NULL AND launched_at IS NOT NULL
           THEN (julianday(finished_at) - julianday(launched_at)) * 86400 END), 0) AS avg_seconds
       FROM forages`
    )
    .get();

  const finished = (row.completed || 0) + (row.failed || 0);
  const agentCount = db.prepare('SELECT COUNT(*) AS n FROM agents').get().n;

  return {
    total: row.total || 0,
    completed: row.completed || 0,
    failed: row.failed || 0,
    active: row.active || 0,
    agents: agentCount,
    spend: row.spend || 0,
    successRate: finished > 0 ? (row.completed / finished) * 100 : 0,
    costPerRun: row.total > 0 ? row.spend / row.total : 0,
    avgSeconds: row.avg_seconds || 0
  };
}
