import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { parseYaml } from './yaml.mjs';

// Agent definitions live as files on disk — two per agent, matching Orbit's
// model: a definition (YAML or JSON) and a prompt (.md). The files are the
// source of truth; syncAgents mirrors them into the DB on startup.
export function loadDefinitions(definitionsDir, promptsDir) {
  if (!existsSync(definitionsDir)) return [];
  const agents = [];

  for (const file of readdirSync(definitionsDir).sort()) {
    const ext = extname(file).toLowerCase();
    if (!['.yaml', '.yml', '.json'].includes(ext)) continue;

    const raw = readFileSync(join(definitionsDir, file), 'utf8');
    const def = ext === '.json' ? JSON.parse(raw) : parseYaml(raw);
    const name = def.name || basename(file, ext);

    const promptPath = join(promptsDir, `${name}.md`);
    const prompt = existsSync(promptPath) ? readFileSync(promptPath, 'utf8') : '';

    const trigger = def.trigger || {};
    agents.push({
      name,
      display_name: def.display_name || name,
      description: def.description || '',
      trigger_type: trigger.type || 'manual',
      trigger_cron: trigger.cron || null,
      runtime: def.runtime || 'local',
      instincts: Array.isArray(def.instincts) ? def.instincts : [],
      prompt
    });
  }
  return agents;
}

export function syncAgents(db, agents) {
  const upsert = db.prepare(`
    INSERT INTO agents (name, display_name, description, trigger_type, trigger_cron, runtime, instincts_json, prompt, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(name) DO UPDATE SET
      display_name = excluded.display_name,
      description = excluded.description,
      trigger_type = excluded.trigger_type,
      trigger_cron = excluded.trigger_cron,
      runtime = excluded.runtime,
      instincts_json = excluded.instincts_json,
      prompt = excluded.prompt,
      updated_at = excluded.updated_at
  `);
  const now = new Date().toISOString();
  for (const a of agents) {
    upsert.run(
      a.name,
      a.display_name,
      a.description,
      a.trigger_type,
      a.trigger_cron,
      a.runtime,
      JSON.stringify(a.instincts),
      a.prompt,
      now
    );
  }
}

function hydrate(row) {
  if (!row) return null;
  return { ...row, instincts: JSON.parse(row.instincts_json) };
}

export function listAgents(db) {
  return db.prepare('SELECT * FROM agents ORDER BY display_name').all().map(hydrate);
}

export function getAgent(db, name) {
  return hydrate(db.prepare('SELECT * FROM agents WHERE name = ?').get(name));
}
