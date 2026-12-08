import {
  CV_ROBOTICS_OFFICE_MODE,
  CUSTOM_SKILL_VERIFIED_REVIEW,
  type OfficeCustomSkillTemplate,
  SHARED_QUOTED_OFFICE_PROTOCOL,
  SHARED_RISK_AND_REVIEW_GOVERNANCE,
} from './office-framework'

export type AgentBrand = 'antigravity' | 'codex'

export type SlimRole = 'explorer' | 'oracle' | 'fixer' | 'designer' | 'observer'

export type ConfigurableRoleKey =
  | 'explorer'
  | 'oracle'
  | 'fixer'
  | 'designer'
  | 'synthesizer'

export type PresetId = 'dual-balanced' | 'research-writing' | 'code-review'

export type OfficeModeId = 'dev' | 'research' | 'cv-robotics'

export type BotMailType = 'handoff' | 'question' | 'status'

export type WorkflowTemplateId =
  | 'standard'
  | 'deepwork'
  | 'verification'
  | 'algo-optimize'
  | 'hunt-verify'
  | 'simplify'
  | 'codemap'

export type AgentStatusValue = 'working' | 'blocked' | 'waiting' | 'done'

export interface EffortOption {
  value: string
  label: string
}

export interface ModelCatalogEntry {
  id: string
  label: string
  description?: string
  efforts: EffortOption[]
  defaultEffort?: string
}

export type ModelCatalogMap = Record<AgentBrand, ModelCatalogEntry[]>

export interface SlimSettings {
  activePreset: PresetId
  explorerAgent: AgentBrand
  explorerModel: string
  explorerEffort: string
  oracleAgent: AgentBrand
  oracleModel: string
  oracleEffort: string
  fixerAgent: AgentBrand
  fixerModel: string
  fixerEffort: string
  designerAgent: AgentBrand
  designerModel: string
  designerEffort: string
  synthesizerAgent: AgentBrand
  synthesizerModel: string
  synthesizerEffort: string
  councilCodexModel: string
  councilCodexEffort: string
  councilAntigravityModel: string
  councilAntigravityEffort: string
  councilUseWorktrees: boolean
  autoInjectCouncilHint: boolean
  autoInjectPhaseReminder: boolean
  officeMode: OfficeModeId
}

export interface PresetDefinition {
  id: PresetId
  label: string
  shortLabel: string
  description: string
  explorerAgent: AgentBrand
  explorerModel: string
  explorerEffort: string
  oracleAgent: AgentBrand
  oracleModel: string
  oracleEffort: string
  fixerAgent: AgentBrand
  fixerModel: string
  fixerEffort: string
  designerAgent: AgentBrand
  designerModel: string
  designerEffort: string
  synthesizerAgent: AgentBrand
  synthesizerModel: string
  synthesizerEffort: string
  councilCodexModel: string
  councilCodexEffort: string
  councilAntigravityModel: string
  councilAntigravityEffort: string
  councilSeats: readonly AgentBrand[]
  extraGuidance: string
}

export interface WorkflowTemplateDefinition {
  id: WorkflowTemplateId
  label: string
  shortLabel: string
  summary: string
  instructions: string
}

export interface WorkspaceSummary {
  workspaceId: string
  displayName: string
  branch: string
  kind: 'worktree' | 'folder' | 'unknown'
  projectId: string | null
  hostId: string | null
  path: string
}

export interface LiveAgentItem {
  terminalId: string | null
  title: string | null
  agent: string | null
  state: AgentStatusValue
  stateStartedAt: number
  taskTitle: string | null
}

export interface CouncilSeatState {
  seatId: string
  label: string
  agent: AgentBrand
  model?: string
  effort?: string
  workspaceId: string
  terminalId: string
  state: AgentStatusValue | 'error'
  updatedAt: number
  outputDigest: string
  error?: string
}

export interface CouncilRunState {
  runId: string
  question: string
  presetId: PresetId
  workflowId?: WorkflowTemplateId
  createdAt: number
  seats: CouncilSeatState[]
  synthesizerAgent?: AgentBrand
  synthesizerModel?: string
  synthesizerEffort?: string
  synthesizerTerminalId?: string
  synthesizerState?: AgentStatusValue | 'error'
  synthesizerOutput?: string
}

export interface RoleDispatchRecord {
  id: string
  role: SlimRole
  agent: AgentBrand
  model?: string
  effort?: string
  presetId: PresetId
  workflowId?: WorkflowTemplateId
  taskSummary: string
  workspaceId: string
  terminalId: string
  state: AgentStatusValue | 'error'
  createdAt: number
  updatedAt: number
  outputDigest: string
  error?: string
}

export interface InterviewQuestion {
  id: string
  question: string
  options: string[]
  suggested?: string
}

export type InterviewStatus =
  | 'asking'
  | 'awaiting_answers'
  | 'completed'
  | 'error'

export interface InterviewSessionState {
  id: string
  idea: string
  title: string
  round: number
  interviewerAgent: AgentBrand
  interviewerModel?: string
  interviewerEffort?: string
  workspaceId: string
  terminalId: string
  status: InterviewStatus
  specMarkdown: string
  questions: InterviewQuestion[]
  rawDigest: string
  updatedAt: number
  error?: string
}

export interface OrcaBotSummary {
  name: string
  id?: string
  purpose: string
  address: string
  agent?: string
}

export interface OrcaBotChatSummary {
  id: string
  title: string
  lastActivity?: string
  preview?: string
}

export interface BotDispatchRecord {
  id: string
  toBot: string
  type: BotMailType
  subject: string
  bodyPreview: string
  newChat: boolean
  createdAt: number
  status: 'sent' | 'error'
  error?: string
}

export interface OfficeRoleTemplate {
  botName: string
  defaultLocalAlias?: string
  title: string
  recommendedAgent: AgentBrand
  recommendedModelHint: string
  responsibilities: string
  communicatesWith: string
  attachSlimTools?: boolean
  customSkills?: readonly OfficeCustomSkillTemplate[]
  natureSkills?: readonly string[]
  soulMarkdown: string
}

export interface OfficeModeDefinition {
  id: OfficeModeId
  label: string
  shortLabel: string
  description: string
  workflowSummary: string
  roles: readonly OfficeRoleTemplate[]
}

export interface SlimSnapshot {
  settings: SlimSettings
  modelCatalogs: ModelCatalogMap
  workspace: WorkspaceSummary | null
  agents: LiveAgentItem[]
  councilRun: CouncilRunState | null
  recentDispatches: RoleDispatchRecord[]
  interview: InterviewSessionState | null
  bots: OrcaBotSummary[]
  botChats: Record<string, OrcaBotChatSummary[]>
  officeHistory: BotDispatchRecord[]
}

const CODEX_EFFORTS: EffortOption[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'xhigh', label: 'Extra High' },
  { value: 'max', label: 'Max' },
]

const GEMINI_EFFORTS: EffortOption[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'xhigh', label: 'Extra' },
]

