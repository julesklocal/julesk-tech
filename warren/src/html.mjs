export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

const STYLE = `
  :root {
    --bg:#0f1117; --surface:#1a1d27; --surface2:#232736; --border:#2e3346;
    --text:#e2e4eb; --muted:#8b8fa3; --accent:#6366f1; --accent2:#818cf8;
    --green:#22c55e; --amber:#f59e0b; --red:#ef4444; --blue:#3b82f6;
  }
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;
    background:var(--bg); color:var(--text); line-height:1.6; padding:2rem; max-width:1100px; margin:0 auto; }
  a { color:var(--accent2); text-decoration:none; }
  a:hover { text-decoration:underline; }
  header { display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem;
    padding-bottom:1rem; border-bottom:1px solid var(--border); }
  .brand { font-size:1.4rem; font-weight:700; color:var(--accent2); }
  nav a { margin-left:1.25rem; color:var(--muted); font-weight:600; font-size:0.9rem; }
  nav a:hover { color:var(--text); text-decoration:none; }
  h1 { font-size:1.8rem; margin-bottom:0.25rem; }
  h2 { font-size:1.3rem; margin:2rem 0 1rem; padding-bottom:0.4rem; border-bottom:1px solid var(--border); color:var(--accent2); }
  h3 { font-size:1.05rem; margin:1.25rem 0 0.5rem; }
  p { margin-bottom:0.6rem; }
  .subtitle { color:var(--muted); margin-bottom:1.5rem; }
  .card { background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:1.1rem; margin-bottom:1rem; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:1rem; margin-bottom:1rem; }
  .stat { background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:1rem; text-align:center; }
  .stat .v { font-size:1.6rem; font-weight:700; color:var(--accent2); }
  .stat .l { font-size:0.78rem; color:var(--muted); margin-top:0.25rem; text-transform:uppercase; letter-spacing:0.04em; }
  code { background:var(--surface2); padding:0.12em 0.4em; border-radius:4px; font-family:'SF Mono','Fira Code',Consolas,monospace; font-size:0.88em; color:var(--accent2); }
  pre { background:var(--surface2); border:1px solid var(--border); border-radius:8px; padding:1rem; overflow-x:auto; margin-bottom:1rem; font-size:0.85rem; }
  pre code { background:none; padding:0; color:var(--text); }
  table { width:100%; border-collapse:collapse; font-size:0.9rem; margin-bottom:1rem; }
  th,td { padding:0.55rem 0.7rem; text-align:left; border-bottom:1px solid var(--border); }
  th { background:var(--surface2); color:var(--muted); font-size:0.78rem; text-transform:uppercase; letter-spacing:0.04em; }
  tr:hover td { background:var(--surface); }
  ul,ol { margin-left:1.4rem; margin-bottom:0.6rem; }
  button { padding:0.55rem 1.1rem; font-size:0.95rem; border:none; border-radius:6px; background:var(--accent); color:white; cursor:pointer; font-weight:600; }
  button:hover { background:var(--accent2); }
  .pill { display:inline-block; padding:0.15em 0.6em; border-radius:999px; font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:0.03em; }
  .pill.completed { background:rgba(34,197,94,0.16); color:var(--green); }
  .pill.running, .pill.launched, .pill.pending { background:rgba(245,158,11,0.16); color:var(--amber); }
  .pill.failed { background:rgba(239,68,68,0.16); color:var(--red); }
  .tag { display:inline-block; background:var(--surface2); border:1px solid var(--border); color:var(--accent2); padding:0.12em 0.5em; border-radius:4px; font-size:0.8rem; margin:0 0.25rem 0.25rem 0; font-family:'SF Mono',monospace; }
  .event { display:flex; gap:0.75rem; padding:0.5rem 0; border-bottom:1px solid var(--border); font-size:0.9rem; }
  .event .t { color:var(--muted); font-size:0.8rem; white-space:nowrap; }
  .event .k { color:var(--accent2); font-size:0.72rem; text-transform:uppercase; width:72px; flex-shrink:0; }
  .muted { color:var(--muted); }
  @media (max-width:600px){ body{padding:1rem;} header{flex-direction:column; align-items:flex-start; gap:0.5rem;} nav a{margin:0 1rem 0 0;} }
`;

export function layout({ title, body, autorefresh = false }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} · Warren</title>
${autorefresh ? '<meta http-equiv="refresh" content="2">' : ''}
<style>${STYLE}</style>
</head>
<body>
<header>
  <a class="brand" href="/">🐇 Warren</a>
  <nav>
    <a href="/">Den</a>
    <a href="/agents">Agents</a>
    <a href="/tracks">Tracks</a>
  </nav>
</header>
${body}
</body>
</html>`;
}
