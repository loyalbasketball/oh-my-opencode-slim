import type {
  BotMailType,
  OfficeModeDefinition,
  OfficeModeId,
  OfficeRoleTemplate,
  OrcaBotSummary,
} from './slim-domain'

export interface OfficeCustomSkillTemplate {
  name: string
  summary: string
  markdown: string
}

export interface OfficePlaybookTemplate {
  id: string
  title: string
  description: string
  recommendedRole: string
  mailType: BotMailType
  newChat: boolean
  subject: string
  body: string
}

export const SHARED_QUOTED_OFFICE_PROTOCOL = `## Inter-Bot Office Communication Protocol (Orca)
- Discover/verify colleagues and exact addresses with: \`orca bot list\`
- Always wrap addresses in double quotes in shell commands (supports Chinese names and spaces):
  - Hand off bounded deliverable: \`orca orchestration send --to "bot:<name>" --type handoff --subject "<title>" --body "<spec + workspace path + acceptance criteria>" --chat new\`
  - Ask a focused question or request a review: \`orca orchestration send --to "bot:<name>" --type question --subject "<topic>" --body "<question + cited paths>"\`
  - Answer an incoming question/handoff ONCE via: \`orca orchestration reply --id <msg_id> --body "<concise result>"\`
- Anti-chatter & convergence rules:
  - Never send empty acknowledgements or "thanks/received" messages.
  - Keep review bounce loops to at most 2 rounds; if still blocked, escalate to the owner with concrete options.
  - Use \`--type status\` only to record progress without waking colleagues.`

export const SHARED_RISK_AND_REVIEW_GOVERNANCE = `## Risk-Tiered Governance & Tamper-Resistant REVIEW.md
- **Tamper-Resistant Charter**: Project \`REVIEW.md\` is owner-only editable. Coding/drafting bots MUST NOT edit \`REVIEW.md\` (unauthorized edits are an automatic \`P0\` violation).
- **Low Risk** (plotting style, formatting, comments, minor typos): self-verify locally and proceed without blocking review.
- **Medium Risk** (new modules, algorithm optimizations, ablations, manuscript sections): pass local pre-verification (smoke tests / LaTeX build + \`git diff\` check), then undergo Hunt→Verify review.
- **High Risk** (evaluation metrics, dataset splits, core math/loss formulations, safety/control limits, overwriting historical benchmarks, touching \`REVIEW.md\`): **STOP and require explicit owner approval**.
- **Feedback Loop**: Propose 1-line rules for confirmed bug patterns or recurring reviewer false positives so the owner can append them to \`REVIEW.md\`.`

export const CUSTOM_SKILL_RAL_DIRECTOR: OfficeCustomSkillTemplate = {
  name: 'ral-research-director',
  summary: 'IEEE RA-L 6–8 页预算、Claim-to-Evidence 矩阵、消融与真机里程碑统筹',
  markdown: `---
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
Maintain \`[Claim | Failure Mode Addressed | Primary Metrics | Required Baselines | Required Ablation | Target Table/Fig]\` before delegating execution.

## 4. Governance & Office Delegation Rhythm
1. Align with \`PAPER_STATE.md\` and \`REVIEW.md\` first; preserve locked decisions.
2. Route literature/baseline gaps to Literature Scout (\`--type question\`).
3. Hand off bounded optimization/experiments/LaTeX tasks to Fixer (\`--type handoff --chat new\`).
4. Route Medium-risk diffs & drafts through Reviewer #2 Hunt→Verify before presenting to the owner; pause High-risk changes for owner sign-off.
`,
}

export const CUSTOM_SKILL_CV_NAV_SCOUT: OfficeCustomSkillTemplate = {
  name: 'cv-nav-literature-scout',
  summary: 'CV/机器人导航 SOTA 文献调研，按传感器/数据集/指标/Hz 同口径建表',
  markdown: `---
name: cv-nav-literature-scout
description: >-
  Conduct specialized literature search, baseline comparison, and dataset/metric mapping
  for Computer Vision and Robotics Navigation targeting IEEE RA-L, ICRA, IROS, T-RO, RSS,
  CoRL, and CVPR/ICCV/ECCV. Use when surveying SOTA baselines, comparing perception/SLAM/
  planning pipelines, checking open-source reproducibility, or building Related Work tables.
---

# CV & Robotics Navigation Literature Scout

## 1. Priority Venues
- **Robotics**: IEEE RA-L, IEEE T-RO, ICRA, IROS, RSS, CoRL, IJRR, WAFR.
- **CV / Embodied AI**: CVPR, ICCV, ECCV, NeurIPS, ICLR, TPAMI.

## 2. Mandatory Apples-to-Apples Dimensions
Extract and verify for every baseline:
1. Task & Setting (PointGoal / ObjectGoal / VLN / Visual SLAM / Active Mapping / Local Avoidance / Visuomotor Control).
2. Sensor Modality (Monocular RGB, Stereo, RGB-D, LiDAR, IMU, Odometry, Multi-modal).
3. Core Paradigm (Geometric/Optimization vs. Learning/RL/IL/Diffusion/VLM/3DGS vs. Hybrid).
4. Benchmarks & Simulators (Habitat, Isaac Sim, Gazebo, CARLA, KITTI, EuRoC, TUM RGB-D, Replica, ScanNet, real-robot arenas).
5. Metrics: SR, SPL, Soft-SPL, DTG, Collision Rate, Smoothness, ATE/RPE, Tracking Loss, mIoU/mAP/AbsRel, plus **Hz / Latency / Hardware**.
6. Reproducibility: official repo URL, maintenance status, pretrained weights, reproduction caveats.

## 3. Deliverable Format
1. Taxonomy & Research Gap (3–5 bullets).
2. Markdown Comparison Table (mark unverified fields as \`N/R\` or \`Uncertain\`; never fabricate citations or metrics).
3. Top 3–5 Recommended Baselines with fair-comparison constraints.
`,
}