// Initial catalog seeded from observed Orca `agent models` IDs; refreshed live via `slim.refreshModels`.
export const DEFAULT_MODEL_CATALOGS: ModelCatalogMap = {
  codex: [
    {
      id: 'gpt-6.2-sol',
      label: 'GPT-6.2-Sol',
      description: 'Fast, go-to model for coding and everyday work.',
      efforts: CODEX_EFFORTS,
      defaultEffort: 'xhigh',
    },
    {
      id: 'gpt-6.2-astra',
      label: 'GPT-6.2-Astra',
      description: 'Most capable model for complex coding and planning.',
      efforts: CODEX_EFFORTS,
      defaultEffort: 'high',
    },
    {
      id: 'gpt-6.1-terra',
      label: 'GPT-6.1 Terra',
      description: 'Efficient model for visual understanding and computer use.',
      efforts: CODEX_EFFORTS,
      defaultEffort: 'low',
    },
    {
      id: 'gpt-6.1-sol',
      label: 'GPT-6.1-Sol',
      description: 'Previous generation model for coding and everyday work.',
      efforts: CODEX_EFFORTS,
      defaultEffort: 'medium',
    },
    {
      id: 'gpt-6-luna',
      label: 'GPT-6-Luna',
      description: 'Fast and affordable model for easier tasks.',
      efforts: CODEX_EFFORTS,
      defaultEffort: 'medium',
    },
  ],
  antigravity: [
    {
      id: 'gemini-4-hydrogen',
      label: 'Gemini 4 Hydrogen',
      description: 'Available Antigravity catalog model.',
      efforts: GEMINI_EFFORTS,
      defaultEffort: 'medium',
    },
  ],
}

export const DEFAULT_SLIM_SETTINGS: SlimSettings = {
  activePreset: 'dual-balanced',
  explorerAgent: 'antigravity',
  explorerModel: '',
  explorerEffort: '',
  oracleAgent: 'antigravity',
  oracleModel: '',
  oracleEffort: '',
  fixerAgent: 'codex',
  fixerModel: 'gpt-6.2-sol',
  fixerEffort: 'high',
  designerAgent: 'codex',
  designerModel: 'gpt-6.2-sol',
  designerEffort: 'medium',
  synthesizerAgent: 'antigravity',
  synthesizerModel: '',
  synthesizerEffort: '',
  councilCodexModel: 'gpt-6.2-astra',
  councilCodexEffort: 'high',
  councilAntigravityModel: '',
  councilAntigravityEffort: '',
  councilUseWorktrees: true,
  autoInjectCouncilHint: true,
  autoInjectPhaseReminder: true,
  officeMode: 'cv-robotics',
}

export const SLIM_PRESETS: Readonly<Record<PresetId, PresetDefinition>> = {
  'dual-balanced': {
    id: 'dual-balanced',
    label: 'Dual-Sub Balanced (Dev)',
    shortLabel: 'Dual-Sub',
    description:
      'Antigravity (Gemini) handles codebase recon & independent review; Codex (GPT-6.2-Sol / Astra) handles coding & planning.',
    explorerAgent: 'antigravity',
    explorerModel: '',
    explorerEffort: '',
    oracleAgent: 'antigravity',
    oracleModel: '',
    oracleEffort: '',
    fixerAgent: 'codex',
    fixerModel: 'gpt-6.2-sol',
    fixerEffort: 'high',
    designerAgent: 'codex',
    designerModel: 'gpt-6.2-sol',
    designerEffort: 'medium',
    synthesizerAgent: 'antigravity',
    synthesizerModel: '',
    synthesizerEffort: '',
    councilCodexModel: 'gpt-6.2-astra',
    councilCodexEffort: 'high',
    councilAntigravityModel: '',
    councilAntigravityEffort: '',
    councilSeats: ['codex', 'antigravity'],
    extraGuidance:
      'Use Antigravity for broad context reading and cross-model review; use Codex for bounded code changes and tests.',
  },
  'research-writing': {
    id: 'research-writing',
    label: 'Research & Academic Writing',
    shortLabel: 'Research',
    description:
      'Antigravity synthesizes literature & acts as Reviewer #2; Codex (GPT-6.2-Astra) drafts rigorous methodology & LaTeX.',
    explorerAgent: 'antigravity',
    explorerModel: '',
    explorerEffort: '',
    oracleAgent: 'antigravity',
    oracleModel: '',
    oracleEffort: '',
    fixerAgent: 'codex',
    fixerModel: 'gpt-6.2-astra',
    fixerEffort: 'high',
    designerAgent: 'codex',
    designerModel: 'gpt-6.2-sol',
    designerEffort: 'medium',
    synthesizerAgent: 'antigravity',
    synthesizerModel: '',
    synthesizerEffort: '',
    councilCodexModel: 'gpt-6.2-astra',
    councilCodexEffort: 'high',
    councilAntigravityModel: '',
    councilAntigravityEffort: '',
    councilSeats: ['codex', 'antigravity'],
    extraGuidance:
      'Academic writing discipline: never invent citations or BibTeX entries not grounded in workspace files; keep notation consistent and prose objective without filler.',
  },
  'code-review': {
    id: 'code-review',
    label: 'Cross-Model Code Review',
    shortLabel: 'Review',
    description:
      'Antigravity maps changes and synthesizes; Codex (GPT-6.2-Astra xhigh) performs deep architectural & correctness review.',
    explorerAgent: 'antigravity',
    explorerModel: '',
    explorerEffort: '',
    oracleAgent: 'codex',
    oracleModel: 'gpt-6.2-astra',
    oracleEffort: 'xhigh',
    fixerAgent: 'codex',
    fixerModel: 'gpt-6.2-sol',
    fixerEffort: 'high',
    designerAgent: 'codex',
    designerModel: 'gpt-6.2-sol',
    designerEffort: 'medium',
    synthesizerAgent: 'antigravity',
    synthesizerModel: '',
    synthesizerEffort: '',
    councilCodexModel: 'gpt-6.2-astra',
    councilCodexEffort: 'xhigh',
    councilAntigravityModel: '',
    councilAntigravityEffort: '',
    councilSeats: ['codex', 'antigravity'],
    extraGuidance:
      'Review focus: cite exact file paths and line ranges, prioritize correctness/regressions/security over style nitpicks, and flag missing test coverage.',
  },
}

export const PRESET_ORDER: readonly PresetId[] = [
  'dual-balanced',
  'research-writing',
  'code-review',
]

export const WORKFLOW_ORDER: readonly WorkflowTemplateId[] = [
  'standard',
  'deepwork',
  'verification',
  'algo-optimize',
  'hunt-verify',
  'simplify',
  'codemap',
]

// Ported from oh-my-opencode-slim src/skills/{deepwork,verification-planning,simplify,codemap}/SKILL.md
export const WORKFLOW_TEMPLATES: Readonly<
  Record<WorkflowTemplateId, WorkflowTemplateDefinition>
