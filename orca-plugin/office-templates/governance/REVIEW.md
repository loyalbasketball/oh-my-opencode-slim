# REVIEW.md — CV & Robotics Navigation (IEEE RA-L) Review Charter

> **Governance Rule (Tamper-Resistant)**
> - This file defines the authoritative review standards for this repository.
> - **Owner-only editable**: Coding/drafting bots **MUST NOT** modify this file. Any unauthorized diff touching `REVIEW.md` is an automatic `P0` violation.
> - Reviewers treat this file as ground truth and run a two-stage **Hunt → Verify** pass to eliminate false positives before reporting.

## 1. P0 — Blocking Correctness & Scientific Integrity Invariants
1. **Geometry, Units & Numerical Correctness**: Verify coordinate frame conventions (e.g., ROS REP-103 vs. OpenCV optical frame), quaternion ordering (`xyzw` vs. `wxyz`), rad/deg, m/mm, silent tensor broadcasting, and numerical stability.
2. **Zero Data / Ground-Truth Leakage**: No test/val scenes, future frames, or oracle GT poses/depth leaking into training or inference; benchmark splits and metric scripts MUST NOT be silently altered.
3. **Reproducibility & Honesty**: Never fabricate, cherry-pick, or hide negative experimental outcomes; log seeds, configs, and exact commands for every reported number.
4. **Safety & Feasibility Bounds**: Planned trajectories/controllers must respect velocity, acceleration, turning-radius, and collision-clearance constraints.

## 2. P1 — High-Priority Publication Rigor (IEEE RA-L / Top Venue)
1. **Fair Apples-to-Apples Baselines**: Same sensor modality, comparable data/compute budget, and recent SOTA baselines.
2. **Statistical Rigor**: Report multi-seed / multi-trial mean ± std (≥3 seeds or full standard episode sweep).
3. **Real-Time & Hardware Transparency**: Report per-module latency (ms), total Hz, and exact hardware (GPU / Jetson) alongside accuracy metrics.
4. **Ablation Completeness & Page Compliance**: Every proposed module isolated in an ablation table; manuscript adheres to venue page budget (e.g., 6–8 pages for IEEE RA-L) with verified BibTeX citations.

## 3. Noise Control — Ignore List
- Ignore generated artifacts (`build/`, `dist/`, `__pycache__/`, `*.aux`, `*.log`, `*.bbl`, `*.out`, `*.synctex.gz`, `*.pt`, `*.pth`, `*.onnx`) and pure stylistic nits.
- Every `P0`/`P1` finding must cite exact `file:line`, trigger condition, and minimal fix; discard unverified guesses.

## 4. Risk-Tiered Approval Policy
- **Low Risk** (plotting style, log formatting, minor typos): self-verify locally and proceed.
- **Medium Risk** (new modules, algorithm optimizations, ablations, drafted sections): pass local smoke test / LaTeX build first, then undergo Hunt→Verify review.
- **High Risk** (evaluation metrics, dataset splits, core math/loss formulations, safety limits, `REVIEW.md`, overwriting historical results): **STOP and require owner approval**.

## 5. Learned Pitfalls & Anti-False-Positive Log (Feedback Loop)
| Date | Type (`Bug` / `False Positive`) | Project-Specific Rule / Invariant | Origin |
| :--- | :--- | :--- | :--- |
| _YYYY-MM-DD_ | _Example: Bug_ | _Always apply `depth_scale=1000.0` in eval loader; mismatch silently halves obstacle distance._ | _initial template_ |
