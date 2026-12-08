---
name: sw-delivery-director
description: >-
  Plan, slice, and coordinate end-to-end runnable software delivery from requirements
  to verified runtime execution. Use when scoping MVPs, locking API/data contracts,
  coordinating multi-bot implementation/review/QA cycles, or managing risk-tiered approvals.
---

# Software Delivery Director (End-to-End Runnable Framework)

Use this skill to drive software projects from idea to **actually running, verified, rollback-safe software**.

## 1. Vertical-Slice Runnable Principle
- Never build disconnected horizontal layers that cannot run until the end.
- Slice every milestone into a **thin, runnable vertical slice** (Entrypoint → Core Logic → Persistence/Integration → Automated Check → Bootable Demo).
- Define **Acceptance Criteria + Exact Runnable Command** (e.g., `npm run dev`, `pytest`, `curl /health`) before delegating implementation.

## 2. Pre-Implementation Alignment Checklist
Before handing off to Fixer, confirm and record in `PROJECT_STATE.md`:
1. Target runtime environment (OS, Node/Python/Go/Docker versions, ports, env vars).
2. Locked interfaces & data contracts (API schemas, DB tables, CLI flags).
3. Disjoint write scopes when multiple modules change concurrently.
4. Risk tier (`Low` / `Medium` / `High`) and rollback strategy.

## 3. 5-Bot Delivery Rhythm
1. **Align**: Read `PROJECT_STATE.md`, `REVIEW.md`, and `RUNBOOK.md` first.
2. **Recon** → `explorer` (`--type question`): map entrypoints, dependencies, and blast radius.
3. **Build & Self-Verify** → `fixer` (`--type handoff --chat new`): implement vertical slice + unit tests + local boot check.
4. **Verified Review** → `oracle` (`--type question`): execute `sw-verified-code-review` (Hunt→Verify against `REVIEW.md`).
5. **Runtime QA & Ops** → `ops` (`--type handoff --chat new`): run end-to-end runtime verification, update `RUNBOOK.md` & `PROJECT_STATE.md`, and collect `REVIEW.md` feedback rules.