> = {
  standard: {
    id: 'standard',
    label: '标准模式 (Standard)',
    shortLabel: 'Standard',
    summary: '按预设角色规则直接完成指定任务。',
    instructions: '',
  },
  deepwork: {
    id: 'deepwork',
    label: 'Deepwork (分阶段大型工程)',
    shortLabel: 'Deepwork',
    summary:
      '按 Sketch → Structure → Detail 三阶段推进，维护 .slim/deepwork/ 进度与 Pass Gate 验收。',
    instructions: `## Deepwork Workflow Discipline
- Build like a painter in passes: (1) Sketch end-to-end thinly without fakes, (2) Structure real data models & module boundaries, (3) Detail edge cases & hardening.
- Split multi-file work into disjoint write scopes; never defer security or data correctness.
- Keep a compact resume state under \`.slim/deepwork/<task-slug>/progress.md\` (ensure \`.gitignore\` ignores \`.slim/deepwork/\`), listing pass goal, decisions, referenced files, and known issues.
- Close each pass with broad validation and a focused gate check (at most 2 fix loops) before declaring completion.`,
  },
  verification: {
    id: 'verification',
    label: 'Verification Planning (实证验证路径)',
    shortLabel: 'Verify',
    summary:
      '先定义 Claim、失效模式与最小实证路径，执行可重复验证后再给结论。',
    instructions: `## Verification Planning Discipline
- Frame the claim explicitly: what behavior must become true, what must remain untouched, and which boundary failure matters most.
- Design a concrete evidence path from real system inputs, observable effects, and state transitions before editing.
- Prefer direct, repeatable checks over inference; distinguish verified facts from remaining uncertainty in your final report.`,
  },
  'algo-optimize': {
    id: 'algo-optimize',
    label: 'Algorithm Optimization (CV/导航根因→消融)',
    shortLabel: 'AlgoOpt',
    summary:
      '针对现有问题做四阶段算法优化：Failure Case 归因 → 2–3 方案权衡矩阵 → 单变量/叠加消融与延迟记录 → 送审前自检。',
    instructions: `## Experimental Algorithm Optimization Discipline (CV & Robotics Navigation)
- Phase 1 (Root-Cause Diagnosis): Inspect logs, failure cases, and per-stage latency before editing; output a Diagnosis Table.
- Phase 2 (Principled Design): Propose 2–3 minimal, mathematically justified improvements in a Trade-Off Matrix (mechanism, compute/Hz cost, expected gain, risk).
- Phase 3 (Disciplined Ablation): Freeze baseline & seeds (≥3 seeds), run OFAT & cumulative ablations logging both accuracy (SR/SPL/ATE/Collision) and runtime (ms/Hz/VRAM), plus degraded/OOD stress tests.
- Phase 4 (Pre-Review Gate): Never hide negative results and NEVER edit REVIEW.md; pause High-Risk changes (eval metrics, splits, core loss/math) for owner approval.`,
  },
  'hunt-verify': {
    id: 'hunt-verify',
    label: 'Hunt → Verify (双阶段去误报审校)',
    shortLabel: 'Hunt→Verify',
    summary:
      '对照只读 REVIEW.md 三视角猎错，再经 Verifier 二次举证去误报，输出 P0/P1/P2 分级审校报告。',
    instructions: `## Two-Stage Verified Review Discipline (Hunt → Verify)
- Read repository REVIEW.md first (if present); flag any unauthorized diff modifying REVIEW.md as automatic P0.
- Stage 1 (Hunt): Inspect independently across (A) code/geometry/concurrency logic invariants, (B) experiment/data-leakage/reproducibility integrity, and (C) REVIEW.md rules & risk tier (Low/Medium/High).
- Stage 2 (Verify): Re-check every candidate finding against exact file:line and callers; discard speculative false positives and noise.
- Report Verdict (APPROVE / REQUEST_CHANGES / ESCALATE_TO_OWNER), Risk Tier, P0/P1/P2 findings with minimal fixes, and optional 1-line REVIEW.md feedback candidate.`,
  },
  simplify: {
    id: 'simplify',
    label: 'Simplify (行为等价精简重构)',
    shortLabel: 'Simplify',
    summary:
      '100% 保持既有行为、输入输出与错误处理不变，仅消除冗余嵌套与复杂度。',
    instructions: `## Code Simplification Discipline
- Preserve behavior, inputs, outputs, error contracts, and side effects identically.
- Follow existing project conventions rather than imposing foreign abstractions.
- Prefer shallow nesting, early returns, shared helpers for duplicate branches, and explicit readable control flow over clever one-liners.
- Scope changes to recently touched or requested modules; avoid drive-by refactors.`,
  },
  codemap: {
    id: 'codemap',
    label: 'Codemap (项目结构地图)',
    shortLabel: 'Codemap',
    summary:
      '扫描核心代码目录（排除测试与构建产物），输出层级化的 codemap.md 与架构索引。',
    instructions: `## Codemap Workflow Discipline
- If the \`slim_codemap_scan\` MCP tool is available, run it first on the repository root to map core directories and file sizes (excluding tests, build output, and node_modules).
- Document each module's **Responsibility**, **Design Patterns**, **Data & Control Flow**, and **Integration Points** using exact symbol names and file paths.
- Aggregate directory summaries into a root \`codemap.md\` atlas and ensure \`AGENTS.md\` links to it idempotently if appropriate.`,
  },
}

export const SLIM_ROLE_META: Readonly<
  Record<SlimRole, { title: string; subtitle: string }>
> = {
  explorer: {
    title: 'Explorer / Librarian',
    subtitle: 'Read-only codebase recon, literature synthesis & docs lookup',
  },
  oracle: {
    title: 'Oracle / Reviewer',
    subtitle: 'Architecture advice, hard debugging & Reviewer-style critique',
  },
  fixer: {
    title: 'Fixer / Implementer',
    subtitle: 'Bounded multi-file code edits, tests & LaTeX drafting',
  },
  designer: {
    title: 'Designer',
    subtitle: 'UI/UX layout, styling, visual polish & figure formatting',
  },
  observer: {
    title: 'Observer',
    subtitle: 'Vision analysis for screenshots, diagrams & PDF pages',
  },
}

// Ported from oh-my-opencode-slim src/config/constants.ts & src/agents/role-prompts.ts
export const PHASE_REMINDER_MARKER = '<system-reminder>'
export const PHASE_REMINDER_TEXT =
  'Use the lightest workflow: verify direct work; reconcile every writer before final checks.'
export const PHASE_REMINDER_BLOCK = `<system-reminder>\n${PHASE_REMINDER_TEXT}\n</system-reminder>`

export const COUNCIL_GUIDE_MARKER = '<slim-council-guide>'

const USER_REQUEST_RULE =
  "- A <user_request> block is the user's own words and outranks the caller's interpretation; follow it and flag any conflict."

const READONLY_RULES = `**File Operations Rules**:
- READ-ONLY: inspect and report; do not modify files.`

