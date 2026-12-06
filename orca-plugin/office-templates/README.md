# Orca Multi-Bot Office `SOUL.md` 模板集

本目录提供两套开箱即用的 **4 工位 Orca Bot 办公室** 协作规范模板，与插件 **「Bot 办公室」** 标签页完全对应：

## 模式一：软件研发办公室（`dev/`）
协作链路：`你 → pm（需求拆解派单）→ explorer（只读摸底）→ fixer（编码与测试）→ oracle（异构 Code Review）→ pm（汇总交付）`

- [dev/pm.SOUL.md](dev/pm.SOUL.md) — 研发主管 / 总控（推荐 `antigravity`）
- [dev/explorer.SOUL.md](dev/explorer.SOUL.md) — 代码库调研员（推荐 `antigravity` + `slim_tools` MCP）
- [dev/fixer.SOUL.md](dev/fixer.SOUL.md) — 主程 / 实现工程师（推荐 `codex` `gpt-6.2-sol`）
- [dev/oracle.SOUL.md](dev/oracle.SOUL.md) — 架构师 / 代码审校官（推荐 `codex` `gpt-6.2-astra`）

## 模式二：科研论文办公室（`research/`）
协作链路：`你 → pi（课题统筹）→ explorer（文献/基线调研）→ fixer（实验脚本 & LaTeX 执笔）→ oracle（Reviewer #2 审稿）→ pi（定稿汇总）`

- [research/pi.SOUL.md](research/pi.SOUL.md) — 课题统筹 / 论文总管（推荐 `antigravity`）
- [research/explorer.SOUL.md](research/explorer.SOUL.md) — 文献综述与调研员（推荐 `antigravity` + `slim_tools` MCP）
- [research/fixer.SOUL.md](research/fixer.SOUL.md) — 实验代码与 LaTeX 执笔员（推荐 `codex` `gpt-6.2-sol`）
- [research/oracle.SOUL.md](research/oracle.SOUL.md) — 审稿人 Reviewer #2（推荐 `codex` `gpt-6.2-astra`）

## 如何在 Orca 中启用

1. 在 Orca 中新建对应的 4 个 Bot（或在任意 Bot 聊天中用 `orca bot create --offer --name <名字> --purpose "<首行职责>" --agent <codex|antigravity>` 提议创建）。
2. 将对应的 `*.SOUL.md` 复制覆盖到 `~/.orca/bots/<bot名字>/SOUL.md`（也可以直接在插件 **「Bot 办公室」** 标签页点击对应卡片的 **「导出 SOUL.md」**）。
3. 给 `explorer` 挂载本插件自带的 `slim_tools` MCP（网页抓取 `smartfetch` + 代码扫描 `slim_codemap_scan`）：
   - 可在插件 **「Bot 办公室」** 点击对应 Bot 的 **「挂载 slim_tools」**，或手动运行：
     ```powershell
     orca bot tools add "node <绝对路径>\orca-plugin\mcp\smartfetch-server.mjs" --name slim_tools --bot explorer
     ```
4. 打开插件 **「Bot 办公室」** 点击 **「刷新 Bot 列表」**，即可直接查看同事状态、打开聊天、发送交接单，或从「需求访谈」/「Council 会诊」一键转交。
