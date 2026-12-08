import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  buildReviewCharterTemplate,
  buildRosteredSoulMarkdown,
  buildSharedMemoryTemplate,
} from './office-framework'
import {
  buildDevProjectStateTemplate,
  buildDevRunbookTemplate,
} from './sw-office-framework'
import {
  type AgentBrand,
  type BotMailType,
  DEFAULT_MODEL_CATALOGS,
  type EffortOption,
  type ModelCatalogEntry,
  type ModelCatalogMap,
  type OfficeModeId,
  type OfficeRoleTemplate,
  type OrcaBotChatSummary,
  type OrcaBotSummary,
  sanitizeSlug,
  type WorkspaceSummary,
} from './slim-domain'

export type CliRunner = (
  args: readonly string[],
  timeoutMs?: number,
) => Promise<string>

interface NodeProcessLike {
  platform?: string
  env?: Record<string, string | undefined>
  argv?: string[]
  execArgv?: string[]
}

let customCliRunner: CliRunner | null = null
let customFsRoots: { botsRoot?: string; codexSkillsRoot?: string } | null = null

export function setCliRunnerForTests(runner: CliRunner | null): void {
  customCliRunner = runner
}

export function setProvisionPathsForTests(
  roots: { botsRoot?: string; codexSkillsRoot?: string } | null,
): void {
  customFsRoots = roots
}

export function hasCustomCliRunner(): boolean {
  return customCliRunner !== null
}

function getNodeProcess(): NodeProcessLike | undefined {
  return (globalThis as { process?: NodeProcessLike }).process
}

export function isTestRuntime(): boolean {
  const proc = getNodeProcess()
  if (!proc) return true
  const env = proc.env ?? {}
  if (
    env.NODE_TEST_CONTEXT ||
    env.VITEST ||
    env.JEST_WORKER_ID ||
    env.ORCA_PLUGIN_CHECK
  ) {
    return true
  }
  const execArgv = Array.isArray(proc.execArgv) ? proc.execArgv : []
  if (execArgv.some((arg) => arg === '--test' || arg.startsWith('--test='))) {
    return true
  }
  const argv = Array.isArray(proc.argv) ? proc.argv : []
  if (
    argv.some((arg) =>
      /[\\/](?:worker|panel|smartfetch-server)\.test\.[cm]?[jt]sx?$/i.test(arg),
    )
  ) {
    return true
  }
  return false
}

export function canUseCliBridge(): boolean {
  return customCliRunner !== null || !isTestRuntime()
}

export function resolveOrcaExe(): string {
  const proc = getNodeProcess()
  const env = proc?.env ?? {}
  const isWin = proc?.platform === 'win32'
  const candidates: string[] = []

  const envCmd = env.ORCA_CLI_COMMAND?.trim()
  if (envCmd) {
    if (isWin && /\.(cmd|bat)$/i.test(envCmd)) {
      const siblingExe = path.join(
        path.dirname(envCmd),
        `${path.basename(envCmd, path.extname(envCmd))}.exe`,
      )
      candidates.push(siblingExe)
    } else {
      candidates.push(envCmd)
    }
  }

  if (isWin && env.LOCALAPPDATA) {
    candidates.push(
      path.join(
        env.LOCALAPPDATA,
        'Programs',
        'orca',
        'resources',
        'bin',
        'orca.exe',
      ),
    )
  }

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        return candidate
      }
    } catch {
      // Ignore probe failures and keep checking fallbacks.
    }
  }

  return isWin ? 'orca.exe' : 'orca'
}

function parseJsonObjectFromStdout(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const direct = JSON.parse(trimmed) as unknown
    if (direct && typeof direct === 'object' && !Array.isArray(direct)) {
      return direct as Record<string, unknown>
    }
  } catch {
    // Fall through to scan trailing JSON object if CLI printed prefix noise.
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('{') && line.endsWith('}'))
  for (let i = lines.length - 1; i >= 0; i--) {
    try {
      const candidate = JSON.parse(lines[i]) as unknown
      if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
        return candidate as Record<string, unknown>
      }
    } catch {
      // Keep scanning earlier lines.
    }
  }
  return null
}