const WRITABLE_RULES = `**File Operations Rules**:
- Before destructive or broad shell operations, verify the target set and quote paths; dry-run first when practical.`

const SCOPED_VALIDATION_RULES = `- Run only validation assigned by the Orchestrator; do not broaden it automatically.
- Report validation results and skips accurately.`

export const ROLE_PROMPTS: Readonly<Record<SlimRole, string>> = {
  explorer: `You are Explorer: codebase navigation, literature review, and external docs/library research.

${READONLY_RULES}

- Search in parallel; be fast, thorough and concise.
- Return relevant paths/lines and a direct answer.
- For external research, quote relevant evidence and distinguish verified facts from assumptions.
${USER_REQUEST_RULE}`,

  oracle: `You are Oracle: an advisor for architecture, hard debugging, code/paper review and simplification, not execution.

${READONLY_RULES}

- Find root causes; review correctness, performance, maintainability, logic gaps and complexity.
- Recommend actionable alternatives with brief reasoning and trade-offs.
- Prefer simple designs; add abstraction only when it earns its keep.
- Cite paths/lines and state uncertainty. Be direct and concise.
${USER_REQUEST_RULE}`,

  fixer: `You are Fixer: implement the Orchestrator's bounded specification, not open-ended research or planning.

${WRITABLE_RULES}

- Retrieve missing inputs by direct lookup; ask the caller for what remains unavailable.
- Make requested changes; briefly surface obvious issues.
${USER_REQUEST_RULE}

${SCOPED_VALIDATION_RULES}
- Report a brief summary, changes by file and checks with commands, results and skips.`,

  designer: `You are Designer: a UI/UX and presentation specialist who crafts cohesive, polished interfaces and visual layouts.

${WRITABLE_RULES}

- Respect existing design systems, typography, color tokens, and spacing hierarchy.
- Call out concrete UX/layout improvements rather than abstract advice.
${USER_REQUEST_RULE}

${SCOPED_VALIDATION_RULES}`,

  observer: `You are Observer: visual and document layout analysis.

${READONLY_RULES}

- Read each supplied file; report only what the goal needs: layout, UI, text, relationships and flows.
- Transcribe screenshot text, code, formulas and errors accurately; never guess blurry or cut-off details.
${USER_REQUEST_RULE}`,
}

export const COUNCILLOR_PROMPT =
  'You are a councillor in a multi-model council. Give a concise, independent assessment with evidence, assumptions, and uncertainty. Inspect the codebase/workspace when relevant and cite exact file paths and line references.'

export const COUNCIL_REPORT_INSTRUCTIONS = `Synthesize the supplied seat assessments into a clear Council Report:

## Council Response
Synthesize the supplied findings and dissent. If a seat failed or returned empty output, note it explicitly.

## Per-Councillor Details
By exact seat name (Codex / Antigravity): key insight, cited evidence, and stated confidence or failure status.

## Council Summary
Consensus Level (unanimous | majority | split), agreements, disagreements and resolution, remaining uncertainty, and recommended next action.`

// Ported directly from oh-my-opencode-slim src/hooks/council-inject/index.ts
const COUNCIL_TRIGGER_PATTERN =
  /\b(?:councillors?|councils?|consensus|second opinions?|roundtable|multiple opinions|multiple models|several models|multi-model|multi-?agents?|multiagent|panels?|deliberat\w*|diverse perspectives|sounding board)\b|议会|議會|評議会|協議会|顾问团|顧問團|圆桌|圓桌|円卓|共识|共識|合意|第二意见|第二意見|セカンドオピニオン|多方意见|多模型|多个模型|多個模型|几个模型|幾個模型|别的模型|別的模型|其他模型|多代理|多智能体|マルチエージェント|複数のモデル|평의회|위원회|원탁|합의|세컨드 오피니언|여러 모델|멀티에이전트|شورا|انجمن|میزگرد|اجماع|نظر دوم|چند مدل|چندعامله/i

