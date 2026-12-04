import type {
  AgentBrand,
  ConfigurableRoleKey,
  CouncilRunState,
  InterviewSessionState,
  ModelCatalogEntry,
  ModelCatalogMap,
  PresetId,
  RoleDispatchRecord,
  SlimRole,
  SlimSettings,
  SlimSnapshot,
  WorkflowTemplateId,
} from './slim-domain'

export type {
  AgentBrand,
  ConfigurableRoleKey,
  CouncilRunState,
  InterviewSessionState,
  ModelCatalogEntry,
  ModelCatalogMap,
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
  }

  interface PluginPanelEvents {
    'slim.stateChanged': SlimSnapshot
  }
}