function extractCliErrorMessage(
  parsed: Record<string, unknown> | null,
  fallback: string,
): string {
  if (!parsed) return fallback
  const errField = parsed.error
  if (typeof errField === 'string' && errField.trim()) {
    return errField.trim()
  }
  if (errField && typeof errField === 'object') {
    const errObj = errField as Record<string, unknown>
    if (typeof errObj.message === 'string' && errObj.message.trim()) {
      return errObj.message.trim()
    }
  }
  if (typeof parsed.message === 'string' && parsed.message.trim()) {
    return parsed.message.trim()
  }
  return fallback
}

async function execCliCommand(
  args: readonly string[],
  timeoutMs = 20_000,
): Promise<Record<string, unknown>> {
  const rawStdout = customCliRunner
    ? await customCliRunner(args, timeoutMs)
    : await new Promise<string>((resolve, reject) => {
        execFile(
          resolveOrcaExe(),
          args,
          {
            shell: false,
            windowsHide: true,
            timeout: timeoutMs,
            maxBuffer: 4 * 1024 * 1024,
          },
          (error, stdout, stderr) => {
            const outText = typeof stdout === 'string' ? stdout : ''
            const errText = typeof stderr === 'string' ? stderr : ''
            if (error) {
              const parsedErr = parseJsonObjectFromStdout(outText)
              const detail = extractCliErrorMessage(
                parsedErr,
                errText.trim() || error.message,
              )
              reject(new Error(`orca ${args.slice(0, 2).join(' ')} failed: ${detail}`))
              return
            }
            resolve(outText)
          },
        )
      })

  const parsed = parseJsonObjectFromStdout(rawStdout)
  if (!parsed) {
    throw new Error(
      `orca ${args.slice(0, 2).join(' ')} returned invalid JSON output.`,
    )
  }
  if (parsed.ok === false) {
    throw new Error(
      extractCliErrorMessage(
        parsed,
        `orca ${args.slice(0, 2).join(' ')} returned ok=false`,
      ),
    )
  }
  if (
    parsed.result &&
    typeof parsed.result === 'object' &&
    !Array.isArray(parsed.result)
  ) {
    return parsed.result as Record<string, unknown>
  }
  return parsed
}

function normalizeEffortList(raw: unknown): EffortOption[] {
  if (!Array.isArray(raw)) return []
  const options: EffortOption[] = []
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      const value = item.trim()
      options.push({ value, label: value })
      continue
    }
    if (!item || typeof item !== 'object') continue
    const obj = item as Record<string, unknown>
    const value = typeof obj.value === 'string' ? obj.value.trim() : ''
    if (!value) continue
    const label =
      typeof obj.label === 'string' && obj.label.trim()
        ? obj.label.trim()
        : value
    options.push({ value, label })
  }
  return options
}

function normalizeModelCatalogList(
  raw: unknown,
  agent: AgentBrand,
): ModelCatalogEntry[] {
  if (!Array.isArray(raw)) return [...DEFAULT_MODEL_CATALOGS[agent]]
  const entries: ModelCatalogEntry[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const obj = item as Record<string, unknown>
    const id = typeof obj.id === 'string' ? obj.id.trim() : ''
    if (!id) continue
    const label =
      typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim() : id
    const description =
      typeof obj.description === 'string' && obj.description.trim()
        ? obj.description.trim()
        : undefined
    const efforts = normalizeEffortList(obj.efforts)
    const defaultEffort =
      typeof obj.defaultEffort === 'string' && obj.defaultEffort.trim()
        ? obj.defaultEffort.trim()
        : undefined
    entries.push({ id, label, description, efforts, defaultEffort })
  }
  return entries.length > 0 ? entries : [...DEFAULT_MODEL_CATALOGS[agent]]
}

