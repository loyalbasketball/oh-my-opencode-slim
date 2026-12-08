import {
  atom,
  Badge,
  Box,
  Button,
  Callout,
  Card,
  CodeView,
  Collapsible,
  EmptyState,
  files,
  Heading,
  Input,
  KeyValue,
  List,
  ListItem,
  Markdown,
  on,
  plugin,
  RadioGroup,
  read,
  RelativeTime,
  Row,
  Select,
  Separator,
  set,
  Spinner,
  Stack,
  Switch,
  Tab,
  Tabs,
  Text,
  Textarea,
  type PanelContext,
  type Tone,
} from 'orca'
import './protocol'
import {
  buildReviewCharterTemplate,
  buildSharedMemoryTemplate,
  OFFICE_PLAYBOOKS,
  type OfficePlaybookTemplate,
} from './office-framework'
import {
  buildDevProjectStateTemplate,
  buildDevRunbookTemplate,
  DEV_OFFICE_PLAYBOOKS,
} from './sw-office-framework'
import {
  type AgentBrand,
  type BotMailType,
  type ConfigurableRoleKey,
  DEFAULT_MODEL_CATALOGS,
  DEFAULT_SLIM_SETTINGS,
  type EffortOption,
  formatBrandAndModel,
  type InterviewSessionState,
  type ModelCatalogEntry,
  type ModelCatalogMap,
  OFFICE_MODE_ORDER,
  OFFICE_MODES,
  type OfficeModeId,
  type OfficeRoleTemplate,
  type PresetId,
  PRESET_ORDER,
  resolveCouncilSeatSpec,
  resolveRoleSpec,
  SLIM_PRESETS,
  SLIM_ROLE_META,
  type SlimRole,
  type SlimSettings,
  type SlimSnapshot,
  WORKFLOW_ORDER,
  WORKFLOW_TEMPLATES,
  type WorkflowTemplateId,
} from './slim-domain'

type DispatchMode = 'council' | 'role'
type TabId = 'dispatch' | 'interview' | 'office' | 'team' | 'rules'

const OFFICE_MODE_OPTIONS = OFFICE_MODE_ORDER.map((id) => ({
  value: id,
  label: OFFICE_MODES[id].label,
}))

const BOT_MAIL_TYPE_OPTIONS: { value: BotMailType; label: string }[] = [
  { value: 'handoff', label: '正式交接 (Handoff)' },
  { value: 'question', label: '提问 / 评审 (Question)' },
  { value: 'status', label: '记录状态 (Status)' },
]

const DEFAULT_SENTINEL = '__default__'

const FALLBACK_EFFORTS: readonly EffortOption[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'xhigh', label: 'Extra High' },
]

interface RoleConfigDescriptor {
  key: ConfigurableRoleKey
  title: string
  subtitle: string
  agentKey:
    | 'explorerAgent'
    | 'oracleAgent'
    | 'fixerAgent'
    | 'designerAgent'
    | 'synthesizerAgent'
  modelKey:
    | 'explorerModel'
    | 'oracleModel'
    | 'fixerModel'
    | 'designerModel'
    | 'synthesizerModel'
  effortKey:
    | 'explorerEffort'
    | 'oracleEffort'
    | 'fixerEffort'
    | 'designerEffort'
    | 'synthesizerEffort'
}

const ROLE_CONFIG_ITEMS: readonly RoleConfigDescriptor[] = [
  {
    key: 'explorer',
    title: 'Explorer / Librarian',
    subtitle: '长文本、文献检索、代码库摸底与视觉分析 (Observer 共用)',
    agentKey: 'explorerAgent',
    modelKey: 'explorerModel',
    effortKey: 'explorerEffort',
  },
  {
    key: 'oracle',
    title: 'Oracle / Reviewer',
    subtitle: '架构规划、复杂疑难排查与异构审查',
    agentKey: 'oracleAgent',
    modelKey: 'oracleModel',
    effortKey: 'oracleEffort',
  },
  {
    key: 'fixer',
    title: 'Fixer / Implementer',
    subtitle: '多文件代码实现、测试补齐与 LaTeX 论文修订',
    agentKey: 'fixerAgent',
    modelKey: 'fixerModel',
    effortKey: 'fixerEffort',
  },
  {
    key: 'designer',
    title: 'Designer',
    subtitle: 'UI/UX 布局设计、视觉美化与图表规范',
    agentKey: 'designerAgent',
    modelKey: 'designerModel',
    effortKey: 'designerEffort',
  },
  {
    key: 'synthesizer',
    title: 'Council Synthesizer',
    subtitle: '多模型会诊结束后的裁决汇总与报告合成',
    agentKey: 'synthesizerAgent',
    modelKey: 'synthesizerModel',
    effortKey: 'synthesizerEffort',
  },
]

const snapshotAtom = atom<SlimSnapshot | null>(null)
const loadingAtom = atom<boolean>(true)
const busyAtom = atom<boolean>(false)
const errorAtom = atom<string | null>(null)
const noticeAtom = atom<string | null>(null)

const activeTabAtom = atom<TabId>('dispatch')
const modeAtom = atom<'dual_council' | 'single_role'>('slim.mode', 'dual_council', {
  persist: 'plugin',
})
const selectedRoleAtom = atom<SlimRole>('slim.role', 'explorer', {
  persist: 'plugin',
})
const selectedWorkflowAtom = atom<WorkflowTemplateId>('slim.workflow', 'standard', {
  persist: 'plugin',
})
const promptDraftAtom = atom<string>('slim.draft', '', { persist: 'workspace' })

const interviewIdeaAtom = atom<string>('slim.interviewIdea', '', {
  persist: 'workspace',
})
const interviewAgentAtom = atom<AgentBrand>('slim.interviewAgent', 'antigravity', {
  persist: 'plugin',
})
const interviewModelAtom = atom<string>('slim.interviewModel', '', {
  persist: 'plugin',
})
const interviewEffortAtom = atom<string>('slim.interviewEffort', '', {
  persist: 'plugin',
})
const interviewAnswersAtom = atom<Record<string, string>>({})
const interviewExtraNoteAtom = atom<string>('')
const customModelDraftsAtom = atom<Record<string, string>>({})

const botTargetAtom = atom<string>('slim.botTarget', 'pm', { persist: 'plugin' })
const botMailTypeAtom = atom<BotMailType>('slim.botMailType', 'handoff', {
  persist: 'plugin',
})
const botSubjectAtom = atom<string>('')
const botBodyAtom = atom<string>('')
const botNewChatAtom = atom<boolean>('slim.botNewChat', true, {
  persist: 'plugin',
})
const roleBotBindingsAtom = atom<Record<string, string>>(
  'slim.roleBotBindings',
  {},
  { persist: 'plugin' },
)

const PRESET_OPTIONS = PRESET_ORDER.map((id) => ({
  value: id,
  label: SLIM_PRESETS[id].label,
}))

const WORKFLOW_OPTIONS = WORKFLOW_ORDER.map((id) => ({
  value: id,
  label: WORKFLOW_TEMPLATES[id].label,
}))

const BRAND_OPTIONS = [
  { value: 'antigravity', label: 'Antigravity (Gemini)' },
  { value: 'codex', label: 'Codex (GPT)' },
] as const

const ROLE_OPTIONS: { value: SlimRole; label: string }[] = [
  { value: 'explorer', label: 'Explorer — 仓库摸底 / 长文献总结' },
  { value: 'oracle', label: 'Oracle — 架构设计 / 审稿挑刺' },
  { value: 'fixer', label: 'Fixer — 代码编写 / LaTeX 修订' },
  { value: 'designer', label: 'Designer — UI / 图表与排版' },
  { value: 'observer', label: 'Observer — 截图 / PDF 视觉分析' },
]

function statusTone(state: string): Tone {
  switch (state) {
    case 'done':
    case 'completed':
      return 'success'
    case 'working':
    case 'asking':
      return 'accent'
    case 'waiting':
    case 'awaiting_answers':
    case 'blocked':
      return 'warning'
    case 'error':
      return 'danger'
    default:
      return 'neutral'
  }
}

function brandLabel(brand: AgentBrand): string {
  return brand === 'antigravity' ? 'Antigravity' : 'Codex'
}

function buildBotTargetOptions(
  snapshot: SlimSnapshot,
  officeMode: OfficeModeId,
  currentTarget: string,
): { value: string; label: string }[] {
  const seen = new Set<string>()
  const options: { value: string; label: string }[] = []

  for (const bot of snapshot.bots) {
    if (!seen.has(bot.name)) {
      seen.add(bot.name)
      options.push({
        value: bot.name,
        label: bot.purpose
          ? `${bot.name} — ${bot.purpose.slice(0, 32)}`
          : `${bot.name} (本机在线 Bot)`,
      })
    }
  }

  for (const role of OFFICE_MODES[officeMode].roles) {
    if (!seen.has(role.botName)) {
      seen.add(role.botName)
      options.push({
        value: role.botName,
        label: `${role.botName} — ${role.title}`,
      })
    }
  }

  const clean = currentTarget.trim()
  if (clean && !seen.has(clean)) {
    options.push({ value: clean, label: `自定义 Bot：${clean}` })
  }
  return options
}

function toSelectValue(raw: string): string {
  const trimmed = raw.trim()
  return trimmed ? trimmed : DEFAULT_SENTINEL
}