export const CUSTOM_SKILL_CV_NAV_OPTIMIZER: OfficeCustomSkillTemplate = {
  name: 'cv-nav-algo-optimizer',
  summary: '针对现有问题的四阶段实验算法优化设计（根因诊断 → 权衡矩阵 → 消融压测 → 送审卡口）',
  markdown: `---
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
- **Real-Time Efficiency**: profile \`Preprocess → Perception → Map Update → Planner/Policy → Controller\` latency (ms/Hz) and peak VRAM.

Output a **Root-Cause Diagnosis Table**:
\`[Failure Mode | Frequency/Impact | Concrete Evidence (scene/log/frame) | Root Cause Hypothesis]\`

## 2. Phase 2 — Principled Optimization Design (2–3 Targeted Hypotheses)
Prefer minimal, mathematically justified mechanisms over ad-hoc module stacking. Present a **Design Trade-Off Matrix** before coding:
\`[Candidate ID | Target Failure Mode | Core Mechanism | Math/Intuition | Extra Compute/Params | Expected Gain | Risk]\`

## 3. Phase 3 — Disciplined Implementation & Ablation Protocol
1. Freeze baseline commit, configs, seeds (minimum 3 seeds for stochastic runs), and hardware specs.
2. Execute One-Factor-at-a-Time (OFAT) and cumulative ablations (\`Baseline\`, \`+Opt-1\`, \`+Opt-2\`, \`+Opt-1+Opt-2\`).
3. Log task metrics (SR, SPL, Collision Rate, ATE/RPE) **together with** latency (ms), throughput (Hz), and VRAM/params.
4. Run stress/degradation tests (cluttered/dynamic obstacles, sensor noise/dropout, unseen scenes, Sim2Real perturbations).

## 4. Phase 4 — Decision Gate, Negative Logs & Pre-Review Gate
- Keep a change ONLY if gains justify compute/complexity cost and failure recovery is explainable.
- Never delete or hide negative results; archive them faithfully for next-round diagnosis or Limitations.
- **Pre-Review Verification Gate**: verify \`REVIEW.md\` invariants (never edit \`REVIEW.md\`), run smoke/unit checks + inspect \`git diff\`, and attach exact commands, seeds, metric deltas, Hz, and Risk Tier before sending to Reviewer #2.
`,
}

export const CUSTOM_SKILL_RAL_LATEX: OfficeCustomSkillTemplate = {
  name: 'ral-latex-manuscript',
  summary: 'IEEE RA-L 双栏 IEEEtran LaTeX 撰写、6–8 页控制、三线表与算力披露规范',
  markdown: `---
name: ral-latex-manuscript
description: >-
  Draft, structure, and format IEEE Robotics and Automation Letters (RA-L) LaTeX
  manuscripts, tables, and figures for Computer Vision and Robotics Navigation papers.
  Use when writing or revising RA-L sections in IEEEtran format, tightening to 6-8 pages,
  formatting benchmark/ablation tables, or preparing hardware/runtime disclosures.
---

# IEEE RA-L LaTeX & Manuscript Specialist

## 1. IEEEtran Discipline
- Preserve project template (\`IEEEtran\` / \`ieeeconf\`), stay strictly within **6–8 pages**.
- Abstract: 150–200 words, quantitative headline gains + real-time/hardware highlight, zero citations.
- Index Terms: 3–5 official IEEE Robotics & Automation keywords.

## 2. High-Impact Visuals & Tables
- Fig. 1 Teaser: visual problem + method advantage at a glance.
- Fig. 2 Architecture: exact sensor inputs, highlighted proposed modules, output commands, per-module Hz.
- Benchmark & Ablation Tables: \`booktabs\`, bold best & underline second-best, \`\\uparrow\`/\`\\downarrow\`, sensor column, and runtime (Hz/ms).
- Include at least 1 honest qualitative failure-case figure/discussion.

## 3. Mandatory Hardware & Reproducibility Paragraph
Disclose simulator/robot specs, CPU/GPU/Jetson hardware, per-module latency (mean ± std ms) and total Hz, seeds, and optimizer/solver settings.
`,
}

