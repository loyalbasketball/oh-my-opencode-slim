---
name: sw-runtime-hardening
description: >-
  Harden software so it starts cleanly, fails loudly on misconfiguration, handles
  shutdown and retries gracefully, and remains simple to operate. Use when turning
  prototypes into reliable runnable services, CLI tools, or desktop/web applications.
---

# Software Runtime Hardening & Operability

Use this skill when making a codebase reliably **bootable, observable, and operable** across machines.

## 1. Startup & Configuration Hygiene
- Validate required environment variables, ports, and file paths at startup with actionable error messages (never fail cryptically deep inside a request).
- Provide a single deterministic local boot command (and `.env.example` if env vars exist) without requiring undocumented manual tweaks.
- Respect cross-platform path/shell conventions (e.g., Windows PowerShell + POSIX compatibility where applicable).

## 2. Resilience & Lifecycle Safety
- Guard network/IO calls with explicit timeouts, bounded retries, and clean error propagation.
- Handle graceful shutdown (`SIGINT` / `SIGTERM`) to close DB pools, file handles, and child processes cleanly.
- Emit structured, secret-free diagnostic logs for startup, external failures, and state transitions.

## 3. Behavior-Preserving Simplification
- After tests pass, flatten deep nesting, extract duplicated branch logic, and remove dead code while keeping inputs, outputs, and error contracts 100% identical.
