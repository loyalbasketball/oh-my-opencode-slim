# Oh My Slim (Dual-Sub) — Orca 双订阅协同插件

将 [loyalbasketball/oh-my-opencode-slim](https://github.com/loyalbasketball/oh-my-opencode-slim) 的核心工作流与提示词体系移植为原生 **Orca (`>=1.4.276`)** `trusted-worker` 插件，专为 **Codex (GPT) + Antigravity (Gemini)** 双订阅场景设计。

---

## 核心能力一览

1. **双订阅角色分工与精确模型/推理深度选择**（[src/slim-domain.ts](src/slim-domain.ts)、[src/orca-cli-bridge.ts](src/orca-cli-bridge.ts)）
   - 专家角色：`Explorer`（仓库摸底/长文献检索）、`Oracle`（架构规划/代码与论文审稿）、`Fixer`（多文件代码编写/LaTeX 修订）、`Designer`（UI/UX 与图表排版）、`Observer`（截图与 PDF 视觉分析，与 Explorer 共用配置）、`Council Synthesizer`（多模型裁决合成）。
   - 支持**为每个角色及 Council 席位独立指定订阅、模型 ID 与推理深度（Effort）**，并通过 `orca agent models` 实时刷新本机可用模型列表（默认预置 `gpt-6.2-sol`、`gpt-6.2-astra`、`gpt-6.1-terra`、`gpt-6.1-sol`、`gpt-6-luna`、`gemini-4-hydrogen` 等，也支持手动填写任意自定义模型 ID）。
2. **Council 双模型并行会诊与裁决**（[src/worker.ts](src/worker.ts)）
   - 并行启动 Codex 与 Antigravity 两个席位（Git 仓库优先隔离到独立 Worktree；普通文件夹项目自动降级到当前目录），支持采集最新终端/Chat 会话输出，并派发结构化终审合成报告。
3. **`/interview` 多轮需求访谈向导**（[src/panel.tsx](src/panel.tsx)）
   - 先澄清需求边界与风险，生成 11 节 Specification Markdown（支持导出 `.md`），定稿后可一键转为 `Council` 审查、`Deepwork` 实现或 `Fixer` 派发。
4. **工作流预设与规范模板**
   - 预设（Preset）：`dual-balanced`（通用研发）、`research-writing`（科研文献与论文撰写）、`code-review`（异构交叉审校）。
   - 模板（Workflow）：`Standard`、`Deepwork`（Sketch → Structure → Detail 分阶段工程）、**`Runnable Software Delivery`（从垂直切片编码到本地跑通验收与 RUNBOOK）**、`Verification Planning`（实证验证路径）、**`Algorithm Optimization`（CV/机器人导航四阶段根因诊断→消融优化）**、**`Hunt → Verify`（Anthropic 风格三视角猎错→Verifier 去误报审校）**、`Simplify`（行为等价精简重构）、`Codemap`（项目结构地图）。
5. **双轨统一多 Bot 框架：软件全生命周期运行 + 科研论文攻坚（`v0.5.0`）**（[office-templates/README.md](office-templates/README.md)）
   - **软件运行轨道（`dev`，5 工位 + 7 套专属工程技能）**：`pm`（`sw-delivery-director`）→ `explorer`（`sw-codebase-recon`）→ `fixer`（`sw-feature-builder` + `sw-runtime-hardening`）→ `oracle`（`sw-verified-code-review` + `sw-arch-critic`）→ `ops`（`sw-runtime-qa-ops`，负责真实启动跑通验收、维护 `RUNBOOK.md` 与回滚手册）。
   - **科研攻坚轨道（`cv-robotics` 5 工位 + 7 套科研技能 / `research` 4 工位）**：`PI` → `文献总管` → `执笔者（四阶段实验算法优化 + RA-L LaTeX）` → `审稿人评论家（Hunt→Verify + Reviewer #2）` → `周报助理`。
   - **一键专精部署（`slim.provisionBotRole`）**：自动识别本机中英文 Bot 目录（匹配 `bot.json`），一键写入对应自定义 `SKILL.md`、按岗位精准挂载本机 `~/.codex/skills/nature-*` 到 `.agents/skills.json`、注入含双引号真实花名册的 `SOUL.md`，并按需挂载 `slim_tools` MCP。
   - **对标 Anthropic Verified Review 的四重治理闭环 + 双轨一键剧本**：
     1. 一键写入只读防篡改 `REVIEW.md` + 单源共享记忆（软件模式同时生成 `PROJECT_STATE.md` + `RUNBOOK.md`，科研模式生成 `PAPER_STATE.md`）；
     2. 双阶段审校（`Hunt → Verify`）：三视角猎错 + Verifier 二次举证去误报 + `P0/P1/P2` 分级；
     3. 送审前自检卡口（Layer 1）+ 低/中/高风险分层门禁；
     4. 踩坑反哺 `REVIEW.md` 闭环 + 按模式自动切换的 **8 套一键联动剧本**（4 套软件运行剧本 + 4 套科研攻坚剧本）。
6. **内置 MCP 服务（`slim_tools`）与生命周期钩子**（[mcp/smartfetch-server.mjs](mcp/smartfetch-server.mjs)）
   - 提供 `smartfetch`（网页抓取清洗转 Markdown / `llms.txt` 探测）与 `slim_codemap_scan`（项目目录与行数快速扫描）。
   - 注册 `agent.prompt.before` 钩子：命中“共识 / 圆桌 / 多模型 / @council / consensus”等触发词时自动附带双订阅会诊指引（忽略代码块与斜杠命令），并可选注入 Slim 验收提醒。

---

## 安装、加载与更新

> 环境要求：Orca `>= 1.4.276`，以及本机已配置好 Codex / Antigravity 订阅。

### 方式一：本地开发目录加载（推荐开发调试）

```powershell
# 1. 进入本目录（如从 GitHub 拉取，首次先生成类型声明）
cd orca-plugin
orca plugin types

# 2. 校验与测试
orca plugin validate .
orca plugin test .
orca plugin check .

# 3. 加载到 Orca（首次加载带 trusted-worker 权限时按提示追加 --approve <fingerprint>）
orca plugin dev load .
```

修改插件源码后，在插件目录执行重载即可（如果改了 `orca-plugin.json` 权限或版本号，按提示补充 `--approve <fingerprint>`）：

```powershell
orca plugin dev reload .
```

### 方式二：从 GitHub 安装 / 更新

- 若从本 fork 仓库的 `orca-plugin` 子目录安装（支持 GitHub/GitLab 仓库树 URL）：
  ```powershell
  orca plugin install https://github.com/loyalbasketball/oh-my-opencode-slim/tree/master/orca-plugin
  ```
- 若将 `orca-plugin/` 目录中的文件单独发布到独立仓库根目录，可直接通过短名安装与更新：
  ```powershell
  orca plugin install loyalbasketball/<你的插件仓库名>
  orca plugin update
  ```
- 后续如果提交 `orca-catalog.json` 索引，可在 Git 提交后运行 `orca plugin release-entry .` 生成发布条目。

> 发布到 GitHub 时请保持 [.gitignore](.gitignore) 生效，**不要上传 `.orca/` 与 `node_modules/`**。

---

## 实战教程：假设你现在要完成一个项目，该怎么用？

以“接手或新建一个完整软件项目 / 科研实验项目”为例，推荐按以下 **5 个步骤**使用：

### 第 0 步：起手准备（新项目仅做一次）
1. 在 Orca 中打开已有项目，或新建 Git 项目（如果首次建库看到“未配置 Git 作者身份”报错，请先在终端运行 `git config --global user.name "你的名字"` 和 `git config --global user.email "你的邮箱"`）。
2. 打开右侧插件栏 **「Slim Council」** → 切到 **「双订阅分工」**：
   - 点击 **「刷新可用模型列表」** 同步你本机账号当前的可用模型。
   - 选一套基础预设（日常研发用 `Dual-Sub Balanced`，写论文用 `Research & Writing`）。
   - 按角色微调订阅、模型与推理深度（例如：`Explorer` 用 `Antigravity` 扫大上下文；`Oracle` 选高推理如 `gpt-6.2-astra` + `high/xhigh` 把控架构；`Fixer` 选 `Codex` `gpt-6.2-sol` 高效写代码）。

### 第 1 步：项目摸底（已有项目推荐）
- 切到 **「派发 & 会诊」**：
  - 调度模式选 **「单兵角色派发」**
  - 目标专家角色选 **`Explorer`**
  - 工作流规范模板选 **`Codemap (项目结构地图)`**
- 输入“扫描核心模块职责、依赖链路与构建/测试入口”，派发后等待生成项目架构索引，避免后续修改盲人摸象。

### 第 2 步：需求访谈定边界（适合需求较复杂或还不清晰的任务）
- 切到 **「需求访谈」**：
  1. 选好访谈引导订阅与模型，输入你的初步想法，点击 **「开始多轮需求访谈」**。
  2. 引导模型整理出高风险问题后，点 **「采集提问」**，直接在面板勾选或补充约束，点 **「提交回答并更新 Spec」**。
  3. 当状态变为 `completed` 时即获得完整 11 节 Specification 规范，建议点击 **「导出 Spec (.md)」** 留档。

> 如果是一个非常明确的小功能或 Bug 修复，可以跳过第 2、3 步。

### 第 3 步：双模型 Council 会诊拍板（重大设计先共识）
- 如果刚做完访谈，直接点击底部的 **「送去 Council 审查」**；否则在 **「派发 & 会诊」** 选择 **「Council 双模型会诊」** + **`Verification Planning (实证验证路径)`**。
- 插件会同时启动 **Codex** 与 **Antigravity** 两个席位各自审查风险与技术选型（在 Git 仓库下会自动拉起隔离 Worktree）。
- 两边完成后点击 **「汇总并合成裁决」**，让 `Council Synthesizer` 汇总双方共识、分歧点与推荐落地路线。

### 第 4 步：分阶段编码 / 论文修订
- 方案确认后，在访谈页直接点 **「按 Deepwork 模式实现」**（或在 **「派发 & 会诊」** 派发 **`Fixer`** + **`Deepwork (分阶段大型工程)`**），要求其按 *Sketch → Structure → Detail* 三阶段推进并维护 `.slim/deepwork/<task-slug>/progress.md` 进度。
- 如涉及前端界面、交互布局或论文配图排版，单独单兵派发 **`Designer`**；如有截图、PDF 报错或页面对比需求，派发 **`Observer`**。

### 第 5 步：行为精简与异构交叉验收
1. **结构清理（可选）**：功能跑通后如果代码略显繁琐，派发 **`Fixer`** + **`Simplify (行为等价精简重构)`**，在保持行为完全等价的前提下消除冗余。
2. **交叉 Review**：把预设切到 **`Cross-Model Code Review`**（让审校订阅与编写订阅错开），派发 **`Oracle`** + **`Verification Planning`** 进行回归风险、安全边界与测试覆盖审查。
3. **合并收工**：全部检查与测试实证通过后，再将 Worktree 分支合并回主分支。

---

### 日常小任务快捷方式
- **单兵快跑**：在 **「派发 & 会诊」** 选 `Fixer` + `标准模式 (Standard)` 直接派发。
- **原生对话触发**：保持 **「Hooks & 设置」** 中的自动注入开关开启，在 Orca 普通会话输入中提到“圆桌 / 共识 / 多模型 / @council / consensus”时，插件会自动附带双订阅会诊指南与验收提醒。

---

## 目录说明

```text
orca-plugin/
├── orca-plugin.json          # 插件清单、面板/命令/钩子/MCP/配置声明
├── tsconfig.json             # 继承 .orca/types/tsconfig.json
├── README.md                 # 本使用文档
├── office-templates/         # 双轨办公室模板（dev/ 5 工位+7 软件技能、cv-robotics/ 5 工位+7 科研技能、research/、governance/）
├── mcp/
│   ├── smartfetch-server.mjs # 内置 slim_tools MCP Server (smartfetch + slim_codemap_scan)
│   └── smartfetch-server.test.mjs
└── src/
    ├── sw-office-framework.ts # 软件全生命周期运行框架（5 工位、7 工程技能、PROJECT_STATE/RUNBOOK、4 软件剧本）
    ├── office-framework.ts   # CV/导航 RA-L 5 工位科研框架（7 科研技能、REVIEW.md/PAPER_STATE.md、4 科研剧本）
    ├── slim-domain.ts        # 角色 Prompt、预设、工作流模板（含 Runnable/AlgoOpt/Hunt→Verify）、Hooks 与模型目录
    ├── orca-cli-bridge.ts    # orca.exe CLI 桥接、本机 Bot 专精一键部署与工作区治理初始化
    ├── protocol.ts           # Panel ↔ Worker RPC 类型协议
    ├── worker.ts             # 插件后台 Worker（调度、Council、访谈状态机与事件监听）
    ├── panel.tsx             # Orca 声明式控制面板 UI
    ├── panel.check.ts        # orca plugin check 渲染验证场景
    ├── worker.test.ts        # Worker 单元测试
    ├── panel.test.tsx        # UI 面板交互测试
    └── node-builtins.d.ts    # Node 内置模块轻量类型声明
```
