import type { JsonValue, OrcaWorkerApi } from 'orca/worker'
import './protocol'
import {
  attachSlimToolsToBot,
  canUseCliBridge,
  createWorktreeWithModel,
  initWorkspaceGovernanceFiles,
  launchAgentWithModel,
  listBotChats,
  listOrcaBots,
  openBotChat,
  provisionBotRoleFiles,
  queryAllModelCatalogs,
  readAgentTranscript,
  sendAgentChatMessage,
  sendBotMail,
} from './orca-cli-bridge'
import {
  type AgentBrand,
  type BotDispatchRecord,
  type BotMailType,
  buildCouncilBotHandoffBody,
  buildCouncilSeatLaunchPrompt,
  buildInterviewBotHandoffBody,
  buildInterviewFollowupPrompt,
  buildInterviewKickoffPrompt,
  buildRoleLaunchPrompt,
  buildSynthesisLaunchPrompt,
  type CouncilRunState,
  type CouncilSeatState,
  DEFAULT_MODEL_CATALOGS,
  DEFAULT_SLIM_SETTINGS,
  extractRecentOutputDigest,
  formatBrandAndModel,
  type InterviewSessionState,
  type LiveAgentItem,
  type ModelCatalogMap,
  nextPresetId,
  normalizeSettings,
  OFFICE_MODES,
  type OrcaBotChatSummary,
  type OrcaBotSummary,
  parseInterviewStateFromText,
  type PresetId,
  resolveCouncilSeatSpec,
  resolveRoleSpec,
  type RoleDispatchRecord,
  sanitizeSlug,
  SLIM_PRESETS,
  type SlimRole,
  type SlimSettings,
  type SlimSnapshot,
  transformPromptWithHooks,
  type WorkflowTemplateId,
  type WorkspaceSummary,
} from './slim-domain'

const STORAGE_KEY_COUNCIL = 'slim.councilRun'
const STORAGE_KEY_DISPATCHES = 'slim.recentDispatches'
const STORAGE_KEY_INTERVIEW = 'slim.interviewSession'
const STORAGE_KEY_MODEL_CATALOGS = 'slim.modelCatalogs'
const STORAGE_KEY_BOTS = 'slim.bots'
const STORAGE_KEY_BOT_CHATS = 'slim.botChats'
const STORAGE_KEY_OFFICE_HISTORY = 'slim.officeHistory'
const MAX_RECENT_DISPATCHES = 8
const MAX_OFFICE_HISTORY = 12