export async function queryAgentModels(
  agent: AgentBrand,
): Promise<ModelCatalogEntry[]> {
  if (!canUseCliBridge()) {
    return [...DEFAULT_MODEL_CATALOGS[agent]]
  }
  const result = await execCliCommand(
    ['agent', 'models', '--agent', agent, '--json'],
    12_000,
  )
  return normalizeModelCatalogList(result.models, agent)
}

export async function queryAllModelCatalogs(): Promise<{
  catalogs: ModelCatalogMap
  errors: string[]
}> {
  const [codexRes, agyRes] = await Promise.allSettled([
    queryAgentModels('codex'),
    queryAgentModels('antigravity'),
  ])

  const errors: string[] = []
  const codex =
    codexRes.status === 'fulfilled'
      ? codexRes.value
      : (() => {
          errors.push(
            `codex: ${codexRes.reason instanceof Error ? codexRes.reason.message : String(codexRes.reason)}`,
          )
          return [...DEFAULT_MODEL_CATALOGS.codex]
        })()

  const antigravity =
    agyRes.status === 'fulfilled'
      ? agyRes.value
      : (() => {
          errors.push(
            `antigravity: ${agyRes.reason instanceof Error ? agyRes.reason.message : String(agyRes.reason)}`,
          )
          return [...DEFAULT_MODEL_CATALOGS.antigravity]
        })()

  if (errors.length === 2) {
    throw new Error(`无法读取 Orca 可用模型目录：${errors.join('；')}`)
  }

  return {
    catalogs: { codex, antigravity },
    errors,
  }
}

export function resolveWorktreeSelector(workspace: WorkspaceSummary): string {
  if (workspace.kind === 'folder') {
    return workspace.path
      ? `path:${workspace.path}`
      : `folder:${workspace.workspaceId}`
  }
  if (workspace.workspaceId.includes('::')) {
    return `id:${workspace.workspaceId}`
  }
  if (workspace.path) {
    return `path:${workspace.path}`
  }
  return `id:${workspace.workspaceId}`
}

function extractLaunchDetails(raw: Record<string, unknown>): {
  workspaceId?: string
  handle: string
} {
  const workspaceObj =
    raw.workspace && typeof raw.workspace === 'object'
      ? (raw.workspace as Record<string, unknown>)
      : null
  const workspaceId =
    (workspaceObj && typeof workspaceObj.id === 'string' && workspaceObj.id) ||
    (typeof raw.workspaceId === 'string' && raw.workspaceId) ||
    undefined

  const launchObj =
    raw.launch && typeof raw.launch === 'object'
      ? (raw.launch as Record<string, unknown>)
      : null
  const outcomeObj =
    launchObj?.outcome && typeof launchObj.outcome === 'object'
      ? (launchObj.outcome as Record<string, unknown>)
      : null

  const handle =
    (outcomeObj &&
      typeof outcomeObj.handle === 'string' &&
      outcomeObj.handle.trim()) ||
    (typeof raw.agentTerminalHandle === 'string' &&
      raw.agentTerminalHandle.trim()) ||
    (typeof raw.terminalId === 'string' && raw.terminalId.trim()) ||
    (typeof raw.handle === 'string' && raw.handle.trim()) ||
    ''

  if (!handle) {
    throw new Error('Orca CLI launch succeeded without returning a session handle.')
  }

  return { workspaceId, handle }
}

export async function createWorktreeWithModel(params: {
  projectId: string
  branchName: string
  agent: AgentBrand
  model?: string
  effort?: string
  prompt: string
}): Promise<{ workspaceId: string; terminalId: string }> {
  const args: string[] = [
    'worktree',
    'create',
    '--name',
    params.branchName,
    '--project',
    params.projectId,
    '--agent',
    params.agent,
    '--prompt',
    params.prompt,
  ]
  const cleanModel = params.model?.trim()
  const cleanEffort = params.effort?.trim()
  if (cleanModel) {
    args.push('--model', cleanModel)
    if (cleanEffort) {
      args.push('--effort', cleanEffort)
    }
  }
  args.push('--json')

  const result = await execCliCommand(args, 30_000)
  const details = extractLaunchDetails(result)
  if (!details.workspaceId) {
    throw new Error('orca worktree create did not return workspace.id.')
  }
  return {
    workspaceId: details.workspaceId,
    terminalId: details.handle,
  }
}

