---
name: sw-runtime-qa-ops
description: >-
  Verify that software actually builds, starts, passes end-to-end runtime smoke checks,
  and ships with an actionable RUNBOOK.md and rollback plan. Use after code review to
  perform runtime QA, write release/weekly operational summaries, and propose REVIEW.md
  pitfall rules from real bugs or runtime incidents.
---

# Software Runtime QA, Release Verification & Ops

Use this skill to prove software works in real execution—not just on paper or isolated mocks.

## 1. End-to-End Runtime Verification Protocol
1. **Clean Build & Boot**: Run the exact build and startup commands from `RUNBOOK.md` / `PROJECT_STATE.md`. Confirm clean startup with zero uncaught errors.
2. **Live Smoke & Critical Journeys**: Exercise the real HTTP endpoints, CLI commands, or UI flows (both happy paths and invalid-input error paths). Verify health checks and persistence.
3. **Teardown & Clean State**: Stop background servers/processes cleanly after verification and verify no leaked ports or dirty untracked artifacts remain.
4. **Evidence Log**: Report exact commands executed, exit codes, observed latency/responses, and any environment prerequisites discovered.

## 2. Operational Readiness (`RUNBOOK.md` & `PROJECT_STATE.md`)
- Keep `RUNBOOK.md` accurate with one-copy **Setup**, **Run**, **Test/Smoke**, **Troubleshooting**, and **Rollback** commands.
- Record verified commits, runnable status, and open operational risks in `PROJECT_STATE.md`.

## 3. Incident & Bug Feedback Loop
- Never modify `REVIEW.md` directly.
- Whenever runtime QA catches a real bug, config mismatch, or recurring review blind spot, output a 1-line **Proposed `REVIEW.md` Feedback Entry** for owner approval.
