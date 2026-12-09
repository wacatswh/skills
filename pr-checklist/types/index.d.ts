export type CheckStatus = 'pending' | 'running' | 'pass' | 'fail' | 'warn' | 'unavailable'
export type Check = { name: string; status: CheckStatus; tries: number; maxTries: number; note?: string }
export type Board = { title: string; checks: Check[] }

declare module 'claude-code' {
  interface PluginState {
    'pr-checklist': { board: Board | null; frame: number }
  }
}