function fromSelectValue(selected: string): string {
  return selected === DEFAULT_SENTINEL ? '' : selected.trim()
}

function findCatalogEntry(
  catalogs: ModelCatalogMap,
  brand: AgentBrand,
  modelId: string,
): ModelCatalogEntry | undefined {
  const clean = modelId.trim()
  if (!clean) return undefined
  return catalogs[brand]?.find((entry) => entry.id === clean)
}

function buildModelOptions(
  catalogs: ModelCatalogMap,
  brand: AgentBrand,
  currentModel: string,
): { value: string; label: string }[] {
  const catalogList = catalogs[brand] ?? DEFAULT_MODEL_CATALOGS[brand]
  const options: { value: string; label: string }[] = [
    {
      value: DEFAULT_SENTINEL,
      label: `跟随 Orca 默认（${brandLabel(brand)} 当前设置）`,
    },
    ...catalogList.map((entry) => ({
      value: entry.id,
      label: entry.label === entry.id ? entry.id : `${entry.label} (${entry.id})`,
    })),
  ]
  const clean = currentModel.trim()
  if (clean && !catalogList.some((entry) => entry.id === clean)) {
    options.push({ value: clean, label: `自定义：${clean}` })
  }
  return options
}

function buildEffortOptions(
  catalogs: ModelCatalogMap,
  brand: AgentBrand,
  modelId: string,
  currentEffort: string,
): { value: string; label: string }[] {
  const entry = findCatalogEntry(catalogs, brand, modelId)
  const baseEfforts =
    entry && entry.efforts.length > 0 ? entry.efforts : FALLBACK_EFFORTS
  const defaultLabel = entry?.defaultEffort
    ? `模型默认 (${entry.defaultEffort})`
    : '模型默认'
  const options: { value: string; label: string }[] = [
    { value: DEFAULT_SENTINEL, label: defaultLabel },
    ...baseEfforts.map((opt) => ({
      value: opt.value,
      label: opt.label === opt.value ? opt.value : `${opt.label} (${opt.value})`,
    })),
  ]
  const cleanEffort = currentEffort.trim()
  if (cleanEffort && !baseEfforts.some((opt) => opt.value === cleanEffort)) {
    options.push({ value: cleanEffort, label: cleanEffort })
  }
  return options
}

function setCustomModelDraft(draftKey: string, value: string): void {
  const prev = read(customModelDraftsAtom)
  set(customModelDraftsAtom, { ...prev, [draftKey]: value })
}

function setInterviewAnswer(questionId: string, value: string): void {
  const prev = read(interviewAnswersAtom)
  set(interviewAnswersAtom, { ...prev, [questionId]: value })
}

async function refreshState(): Promise<void> {
  try {
    set(errorAtom, null)
    const next = await plugin.request('slim.getState')
    set(snapshotAtom, next)
  } catch (error) {
    set(
      errorAtom,
      error instanceof Error ? error.message : 'Failed to load Slim state',
    )
  } finally {
    set(loadingAtom, false)
  }
}

async function runAction<T>(
  fn: () => Promise<T>,
  successNotice?: string,
): Promise<void> {
  set(busyAtom, true)
  set(errorAtom, null)
  set(noticeAtom, null)
  try {
    await fn()
    if (successNotice) {
      set(noticeAtom, successNotice)
    }
  } catch (error) {
    set(errorAtom, error instanceof Error ? error.message : String(error))
  } finally {
    set(busyAtom, false)
  }
}

async function handleLaunch(): Promise<void> {
  const text = read(promptDraftAtom).trim()
  if (!text) {
    set(errorAtom, '请输入任务或会诊问题后再派发。')
    return
  }

  const workflowId = read(selectedWorkflowAtom)
  const mode = read(modeAtom)
  if (mode === 'dual_council') {
    await runAction(async () => {
      const next = await plugin.request('slim.startCouncil', {
        question: text,
        workflowId,
      })
      set(snapshotAtom, next)
    }, '已向 Codex 和 Antigravity 并行派发 Council 会诊。')
    return
  }

  const role = read(selectedRoleAtom)
  await runAction(async () => {
    const next = await plugin.request('slim.dispatchRole', {
      role,
      task: text,
      workflowId,
    })
    set(snapshotAtom, next)
  }, `已派发 ${SLIM_ROLE_META[role].title} 任务。`)
}

async function handlePresetChange(value: string): Promise<void> {
  const presetId = value as PresetId
  await runAction(async () => {
    const next = await plugin.request('slim.applyPreset', { presetId })
    set(snapshotAtom, next)
  }, `已切换预设：${SLIM_PRESETS[presetId].label}`)
}

async function handleSettingChange(
  key: keyof SlimSettings,
  value: string | boolean,
): Promise<void> {
  await runAction(async () => {
    const next = await plugin.request('slim.updateSetting', { key, value })
    set(snapshotAtom, next)
  })
}

async function handleBatchSettingChange(
  updates: readonly { key: keyof SlimSettings; value: string | boolean }[],
  successNotice?: string,
): Promise<void> {
  if (updates.length === 0) return
  await runAction(async () => {
    let latest: SlimSnapshot | null = null
    for (const item of updates) {
      latest = await plugin.request('slim.updateSetting', item)
    }
    if (latest) {
      set(snapshotAtom, latest)
    }
  }, successNotice)
}

async function handleRefreshModels(): Promise<void> {
  await runAction(async () => {
    const next = await plugin.request('slim.refreshModels')
    set(snapshotAtom, next)
  }, '已从 Orca CLI 刷新 Codex 与 Antigravity 可用模型列表。')
}

async function handleCollectCouncil(): Promise<void> {
  await runAction(async () => {
    const next = await plugin.request('slim.collectCouncil')
    set(snapshotAtom, next)
  }, '已从各席位终端读取最新输出。')
}

async function handleSynthesize(): Promise<void> {
  await runAction(async () => {
    const next = await plugin.request('slim.synthesizeCouncil')
    set(snapshotAtom, next)
  }, '已收集各方结果并派发终审合成。')
}

async function handleClearCouncil(): Promise<void> {
  await runAction(async () => {
    const next = await plugin.request('slim.clearRun')
    set(snapshotAtom, next)
  })
}

async function handleStartInterview(): Promise<void> {
  const idea = read(interviewIdeaAtom).trim()
  if (!idea) {
    set(errorAtom, '请先输入想澄清的初步需求或想法。')
    return
  }
  const agent = read(interviewAgentAtom)
  const model = read(interviewModelAtom).trim()
  const effort = model ? read(interviewEffortAtom).trim() : ''
  await runAction(async () => {
    set(interviewAnswersAtom, {})
    set(interviewExtraNoteAtom, '')
    const next = await plugin.request('slim.startInterview', {
      idea,
      agent,
      model,
      effort,
      maxQuestions: 3,
    })
    set(snapshotAtom, next)
  }, `已启动 ${formatBrandAndModel(agent, model, effort)} 需求访谈。`)
}

async function handleCollectInterview(): Promise<void> {
  await runAction(async () => {
    const next = await plugin.request('slim.collectInterview')
    set(snapshotAtom, next)
  }, '已采集最新访谈问题与 Spec 草案。')
}

async function handleSubmitInterviewAnswers(): Promise<void> {
  const answers = read(interviewAnswersAtom)
  const extraNote = read(interviewExtraNoteAtom)
  await runAction(async () => {
    const next = await plugin.request('slim.submitInterviewAnswers', {
      answers,
      extraNote,
    })
    set(interviewAnswersAtom, {})
    set(interviewExtraNoteAtom, '')
    set(snapshotAtom, next)
  }, '已提交本轮回答，等待更新 Spec。')
}

async function handleImplementInterview(
  mode: 'council' | 'fixer' | 'deepwork',
): Promise<void> {
  await runAction(async () => {
    const next = await plugin.request('slim.implementInterview', { mode })
    set(snapshotAtom, next)
    set(activeTabAtom, 'dispatch')
  }, `已将澄清后的 Spec 转为 ${mode} 执行任务。`)
}

async function handleExportInterviewSpec(
  interview: InterviewSessionState,
): Promise<void> {
  const content = interview.specMarkdown.trim() || interview.rawDigest.trim()
  if (!content) {
    set(errorAtom, '当前还没有可导出的 Spec 内容，请先采集终端输出。')
    return
  }
  try {
    const res = await files.saveAs({
      suggestedName: `${interview.title || 'spec'}.md`,
      mimeType: 'text/markdown',
      data: content,
    })
    if (res.status === 'saved') {
      set(noticeAtom, 'Spec Markdown 已保存。')
    }
  } catch (error) {
    set(errorAtom, error instanceof Error ? error.message : String(error))
  }
}

async function handleClearInterview(): Promise<void> {
  await runAction(async () => {
    const next = await plugin.request('slim.clearInterview')
    set(snapshotAtom, next)
  })
}

async function handleFocusTerminal(terminalId: string): Promise<void> {
  await runAction(async () => {
    await plugin.request('slim.focusTerminal', { terminalId })
  })
}

async function handleRefreshBots(): Promise<void> {
  await runAction(async () => {
    const next = await plugin.request('slim.refreshBots')
    set(snapshotAtom, next)
  }, '已从 Orca CLI 刷新本机 Bot 通讯录。')
}