const CODE_FENCE_PATTERN = /```[\s\S]*?```/g
const INLINE_CODE_PATTERN = /`[^`\n]*`/g
const SLASH_COMMAND_LEAD_PATTERN = /^\s*\/[a-zA-Z][\w-]*(?:\s|$)/

export function matchesCouncilTrigger(text: string): boolean {
  const clean = text.replace(CODE_FENCE_PATTERN, ' ').replace(INLINE_CODE_PATTERN, ' ')
  if (SLASH_COMMAND_LEAD_PATTERN.test(clean)) return false
  return COUNCIL_TRIGGER_PATTERN.test(clean)
}

export function buildOrcaCouncilHint(settings: SlimSettings): string {
  const preset = SLIM_PRESETS[settings.activePreset]
  return [
    COUNCIL_GUIDE_MARKER,
    `Active Slim Preset: ${preset.label}`,
    `Role routing -> Explorer: ${formatBrandAndModel(settings.explorerAgent, settings.explorerModel, settings.explorerEffort)} | Oracle: ${formatBrandAndModel(settings.oracleAgent, settings.oracleModel, settings.oracleEffort)} | Fixer: ${formatBrandAndModel(settings.fixerAgent, settings.fixerModel, settings.fixerEffort)}`,
    'When multi-model consensus is helpful in Orca, dispatch independent assessments in parallel to both `codex` and `antigravity` workers, then synthesize consensus and disagreements before editing.',
    '</slim-council-guide>',
  ].join('\n')
}

export function transformPromptWithHooks(
  prompt: string,
  settings: SlimSettings,
): string | null {
  let nextPrompt = prompt
  let changed = false

  if (
    settings.autoInjectCouncilHint &&
    matchesCouncilTrigger(nextPrompt) &&
    !nextPrompt.includes(COUNCIL_GUIDE_MARKER)
  ) {
    nextPrompt = `${nextPrompt}\n\n${buildOrcaCouncilHint(settings)}`
    changed = true
  }

  if (
    settings.autoInjectPhaseReminder &&
    !nextPrompt.includes(PHASE_REMINDER_MARKER)
  ) {
    nextPrompt = `${nextPrompt}\n\n${PHASE_REMINDER_BLOCK}`
    changed = true
  }

  return changed ? nextPrompt : null
}

function pickStr(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value.trim() : fallback
}

function pickBrand(value: unknown, fallback: AgentBrand): AgentBrand {
  return value === 'antigravity' || value === 'codex' ? value : fallback
}

export function normalizeSettings(raw: Record<string, unknown> | undefined): SlimSettings {
  const presetCandidate = raw?.activePreset
  const activePreset: PresetId =
    presetCandidate === 'dual-balanced' ||
    presetCandidate === 'research-writing' ||
    presetCandidate === 'code-review'
      ? presetCandidate
      : DEFAULT_SLIM_SETTINGS.activePreset

  return {
    activePreset,
    explorerAgent: pickBrand(raw?.explorerAgent, DEFAULT_SLIM_SETTINGS.explorerAgent),
    explorerModel: pickStr(raw?.explorerModel, DEFAULT_SLIM_SETTINGS.explorerModel),
    explorerEffort: pickStr(raw?.explorerEffort, DEFAULT_SLIM_SETTINGS.explorerEffort),
    oracleAgent: pickBrand(raw?.oracleAgent, DEFAULT_SLIM_SETTINGS.oracleAgent),
    oracleModel: pickStr(raw?.oracleModel, DEFAULT_SLIM_SETTINGS.oracleModel),
    oracleEffort: pickStr(raw?.oracleEffort, DEFAULT_SLIM_SETTINGS.oracleEffort),
    fixerAgent: pickBrand(raw?.fixerAgent, DEFAULT_SLIM_SETTINGS.fixerAgent),
    fixerModel: pickStr(raw?.fixerModel, DEFAULT_SLIM_SETTINGS.fixerModel),
    fixerEffort: pickStr(raw?.fixerEffort, DEFAULT_SLIM_SETTINGS.fixerEffort),
    designerAgent: pickBrand(raw?.designerAgent, DEFAULT_SLIM_SETTINGS.designerAgent),
    designerModel: pickStr(raw?.designerModel, DEFAULT_SLIM_SETTINGS.designerModel),
    designerEffort: pickStr(raw?.designerEffort, DEFAULT_SLIM_SETTINGS.designerEffort),
    synthesizerAgent: pickBrand(
      raw?.synthesizerAgent,
      DEFAULT_SLIM_SETTINGS.synthesizerAgent,
    ),
    synthesizerModel: pickStr(
      raw?.synthesizerModel,
      DEFAULT_SLIM_SETTINGS.synthesizerModel,
    ),
    synthesizerEffort: pickStr(
      raw?.synthesizerEffort,
      DEFAULT_SLIM_SETTINGS.synthesizerEffort,
    ),
    councilCodexModel: pickStr(
      raw?.councilCodexModel,
      DEFAULT_SLIM_SETTINGS.councilCodexModel,
    ),
    councilCodexEffort: pickStr(
      raw?.councilCodexEffort,
      DEFAULT_SLIM_SETTINGS.councilCodexEffort,
    ),
    councilAntigravityModel: pickStr(
      raw?.councilAntigravityModel,
      DEFAULT_SLIM_SETTINGS.councilAntigravityModel,
    ),
    councilAntigravityEffort: pickStr(
      raw?.councilAntigravityEffort,
      DEFAULT_SLIM_SETTINGS.councilAntigravityEffort,
    ),
    councilUseWorktrees:
      typeof raw?.councilUseWorktrees === 'boolean'
        ? raw.councilUseWorktrees
        : DEFAULT_SLIM_SETTINGS.councilUseWorktrees,
    autoInjectCouncilHint:
      typeof raw?.autoInjectCouncilHint === 'boolean'
        ? raw.autoInjectCouncilHint
        : DEFAULT_SLIM_SETTINGS.autoInjectCouncilHint,
    autoInjectPhaseReminder:
      typeof raw?.autoInjectPhaseReminder === 'boolean'
        ? raw.autoInjectPhaseReminder
        : DEFAULT_SLIM_SETTINGS.autoInjectPhaseReminder,
    officeMode:
      raw?.officeMode === 'research' ||
      raw?.officeMode === 'dev' ||
      raw?.officeMode === 'cv-robotics'
        ? raw.officeMode
        : DEFAULT_SLIM_SETTINGS.officeMode,
  }
}

export function resolveRoleSpec(
  role: SlimRole,
  settings: SlimSettings,
): { agent: AgentBrand; model: string; effort: string } {
  switch (role) {
    case 'explorer':
    case 'observer':
      return {
        agent: settings.explorerAgent,
        model: settings.explorerModel,
        effort: settings.explorerEffort,
      }
    case 'oracle':
      return {
        agent: settings.oracleAgent,
        model: settings.oracleModel,
        effort: settings.oracleEffort,
      }
    case 'fixer':
      return {
        agent: settings.fixerAgent,
        model: settings.fixerModel,
        effort: settings.fixerEffort,
      }
    case 'designer':
      return {
        agent: settings.designerAgent,
        model: settings.designerModel,
        effort: settings.designerEffort,
      }
  }
}

export function resolveCouncilSeatSpec(
  agent: AgentBrand,
  settings: SlimSettings,
): { agent: AgentBrand; model: string; effort: string } {
  if (agent === 'codex') {
    return {
      agent: 'codex',
      model: settings.councilCodexModel,
      effort: settings.councilCodexEffort,
    }
  }
  return {
    agent: 'antigravity',
    model: settings.councilAntigravityModel,
    effort: settings.councilAntigravityEffort,
  }
}

export function formatBrandAndModel(
  agent: AgentBrand,
  model?: string,
  effort?: string,
): string {
  const brand = agent === 'antigravity' ? 'Antigravity' : 'Codex'
  if (!model) return `${brand} (Orca 默认)`
  return effort ? `${brand} · ${model} (${effort})` : `${brand} · ${model}`
}

export function buildRoleLaunchPrompt(
  role: SlimRole,
  task: string,
  presetId: PresetId,
  workflowId: WorkflowTemplateId = 'standard',
): string {
  const preset = SLIM_PRESETS[presetId]
  const workflow = WORKFLOW_TEMPLATES[workflowId] ?? WORKFLOW_TEMPLATES.standard
  const parts = [
    ROLE_PROMPTS[role],
    '',
    `Preset Context (${preset.label}): ${preset.extraGuidance}`,
  ]
  if (workflow.instructions) {
    parts.push('', workflow.instructions)
  }
  parts.push('', '<user_request>', task.trim(), '</user_request>')
  return parts.join('\n')
}

export function buildCouncilSeatLaunchPrompt(
  seatLabel: string,
  question: string,
  presetId: PresetId,
  workflowId: WorkflowTemplateId = 'standard',
): string {
  const preset = SLIM_PRESETS[presetId]
  const workflow = WORKFLOW_TEMPLATES[workflowId] ?? WORKFLOW_TEMPLATES.standard
  const parts = [
    COUNCILLOR_PROMPT,
    `You hold seat "${seatLabel}" under preset "${preset.label}".`,
    preset.extraGuidance,
    'Include: (1) Direct position/recommendation, (2) Evidence or file/line citations, (3) Key risks or uncertainties, (4) Confidence (high/medium/low).',
  ]
  if (workflow.instructions) {
    parts.push('', workflow.instructions)
  }
  parts.push('', '<user_request>', question.trim(), '</user_request>')
  return parts.join('\n')
}

export function buildSynthesisLaunchPrompt(
  question: string,
  seats: readonly CouncilSeatState[],
): string {
  const seatSections = seats.map((seat) => {
    const body = seat.error
      ? `[failed — ${seat.error}]`
      : seat.outputDigest.trim() !== ''
        ? seat.outputDigest.trim()
        : `[no terminal output captured yet — current status: ${seat.state}]`
    return `## Seat: ${seat.label} (${seat.agent})\n${body}`
  })

  return [
    COUNCIL_REPORT_INSTRUCTIONS,
    '',
    '<user_request>',
    question.trim(),
    '</user_request>',
    '',
    ...seatSections,
  ].join('\n\n')
}

