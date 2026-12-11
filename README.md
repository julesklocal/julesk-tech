julesk.tech is a customer support portal and a private staff workspace for general SaaS troubleshooting. Customers submit requests, return through private ticket links, and see replies under the configured staff responder name. Otter organizes the queue. Owl surfaces troubleshooting guides, Fox prepares editable replies from category templates, and Lynx gives staff an escalation action. Staff approve each reply before it appears in the portal. The workflow uses local rules and templates and requires no paid API or Graphon account.

## Status

Implemented so far: the core support loop below (customer intake and private links, the staff queue, Owl's guide lookup, Fox's editable drafts, approval, and Lynx's escalation flag). Badger (cost tracking), Raven (configurable agents), Beaver (connectors), the integration API, and the Seluj career pipeline described in the original product vision are **not built yet** — they're the next phases.

## Run the sample

Requires Node.js 24 (for the built-in `node:sqlite` module). Use a local demo database and choose a demo password of at least 16 characters.

```sh
HOST=127.0.0.1 STAFF_PASSWORD='replace-with-a-demo-password-16+' SEED_DEMO=1 DATABASE_PATH=data/demo.sqlite node server.mjs
```

On Node versions where `node:sqlite` is still experimental, add `--experimental-sqlite` before `server.mjs`.

Open `http://127.0.0.1:3000` for the customer portal and `/staff` for the sample queue. Sign in as `staff`. For a complete demo, submit a customer request, save its private link, find the request in the staff queue, edit Fox's draft, approve it, and return to the private link to see the reply.

## How it works

- **Customer portal** (`/`) — a short form (name, subject, category, message) creates a ticket and an unguessable private link (`/t/<token>`). There is no customer account; the link itself is the credential, so it is never emailed or logged — treat it like a password.
- **Otter** (`/staff`) — the staff queue, sorted escalated-first then newest-open-first.
- **Owl** — a small local knowledge base (`src/guides.mjs`) keyed by ticket category. Keep it customer-safe: Fox quotes it verbatim into draft replies.
- **Fox** — on each ticket page, pre-fills an editable draft reply built from the category's guide. Staff always edit and submit it themselves; nothing is sent automatically.
- **Lynx** — an escalate/un-escalate toggle that pins a ticket to the top of Otter's queue.
- **Approval** — submitting Fox's draft is the only way a reply becomes visible to the customer, under the configured `STAFF_NAME`.

## Configuration

| Variable | Required | Purpose |
| --- | --- | --- |
| `STAFF_PASSWORD` | yes | Shared staff password (username is always `staff`). Minimum 16 characters. |
| `STAFF_NAME` | no (default `Support Team`) | Public responder name shown on approved replies. |
| `HOST` / `PORT` | no (default `0.0.0.0` / `3000`) | Listen address. |
| `DATABASE_PATH` | no (default `data/app.sqlite`) | SQLite file location. |
| `APP_ORIGIN` | no | Exact public HTTPS origin, no trailing slash. When set to an `https://` origin, session cookies are marked `Secure`. |
| `SEED_DEMO` | no | Set to `1` to seed one demo ticket on an empty database. Leave unset in production. |

## Deploy

Build with `docker build -t julesk-tech .`. Set `STAFF_PASSWORD` through the deployment environment or secret manager and set `STAFF_NAME` to the approved public responder name. Set `APP_ORIGIN` to the exact public HTTPS origin, with no trailing slash. Route HTTPS requests to port 3000, mount a persistent writable volume at `/app/data`, and back up SQLite using a SQLite-aware backup process. Keep request URLs out of proxy access logs or redact private ticket tokens, since a leaked token is equivalent to a leaked login for that one ticket. Use a single app instance with its own SQLite volume (sessions are in-memory, so staff sign back in after a restart or redeploy). Leave `SEED_DEMO` unset and use a fresh database for deployment.

This version uses one shared staff account and private link access for customers. Replies appear in the portal only. Email delivery, customer accounts, individual staff identities, Badger/Raven/Beaver/Seluj, and the integration API would require additional work beyond this phase.
