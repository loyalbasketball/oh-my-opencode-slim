---
name: sw-feature-builder
description: >-
  Implement bounded software features and debug defects using a reproduce-first,
  vertical-slice, test-verified engineering workflow. Use when building new modules,
  fixing bugs, refactoring behavior safely, and preparing clean diffs for verified code review.
---

# Software Feature Builder & Root-Cause Debugger

## 1. Bug Fix Protocol (Reproduce First)
1. Reproduce the failure with a minimal command or failing test BEFORE editing code.
2. Isolate the root cause (not symptoms) with exact `file:line` evidence.
3. Apply the smallest clean fix and keep a regression test proving the bug stays fixed.

## 2. Feature Build Protocol (Runnable Vertical Slice)
1. Read `PROJECT_STATE.md` and `REVIEW.md` first (NEVER modify `REVIEW.md`).
2. Implement the core path end-to-end with explicit types, input validation, and structured error handling (no silent `catch {}` swallowing failures).
3. Add focused unit/integration tests covering both happy path and critical failure/boundary paths.
4. Follow existing codebase conventions and avoid drive-by refactors outside scope.

## 3. Pre-Review Verification Gate (Mandatory Before Calling Oracle)
Before handing off any Medium/High-risk change:
- Run build / typecheck / linter / unit tests and capture exact commands + pass/fail counts.
- Actually boot/run the affected entry point or smoke test to confirm runtime execution works.
- Review your own `git diff` for leftover debug logs, hardcoded secrets, or accidental edits to `REVIEW.md`.
- Pause immediately on High-risk paths (auth/billing/security, DB migrations, CI/release config, `REVIEW.md`) and escalate to the owner.