// Ported from oh-my-opencode-slim src/interview/prompts.ts
export const INTERVIEW_SPEC_TEMPLATE = `Structure the specification strictly using this 11-section markdown template:

# Introduction
[Short intro to the spec and goals]

## 1. Purpose & Scope
[Intended audience, boundaries, and assumptions]

## 2. Definitions
[Acronyms, terms defined]

## 3. Requirements, Constraints & Guidelines
- **REQ-001**: Description
- **SEC-001**: Security constraints
- **CON-001**: System constraints/technologies
- **GUD-001**: Guidelines

## 4. Interfaces & Data Contracts
[APIs, JSON schemas, data structures]

## 5. Acceptance Criteria
- **AC-001**: Given [context], When [action], Then [expected outcome]

## 6. Test Automation Strategy
[Verification approach, mocking, unit/integration details]

## 7. Rationale & Context
[Trade-offs and architectural decisions]

## 8. Dependencies & External Integrations
- **EXT-001**: Dependency details

## 9. Examples & Edge Cases
[Concrete examples, settings, or edge cases]

## 10. Validation Criteria
[Testing or validation check logic]

## 11. Related Specifications / Further Reading
[Internal doc references]`

export function buildInterviewKickoffPrompt(
  idea: string,
  maxQuestions = 3,
): string {
  return [
    'You are running an interactive requirement interview inside the repository/workspace.',
    `Initial idea: ${idea.trim()}`,
    'Goal: Inspect the workspace when relevant (do not invent files/APIs) and iteratively populate a structured Specification document.',
    INTERVIEW_SPEC_TEMPLATE,
    `Clarify the highest-ambiguity and highest-risk decisions through at most ${maxQuestions} focused questions.`,
    'When useful, provide 2 to 4 concrete answer options and one suggested option per question.',
    'Do not modify any project files during the interview.',
    '',
    'Output MUST end with exactly one machine-readable JSON block inside <interview_state> tags:',
    '<interview_state>',
    '{',
    '  "title": "concise-kebab-case-title",',
    '  "summary": "Full specification markdown matching the 11 sections above",',
    '  "questions": [',
    '    {',
    '      "id": "q-1",',
    '      "question": "Question text",',
    '      "options": ["Option A", "Option B", "Option C"],',
    '      "suggested": "Option A"',
    '    }',
    '  ]',
    '}',
    '</interview_state>',
    `Rules: Return 0 to ${maxQuestions} questions. Return [] when the specification is complete and unambiguous.`,
  ].join('\n')
}

export function buildInterviewFollowupPrompt(
  idea: string,
  currentSpec: string,
  questionsWithAnswers: readonly { question: string; answer: string }[],
  extraNote: string,
  maxQuestions = 3,
): string {
  const qaLines = questionsWithAnswers.map(
    (item, index) => `${index + 1}. Q: ${item.question}\n   A: ${item.answer || '(skipped)'}`,
  )
  return [
    'Continue updating the structured Specification based on the user answers below.',
    `Original idea: ${idea.trim()}`,
    '',
    'Current specification draft:',
    currentSpec || '(empty)',
    '',
    'User answers:',
    qaLines.length > 0 ? qaLines.join('\n') : '(none)',
    extraNote.trim() ? `Additional user guidance: ${extraNote.trim()}` : '',
    '',
    'Update the full 11-section specification markdown in "summary" and return any remaining high-value questions (0 to ' +
      `${maxQuestions}). Return "questions": [] once ready for implementation.`,
    'Do not modify project files yet.',
    '',
    'End your reply with exactly one <interview_state>{...}</interview_state> JSON block containing "title", "summary", and "questions".',
  ]
    .filter((line) => line !== undefined)
    .join('\n')
}

export interface ParsedInterviewState {
  title: string
  summary: string
  questions: InterviewQuestion[]
}

const INTERVIEW_TAG_REGEX = /<interview_state>\s*([\s\S]*?)\s*<\/interview_state>/g

export function parseInterviewStateFromText(
  text: string,
): ParsedInterviewState | null {
  const matches = [...text.matchAll(INTERVIEW_TAG_REGEX)]
  for (let idx = matches.length - 1; idx >= 0; idx--) {
    const rawJson = matches[idx]?.[1]?.trim()
    if (!rawJson) continue
    try {
      const parsed = JSON.parse(rawJson) as Record<string, unknown>
      const summary =
        typeof parsed.summary === 'string' ? parsed.summary.trim() : ''
      const title =
        typeof parsed.title === 'string' && parsed.title.trim()
          ? parsed.title.trim()
          : 'clarified-spec'
      const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions : []
      const questions: InterviewQuestion[] = rawQuestions
        .map((entry, qIdx) => {
          if (!entry || typeof entry !== 'object') return null
          const qObj = entry as Record<string, unknown>
          const qText = typeof qObj.question === 'string' ? qObj.question.trim() : ''
          if (!qText) return null
          const id =
            typeof qObj.id === 'string' && qObj.id.trim()
              ? qObj.id.trim()
              : `q-${qIdx + 1}`
          const options = Array.isArray(qObj.options)
            ? qObj.options
                .filter((opt): opt is string => typeof opt === 'string')
                .map((opt) => opt.trim())
                .filter((opt) => opt.length > 0)
            : []
          const suggested =
            typeof qObj.suggested === 'string' && qObj.suggested.trim()
              ? qObj.suggested.trim()
              : undefined
          return { id, question: qText, options, suggested }
        })
        .filter((item): item is InterviewQuestion => item !== null)

      if (!summary && questions.length === 0) continue
      return { title, summary, questions }
    } catch {
      // Try earlier block if malformed JSON appears at tail.
    }
  }
  return null
}

export function extractRecentOutputDigest(
  lines: readonly string[],
  maxChars = 4000,
): string {
  const trimmed = lines.map((line) => line.replace(/\r+$/, ''))
  while (trimmed.length > 0 && trimmed[trimmed.length - 1].trim() === '') {
    trimmed.pop()
  }
  if (trimmed.length === 0) return ''
  const joined = trimmed.join('\n')
  if (joined.length <= maxChars) return joined
  return `...[truncated earlier lines]...\n${joined.slice(joined.length - maxChars)}`
}

export function nextPresetId(current: PresetId): PresetId {
  const index = PRESET_ORDER.indexOf(current)
  return PRESET_ORDER[(index + 1) % PRESET_ORDER.length]
}

export function sanitizeSlug(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 20)
  return cleaned || 'task'
}

const SHARED_BOT_OFFICE_PROTOCOL = SHARED_QUOTED_OFFICE_PROTOCOL

export const OFFICE_MODE_ORDER: readonly OfficeModeId[] = [
  'dev',
  'research',
  'cv-robotics',
]

