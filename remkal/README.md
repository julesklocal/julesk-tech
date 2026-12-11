# RemKal

A local-first AI agent orchestrator — the animal-themed cousin of a space-themed
platform like Orbit. Define agents as files, trigger them, and watch each run
("forage") move through its lifecycle in a dashboard ("Den"), with fleet-wide
metrics ("Tracks").

This is the **first slice**: the control plane, data model, agent definitions,
and a **stubbed runtime** that simulates a run end to end so the whole shape is
clickable. Real agent execution, cron/webhook cues, connectors, and evals are
the next phases.

## Vocabulary

| RemKal term | Means |
| --- | --- |
| **Den** | the dashboard / inbox (`/`) |
| **Agent** | a defined worker: a YAML/JSON definition + a prompt |
| **Instinct** | a capability an agent can use during a run |
| **Cue** | what starts a run — `manual`, `cron`, or `webhook` |
| **Forage** | one run of an agent, with a status lifecycle and event timeline |
| **Tracks** | fleet-wide run analytics (`/tracks`) |

## Run it

Requires Node.js 22+ (for built-in `node:sqlite`).

```sh
cd remkal
node server.mjs
```

Open `http://127.0.0.1:4000`. Pick an agent, hit **Run forage**, and watch it go
`pending → launched → running → completed` with its instinct timeline. The Den
and forage pages auto-refresh while a run is in flight.

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `HOST` / `PORT` | `0.0.0.0` / `4000` | Listen address |
| `DATABASE_PATH` | `remkal/data/remkal.sqlite` | SQLite file |
| `REMKAL_DEFINITIONS_DIR` | `remkal/agents/definitions` | Agent definition files |
| `REMKAL_PROMPTS_DIR` | `remkal/agents/prompts` | Agent prompt files |
| `REMKAL_STEP_DELAY_MS` | `350` | Simulated delay between forage steps |

## Define an agent

Two files, matching the Orbit model. A definition in `agents/definitions/`:

```yaml
name: code_groomer
display_name: Code Groomer
description: Reviews open merge requests and posts grooming notes
trigger:
  type: manual
instincts:
  - reasoning_step
  - gitlab_open_mrs
  - gitlab_post_findings
runtime: local
```

…and a prompt in `agents/prompts/code_groomer.md`. Definitions may also be
written as `.json`. Files are the source of truth; they are synced into the
database on startup.

## Tests

```sh
cd remkal
node --test
```

## Architecture

- **Control plane** (`server.mjs`) — REST + server-rendered HTML, no build step,
  no npm dependencies.
- **Runtime** (`src/runtime.mjs`) — currently a stub that simulates the
  `pending → launched → running → completed` lifecycle and writes an event
  trail. Designed to be swapped for a real executor (local subprocess, container,
  or cloud) behind the same `createForage` / `runForage` contract.
- **Storage** — SQLite (`agents`, `forages`, `forage_events`).

## Not built yet

Real execution against an LLM, cron and webhook cues, connectors (Beaver),
the evals framework (Trials), fleet command (Alpha), and authentication.