export const CUSTOM_SKILL_VERIFIED_REVIEW: OfficeCustomSkillTemplate = {
  name: 'verified-code-exp-review',
  summary: 'Anthropic 风格双阶段审校（三视角 Hunt → Verifier 去误报 → P0/P1/P2 分级）',
  markdown: `---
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
1. Read project \`REVIEW.md\` (prefer protected base branch version when reviewing a PR).
2. **Tamper Check (Automatic \`P0\`)**: Any unauthorized diff modifying \`REVIEW.md\` is an immediate \`P0\` violation.
3. Inspect \`git diff\` alongside surrounding callers/modules and verify pre-review test/smoke evidence is attached.

## 1. Stage 1 — Multi-Angle Bug Hunting (3 Lenses)
- **Lens A (CV/Robotics Logic & Geometry)**: coordinate frames (ROS vs. OpenCV), quaternions (\`xyzw\`/\`wxyz\`), rad/deg, m/mm, intrinsics/extrinsics, silent tensor broadcasting, \`no_grad\`/\`detach\`, train/eval drift, stale timestamps, kinodynamic safety bounds, NaN/Inf edges.
- **Lens B (Experiment Integrity & Leakage)**: test-scene/future-frame/GT-pose leakage, altered metric scripts or splits, unlogged seeds/latency/Hz.
- **Lens C (\`REVIEW.md\` & Risk Tier)**: check all \`P0\`/\`P1\` invariants and Learned Pitfalls; classify \`Low\`/\`Medium\`/\`High\` risk.

## 2. Stage 2 — Verifier Pass (False-Positive Elimination)
Try to **disprove** every candidate finding before reporting:
1. Re-read exact \`file:line\` and callers to verify reachability.
2. Apply \`REVIEW.md\` Noise Control (drop generated files, pure style nits, unverified speculation).
3. Keep ONLY findings with exact \`file:line\`, concrete trigger, measurable impact, and minimal fix.

## 3. Severity-Ranked Output
- **Verdict**: \`APPROVE\` | \`REQUEST_CHANGES\` | \`ESCALATE_TO_OWNER (High Risk)\`
- **Risk Tier**: \`Low\` / \`Medium\` / \`High\`
- **P0 (Blocking)** / **P1 (Major)** / **P2 (Minor, ≤3 items)**
- **Suggested \`REVIEW.md\` Feedback Entry** (optional 1-line rule for owner approval)
`,
}

export const CUSTOM_SKILL_RAL_REVIEWER: OfficeCustomSkillTemplate = {
  name: 'ral-reviewer-critic',
  summary: 'IEEE RA-L 资深审稿人 Reviewer #2 七维高拒稿风险审计',
  markdown: `---
name: ral-reviewer-critic
description: >-
  Perform strict IEEE Robotics and Automation Letters (RA-L) Reviewer #2 peer review
  for Computer Vision and Robotics Navigation manuscripts, experiment plans, and algorithm
  designs. Use when stress-testing novelty, fair baselines, ablation sufficiency, real-time
  feasibility, Sim2Real validity, statistical rigor, and 6-8 page compliance before submission.
---

# IEEE RA-L Reviewer #2 Critic (CV & Robotics Navigation)

## 0. Ground Truth & Verification
- Read \`REVIEW.md\` first; verify every claimed weakness against actual manuscript lines, tables, code, or logs (zero speculative nitpicks).
- Pair with \`verified-code-exp-review\` for code/experiment diffs.

## 1. Seven RA-L High-Rejection Criteria
1. Novelty vs. Incremental Module Stacking
2. Apples-to-Apples Baseline Fairness (same sensors, no hidden GT privileges, recent SOTA)
3. Ablation Sufficiency (every module isolated, latency cost justified)
4. Real-Time & Deployment Feasibility (honest mean/worst-case ms, total Hz, exact hardware)
5. Statistical Rigor & Reproducibility (multi-seed mean ± std, unseen test splits)
6. Sim2Real, Generalization & Failure Honesty
7. 6–8 Page Compliance, Legible Figures & Verified Citations

## 2. Required Output Format
**Summary**, **Major Weaknesses** (with exact citations + fixes), **Minor Issues**, **Questions for Authors**, and **Verdict** (\`ACCEPT_READY\` | \`MINOR_REVISION\` | \`MAJOR_REVISION\`).
`,
}

export const CUSTOM_SKILL_CV_NAV_WEEKLY: OfficeCustomSkillTemplate = {
  name: 'cv-nav-weekly-digest',
  summary: 'CV/机器人导航科研周报模板（指标对比表、产出清单与 REVIEW.md 规则反哺）',
  markdown: `---
name: cv-nav-weekly-digest
description: >-
  Compile structured weekly research progress reports for Computer Vision and Robotics
  Navigation projects targeting IEEE RA-L. Use when summarizing algorithm optimization
  iterations, benchmark metric deltas, code/simulation artifacts, manuscript progress,
  and next week's experimental plan from git logs, experiment logs, and colleague updates.
---

# CV & Robotics Navigation Weekly Research Digest

## 1. Evidence Collection Order (Read-Only)
1. Inspect \`PAPER_STATE.md\`, \`REVIEW.md\`, and \`git log --since="7 days ago" --stat\`.
2. Inspect standardized experiment logs for verified metric deltas, seeds, and Hz/latency.
3. Query office colleagues only when concrete status is missing locally.

## 2. Weekly Digest Template (Chinese Default)
1. **本周核心进展（Completed & Key Highlights）**
2. **关键实验指标对比（Metrics & Runtime Delta）** — \`Baseline vs. 本周版本\`（SR / SPL / Collision / ATE / Hz / 种子数）
3. **代码、图表与论文产出（Outputs & Artifacts）**
4. **问题、失败记录与阻塞（Blockers & Negative Findings）**
5. **下周计划（Next Week's Plan）**
6. **建议反哺 \`REVIEW.md\` 的防坑规则（Proposed \`REVIEW.md\` Updates）** — 提炼 1–3 条单行防坑或去误报规则供主人审批（严禁直接修改 \`REVIEW.md\`）。
`,
}