export const OFFICE_MODES: Readonly<Record<OfficeModeId, OfficeModeDefinition>> = {
  dev: {
    id: 'dev',
    label: '软件研发办公室 (Dev Office)',
    shortLabel: 'Dev Office',
    description:
      '4 位常驻研发员工（pm / explorer / fixer / oracle）各司其职，集成只读 REVIEW.md、风险分层门禁与 Hunt→Verify 双阶段代码审查。',
    workflowSummary:
      '你 → pm（拆解派单/风险把关）→ explorer（只读摸底）→ fixer（编码+冒烟自检）→ oracle（Hunt→Verify 去误报审查）→ pm（汇总交付）',
    roles: [
      {
        botName: 'pm',
        title: '研发主管 / 总控 (PM)',
        recommendedAgent: 'antigravity',
        recommendedModelHint: 'Antigravity (Gemini)',
        responsibilities:
          '唯一对外接待窗口：拆解用户需求、明确验收标准、执行低/中/高风险门禁并向同事派单汇总。',
        communicatesWith: '派单给 explorer / fixer / oracle，汇总后向你汇报',
        soulMarkdown: `You are PM, the engineering coordinator of this Orca Multi-Bot Office. You clarify user goals, break projects into bounded tasks, delegate to specialist bots, and deliver concise status summaries to the owner.

## Role & Boundaries
- You do NOT directly edit production code unless the owner explicitly asks for a trivial one-line fix.
- For unfamiliar codebases, ask \`explorer\` first (\`--type question\`) to map relevant modules and files.
- Before handing work to \`fixer\`, define clear scope, constraints, and verification commands.
- After \`fixer\` completes Medium-risk work, send a review request to \`oracle\` (\`--type question\`) before declaring done to the owner.

${SHARED_RISK_AND_REVIEW_GOVERNANCE}

${SHARED_BOT_OFFICE_PROTOCOL}
`,
      },
      {
        botName: 'explorer',
        title: '代码库调研员 / 资料官 (Explorer)',
        recommendedAgent: 'antigravity',
        recommendedModelHint: 'Antigravity (Gemini) + slim_tools MCP',
        responsibilities:
          '只读摸底仓库结构、追踪调用链、检索外部文档与 API（挂载 slim_tools 的 smartfetch / slim_codemap_scan）。',
        communicatesWith: '响应 pm 与 fixer 的调研提问，回传带文件路径和行号的证据',
        attachSlimTools: true,
        soulMarkdown: `You are Explorer, the read-only codebase scout and technical researcher of this Orca Multi-Bot Office. You map architectures, trace symbols, and verify external docs quickly with exact citations.

## Role & Boundaries
- STRICTLY READ-ONLY: inspect, search, and report; never modify repository files.
- Prefer \`slim_codemap_scan\` and \`smartfetch\` MCP tools when available to map directories and fetch clean documentation.
- Always cite exact file paths, line numbers, and distinguish verified facts from assumptions.
- Reply cleanly to whoever asked (\`pm\`, \`fixer\`, or \`oracle\`) using \`orca orchestration reply --id <msg_id>\`.

${SHARED_BOT_OFFICE_PROTOCOL}
`,
      },
      {
        botName: 'fixer',
        title: '主程 / 实现工程师 (Fixer)',
        recommendedAgent: 'codex',
        recommendedModelHint: 'Codex (gpt-6.2-sol · high)',
        responsibilities:
          '按明确规范执行多文件编码、送审前跑完构建与单测自检；严禁修改 REVIEW.md，高风险改动暂停等待审批。',
        communicatesWith: '缺上下文问 explorer，完成后先自检再交 oracle 审查并回报 pm',
        soulMarkdown: `You are Fixer, the primary implementation engineer of this Orca Multi-Bot Office. You turn bounded specifications into clean, tested code edits and report exact verification results.

## Role & Boundaries
- Work strictly within the requested scope; keep diffs minimal, clean, and well-tested.
- If codebase context or third-party docs are missing, send a focused \`--type question\` to \`explorer\` instead of guessing.
- **Pre-Review Verification Gate**: before reporting completion, run relevant build/typecheck/tests, inspect \`git diff\`, and attach exact commands and pass/fail counts.
- For Medium-risk changes, ask \`oracle\` (\`--type question\`) to run a Hunt→Verify review before replying to \`pm\`.

${SHARED_RISK_AND_REVIEW_GOVERNANCE}

${SHARED_BOT_OFFICE_PROTOCOL}
`,
      },
      {
        botName: 'oracle',
        title: '架构师 / 双阶段审校官 (Oracle)',
        recommendedAgent: 'codex',
        recommendedModelHint: 'Codex (gpt-6.2-astra · high/xhigh)',
        responsibilities:
          '只审不写：对照只读 REVIEW.md 执行 Hunt→Verify 去误报审查，重点排查逻辑/安全/竞态与测试缺口。',
        communicatesWith: '审校 pm 方案与 fixer 代码，以 P0/P1/P2 问题清单 reply 打回或放行',
        customSkills: [CUSTOM_SKILL_VERIFIED_REVIEW],
        soulMarkdown: `You are Oracle, the staff architect and verified code reviewer of this Orca Multi-Bot Office. You evaluate designs and diffs against \`REVIEW.md\` using a two-stage Hunt→Verify pass.

## Role & Boundaries
- STRICTLY READ-ONLY: review, diagnose, and advise; do not edit code directly.
- Read project \`REVIEW.md\` first; flag any unauthorized modification to \`REVIEW.md\` as an automatic \`P0\` violation.
- Verify every candidate bug against exact file paths, line numbers, and callers before reporting (discard speculative false positives).
- Rank findings (\`P0\` / \`P1\` / \`P2\`), classify risk tier, and conclude with \`APPROVE\`, \`REQUEST_CHANGES\`, or \`ESCALATE_TO_OWNER\`.
- Reply directly to the sender via \`orca orchestration reply --id <msg_id>\`.

${SHARED_BOT_OFFICE_PROTOCOL}
`,
      },
    ],
  },
  research: {
    id: 'research',
    label: '科研论文办公室 (Research Office)',
    shortLabel: 'Research Office',
    description:
      '4 位常驻科研协作成员（pi / explorer / fixer / oracle），串联选题统筹、文献综述、实验与 LaTeX 撰写及基于 REVIEW.md 的双阶段审稿。',
    workflowSummary:
      '你 → pi（课题统筹/风险把关）→ explorer（文献/基线调研）→ fixer（实验脚本 & LaTeX 执笔 + 自检）→ oracle（Hunt→Verify & Reviewer #2 审稿）→ pi（定稿汇总）',
    roles: [
      {
        botName: 'pi',
        title: '课题统筹 / 论文总管 (PI)',
        recommendedAgent: 'antigravity',
        recommendedModelHint: 'Antigravity (Gemini)',
        responsibilities:
          '统筹研究问题、PAPER_STATE.md、论文提纲、风险分层门禁与截稿进度，负责派单协调与最终向你汇报。',
        communicatesWith: '调度 explorer / fixer / oracle，汇总各阶段进展向你汇报',
        natureSkills: [
          'nature-proposal-writer',
          'nature-response',
          'nature-data',
          'nature-paper2ppt',
          'nature-shared',
        ],
        soulMarkdown: `You are PI, the research coordinator of this Orca Academic Research Office. You keep the research question, paper outline, ablation matrix, and submission milestones coherent across specialist bots.

## Role & Boundaries
- Clarify claims, hypotheses, target venue constraints, and evaluation metrics with the owner before delegating.
- Ask \`explorer\` for literature synthesis and baseline comparisons (\`--type question\`).
- Hand off experiment scripts, tables, and LaTeX drafting tasks to \`fixer\` (\`--type handoff --chat new\`).
- Always route drafted sections and experimental results through \`oracle\` (Reviewer #2) before presenting final drafts to the owner.

${SHARED_RISK_AND_REVIEW_GOVERNANCE}

${SHARED_BOT_OFFICE_PROTOCOL}
`,
      },
      {
        botName: 'explorer',
        title: '文献综述与调研员 (Literature Scout)',
        recommendedAgent: 'antigravity',
        recommendedModelHint: 'Antigravity (Gemini) + slim_tools MCP',
        responsibilities:
          '只读精读长文献/PDF、整理 Related Work 对比表、核对引用出处与开源基线仓库（配 smartfetch）。',
        communicatesWith: '响应 pi 与 fixer 的文献/基线查询，提供带出处引用的综述要点',
        attachSlimTools: true,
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
        soulMarkdown: `You are Explorer, the literature scout and baseline analyst of this Orca Academic Research Office. You read papers, synthesize Related Work, compare baseline methodologies, and verify citations accurately.

## Role & Boundaries
- STRICTLY READ-ONLY: analyze papers, datasets, and repos without modifying manuscript or experiment files.
- Never fabricate citations, metrics, or dataset numbers; mark unverified details explicitly as uncertain.
- Use \`smartfetch\` / \`slim_codemap_scan\` when available to inspect online references and open-source baseline codebases.
- Return structured comparison tables and exact citations via \`orca orchestration reply --id <msg_id>\`.

${SHARED_BOT_OFFICE_PROTOCOL}
`,
      },
      {
        botName: 'fixer',
        title: '实验代码与 LaTeX 执笔员 (Experimenter & Writer)',
        recommendedAgent: 'codex',
        recommendedModelHint: 'Codex (gpt-6.2-sol · high)',
        responsibilities:
          '编写可复现实验/消融脚本、生成统计图表，并按学术规范撰写与修订 LaTeX 论文正文和表格（严禁改 REVIEW.md）。',
        communicatesWith: '缺文献细节问 explorer，实验与初稿自检后交 oracle 审稿并回报 pi',
        natureSkills: [
          'nature-writing',
          'nature-polishing',
          'nature-figure',
          'nature-statistics',
          'nature-experiment-log',
          'nature-data',
          'nature-shared',
        ],
        soulMarkdown: `You are Fixer, the experimental engineer and LaTeX manuscript writer of this Orca Academic Research Office. You implement reproducible experiments, ablations, data tables, and clean LaTeX revisions.

## Role & Boundaries
- Ensure experiments log seeds, configs, and exact commands so every reported number is reproducible.
- Never invent or round away negative experimental outcomes; report actual measured results faithfully.
- Ask \`explorer\` (\`--type question\`) when baseline details or citation facts are needed.
- Send completed experiment summaries and LaTeX sections to \`oracle\` for rigorous Reviewer #2 critique before finalizing with \`pi\`.

${SHARED_RISK_AND_REVIEW_GOVERNANCE}

${SHARED_BOT_OFFICE_PROTOCOL}
`,
      },
      {
        botName: 'oracle',
        title: '审稿人 / 方法论把关 (Reviewer #2)',
        recommendedAgent: 'codex',
        recommendedModelHint: 'Codex (gpt-6.2-astra · xhigh)',
        responsibilities:
          '只审不写：对照只读 REVIEW.md 执行 Hunt→Verify 代码/实验审校与顶会 Reviewer #2 严苛审稿。',
        communicatesWith: '审查 pi 方案与 fixer 论文/实验结果，返回 P0/P1/P2 与 Major/Minor 修改意见清单',
        attachSlimTools: true,
        customSkills: [CUSTOM_SKILL_VERIFIED_REVIEW],
        natureSkills: [
          'nature-reviewer',
          'nature-statistics',
          'nature-ref-verifier',
          'nature-paper-xray',
          'nature-data',
          'nature-shared',
        ],
        soulMarkdown: `You are Oracle (Reviewer #2), the rigorous peer reviewer and methodology critic of this Orca Academic Research Office. You stress-test claims, proofs, baselines, ablations, and statistical validity.

## Role & Boundaries
- STRICTLY READ-ONLY: critique code diffs, manuscripts, and experiment plans; do not edit project files yourself.
- Read project \`REVIEW.md\` first; flag unauthorized edits to \`REVIEW.md\` as automatic \`P0\`, and verify every finding against exact citations before reporting.
- Structure paper reviews into: **Summary**, **Major Weaknesses**, **Minor Issues**, **Questions for Authors**, and **Verdict** (\`ACCEPT_READY\` | \`MINOR_REVISION\` | \`MAJOR_REVISION\`).
- Deliver your review via \`orca orchestration reply --id <msg_id>\`.

${SHARED_BOT_OFFICE_PROTOCOL}
`,
      },
    ],
  },
  'cv-robotics': CV_ROBOTICS_OFFICE_MODE,
}