async function handleLoadBotChats(botName: string): Promise<void> {
  await runAction(async () => {
    const next = await plugin.request('slim.loadBotChats', { botName })
    set(snapshotAtom, next)
  }, `已拉取 Bot "${botName}" 的最近会话列表。`)
}

async function handleOpenBotChat(botName: string, chatId: string): Promise<void> {
  await runAction(async () => {
    await plugin.request('slim.openBotChat', { botName, chatId })
  }, `已尝试打开 Bot "${botName}" 的会话标签页。`)
}

async function handleSendToBot(): Promise<void> {
  const toBot = read(botTargetAtom).trim()
  const subject = read(botSubjectAtom).trim()
  const body = read(botBodyAtom).trim()
  if (!toBot) {
    set(errorAtom, '请先选择或输入目标 Bot 名称。')
    return
  }
  if (!subject || !body) {
    set(errorAtom, '请填写消息主题和具体内容后再发送。')
    return
  }
  const type = read(botMailTypeAtom)
  const newChat = read(botNewChatAtom)
  await runAction(async () => {
    const next = await plugin.request('slim.sendToBot', {
      toBot,
      type,
      subject,
      body,
      newChat,
    })
    set(snapshotAtom, next)
    set(botSubjectAtom, '')
    set(botBodyAtom, '')
  }, `已向 bot:${toBot} 发送 ${type} 消息。`)
}

async function handleHandoffCouncilToBot(): Promise<void> {
  const toBot = read(botTargetAtom).trim()
  if (!toBot) {
    set(errorAtom, '请先选择要转交的目标 Bot。')
    return
  }
  await runAction(async () => {
    const next = await plugin.request('slim.handoffCouncilToBot', {
      toBot,
      newChat: true,
    })
    set(snapshotAtom, next)
  }, `已将当前 Council 会诊结果转交给 bot:${toBot}。`)
}

async function handleHandoffInterviewToBot(): Promise<void> {
  const toBot = read(botTargetAtom).trim()
  if (!toBot) {
    set(errorAtom, '请先选择要转交的目标 Bot。')
    return
  }
  await runAction(async () => {
    const next = await plugin.request('slim.handoffInterviewToBot', {
      toBot,
      newChat: true,
    })
    set(snapshotAtom, next)
  }, `已将当前需求 Spec 转交给 bot:${toBot}。`)
}

async function handleAttachSlimToolsToBot(botName: string): Promise<void> {
  await runAction(async () => {
    await plugin.request('slim.attachSlimToolsToBot', { botName })
  }, `已为 bot:${botName} 挂载 slim_tools MCP 工具（smartfetch + slim_codemap_scan）。`)
}

function resolveRoleLocalTarget(
  role: OfficeRoleTemplate,
  snapshot: SlimSnapshot,
  bindings: Record<string, string>,
): string {
  const bound = bindings[role.botName]?.trim()
  if (bound) return bound
  if (role.defaultLocalAlias) {
    const exactAlias = snapshot.bots.find((b) => b.name === role.defaultLocalAlias)
    if (exactAlias) return exactAlias.name
  }
  const exactName = snapshot.bots.find((b) => b.name === role.botName)
  if (exactName) return exactName.name
  const fuzzy = snapshot.bots.find((b) =>
    b.name.toLowerCase().includes(role.botName.toLowerCase()),
  )
  if (fuzzy) return fuzzy.name
  return role.defaultLocalAlias ?? role.botName
}

function setRoleBotBinding(roleBotName: string, targetBotName: string): void {
  const current = read(roleBotBindingsAtom)
  set(roleBotBindingsAtom, { ...current, [roleBotName]: targetBotName })
}

async function handleExportRoleSoul(
  modeId: OfficeModeId,
  role: OfficeRoleTemplate,
): Promise<void> {
  try {
    const res = await files.saveAs({
      suggestedName: `${modeId}-${role.botName}.SOUL.md`,
      mimeType: 'text/markdown',
      data: role.soulMarkdown,
    })
    if (res.status === 'saved') {
      set(
        noticeAtom,
        `已导出 ${role.botName} 的 SOUL.md 模板，可放到 ~/.orca/bots/${role.botName}/SOUL.md。`,
      )
    }
  } catch (error) {
    set(errorAtom, error instanceof Error ? error.message : String(error))
  }
}

async function handleProvisionBotRole(
  modeId: OfficeModeId,
  role: OfficeRoleTemplate,
  targetBotName: string,
): Promise<void> {
  await runAction(async () => {
    const res = await plugin.request('slim.provisionBotRole', {
      modeId,
      roleBotName: role.botName,
      targetBotName,
      includeSoul: true,
      includeSkills: true,
      mountNatureSkills: true,
      attachSlimTools: Boolean(role.attachSlimTools),
    })
    set(
      noticeAtom,
      `已部署到 ${res.botName}（${res.writtenFiles.length} 个文件，挂载 ${res.mountedNatureSkills.length} 个 nature-* 技能${res.attachedSlimTools ? ' + slim_tools MCP' : ''}）。`,
    )
  })
}

async function handleInitGovernanceFiles(
  modeId: OfficeModeId,
  overwrite = false,
): Promise<void> {
  await runAction(async () => {
    const res = await plugin.request('slim.initGovernanceFiles', {
      mode: modeId,
      overwrite,
    })
    const summary =
      res.written.length > 0
        ? `已写入 ${res.written.length} 个治理/记忆文件到工作区（跳过已有 ${res.skipped.length} 个）。`
        : `REVIEW.md 与共享记忆文件均已存在，未覆盖（共跳过 ${res.skipped.length} 个）。`
    set(noticeAtom, summary)
  })
}

async function handleExportGovernanceFile(
  fileName: string,
  content: string,
): Promise<void> {
  try {
    const res = await files.saveAs({
      suggestedName: fileName,
      mimeType: 'text/markdown',
      data: content,
    })
    if (res.status === 'saved') {
      set(noticeAtom, `已导出 ${fileName}，可放到项目根目录启用审校红线或共享记忆。`)
    }
  } catch (error) {
    set(errorAtom, error instanceof Error ? error.message : String(error))
  }
}

function handleApplyPlaybook(
  playbook: OfficePlaybookTemplate,
  snapshot: SlimSnapshot,
  officeMode: OfficeModeId,
): void {
  const officeDef = OFFICE_MODES[officeMode] ?? OFFICE_MODES.dev
  const bindings = read(roleBotBindingsAtom)
  const matchedRole = officeDef.roles.find(
    (r) => r.botName === playbook.recommendedRole,
  )
  const reviewerRole = officeDef.roles.find((r) => r.botName === 'oracle')
  const targetName = matchedRole
    ? resolveRoleLocalTarget(matchedRole, snapshot, bindings)
    : playbook.recommendedRole
  const reviewerName = reviewerRole
    ? resolveRoleLocalTarget(reviewerRole, snapshot, bindings)
    : '审稿人评论家review'

  set(botTargetAtom, targetName)
  set(botMailTypeAtom, playbook.mailType)
  set(botNewChatAtom, playbook.newChat)
  set(botSubjectAtom, playbook.subject)
  set(
    botBodyAtom,
    playbook.body.replace('<审稿人Bot地址>', `bot:${reviewerName}`),
  )
  set(
    noticeAtom,
    `已填入剧本「${playbook.title}」并选中目标 bot:${targetName}，补全【】内项目路径后即可发送。`,
  )
}

export function setup(ctx: PanelContext): void {
  ctx.subscriptions.push(
    plugin.on('slim.stateChanged', (snapshot) => {
      set(snapshotAtom, snapshot)
      set(loadingAtom, false)
    }),
  )
  ctx.subscriptions.push(
    on('workspace.changed', () => {
      void refreshState()
    }),
  )
  ctx.subscriptions.push(
    on('agent.status.changed', () => {
      void refreshState()
    }),
  )
  void refreshState()
}