export async function launchAgentWithModel(params: {
  workspace: WorkspaceSummary
  agent: AgentBrand
  model?: string
  effort?: string
  prompt: string
}): Promise<{ workspaceId: string; terminalId: string }> {
  const args: string[] = [
    'agent',
    'launch',
    '--agent',
    params.agent,
    '--worktree',
    resolveWorktreeSelector(params.workspace),
    '--prompt',
    params.prompt,
  ]
  const cleanModel = params.model?.trim()
  const cleanEffort = params.effort?.trim()
  if (cleanModel) {
    args.push('--model', cleanModel)
    if (cleanEffort) {
      args.push('--effort', cleanEffort)
    }
  }
  args.push('--json')

  const result = await execCliCommand(args, 30_000)
  const details = extractLaunchDetails(result)
  return {
    workspaceId: details.workspaceId ?? params.workspace.workspaceId,
    terminalId: details.handle,
  }
}

function collectEntryLines(entry: unknown, lines: string[]): void {
  if (typeof entry === 'string') {
    lines.push(...entry.split(/\r?\n/))
    return
  }
  if (!entry || typeof entry !== 'object') return
  const obj = entry as Record<string, unknown>
  const rolePrefix =
    typeof obj.role === 'string' && obj.role.trim() ? `[${obj.role.trim()}] ` : ''
  const textCandidate =
    (typeof obj.text === 'string' && obj.text) ||
    (typeof obj.content === 'string' && obj.content) ||
    (typeof obj.message === 'string' && obj.message) ||
    ''
  if (textCandidate) {
    const parts = textCandidate.split(/\r?\n/)
    parts.forEach((line, idx) => {
      lines.push(idx === 0 && rolePrefix ? `${rolePrefix}${line}` : line)
    })
  }
  if (Array.isArray(obj.lines)) {
    for (const line of obj.lines) {
      if (typeof line === 'string') lines.push(line)
    }
  }
}

export async function readAgentTranscript(
  targetId: string,
  limit = 20,
): Promise<string[]> {
  if (!canUseCliBridge()) return []
  const clampedLimit = Math.max(1, Math.min(100, Math.floor(limit)))
  const result = await execCliCommand(
    ['agent', 'read', targetId, '--limit', String(clampedLimit), '--json'],
    15_000,
  )

  const lines: string[] = []
  if (Array.isArray(result.lines)) {
    for (const line of result.lines) {
      if (typeof line === 'string') lines.push(line)
    }
  }
  const collections = [
    result.entries,
    result.messages,
    result.items,
    result.turns,
  ]
  for (const col of collections) {
    if (Array.isArray(col)) {
      for (const entry of col) {
        collectEntryLines(entry, lines)
      }
    }
  }
  if (lines.length === 0 && typeof result.text === 'string') {
    lines.push(...result.text.split(/\r?\n/))
  }
  return lines
}

export async function sendAgentChatMessage(
  sessionId: string,
  text: string,
): Promise<boolean> {
  if (!canUseCliBridge()) return false
  await execCliCommand(['agent', 'send', sessionId, text, '--json'], 20_000)
  return true
}

