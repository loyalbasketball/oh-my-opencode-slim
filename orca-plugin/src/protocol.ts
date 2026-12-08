import type {
  AgentBrand,
  BotDispatchRecord,
  BotMailType,
  ConfigurableRoleKey,
  CouncilRunState,
  InterviewSessionState,
  ModelCatalogEntry,
  ModelCatalogMap,
  OfficeModeId,
  OrcaBotChatSummary,
  OrcaBotSummary,
  PresetId,
  RoleDispatchRecord,
  SlimRole,
  SlimSettings,
  SlimSnapshot,
  WorkflowTemplateId,
} from './slim-domain'

export type {
  AgentBrand,
  BotDispatchRecord,
  BotMailType,
  ConfigurableRoleKey,
  CouncilRunState,
  InterviewSessionState,
  ModelCatalogEntry,
  ModelCatalogMap,
  OfficeModeId,
  OrcaBotChatSummary,
  OrcaBotSummary,
  PresetId,
  RoleDispatchRecord,
  SlimRole,
  SlimSettings,
  SlimSnapshot,
  WorkflowTemplateId,
}

declare module 'orca' {
  interface PluginRequests {
    'slim.getState': {
      output: SlimSnapshot
    }
    'slim.refreshModels': {
      output: SlimSnapshot
    }
    'slim.applyPreset': {
      input: { presetId: PresetId }
      output: SlimSnapshot
    }
    'slim.updateSetting': {
      input: { key: keyof SlimSettings; value: string | boolean }
      output: SlimSnapshot
    }
    'slim.dispatchRole': {
      input: {
        role: SlimRole
        task: string
        workflowId?: WorkflowTemplateId
        useWorktree?: boolean
        model?: string
        effort?: string
      }
      output: SlimSnapshot
    }
    'slim.startCouncil': {
      input: {
        question: string
        workflowId?: WorkflowTemplateId
        useWorktree?: boolean
      }
      output: SlimSnapshot
    }
    'slim.collectCouncil': {
      output: SlimSnapshot
    }
    'slim.synthesizeCouncil': {
      output: SlimSnapshot
    }
    'slim.startInterview': {
      input: {
        idea: string
        agent?: AgentBrand
        model?: string
        effort?: string
        maxQuestions?: number
      }
      output: SlimSnapshot
    }
    'slim.collectInterview': {
      output: SlimSnapshot
    }
    'slim.submitInterviewAnswers': {
      input: { answers: Record<string, string>; extraNote?: string }
      output: SlimSnapshot
    }
    'slim.implementInterview': {
      input: { mode: 'council' | 'fixer' | 'deepwork' }
      output: SlimSnapshot
    }
    'slim.clearInterview': {
      output: SlimSnapshot
    }
    'slim.focusTerminal': {
      input: { terminalId: string }
      output: { focused: boolean }
    }
    'slim.clearRun': {
      output: SlimSnapshot
    }
    'slim.refreshBots': {
      output: SlimSnapshot
    }
    'slim.loadBotChats': {
      input: { botName: string }
      output: SlimSnapshot
    }
    'slim.openBotChat': {
      input: { botName: string; chatId: string }
      output: { opened: boolean }
    }
    'slim.sendToBot': {
      input: {
        toBot: string
        type: BotMailType
        subject: string
        body: string
        newChat?: boolean
      }
      output: SlimSnapshot
    }
    'slim.handoffInterviewToBot': {
      input: { toBot: string; newChat?: boolean }
      output: SlimSnapshot
    }
    'slim.handoffCouncilToBot': {
      input: { toBot: string; newChat?: boolean }
      output: SlimSnapshot
    }
    'slim.attachSlimToolsToBot': {
      input: { botName: string }
      output: { attached: boolean; command: string }
    }
    'slim.initGovernanceFiles': {
      input: { mode?: OfficeModeId; overwrite?: boolean }
      output: {
        targetDir: string
        written: string[]
        skipped: string[]
      }
    }
    'slim.provisionBotRole': {
      input: {
        modeId: OfficeModeId
        roleBotName: string
        targetBotName?: string
        includeSoul?: boolean
        includeSkills?: boolean
        mountNatureSkills?: boolean
        attachSlimTools?: boolean
      }
      output: {
        botName: string
        botDir: string
        writtenFiles: string[]
        mountedNatureSkills: string[]
        attachedSlimTools: boolean
      }
    }
  }

  interface PluginPanelEvents {
    'slim.stateChanged': SlimSnapshot
  }
}