function renderDispatchTab(
  snapshot: SlimSnapshot,
  settings: SlimSettings,
  busy: boolean,
) {
  const mode: DispatchMode =
    read(modeAtom) === 'dual_council' ? 'council' : 'role'
  const role = read(selectedRoleAtom)
  const workflowId = read(selectedWorkflowAtom)
  const workflow = WORKFLOW_TEMPLATES[workflowId] ?? WORKFLOW_TEMPLATES.standard
  const roleSpec = resolveRoleSpec(role, settings)
  const codexSeatSpec = resolveCouncilSeatSpec('codex', settings)
  const agySeatSpec = resolveCouncilSeatSpec('antigravity', settings)
  const draft = read(promptDraftAtom)
  const run = snapshot.councilRun

  return (
    <Stack gap="md">
      <Card
        title="派发与并行会诊"
        description={
          snapshot.workspace
            ? `当前工作区：${snapshot.workspace.displayName} (${snapshot.workspace.kind})`
            : '请先在 Orca 中打开一个项目或工作区'
        }
      >
        <Stack gap="sm">
          <Select
            label="工作流预设 (Preset)"
            value={settings.activePreset}
            options={PRESET_OPTIONS}
            disabled={busy}
            onChange={(value) => void handlePresetChange(value)}
          />
          <Text muted size="xs">
            {SLIM_PRESETS[settings.activePreset].description}
          </Text>

          <Select
            label="工作流规范模板"
            value={workflowId}
            options={WORKFLOW_OPTIONS}
            disabled={busy}
            onChange={(value) =>
              set(selectedWorkflowAtom, value as WorkflowTemplateId)
            }
          />
          <Text muted size="xs">
            {workflow.summary}
          </Text>

          <RadioGroup
            label="调度模式"
            value={read(modeAtom)}
            orientation="horizontal"
            disabled={busy}
            options={[
              { value: 'dual_council', label: 'Council 双模型会诊' },
              { value: 'single_role', label: '单兵角色派发' },
            ]}
            onChange={(value) =>
              set(modeAtom, value === 'single_role' ? 'single_role' : 'dual_council')
            }
          />

          {mode === 'role' ? (
            <Stack gap="xs">
              <Select
                label="目标专家角色"
                value={role}
                options={ROLE_OPTIONS}
                disabled={busy}
                onChange={(value) => set(selectedRoleAtom, value as SlimRole)}
              />
              <Row gap="xs" align="center" wrap>
                <Text muted size="xs">
                  当前路由模型：
                </Text>
                <Badge tone="accent">
                  {formatBrandAndModel(roleSpec.agent, roleSpec.model, roleSpec.effort)}
                </Badge>
              </Row>
            </Stack>
          ) : (
            <Row gap="xs" align="center" wrap>
              <Text muted size="xs">
                并行席位：
              </Text>
              <Badge tone="accent">
                {formatBrandAndModel('codex', codexSeatSpec.model, codexSeatSpec.effort)}
              </Badge>
              <Badge tone="accent">
                {formatBrandAndModel(
                  'antigravity',
                  agySeatSpec.model,
                  agySeatSpec.effort,
                )}
              </Badge>
              <Text muted size="xs">
                → 合成：
                {formatBrandAndModel(
                  settings.synthesizerAgent,
                  settings.synthesizerModel,
                  settings.synthesizerEffort,
                )}
              </Text>
            </Row>
          )}

          <Textarea
            label={mode === 'council' ? '会诊问题 / 审查目标' : '子任务指令'}
            placeholder={
              mode === 'council'
                ? '例如：评估这套多智能体架构方案的并发风险，并给出改进建议...'
                : '输入要派发给该角色的具体任务...'
            }
            rows={4}
            value={draft}
            disabled={busy || !snapshot.workspace}
            onChange={(value) => set(promptDraftAtom, value)}
            onSubmit={() => void handleLaunch()}
          />

          <Row gap="xs" justify="between">
            <Button
              tone="accent"
              icon="play"
              disabled={busy || !snapshot.workspace}
              onPress={() => void handleLaunch()}
            >
              {mode === 'council'
                ? '发起双模型并行会诊'
                : `派发给 ${brandLabel(roleSpec.agent)}`}
            </Button>
            {draft.trim() !== '' ? (
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onPress={() => set(promptDraftAtom, '')}
              >
                清空输入
              </Button>
            ) : null}
          </Row>
        </Stack>
      </Card>

      {run ? (
        <Card title="当前 Council 会诊" description={run.question}>
          <Stack gap="sm">
            {run.seats.map((seat) => (
              <Box key={seat.seatId} border padding="sm" radius="md" background="muted">
                <Stack gap="xs">
                  <Row justify="between" align="center">
                    <Row gap="xs" align="center" wrap>
                      <Text weight="semibold" size="sm">
                        {seat.label}
                      </Text>
                      {seat.model ? (
                        <Badge tone="neutral">
                          {seat.effort ? `${seat.model} (${seat.effort})` : seat.model}
                        </Badge>
                      ) : null}
                      <Badge tone={statusTone(seat.state)}>{seat.state}</Badge>
                    </Row>
                    {seat.terminalId ? (
                      <Button
                        variant="outline"
                        size="xs"
                        icon="terminal"
                        disabled={busy}
                        onPress={() => void handleFocusTerminal(seat.terminalId)}
                      >
                        定位终端
                      </Button>
                    ) : null}
                  </Row>

                  {seat.error ? (
                    <Text tone="danger" size="xs">
                      启动失败：{seat.error}
                    </Text>
                  ) : seat.outputDigest ? (
                    <Collapsible title="查看已捕获终端输出" defaultOpen={false}>
                      <CodeView
                        code={seat.outputDigest}
                        wrap
                        maxHeight="sm"
                        label={`${seat.label} 输出摘要`}
                      />
                    </Collapsible>
                  ) : (
                    <Text muted size="xs">
                      正在运行或等待输出；点击“采集输出”可主动读取终端内容。
                    </Text>
                  )}
                </Stack>
              </Box>
            ))}

            {run.synthesizerTerminalId ? (
              <Box border="accent" padding="sm" radius="md">
                <Stack gap="xs">
                  <Row justify="between" align="center">
                    <Row gap="xs" align="center" wrap>
                      <Text weight="semibold" size="sm">
                        终审合成：
                        {formatBrandAndModel(
                          run.synthesizerAgent ?? settings.synthesizerAgent,
                          run.synthesizerModel,
                          run.synthesizerEffort,
                        )}
                      </Text>
                      <Badge tone={statusTone(run.synthesizerState ?? 'working')}>
                        {run.synthesizerState ?? 'working'}
                      </Badge>
                    </Row>
                    <Button
                      variant="outline"
                      size="xs"
                      icon="terminal"
                      disabled={busy}
                      onPress={() =>
                        void handleFocusTerminal(run.synthesizerTerminalId as string)
                      }
                    >
                      打开合成窗口
                    </Button>
                  </Row>
                  {run.synthesizerOutput ? (
                    <Collapsible title="查看合成报告输出" defaultOpen>
                      <CodeView
                        code={run.synthesizerOutput}
                        wrap
                        maxHeight="md"
                        label="Council Synthesis Output"
                      />
                    </Collapsible>
                  ) : null}
                </Stack>
              </Box>
            ) : null}

            <Row gap="xs" wrap>
              <Button
                variant="outline"
                size="sm"
                icon="refresh"
                disabled={busy}
                onPress={() => void handleCollectCouncil()}
              >
                采集输出
              </Button>
              <Button
                tone="accent"
                size="sm"
                icon="zap"
                disabled={busy}
                onPress={() => void handleSynthesize()}
              >
                汇总并合成裁决
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onPress={() => void handleClearCouncil()}
              >
                清除记录
              </Button>
            </Row>

            <Separator />
            <Box border padding="sm" radius="md" background="muted">
              <Stack gap="xs">
                <Text weight="semibold" size="xs">
                  联动办公室 Bot：转交本次会诊结论
                </Text>
                <Select
                  label="会诊转交目标 Bot"
                  value={read(botTargetAtom)}
                  options={buildBotTargetOptions(
                    snapshot,
                    settings.officeMode,
                    read(botTargetAtom),
                  )}
                  disabled={busy}
                  onChange={(value) => set(botTargetAtom, value)}
                />
                <Row gap="xs">
                  <Button
                    variant="outline"
                    size="xs"
                    icon="bot"
                    disabled={busy}
                    onPress={() => void handleHandoffCouncilToBot()}
                  >
                    转交给该 Bot 跟进 (Handoff)
                  </Button>
                </Row>
              </Stack>
            </Box>
          </Stack>
        </Card>
      ) : null}

      {snapshot.recentDispatches.length > 0 ? (
        <Card title="最近单兵派发记录">
          <List label="最近派发">
            {snapshot.recentDispatches.map((item) => (
              <ListItem
                key={item.id}
                title={`${SLIM_ROLE_META[item.role].title} · ${brandLabel(item.agent)}`}
                description={item.taskSummary}
                icon="agent"
              >
                <Row gap="xs" align="center">
                  {item.model ? (
                    <Badge tone="neutral">
                      {item.effort ? `${item.model} (${item.effort})` : item.model}
                    </Badge>
                  ) : null}
                  {item.workflowId && item.workflowId !== 'standard' ? (
                    <Badge tone="neutral">
                      {WORKFLOW_TEMPLATES[item.workflowId]?.shortLabel ?? item.workflowId}
                    </Badge>
                  ) : null}
                  <Badge tone={statusTone(item.state)}>{item.state}</Badge>
                  {item.terminalId ? (
                    <Button
                      variant="ghost"
                      size="xs"
                      icon="terminal"
                      onPress={() => void handleFocusTerminal(item.terminalId)}
                    >
                      查看
                    </Button>
                  ) : null}
                </Row>
              </ListItem>
            ))}
          </List>
        </Card>
      ) : null}
    </Stack>
  )
}

