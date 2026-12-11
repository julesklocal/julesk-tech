export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

const BASE_STYLE = `
  :root { color-scheme: light dark; }
  body { font: 16px/1.5 -apple-system, system-ui, sans-serif; max-width: 760px; margin: 2rem auto; padding: 0 1rem; }
  header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 1.5rem; }
  header a { text-decoration: none; font-weight: 600; }
  .card { border: 1px solid #8884; border-radius: 10px; padding: 1.25rem; margin-bottom: 1rem; }
  label { display: block; font-weight: 600; margin: 0.75rem 0 0.25rem; }
  input, select, textarea { width: 100%; padding: 0.5rem; font-size: 1rem; border: 1px solid #8886; border-radius: 6px; box-sizing: border-box; }
  textarea { min-height: 8rem; font-family: inherit; }
  button { margin-top: 1rem; padding: 0.6rem 1.2rem; font-size: 1rem; border: none; border-radius: 6px; background: #2563eb; color: white; cursor: pointer; }
  button.secondary { background: #6b7280; }
  button.danger { background: #b91c1c; }
  .msg { padding: 0.75rem 1rem; border-radius: 8px; margin-bottom: 0.75rem; }
  .msg.customer { background: #8884; }
  .msg.staff { background: #2563eb22; }
  .meta { font-size: 0.85rem; opacity: 0.7; margin-bottom: 0.25rem; }
  .flash { background: #16a34a22; border: 1px solid #16a34a55; padding: 0.75rem 1rem; border-radius: 8px; margin-bottom: 1rem; }
  .error { background: #b91c1c22; border: 1px solid #b91c1c55; padding: 0.75rem 1rem; border-radius: 8px; margin-bottom: 1rem; }
  .pill { display: inline-block; font-size: 0.75rem; padding: 0.15rem 0.5rem; border-radius: 999px; background: #8884; margin-left: 0.5rem; }
  .pill.escalated { background: #b91c1c33; }
  table { width: 100%; border-collapse: collapse; }
  td, th { text-align: left; padding: 0.5rem; border-bottom: 1px solid #8883; }
  code { background: #8882; padding: 0.1rem 0.3rem; border-radius: 4px; }
`;

export function layout({ title, nav, body }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${BASE_STYLE}</style>
</head>
<body>
<header>
  <a href="/">julesk.tech</a>
  <nav>${nav ?? ''}</nav>
</header>
${body}
</body>
</html>`;
}