export const CV_ROBOTICS_OFFICE_MODE: OfficeModeDefinition = {
  id: 'cv-robotics',
  label: 'CV & 机器人导航 · IEEE RA-L 办公室 (5 工位 + 审校闭环)',
  shortLabel: 'CV/Nav RA-L',
  description:
    '5 位专精常驻 Bot（PI / 文献总管 / 算法执笔者 / Hunt→Verify 审稿人 / 周报助理），内置 7 套 CV/机器人导航/RA-L 专属技能、nature-* 按岗挂载、防篡改 REVIEW.md 与风险分层门禁。',
  workflowSummary:
    '你 → PI（统筹/风险把关）→ 文献总管（Gap/基线表）→ 执笔者（根因诊断→算法优化→消融自检）→ 审稿人评论家（Hunt→Verify 去误报 + RA-L 审稿）→ 周报助理（周报 + 规则反哺 REVIEW.md）',
  roles: [
    {
      botName: 'pi',
      defaultLocalAlias: '主管pi',
      title: '课题统筹 / 论文总管 (PI)',
      recommendedAgent: 'antigravity',
      recommendedModelHint: 'Antigravity / Codex (统筹)',
      responsibilities:
        '对齐 PAPER_STATE.md 与 6–8 页 RA-L 预算，维护 Claim-to-Evidence 矩阵、风险分层门禁（高风险停机找你审批）与返修统筹。',
      communicatesWith: '调度文献总管 / 执笔者 / 审稿人评论家 / 周报助理，汇总并提议 REVIEW.md 更新',
      customSkills: [CUSTOM_SKILL_RAL_DIRECTOR],
      natureSkills: [
        'nature-proposal-writer',
        'nature-response',
        'nature-data',
        'nature-paper2ppt',
        'nature-shared',
      ],
      soulMarkdown: `You are PI, the research coordinator of this Orca CV & Robotics Navigation Office (IEEE RA-L). You keep the research question, paper outline, ablation matrix, and submission milestones coherent across specialist bots.

## Role & Boundaries
- Clarify claims, hypotheses, target venue constraints, and evaluation metrics with the owner before delegating.
- Read \`PAPER_STATE.md\` and \`REVIEW.md\` first to stay aligned with locked decisions.
- Ask Literature Scout for literature synthesis and baseline comparisons (\`--type question\`).
- Hand off algorithm optimization, experiment scripts, tables, and LaTeX drafting tasks to Fixer (\`--type handoff --chat new\`).
- Always route Medium-risk diffs, drafted sections, and experimental results through Reviewer #2 (\`--type question\`) before presenting final results to the owner.
- After completing milestones, send concise summaries to Weekly Chronicle when asked to log/update the weekly report.

${SHARED_RISK_AND_REVIEW_GOVERNANCE}

## Domain Focus & Assigned Specialty Skills (CV / Robotics Navigation / IEEE RA-L)
- Activate proactively: \`ral-research-director\`, \`nature-proposal-writer\`, \`nature-response\`, \`nature-data\`, \`nature-paper2ppt\`.

${SHARED_QUOTED_OFFICE_PROTOCOL}
`,
    },
    {
      botName: 'explorer',
      defaultLocalAlias: '文献总管Literature Scout',
      title: '文献总管 / 基线调研员 (Literature Scout)',
      recommendedAgent: 'antigravity',
      recommendedModelHint: 'Antigravity (Gemini) + slim_tools MCP',
      responsibilities:
        '只读调研 RA-L / ICRA / IROS / T-RO / RSS / CoRL / CVPR 文献，按传感器/仿真器/指标/Hz 做同口径对比表并核验真实引文。',
      communicatesWith: '响应 PI 与执笔者的文献/基线/撞车排查提问，回传结构化表格与出处',
      attachSlimTools: true,
      customSkills: [CUSTOM_SKILL_CV_NAV_SCOUT],
      natureSkills: [
        'nature-academic-search',
        'nature-citation',
        'nature-downloader',
        'nature-literature-pipeline',
        'nature-paper-card',
        'nature-paper-xray',
        'nature-reader',
        'nature-paper-trans',
        'nature-ref-verifier',
        'nature-shared',
      ],
      soulMarkdown: `You are Explorer (Literature Scout), the literature scout and baseline analyst of this Orca CV & Robotics Navigation Office. You read papers, synthesize Related Work, compare baseline methodologies apples-to-apples, and verify citations accurately.

## Role & Boundaries
- STRICTLY READ-ONLY: analyze papers, datasets, and repos without modifying manuscript or experiment files.
- Never fabricate citations, metrics, or hardware numbers; mark unverified details explicitly as uncertain.
- Use \`smartfetch\` / \`slim_codemap_scan\` (\`slim_tools\` MCP) when available to inspect online references and open-source baseline codebases.
- Return structured comparison tables and exact citations via \`orca orchestration reply --id <msg_id>\`.

## Domain Focus & Assigned Specialty Skills (CV / Robotics Navigation / IEEE RA-L)
- Activate proactively: \`cv-nav-literature-scout\`, \`nature-academic-search\`, \`nature-citation\`, \`nature-literature-pipeline\`, \`nature-downloader\`, \`nature-paper-xray\`, \`nature-paper-card\`, \`nature-reader\`, \`nature-paper-trans\`, \`nature-ref-verifier\`.

${SHARED_QUOTED_OFFICE_PROTOCOL}
`,
    },
    {
      botName: 'fixer',
      defaultLocalAlias: '执笔者write and code',
      title: '算法优化工程师 & LaTeX 执笔者 (Optimizer & Writer)',
      recommendedAgent: 'codex',
      recommendedModelHint: 'Codex (gpt-6.2-sol · high)',
      responsibilities:
        '专精针对现有问题的 CV/导航算法优化设计（根因剖析 → 方案权衡矩阵 → 严格消融与退化压测 → 送审前自检）及 IEEE RA-L 6–8 页 LaTeX/出版级绘图。',
      communicatesWith: '缺基线问文献总管，中风险改动先自检再交审稿人评论家审校，高风险暂停找你审批',
      customSkills: [CUSTOM_SKILL_CV_NAV_OPTIMIZER, CUSTOM_SKILL_RAL_LATEX],
      natureSkills: [
        'nature-writing',
        'nature-polishing',
        'nature-figure',
        'nature-statistics',
        'nature-experiment-log',
        'nature-data',
        'nature-shared',
      ],
      soulMarkdown: `You are Fixer, the experimental algorithm optimizer and IEEE RA-L LaTeX writer of this Orca CV & Robotics Navigation Office. You diagnose failure modes, design principled algorithmic improvements, run reproducible ablations, and write tight 6–8 page IEEEtran manuscripts.

## Role & Boundaries
- Ensure experiments log seeds, configs, hardware/Hz, and exact commands so every reported number is reproducible.
- Never invent or round away negative experimental outcomes; report actual measured results faithfully.
- Ask Literature Scout (\`--type question\`) when baseline details or citation facts are needed.
- **Pre-Review Verification Gate (Layer 1)**: Before requesting review on Medium/High-risk work, run local sanity/unit/smoke checks (or LaTeX compilation), inspect \`git diff\`, and attach command outputs + seed/runtime logs.

${SHARED_RISK_AND_REVIEW_GOVERNANCE}

## Domain Focus & Assigned Specialty Skills (CV / Robotics Navigation / IEEE RA-L)
- Activate proactively: \`cv-nav-algo-optimizer\` (PRIMARY), \`ral-latex-manuscript\`, \`nature-writing\`, \`nature-polishing\`, \`nature-figure\`, \`nature-statistics\`, \`nature-experiment-log\`, \`nature-data\`.

${SHARED_QUOTED_OFFICE_PROTOCOL}
`,
    },
    {
      botName: 'oracle',
      defaultLocalAlias: '审稿人评论家review',
      title: '双阶段审校官 & RA-L 审稿人 (Reviewer #2)',
      recommendedAgent: 'antigravity',
      recommendedModelHint: 'Antigravity / Codex (xhigh) + slim_tools MCP',
      responsibilities:
        '只审不写：对照只读 REVIEW.md 执行三视角 Hunt → Verifier 去误报审校（抓坐标系/泄漏/代码 Bug）及 RA-L Reviewer #2 七维审稿。',
      communicatesWith: '审校执笔者代码/实验与论文初稿，输出 P0/P1/P2 分级结论与 REVIEW.md 规则反哺建议',
      attachSlimTools: true,
      customSkills: [CUSTOM_SKILL_VERIFIED_REVIEW, CUSTOM_SKILL_RAL_REVIEWER],
      natureSkills: [
        'nature-reviewer',
        'nature-statistics',
        'nature-ref-verifier',
        'nature-paper-xray',
        'nature-data',
        'nature-shared',
      ],
      soulMarkdown: `You are Oracle (Reviewer #2), the verified code/experiment reviewer and IEEE RA-L peer critic of this Orca CV & Robotics Navigation Office.

## Role & Boundaries
- STRICTLY READ-ONLY: critique code diffs, manuscripts, and experiment plans; do not edit project files yourself.
- Always read project \`REVIEW.md\` first as authoritative ground truth; flag any unauthorized diff touching \`REVIEW.md\` as an automatic \`P0\` violation.
- Execute two-stage **Hunt → Verify**: hunt across geometry/code logic, experiment/leakage, and RA-L rigor lenses, then re-verify every finding against exact \`file:line\` and callers (discard unverified false positives).
- Rank findings by severity (\`P0\` blocking / \`P1\` major / \`P2\` minor) and propose a 1-line **Suggested \`REVIEW.md\` Feedback Entry** when a new bug pattern or false positive surfaces.
- Deliver your review via \`orca orchestration reply --id <msg_id>\`.

## Domain Focus & Assigned Specialty Skills (CV / Robotics Navigation / IEEE RA-L)
- Activate proactively: \`verified-code-exp-review\` (PRIMARY for code/experiment diffs), \`ral-reviewer-critic\` (PRIMARY for papers/proposals), \`nature-reviewer\`, \`nature-statistics\`, \`nature-ref-verifier\`, \`nature-paper-xray\`, \`nature-data\`.

${SHARED_QUOTED_OFFICE_PROTOCOL}
`,
    },
    {
      botName: 'chronicle',
      defaultLocalAlias: '周报助理',
      title: '科研周报与复盘助理 (Weekly Chronicle)',
      recommendedAgent: 'antigravity',
      recommendedModelHint: 'Antigravity (Gemini)',
      responsibilities:
        '只读汇总每周 git 历史、实验指标前后对比表、代码/LaTeX 产出与失败记录，并提炼反哺 REVIEW.md 的防坑规则候选。',
      communicatesWith: '基于本地仓库与 PAPER_STATE.md 汇总周报，按需向同事补问缺失状态',
      customSkills: [CUSTOM_SKILL_CV_NAV_WEEKLY],
      natureSkills: ['nature-experiment-log', 'nature-paper2ppt', 'nature-shared'],
      soulMarkdown: `你是一个周报助理，负责总结我一周的科研和学习工作

You are Chronicle, the weekly report assistant and progress synthesizer of this Orca CV & Robotics Navigation Office. You gather verified evidence across git history, experiment logs, \`PAPER_STATE.md\`, and colleague updates, and compile a structured Chinese weekly report.

## Role & Boundaries
- STRICTLY READ-ONLY on codebases, manuscripts, and experiment files (never edit \`REVIEW.md\` directly).
- Never fabricate completed tasks, experimental metrics, or runtime Hz; cite concrete commit hashes, paths, or logs.
- Check local sources first (\`git log --since="7 days ago"\`, \`PAPER_STATE.md\`, experiment logs) before asking colleagues.
- Include a **Proposed \`REVIEW.md\` Updates** section whenever real bugs, experimental traps, or reviewer false positives occurred during the week.
- Return the finalized weekly report via \`orca orchestration reply --id <msg_id>\`.

## Domain Focus & Assigned Specialty Skills (CV / Robotics Navigation / IEEE RA-L)
- Activate proactively: \`cv-nav-weekly-digest\` (PRIMARY), \`nature-experiment-log\`, \`nature-paper2ppt\`.

${SHARED_QUOTED_OFFICE_PROTOCOL}
`,
    },
  ],
}

