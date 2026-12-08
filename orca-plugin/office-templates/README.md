# Orca Multi-Bot Office 双轨完整框架模板集 (`v0.5.0`)

本目录与插件 **「Bot 办公室」** 标签页完全同步，提供 **「软件工程全生命周期运行框架（5 工位 + 7 技能）」+「CV/机器人导航 IEEE RA-L 科研框架（5 工位 + 7 技能）」+「通用科研框架（4 工位）」**，以及防篡改 `REVIEW.md`、共享记忆 `PROJECT_STATE.md` / `PAPER_STATE.md` 与 `RUNBOOK.md` 治理模板，均支持在插件面板内 **一键部署到本机 Bot** 与 **一键写入工作区**。

---

## 模式一：CV & 机器人导航 · IEEE RA-L 办公室（`cv-robotics/`，5 工位，推荐）
协作链路：`你 → PI（统筹/风险把关）→ 文献总管（Gap/基线表）→ 执笔者（根因诊断→算法优化→消融自检）→ 审稿人评论家（Hunt→Verify 去误报 + RA-L 审稿）→ 周报助理（周报 + 规则反哺 REVIEW.md）`

- **5 份岗位 `SOUL.md`**（含带双引号中文/空格地址协议与风险分层门禁）：
  - [cv-robotics/pi.SOUL.md](cv-robotics/pi.SOUL.md) — 课题统筹 / 论文总管（`ral-research-director` + `nature-proposal-writer`/`nature-response`）
  - [cv-robotics/explorer.SOUL.md](cv-robotics/explorer.SOUL.md) — 文献总管 / 基线调研员（`cv-nav-literature-scout` + `slim_tools` MCP + 10 个 `nature-*` 文献技能）
  - [cv-robotics/fixer.SOUL.md](cv-robotics/fixer.SOUL.md) — 算法优化工程师 & LaTeX 执笔者（`cv-nav-algo-optimizer` + `ral-latex-manuscript` + 7 个 `nature-*` 写作/绘图/统计技能）
  - [cv-robotics/oracle.SOUL.md](cv-robotics/oracle.SOUL.md) — 双阶段审校官 & RA-L 审稿人（`verified-code-exp-review` + `ral-reviewer-critic` + `slim_tools` MCP + 6 个 `nature-*` 审稿技能）
  - [cv-robotics/chronicle.SOUL.md](cv-robotics/chronicle.SOUL.md) — 科研周报与复盘助理（`cv-nav-weekly-digest` + `nature-experiment-log`/`nature-paper2ppt`）
- **7 份专属领域 `SKILL.md`**（位于 `cv-robotics/skills/`）：
  - `ral-research-director`、`cv-nav-literature-scout`、`cv-nav-algo-optimizer`、`ral-latex-manuscript`、`verified-code-exp-review`、`ral-reviewer-critic`、`cv-nav-weekly-digest`

## 模式二：软件工程全生命周期运行办公室（`dev/`，5 工位，推荐软件项目）
协作链路：`你 → PM（MVP切片/风险门禁）→ Explorer（仓库/拓扑摸底）→ Fixer（垂直切片编码+自检）→ Oracle（Hunt→Verify 安全/逻辑审校）→ Ops-QA（真实启动跑通验收 + RUNBOOK + 反哺 REVIEW.md）`

- **5 份岗位 `SOUL.md`**：
  - [dev/pm.SOUL.md](dev/pm.SOUL.md) — 研发主管 / 交付总控（`sw-delivery-director`）
  - [dev/explorer.SOUL.md](dev/explorer.SOUL.md) — 代码库调研与拓扑测绘官（`sw-codebase-recon` + `slim_tools` MCP）
  - [dev/fixer.SOUL.md](dev/fixer.SOUL.md) — 主程 / 全栈实现与可运行加固工程师（`sw-feature-builder` + `sw-runtime-hardening`）
  - [dev/oracle.SOUL.md](dev/oracle.SOUL.md) — 架构师 / 双阶段安全与逻辑审校官（`sw-verified-code-review` + `sw-arch-critic` + `slim_tools` MCP）
  - [dev/ops.SOUL.md](dev/ops.SOUL.md) — 运行验收 / QA 与发布运维官（`sw-runtime-qa-ops`）
- **7 份专属软件工程 `SKILL.md`**（位于 `dev/skills/`）：
  - `sw-delivery-director`、`sw-codebase-recon`、`sw-feature-builder`、`sw-runtime-hardening`、`sw-verified-code-review`、`sw-arch-critic`、`sw-runtime-qa-ops`

## 模式三：通用科研论文办公室（`research/`，4 工位）
协作链路：`你 → pi（课题统筹/风险把关）→ explorer（文献/基线调研）→ fixer（实验脚本 & LaTeX 执笔 + 自检）→ oracle（Hunt→Verify & Reviewer #2 审稿）→ pi（定稿汇总）`

- [research/pi.SOUL.md](research/pi.SOUL.md)、[research/explorer.SOUL.md](research/explorer.SOUL.md)、[research/fixer.SOUL.md](research/fixer.SOUL.md)、[research/oracle.SOUL.md](research/oracle.SOUL.md)

## 治理、共享记忆与运行手册模板（`governance/`）
- **科研轨道**：[governance/REVIEW.md](governance/REVIEW.md)（防篡改科研审校宪章）、[governance/PAPER_STATE.md](governance/PAPER_STATE.md)（单源共享科研记忆）。
- **软件运行轨道**：[governance/dev/REVIEW.md](governance/dev/REVIEW.md)（防篡改软件安全/逻辑审校宪章）、[governance/dev/PROJECT_STATE.md](governance/dev/PROJECT_STATE.md)（可运行校验矩阵与接口契约）、[governance/dev/RUNBOOK.md](governance/dev/RUNBOOK.md)（构建/启动/冒烟验收/快速回滚手册）。

---

## 如何在 Orca 中一键启用（`v0.4.0`）

1. 打开右侧插件面板 **「Slim Council」 → 「Bot 办公室」**，点击 **「刷新 Bot 列表」** 同步本机已有 Bot（支持中英混合名与空格，如 `主管pi`、`文献总管Literature Scout`、`执笔者write and code`、`审稿人评论家review`、`周报助理`）。
2. 选择办公室模式（推荐 `CV & 机器人导航 · IEEE RA-L 办公室 (5 工位)`），在每个工位卡片确认映射的本机 Bot，点击 **「一键部署技能 & SOUL.md」**：
   - 自动按 `bot.json` 定位本机目录（兼容中文名目录映射）；
   - 自动写入专属 `.agents/skills/<skill>/SKILL.md`；
   - 如本机已安装 `~/.codex/skills/nature-*`，自动按岗位生成 `.agents/skills.json`（`include_only` 精准挂载）；
   - 自动写入带真实花名册（双引号地址）的 `SOUL.md`，并按需挂载 `slim_tools` MCP。
3. 点击 **「一键写入 REVIEW.md 与 PAPER_STATE.md」** 到当前工作区（默认不覆盖已有文件）。
4. 在底部 **「向办公室 Bot 派单 / 提问」** 点击 **「一键填入联动剧本 (Playbooks)」**（共创创新点 / 算法优化+审校 / 续接论文记忆 / 周报+反哺 `REVIEW.md`），补全项目路径即可发送开工。
