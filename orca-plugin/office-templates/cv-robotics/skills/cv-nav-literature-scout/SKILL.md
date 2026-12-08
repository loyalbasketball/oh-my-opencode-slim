---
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
2. Markdown Comparison Table (mark unverified fields as `N/R` or `Uncertain`; never fabricate citations or metrics).
3. Top 3–5 Recommended Baselines with fair-comparison constraints.
