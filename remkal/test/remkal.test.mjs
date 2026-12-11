import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseYaml } from '../src/yaml.mjs';
import { openDatabase } from '../src/db.mjs';
import { loadDefinitions, syncAgents, listAgents, getAgent } from '../src/agents.mjs';
import { createForage, runForage } from '../src/runtime.mjs';
import { getForage, getForageEvents, tracks } from '../src/forages.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

process.env.REMKAL_STEP_DELAY_MS = '0';

test('parseYaml handles the agent-def subset', () => {
  const def = parseYaml(`name: a\ntrigger:\n  type: cron\n  cron: "0 9 * * 1-5"\ninstincts:\n  - one\n  - two`);
  assert.equal(def.name, 'a');
  assert.equal(def.trigger.type, 'cron');
  assert.equal(def.trigger.cron, '0 9 * * 1-5');
  assert.deepEqual(def.instincts, ['one', 'two']);
});

test('loadDefinitions reads YAML defs and their prompts', () => {
  const agents = loadDefinitions(join(root, 'agents/definitions'), join(root, 'agents/prompts'));
  const names = agents.map((a) => a.name).sort();
  assert.ok(names.includes('code_groomer'));
  assert.ok(names.includes('audit_fixer'));
  const groomer = agents.find((a) => a.name === 'code_groomer');
  assert.match(groomer.prompt, /Code Groomer/);
  assert.ok(groomer.instincts.includes('gitlab_open_mrs'));
});

test('a forage runs end to end and updates tracks', async () => {
  const db = openDatabase(':memory:');
  syncAgents(db, loadDefinitions(join(root, 'agents/definitions'), join(root, 'agents/prompts')));
  assert.equal(listAgents(db).length >= 2, true);

  const agent = getAgent(db, 'code_groomer');
  const id = createForage(db, agent.name, 'manual');
  assert.equal(getForage(db, id).status, 'pending');

  await runForage(db, id, agent);

  const forage = getForage(db, id);
  assert.equal(forage.status, 'completed');
  assert.ok(forage.cost_usd > 0);
  assert.ok(forage.launched_at && forage.finished_at);

  const events = getForageEvents(db, id);
  assert.ok(events.some((e) => e.kind === 'instinct' && /gitlab_open_mrs/.test(e.message)));
  assert.ok(events.some((e) => e.kind === 'output'));

  const t = tracks(db);
  assert.equal(t.total, 1);
  assert.equal(t.completed, 1);
  assert.equal(t.successRate, 100);
});