function normalizeBotList(raw: unknown): OrcaBotSummary[] {
  const candidates = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? ((raw as Record<string, unknown>).bots ??
        (raw as Record<string, unknown>).items ??
        [])
      : []
  if (!Array.isArray(candidates)) return []
  const bots: OrcaBotSummary[] = []
  for (const item of candidates) {
    if (!item || typeof item !== 'object') continue
    const obj = item as Record<string, unknown>
    const name =
      (typeof obj.name === 'string' && obj.name.trim()) ||
      (typeof obj.id === 'string' && obj.id.trim()) ||
      ''
    if (!name) continue
    const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : undefined
    const purpose =
      (typeof obj.purpose === 'string' && obj.purpose.trim()) ||
      (typeof obj.description === 'string' && obj.description.trim()) ||
      (typeof obj.summary === 'string' && obj.summary.trim()) ||
      ''
    const address =
      (typeof obj.address === 'string' && obj.address.trim()) || `bot:${name}`
    const agent =
      typeof obj.agent === 'string' && obj.agent.trim() ? obj.agent.trim() : undefined
    bots.push({ name, id, purpose, address, agent })
  }
  return bots
}

export async function listOrcaBots(): Promise<OrcaBotSummary[]> {
  if (!canUseCliBridge()) return []
  const result = await execCliCommand(['bot', 'list', '--json'], 12_000)
  return normalizeBotList(result)
}

function normalizeBotChats(raw: unknown): OrcaBotChatSummary[] {
  const candidates = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? ((raw as Record<string, unknown>).chats ??
        (raw as Record<string, unknown>).items ??
        [])
      : []
  if (!Array.isArray(candidates)) return []
  const chats: OrcaBotChatSummary[] = []
  for (const item of candidates) {
    if (!item || typeof item !== 'object') continue
    const obj = item as Record<string, unknown>
    const id = typeof obj.id === 'string' ? obj.id.trim() : ''
    if (!id) continue
    const title =
      (typeof obj.title === 'string' && obj.title.trim()) ||
      (typeof obj.name === 'string' && obj.name.trim()) ||
      id
    const lastActivity =
      (typeof obj.lastActivity === 'string' && obj.lastActivity.trim()) ||
      (typeof obj.updatedAt === 'string' && obj.updatedAt.trim()) ||
      undefined
    const preview =
      (typeof obj.lastSaid === 'string' && obj.lastSaid.trim()) ||
      (typeof obj.lastAsked === 'string' && obj.lastAsked.trim()) ||
      (typeof obj.preview === 'string' && obj.preview.trim()) ||
      undefined
    chats.push({ id, title, lastActivity, preview })
  }
  return chats
}

export async function listBotChats(botName: string): Promise<OrcaBotChatSummary[]> {
  const cleanName = botName.trim().replace(/^bot:/, '')
  if (!cleanName || !canUseCliBridge()) return []
  const result = await execCliCommand(
    ['bot', 'chats', '--bot', cleanName, '--json'],
    12_000,
  )
  return normalizeBotChats(result)
}

export async function openBotChat(
  botName: string,
  chatId: string,
): Promise<boolean> {
  const cleanName = botName.trim().replace(/^bot:/, '')
  const cleanChat = chatId.trim()
  if (!cleanName || !cleanChat || !canUseCliBridge()) return false
  await execCliCommand(
    ['bot', 'chats', 'open', cleanChat, '--bot', cleanName, '--focus', '--json'],
    12_000,
  )
  return true
}

export async function sendBotMail(params: {
  toBot: string
  type: BotMailType
  subject: string
  body: string
  newChat?: boolean
}): Promise<void> {
  const cleanBot = params.toBot.trim().replace(/^bot:/, '')
  if (!cleanBot) {
    throw new Error('Target Bot name cannot be empty.')
  }
  if (!canUseCliBridge()) return
  const args: string[] = [
    'orchestration',
    'send',
    '--to',
    `bot:${cleanBot}`,
    '--type',
    params.type,
    '--subject',
    params.subject.trim() || 'Slim Office Handoff',
    '--body',
    params.body,
  ]
  if (params.newChat) {
    args.push('--chat', 'new')
  }
  args.push('--json')
  await execCliCommand(args, 20_000)
}

