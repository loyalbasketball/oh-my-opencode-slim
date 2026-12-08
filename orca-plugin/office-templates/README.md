# Orca Multi-Bot Office `SOUL.md`、专精技能与审校治理模板集 (`v0.4.0`)

本目录与插件 **「Bot 办公室」** 标签页完全同步，提供 **三套多 Bot 办公室模板 + 7 套领域专精 `SKILL.md` + 防篡改 `REVIEW.md` / 共享记忆 `PAPER_STATE.md` 治理模板**，均支持在插件面板内 **一键部署到本机 Bot** 与 **一键写入工作区**。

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

## 模式二：软件研发办公室（`dev/`，4 工位）
协作链路：`你 → pm（拆解派单/风险把关）→ explorer（只读摸底）→ fixer（编码+冒烟自检）→ oracle（Hunt→Verify 去误报审查）→ pm（汇总交付）`

- [dev/pm.SOUL.md](dev/pm.SOUL.md)、[dev/explorer.SOUL.md](dev/explorer.SOUL.md)、[dev/fixer.SOUL.md](dev/fixer.SOUL.md)、[dev/oracle.SOUL.md](dev/oracle.SOUL.md)

## 模式三：通用科研论文办公室（`research/`，4 工位）
协作链路：`你 → pi（课题统筹/风险把关）→ explorer（文献/基线调研）→ fixer（实验脚本 & LaTeX 执笔 + 自检）→ oracle（Hunt→Verify & Reviewer #2 审稿）→ pi（定稿汇总）`

- [research/pi.SOUL.md](research/pi.SOUL.md)、[research/explorer.SOUL.md](research/explorer.SOUL.md)、[research/fixer.SOUL.md](research/fixer.SOUL.md)、[research/oracle.SOUL.md](research/oracle.SOUL.md)

## 治理与共享记忆模板（`governance/`）
- [governance/REVIEW.md](governance/REVIEW.md) — 对标 Anthropic Verified Review 的**防篡改审校宪章**（仅主人可改，含 `P0/P1` 红线、降噪清单、低/中/高风险门禁、踩坑反哺日志）。
- [governance/PAPER_STATE.md](governance/PAPER_STATE.md) — 单源共享科研记忆档案（各 Bot 的 `MEMORY.md` 仅放指向它的路径指针，避免多 Bot 记忆漂移）。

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
