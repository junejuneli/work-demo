import { contextBridge, ipcRenderer } from 'electron'

// Type definitions for CLI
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

// --------- Expose some API to the Renderer process ---------
contextBridge.exposeInMainWorld('electron', {
  // Example: Send message to main process
  send: (channel: string, data: any) => {
    // Whitelist channels
    const validChannels = ['toMain']
    if (validChannels.includes(channel)) {
      ipcRenderer.send(channel, data)
    }
  },
  // Example: Receive message from main process
  on: (channel: string, func: (...args: any[]) => void) => {
    const validChannels = ['fromMain', 'main-process-message']
    if (validChannels.includes(channel)) {
      // Deliberately strip event as it includes `sender`
      const subscription = (_event: any, ...args: any[]) => func(...args)
      ipcRenderer.on(channel, subscription)

      // Return unsubscribe function
      return () => {
        ipcRenderer.removeListener(channel, subscription)
      }
    }
  },
  // Example: Invoke (request/response pattern)
  invoke: (channel: string, ...args: any[]) => {
    const validChannels = ['getAppVersion']
    if (validChannels.includes(channel)) {
      return ipcRenderer.invoke(channel, ...args)
    }
  },
  // CLI API
  cli: {
    execute: (
      command: string,
      options: CLIOptions,
      onMessage: (message: CLIMessage) => void
    ): Promise<{ success: boolean; error?: string }> => {
      const listener = (_event: any, message: CLIMessage) => {
        onMessage(message)
      }
      ipcRenderer.on('cli:message', listener)

      const resultPromise = ipcRenderer.invoke('cli:execute', command, options)

      resultPromise.finally(() => {
        ipcRenderer.removeListener('cli:message', listener)
      })

      return resultPromise
    },
    abort: (sessionId: string): Promise<{ success: boolean }> => {
      return ipcRenderer.invoke('cli:abort', sessionId)
    },
    startInteractive: async (
      options: CLIInteractiveOptions,
      handlers: CLIInteractiveHandlers = {}
    ): Promise<CLIInteractiveResult> => {
      const result = await ipcRenderer.invoke('cli:startInteractive', options)

      if (!result.success || !result.sessionId) {
        return result
      }

      const { sessionId } = result

      const dataListener = (
        _event: any,
        payload: { sessionId: string; data: string }
      ) => {
        if (payload.sessionId === sessionId) {
          handlers.onData?.(payload)
        }
      }

      const exitListener = (
        _event: any,
        payload: { sessionId: string; exitCode: number; signal?: number }
      ) => {
        if (payload.sessionId === sessionId) {
          handlers.onExit?.(payload)
          cleanup()
        }
      }

      const cleanup = () => {
        ipcRenderer.removeListener('cli:session-data', dataListener)
        ipcRenderer.removeListener('cli:session-exit', exitListener)
      }

      ipcRenderer.on('cli:session-data', dataListener)
      ipcRenderer.on('cli:session-exit', exitListener)

      return {
        ...result,
        dispose: cleanup
      }
    },
    sendInput: (
      sessionId: string,
      input: string,
      options?: { appendNewLine?: boolean }
    ): Promise<{ success: boolean }> => {
      const payload = options?.appendNewLine === false ? input : `${input}\r`
      return ipcRenderer.invoke('cli:sendInput', sessionId, payload)
    },
    stopSession: (sessionId: string): Promise<{ success: boolean }> => {
      return ipcRenderer.invoke('cli:stopSession', sessionId)
    },
    resizeSession: (
      sessionId: string,
      cols: number,
      rows: number
    ): Promise<{ success: boolean }> => {
      return ipcRenderer.invoke('cli:resizeSession', sessionId, cols, rows)
    }
  }
})

// --------- Preload scripts loading ---------
// DOM ready
window.addEventListener('DOMContentLoaded', () => {
  const replaceText = (selector: string, text: string) => {
    const element = document.getElementById(selector)
    if (element) {
      element.innerText = text
    }
  }

  for (const type of ['chrome', 'node', 'electron']) {
    replaceText(`${type}-version`, process.versions[type as keyof NodeJS.ProcessVersions] || '')
  }
})
