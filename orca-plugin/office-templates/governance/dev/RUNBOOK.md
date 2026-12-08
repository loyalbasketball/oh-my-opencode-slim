# RUNBOOK.md — Build, Run, Verify & Rollback Guide

> Maintained by `ops` (and verified by `fixer`). Every command here must be tested and runnable as written.

## 1. Prerequisites & Environment Setup
- Runtime versions: <Node / Python / Docker / DB versions>
- Copy `.env.example` to `.env` and populate required keys (never commit secrets).
- Install dependencies:
  ```powershell
  # <install command>
  ```

## 2. Local Development & Production Build
- Start local runnable instance:
  ```powershell
  # <start command>
  ```
- Production build & typecheck:
  ```powershell
  # <build command>
  ```

## 3. End-to-End Runtime Smoke Verification
Run after every Medium/High-risk merge before declaring runnable:
```powershell
# 1. Automated tests
# <test command>

# 2. Live health / critical user journey smoke check
# <smoke command>
```

## 4. Troubleshooting & Fast Rollback
- **Common startup failure**: Check port conflicts, missing env vars, and recent logs.
- **Rollback to last verified commit**:
  ```powershell
  git log -n 5 --oneline
  git revert <bad-commit-sha>
  ```