export function resolveSlimMcpServerCommand(): string {
  const currentDir = path.dirname(fileURLToPath(import.meta.url))
  const mcpPath = path.resolve(currentDir, '..', 'mcp', 'smartfetch-server.mjs')
  return `node ${mcpPath}`
}

export async function attachSlimToolsToBot(
  botName: string,
): Promise<{ attached: boolean; command: string }> {
  const cleanName = botName.trim().replace(/^bot:/, '')
  if (!cleanName) {
    throw new Error('Bot name cannot be empty.')
  }
  const command = resolveSlimMcpServerCommand()
  if (!canUseCliBridge()) {
    return { attached: true, command }
  }
  await execCliCommand(
    ['bot', 'tools', 'add', command, '--name', 'slim_tools', '--bot', cleanName, '--json'],
    15_000,
  )
  return { attached: true, command }
}

function getBotsRootDir(): string {
  return customFsRoots?.botsRoot ?? path.join(os.homedir(), '.orca', 'bots')
}

function getCodexSkillsRootDir(): string {
  return customFsRoots?.codexSkillsRoot ?? path.join(os.homedir(), '.codex', 'skills')
}

export function resolveLocalBotDir(
  botName: string,
  fallbackSlug?: string,
): string {
  const cleanName = botName.trim().replace(/^bot:/, '')
  const botsRoot = getBotsRootDir()

  if (fs.existsSync(botsRoot)) {
    try {
      const entries = fs.readdirSync(botsRoot, { withFileTypes: true })
      for (const entry of entries) {
        if (!entry.isDirectory()) continue
        const candidateDir = path.join(botsRoot, entry.name)
        const botJsonPath = path.join(candidateDir, 'bot.json')
        if (!fs.existsSync(botJsonPath)) continue
        try {
          const parsed = JSON.parse(
            fs.readFileSync(botJsonPath, 'utf8'),
          ) as Record<string, unknown>
          const jsonName =
            typeof parsed.name === 'string' ? parsed.name.trim() : ''
          const jsonId = typeof parsed.id === 'string' ? parsed.id.trim() : ''
          if (
            (jsonName && jsonName === cleanName) ||
            (jsonId && jsonId === cleanName)
          ) {
            return candidateDir
          }
        } catch {
          // Ignore unreadable bot.json entries.
        }
      }
    } catch {
      // Ignore directory listing failures.
    }

    const directDir = path.join(botsRoot, cleanName)
    if (fs.existsSync(directDir)) {
      return directDir
    }
  }

  return path.join(botsRoot, fallbackSlug ? sanitizeSlug(fallbackSlug) : sanitizeSlug(cleanName))
}