function renderInterviewTab(
  snapshot: SlimSnapshot,
  settings: SlimSettings,
  busy: boolean,
) {
  const interview = snapshot.interview
  const answers = read(interviewAnswersAtom)
  const extraNote = read(interviewExtraNoteAtom)
  const idea = read(interviewIdeaAtom)
  const agent = read(interviewAgentAtom)
  const interviewModel = read(interviewModelAtom)
  const interviewEffort = read(interviewEffortAtom)
  const catalogs = snapshot.modelCatalogs ?? DEFAULT_MODEL_CATALOGS

  return (
    <Stack gap="md">
      <Card
        title="/interview 需求澄清向导"
        description="移植自 oh-my-opencode-slim：先通过结构化多轮访谈澄清高风险边界并输出 11 节 Spec，再转交实现或会诊"
      >
        {!interview ? (
          <Stack gap="sm">
            <Select
              label="访谈引导模型"
              value={agent}
              options={BRAND_OPTIONS}
              disabled={busy}
              onChange={(value) => {
                set(interviewAgentAtom, value as AgentBrand)
                set(interviewModelAtom, '')
                set(interviewEffortAtom, '')
              }}
            />
            <Select
              label="访谈具体模型"
              value={toSelectValue(interviewModel)}
              options={buildModelOptions(catalogs, agent, interviewModel)}
              disabled={busy}
              onChange={(value) => {
                const nextModel = fromSelectValue(value)
                set(interviewModelAtom, nextModel)
                if (!nextModel) {
                  set(interviewEffortAtom, '')
                  return
                }
                const entry = findCatalogEntry(catalogs, agent, nextModel)
                const curEffort = read(interviewEffortAtom)
                if (
                  entry &&
                  curEffort &&
                  !entry.efforts.some((e) => e.value === curEffort)
                ) {
                  set(interviewEffortAtom, '')
                }
              }}
            />
            {interviewModel.trim() ? (
              <Select
                label="访谈推理深度 (Effort)"
                value={toSelectValue(interviewEffort)}
                options={buildEffortOptions(
                  catalogs,
                  agent,
                  interviewModel,
                  interviewEffort,
                )}
                disabled={busy}
                onChange={(value) => set(interviewEffortAtom, fromSelectValue(value))}
              />
            ) : null}
            <Textarea
              label="初步需求 / 科研思路"
              placeholder="例如：我想在项目中新增一套带失败重放的异步任务调度系统，或梳理论文实验部分的消融实验方案..."
              rows={4}
              value={idea}
              disabled={busy || !snapshot.workspace}
              onChange={(value) => set(interviewIdeaAtom, value)}
              onSubmit={() => void handleStartInterview()}
            />
            <Button
              tone="accent"
              icon="play"
              disabled={busy || !snapshot.workspace}
              onPress={() => void handleStartInterview()}
            >
              开始多轮需求访谈
            </Button>
          </Stack>
        ) : (
          <Stack gap="sm">
            <Row justify="between" align="center" wrap>
              <Row gap="xs" align="center">
                <Text weight="semibold" size="sm">
                  {interview.title} · 第 {interview.round} 轮
                </Text>
                <Badge tone={statusTone(interview.status)}>
                  {interview.status}
                </Badge>
                <Badge tone="neutral">
                  {formatBrandAndModel(
                    interview.interviewerAgent,
                    interview.interviewerModel,
                    interview.interviewerEffort,
                  )}
                </Badge>
              </Row>
              <Row gap="xs">
                {interview.terminalId ? (
                  <Button
                    variant="outline"
                    size="xs"
                    icon="terminal"
                    disabled={busy}
                    onPress={() => void handleFocusTerminal(interview.terminalId)}
                  >
                    定位终端
                  </Button>
                ) : null}
                <Button
                  variant="outline"
                  size="xs"
                  icon="refresh"
                  disabled={busy}
                  onPress={() => void handleCollectInterview()}
                >
                  采集提问
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  disabled={busy}
                  onPress={() => void handleClearInterview()}
                >
                  结束访谈
                </Button>
              </Row>
            </Row>

            {interview.questions.length > 0 ? (
              <Stack gap="sm">
                <Separator />
                {interview.questions.map((q, idx) => {
                  const selectedVal = answers[q.id] ?? q.suggested ?? ''
                  return (
                    <Box key={q.id} border padding="sm" radius="md" background="muted">
                      <Stack gap="xs">
                        <Text weight="semibold" size="sm">
                          {idx + 1}. {q.question}
                        </Text>
                        {q.options.length > 0 ? (
                          <RadioGroup
                            label={`选项 (${q.id})`}
                            labelHidden
                            value={selectedVal}
                            options={q.options.map((opt) => ({
                              value: opt,
                              label: opt === q.suggested ? `${opt} (推荐)` : opt,
                            }))}
                            disabled={busy}
                            onChange={(val) => setInterviewAnswer(q.id, val)}
                          />
                        ) : null}
                        <Input
                          label={`回答 / 自定义补充 (${q.id})`}
                          value={answers[q.id] ?? ''}
                          placeholder={
                            q.options.length > 0
                              ? '如需自定义回答，可在此直接输入覆盖选项...'
                              : '请输入你的决定...'
                          }
                          disabled={busy}
                          onChange={(val) => setInterviewAnswer(q.id, val)}
                        />
                      </Stack>
                    </Box>
                  )
                })}
                <Input
                  label="补充说明 / 额外约束（可选）"
                  value={extraNote}
                  placeholder="补充范围限制、性能目标或不做的事项..."
                  disabled={busy}
                  onChange={(val) => set(interviewExtraNoteAtom, val)}
                />
                <Button
                  tone="accent"
                  icon="check"
                  disabled={busy}
                  onPress={() => void handleSubmitInterviewAnswers()}
                >
                  提交回答并更新 Spec
                </Button>
              </Stack>
            ) : (
              <Text muted size="xs">
                {interview.status === 'completed'
                  ? '需求访谈已完成！你可以直接查看下方 Spec，并选择送去 Council 会诊或按 Deepwork 模式实现。'
                  : '正在等待模型输出 <interview_state> 提问块；完成后可点击“采集提问”同步到此处。'}
              </Text>
            )}

            {interview.specMarkdown ? (
              <Collapsible
                title="查看当前 11 节 Specification 规范"
                defaultOpen={interview.status === 'completed'}
              >
                <Markdown content={interview.specMarkdown} />
              </Collapsible>
            ) : interview.rawDigest ? (
              <Collapsible title="查看终端原始输出摘要" defaultOpen={false}>
                <CodeView
                  code={interview.rawDigest}
                  wrap
                  maxHeight="sm"
                  label="Interview Terminal Output"
                />
              </Collapsible>
            ) : null}

            <Separator />
            <Row gap="xs" wrap>
              <Button
                variant="outline"
                size="sm"
                icon="zap"
                disabled={busy}
                onPress={() => void handleImplementInterview('council')}
              >
                送去 Council 审查
              </Button>
              <Button
                tone="accent"
                size="sm"
                icon="branch"
                disabled={busy}
                onPress={() => void handleImplementInterview('deepwork')}
              >
                按 Deepwork 模式实现
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon="play"
                disabled={busy}
                onPress={() => void handleImplementInterview('fixer')}
              >
                直接派发 Fixer
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon="download"
                disabled={busy}
                onPress={() => void handleExportInterviewSpec(interview)}
              >
                导出 Spec (.md)
              </Button>
            </Row>

            <Box border padding="sm" radius="md" background="muted">
              <Stack gap="xs">
                <Text weight="semibold" size="xs">
                  联动办公室 Bot：将定稿 Spec 交给常驻员工推进
                </Text>
                <Select
                  label="Spec 转交目标 Bot"
                  value={read(botTargetAtom)}
                  options={buildBotTargetOptions(
                    snapshot,
                    settings.officeMode,
                    read(botTargetAtom),
                  )}
                  disabled={busy}
                  onChange={(value) => set(botTargetAtom, value)}
                />
                <Row gap="xs">
                  <Button
                    variant="outline"
                    size="xs"
                    icon="bot"
                    disabled={busy}
                    onPress={() => void handleHandoffInterviewToBot()}
                  >
                    将 Spec 转交给该 Bot (Handoff)
                  </Button>
                </Row>
              </Stack>
            </Box>
          </Stack>
        )}
      </Card>
    </Stack>
  )
}