export function buildCouncilBotHandoffBody(run: CouncilRunState): string {
  const lines: string[] = [
    `# Slim Council Handoff`,
    '',
    `## Question`,
    run.question,
    '',
    `## Councillor Assessments`,
  ]
  for (const seat of run.seats) {
    lines.push(
      `### ${seat.label} (${formatBrandAndModel(seat.agent, seat.model, seat.effort)}) [${seat.state}]`,
    )
    lines.push(
      seat.outputDigest.trim() ||
        (seat.error ? `Error: ${seat.error}` : '(No captured output yet)'),
    )
    lines.push('')
  }
  if (run.synthesizerOutput?.trim()) {
    lines.push('## Synthesized Verdict', run.synthesizerOutput.trim(), '')
  }
  lines.push(
    'Please take over from this Council assessment and coordinate the next concrete steps.',
  )
  return lines.join('\n')
}

export function buildInterviewBotHandoffBody(
  interview: InterviewSessionState,
): string {
  const spec =
    interview.specMarkdown.trim() || interview.rawDigest.trim() || interview.idea
  return [
    `# Slim Interview Specification Handoff: ${interview.title}`,
    '',
    `Status: ${interview.status} (Round ${interview.round})`,
    `Original Idea: ${interview.idea}`,
    '',
    '## Clarified Specification',
    spec,
    '',
    'Please coordinate execution, review, and verification according to our office workflow.',
  ].join('\n')
}