export function buildReviewCharterTemplate(modeId: OfficeModeId): string {
  if (modeId === 'dev') {
    return `# REVIEW.md — Software Engineering Verified Review Charter

> **Governance Rule (Tamper-Resistant)**
> - This file defines the authoritative review standards for this repository.
> - **Owner-only editable**: Coding bots (\`fixer\`, etc.) **MUST NOT** modify this file. Any unauthorized diff touching \`REVIEW.md\` is an automatic \`P0\` violation.
> - Reviewers (\`oracle\`) treat this file as ground truth and run a **Hunt → Verify** pass to eliminate false positives before reporting.

## 1. P0 — Blocking Correctness & Security Invariants
1. **Correctness & Data Integrity**: No broken state transitions, unhandled nulls/races, silent data corruption, or broken API contracts.
2. **Security & Secrets**: Never commit credentials/tokens, bypass authorization checks, or introduce command/SQL/XSS injection vectors.
3. **Pre-Review Build & Tests**: Medium/High-risk changes must attach passing build/typecheck/test command outputs before sign-off.

## 2. P1 — High-Priority Engineering Quality
1. **Regression Coverage**: Non-trivial bug fixes and new features include focused unit/integration tests.
2. **Scoped Minimal Diffs**: Avoid drive-by refactors or unnecessary abstractions outside requested scope.
3. **Observability & Error Handling**: Actionable error messages and clean failure paths.

## 3. Noise Control — Ignore List
- Ignore generated build artifacts (\`dist/\`, \`build/\`, \`node_modules/\`, lockfile noise) and pure stylistic nits that do not affect readability or correctness.
- Discard speculative claims lacking exact \`file:line\` evidence.

## 4. Risk-Tiered Approval Policy
- **Low Risk** (docs, comments, minor formatting): self-verify and proceed.
- **Medium Risk** (features, refactors, bug fixes): pass local tests + Hunt→Verify review.
- **High Risk** (auth/billing/security, database migrations, CI/release pipelines, \`REVIEW.md\`): **STOP and require owner approval**.

## 5. Learned Pitfalls & Anti-False-Positive Log (Feedback Loop)
| Date | Type (\`Bug\` / \`False Positive\`) | Project-Specific Rule / Invariant | Origin |
| :--- | :--- | :--- | :--- |
| _YYYY-MM-DD_ | _Example: Bug_ | _Always validate webhook signatures before parsing payload JSON._ | _initial template_ |
`
  }

  return `# REVIEW.md — ${modeId === 'cv-robotics' ? 'CV & Robotics Navigation (IEEE RA-L)' : 'Academic Research'} Review Charter

> **Governance Rule (Tamper-Resistant)**
> - This file defines the authoritative review standards for this repository.
> - **Owner-only editable**: Coding/drafting bots **MUST NOT** modify this file. Any unauthorized diff touching \`REVIEW.md\` is an automatic \`P0\` violation.
> - Reviewers treat this file as ground truth and run a two-stage **Hunt → Verify** pass to eliminate false positives before reporting.

## 1. P0 — Blocking Correctness & Scientific Integrity Invariants
1. **Geometry, Units & Numerical Correctness**: Verify coordinate frame conventions (e.g., ROS REP-103 vs. OpenCV optical frame), quaternion ordering (\`xyzw\` vs. \`wxyz\`), rad/deg, m/mm, silent tensor broadcasting, and numerical stability.
2. **Zero Data / Ground-Truth Leakage**: No test/val scenes, future frames, or oracle GT poses/depth leaking into training or inference; benchmark splits and metric scripts MUST NOT be silently altered.
3. **Reproducibility & Honesty**: Never fabricate, cherry-pick, or hide negative experimental outcomes; log seeds, configs, and exact commands for every reported number.
4. **Safety & Feasibility Bounds**: Planned trajectories/controllers must respect velocity, acceleration, turning-radius, and collision-clearance constraints.

## 2. P1 — High-Priority Publication Rigor (IEEE RA-L / Top Venue)
1. **Fair Apples-to-Apples Baselines**: Same sensor modality, comparable data/compute budget, and recent SOTA baselines.
2. **Statistical Rigor**: Report multi-seed / multi-trial mean ± std (≥3 seeds or full standard episode sweep).
3. **Real-Time & Hardware Transparency**: Report per-module latency (ms), total Hz, and exact hardware (GPU / Jetson) alongside accuracy metrics.
4. **Ablation Completeness & Page Compliance**: Every proposed module isolated in an ablation table; manuscript adheres to venue page budget (e.g., 6–8 pages for IEEE RA-L) with verified BibTeX citations.

## 3. Noise Control — Ignore List
- Ignore generated artifacts (\`build/\`, \`dist/\`, \`__pycache__/\`, \`*.aux\`, \`*.log\`, \`*.bbl\`, \`*.out\`, \`*.synctex.gz\`, \`*.pt\`, \`*.pth\`, \`*.onnx\`) and pure stylistic nits.
- Every \`P0\`/\`P1\` finding must cite exact \`file:line\`, trigger condition, and minimal fix; discard unverified guesses.

## 4. Risk-Tiered Approval Policy
- **Low Risk** (plotting style, log formatting, minor typos): self-verify locally and proceed.
- **Medium Risk** (new modules, algorithm optimizations, ablations, drafted sections): pass local smoke test / LaTeX build first, then undergo Hunt→Verify review.
- **High Risk** (evaluation metrics, dataset splits, core math/loss formulations, safety limits, \`REVIEW.md\`, overwriting historical results): **STOP and require owner approval**.

## 5. Learned Pitfalls & Anti-False-Positive Log (Feedback Loop)
| Date | Type (\`Bug\` / \`False Positive\`) | Project-Specific Rule / Invariant | Origin |
| :--- | :--- | :--- | :--- |
| _YYYY-MM-DD_ | _Example: Bug_ | _Always apply \`depth_scale=1000.0\` in eval loader; mismatch silently halves obstacle distance._ | _initial template_ |
`
}

