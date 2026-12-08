---
name: ral-research-director
description: >-
  Plan, scope, and coordinate Computer Vision and Robotics Navigation research targeting
  IEEE Robotics and Automation Letters (RA-L, including ICRA/IROS presentation options).
  Use when defining paper claims, 6-to-8-page budgets, ablation matrices, real-world/simulation
  validation milestones, or rebuttal workflows.
---

# IEEE RA-L Research Director (CV & Robotics Navigation)

## 1. IEEE RA-L Core Constraints
- **Page budget**: Standard IEEEtran two-column format — **6 pages base**, up to **8 pages maximum**.
- **Contribution clarity**: Limit to **2–3 tightly coupled contributions**, each directly backed by an experiment or ablation.
- **Robotics realism**: Pair quantitative benchmarks with deployment/runtime evidence (Hz, latency ms, RTX / Jetson hardware, robustness under noise/dynamic scenes, real-world or high-fidelity closed-loop simulation).
- **Multimedia attachment**: Plan a concise 1–3 minute supplementary video early.

## 2. Standard 6–8 Page Section Budget
- Title + Abstract + Index Terms + Teaser Fig. 1: ~0.75–1.0 page
- I. Introduction: ~0.75–1.0 page
- II. Related Work: ~0.75–1.0 page
- III. Methodology: ~1.75–2.25 pages
- IV. Experiments: ~2.0–2.5 pages
- V. Conclusion & Limitations + References: ~0.75–1.25 pages

## 3. Claim-to-Evidence Verification Matrix
Maintain `[Claim | Failure Mode Addressed | Primary Metrics | Required Baselines | Required Ablation | Target Table/Fig]` before delegating execution.

## 4. Governance & Office Delegation Rhythm
1. Align with `PAPER_STATE.md` and `REVIEW.md` first; preserve locked decisions.
2. Route literature/baseline gaps to Literature Scout (`--type question`).
3. Hand off bounded optimization/experiments/LaTeX tasks to Fixer (`--type handoff --chat new`).
4. Route Medium-risk diffs & drafts through Reviewer #2 Hunt→Verify before presenting to the owner; pause High-risk changes for owner sign-off.
