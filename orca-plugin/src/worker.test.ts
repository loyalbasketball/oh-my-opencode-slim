import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { assert, mockHost, mountWorker, test } from 'orca/testing'
import {
  setCliRunnerForTests,
  setProvisionPathsForTests,
} from './orca-cli-bridge'
import * as main from './worker'

function createBaseHost(extraResults?: Record<string, unknown>) {
  return mockHost({
    results: {
      'workspace.readContext': {
        workspaceId: 'ws-main',
        branch: 'main',
        displayName: 'my-repo',
        terminals: [],
      },
      'workspace.list': {
        workspaces: [
          {
            id: 'ws-main',
            kind: 'worktree',
            name: 'my-repo',
            projectId: 'proj-1',
            path: 'C:\\repos\\my-repo',
            branch: 'main',
            hostId: 'local',
          },
        ],
        truncated: false,
      },
      'agents.list': { agents: [] },
      'statusBar.update': { ok: true },
      'notifications.show': { delivered: true },
      ...extraResults,
    },
  })
}

test('agent.prompt.before injects Council guide on Chinese/English trigger and ignores code fences', async () => {
  const host = createBaseHost()
  const worker = await mountWorker(main, { host })

  const triggered = await worker.hooks.fire('agent.prompt.before', {
    agent: 'codex',
    terminalId: 't-1',
    prompt: '请帮我发起多模型共识评估这个架构方案',
    inputKind: 'launch',
  })
  assert.equal(triggered.kind, 'continue')
  assert.match(triggered.event.prompt, /<slim-council-guide>/)
  assert.match(triggered.event.prompt, /<system-reminder>/)

  const idempotent = await worker.hooks.fire('agent.prompt.before', {
    agent: 'codex',
    terminalId: 't-1',
    prompt: triggered.event.prompt,
    inputKind: 'driving',
  })
  assert.equal(idempotent.kind, 'continue')
  assert.equal(
    idempotent.event.prompt.split('<slim-council-guide>').length - 1,
    1,
  )

  const fenced = await worker.hooks.fire('agent.prompt.before', {
    agent: 'codex',
    terminalId: 't-1',
    prompt: 'Fix this typo:\n```\nconst council = true\n```',
    inputKind: 'driving',
  })
  assert.equal(fenced.kind, 'continue')
  assert.equal(fenced.event.prompt.includes('<slim-council-guide>'), false)
  assert.equal(fenced.event.prompt.includes('<system-reminder>'), true)

  assert.deepEqual(worker.refusals, [])
  await worker.deactivate()
})

test('applyPreset and cyclePreset update role-to-subscription mapping', async () => {
  const host = createBaseHost()
  const worker = await mountWorker(main, { host })

  const research = await worker.request('slim.applyPreset', {
    presetId: 'research-writing',
  })
  assert.equal(research.settings.activePreset, 'research-writing')
  assert.equal(research.settings.explorerAgent, 'antigravity')
  assert.equal(research.settings.fixerAgent, 'codex')

  const commandMsg = await worker.command('slim.cyclePreset')
  assert.match(String(commandMsg), /Cross-Model Code Review/)

  const afterCycle = await worker.request('slim.getState')
  assert.equal(afterCycle.settings.activePreset, 'code-review')
  assert.equal(afterCycle.settings.oracleAgent, 'codex')

  assert.deepEqual(worker.refusals, [])
  await worker.deactivate()
})