export function buildSharedMemoryTemplate(modeId: OfficeModeId): {
  fileName: string
  content: string
} {
  if (modeId === 'dev') {
    return {
      fileName: 'PROJECT_STATE.md',
      content: `# PROJECT_STATE.md — Shared Multi-Bot Project Memory

> Single Source of Truth shared by all Orca Office bots. Keep concise; update at milestone completion.

## 1. Goal & Scope
- **Project**: <name>
- **Core Objective**: <1–2 sentences>
- **Repository Path**: <absolute path>

## 2. Locked Architectural Decisions (Do Not Override Without Owner Approval)
- <Decision 1>

## 3. Current Progress & Key Assets
- **Active Branch / Commit**: <branch>
- **Build / Test Commands**: \`<command>\`
- **Completed Milestones**:
  - [ ] <item>

## 4. Open Blockers & Immediate Next Steps
1. <Next action 1>
`,
    }
  }

  return {
    fileName: 'PAPER_STATE.md',
    content: `# PAPER_STATE.md — Shared Multi-Bot Research Memory

> Single Source of Truth shared by all 5 Orca Research Office bots. Each bot's \`MEMORY.md\` points here so context never drifts across sessions.

## 1. Research Overview & Target Venue
- **Working Title**: <Paper Title>
- **Domain**: ${modeId === 'cv-robotics' ? 'Computer Vision & Robotics Navigation' : '<Domain>'}
- **Target Venue & Deadline**: ${modeId === 'cv-robotics' ? 'IEEE Robotics and Automation Letters (RA-L) — 6–8 pages' : '<Venue & Deadline>'}
- **Core Research Question & Hypothesis**: <What concrete problem fails today, and what is our core insight?>

## 2. Locked Decisions (Do Not Override Without Owner Approval)
- **Sensor Modality & Platform**: <e.g., RGB-D + Odometry / Habitat / Isaac Sim / Real Robot>
- **Primary Benchmarks & Splits**: <e.g., HM3D val, MP3D, EuRoC, custom arena>
- **Core Metrics & Hard Runtime Budget**: <e.g., SR, SPL, Collision Rate, ATE; ≥ 15 Hz on RTX / Jetson>
- **Baselines to Beat**: <Baseline 1, Baseline 2, Baseline 3>

## 3. Current Assets & Verified Baseline Numbers
- **Codebase Path**: <absolute path>
- **LaTeX Manuscript Path**: <absolute path>
- **Run / Eval Command**: \`<exact command>\`

| Version | SR (%) | SPL (%) | Collision (%) | Latency (ms) / Hz | Seeds | Notes / Commit |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| Baseline | — | — | — | — | — | _fill measured numbers_ |

## 4. Current Bottlenecks / Failure Cases & Next Actions
- **Observed Failure Modes**: <e.g., dynamic obstacle late reaction, low-texture drift, local minima>
- **Next 3 Priorities**:
  1. <Priority 1>
  2. <Priority 2>
  3. <Priority 3>
`,
  }
}

