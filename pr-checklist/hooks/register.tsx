import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import type { Board, Check } from '../types'

const board = atom({ plugin: 'pr-checklist', key: 'board' } as const, null)
const frame = atom({ plugin: 'pr-checklist', key: 'frame' } as const, 0)

const SPINNER = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏']
const LOOK = {
  pending: { icon: '□', label: 'waiting', color: 'gray' },
  running: { icon: '', label: 'running…', color: 'yellow' },
  pass: { icon: '✔', label: 'passed', color: 'green' },
  fail: { icon: '✘', label: 'failed', color: 'red' },
  warn: { icon: '!', label: 'needs human', color: 'magenta' },
} as const
const STOPPED = { icon: '■', label: 'stopped', color: 'gray' } as const
const STATUSES = ['pending', 'running', 'pass', 'fail', 'warn']

function parseBoard(input: unknown): Board | string {
  const i = input as { title?: unknown; checks?: unknown }
  if (!Array.isArray(i.checks) || i.checks.length === 0) return 'checks must be a non-empty array'
  const checks: Check[] = []
  for (const c of i.checks as Record<string, unknown>[]) {
    if (typeof c?.name !== 'string' || !STATUSES.includes(c.status as string)) {
      return `each check needs a name and a status in ${STATUSES.join('|')}`
    }
    checks.push({
      name: c.name,
      status: c.status as Check['status'],
      tries: Number(c.tries) || 0,
      maxTries: Number(c.maxTries) || 3,
      note: typeof c.note === 'string' && c.note ? c.note : undefined,
    })
  }
  return { title: typeof i.title === 'string' && i.title ? i.title : 'Raise PR Checklist', checks }
}

// The timer lives in this module copy and stops on reload, while the board in
// $.state survives it: so both a board update and a draw re-sync the spinner.
let spin: Timer | undefined

function syncSpin($: EngineInterface, b: Board | null) {
  const isRunning = b?.checks.some(c => c.status === 'running') ?? false
  if (isRunning && !spin) {
    spin = $.clock.every(120, () => update($, frame, f => (f + 1) % SPINNER.length))
  } else if (!isRunning && spin) {
    spin.cancel()
    spin = undefined
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.tool.register({
      name: 'pr_checklist',
      isDeferred: false,
      title: 'PR checklist',
      description:
        'Update the live PR checklist board pinned above the prompt. Send the WHOLE board every call: ' +
        'the title and every check with its status (pending|running|pass|fail|warn), tries so far, maxTries, ' +
        'and an optional one-line note (failure reason). Set a check to running before each try, then to its result.',
      inputSchema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          checks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                status: { type: 'string', enum: STATUSES },
                tries: { type: 'number' },
                maxTries: { type: 'number' },
                note: { type: 'string' },
              },
              required: ['name', 'status', 'tries', 'maxTries'],
            },
          },
        },
        required: ['checks'],
      },
    })
    return next(e)
  })

  on('tool.run', { tool: 'mcp__pr-checklist__pr_checklist' }, async ($, e) => {
    const parsed = parseBoard(e)
    if (typeof parsed === 'string') return { deny: parsed }

    await update($, board, () => parsed)

    syncSpin($, parsed)
    return { result: 'Board updated.' }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const b = await read($, board)
    // A gate only runs during a turn: outside one, a `running` gate is a run
    // that was interrupted or abandoned, so it shows as stopped and never spins.
    const isLive = e.props.isWorking
    syncSpin($, isLive ? b : null)
    if (e.props.hasSurvey || b === null) return next(e)

    const f = await read($, frame)
    const { Box, Button, Text } = $.ui.resolve(e)

    const total = b.checks.length
    const passed = b.checks.filter(c => c.status === 'pass').length
    const isOpen = b.checks.some(c => c.status === 'running' || c.status === 'pending')
    const isBlocked = b.checks.some(c => c.status === 'fail' || c.status === 'warn')
    const overall = isOpen
      ? isLive
        ? { label: ' RUNNING ', color: 'yellow' }
        : { label: ' STOPPED ', color: 'gray' }
      : isBlocked
        ? { label: ' DRAFT PR ONLY ', color: 'red' }
        : { label: ' READY FOR PR ', color: 'green' }

    const nameWidth = Math.max(...b.checks.map(c => c.name.length)) + 2
    const barWidth = 20
    const filled = Math.round((passed / total) * barWidth)

    return (
      <Box flexDirection="column" borderStyle="round" borderColor={overall.color} paddingX={1}>
        <Box>
          <Text bold>{b.title}  </Text>
          <Text bold color="black" backgroundColor={overall.color}>
            {overall.label}
          </Text>
        </Box>
        <Text> </Text>
        {b.checks.map(c => {
          const isSpinning = c.status === 'running' && isLive
          const look = c.status === 'running' && !isLive ? STOPPED : LOOK[c.status]
          return (
            <Box key={c.name} flexDirection="column">
              <Box>
                <Text bold color={look.color}>
                  {isSpinning ? SPINNER[f] : look.icon}{'  '}
                </Text>
                <Text bold={isSpinning} dimColor={c.status === 'pending'}>
                  {c.name.padEnd(nameWidth)}
                </Text>
                <Text color={look.color}>{look.label.padEnd(12)}</Text>
                <Text color={look.color}>{'■ '.repeat(Math.min(c.tries, c.maxTries))}</Text>
                <Text dimColor>{'□ '.repeat(Math.max(0, c.maxTries - c.tries))}</Text>
                <Text dimColor> {c.tries}/{c.maxTries}</Text>
              </Box>
              {c.note ? <Text dimColor>{'   └ '}{c.note}</Text> : null}
            </Box>
          )
        })}
        <Text> </Text>
        <Box>
          <Text color="green">{'█'.repeat(filled)}</Text>
          <Text dimColor>{'░'.repeat(barWidth - filled)}</Text>
          <Text bold>  {passed}/{total} passed  </Text>
          <Button key="clear" label="Clear" onPress={() => update($, board, () => null)} />
        </Box>
      </Box>
    )
  })
}
