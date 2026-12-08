---
name: sw-verified-code-review
description: >-
  Execute a two-stage Hunt-then-Verify code review of software pull requests and diffs
  against REVIEW.md. Use to catch deep correctness, concurrency, security, and API
  contract bugs while eliminating false positives via mandatory code-level verification
  and P0/P1/P2 severity ranking.
---

# Two-Stage Verified Software Code Review (Hunt → Verify)

## 0. Authoritative Charter & Tamper Check
1. Read repository `REVIEW.md` first (prefer base branch version in PR reviews).
2. **Automatic `P0`**: Any unauthorized diff touching `REVIEW.md` is a blocking governance violation.
3. Confirm pre-review verification evidence (build/test/smoke output) is attached for Medium/High-risk changes.

## 1. Stage 1 — Multi-Angle Bug Hunting (3 Independent Lenses)
- **Lens A — Correctness, State & Concurrency**: off-by-one/boundary errors, null/undefined derefs, race conditions, resource leaks, broken error propagation, partial-write corruption, timezone/encoding/path bugs.
- **Lens B — Security & Data Integrity**: auth/permission bypasses, injection (SQL/command/XSS/path traversal), SSRF, hardcoded secrets, unsafe deserialization, destructive migrations without rollback.
- **Lens C — Contracts, Tests & Risk Tier**: breaking API/schema changes, missing regression tests, compliance with `REVIEW.md` invariants, and Risk Tier (`Low`/`Medium`/`High`).

## 2. Stage 2 — Verifier Pass (False-Positive Elimination)
Try to **disprove** every candidate finding before posting:
1. Re-read exact `file:line`, callers, and type guards to confirm real reachability.
2. Drop generated files, style nitpicks, and unverified hypotheticals per `REVIEW.md` Noise Control.
3. Retain ONLY findings with exact `file:line`, concrete trigger, measurable impact, and minimal fix.

## 3. Severity-Ranked Output
- **Verdict**: `APPROVE` | `REQUEST_CHANGES` | `ESCALATE_TO_OWNER (High Risk)`
- **Risk Tier**: `Low` / `Medium` / `High`
- **P0 (Blocking)** / **P1 (Important)** / **P2 (Minor, ≤3 items)**
- **Suggested `REVIEW.md` Feedback Entry** (optional 1-line rule for owner approval)
