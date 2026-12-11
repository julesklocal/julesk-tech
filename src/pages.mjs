import { escapeHtml, layout } from './html.mjs';
import { GUIDES } from './guides.mjs';

function categoryOptions(selected) {
  return Object.entries(GUIDES)
    .map(
      ([value, g]) =>
        `<option value="${escapeHtml(value)}" ${value === selected ? 'selected' : ''}>${escapeHtml(g.label)}</option>`
    )
    .join('');
}

export function newTicketPage({ error } = {}) {
  return layout({
    title: 'julesk.tech support',
    body: `
<h1>Get help</h1>
${error ? `<div class="error">${escapeHtml(error)}</div>` : ''}
<form method="post" action="/tickets" class="card">
  <label for="name">Your name</label>
  <input id="name" name="name" required maxlength="120">

  <label for="subject">Subject</label>
  <input id="subject" name="subject" required maxlength="160">

  <label for="category">Category</label>
  <select id="category" name="category">${categoryOptions('other')}</select>

  <label for="message">What's going on?</label>
  <textarea id="message" name="message" required maxlength="4000"></textarea>

  <button type="submit">Submit request</button>
</form>
<p><a href="/staff">Staff sign in</a></p>
`
  });
}

export function ticketCreatedPage({ token }) {
  const link = `/t/${encodeURIComponent(token)}`;
  return layout({
    title: 'Request submitted',
    body: `
<h1>Thanks — we've got it</h1>
<div class="card">
  <p>Save this private link to check for replies. It is not emailed to you and cannot be recovered if lost.</p>
  <p><code>${escapeHtml(link)}</code></p>
  <a href="${escapeHtml(link)}"><button type="button">Go to my request</button></a>
</div>
`
  });
}

function timelineHtml(timeline, staffName) {
  if (timeline.length === 0) return '';
  return timeline
    .map((item) => {
      const who = item.kind === 'staff' ? escapeHtml(staffName) : 'You';
      return `<div class="msg ${item.kind}">
        <div class="meta">${who} · ${escapeHtml(new Date(item.created_at).toLocaleString())}</div>
        <div>${escapeHtml(item.body).replace(/\n/g, '<br>')}</div>
      </div>`;
    })
    .join('\n');
}

export function ticketViewPage({ ticket, timeline, staffName, notice }) {
  return layout({
    title: `Request: ${ticket.subject}`,
    body: `
<h1>${escapeHtml(ticket.subject)}</h1>
<p class="meta">Status: ${escapeHtml(ticket.status)}</p>
${notice ? `<div class="flash">${escapeHtml(notice)}</div>` : ''}
${timelineHtml(timeline, staffName)}
<form method="post" action="/t/${encodeURIComponent(ticket.token)}/messages" class="card">
  <label for="body">Add more detail</label>
  <textarea id="body" name="body" required maxlength="4000"></textarea>
  <button type="submit">Send</button>
</form>
`
  });
}

export function staffLoginPage({ error } = {}) {
  return layout({
    title: 'Staff sign in',
    body: `
<h1>Staff sign in</h1>
${error ? `<div class="error">${escapeHtml(error)}</div>` : ''}
<form method="post" action="/staff/login" class="card">
  <label for="username">Username</label>
  <input id="username" name="username" value="staff" required>
  <label for="password">Password</label>
  <input id="password" type="password" name="password" required>
  <button type="submit">Sign in</button>
</form>
`
  });
}

function statusPill(ticket) {
  const pills = [`<span class="pill">${escapeHtml(ticket.status)}</span>`];
  if (ticket.escalated) pills.push('<span class="pill escalated">escalated</span>');
  return pills.join('');
}

export function staffQueuePage({ tickets }) {
  const rows = tickets
    .map(
      (t) => `<tr>
      <td><a href="/staff/tickets/${t.id}">${escapeHtml(t.subject)}</a></td>
      <td>${escapeHtml(t.name)}</td>
      <td>${escapeHtml(GUIDES[t.category]?.label ?? t.category)}</td>
      <td>${statusPill(t)}</td>
      <td>${escapeHtml(new Date(t.created_at).toLocaleString())}</td>
    </tr>`
    )
    .join('\n');

  return layout({
    title: 'Staff queue · Otter',
    nav: '<form method="post" action="/staff/logout" style="display:inline"><button class="secondary" type="submit">Sign out</button></form>',
    body: `
<h1>Queue</h1>
${tickets.length === 0 ? '<p>No requests yet.</p>' : `<table>
  <tr><th>Subject</th><th>Customer</th><th>Category</th><th>Status</th><th>Opened</th></tr>
  ${rows}
</table>`}
`
  });
}

export function staffTicketPage({ ticket, timeline, draft, staffName, notice }) {
  return layout({
    title: `Staff · ${ticket.subject}`,
    nav: '<a href="/staff">Queue</a>',
    body: `
<h1>${escapeHtml(ticket.subject)}</h1>
<p class="meta">From ${escapeHtml(ticket.name)} · ${escapeHtml(GUIDES[ticket.category]?.label ?? ticket.category)} ${statusPill(ticket)}</p>
${notice ? `<div class="flash">${escapeHtml(notice)}</div>` : ''}

<h3>Conversation</h3>
${timelineHtml(timeline, staffName)}

<form method="post" action="/staff/tickets/${ticket.id}/escalate" style="display:inline">
  <input type="hidden" name="escalated" value="${ticket.escalated ? '0' : '1'}">
  <button class="${ticket.escalated ? 'secondary' : 'danger'}" type="submit">${ticket.escalated ? 'Un-escalate' : 'Escalate (Lynx)'}</button>
</form>

<div class="card">
  <h3>Fox's draft reply</h3>
  <p class="meta">Edit before approving. Approving makes this visible to the customer under "${escapeHtml(staffName)}".</p>
  <form method="post" action="/staff/tickets/${ticket.id}/approve">
    <textarea name="body" required maxlength="4000">${escapeHtml(draft)}</textarea>
    <button type="submit">Approve &amp; send</button>
  </form>
</div>
`
  });
}