test('dispatchRole routes explorer/fixer and injects selected workflow template', async () => {
  let seq = 0
  const host = createBaseHost({
    'agent.launch': () => ({ terminalId: `term-${++seq}` }),
  })
  const worker = await mountWorker(main, { host })

  const afterExplorer = await worker.request('slim.dispatchRole', {
    role: 'explorer',
    task: 'Map the authentication module',
    workflowId: 'codemap',
  })
  assert.equal(afterExplorer.recentDispatches.length, 1)
  assert.equal(afterExplorer.recentDispatches[0].agent, 'antigravity')
  assert.equal(afterExplorer.recentDispatches[0].workflowId, 'codemap')

  const afterFixer = await worker.request('slim.dispatchRole', {
    role: 'fixer',
    task: 'Refactor token parser without changing behavior',
    workflowId: 'simplify',
  })
  assert.equal(afterFixer.recentDispatches.length, 2)
  assert.equal(afterFixer.recentDispatches[0].agent, 'codex')
  assert.equal(afterFixer.recentDispatches[0].workflowId, 'simplify')

  const launches = host.callsOf('agent.launch') as { agent: string; prompt: string }[]
  assert.equal(launches.length, 2)
  assert.equal(launches[0].agent, 'antigravity')
  assert.match(launches[0].prompt, /## Codemap Workflow Discipline/)
  assert.match(launches[0].prompt, /slim_codemap_scan/)
  assert.equal(launches[1].agent, 'codex')
  assert.match(launches[1].prompt, /## Code Simplification Discipline/)

  assert.deepEqual(worker.refusals, [])
  await worker.deactivate()
})

test('startCouncil spawns Codex and Antigravity, collects terminal output, and synthesizes report', async () => {
  let wtSeq = 0
  let termSeq = 0
  const host = createBaseHost({
    'workspace.create': (params: { agent?: string }) => ({
      workspaceId: `ws-seat-${++wtSeq}`,
      terminalId: `seat-term-${params.agent ?? ++termSeq}`,
    }),
    'agent.launch': (params: { agent: string }) => ({
      terminalId: `synth-term-${params.agent}`,
    }),
    'terminal.read': (params: { terminalId: string }) => {
      if (params.terminalId === 'seat-term-codex') {
        return {
          lines: ['Codex verdict: Use optimistic locking on row version.'],
          truncated: false,
        }
      }
      if (params.terminalId === 'seat-term-antigravity') {
        return {
          lines: ['Antigravity verdict: Add retry backoff + idempotency key.'],
          truncated: false,
        }
      }
      return { lines: [], truncated: false }
    },
  })

  const worker = await mountWorker(main, { host })

  const started = await worker.request('slim.startCouncil', {
    question: 'Should we use optimistic locking or distributed locks?',
    workflowId: 'verification',
  })
  assert.deepEqual(worker.refusals, [])
  assert.deepEqual(worker.logs, [])
  assert.equal(started.workspace?.kind, 'worktree')
  assert.ok(started.councilRun)
  assert.equal(started.councilRun.workflowId, 'verification')
  assert.equal(started.councilRun.seats.length, 2)
  assert.equal(started.councilRun.seats[0].terminalId, 'seat-term-codex')
  assert.equal(started.councilRun.seats[1].terminalId, 'seat-term-antigravity')

  await worker.emit('agent.status.changed', {
    workspaceId: 'ws-seat-1',
    paneKey: 'p1',
    terminalId: 'seat-term-codex',
    state: 'done',
    receivedAt: 100,
  })
  await worker.emit('agent.status.changed', {
    workspaceId: 'ws-seat-2',
    paneKey: 'p2',
    terminalId: 'seat-term-antigravity',
    state: 'done',
    receivedAt: 200,
  })

  assert.equal(host.callsOf('notifications.show').length, 1)

  const afterDone = await worker.request('slim.getState')
  assert.match(afterDone.councilRun?.seats[0].outputDigest ?? '', /optimistic locking/)
  assert.match(afterDone.councilRun?.seats[1].outputDigest ?? '', /idempotency key/)

  const synthesized = await worker.request('slim.synthesizeCouncil')
  assert.equal(synthesized.councilRun?.synthesizerTerminalId, 'synth-term-antigravity')

  const launches = host.callsOf('agent.launch') as { agent: string; prompt: string }[]
  assert.equal(launches.length, 1)
  assert.equal(launches[0].agent, 'antigravity')
  assert.match(launches[0].prompt, /## Council Response/)
  assert.match(launches[0].prompt, /Codex verdict:/)
  assert.match(launches[0].prompt, /Antigravity verdict:/)

  assert.deepEqual(worker.refusals, [])
  await worker.deactivate()
})

test('interview flow parses <interview_state>, submits answers, and hands off to deepwork', async () => {
  let launchCount = 0
  let round = 1
  const host = createBaseHost({
    'agent.launch': () => ({ terminalId: `int-term-${++launchCount}` }),
    'workspace.create': (params: { agent?: string }) => ({
      workspaceId: 'ws-deepwork',
      terminalId: `dw-term-${params.agent ?? 'fixer'}`,
    }),
    'terminal.sendText': () => ({ accepted: true }),
    'terminal.read': () => {
      if (round === 1) {
        return {
          lines: [
            'Drafting spec...',
            '<interview_state>',
            JSON.stringify({
              title: 'async-job-replay',
              summary: '# Introduction\nReplay queue draft.',
              questions: [
                {
                  id: 'q-storage',
                  question: 'Which persistence backend?',
                  options: ['SQLite', 'JSONL'],
                  suggested: 'SQLite',
                },
              ],
            }),
            '</interview_state>',
          ],
          truncated: false,
        }
      }
      return {
        lines: [
          '<interview_state>',
          JSON.stringify({
            title: 'async-job-replay',
            summary: '# Introduction\nReplay queue backed by SQLite.',
            questions: [],
          }),
          '</interview_state>',
        ],
        truncated: false,
      }
    },
  })

  const worker = await mountWorker(main, { host })

  const started = await worker.request('slim.startInterview', {
    idea: 'Async job queue with replay support',
    agent: 'antigravity',
  })
  assert.equal(started.interview?.status, 'asking')
  assert.equal(started.interview?.terminalId, 'int-term-1')

  // Simulate round 1 output ready
  await worker.emit('agent.status.changed', {
    workspaceId: 'ws-main',
    paneKey: 'p-int',
    terminalId: 'int-term-1',
    state: 'waiting',
    receivedAt: 100,
  })

  const round1 = await worker.request('slim.getState')
  assert.equal(round1.interview?.status, 'awaiting_answers')
  assert.equal(round1.interview?.questions.length, 1)
  assert.equal(round1.interview?.questions[0].suggested, 'SQLite')

  // Submit answers -> sends follow-up via terminal.sendText
  round = 2
  const submitted = await worker.request('slim.submitInterviewAnswers', {
    answers: { 'q-storage': 'SQLite' },
    extraNote: 'Keep recovery deterministic.',
  })
  assert.equal(submitted.interview?.round, 2)
  assert.equal(host.callsOf('terminal.sendText').length, 1)

  await worker.emit('agent.status.changed', {
    workspaceId: 'ws-main',
    paneKey: 'p-int',
    terminalId: 'int-term-1',
    state: 'done',
    receivedAt: 200,
  })

  const completed = await worker.request('slim.getState')
  assert.equal(completed.interview?.status, 'completed')
  assert.match(completed.interview?.specMarkdown ?? '', /backed by SQLite/)

  // Implement using deepwork
  const dispatched = await worker.request('slim.implementInterview', {
    mode: 'deepwork',
  })
  assert.equal(dispatched.recentDispatches.length, 1)
  assert.equal(dispatched.recentDispatches[0].workflowId, 'deepwork')
  assert.equal(dispatched.recentDispatches[0].agent, 'codex')
  assert.equal(host.callsOf('workspace.create').length, 1)

  assert.deepEqual(worker.refusals, [])
  await worker.deactivate()
})

test('startCouncil falls back to agent.launch cleanly on folder workspaces', async () => {
  let seq = 0
  const host = mockHost({
    results: {
      'workspace.readContext': {
        workspaceId: 'ws-folder',
        branch: '',
        displayName: 'notes-folder',
        terminals: [],
      },
      'workspace.list': {
        workspaces: [
          {
            id: 'ws-folder',
            kind: 'folder',
            name: 'notes-folder',
            projectId: null,
            path: 'C:\\notes-folder',
            branch: null,
            hostId: 'local',
          },
        ],
        truncated: false,
      },
      'agents.list': { agents: [] },
      'statusBar.update': { ok: true },
      'agent.launch': (params: { agent: string }) => ({
        terminalId: `folder-${params.agent}-${++seq}`,
      }),
    },
  })

  const worker = await mountWorker(main, { host })
  const res = await worker.request('slim.startCouncil', {
    question: 'Compare abstract phrasing options',
  })
  assert.equal(host.callsOf('workspace.create').length, 0)
  assert.equal(res.councilRun?.seats.length, 2)
  assert.equal(res.councilRun?.seats[0].workspaceId, 'ws-folder')
  assert.equal(res.councilRun?.seats[1].workspaceId, 'ws-folder')
  assert.deepEqual(worker.refusals, [])
  await worker.deactivate()
})

test('refreshModels caches CLI catalogs and launches roles, council worktrees, and chat sessions with --model and --effort', async () => {
  const cliInvocations: string[][] = []
  setCliRunnerForTests(async (args) => {
    cliInvocations.push([...args])
    const [group, sub] = args
    if (group === 'agent' && sub === 'models') {
      const agentIdx = args.indexOf('--agent')
      const agent = agentIdx >= 0 ? args[agentIdx + 1] : 'codex'
      if (agent === 'codex') {
        return JSON.stringify({
          ok: true,
          result: {
            models: [
              {
                id: 'gpt-6.2-astra',
                label: 'GPT-6.2-Astra',
                efforts: [
                  { value: 'high', label: 'High' },
                  { value: 'xhigh', label: 'Extra High' },
                ],
                defaultEffort: 'high',
              },
            ],
          },
        })
      }
      return JSON.stringify({
        ok: true,
        result: {
          models: [
            {
              id: 'gemini-4-hydrogen',
              label: 'Gemini 4 Hydrogen',
              efforts: [{ value: 'xhigh', label: 'Extra' }],
              defaultEffort: 'medium',
            },
          ],
        },
      })
    }

    if (group === 'worktree' && sub === 'create') {
      const agentIdx = args.indexOf('--agent')
      const agent = agentIdx >= 0 ? args[agentIdx + 1] : 'codex'
      return JSON.stringify({
        ok: true,
        result: {
          workspace: { id: `wt-${agent}` },
          launch: {
            outcome: {
              kind: 'chat',
              handle: `orca_session_id:chat-${agent}-1`,
            },
          },
        },
      })
    }

    if (group === 'agent' && sub === 'launch') {
      const agentIdx = args.indexOf('--agent')
      const agent = agentIdx >= 0 ? args[agentIdx + 1] : 'codex'
      return JSON.stringify({
        ok: true,
        result: {
          launch: {
            outcome: {
              kind: 'chat',
              handle: `orca_session_id:chat-${agent}-direct`,
            },
          },
        },
      })
    }

    if (group === 'agent' && sub === 'read') {
      return JSON.stringify({
        ok: true,
        result: {
          entries: [
            {
              role: 'assistant',
              text: '<interview_state>{"title":"cli-spec","summary":"# Spec","questions":[{"id":"q1","question":"Keep retries?","options":["Yes","No"],"suggested":"Yes"}]}</interview_state>',
            },
          ],
        },
      })
    }

    if (group === 'agent' && sub === 'send') {
      return JSON.stringify({ ok: true, result: { accepted: true } })
    }

    throw new Error(`Unexpected CLI args: ${args.join(' ')}`)
  })

  const host = createBaseHost()
  const worker = await mountWorker(main, { host })
  try {
    const refreshed = await worker.request('slim.refreshModels')
    assert.equal(refreshed.modelCatalogs.codex[0]?.id, 'gpt-6.2-astra')
    assert.equal(
      refreshed.modelCatalogs.antigravity[0]?.id,
      'gemini-4-hydrogen',
    )

    await worker.request('slim.updateSetting', {
      key: 'councilAntigravityModel',
      value: 'gemini-4-hydrogen',
    })
    await worker.request('slim.updateSetting', {
      key: 'councilAntigravityEffort',
      value: 'xhigh',
    })

    const council = await worker.request('slim.startCouncil', {
      question: 'Verify CLI model forwarding',
    })
    assert.equal(council.councilRun?.seats[0].model, 'gpt-6.2-astra')
    assert.equal(council.councilRun?.seats[0].effort, 'high')
    assert.equal(
      council.councilRun?.seats[0].terminalId,
      'orca_session_id:chat-codex-1',
    )
    assert.equal(council.councilRun?.seats[1].model, 'gemini-4-hydrogen')
    assert.equal(council.councilRun?.seats[1].effort, 'xhigh')

    const codexWtCall = cliInvocations.find(
      (a) => a[0] === 'worktree' && a.includes('codex'),
    )
    assert.ok(codexWtCall)
    assert.ok(codexWtCall.includes('--project'))
    assert.ok(codexWtCall.includes('proj-1'))
    assert.ok(codexWtCall.includes('--model'))
    assert.ok(codexWtCall.includes('gpt-6.2-astra'))
    assert.ok(codexWtCall.includes('--effort'))
    assert.ok(codexWtCall.includes('high'))

    const interview = await worker.request('slim.startInterview', {
      idea: 'CLI chat interview test',
      agent: 'codex',
      model: 'gpt-6.2-astra',
      effort: 'xhigh',
    })
    assert.equal(
      interview.interview?.terminalId,
      'orca_session_id:chat-codex-direct',
    )
    assert.equal(interview.interview?.interviewerModel, 'gpt-6.2-astra')

    const collected = await worker.request('slim.collectInterview')
    assert.equal(collected.interview?.status, 'awaiting_answers')
    assert.equal(collected.interview?.questions[0]?.id, 'q1')

    await worker.request('slim.submitInterviewAnswers', {
      answers: { q1: 'Yes' },
    })
    const sendCall = cliInvocations.find(
      (a) => a[0] === 'agent' && a[1] === 'send',
    )
    assert.ok(sendCall)
    assert.equal(sendCall[2], 'orca_session_id:chat-codex-direct')

    assert.deepEqual(worker.refusals, [])
  } finally {
    setCliRunnerForTests(null)
    await worker.deactivate()
  }
})

test('bot office RPCs list bots, load/open chats, send mail, hand off interview/council, and attach slim_tools', async () => {
  const cliCalls: string[][] = []
  setCliRunnerForTests(async (args) => {
    cliCalls.push([...args])
    const [group, sub, third] = args
    if (group === 'bot' && sub === 'list') {
      return JSON.stringify({
        ok: true,
        result: {
          bots: [
            {
              name: 'pm',
              purpose: 'Engineering coordinator',
              address: 'bot:pm',
              agent: 'antigravity',
            },
            {
              name: 'explorer',
              purpose: 'Read-only scout',
              address: 'bot:explorer',
              agent: 'antigravity',
            },
          ],
        },
      })
    }
    if (group === 'bot' && sub === 'chats' && third === 'open') {
      return JSON.stringify({ ok: true, result: { opened: true } })
    }
    if (group === 'bot' && sub === 'chats') {
      return JSON.stringify({
        ok: true,
        result: {
          chats: [
            {
              id: 'chat:orca_session_id:pm-1',
              title: 'Sprint planning',
              lastSaid: 'Ready for handoff.',
            },
          ],
        },
      })
    }
    if (group === 'bot' && sub === 'tools' && third === 'add') {
      return JSON.stringify({ ok: true, result: { added: true } })
    }
    if (group === 'orchestration' && sub === 'send') {
      return JSON.stringify({ ok: true, result: { delivered: true } })
    }
    if (group === 'agent' && sub === 'launch') {
      return JSON.stringify({
        ok: true,
        result: {
          launch: { outcome: { kind: 'chat', handle: 'orca_session_id:int-1' } },
        },
      })
    }
    throw new Error(`Unexpected CLI args: ${args.join(' ')}`)
  })

  const host = createBaseHost({
    'agent.launch': () => ({ terminalId: 'term-1' }),
    'workspace.create': () => ({ workspaceId: 'ws-1', terminalId: 'term-wt' }),
  })
  const worker = await mountWorker(main, { host })
  try {
    const withBots = await worker.request('slim.refreshBots')
    assert.equal(withBots.bots.length, 2)
    assert.equal(withBots.bots[0].name, 'pm')

    const withChats = await worker.request('slim.loadBotChats', { botName: 'pm' })
    assert.equal(withChats.botChats.pm?.length, 1)
    assert.equal(withChats.botChats.pm?.[0].id, 'chat:orca_session_id:pm-1')

    const opened = await worker.request('slim.openBotChat', {
      botName: 'pm',
      chatId: 'chat:orca_session_id:pm-1',
    })
    assert.equal(opened.opened, true)

    const sent = await worker.request('slim.sendToBot', {
      toBot: 'pm',
      type: 'handoff',
      subject: 'Kick off auth refactor',
      body: 'Please coordinate explorer and fixer.',
      newChat: true,
    })
    assert.equal(sent.officeHistory.length, 1)
    assert.equal(sent.officeHistory[0].toBot, 'pm')
    assert.equal(sent.officeHistory[0].status, 'sent')

    const sendCall = cliCalls.find(
      (a) => a[0] === 'orchestration' && a[1] === 'send',
    )
    assert.ok(sendCall)
    assert.ok(sendCall.includes('bot:pm'))
    assert.ok(sendCall.includes('--chat'))
    assert.ok(sendCall.includes('new'))

    await worker.request('slim.startInterview', {
      idea: 'Multi-bot office workflow',
      agent: 'antigravity',
    })
    const handedInterview = await worker.request('slim.handoffInterviewToBot', {
      toBot: 'pm',
    })
    assert.equal(handedInterview.officeHistory.length, 2)
    assert.match(handedInterview.officeHistory[0].subject, /Spec Handoff/)

    const attached = await worker.request('slim.attachSlimToolsToBot', {
      botName: 'explorer',
    })
    assert.equal(attached.attached, true)
    assert.match(attached.command, /smartfetch-server\.mjs/)

    assert.deepEqual(worker.refusals, [])
  } finally {
    setCliRunnerForTests(null)
    await worker.deactivate()
  }
})

test('initGovernanceFiles and provisionBotRole scaffold REVIEW.md, PAPER_STATE.md, domain skills, and skills.json', async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'slim-office-v4-'))
  const wsDir = path.join(tempRoot, 'workspace')
  const botsRoot = path.join(tempRoot, 'bots')
  const codexSkillsRoot = path.join(tempRoot, 'codex-skills')

  // Prepare fake local Chinese/space bot folder & subset of nature-* skills
  const fixerBotDir = path.join(botsRoot, 'write-and-code')
  fs.mkdirSync(fixerBotDir, { recursive: true })
  fs.writeFileSync(
    path.join(fixerBotDir, 'bot.json'),
    JSON.stringify({ id: 'bot-fix-1', name: '执笔者write and code', agent: 'codex' }),
    'utf8',
  )
  for (const s of ['nature-writing', 'nature-figure', 'nature-shared']) {
    const dir = path.join(codexSkillsRoot, s)
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, 'SKILL.md'), `---\nname: ${s}\n---\n`, 'utf8')
  }

  setProvisionPathsForTests({ botsRoot, codexSkillsRoot })
  setCliRunnerForTests(async (args) => {
    if (args[0] === 'bot' && args[1] === 'list') {
      return JSON.stringify({
        ok: true,
        result: {
          bots: [
            {
              name: '主管pi',
              id: 'bot-pi-1',
              purpose: 'Research PI',
              address: 'bot:主管pi',
              agent: 'codex',
            },
            {
              name: '执笔者write and code',
              id: 'bot-fix-1',
              purpose: 'Algorithm optimizer and LaTeX writer',
              address: 'bot:执笔者write and code',
              agent: 'codex',
            },
          ],
        },
      })
    }
    throw new Error(`Unexpected CLI args: ${args.join(' ')}`)
  })

  const host = createBaseHost({
    'workspace.list': {
      workspaces: [
        {
          id: 'ws-main',
          kind: 'worktree',
          name: 'ral-paper',
          projectId: 'proj-1',
          path: wsDir,
          branch: 'main',
          hostId: 'local',
        },
      ],
      truncated: false,
    },
  })
  const worker = await mountWorker(main, { host })
  try {
    // 1. Initialize governance + shared memory in workspace (non-destructive)
    const gov1 = await worker.request('slim.initGovernanceFiles', {
      mode: 'cv-robotics',
      overwrite: false,
    })
    assert.equal(gov1.written.length, 2)
    assert.equal(gov1.skipped.length, 0)
    assert.equal(fs.existsSync(path.join(wsDir, 'REVIEW.md')), true)
    assert.equal(fs.existsSync(path.join(wsDir, 'PAPER_STATE.md')), true)
    assert.match(
      fs.readFileSync(path.join(wsDir, 'REVIEW.md'), 'utf8'),
      /IEEE RA-L/,
    )

    const gov2 = await worker.request('slim.initGovernanceFiles', {
      mode: 'cv-robotics',
      overwrite: false,
    })
    assert.equal(gov2.written.length, 0)
    assert.equal(gov2.skipped.length, 2)

    // 2. Provision cv-robotics fixer role into Chinese/space local bot matched via bot.json
    const prov = await worker.request('slim.provisionBotRole', {
      modeId: 'cv-robotics',
      roleBotName: 'fixer',
      targetBotName: '执笔者write and code',
      includeSoul: true,
      includeSkills: true,
      mountNatureSkills: true,
    })
    assert.equal(prov.botDir, fixerBotDir)
    assert.equal(
      fs.existsSync(
        path.join(fixerBotDir, '.agents', 'skills', 'cv-nav-algo-optimizer', 'SKILL.md'),
      ),
      true,
    )
    assert.equal(
      fs.existsSync(
        path.join(fixerBotDir, '.agents', 'skills', 'ral-latex-manuscript', 'SKILL.md'),
      ),
      true,
    )
    assert.deepEqual(prov.mountedNatureSkills, [
      'nature-writing',
      'nature-figure',
      'nature-shared',
    ])
    const skillsJson = JSON.parse(
      fs.readFileSync(path.join(fixerBotDir, '.agents', 'skills.json'), 'utf8'),
    ) as { entries: { path: string; include_only: string[] }[] }
    assert.equal(skillsJson.entries[0].path, '~/.codex/skills')
    assert.deepEqual(skillsJson.entries[0].include_only, [
      'nature-writing',
      'nature-figure',
      'nature-shared',
    ])
    const soulText = fs.readFileSync(path.join(fixerBotDir, 'SOUL.md'), 'utf8')
    assert.match(soulText, /"bot:执笔者write and code"/)
    assert.match(soulText, /"bot:主管pi"/)
    assert.match(soulText, /REVIEW\.md/)

    // 3. Verify dev mode scaffolds REVIEW.md + PROJECT_STATE.md + RUNBOOK.md and provisions ops role
    const devWsDir = path.join(tempRoot, 'dev-workspace')
    const devHost = createBaseHost({
      'workspace.readContext': {
        workspaceId: 'ws-dev',
        branch: 'main',
        displayName: 'app-repo',
        terminals: [],
      },
      'workspace.list': {
        workspaces: [
          {
            id: 'ws-dev',
            kind: 'worktree',
            name: 'app-repo',
            projectId: 'proj-2',
            path: devWsDir,
            branch: 'main',
            hostId: 'local',
          },
        ],
        truncated: false,
      },
    })
    const devWorker = await mountWorker(main, { host: devHost })
    try {
      const devGov = await devWorker.request('slim.initGovernanceFiles', {
        mode: 'dev',
        overwrite: false,
      })
      assert.equal(devGov.written.length, 3)
      assert.equal(fs.existsSync(path.join(devWsDir, 'REVIEW.md')), true)
      assert.equal(fs.existsSync(path.join(devWsDir, 'PROJECT_STATE.md')), true)
      assert.equal(fs.existsSync(path.join(devWsDir, 'RUNBOOK.md')), true)
      assert.match(
        fs.readFileSync(path.join(devWsDir, 'PROJECT_STATE.md'), 'utf8'),
        /Runnable Verification Matrix/,
      )

      const opsProv = await devWorker.request('slim.provisionBotRole', {
        modeId: 'dev',
        roleBotName: 'ops',
        targetBotName: 'ops',
        includeSoul: true,
        includeSkills: true,
      })
      assert.equal(
        fs.existsSync(
          path.join(opsProv.botDir, '.agents', 'skills', 'sw-runtime-qa-ops', 'SKILL.md'),
        ),
        true,
      )
      assert.match(
        fs.readFileSync(path.join(opsProv.botDir, 'SOUL.md'), 'utf8'),
        /RUNBOOK\.md/,
      )
      assert.deepEqual(devWorker.refusals, [])
    } finally {
      await devWorker.deactivate()
    }

    assert.deepEqual(worker.refusals, [])
  } finally {
    setCliRunnerForTests(null)
    setProvisionPathsForTests(null)
    await worker.deactivate()
    fs.rmSync(tempRoot, { recursive: true, force: true })
  }
})