function toJsonValue<T>(value: T): JsonValue {
  return JSON.parse(JSON.stringify(value)) as JsonValue
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

function hostError(code: string, message: string): Error & { code: string } {
  const err = new Error(message) as Error & { code: string }
  err.code = code
  return err
}

export default async function activate(orca: OrcaWorkerApi): Promise<void> {
  let cachedSettings: SlimSettings = { ...DEFAULT_SLIM_SETTINGS }
  let councilNotifiedRunId: string | null = null

  async function loadSettings(): Promise<SlimSettings> {
    try {
      const raw = await orca.settings.get()
      cachedSettings = normalizeSettings(raw)
    } catch {
      cachedSettings = { ...DEFAULT_SLIM_SETTINGS }
    }
    return cachedSettings
  }

  async function loadJsonState<T>(key: string): Promise<T | null> {
    const stored = await orca.storage.get(key)
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return null
    return stored as unknown as T
  }

  async function saveJsonState<T>(key: string, value: T | null): Promise<void> {
    if (value === null) {
      await orca.storage.delete(key)
      return
    }
    await orca.storage.set(key, toJsonValue(value))
  }

  async function loadDispatches(): Promise<RoleDispatchRecord[]> {
    const stored = await orca.storage.get(STORAGE_KEY_DISPATCHES)
    if (!Array.isArray(stored)) return []
    return stored as unknown as RoleDispatchRecord[]
  }

  async function loadModelCatalogs(): Promise<ModelCatalogMap> {
    const stored = await loadJsonState<Partial<ModelCatalogMap>>(
      STORAGE_KEY_MODEL_CATALOGS,
    )
    return {
      codex:
        Array.isArray(stored?.codex) && stored.codex.length > 0
          ? stored.codex
          : [...DEFAULT_MODEL_CATALOGS.codex],
      antigravity:
        Array.isArray(stored?.antigravity) && stored.antigravity.length > 0
          ? stored.antigravity
          : [...DEFAULT_MODEL_CATALOGS.antigravity],
    }
  }

  async function loadBots(): Promise<OrcaBotSummary[]> {
    const stored = await orca.storage.get(STORAGE_KEY_BOTS)
    if (!Array.isArray(stored)) return []
    return stored as unknown as OrcaBotSummary[]
  }

  async function loadBotChatsMap(): Promise<Record<string, OrcaBotChatSummary[]>> {
    const stored = await loadJsonState<Record<string, OrcaBotChatSummary[]>>(
      STORAGE_KEY_BOT_CHATS,
    )
    return stored ?? {}
  }

  async function loadOfficeHistory(): Promise<BotDispatchRecord[]> {
    const stored = await orca.storage.get(STORAGE_KEY_OFFICE_HISTORY)
    if (!Array.isArray(stored)) return []
    return stored as unknown as BotDispatchRecord[]
  }

  async function saveOfficeHistory(records: BotDispatchRecord[]): Promise<void> {
    await orca.storage.set(
      STORAGE_KEY_OFFICE_HISTORY,
      toJsonValue(records.slice(0, MAX_OFFICE_HISTORY)),
    )
  }

  async function saveDispatches(records: RoleDispatchRecord[]): Promise<void> {
    await orca.storage.set(
      STORAGE_KEY_DISPATCHES,
      toJsonValue(records.slice(0, MAX_RECENT_DISPATCHES)),
    )
  }

  async function updateStatusBar(
    settings: SlimSettings,
    run: CouncilRunState | null,
  ): Promise<void> {
    if (!orca.host.has('statusBar.update')) return
    const preset = SLIM_PRESETS[settings.activePreset]
    const workingSeats =
      run?.seats.filter((seat) => seat.state === 'working').length ?? 0
    const text =
      workingSeats > 0
        ? `Slim: ${preset.shortLabel} (${workingSeats} running)`
        : `Slim: ${preset.shortLabel}`
    try {
      await orca.host.call('statusBar.update', {
        id: 'slim-status',
        text,
        icon: 'bot',
        tone: workingSeats > 0 ? 'warning' : 'accent',
        tooltip: `${preset.label} | Recon:${formatBrandAndModel(settings.explorerAgent, settings.explorerModel, settings.explorerEffort)} | Fix:${formatBrandAndModel(settings.fixerAgent, settings.fixerModel, settings.fixerEffort)}`,
      })
    } catch {
      // Status bar updates are desktop-only; ignore when unsupported in headless hosts.
    }
  }

  async function resolveWorkspace(): Promise<WorkspaceSummary | null> {
    let focused: { workspaceId?: string; branch: string; displayName: string } | null =
      null
    try {
      focused = await orca.host.call('workspace.readContext')
    } catch {
      focused = null
    }

    let listed: {
      id: string
      kind: 'worktree' | 'folder'
      name: string
      projectId?: string | null
      path?: string
      branch: string | null
      hostId: string | null
    }[] = []
    try {
      const response = await orca.host.call('workspace.list')
      listed = response.workspaces
    } catch (error) {
      orca.log(
        `workspace.list failed: ${error instanceof Error ? error.message : String(error)}`,
      )
      listed = []
    }

    const targetId = focused?.workspaceId ?? listed[0]?.id
    if (!targetId) return null

    const match = listed.find((item) => item.id === targetId)
    return {
      workspaceId: targetId,
      displayName: focused?.displayName ?? match?.name ?? targetId,
      branch: focused?.branch ?? match?.branch ?? '',
      kind: match?.kind ?? 'unknown',
      projectId: match?.projectId ?? null,
      hostId: match?.hostId ?? null,
      path: match?.path ?? '',
    }
  }

  async function listAgents(workspaceId?: string): Promise<LiveAgentItem[]> {
    try {
      const res = await orca.host.call(
        'agents.list',
        workspaceId ? { workspaceId } : undefined,
      )
      return res.agents.map((item) => ({
        terminalId: item.terminalId,
        title: item.title,
        agent: item.agent,
        state: item.state,
        stateStartedAt: item.stateStartedAt,
        taskTitle: item.task?.title ?? null,
      }))
    } catch {
      return []
    }
  }

  async function buildSnapshot(): Promise<SlimSnapshot> {
    const [
      settings,
      modelCatalogs,
      workspace,
      councilRun,
      recentDispatches,
      interview,
      bots,
      botChats,
      officeHistory,
    ] = await Promise.all([
      loadSettings(),
      loadModelCatalogs(),
      resolveWorkspace(),
      loadJsonState<CouncilRunState>(STORAGE_KEY_COUNCIL),
      loadDispatches(),
      loadJsonState<InterviewSessionState>(STORAGE_KEY_INTERVIEW),
      loadBots(),
      loadBotChatsMap(),
      loadOfficeHistory(),
    ])
    const agents = workspace ? await listAgents(workspace.workspaceId) : []
    return {
      settings,
      modelCatalogs,
      workspace,
      agents,
      councilRun,
      recentDispatches,
      interview,
      bots,
      botChats,
      officeHistory,
    }
  }

  async function publishSnapshot(): Promise<SlimSnapshot> {
    const snapshot = await buildSnapshot()
    await updateStatusBar(snapshot.settings, snapshot.councilRun)
    orca.panels.post('slim.stateChanged', snapshot)
    return snapshot
  }

  async function readTerminalDigest(
    terminalId: string,
    maxLines = 250,
    maxChars = 4000,
  ): Promise<string> {
    if (!terminalId) return ''
    if (terminalId.startsWith('orca_session_id:')) {
      try {
        const lines = await readAgentTranscript(terminalId, maxLines)
        return extractRecentOutputDigest(lines, maxChars)
      } catch (error) {
        orca.log(
          `agent.read failed for ${terminalId}: ${error instanceof Error ? error.message : String(error)}`,
        )
        return ''
      }
    }
    if (!orca.host.has('terminal.read')) return ''
    try {
      const result = await orca.host.call('terminal.read', {
        terminalId,
        maxLines,
      })
      return extractRecentOutputDigest(result.lines, maxChars)
    } catch (error) {
      orca.log(
        `terminal.read failed for ${terminalId}: ${error instanceof Error ? error.message : String(error)}`,
      )
      return ''
    }
  }

  async function notify(title: string, body: string): Promise<void> {
    if (!orca.host.has('notifications.show')) return
    try {
      await orca.host.call('notifications.show', { title, body })
    } catch {
      // Ignore notification failures.
    }
  }

  async function launchIntoWorkspaceOrWorktree(params: {
    baseWorkspace: WorkspaceSummary
    agent: AgentBrand
    model?: string
    effort?: string
    prompt: string
    worktreeName: string
    useWorktree: boolean
  }): Promise<{ workspaceId: string; terminalId: string }> {
    const { baseWorkspace, agent, prompt, worktreeName, useWorktree } = params
    const cleanModel = params.model?.trim() ?? ''
    const cleanEffort = cleanModel ? (params.effort?.trim() ?? '') : ''
    const useModelCli = Boolean(cleanModel) && canUseCliBridge()

    if (
      useWorktree &&
      baseWorkspace.kind === 'worktree' &&
      baseWorkspace.projectId
    ) {
      if (useModelCli) {
        try {
          return await createWorktreeWithModel({
            projectId: baseWorkspace.projectId,
            branchName: worktreeName,
            agent,
            model: cleanModel,
            effort: cleanEffort || undefined,
            prompt,
          })
        } catch (error) {
          orca.log(
            `orca worktree create (${cleanModel}) fallback to current workspace for ${agent}: ${error instanceof Error ? error.message : String(error)}`,
          )
        }
      } else if (orca.host.has('workspace.create')) {
        try {
          const created = await orca.host.call('workspace.create', {
            projectId: baseWorkspace.projectId,
            hostId: baseWorkspace.hostId ?? undefined,
            name: worktreeName,
            agent,
            prompt,
            open: false,
          })
          if (created.terminalId) {
            return {
              workspaceId: created.workspaceId,
              terminalId: created.terminalId,
            }
          }
          const launched = await orca.host.call('agent.launch', {
            workspaceId: created.workspaceId,
            agent,
            prompt,
          })
          return {
            workspaceId: created.workspaceId,
            terminalId: launched.terminalId,
          }
        } catch (error) {
          orca.log(
            `workspace.create fallback to current workspace for ${agent}: ${error instanceof Error ? error.message : String(error)}`,
          )
        }
      }
    }

    if (useModelCli) {
      return launchAgentWithModel({
        workspace: baseWorkspace,
        agent,
        model: cleanModel,
        effort: cleanEffort || undefined,
        prompt,
      })
    }

    const launched = await orca.host.call('agent.launch', {
      workspaceId: baseWorkspace.workspaceId,
      agent,
      prompt,
    })
    return {
      workspaceId: baseWorkspace.workspaceId,
      terminalId: launched.terminalId,
    }
  }

  async function requireWorkspace(): Promise<WorkspaceSummary> {
    const workspace = await resolveWorkspace()
    if (!workspace) {
      throw hostError(
        'unavailable',
        'No active workspace found in Orca. Open a project first.',
      )
    }
    return workspace
  }

  async function startRoleDispatch(params: {
    role: SlimRole
    task: string
    workflowId?: WorkflowTemplateId
    useWorktree?: boolean
    model?: string
    effort?: string
  }): Promise<SlimSnapshot> {
    const trimmedTask = params.task.trim()
    if (!trimmedTask) {
      throw hostError('invalid_params', 'Task description cannot be empty')
    }

    const settings = await loadSettings()
    const workspace = await requireWorkspace()
    const workflowId: WorkflowTemplateId = params.workflowId ?? 'standard'
    const spec = resolveRoleSpec(params.role, settings)
    const model = (params.model !== undefined ? params.model : spec.model).trim()
    const effort = model
      ? (params.effort !== undefined ? params.effort : spec.effort).trim()
      : ''
    const prompt = buildRoleLaunchPrompt(
      params.role,
      trimmedTask,
      settings.activePreset,
      workflowId,
    )
    const slug = sanitizeSlug(trimmedTask)
    const launched = await launchIntoWorkspaceOrWorktree({
      baseWorkspace: workspace,
      agent: spec.agent,
      model,
      effort,
      prompt,
      worktreeName: `slim-${params.role}-${slug}`,
      useWorktree: params.useWorktree ?? false,
    })

    const now = Date.now()
    const record: RoleDispatchRecord = {
      id: makeId('dispatch'),
      role: params.role,
      agent: spec.agent,
      model: model || undefined,
      effort: effort || undefined,
      presetId: settings.activePreset,
      workflowId,
      taskSummary: trimmedTask.slice(0, 120),
      workspaceId: launched.workspaceId,
      terminalId: launched.terminalId,
      state: 'working',
      createdAt: now,
      updatedAt: now,
      outputDigest: '',
    }

    const existing = await loadDispatches()
    await saveDispatches([record, ...existing])
    return publishSnapshot()
  }

  async function startCouncilRun(params: {
    question: string
    workflowId?: WorkflowTemplateId
    useWorktree?: boolean
  }): Promise<SlimSnapshot> {
    const trimmedQuestion = params.question.trim()
    if (!trimmedQuestion) {
      throw hostError('invalid_params', 'Council question cannot be empty')
    }

    const settings = await loadSettings()
    const workspace = await requireWorkspace()
    const preset = SLIM_PRESETS[settings.activePreset]
    const workflowId: WorkflowTemplateId = params.workflowId ?? 'standard'
    const shouldIsolate = params.useWorktree ?? settings.councilUseWorktrees
    const slug = sanitizeSlug(trimmedQuestion)
    const runId = makeId('council')

    const seatSpecs = preset.councilSeats.map((agent) => {
      const seatSpec = resolveCouncilSeatSpec(agent, settings)
      return {
        seatId: `${runId}-${agent}`,
        label: agent === 'codex' ? 'Codex (GPT)' : 'Antigravity (Gemini)',
        agent: seatSpec.agent,
        model: seatSpec.model,
        effort: seatSpec.effort,
      }
    })

    const settled = await Promise.allSettled(
      seatSpecs.map(async (spec) => {
        const prompt = buildCouncilSeatLaunchPrompt(
          spec.label,
          trimmedQuestion,
          settings.activePreset,
          workflowId,
        )
        const launched = await launchIntoWorkspaceOrWorktree({
          baseWorkspace: workspace,
          agent: spec.agent,
          model: spec.model,
          effort: spec.effort,
          prompt,
          worktreeName: `council-${spec.agent}-${slug}`,
          useWorktree: shouldIsolate,
        })
        return { spec, launched }
      }),
    )

    const now = Date.now()
    const seats: CouncilSeatState[] = settled.map((result, idx) => {
      const spec = seatSpecs[idx]
      if (result.status === 'fulfilled') {
        return {
          seatId: spec.seatId,
          label: spec.label,
          agent: spec.agent,
          model: spec.model || undefined,
          effort: spec.model ? spec.effort || undefined : undefined,
          workspaceId: result.value.launched.workspaceId,
          terminalId: result.value.launched.terminalId,
          state: 'working',
          updatedAt: now,
          outputDigest: '',
        }
      }
      return {
        seatId: spec.seatId,
        label: spec.label,
        agent: spec.agent,
        model: spec.model || undefined,
        effort: spec.model ? spec.effort || undefined : undefined,
        workspaceId: workspace.workspaceId,
        terminalId: '',
        state: 'error',
        updatedAt: now,
        outputDigest: '',
        error:
          result.reason instanceof Error
            ? result.reason.message
            : String(result.reason),
      }
    })

    const runState: CouncilRunState = {
      runId,
      question: trimmedQuestion,
      presetId: settings.activePreset,
      workflowId,
      createdAt: now,
      seats,
    }
    councilNotifiedRunId = null
    await saveJsonState(STORAGE_KEY_COUNCIL, runState)
    return publishSnapshot()
  }

  async function refreshInterviewFromTerminal(
    interview: InterviewSessionState,
  ): Promise<boolean> {
    if (!interview.terminalId) return false
    const raw = await readTerminalDigest(interview.terminalId, 600, 16_000)
    if (!raw) return false
    interview.rawDigest = raw
    interview.updatedAt = Date.now()
    const parsed = parseInterviewStateFromText(raw)
    if (parsed) {
      interview.title = parsed.title
      if (parsed.summary) {
        interview.specMarkdown = parsed.summary
      }
      interview.questions = parsed.questions
      interview.status =
        parsed.questions.length === 0 ? 'completed' : 'awaiting_answers'
    } else if (interview.status === 'asking') {
      interview.status = 'awaiting_answers'
    }
    return true
  }

  async function applyPresetToSettings(presetId: PresetId): Promise<SlimSnapshot> {
    const preset = SLIM_PRESETS[presetId]
    await Promise.all([
      orca.settings.set('activePreset', preset.id),
      orca.settings.set('explorerAgent', preset.explorerAgent),
      orca.settings.set('explorerModel', preset.explorerModel),
      orca.settings.set('explorerEffort', preset.explorerEffort),
      orca.settings.set('oracleAgent', preset.oracleAgent),
      orca.settings.set('oracleModel', preset.oracleModel),
      orca.settings.set('oracleEffort', preset.oracleEffort),
      orca.settings.set('fixerAgent', preset.fixerAgent),
      orca.settings.set('fixerModel', preset.fixerModel),
      orca.settings.set('fixerEffort', preset.fixerEffort),
      orca.settings.set('designerAgent', preset.designerAgent),
      orca.settings.set('designerModel', preset.designerModel),
      orca.settings.set('designerEffort', preset.designerEffort),
      orca.settings.set('synthesizerAgent', preset.synthesizerAgent),
      orca.settings.set('synthesizerModel', preset.synthesizerModel),
      orca.settings.set('synthesizerEffort', preset.synthesizerEffort),
      orca.settings.set('councilCodexModel', preset.councilCodexModel),
      orca.settings.set('councilCodexEffort', preset.councilCodexEffort),
      orca.settings.set('councilAntigravityModel', preset.councilAntigravityModel),
      orca.settings.set('councilAntigravityEffort', preset.councilAntigravityEffort),
    ])
    return publishSnapshot()
  }

  // Initialize cached settings and status bar on startup.
  await loadSettings()
  const initialRun = await loadJsonState<CouncilRunState>(STORAGE_KEY_COUNCIL)
  await updateStatusBar(cachedSettings, initialRun)

  orca.settings.onDidChange(() => {
    void loadSettings().then(async (settings) => {
      const run = await loadJsonState<CouncilRunState>(STORAGE_KEY_COUNCIL)
      await updateStatusBar(settings, run)
    })
  })

  // Ported prompt hook: injects Council guidance & Slim phase reminder on agent.prompt.before.
  orca.hooks.on('agent.prompt.before', (event, next) => {
    const updated = transformPromptWithHooks(event.prompt, cachedSettings)
    if (updated === null) return
    return next({ ...event, prompt: updated })
  })

  // Keep panel, Council seat outputs, and Interview spec state fresh as agents progress.
  orca.events.on('agent.status.changed', async (event) => {
    const terminalId = event.terminalId
    if (!terminalId) return

    let changed = false
    const run = await loadJsonState<CouncilRunState>(STORAGE_KEY_COUNCIL)
    if (run) {
      for (const seat of run.seats) {
        if (seat.terminalId === terminalId) {
          seat.state = event.state
          seat.updatedAt = event.receivedAt || Date.now()
          if (event.state === 'done' || event.state === 'waiting') {
            const digest = await readTerminalDigest(terminalId)
            if (digest) seat.outputDigest = digest
          }
          changed = true
        }
      }

      if (run.synthesizerTerminalId === terminalId) {
        run.synthesizerState = event.state
        if (event.state === 'done' || event.state === 'waiting') {
          const digest = await readTerminalDigest(terminalId)
          if (digest) run.synthesizerOutput = digest
        }
        changed = true
      }

      if (changed) {
        await saveJsonState(STORAGE_KEY_COUNCIL, run)
        const allDone =
          run.seats.length > 0 && run.seats.every((seat) => seat.state === 'done')
        if (
          allDone &&
          councilNotifiedRunId !== run.runId &&
          !run.synthesizerTerminalId
        ) {
          councilNotifiedRunId = run.runId
          await notify(
            'Slim Council Ready',
            'Both Codex and Antigravity seats finished. Open Slim Council to synthesize.',
          )
        }
      }
    }

    const interview = await loadJsonState<InterviewSessionState>(STORAGE_KEY_INTERVIEW)
    if (interview && interview.terminalId === terminalId) {
      if (event.state === 'done' || event.state === 'waiting') {
        const refreshed = await refreshInterviewFromTerminal(interview)
        if (refreshed) {
          await saveJsonState(STORAGE_KEY_INTERVIEW, interview)
          changed = true
          if (interview.status === 'completed') {
            await notify(
              'Slim Interview Completed',
              `Specification "${interview.title}" is ready to implement.`,
            )
          }
        }
      }
    }

    const dispatches = await loadDispatches()
    let dispatchChanged = false
    for (const record of dispatches) {
      if (record.terminalId === terminalId) {
        record.state = event.state
        record.updatedAt = event.receivedAt || Date.now()
        if (event.state === 'done' || event.state === 'waiting') {
          const digest = await readTerminalDigest(terminalId)
          if (digest) record.outputDigest = digest
        }
        dispatchChanged = true
      }
    }
    if (dispatchChanged) {
      await saveDispatches(dispatches)
      changed = true
    }

    if (changed) {
      await publishSnapshot()
    }
  })

  orca.events.on('workspace.changed', async () => {
    await publishSnapshot()
  })

  // Commands
  orca.commands.register('slim.cyclePreset', async () => {
    const current = await loadSettings()
    const next = nextPresetId(current.activePreset)
    await applyPresetToSettings(next)
    return `Switched Oh My Slim preset to ${SLIM_PRESETS[next].label}`
  })

  orca.commands.register('slim.clearRun', async () => {
    await saveJsonState(STORAGE_KEY_COUNCIL, null)
    await publishSnapshot()
    return 'Cleared current Slim Council run'
  })

  // Panel RPC handlers
  orca.panels.handle('slim.getState', async () => buildSnapshot())

  orca.panels.handle('slim.refreshModels', async () => {
    const { catalogs, errors } = await queryAllModelCatalogs()
    if (errors.length > 0) {
      orca.log(`Partial model refresh warnings: ${errors.join('; ')}`)
    }
    await saveJsonState(STORAGE_KEY_MODEL_CATALOGS, catalogs)
    return publishSnapshot()
  })

  orca.panels.handle('slim.applyPreset', async ({ presetId }) =>
    applyPresetToSettings(presetId),
  )

  orca.panels.handle('slim.updateSetting', async ({ key, value }) => {
    await orca.settings.set(key, value)
    return publishSnapshot()
  })

  orca.panels.handle('slim.dispatchRole', async (input) => startRoleDispatch(input))

  orca.panels.handle('slim.startCouncil', async (input) => startCouncilRun(input))

  orca.panels.handle('slim.collectCouncil', async () => {
    const run = await loadJsonState<CouncilRunState>(STORAGE_KEY_COUNCIL)
    if (!run) return buildSnapshot()

    for (const seat of run.seats) {
      if (seat.terminalId) {
        const digest = await readTerminalDigest(seat.terminalId)
        if (digest) {
          seat.outputDigest = digest
          seat.updatedAt = Date.now()
        }
      }
    }

    if (run.synthesizerTerminalId) {
      const synthDigest = await readTerminalDigest(run.synthesizerTerminalId)
      if (synthDigest) {
        run.synthesizerOutput = synthDigest
      }
    }

    await saveJsonState(STORAGE_KEY_COUNCIL, run)
    return publishSnapshot()
  })

  orca.panels.handle('slim.synthesizeCouncil', async () => {
    const run = await loadJsonState<CouncilRunState>(STORAGE_KEY_COUNCIL)
    if (!run) {
      throw hostError('unavailable', 'No active Council run to synthesize.')
    }

    const settings = await loadSettings()
    const workspace = await requireWorkspace()

    for (const seat of run.seats) {
      if (seat.terminalId) {
        const digest = await readTerminalDigest(seat.terminalId)
        if (digest) {
          seat.outputDigest = digest
          seat.updatedAt = Date.now()
        }
      }
    }

    const synthesisPrompt = buildSynthesisLaunchPrompt(run.question, run.seats)
    const synthModel = settings.synthesizerModel.trim()
    const synthEffort = synthModel ? settings.synthesizerEffort.trim() : ''
    const launched = await launchIntoWorkspaceOrWorktree({
      baseWorkspace: workspace,
      agent: settings.synthesizerAgent,
      model: synthModel,
      effort: synthEffort,
      prompt: synthesisPrompt,
      worktreeName: '',
      useWorktree: false,
    })

    run.synthesizerAgent = settings.synthesizerAgent
    run.synthesizerModel = synthModel || undefined
    run.synthesizerEffort = synthEffort || undefined
    run.synthesizerTerminalId = launched.terminalId
    run.synthesizerState = 'working'
    await saveJsonState(STORAGE_KEY_COUNCIL, run)
    return publishSnapshot()
  })

  // Interview handlers (ported from oh-my-opencode-slim src/interview/)
  orca.panels.handle(
    'slim.startInterview',
    async ({ idea, agent, model, effort, maxQuestions }) => {
      const trimmedIdea = idea.trim()
      if (!trimmedIdea) {
        throw hostError('invalid_params', 'Initial idea cannot be empty.')
      }

      const settings = await loadSettings()
      const workspace = await requireWorkspace()
      const interviewerAgent = agent ?? settings.explorerAgent
      const interviewerModel = (
        model !== undefined
          ? model
          : agent === undefined
            ? settings.explorerModel
            : ''
      ).trim()
      const interviewerEffort = interviewerModel
        ? (
            effort !== undefined
              ? effort
              : agent === undefined
                ? settings.explorerEffort
                : ''
          ).trim()
        : ''

      const prompt = buildInterviewKickoffPrompt(trimmedIdea, maxQuestions ?? 3)
      const launched = await launchIntoWorkspaceOrWorktree({
        baseWorkspace: workspace,
        agent: interviewerAgent,
        model: interviewerModel,
        effort: interviewerEffort,
        prompt,
        worktreeName: '',
        useWorktree: false,
      })

      const session: InterviewSessionState = {
        id: makeId('interview'),
        idea: trimmedIdea,
        title: sanitizeSlug(trimmedIdea),
        round: 1,
        interviewerAgent,
        interviewerModel: interviewerModel || undefined,
        interviewerEffort: interviewerEffort || undefined,
        workspaceId: workspace.workspaceId,
        terminalId: launched.terminalId,
        status: 'asking',
        specMarkdown: '',
        questions: [],
        rawDigest: '',
        updatedAt: Date.now(),
      }

      await saveJsonState(STORAGE_KEY_INTERVIEW, session)
      return publishSnapshot()
    },
  )

  orca.panels.handle('slim.collectInterview', async () => {
    const interview = await loadJsonState<InterviewSessionState>(STORAGE_KEY_INTERVIEW)
    if (!interview) return buildSnapshot()
    await refreshInterviewFromTerminal(interview)
    await saveJsonState(STORAGE_KEY_INTERVIEW, interview)
    return publishSnapshot()
  })

  orca.panels.handle('slim.submitInterviewAnswers', async ({ answers, extraNote }) => {
    const interview = await loadJsonState<InterviewSessionState>(STORAGE_KEY_INTERVIEW)
    if (!interview) {
      throw hostError('unavailable', 'No active Interview session.')
    }

    const qaPairs = interview.questions.map((q) => ({
      question: q.question,
      answer: (answers[q.id] ?? q.suggested ?? '').trim(),
    }))
    const followupPrompt = buildInterviewFollowupPrompt(
      interview.idea,
      interview.specMarkdown,
      qaPairs,
      extraNote ?? '',
      3,
    )

    let delivered = false
    if (interview.terminalId.startsWith('orca_session_id:')) {
      try {
        delivered = await sendAgentChatMessage(interview.terminalId, followupPrompt)
      } catch {
        delivered = false
      }
    } else if (interview.terminalId && orca.host.has('terminal.sendText')) {
      try {
        const res = await orca.host.call('terminal.sendText', {
          terminalId: interview.terminalId,
          text: followupPrompt,
          enter: true,
        })
        delivered = res.accepted
      } catch {
        delivered = false
      }
    }

    if (!delivered) {
      const workspace = await resolveWorkspace()
      const targetWorkspace: WorkspaceSummary = workspace ?? {
        workspaceId: interview.workspaceId,
        displayName: interview.workspaceId,
        branch: '',
        kind: 'unknown',
        projectId: null,
        hostId: null,
        path: '',
      }
      const launched = await launchIntoWorkspaceOrWorktree({
        baseWorkspace: targetWorkspace,
        agent: interview.interviewerAgent,
        model: interview.interviewerModel,
        effort: interview.interviewerEffort,
        prompt: followupPrompt,
        worktreeName: '',
        useWorktree: false,
      })
      interview.terminalId = launched.terminalId
    }

    interview.round += 1
    interview.status = 'asking'
    interview.questions = []
    interview.updatedAt = Date.now()
    await saveJsonState(STORAGE_KEY_INTERVIEW, interview)
    return publishSnapshot()
  })

  orca.panels.handle('slim.implementInterview', async ({ mode }) => {
    const interview = await loadJsonState<InterviewSessionState>(STORAGE_KEY_INTERVIEW)
    if (!interview) {
      throw hostError('unavailable', 'No active Interview session.')
    }

    const specBody =
      interview.specMarkdown.trim() || interview.rawDigest.trim() || interview.idea
    const promptBody = `Clarified Specification (${interview.title}):\n\n${specBody}`

    if (mode === 'council') {
      return startCouncilRun({
        question: `Review this specification for architectural risks, missing edge cases, and implementation readiness:\n\n${promptBody}`,
        workflowId: 'verification',
      })
    }

    if (mode === 'deepwork') {
      return startRoleDispatch({
        role: 'fixer',
        task: promptBody,
        workflowId: 'deepwork',
        useWorktree: true,
      })
    }

    return startRoleDispatch({
      role: 'fixer',
      task: promptBody,
      workflowId: 'verification',
      useWorktree: false,
    })
  })

  orca.panels.handle('slim.clearInterview', async () => {
    await saveJsonState(STORAGE_KEY_INTERVIEW, null)
    return publishSnapshot()
  })

  orca.panels.handle('slim.focusTerminal', async ({ terminalId }) => {
    if (!orca.host.has('terminal.focus')) return { focused: false }
    try {
      return await orca.host.call('terminal.focus', { terminalId })
    } catch {
      return { focused: false }
    }
  })

  orca.panels.handle('slim.clearRun', async () => {
    await saveJsonState(STORAGE_KEY_COUNCIL, null)
    return publishSnapshot()
  })

  async function dispatchMailToBot(params: {
    toBot: string
    type: BotMailType
    subject: string
    body: string
    newChat?: boolean
  }): Promise<SlimSnapshot> {
    const cleanBot = params.toBot.trim().replace(/^bot:/, '')
    const cleanSubject = params.subject.trim()
    const cleanBody = params.body.trim()
    if (!cleanBot) {
      throw hostError('invalid_params', 'Target Bot name cannot be empty.')
    }
    if (!cleanSubject || !cleanBody) {
      throw hostError('invalid_params', 'Subject and message body cannot be empty.')
    }

    const newChat = params.newChat ?? params.type === 'handoff'
    const now = Date.now()
    const history = await loadOfficeHistory()
    try {
      await sendBotMail({
        toBot: cleanBot,
        type: params.type,
        subject: cleanSubject,
        body: cleanBody,
        newChat,
      })
      const record: BotDispatchRecord = {
        id: makeId('botmail'),
        toBot: cleanBot,
        type: params.type,
        subject: cleanSubject,
        bodyPreview: cleanBody.slice(0, 140),
        newChat,
        createdAt: now,
        status: 'sent',
      }
      await saveOfficeHistory([record, ...history])
      return publishSnapshot()
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error)
      const record: BotDispatchRecord = {
        id: makeId('botmail'),
        toBot: cleanBot,
        type: params.type,
        subject: cleanSubject,
        bodyPreview: cleanBody.slice(0, 140),
        newChat,
        createdAt: now,
        status: 'error',
        error: errMsg,
      }
      await saveOfficeHistory([record, ...history])
      await publishSnapshot()
      throw hostError('action_failed', errMsg)
    }
  }

  orca.panels.handle('slim.refreshBots', async () => {
    const bots = await listOrcaBots()
    await orca.storage.set(STORAGE_KEY_BOTS, toJsonValue(bots))
    return publishSnapshot()
  })

  orca.panels.handle('slim.loadBotChats', async ({ botName }) => {
    const cleanName = botName.trim().replace(/^bot:/, '')
    if (!cleanName) {
      throw hostError('invalid_params', 'Bot name cannot be empty.')
    }
    const chats = await listBotChats(cleanName)
    const map = await loadBotChatsMap()
    map[cleanName] = chats
    await saveJsonState(STORAGE_KEY_BOT_CHATS, map)
    return publishSnapshot()
  })

  orca.panels.handle('slim.openBotChat', async ({ botName, chatId }) => {
    const opened = await openBotChat(botName, chatId)
    return { opened }
  })

  orca.panels.handle('slim.sendToBot', async (input) =>
    dispatchMailToBot(input),
  )

  orca.panels.handle('slim.handoffInterviewToBot', async ({ toBot, newChat }) => {
    const interview = await loadJsonState<InterviewSessionState>(
      STORAGE_KEY_INTERVIEW,
    )
    if (!interview) {
      throw hostError('unavailable', 'No active Interview session to hand off.')
    }
    return dispatchMailToBot({
      toBot,
      type: 'handoff',
      subject: `Spec Handoff: ${interview.title}`,
      body: buildInterviewBotHandoffBody(interview),
      newChat: newChat ?? true,
    })
  })

  orca.panels.handle('slim.handoffCouncilToBot', async ({ toBot, newChat }) => {
    const run = await loadJsonState<CouncilRunState>(STORAGE_KEY_COUNCIL)
    if (!run) {
      throw hostError('unavailable', 'No active Council run to hand off.')
    }
    return dispatchMailToBot({
      toBot,
      type: 'handoff',
      subject: `Council Handoff: ${run.question.slice(0, 60)}`,
      body: buildCouncilBotHandoffBody(run),
      newChat: newChat ?? true,
    })
  })

  orca.panels.handle('slim.attachSlimToolsToBot', async ({ botName }) =>
    attachSlimToolsToBot(botName),
  )

  orca.panels.handle('slim.initGovernanceFiles', async ({ mode, overwrite }) => {
    const settings = await loadSettings()
    const workspace = await requireWorkspace()
    if (!workspace.path) {
      throw hostError(
        'unavailable',
        'Active workspace does not expose a local filesystem path.',
      )
    }
    const modeId = mode ?? settings.officeMode
    const result = initWorkspaceGovernanceFiles({
      workspacePath: workspace.path,
      modeId,
      overwrite,
    })
    await notify(
      'Oh My Slim 治理文件已就绪',
      result.written.length > 0
        ? `已写入 ${result.written.length} 个文件到工作区（跳过已有 ${result.skipped.length} 个）。`
        : 'REVIEW.md 与共享记忆文件均已存在，未覆盖。',
    )
    return result
  })

  orca.panels.handle('slim.provisionBotRole', async (input) => {
    const officeDef = OFFICE_MODES[input.modeId]
    if (!officeDef) {
      throw hostError('invalid_params', `Unknown office mode: ${input.modeId}`)
    }
    const role = officeDef.roles.find((r) => r.botName === input.roleBotName)
    if (!role) {
      throw hostError(
        'invalid_params',
        `Unknown role "${input.roleBotName}" in mode "${input.modeId}".`,
      )
    }
    let bots = await loadBots()
    if (bots.length === 0 && canUseCliBridge()) {
      try {
        bots = await listOrcaBots()
        await orca.storage.set(STORAGE_KEY_BOTS, toJsonValue(bots))
      } catch {
        bots = []
      }
    }
    const result = await provisionBotRoleFiles({
      role,
      targetBotName: input.targetBotName,
      bots,
      includeSoul: input.includeSoul,
      includeSkills: input.includeSkills,
      mountNatureSkills: input.mountNatureSkills,
      attachSlimTools: input.attachSlimTools,
    })
    await notify(
      'Oh My Slim Bot 专精部署完成',
      `已为 ${result.botName} 写入 ${result.writtenFiles.length} 个文件（挂载 ${result.mountedNatureSkills.length} 个 nature-* 技能）。`,
    )
    return result
  })
}
