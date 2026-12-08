# REVIEW.md — Software Engineering Verified Review Charter

> **Governance Rule (Tamper-Resistant)**
> - This file defines the authoritative review standards for this repository.
> - **Owner-only editable**: Coding bots (`fixer`, etc.) **MUST NOT** modify this file. Any unauthorized diff touching `REVIEW.md` is an automatic `P0` violation.
> - Reviewers (`oracle`) treat this file as ground truth and run a **Hunt → Verify** pass to eliminate false positives before reporting.

## 1. P0 — Blocking Correctness & Security Invariants
1. **Correctness & Data Integrity**: No broken state transitions, unhandled nulls/races, silent data corruption, or broken API contracts.
2. **Security & Secrets**: Never commit credentials/tokens, bypass authorization checks, or introduce command/SQL/XSS injection vectors.
3. **Pre-Review Build & Tests**: Medium/High-risk changes must attach passing build/typecheck/test command outputs before sign-off.

## 2. P1 — High-Priority Engineering Quality
1. **Regression Coverage**: Non-trivial bug fixes and new features include focused unit/integration tests.
2. **Scoped Minimal Diffs**: Avoid drive-by refactors or unnecessary abstractions outside requested scope.
3. **Observability & Error Handling**: Actionable error messages and clean failure paths.

## 3. Noise Control — Ignore List
- Ignore generated build artifacts (`dist/`, `build/`, `node_modules/`, lockfile noise) and pure stylistic nits that do not affect readability or correctness.
- Discard speculative claims lacking exact `file:line` evidence.

## 4. Risk-Tiered Approval Policy
- **Low Risk** (docs, comments, minor formatting): self-verify and proceed.
- **Medium Risk** (features, refactors, bug fixes): pass local tests + Hunt→Verify review.
- **High Risk** (auth/billing/security, database migrations, CI/release pipelines, `REVIEW.md`): **STOP and require owner approval**.

## 5. Learned Pitfalls & Anti-False-Positive Log (Feedback Loop)
| Date | Type (`Bug` / `False Positive`) | Project-Specific Rule / Invariant | Origin |
| :--- | :--- | :--- | :--- |
| _YYYY-MM-DD_ | _Example: Bug_ | _Always validate webhook signatures before parsing payload JSON._ | _initial template_ |
