---
name: verified-code-exp-review
description: >-
  Execute a two-stage Hunt-then-Verify review of Computer Vision and Robotics Navigation
  code diffs, experiment scripts, and ablation results against REVIEW.md. Use whenever
  reviewing implementation changes, training/evaluation pipelines, or bug fixes to catch
  deep logic/geometry/leakage bugs while eliminating false positives through mandatory
  evidence verification and P0/P1/P2 severity ranking.
---

# Two-Stage Verified Code & Experiment Review (Hunt → Verify)

## 0. Load Authoritative Ground Truth First
1. Read project `REVIEW.md` (prefer protected base branch version when reviewing a PR).
2. **Tamper Check (Automatic `P0`)**: Any unauthorized diff modifying `REVIEW.md` is an immediate `P0` violation.
3. Inspect `git diff` alongside surrounding callers/modules and verify pre-review test/smoke evidence is attached.

## 1. Stage 1 — Multi-Angle Bug Hunting (3 Lenses)
- **Lens A (CV/Robotics Logic & Geometry)**: coordinate frames (ROS vs. OpenCV), quaternions (`xyzw`/`wxyz`), rad/deg, m/mm, intrinsics/extrinsics, silent tensor broadcasting, `no_grad`/`detach`, train/eval drift, stale timestamps, kinodynamic safety bounds, NaN/Inf edges.
- **Lens B (Experiment Integrity & Leakage)**: test-scene/future-frame/GT-pose leakage, altered metric scripts or splits, unlogged seeds/latency/Hz.
- **Lens C (`REVIEW.md` & Risk Tier)**: check all `P0`/`P1` invariants and Learned Pitfalls; classify `Low`/`Medium`/`High` risk.

## 2. Stage 2 — Verifier Pass (False-Positive Elimination)
Try to **disprove** every candidate finding before reporting:
1. Re-read exact `file:line` and callers to verify reachability.
2. Apply `REVIEW.md` Noise Control (drop generated files, pure style nits, unverified speculation).
3. Keep ONLY findings with exact `file:line`, concrete trigger, measurable impact, and minimal fix.

## 3. Severity-Ranked Output
- **Verdict**: `APPROVE` | `REQUEST_CHANGES` | `ESCALATE_TO_OWNER (High Risk)`
- **Risk Tier**: `Low` / `Medium` / `High`
- **P0 (Blocking)** / **P1 (Major)** / **P2 (Minor, ≤3 items)**
- **Suggested `REVIEW.md` Feedback Entry** (optional 1-line rule for owner approval)
