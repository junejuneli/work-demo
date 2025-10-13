/// <reference types="vite/client" />

// CLI Types
interface CLIOptions {
  sessionId?: string
  resume?: boolean
  permissionMode?: 'plan' | 'execute' | 'default'
  allowedTools?: string[]
  disallowedTools?: string[]
  outputFormat?: 'stream-json' | 'text'
  cwd?: string
}

interface CLIMessage {
  type: 'output' | 'error' | 'complete' | 'session-created'
  data?: any
  sessionId?: string
  exitCode?: number
  error?: string
}

interface CLIInteractiveOptions {
  command?: string
  args?: string[]
  cwd?: string
  cols?: number
  rows?: number
  env?: Record<string, string | undefined>
  encoding?: string | null
  initialInput?: string
  appendNewLine?: boolean
}

interface CLIInteractiveHandlers {
  onData?: (payload: { sessionId: string; data: string }) => void
  onExit?: (payload: { sessionId: string; exitCode: number; signal?: number }) => void
}

interface CLIInteractiveResult {
  success: boolean
  sessionId?: string
  error?: string
  dispose?: () => void
}

// Extend Window interface to include our electron API
interface Window {
  electron: {
    send: (channel: string, data: any) => void
    on: (channel: string, func: (...args: any[]) => void) => (() => void) | undefined
    invoke: (channel: string, ...args: any[]) => Promise<any>
    cli: {
    execute: (
      command: string,
      options: CLIOptions,
      onMessage: (message: CLIMessage) => void
    ) => Promise<{ success: boolean; error?: string }>
    abort: (sessionId: string) => Promise<{ success: boolean }>
    startInteractive: (
      options: CLIInteractiveOptions,
      handlers?: CLIInteractiveHandlers
    ) => Promise<CLIInteractiveResult>
    sendInput: (
      sessionId: string,
      input: string,
      options?: { appendNewLine?: boolean }
    ) => Promise<{ success: boolean }>
    stopSession: (sessionId: string) => Promise<{ success: boolean }>
    resizeSession: (
      sessionId: string,
      cols: number,
      rows: number
    ) => Promise<{ success: boolean }>
  }
}
}
