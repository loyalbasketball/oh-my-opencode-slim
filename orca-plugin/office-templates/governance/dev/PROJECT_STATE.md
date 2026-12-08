# PROJECT_STATE.md — Shared Multi-Bot Software Engineering Memory

> Single Source of Truth shared by all 5 Orca Dev & Ops Office bots (`pm`, `explorer`, `fixer`, `oracle`, `ops`). Each bot's `MEMORY.md` points here so runtime and architecture facts never drift.

## 1. Product Goal & Scope
- **Project Name**: <project-name>
- **Core Purpose**: <1–2 sentences on what the software does and who uses it>
- **Repository Path**: <absolute path>
- **Tech Stack & Runtime**: <e.g., TypeScript + Node 22 + React / Python 3.11 + FastAPI + SQLite>

## 2. Runnable Verification Matrix (Keep Current)
| Check | Exact Command | Expected Pass Signal |
| :--- | :--- | :--- |
| Install / Setup | `<install cmd>` | Exit 0 |
| Build / Typecheck | `<build cmd>` | Zero errors |
| Unit / Integration Tests | `<test cmd>` | All tests green |
| Local Run / Boot | `<start cmd>` | Listening on `<port / ready log>` |
| Live Smoke / Health | `<curl / CLI smoke cmd>` | `200 OK` / expected output |

## 3. Locked Architecture & Interface Contracts (Owner Approval Required to Change)
- **Entrypoints & Ports**: <e.g., API :8080, Web :5173>
- **Required Env Vars**: <list names only; NEVER store secrets>
- **Core Contracts / Schemas**: <link to schema/API files>

## 4. Current Milestone, Risks & Next Actions
- **Active Branch / Last Verified Commit**: <branch / sha>
- **Current Runtime Status**: `not-started` | `local-passing` | `qa-verified` | `blocked`
- **Next 3 Priorities**:
  1. <Vertical slice 1>
  2. <Vertical slice 2>
  3. <Operational hardening / release check>
