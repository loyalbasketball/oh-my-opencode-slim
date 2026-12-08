---
name: sw-codebase-recon
description: >-
  Perform fast, read-only architecture reconnaissance and runtime topology mapping
  of software repositories. Use before implementing features or fixing bugs to trace
  entrypoints, config/env dependencies, test commands, data flows, and change blast radius.
---

# Software Codebase Reconnaissance & Runtime Topology

## 1. Mandatory Recon Outputs (Strictly Read-Only)
When asked to inspect a repository or subsystem, return a concise structured brief with exact `file:line` citations:
1. **Runtime Topology**: Entrypoints, build/start/test commands, ports, background workers, external services, and required environment variables.
2. **Call Chain & Data Flow**: How requests/commands enter, transform state, touch storage/network, and return errors.
3. **Blast Radius & Invariants**: Which callers, schemas, or shared helpers will be affected by the proposed change, plus any relevant rules in `REVIEW.md`.
4. **Test & Verification Hooks**: Existing unit/integration/E2E test files and the fastest command to verify changes locally.

## 2. Tool Discipline
- Use `slim_codemap_scan` and `smartfetch` (`slim_tools` MCP) when available to map large trees and verify third-party SDK/API documentation.
- Distinguish verified code facts from assumptions; never edit repository files.