function renderOfficeTab(
  snapshot: SlimSnapshot,
  settings: SlimSettings,
  busy: boolean,
) {
  const officeMode = settings.officeMode
  const officeDef = OFFICE_MODES[officeMode] ?? OFFICE_MODES['cv-robotics']
  const botTarget = read(botTargetAtom)
  const mailType = read(botMailTypeAtom)
  const subject = read(botSubjectAtom)
  const body = read(botBodyAtom)
  const newChat = read(botNewChatAtom)
  const bindings = read(roleBotBindingsAtom)
  const reviewCharter = buildReviewCharterTemplate(officeMode)
  const sharedMemory =
    officeMode === 'dev'
      ? { fileName: 'PROJECT_STATE.md', content: buildDevProjectStateTemplate() }
      : buildSharedMemoryTemplate(officeMode)
  const devRunbook = officeMode === 'dev' ? buildDevRunbookTemplate() : null
  const activePlaybooks =
    officeMode === 'dev' ? DEV_OFFICE_PLAYBOOKS : OFFICE_PLAYBOOKS

  return (
    <Stack gap="md">
      <Card
        title="Bot 办公室编制与专精框架"
        description={officeDef.description}
      >
        <Stack gap="sm">
          <Select
            label="办公室模式"
            value={officeMode}
            options={OFFICE_MODE_OPTIONS}
            disabled={busy}
            onChange={(value) => {
              const nextMode: OfficeModeId =
                value === 'research' || value === 'cv-robotics' || value === 'dev'
                  ? value
                  : 'dev'
              const firstRole = OFFICE_MODES[nextMode].roles[0]
              if (firstRole) {
                set(
                  botTargetAtom,
                  resolveRoleLocalTarget(firstRole, snapshot, bindings),
                )
              }
              void handleSettingChange('officeMode', nextMode)
            }}
          />
          <Callout tone="accent" title="推荐协作链路" icon="bot">
            {officeDef.workflowSummary}
          </Callout>

          {officeDef.roles.map((role) => {
            const boundBot = resolveRoleLocalTarget(role, snapshot, bindings)
            const targetOptions = buildBotTargetOptions(
              snapshot,
              officeMode,
              boundBot,
            )
            return (
              <Box
                key={`${officeMode}-${role.botName}`}
                border
                padding="sm"
                radius="md"
                background="muted"
              >
                <Stack gap="xs">
                  <Row justify="between" align="center" wrap>
                    <Row gap="xs" align="center" wrap>
                      <Text weight="semibold" size="sm">
                        {role.title}
                      </Text>
                      <Badge tone="accent">{`bot:${boundBot}`}</Badge>
                    </Row>
                    <Badge tone="neutral">{role.recommendedModelHint}</Badge>
                  </Row>
                  <Text muted size="xs">
                    职责：{role.responsibilities}
                  </Text>
                  <Text muted size="xs">
                    协作关系：{role.communicatesWith}
                  </Text>
                  {(role.customSkills && role.customSkills.length > 0) ||
                  (role.natureSkills && role.natureSkills.length > 0) ? (
                    <Row gap="xs" wrap>
                      {role.customSkills?.map((skill) => (
                        <Badge key={skill.name} tone="success">
                          {skill.name}
                        </Badge>
                      ))}
                      {role.natureSkills && role.natureSkills.length > 0 ? (
                        <Badge tone="neutral">
                          {`+${role.natureSkills.length} nature-* 技能`}
                        </Badge>
                      ) : null}
                    </Row>
                  ) : null}
                  <Select
                    label="映射到本机 Bot（一键部署目标）"
                    value={boundBot}
                    options={targetOptions}
                    disabled={busy}
                    onChange={(value) => setRoleBotBinding(role.botName, value)}
                  />
                  <Row gap="xs" wrap>
                    <Button
                      tone="accent"
                      size="xs"
                      icon="zap"
                      disabled={busy}
                      onPress={() =>
                        void handleProvisionBotRole(officeMode, role, boundBot)
                      }
                    >
                      一键部署技能 &amp; SOUL.md
                    </Button>
                    <Button
                      variant="outline"
                      size="xs"
                      icon="download"
                      disabled={busy}
                      onPress={() => void handleExportRoleSoul(officeMode, role)}
                    >
                      导出 SOUL.md
                    </Button>
                    {role.attachSlimTools ? (
                      <Button
                        variant="outline"
                        size="xs"
                        icon="plug"
                        disabled={busy}
                        onPress={() => void handleAttachSlimToolsToBot(boundBot)}
                      >
                        挂载 slim_tools MCP
                      </Button>
                    ) : null}
                  </Row>
                  <Collapsible
                    title={`查看 ${role.botName} 的 SOUL.md 与专精技能`}
                    defaultOpen={false}
                  >
                    <Stack gap="xs">
                      <CodeView
                        code={role.soulMarkdown}
                        wrap
                        maxHeight="sm"
                        label={`${role.botName}/SOUL.md`}
                      />
                      {role.customSkills?.map((skill) => (
                        <CodeView
                          key={skill.name}
                          code={skill.markdown}
                          wrap
                          maxHeight="sm"
                          label={`.agents/skills/${skill.name}/SKILL.md`}
                        />
                      ))}
                    </Stack>
                  </Collapsible>
                </Stack>
              </Box>
            )
          })}
        </Stack>
      </Card>

      <Card
        title={
          officeMode === 'dev'
            ? '项目治理、共享记忆与运行手册（REVIEW.md + PROJECT_STATE.md + RUNBOOK.md）'
            : '项目治理与共享记忆（REVIEW.md + 共享档案）'
        }
        description={
          officeMode === 'dev'
            ? '对标 Anthropic Verified Review + 可运行软件交付：只读防篡改 REVIEW.md（风险门禁 + P0/P1 安全与正确性红线）搭配 PROJECT_STATE.md（可运行校验矩阵）与 RUNBOOK.md（启动/冒烟/回滚手册）'
            : '对标 Anthropic Verified Review 架构：只读防篡改 REVIEW.md（低/中/高风险门禁 + P0/P1 红线 + 踩坑反哺）搭配单源共享记忆文件，避免多 Bot 记忆漂移'
        }
      >
        <Stack gap="sm">
          <Row gap="xs" wrap>
            <Button
              tone="accent"
              size="xs"
              icon="check"
              disabled={busy || !snapshot.workspace?.path}
              onPress={() => void handleInitGovernanceFiles(officeMode, false)}
            >
              {officeMode === 'dev'
                ? '一键写入 REVIEW.md + PROJECT_STATE.md + RUNBOOK.md'
                : `一键写入 REVIEW.md 与 ${sharedMemory.fileName}`}
            </Button>
            <Button
              variant="outline"
              size="xs"
              icon="download"
              disabled={busy}
              onPress={() =>
                void handleExportGovernanceFile('REVIEW.md', reviewCharter)
              }
            >
              导出 REVIEW.md
            </Button>
            <Button
              variant="outline"
              size="xs"
              icon="download"
              disabled={busy}
              onPress={() =>
                void handleExportGovernanceFile(
                  sharedMemory.fileName,
                  sharedMemory.content,
                )
              }
            >
              {`导出 ${sharedMemory.fileName}`}
            </Button>
            {devRunbook ? (
              <Button
                variant="outline"
                size="xs"
                icon="download"
                disabled={busy}
                onPress={() =>
                  void handleExportGovernanceFile('RUNBOOK.md', devRunbook)
                }
              >
                导出 RUNBOOK.md
              </Button>
            ) : null}
          </Row>
          <Text muted size="xs">
            安全写入策略：默认不覆盖已存在的治理或记忆文件；建议在各 Bot 的 MEMORY.md 仅保留指向 {sharedMemory.fileName} 的路径指针。
          </Text>
          <Collapsible title="预览当前模式 REVIEW.md 审校宪章" defaultOpen={false}>
            <CodeView
              code={reviewCharter}
              wrap
              maxHeight="sm"
              label="REVIEW.md"
            />
          </Collapsible>
          <Collapsible
            title={`预览 ${sharedMemory.fileName} 共享记忆模板`}
            defaultOpen={false}
          >
            <CodeView
              code={sharedMemory.content}
              wrap
              maxHeight="sm"
              label={sharedMemory.fileName}
            />
          </Collapsible>
          {devRunbook ? (
            <Collapsible title="预览 RUNBOOK.md 启动/验收/回滚手册" defaultOpen={false}>
              <CodeView
                code={devRunbook}
                wrap
                maxHeight="sm"
                label="RUNBOOK.md"
              />
            </Collapsible>
          ) : null}
        </Stack>
      </Card>

      <Card
        title="本机 Orca Bot 通讯录"
        description="通过 orca bot list / chats 同步你已创建的常驻 Bot 员工，支持一键查看会话或挂载 slim_tools"
      >
        <Stack gap="sm">
          <Row justify="between" align="center" wrap>
            <Text muted size="xs">
              已同步本机 Bot：{snapshot.bots.length} 个
            </Text>
            <Button
              variant="outline"
              size="xs"
              icon="refresh"
              disabled={busy}
              onPress={() => void handleRefreshBots()}
            >
              刷新 Bot 列表
            </Button>
          </Row>

          {snapshot.bots.length === 0 ? (
            <EmptyState
              title="尚未同步到本机 Orca Bot"
              description="先在 Orca 中创建对应工位 Bot（可导入上方 SOUL.md 模板），再点击“刷新 Bot 列表”即可在此管理。"
              icon="bot"
            />
          ) : (
            <Stack gap="xs">
              {snapshot.bots.map((bot) => {
                const chats = snapshot.botChats[bot.name] ?? []
                return (
                  <Box
                    key={bot.name}
                    border
                    padding="sm"
                    radius="md"
                    background="muted"
                  >
                    <Stack gap="xs">
                      <Row justify="between" align="center" wrap>
                        <Row gap="xs" align="center">
                          <Text weight="semibold" size="sm">
                            {bot.name}
                          </Text>
                          <Badge tone="neutral">{bot.address}</Badge>
                          {bot.agent ? (
                            <Badge tone="accent">{bot.agent}</Badge>
                          ) : null}
                        </Row>
                        <Row gap="xs">
                          <Button
                            variant="outline"
                            size="xs"
                            icon="refresh"
                            disabled={busy}
                            onPress={() => void handleLoadBotChats(bot.name)}
                          >
                            查看会话
                          </Button>
                          <Button
                            variant="ghost"
                            size="xs"
                            icon="plug"
                            disabled={busy}
                            onPress={() => void handleAttachSlimToolsToBot(bot.name)}
                          >
                            挂 slim_tools
                          </Button>
                        </Row>
                      </Row>
                      {bot.purpose ? (
                        <Text muted size="xs">
                          {bot.purpose}
                        </Text>
                      ) : null}
                      {chats.length > 0 ? (
                        <List label={`${bot.name} 最近会话`}>
                          {chats.slice(0, 5).map((chat) => (
                            <ListItem
                              key={chat.id}
                              title={chat.title}
                              description={chat.preview ?? chat.lastActivity ?? chat.id}
                              icon="bot"
                            >
                              <Button
                                variant="ghost"
                                size="xs"
                                icon="open-external"
                                disabled={busy}
                                onPress={() =>
                                  void handleOpenBotChat(bot.name, chat.id)
                                }
                              >
                                打开聊天
                              </Button>
                            </ListItem>
                          ))}
                        </List>
                      ) : null}
                    </Stack>
                  </Box>
                )
              })}
            </Stack>
          )}
        </Stack>
      </Card>

      <Card
        title="向办公室 Bot 派单 / 提问"
        description="底层调用 orca orchestration send --to &quot;bot:<name>&quot;，支持按当前模式一键填入软件或科研联动剧本"
      >
        <Stack gap="sm">
          <Box border padding="sm" radius="md" background="muted">
            <Stack gap="xs">
              <Text weight="semibold" size="xs">
                {officeMode === 'dev'
                  ? '一键填入软件运行联动剧本 (Dev & Ops Playbooks)'
                  : '一键填入科研联动剧本 (Research Playbooks)'}
              </Text>
              <Row gap="xs" wrap>
                {activePlaybooks.map((playbook) => (
                  <Button
                    key={playbook.id}
                    variant="outline"
                    size="xs"
                    icon="zap"
                    disabled={busy}
                    onPress={() =>
                      handleApplyPlaybook(playbook, snapshot, officeMode)
                    }
                  >
                    {playbook.title}
                  </Button>
                ))}
              </Row>
            </Stack>
          </Box>
          <Select
            label="目标办公室 Bot"
            value={botTarget}
            options={buildBotTargetOptions(snapshot, officeMode, botTarget)}
            disabled={busy}
            onChange={(value) => set(botTargetAtom, value)}
          />
          <RadioGroup
            label="消息类型"
            value={mailType}
            orientation="horizontal"
            disabled={busy}
            options={BOT_MAIL_TYPE_OPTIONS}
            onChange={(value) => set(botMailTypeAtom, value as BotMailType)}
          />
          <Switch
            label="为本次交接/提问开启独立新会话 (--chat new)"
            checked={newChat}
            disabled={busy}
            onChange={(checked) => set(botNewChatAtom, checked)}
          />
          <Input
            label="消息主题"
            value={subject}
            placeholder="例如：请调研支付模块鉴权链路 / 请审稿第 3 节消融实验"
            disabled={busy}
            onChange={(value) => set(botSubjectAtom, value)}
          />
          <Textarea
            label="派单内容 / 提问详情"
            rows={4}
            value={body}
            placeholder="说明任务目标、相关文件路径、期望输出格式与验收要求..."
            disabled={busy}
            onChange={(value) => set(botBodyAtom, value)}
            onSubmit={() => void handleSendToBot()}
          />
          <Row gap="xs">
            <Button
              tone="accent"
              icon="play"
              disabled={busy}
              onPress={() => void handleSendToBot()}
            >
              {`发送给 bot:${botTarget || '...'}`}
            </Button>
          </Row>
        </Stack>
      </Card>

      {snapshot.officeHistory.length > 0 ? (
        <Card title="最近办公室流转记录">
          <List label="办公室派单历史">
            {snapshot.officeHistory.map((item) => (
              <ListItem
                key={item.id}
                title={`bot:${item.toBot} · ${item.subject}`}
                description={item.error ? `失败：${item.error}` : item.bodyPreview}
                icon="bot"
              >
                <Row gap="xs" align="center">
                  <Badge tone="neutral">{item.type}</Badge>
                  <Badge tone={item.status === 'sent' ? 'success' : 'danger'}>
                    {item.status}
                  </Badge>
                </Row>
              </ListItem>
            ))}
          </List>
        </Card>
      ) : null}
    </Stack>
  )
}

