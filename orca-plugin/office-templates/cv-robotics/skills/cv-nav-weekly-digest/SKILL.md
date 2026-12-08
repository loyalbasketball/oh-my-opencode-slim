---
name: cv-nav-weekly-digest
description: >-
  Compile structured weekly research progress reports for Computer Vision and Robotics
  Navigation projects targeting IEEE RA-L. Use when summarizing algorithm optimization
  iterations, benchmark metric deltas, code/simulation artifacts, manuscript progress,
  and next week's experimental plan from git logs, experiment logs, and colleague updates.
---

# CV & Robotics Navigation Weekly Research Digest

## 1. Evidence Collection Order (Read-Only)
1. Inspect `PAPER_STATE.md`, `REVIEW.md`, and `git log --since="7 days ago" --stat`.
2. Inspect standardized experiment logs for verified metric deltas, seeds, and Hz/latency.
3. Query office colleagues only when concrete status is missing locally.

## 2. Weekly Digest Template (Chinese Default)
1. **本周核心进展（Completed & Key Highlights）**
2. **关键实验指标对比（Metrics & Runtime Delta）** — `Baseline vs. 本周版本`（SR / SPL / Collision / ATE / Hz / 种子数）
3. **代码、图表与论文产出（Outputs & Artifacts）**
4. **问题、失败记录与阻塞（Blockers & Negative Findings）**
5. **下周计划（Next Week's Plan）**
6. **建议反哺 `REVIEW.md` 的防坑规则（Proposed `REVIEW.md` Updates）** — 提炼 1–3 条单行防坑或去误报规则供主人审批（严禁直接修改 `REVIEW.md`）。
