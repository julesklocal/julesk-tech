import { escapeHtml, layout } from './html.mjs';

function statusPill(status) {
  return `<span class="pill ${escapeHtml(status)}">${escapeHtml(status)}</span>`;
}

function when(ts) {
  return ts ? new Date(ts).toLocaleString() : '—';
}

function forageRows(forages) {
  if (forages.length === 0) return '<tr><td colspan="4" class="muted">No forages yet.</td></tr>';
  return forages
    .map(
      (f) => `<tr>
      <td><a href="/forages/${f.id}">#${f.id}</a></td>
      <td><a href="/agents/${encodeURIComponent(f.agent_name)}">${escapeHtml(f.agent_name)}</a></td>
      <td>${statusPill(f.status)}</td>
      <td class="muted">${escapeHtml(when(f.created_at))}</td>
    </tr>`
    )
    .join('');
}

export function denPage({ tracks, agents, forages }) {
  const anyActive = forages.some((f) => ['pending', 'launched', 'running'].includes(f.status));
  const agentCards = agents
    .map(
      (a) => `<div class="stat" style="text-align:left">
      <div style="font-weight:700"><a href="/agents/${encodeURIComponent(a.name)}">${escapeHtml(a.display_name)}</a></div>
      <div class="muted" style="font-size:0.85rem">${escapeHtml(a.description || 'No description')}</div>
    </div>`
    )
    .join('');

  return layout({
    title: 'Den',
    autorefresh: anyActive,
    body: `
<h1>Den</h1>
<p class="subtitle">Your agent fleet at a glance${anyActive ? ' · <span class="muted">live, refreshing…</span>' : ''}</p>

<div class="grid">
  <div class="stat"><div class="v">${tracks.total}</div><div class="l">Forages</div></div>
  <div class="stat"><div class="v">${tracks.agents}</div><div class="l">Agents</div></div>
  <div class="stat"><div class="v">${tracks.successRate.toFixed(1)}%</div><div class="l">Success Rate</div></div>
  <div class="stat"><div class="v">$${tracks.spend.toFixed(2)}</div><div class="l">Total Spend</div></div>
</div>

<h2>Agents</h2>
<div class="grid">${agentCards || '<p class="muted">No agents defined yet. Drop a definition in <code>agents/definitions/</code>.</p>'}</div>

<h2>Recent forages</h2>
<table>
  <tr><th>Forage</th><th>Agent</th><th>Status</th><th>Started</th></tr>
  ${forageRows(forages)}
</table>
`
  });
}

export function agentsPage({ agents }) {
  const rows = agents
    .map(
      (a) => `<tr>
      <td><a href="/agents/${encodeURIComponent(a.name)}">${escapeHtml(a.display_name)}</a></td>
      <td class="muted">${escapeHtml(a.description || '')}</td>
      <td><code>${escapeHtml(a.trigger_type)}</code></td>
      <td>${a.instincts.map((i) => `<span class="tag">${escapeHtml(i)}</span>`).join('')}</td>
    </tr>`
    )
    .join('');

  return layout({
    title: 'Agents',
    body: `
<h1>Agents</h1>
<p class="subtitle">Defined by files in <code>agents/definitions/</code> + <code>agents/prompts/</code></p>
<table>
  <tr><th>Agent</th><th>Description</th><th>Cue</th><th>Instincts</th></tr>
  ${rows || '<tr><td colspan="4" class="muted">No agents defined.</td></tr>'}
</table>
`
  });
}

export function agentDetailPage({ agent, forages }) {
  return layout({
    title: agent.display_name,
    body: `
<h1>${escapeHtml(agent.display_name)}</h1>
<p class="subtitle">${escapeHtml(agent.description || '')}</p>

<div class="card">
  <p><strong>Cue:</strong> <code>${escapeHtml(agent.trigger_type)}</code>${agent.trigger_cron ? ` <code>${escapeHtml(agent.trigger_cron)}</code>` : ''}</p>
  <p><strong>Runtime:</strong> <code>${escapeHtml(agent.runtime)}</code></p>
  <p><strong>Instincts:</strong> ${agent.instincts.map((i) => `<span class="tag">${escapeHtml(i)}</span>`).join('') || '<span class="muted">none</span>'}</p>
  <form method="post" action="/agents/${encodeURIComponent(agent.name)}/run">
    <button type="submit">▶ Run forage</button>
  </form>
</div>

<h3>Prompt</h3>
<pre><code>${escapeHtml(agent.prompt || '(no prompt file)')}</code></pre>

<h2>Recent forages</h2>
<table>
  <tr><th>Forage</th><th>Agent</th><th>Status</th><th>Started</th></tr>
  ${forageRows(forages)}
</table>
`
  });
}

export function foragePage({ forage, agent, events }) {
  const active = ['pending', 'launched', 'running'].includes(forage.status);
  const eventHtml = events
    .map(
      (e) => `<div class="event">
      <span class="t">${escapeHtml(when(e.created_at))}</span>
      <span class="k">${escapeHtml(e.kind)}</span>
      <span>${escapeHtml(e.message)}</span>
    </div>`
    )
    .join('');

  return layout({
    title: `Forage #${forage.id}`,
    autorefresh: active,
    body: `
<h1>Forage #${forage.id} ${statusPill(forage.status)}</h1>
<p class="subtitle">
  <a href="/agents/${encodeURIComponent(forage.agent_name)}">${escapeHtml(agent ? agent.display_name : forage.agent_name)}</a>
  · cue: <code>${escapeHtml(forage.cue)}</code>
  · cost: $${forage.cost_usd.toFixed(2)}
  ${active ? '· <span class="muted">live, refreshing…</span>' : ''}
</p>

<div class="card">
  <p><strong>Created:</strong> ${escapeHtml(when(forage.created_at))}</p>
  <p><strong>Launched:</strong> ${escapeHtml(when(forage.launched_at))}</p>
  <p><strong>Finished:</strong> ${escapeHtml(when(forage.finished_at))}</p>
</div>

<h2>Timeline</h2>
<div class="card">${eventHtml || '<p class="muted">No events.</p>'}</div>
`
  });
}

export function tracksPage({ tracks }) {
  return layout({
    title: 'Tracks',
    body: `
<h1>Tracks</h1>
<p class="subtitle">Run metrics across the fleet</p>
<div class="grid">
  <div class="stat"><div class="v">${tracks.total}</div><div class="l">Total Forages</div></div>
  <div class="stat"><div class="v">${tracks.completed}</div><div class="l">Completed</div></div>
  <div class="stat"><div class="v">${tracks.failed}</div><div class="l">Failed</div></div>
  <div class="stat"><div class="v">${tracks.active}</div><div class="l">In Flight</div></div>
  <div class="stat"><div class="v">${tracks.successRate.toFixed(1)}%</div><div class="l">Success Rate</div></div>
  <div class="stat"><div class="v">${tracks.avgSeconds.toFixed(1)}s</div><div class="l">Avg Run Time</div></div>
  <div class="stat"><div class="v">$${tracks.spend.toFixed(2)}</div><div class="l">Total Spend</div></div>
  <div class="stat"><div class="v">$${tracks.costPerRun.toFixed(2)}</div><div class="l">Cost Per Run</div></div>
</div>
`
  });
}