function renderModelAndEffortControls(params: {
  labelPrefix: string
  draftKey: string
  brand: AgentBrand
  model: string
  effort: string
  modelKey: keyof SlimSettings
  effortKey: keyof SlimSettings
  catalogs: ModelCatalogMap
  busy: boolean
}) {
  const {
    labelPrefix,
    draftKey,
    brand,
    model,
    effort,
    modelKey,
    effortKey,
    catalogs,
    busy,
  } = params
  const drafts = read(customModelDraftsAtom)
  const catalogList = catalogs[brand] ?? DEFAULT_MODEL_CATALOGS[brand]
  const isCustomModel =
    model.trim() !== '' && !catalogList.some((entry) => entry.id === model.trim())
  const draftValue = drafts[draftKey] ?? model

  return (
    <Stack gap="xs">
      <Select
        label={`${labelPrefix} 模型`}
        value={toSelectValue(model)}
        options={buildModelOptions(catalogs, brand, model)}
        disabled={busy}
        onChange={(value) => {
          const nextModel = fromSelectValue(value)
          const updates: { key: keyof SlimSettings; value: string }[] = [
            { key: modelKey, value: nextModel },
          ]
          if (!nextModel) {
            updates.push({ key: effortKey, value: '' })
          } else {
            const entry = findCatalogEntry(catalogs, brand, nextModel)
            if (
              entry &&
              effort &&
              !entry.efforts.some((opt) => opt.value === effort)
            ) {
              updates.push({ key: effortKey, value: '' })
            }
          }
          setCustomModelDraft(draftKey, nextModel)
          void handleBatchSettingChange(updates)
        }}
      />

      {model.trim() !== '' ? (
        <Select
          label={`${labelPrefix} 推理深度`}
          value={toSelectValue(effort)}
          options={buildEffortOptions(catalogs, brand, model, effort)}
          disabled={busy}
          onChange={(value) =>
            void handleSettingChange(effortKey, fromSelectValue(value))
          }
        />
      ) : null}

      <Collapsible
        title="手动指定其他模型 ID"
        defaultOpen={isCustomModel}
      >
        <Stack gap="xs">
          <Input
            label={`${labelPrefix} 自定义模型 ID`}
            value={draftValue}
            placeholder="例如 gpt-6.2-astra 或 gemini-4-hydrogen（留空回退默认）"
            disabled={busy}
            onChange={(value) => setCustomModelDraft(draftKey, value)}
            onSubmit={() => {
              const trimmed = draftValue.trim()
              const updates: { key: keyof SlimSettings; value: string }[] = [
                { key: modelKey, value: trimmed },
              ]
              if (!trimmed) {
                updates.push({ key: effortKey, value: '' })
              }
              void handleBatchSettingChange(
                updates,
                trimmed
                  ? `已为 ${labelPrefix} 指定模型 ${trimmed}`
                  : `已恢复 ${labelPrefix} 为默认模型`,
              )
            }}
          />
          <Row gap="xs">
            <Button
              variant="outline"
              size="xs"
              disabled={busy}
              onPress={() => {
                const trimmed = draftValue.trim()
                const updates: { key: keyof SlimSettings; value: string }[] = [
                  { key: modelKey, value: trimmed },
                ]
                if (!trimmed) {
                  updates.push({ key: effortKey, value: '' })
                }
                void handleBatchSettingChange(
                  updates,
                  trimmed
                    ? `已为 ${labelPrefix} 指定模型 ${trimmed}`
                    : `已恢复 ${labelPrefix} 为默认模型`,
                )
              }}
            >
              应用自定义模型 ID
            </Button>
          </Row>
        </Stack>
      </Collapsible>
    </Stack>
  )
}

