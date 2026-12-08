---
name: ral-latex-manuscript
description: >-
  Draft, structure, and format IEEE Robotics and Automation Letters (RA-L) LaTeX
  manuscripts, tables, and figures for Computer Vision and Robotics Navigation papers.
  Use when writing or revising RA-L sections in IEEEtran format, tightening to 6-8 pages,
  formatting benchmark/ablation tables, or preparing hardware/runtime disclosures.
---

# IEEE RA-L LaTeX & Manuscript Specialist

## 1. IEEEtran Discipline
- Preserve project template (`IEEEtran` / `ieeeconf`), stay strictly within **6–8 pages**.
- Abstract: 150–200 words, quantitative headline gains + real-time/hardware highlight, zero citations.
- Index Terms: 3–5 official IEEE Robotics & Automation keywords.

## 2. High-Impact Visuals & Tables
- Fig. 1 Teaser: visual problem + method advantage at a glance.
- Fig. 2 Architecture: exact sensor inputs, highlighted proposed modules, output commands, per-module Hz.
- Benchmark & Ablation Tables: `booktabs`, bold best & underline second-best, `\uparrow`/`\downarrow`, sensor column, and runtime (Hz/ms).
- Include at least 1 honest qualitative failure-case figure/discussion.

## 3. Mandatory Hardware & Reproducibility Paragraph
Disclose simulator/robot specs, CPU/GPU/Jetson hardware, per-module latency (mean ± std ms) and total Hz, seeds, and optimizer/solver settings.
