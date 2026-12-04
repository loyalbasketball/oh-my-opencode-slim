import { defineCheck } from 'orca/testing'

export default defineCheck({
  empty: {
    results: {
      'workspace.readContext': {
        workspaceId: 'ws-main',
        branch: 'main',
        displayName: 'paper-project',
        terminals: [],
      },
      'workspace.list': {
        workspaces: [
          {
            id: 'ws-main',
            kind: 'worktree',
            name: 'paper-project',
            projectId: 'proj-1',
            path: 'C:\\repos\\paper-project',
            branch: 'main',
            hostId: 'local',
          },
        ],
        truncated: false,
      },
      'agents.list': { agents: [] },
    },
  },
  activeCouncilAndInterview: {
    results: {
      'workspace.readContext': {
        workspaceId: 'ws-main',
        branch: 'main',
        displayName: 'paper-project',
        terminals: [
          { id: 't-codex', title: 'Codex' },
          { id: 't-agy', title: 'Antigravity' },
        ],
      },
      'workspace.list': {
        workspaces: [
          {
            id: 'ws-main',
            kind: 'worktree',
            name: 'paper-project',
            projectId: 'proj-1',
            path: 'C:\\repos\\paper-project',
            branch: 'main',
            hostId: 'local',
          },
        ],
        truncated: false,
      },
      'agents.list': {
        agents: [
          {
            terminalId: 't-codex',
            title: 'Codex',
            agent: 'codex',
            state: 'done',
            stateStartedAt: 1700000000000,
          },
          {
            terminalId: 't-agy',
            title: 'Antigravity',
            agent: 'antigravity',
            state: 'working',
            stateStartedAt: 1700000001000,
          },
        ],
      },
    },
    storage: {
      'slim.councilRun': {
        runId: 'council-demo',
        question: 'Review the methodology section and test strategy.',
        presetId: 'research-writing',
        workflowId: 'verification',
        createdAt: 1700000000000,
        seats: [
          {
            seatId: 'council-demo-codex',
            label: 'Codex (GPT)',
            agent: 'codex',
            workspaceId: 'ws-c1',
            terminalId: 't-codex',
            state: 'done',
            updatedAt: 1700000005000,
            outputDigest: '1. Strengthen baseline ablation explanation.',
          },
          {
            seatId: 'council-demo-antigravity',
            label: 'Antigravity (Gemini)',
            agent: 'antigravity',
            workspaceId: 'ws-c2',
            terminalId: 't-agy',
            state: 'working',
            updatedAt: 1700000006000,
            outputDigest: '',
          },
        ],
      },
      'slim.interviewSession': {
        id: 'interview-demo',
        idea: 'Build a reproducible benchmark harness',
        title: 'reproducible-benchmark-harness',
        round: 1,
        interviewerAgent: 'antigravity',
        workspaceId: 'ws-main',
        terminalId: 't-agy',
        status: 'awaiting_answers',
        specMarkdown: '# Introduction\nBenchmark runner spec.',
        questions: [
          {
            id: 'q-1',
            question: 'Should results persist to SQLite or JSON lines?',
            options: ['JSONL files', 'SQLite database'],
            suggested: 'JSONL files',
          },
        ],
        rawDigest: '',
        updatedAt: 1700000007000,
      },
    },
  },
})