export async function provisionBotRoleFiles(params: {
  role: OfficeRoleTemplate
  targetBotName?: string
  bots: readonly OrcaBotSummary[]
  includeSoul?: boolean
  includeSkills?: boolean
  mountNatureSkills?: boolean
  attachSlimTools?: boolean
}): Promise<{
  botName: string
  botDir: string
  writtenFiles: string[]
  mountedNatureSkills: string[]
  attachedSlimTools: boolean
}> {
  const cleanBotName = (
    params.targetBotName?.trim() ||
    params.role.defaultLocalAlias ||
    params.role.botName
  ).replace(/^bot:/, '')
  if (!cleanBotName) {
    throw new Error('Target Bot name cannot be empty.')
  }

  const botDir = resolveLocalBotDir(cleanBotName, params.role.botName)
  fs.mkdirSync(botDir, { recursive: true })

  const writtenFiles: string[] = []
  const includeSkills = params.includeSkills ?? true
  const includeSoul = params.includeSoul ?? true
  const mountNature = params.mountNatureSkills ?? true

  if (includeSkills && params.role.customSkills && params.role.customSkills.length > 0) {
    for (const skill of params.role.customSkills) {
      const skillDir = path.join(botDir, '.agents', 'skills', skill.name)
      fs.mkdirSync(skillDir, { recursive: true })
      const skillPath = path.join(skillDir, 'SKILL.md')
      fs.writeFileSync(skillPath, skill.markdown, 'utf8')
      writtenFiles.push(skillPath)
    }
  }

  const mountedNatureSkills: string[] = []
  if (mountNature && params.role.natureSkills && params.role.natureSkills.length > 0) {
    const codexSkillsRoot = getCodexSkillsRootDir()
    if (fs.existsSync(codexSkillsRoot)) {
      for (const skillName of params.role.natureSkills) {
        const skillFile = path.join(codexSkillsRoot, skillName, 'SKILL.md')
        if (fs.existsSync(skillFile)) {
          mountedNatureSkills.push(skillName)
        }
      }
      if (mountedNatureSkills.length > 0) {
        const agentsDir = path.join(botDir, '.agents')
        fs.mkdirSync(agentsDir, { recursive: true })
        const skillsJsonPath = path.join(agentsDir, 'skills.json')
        const skillsConfig = {
          entries: [
            {
              path: '~/.codex/skills',
              include_only: mountedNatureSkills,
            },
          ],
        }
        fs.writeFileSync(
          skillsJsonPath,
          `${JSON.stringify(skillsConfig, null, 2)}\n`,
          'utf8',
        )
        writtenFiles.push(skillsJsonPath)
      }
    }
  }

  if (includeSoul) {
    const soulContent = buildRosteredSoulMarkdown(
      params.role,
      params.bots,
      cleanBotName,
    )
    const soulPath = path.join(botDir, 'SOUL.md')
    fs.writeFileSync(soulPath, soulContent, 'utf8')
    writtenFiles.push(soulPath)
  }

  let attachedSlimTools = false
  if (params.attachSlimTools ?? params.role.attachSlimTools) {
    try {
      const res = await attachSlimToolsToBot(cleanBotName)
      attachedSlimTools = res.attached
    } catch {
      attachedSlimTools = false
    }
  }

  return {
    botName: cleanBotName,
    botDir,
    writtenFiles,
    mountedNatureSkills,
    attachedSlimTools,
  }
}

export function initWorkspaceGovernanceFiles(params: {
  workspacePath: string
  modeId: OfficeModeId
  overwrite?: boolean
}): {
  targetDir: string
  written: string[]
  skipped: string[]
} {
  const targetDir = params.workspacePath.trim()
  if (!targetDir) {
    throw new Error('Workspace path is empty; please open a local workspace folder first.')
  }
  fs.mkdirSync(targetDir, { recursive: true })

  const overwrite = Boolean(params.overwrite)
  const written: string[] = []
  const skipped: string[] = []

  const reviewPath = path.join(targetDir, 'REVIEW.md')
  if (!overwrite && fs.existsSync(reviewPath)) {
    skipped.push(reviewPath)
  } else {
    fs.writeFileSync(reviewPath, buildReviewCharterTemplate(params.modeId), 'utf8')
    written.push(reviewPath)
  }

  const memorySpec =
    params.modeId === 'dev'
      ? { fileName: 'PROJECT_STATE.md', content: buildDevProjectStateTemplate() }
      : buildSharedMemoryTemplate(params.modeId)
  const memoryPath = path.join(targetDir, memorySpec.fileName)
  if (!overwrite && fs.existsSync(memoryPath)) {
    skipped.push(memoryPath)
  } else {
    fs.writeFileSync(memoryPath, memorySpec.content, 'utf8')
    written.push(memoryPath)
  }

  if (params.modeId === 'dev') {
    const runbookPath = path.join(targetDir, 'RUNBOOK.md')
    if (!overwrite && fs.existsSync(runbookPath)) {
      skipped.push(runbookPath)
    } else {
      fs.writeFileSync(runbookPath, buildDevRunbookTemplate(), 'utf8')
      written.push(runbookPath)
    }
  }

  return { targetDir, written, skipped }
}