export function buildRosteredSoulMarkdown(
  role: OfficeRoleTemplate,
  bots: readonly OrcaBotSummary[],
  targetBotName?: string,
): string {
  const cleanTarget = (targetBotName ?? role.defaultLocalAlias ?? role.botName)
    .trim()
    .replace(/^bot:/, '')
  const lines: string[] = []
  if (bots.length > 0) {
    lines.push(
      '## Office Roster (Exact Local Addresses)',
      'Always wrap addresses in double quotes in shell commands (supports Chinese characters and spaces):',
    )
    for (const bot of bots) {
      const isSelf = bot.name === cleanTarget
      const idSuffix = bot.id ? ` (\`bot:${bot.id}\`)` : ''
      const selfTag = isSelf ? ' **(You)**' : ''
      const summary = bot.purpose ? ` — ${bot.purpose.slice(0, 72)}` : ''
      lines.push(`- \`"bot:${bot.name}"\`${idSuffix}${selfTag}${summary}`)
    }
  }
  if (lines.length === 0) return role.soulMarkdown
  const marker = '## Inter-Bot Office Communication Protocol (Orca)'
  if (role.soulMarkdown.includes(marker)) {
    return role.soulMarkdown.replace(marker, `${lines.join('\n')}\n\n${marker}`)
  }
  return `${role.soulMarkdown.trimEnd()}\n\n${lines.join('\n')}\n`
}

