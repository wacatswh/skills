import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'pr-checklist',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: true,
    maxRows: 20,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

test('the board draws each gate and the overall state, on every surface', async ($, on) => {
  // Nothing sits beneath the plugin: these hooks stand for the engine.
  on('tool.register', (_, e) => ({ value: { tool: `mcp__pr-checklist__${e.name}` } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const answer = await $.tool.call({
    tool: 'mcp__pr-checklist__pr_checklist',
    title: 'PR Checklist',
    checks: [
      { name: 'lint check', status: 'pass', tries: 2, maxTries: 3 },
      { name: 'unit test', status: 'fail', tries: 3, maxTries: 3, note: 'Sum skips first element' },
    ],
  })
  expect(answer.result).toBe('Board updated.')

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /DRAFT PR ONLY/ }))?.text).toContain('DRAFT PR ONLY')
    expect((await ui.find({ type: 'Text', text: /lint check/ }))?.text).toContain('lint check')
    expect((await ui.find({ type: 'Text', text: /Sum skips first element/ }))?.text).toContain('Sum skips')
    expect((await ui.find({ type: 'Text', text: /1\/2 passed/ }))?.text).toContain('1/2 passed')
    await ui.unmount()
  }
})

test('a malformed board is refused', async ($, on) => {
  on('tool.register', (_, e) => ({ value: { tool: `mcp__pr-checklist__${e.name}` } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const answer = await $.tool.call({ tool: 'mcp__pr-checklist__pr_checklist', checks: [] })
  expect(answer.isError).toBe(true)
})

test('a running gate outside a turn shows as stopped, not running', async ($, on) => {
  on('tool.register', (_, e) => ({ value: { tool: `mcp__pr-checklist__${e.name}` } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.tool.call({
    tool: 'mcp__pr-checklist__pr_checklist',
    checks: [{ name: 'unit test', status: 'running', tries: 2, maxTries: 3 }],
  })

  const idle = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: false } })
  expect((await idle.find({ type: 'Text', text: /STOPPED/ }))?.text).toContain('STOPPED')
  expect(await idle.find({ type: 'Text', text: /RUNNING/ })).toBeUndefined()
  await idle.unmount()

  const live = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await live.find({ type: 'Text', text: /RUNNING/ }))?.text).toContain('RUNNING')
  await live.unmount()
})

test('a Go repo missing golangci-lint is told how to install it', async ($, on) => {
  on('tool.register', (_, e) => ({ value: { tool: `mcp__pr-checklist__${e.name}` } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('fs.list', () => ({ value: [{ name: 'go.md', kind: 'file', size: 0, mtimeMs: 0, isLink: false }] }))
  on('fs.read', () => ({
    value:
      '---\ndetect: go.mod\nrequires:\n  go: https://go.dev/doc/install\n  golangci-lint: brew install golangci-lint\n---\n# PR Checklist\n',
  }))
  on('fs.exists', (_, e) => ({ value: e.path === '/repo/go.mod' }))
  on('process.run', (_, e) => ({ value: { exitCode: e.argv[1] === 'go' ? 0 : 1, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }))
  const toasts: string[] = []
  on('ui.toast', (_, e) => (toasts.push(e.text), { value: undefined }))

  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })
  expect(toasts.length).toBe(1)
  expect(toasts[0]).toContain('golangci-lint: brew install golangci-lint')
  expect(toasts[0]).not.toContain('go: https')
})

test('an unavailable gate is drawn as not available and blocks a ready PR', async ($, on) => {
  on('tool.register', (_, e) => ({ value: { tool: `mcp__pr-checklist__${e.name}` } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.tool.call({
    tool: 'mcp__pr-checklist__pr_checklist',
    checks: [
      { name: 'unit test', status: 'pass', tries: 1, maxTries: 3 },
      { name: 'lint', status: 'unavailable', tries: 0, maxTries: 3, note: 'golangci-lint not installed' },
    ],
  })
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /not available/ }))?.text).toContain('not available')
    expect((await ui.find({ type: 'Text', text: /DRAFT PR ONLY/ }))?.text).toContain('DRAFT PR ONLY')
    await ui.unmount()
  }
})