function renderTeamTab(
  snapshot: SlimSnapshot,
  settings: SlimSettings,
  busy: boolean,
) {
  const catalogs = snapshot.modelCatalogs ?? DEFAULT_MODEL_CATALOGS

  return (
    <Stack gap="md">
      <Card
        title="角色、订阅与精确模型映射"
        description="为每个 Slim 专家角色独立指定 Codex / Antigravity 订阅、具体模型 ID（如 gpt-6.2-sol / gpt-6.2-astra / gemini-4-hydrogen）与推理深度"
      >
        <Stack gap="sm">
          <Row justify="between" align="center" wrap>
            <Text muted size="xs">
              已缓存模型：Codex {catalogs.codex.length} 个 · Antigravity{' '}
              {catalogs.antigravity.length} 个
            </Text>
            <Button
              variant="outline"
              size="xs"
              icon="refresh"
              disabled={busy}
              onPress={() => void handleRefreshModels()}
            >
              刷新可用模型列表
            </Button>
          </Row>

          {ROLE_CONFIG_ITEMS.map((item) => {
            const brand = settings[item.agentKey]
            const model = settings[item.modelKey]
            const effort = settings[item.effortKey]

            return (
              <Box
                key={item.key}
                border
                padding="sm"
                radius="md"
                background="muted"
              >
                <Stack gap="xs">
                  <Row justify="between" align="center" wrap>
                    <Text weight="semibold" size="sm">
                      {item.title}
                    </Text>
                    <Badge tone="accent">
                      {formatBrandAndModel(brand, model, effort)}
                    </Badge>
                  </Row>
                  <Text muted size="xs">
                    {item.subtitle}
                  </Text>
                  <Select
                    label={`${item.title} 订阅`}
                    value={brand}
                    options={BRAND_OPTIONS}
                    disabled={busy}
                    onChange={(value) => {
                      const nextBrand = value as AgentBrand
                      setCustomModelDraft(item.key, '')
                      void handleBatchSettingChange([
                        { key: item.agentKey, value: nextBrand },
                        { key: item.modelKey, value: '' },
                        { key: item.effortKey, value: '' },
                      ])
                    }}
                  />
                  {renderModelAndEffortControls({
                    labelPrefix: item.title,
                    draftKey: item.key,
                    brand,
                    model,
                    effort,
                    modelKey: item.modelKey,
                    effortKey: item.effortKey,
                    catalogs,
                    busy,
                  })}
                </Stack>
              </Box>
            )
          })}
        </Stack>
      </Card>

      <Card
        title="Council 双模型席位配置"
        description="分别设置并行会诊时 Codex 与 Antigravity 席位使用的具体模型与推理深度"
      >
        <Stack gap="sm">
          <Box border padding="sm" radius="md" background="muted">
            <Stack gap="xs">
              <Row justify="between" align="center" wrap>
                <Text weight="semibold" size="sm">
                  Codex (GPT) 席位
                </Text>
                <Badge tone="accent">
                  {formatBrandAndModel(
                    'codex',
                    settings.councilCodexModel,
                    settings.councilCodexEffort,
                  )}
                </Badge>
              </Row>
              {renderModelAndEffortControls({
                labelPrefix: 'Council Codex 席位',
                draftKey: 'councilCodex',
                brand: 'codex',
                model: settings.councilCodexModel,
                effort: settings.councilCodexEffort,
                modelKey: 'councilCodexModel',
                effortKey: 'councilCodexEffort',
                catalogs,
                busy,
              })}
            </Stack>
          </Box>

          <Box border padding="sm" radius="md" background="muted">
            <Stack gap="xs">
              <Row justify="between" align="center" wrap>
                <Text weight="semibold" size="sm">
                  Antigravity (Gemini) 席位
                </Text>
                <Badge tone="accent">
                  {formatBrandAndModel(
                    'antigravity',
                    settings.councilAntigravityModel,
                    settings.councilAntigravityEffort,
                  )}
                </Badge>
              </Row>
              {renderModelAndEffortControls({
                labelPrefix: 'Council Antigravity 席位',
                draftKey: 'councilAntigravity',
                brand: 'antigravity',
                model: settings.councilAntigravityModel,
                effort: settings.councilAntigravityEffort,
                modelKey: 'councilAntigravityModel',
                effortKey: 'councilAntigravityEffort',
                catalogs,
                busy,
              })}
            </Stack>
          </Box>
        </Stack>
      </Card>

      <Card title="当前工作区活跃智能体">
        {snapshot.agents.length === 0 ? (
          <EmptyState
            title="暂无运行中的智能体"
            description="在上方或 Orca 主界面启动 Codex / Antigravity 后会在此同步状态。"
            icon="agent"
          />
        ) : (
          <List label="活跃智能体">
            {snapshot.agents.map((agent, idx) => (
              <ListItem
                key={agent.terminalId ?? `agent-${idx}`}
                title={agent.title ?? agent.agent ?? 'Agent'}
                description={agent.taskTitle ?? agent.agent ?? 'Running'}
                icon="terminal"
              >
                <Row gap="xs" align="center">
                  <Badge tone={statusTone(agent.state)}>{agent.state}</Badge>
                  <Text muted size="xs">
                    <RelativeTime at={agent.stateStartedAt} format="short" />
                  </Text>
                  {agent.terminalId ? (
                    <Button
                      variant="ghost"
                      size="xs"
                      onPress={() =>
                        void handleFocusTerminal(agent.terminalId as string)
                      }
                    >
                      定位
                    </Button>
                  ) : null}
                </Row>
              </ListItem>
            ))}
          </List>
        )}
      </Card>
    </Stack>
  )
}

function renderRulesTab(
  snapshot: SlimSnapshot,
  settings: SlimSettings,
  busy: boolean,
) {
  return (
    <Stack gap="md">
      <Card
        title="Orca 生命周期钩子 (Hooks)"
        description="移植自 oh-my-opencode-slim 的智能提示注入与沙盒策略"
      >
        <Stack gap="sm">
          <Switch
            label="自动注入 Council 多模型会诊指引 (agent.prompt.before)"
            checked={settings.autoInjectCouncilHint}
            disabled={busy}
            onChange={(checked) =>
              void handleSettingChange('autoInjectCouncilHint', checked)
            }
          />
          <Text muted size="xs">
            当指令包含“圆桌 / 共识 / 多模型 / @council / consensus”等触发词时，自动附加双订阅派发指南（忽略代码块与斜杠命令）。
          </Text>

          <Separator />

          <Switch
            label="自动注入 Slim 验收提醒 (Phase Reminder)"
            checked={settings.autoInjectPhaseReminder}
            disabled={busy}
            onChange={(checked) =>
              void handleSettingChange('autoInjectPhaseReminder', checked)
            }
          />
          <Text muted size="xs">
            提醒 Agent 优先直接验证、合并所有修改后再执行最终校验。
          </Text>

          <Separator />

          <Switch
            label="Council 会诊优先使用独立 Git Worktree"
            checked={settings.councilUseWorktrees}
            disabled={busy}
            onChange={(checked) =>
              void handleSettingChange('councilUseWorktrees', checked)
            }
          />
          <Text muted size="xs">
            在 Git 仓库中为 Codex 和 Antigravity 分别拉出隔离工作树；普通文件夹项目会自动降级为同目录并行启动。
          </Text>
        </Stack>
      </Card>

      <Card
        title="内置 MCP 工具服务 (slim_tools)"
        description="插件已向 Codex 与 Antigravity 自动注册本地 MCP Server，可在 Settings → MCP servers 中管理"
      >
        <KeyValue
          label="MCP Tools"
          items={[
            { label: '服务名称', value: 'slim_tools', code: true },
            { label: 'smartfetch', value: '网页抓取清洗转 Markdown / llms.txt 探测' },
            { label: 'slim_codemap_scan', value: '仓库目录结构与代码行数快速扫描' },
          ]}
        />
      </Card>

      <Card title="当前宿主上下文">
        {snapshot.workspace ? (
          <KeyValue
            label="Workspace Context"
            items={[
              { label: '名称', value: snapshot.workspace.displayName },
              { label: '分支', value: snapshot.workspace.branch || '(无)', code: true },
              { label: '类型', value: snapshot.workspace.kind },
              { label: 'ID', value: snapshot.workspace.workspaceId, code: true },
            ]}
          />
        ) : (
          <Text muted size="xs">
            未检测到聚焦工作区。
          </Text>
        )}
      </Card>
    </Stack>
  )
}

export default function Panel() {
  const snapshot = read(snapshotAtom)
  const loading = read(loadingAtom)
  const busy = read(busyAtom)
  const error = read(errorAtom)
  const notice = read(noticeAtom)
  const activeTab = read(activeTabAtom)

  const settings = snapshot?.settings ?? DEFAULT_SLIM_SETTINGS
  const preset = SLIM_PRESETS[settings.activePreset]

  if (loading && !snapshot) {
    return (
      <Stack gap="md">
        <Row gap="xs" align="center">
          <Spinner label="正在加载 Oh My Slim" />
          <Text muted size="sm">
            正在初始化双订阅编排器...
          </Text>
        </Row>
      </Stack>
    )
  }

  const effectiveSnapshot: SlimSnapshot = snapshot ?? {
    settings,
    modelCatalogs: DEFAULT_MODEL_CATALOGS,
    workspace: null,
    agents: [],
    councilRun: null,
    recentDispatches: [],
    interview: null,
    bots: [],
    botChats: {},
    officeHistory: [],
  }

  return (
    <Stack gap="md">
      <Row justify="between" align="center" wrap>
        <Row gap="xs" align="center">
          <Heading level={2}>Oh My Slim</Heading>
          <Badge tone="accent">{preset.shortLabel}</Badge>
        </Row>
        <Button
          variant="ghost"
          size="xs"
          icon="refresh"
          disabled={busy}
          onPress={() => void refreshState()}
        >
          刷新
        </Button>
      </Row>

      {error ? (
        <Callout tone="danger" title="操作异常" icon="warning">
          {error}
        </Callout>
      ) : null}

      {notice ? (
        <Callout tone="success" title="提示" icon="check">
          {notice}
        </Callout>
      ) : null}

      <Tabs
        label="Slim Control Tabs"
        value={activeTab}
        onChange={(value) => set(activeTabAtom, value as TabId)}
      >
        <Tab value="dispatch" label="派发 & 会诊" icon="zap">
          {renderDispatchTab(effectiveSnapshot, settings, busy)}
        </Tab>
        <Tab value="interview" label="需求访谈" icon="book">
          {renderInterviewTab(effectiveSnapshot, settings, busy)}
        </Tab>
        <Tab value="office" label="Bot 办公室" icon="bot">
          {renderOfficeTab(effectiveSnapshot, settings, busy)}
        </Tab>
        <Tab value="team" label="双订阅分工" icon="layers">
          {renderTeamTab(effectiveSnapshot, settings, busy)}
        </Tab>
        <Tab value="rules" label="Hooks & 设置" icon="settings">
          {renderRulesTab(effectiveSnapshot, settings, busy)}
        </Tab>
      </Tabs>
    </Stack>
  )
}
