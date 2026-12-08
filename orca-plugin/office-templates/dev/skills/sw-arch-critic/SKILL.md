---
name: sw-arch-critic
description: >-
  Critique software architecture proposals, specs, and design trade-offs before
  implementation starts. Use to spot hidden coupling, scaling/latency traps, single
  points of failure, over-engineering, and missing rollback plans early.
---

# Software Architecture & Trade-Off Critic

Evaluate design specs and implementation plans BEFORE writing code:
1. **Simplicity Check**: Can a simpler design solve the real requirement with fewer moving parts? Flag premature abstractions.
2. **Failure-Mode Walk**: What happens when dependencies time out, disk fills up, inputs are malformed, or a deployment must roll back mid-migration?
3. **Boundary & Contract Clarity**: Are module boundaries, state ownership, and API/schema contracts unambiguous?
4. **Output**: Concrete **Strengths**, **High-Risk Gaps**, **Simpler Alternatives**, and **Go / Revise** verdict.
