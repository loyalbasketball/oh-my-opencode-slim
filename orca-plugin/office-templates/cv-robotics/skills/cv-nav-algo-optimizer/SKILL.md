---
name: cv-nav-algo-optimizer
description: >-
  Diagnose concrete bottlenecks in existing Computer Vision and Robotics Navigation
  algorithms and design principled, problem-driven algorithmic improvements, ablations,
  and efficiency optimizations targeting IEEE RA-L. Use when an existing baseline or
  current prototype suffers from failure cases, low SR/SPL, high drift/collision, poor
  generalization, or insufficient real-time FPS/Hz, and needs targeted algorithmic redesign.
---

# CV & Robotics Navigation Experimental Algorithm Optimization & Design

## 1. Phase 1 — Problem-First Failure Diagnosis
Inspect logs, failure trajectories, qualitative visuals, and stage-wise latency profiles before editing code:
- **Perception / Vision**: low texture, motion blur, illumination shift, reflective/thin obstacles, occlusion, depth holes, temporal inconsistency, calibration/domain shift.
- **Navigation / Planning / Control**: dead-end looping, oscillation, local minima, dynamic-obstacle late reaction, kinodynamic infeasibility, pose-drift corrupting costmaps.
- **Real-Time Efficiency**: profile `Preprocess → Perception → Map Update → Planner/Policy → Controller` latency (ms/Hz) and peak VRAM.

Output a **Root-Cause Diagnosis Table**:
`[Failure Mode | Frequency/Impact | Concrete Evidence (scene/log/frame) | Root Cause Hypothesis]`

## 2. Phase 2 — Principled Optimization Design (2–3 Targeted Hypotheses)
Prefer minimal, mathematically justified mechanisms over ad-hoc module stacking. Present a **Design Trade-Off Matrix** before coding:
`[Candidate ID | Target Failure Mode | Core Mechanism | Math/Intuition | Extra Compute/Params | Expected Gain | Risk]`

## 3. Phase 3 — Disciplined Implementation & Ablation Protocol
1. Freeze baseline commit, configs, seeds (minimum 3 seeds for stochastic runs), and hardware specs.
2. Execute One-Factor-at-a-Time (OFAT) and cumulative ablations (`Baseline`, `+Opt-1`, `+Opt-2`, `+Opt-1+Opt-2`).
3. Log task metrics (SR, SPL, Collision Rate, ATE/RPE) **together with** latency (ms), throughput (Hz), and VRAM/params.
4. Run stress/degradation tests (cluttered/dynamic obstacles, sensor noise/dropout, unseen scenes, Sim2Real perturbations).

## 4. Phase 4 — Decision Gate, Negative Logs & Pre-Review Gate
- Keep a change ONLY if gains justify compute/complexity cost and failure recovery is explainable.
- Never delete or hide negative results; archive them faithfully for next-round diagnosis or Limitations.
- **Pre-Review Verification Gate**: verify `REVIEW.md` invariants (never edit `REVIEW.md`), run smoke/unit checks + inspect `git diff`, and attach exact commands, seeds, metric deltas, Hz, and Risk Tier before sending to Reviewer #2.
