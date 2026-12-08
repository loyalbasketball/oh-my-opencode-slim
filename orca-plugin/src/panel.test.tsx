import { afterEach, assert, mockHost, mount, test, type TestPanel } from 'orca/testing'
import * as panel from './panel'
import {
  DEFAULT_MODEL_CATALOGS,
  DEFAULT_SLIM_SETTINGS,
  type SlimSnapshot,
} from './slim-domain'

let view: TestPanel | undefined
afterEach(() => view?.unmount())

function makeSnapshot(overrides?: Partial<SlimSnapshot>): SlimSnapshot {
  return {
    settings: { ...DEFAULT_SLIM_SETTINGS },
    modelCatalogs: DEFAULT_MODEL_CATALOGS,
    workspace: {
      workspaceId: 'ws-main',
      displayName: 'paper-project',
      branch: 'main',
      kind: 'worktree',
      projectId: 'proj-1',
      hostId: 'local',
      path: 'C:\\repos\\paper-project',
    },
    agents: [],
    councilRun: null,
    recentDispatches: [],
    interview: null,
    bots: [],
    botChats: {},
    officeHistory: [],
    ...overrides,
  }
}

test('renders dispatch, interview, team, and rules tabs without errors or refusals', async () => {
  let state = makeSnapshot()
  const host = mockHost({
    requests: {
      'slim.getState': () => state,
      'slim.refreshModels': () => state,
      'slim.refreshBots': () => {
        state = {
          ...state,
          bots: [
            {
              name: 'pm',
              purpose: 'Engineering coordinator',
              address: 'bot:pm',
              agent: 'antigravity',
            },
          ],
        }
        return state
      },
      'slim.sendToBot': ({
        toBot,
        type,
        subject,
        body,
        newChat,
      }: {
        toBot: string
        type: 'handoff' | 'question' | 'status'
        subject: string
        body: string
        newChat?: boolean
      }) => {
        state = {
          ...state,
          officeHistory: [
            {
              id: 'm-1',
              toBot,
              type,
              subject,
              bodyPreview: body.slice(0, 80),
              newChat: Boolean(newChat),
              createdAt: 1000,
              status: 'sent',
            },
            ...state.officeHistory,
          ],
        }
        return state
      },
      'slim.applyPreset': ({
        presetId,
      }: {
        presetId: 'dual-balanced' | 'research-writing' | 'code-review'
      }) => {
        state = {
          ...state,
          settings: { ...state.settings, activePreset: presetId },
        }
        return state
      },
      'slim.startCouncil': ({
        question,
        workflowId,
      }: {
        question: string
        workflowId?: 'standard' | 'deepwork' | 'verification' | 'simplify' | 'codemap'
      }) => {
        state = {
          ...state,
          councilRun: {
            runId: 'run-1',
            question,
            presetId: state.settings.activePreset,
            workflowId,
            createdAt: 1000,
            seats: [
              {
                seatId: 's1',
                label: 'Codex (GPT)',
                agent: 'codex',
                workspaceId: 'ws-1',
                terminalId: 't-codex',
                state: 'working',
                updatedAt: 1000,
                outputDigest: '',
              },
              {
                seatId: 's2',
                label: 'Antigravity (Gemini)',
                agent: 'antigravity',
                workspaceId: 'ws-2',
                terminalId: 't-agy',
                state: 'working',
                updatedAt: 1000,
                outputDigest: '',
              },
            ],
          },
        }
        return state
      },
      'slim.startInterview': ({ idea }: { idea: string }) => {
        state = {
          ...state,
          interview: {
            id: 'int-1',
            idea,
            title: 'benchmark-spec',
            round: 1,
            interviewerAgent: 'antigravity',
            workspaceId: 'ws-main',
            terminalId: 't-int',
            status: 'awaiting_answers',
            specMarkdown: '# Introduction\nDraft spec.',
            questions: [
              {
                id: 'q-format',
                question: 'Output format?',
                options: ['JSONL', 'CSV'],
                suggested: 'JSONL',
              },
            ],
            rawDigest: '',
            updatedAt: 1000,
          },
        }
        return state
      },
      'slim.submitInterviewAnswers': ({
        answers,
      }: {
        answers: Record<string, string>
      }) => {
        state = {
          ...state,
          interview: state.interview
            ? {
                ...state.interview,
                round: 2,
                status: 'completed',
                questions: [],
                specMarkdown: `# Introduction\nSelected format: ${answers['q-format'] ?? 'JSONL'}`,
              }
            : null,
        }
        return state
      },
      'slim.updateSetting': ({
        key,
        value,
      }: {
        key: keyof typeof state.settings
        value: string | boolean
      }) => {
        state = {
          ...state,
          settings: { ...state.settings, [key]: value },
        }
        return state
      },
      'slim.initGovernanceFiles': ({ mode }: { mode?: string }) => ({
        targetDir: 'C:\\repos\\paper-project',
        written: [
          'C:\\repos\\paper-project\\REVIEW.md',
          mode === 'dev'
            ? 'C:\\repos\\paper-project\\PROJECT_STATE.md'
            : 'C:\\repos\\paper-project\\PAPER_STATE.md',
        ],
        skipped: [],
      }),
      'slim.provisionBotRole': ({
        targetBotName,
        roleBotName,
      }: {
        targetBotName?: string
        roleBotName: string
      }) => ({
        botName: targetBotName ?? roleBotName,
        botDir: 'C:\\Users\\demo\\.orca\\bots\\demo',
        writtenFiles: ['SKILL.md', 'SOUL.md'],
        mountedNatureSkills: ['nature-writing'],
        attachedSlimTools: false,
      }),
    },
  })

  view = await mount(panel, { host })
  assert.ok(view.find({ text: /Oh My Slim/ }))

  // Switch preset and workflow template
  await view.select({ label: /工作流预设/ }, 'research-writing')
  await view.select({ label: /工作流规范模板/ }, 'verification')
  assert.equal(view.find({ text: 'Research' }) !== null, true)

  // Launch Council
  await view.type(
    { label: /会诊问题/ },
    'Check our ablation study assumptions.',
  )
  await view.press({ text: /发起双模型并行会诊/ })
  assert.ok(view.find({ text: 'Codex (GPT)' }))
  assert.ok(view.find({ text: 'Antigravity (Gemini)' }))

  // Switch to Interview tab, start interview, answer question
  await view.select({ label: 'Slim Control Tabs' }, 'interview')
  await view.type({ label: /初步需求/ }, 'Build reproducible benchmark tool')
  await view.press({ text: /开始多轮需求访谈/ })
  assert.ok(view.find({ text: /Output format\?/ }))

  await view.select({ label: '选项 (q-format)' }, 'CSV')
  await view.press({ text: /提交回答并更新 Spec/ })
  assert.ok(view.find({ text: /需求访谈已完成/ }))

  // Switch to Bot Office tab, verify cv-robotics & dev dual-track frameworks, playbooks & send handoff
  await view.select({ label: 'Slim Control Tabs' }, 'office')
  assert.ok(view.find({ text: /Bot 办公室编制与专精框架/ }))
  assert.ok(view.find({ text: /cv-nav-algo-optimizer/ }))
  assert.ok(view.find({ text: /verified-code-exp-review/ }))
  await view.press({ text: /一键写入 REVIEW\.md/ })
  assert.ok(view.find({ text: /已写入 2 个治理/ }))

  // Switch to Full-Lifecycle Software Dev & Ops mode and verify software skills, RUNBOOK & playbooks
  await view.select({ label: '办公室模式' }, 'dev')
  assert.equal(state.settings.officeMode, 'dev')
  assert.ok(view.find({ text: /sw-feature-builder/ }))
  assert.ok(view.find({ text: /sw-runtime-qa-ops/ }))
  assert.ok(view.find({ text: /导出 RUNBOOK\.md/ }))
  assert.ok(view.find({ text: /从 0 到可运行 MVP/ }))

  await view.select({ label: '办公室模式' }, 'research')
  assert.equal(state.settings.officeMode, 'research')
  assert.ok(view.find({ text: /课题统筹/ }))
  await view.press({ text: /刷新 Bot 列表/ })
  assert.ok(view.find({ text: /Engineering coordinator/ }))
  await view.press({ text: /共创创新点/ })
  await view.press({ text: /发送给 bot:/ })
  assert.equal(state.officeHistory.length, 1)

  // Switch to Team tab and verify per-role model & effort configuration
  await view.select({ label: 'Slim Control Tabs' }, 'team')
  assert.ok(view.find({ text: /角色、订阅与精确模型映射/ }))
  await view.press({ text: /刷新可用模型列表/ })
  await view.select({ label: 'Fixer / Implementer 模型' }, 'gpt-6.2-astra')
  assert.equal(state.settings.fixerModel, 'gpt-6.2-astra')
  await view.select({ label: 'Fixer / Implementer 推理深度' }, 'xhigh')
  assert.equal(state.settings.fixerEffort, 'xhigh')
  await view.select({ label: 'Council Codex 席位 模型' }, 'gpt-6.2-sol')
  assert.equal(state.settings.councilCodexModel, 'gpt-6.2-sol')

  // Switch to Rules tab and toggle setting + verify MCP server info
  await view.select({ label: 'Slim Control Tabs' }, 'rules')
  assert.ok(view.find({ text: /slim_tools/ }))
  await view.toggle({ label: /自动注入 Slim 验收提醒/ })
  assert.equal(state.settings.autoInjectPhaseReminder, false)

  assert.deepEqual(view.errors, [])
  assert.deepEqual(view.warnings, [])
  assert.deepEqual(view.refusals, [])
})