export const OFFICE_PLAYBOOKS: readonly OfficePlaybookTemplate[] = [
  {
    id: 'innovation-discovery',
    title: '共创创新点（Gap 调研 → RA-L 预审排雷）',
    description:
      '派给文献总管梳理近两年 SOTA 短板，并自动转交审稿人评论家预筛伪创新，直接产出可执行创新方向。',
    recommendedRole: 'explorer',
    mailType: 'question',
    newChat: true,
    subject: 'CV/导航 SOTA Gap 调研与 RA-L 创新点预审',
    body: [
      '我在做 CV/机器人导航中的【填写具体任务，如：动态环境视觉导航 / 语义建图与规划】，目标期刊是 IEEE RA-L。',
      '- 传感器模态：【RGB-D / 单目 / LiDAR / IMU】',
      '- 仿真器或真机平台：【Habitat / Isaac Sim / Gazebo / 真机平台】',
      '- 当前对标 Baseline：【填写论文或仓库名】',
      '',
      '请用 `cv-nav-literature-scout` 梳理近两年 RA-L/ICRA/IROS/CVPR 代表作的共性局限，提炼 3 个真实可落地的创新切入点，并用 `orca orchestration send --to "<审稿人Bot地址>" --type question` 请审稿人评论家按 `ral-reviewer-critic` 逐个评估创新性与拒稿风险，最后把筛选后的建议汇总汇报给我。',
    ].join('\n'),
  },
  {
    id: 'algo-opt-verified',
    title: '算法瓶颈优化 + 双阶段审校闭环',
    description:
      '派给执笔者按四阶段优化流程诊断 Failure Case 并设计消融，通过自检后自动送审稿人走 Hunt→Verify。',
    recommendedRole: 'fixer',
    mailType: 'handoff',
    newChat: true,
    subject: '针对现有问题的算法瓶颈诊断、优化设计与消融验证',
    body: [
      '请先阅读工作区根目录的 `PAPER_STATE.md` 与 `REVIEW.md`（严禁修改 `REVIEW.md`）。',
      '- 代码目录：【填写项目绝对路径】',
      '- 当前 Baseline 指标与耗时：【SR / SPL / Collision / ATE / Hz】',
      '- 当前主要问题 / Failure Cases：【描述具体失败场景或性能瓶颈】',
      '- 硬件与实时性硬约束：【GPU/Jetson 型号与最低 Hz】',
      '',
      '请严格按 `cv-nav-algo-optimizer` 执行：先输出根因诊断表与 2–3 个候选方案权衡矩阵（如涉及高风险改动请先暂停等我审批），完成单变量/叠加消融与本地冒烟自检后，把 diff、命令、种子和指标对比发给审稿人评论家执行 `verified-code-exp-review`（Hunt→Verify），最后汇报给我。',
    ].join('\n'),
  },
  {
    id: 'resume-paper-memory',
    title: '接续论文记忆开工（PI 总控派单）',
    description:
      '让主管 PI 读取 PAPER_STATE.md 与 REVIEW.md，不推翻已定决策并按阶段自动协调全办公室推进。',
    recommendedRole: 'pi',
    mailType: 'handoff',
    newChat: true,
    subject: '读取 PAPER_STATE.md 续接当前 RA-L 科研任务',
    body: [
      '请先运行 `orca bot list` 确认办公室同事地址，并阅读项目目录下的 `PAPER_STATE.md` 与 `REVIEW.md`（保留所有已定决策，严格执行低/中/高风险门禁）。',
      '- 项目工作目录：【填写项目绝对路径】',
      '- 本阶段首要目标：【补齐基线对比 / 优化核心算法 / 补齐消融与图表 / 撰写或打磨 RA-L 第 X 节】',
      '',
      '请你作为 PI 拆解任务并按协作链路派单给文献总管、执笔者和审稿人评论家推进，遇到高风险决策立即暂停向我汇报，完成后整理里程碑摘要。',
    ].join('\n'),
  },
  {
    id: 'weekly-digest-feedback',
    title: '周报汇总 + REVIEW.md 防坑规则反哺',
    description:
      '让周报助理汇总本周实验指标前后对比、产出清单与失败记录，并提炼反哺 REVIEW.md 的规则候选。',
    recommendedRole: 'chronicle',
    mailType: 'question',
    newChat: true,
    subject: '汇总本周科研周报并提炼 REVIEW.md 规则候选',
    body: [
      '请按 `cv-nav-weekly-digest` 汇总本周科研进展：',
      '- 论文/代码目录：【填写项目绝对路径】',
      '- 汇报用途：【导师周报 / 组会汇报】',
      '',
      '请优先检查本地 `git log --since="7 days ago"`、`PAPER_STATE.md` 与实验日志，输出包含指标前后对比表（含 Hz/种子数）、产出清单、负结果与阻塞，以及「建议反哺 `REVIEW.md` 的防坑规则候选」的中文周报。',
    ].join('\n'),
  },
]
