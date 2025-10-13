import { spawn } from 'child_process'
import crossSpawn from 'cross-spawn'
import type { ChildProcess } from 'child_process'
import { randomUUID } from 'crypto'
import pty from 'node-pty'
import type { IPty } from 'node-pty'

// Use cross-spawn on Windows for better command execution
const spawnFunction = process.platform === 'win32' ? crossSpawn : spawn

// Track active processes by session ID
const activeProcesses = new Map<string, ChildProcess>()

// Track interactive sessions by session ID
type PtyListener = ReturnType<IPty['onData']>
type PtyExitListener = ReturnType<IPty['onExit']>

interface InteractiveSession {
  id: string
  process: IPty
  dataListener: PtyListener
  exitListener: PtyExitListener
}

const interactiveSessions = new Map<string, InteractiveSession>()

/**
 * Options for interactive CLI sessions
 */
export interface CLIInteractiveOptions {
  command?: string
  args?: string[]
  cwd?: string
  cols?: number
  rows?: number
  env?: NodeJS.ProcessEnv
  encoding?: string | null
  initialInput?: string
  appendNewLine?: boolean
}

interface InteractiveHandlers {
  onData?: (sessionId: string, chunk: string) => void
  onExit?: (sessionId: string, exitCode: number, signal?: number) => void
}

function getDefaultShell(): { command: string; args: string[] } {
  if (process.platform === 'win32') {
    return {
      command: 'powershell.exe',
      args: ['-NoLogo', '-NoProfile']
    }
  }

  const shell = process.env.SHELL || 'bash'
  return {
    command: shell,
    args: ['-l']
  }
}

function cleanupInteractiveSession(sessionId: string) {
  const session = interactiveSessions.get(sessionId)
  if (!session) {
    return
  }

  try {
    session.dataListener.dispose()
  } catch (error) {
    console.warn(`Failed to dispose data listener for session ${sessionId}:`, error)
  }

  try {
    session.exitListener.dispose()
  } catch (error) {
    console.warn(`Failed to dispose exit listener for session ${sessionId}:`, error)
  }

  interactiveSessions.delete(sessionId)
}

/**
 * CLI Options for executing Claude CLI
 */
export interface CLIOptions {
  sessionId?: string
  resume?: boolean
  permissionMode?: 'plan' | 'execute' | 'default'
  allowedTools?: string[]
  disallowedTools?: string[]
  outputFormat?: 'stream-json' | 'text'
  cwd?: string
}

/**
 * CLI Message types for IPC communication
 */
export interface CLIMessage {
  type: 'output' | 'error' | 'complete' | 'session-created'
  data?: any
  sessionId?: string
  exitCode?: number
  error?: string
}

/**
 * Build CLI arguments based on options
 */
function buildCLIArgs(command: string, options: CLIOptions): string[] {
  const args: string[] = []

  // Add resume flag if resuming an existing session
  if (options.resume && options.sessionId) {
    args.push('--resume', options.sessionId)
  }

  // Add essential flags
  args.push('--output-format', options.outputFormat || 'stream-json', '--verbose')

  // Add model for new sessions only
  if (!options.resume) {
    args.push('--model', 'sonnet')
  }

  // Add permission mode if specified (works for both new and resumed sessions)
  if (options.permissionMode && options.permissionMode !== 'default') {
    args.push('--permission-mode', options.permissionMode)
  }

  // Add allowed tools
  if (options.allowedTools && options.allowedTools.length > 0) {
    options.allowedTools.forEach(tool => {
      args.push('--allowedTools', tool)
    })
  }

  // Add disallowed tools
  if (options.disallowedTools && options.disallowedTools.length > 0) {
    options.disallowedTools.forEach(tool => {
      args.push('--disallowedTools', tool)
    })
  }

  // Add command if provided
  if (command && command.trim()) {
    args.push('--print', '--', command)
  }

  return args
}

/**
 * Execute Claude CLI with streaming output
 */
export async function executeCLI(
  command: string,
  options: CLIOptions,
  onMessage: (message: CLIMessage) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
let capturedSessionId: string | undefined = options.sessionId
    let sessionCreatedSent = false

    // Build command arguments
    const args = buildCLIArgs(command, options)

    // Working directory
    const workingDir = options.cwd || process.cwd()

    console.log('Executing Claude CLI:', 'claude', args.join(' '))
    console.log('Working directory:', workingDir)

    // Use Claude CLI from environment variable or default to 'claude'
    const claudePath = process.env.CLAUDE_CLI_PATH || 'claude'

    // Spawn the Claude process
    const claudeProcess = spawnFunction(claudePath, args, {
      cwd: workingDir,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env }
    })

    // Generate a temporary process key for tracking
    const processKey = capturedSessionId ?? `temp-${Date.now()}`
    activeProcesses.set(processKey, claudeProcess)

    // Handle stdout (streaming JSON responses)
    claudeProcess.stdout?.on('data', (data) => {
      const rawOutput = data.toString()
      console.log('CLI stdout:', rawOutput)

    const lines = rawOutput.split('\n').filter((line: string) => line.trim().length > 0)

      for (const line of lines) {
        try {
          const response = JSON.parse(line)
          console.log('Parsed JSON response:', response)

          // Capture session ID if it's in the response
          if (response.session_id && !capturedSessionId) {
            capturedSessionId = response.session_id
            console.log('Captured session ID:', capturedSessionId)

            // Update process key with captured session ID
            if (capturedSessionId && processKey !== capturedSessionId) {
              activeProcesses.delete(processKey)
              activeProcesses.set(capturedSessionId, claudeProcess)
            }

            // Send session-created event only once for new sessions
            if (!options.sessionId && !sessionCreatedSent) {
              sessionCreatedSent = true
              onMessage({
                type: 'session-created',
                sessionId: capturedSessionId
              })
            }
          }

          // Send parsed response
          onMessage({
            type: 'output',
            data: response
          })
        } catch (parseError) {
          console.log('Non-JSON response:', line)
          // If not JSON, send as raw text
          onMessage({
            type: 'output',
            data: { text: line }
          })
        }
      }
    })

    // Handle stderr
    claudeProcess.stderr?.on('data', (data) => {
      const errorOutput = data.toString()
      console.error('CLI stderr:', errorOutput)
      onMessage({
        type: 'error',
        error: errorOutput
      })
    })

    // Handle process completion
    claudeProcess.on('close', (code) => {
      console.log(`CLI process exited with code ${code}`)

      // Clean up process reference
      const finalSessionId = capturedSessionId ?? processKey
      activeProcesses.delete(finalSessionId)

      onMessage({
        type: 'complete',
        exitCode: code ?? 0,
        sessionId: capturedSessionId
      })

      if (code === 0) {
        resolve()
      } else {
        reject(new Error(`CLI exited with code ${code}`))
      }
    })

    // Handle process errors
    claudeProcess.on('error', (error) => {
      console.error('CLI process error:', error)

      // Clean up process reference on error
      const finalSessionId = capturedSessionId || processKey
      activeProcesses.delete(finalSessionId)

      onMessage({
        type: 'error',
        error: error.message
      })

      reject(error)
    })

    // Close stdin for --print mode
    if (command && command.trim()) {
      claudeProcess.stdin?.end()
    }
  })
}

/**
 * Abort an active CLI session
 */
export function abortCLI(sessionId: string): boolean {
  const process = activeProcesses.get(sessionId)
  if (process) {
    console.log(`Aborting CLI session: ${sessionId}`)
    process.kill('SIGTERM')
    activeProcesses.delete(sessionId)
    return true
  }
  return false
}

/**
 * Get list of active session IDs
 */
export function getActiveSessions(): string[] {
  return Array.from(activeProcesses.keys())
}

/**
 * Start an interactive CLI session backed by a pseudoterminal
 */
export function startInteractiveSession(
  options: CLIInteractiveOptions,
  handlers: InteractiveHandlers
): { sessionId: string } {
  const sessionId = randomUUID()

  // Resolve command and arguments (defaults to user shell)
  const { command, args } = options.command
    ? { command: options.command, args: options.args ?? [] }
    : getDefaultShell()

  const cols = options.cols ?? 80
  const rows = options.rows ?? 24
  const cwd = options.cwd || process.cwd()
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    ...options.env
  }

  if (!env.TERM) {
    env.TERM = 'xterm-256color'
  }

  try {
    const ptyProcess = pty.spawn(command, args, {
      name: env.TERM,
      cols,
      rows,
      cwd,
      env,
      encoding: options.encoding ?? 'utf8'
    })

    const dataListener = ptyProcess.onData((chunk: string) => {
      handlers.onData?.(sessionId, chunk)
    })

    const exitListener = ptyProcess.onExit(({ exitCode, signal }: { exitCode: number; signal?: number }) => {
      cleanupInteractiveSession(sessionId)
      handlers.onExit?.(sessionId, exitCode, signal)
    })

    interactiveSessions.set(sessionId, {
      id: sessionId,
      process: ptyProcess,
      dataListener,
      exitListener
    })

    if (options.initialInput && options.initialInput.length > 0) {
      const terminator = options.appendNewLine === false ? '' : '\r'
      ptyProcess.write(options.initialInput + terminator)
    }

    return { sessionId }
  } catch (error) {
    cleanupInteractiveSession(sessionId)
    throw error
  }
}

/**
 * Send input to an interactive session
 */
export function sendInputToSession(sessionId: string, input: string): boolean {
  const session = interactiveSessions.get(sessionId)
  if (!session) {
    return false
  }

  try {
    session.process.write(input)
    return true
  } catch (error) {
    console.error(`Failed to write to session ${sessionId}:`, error)
    return false
  }
}

/**
 * Resize an interactive session
 */
export function resizeInteractiveSession(sessionId: string, cols: number, rows: number): boolean {
  const session = interactiveSessions.get(sessionId)
  if (!session) {
    return false
  }

  try {
    session.process.resize(cols, rows)
    return true
  } catch (error) {
    console.error(`Failed to resize session ${sessionId}:`, error)
    return false
  }
}

/**
 * Stop an interactive session
 */
export function stopInteractiveSession(sessionId: string): boolean {
  const session = interactiveSessions.get(sessionId)
  if (!session) {
    return false
  }

  try {
    session.process.kill()
    cleanupInteractiveSession(sessionId)
    return true
  } catch (error) {
    console.error(`Failed to stop session ${sessionId}:`, error)
    return false
  }
}

/**
 * List active interactive session IDs
 */
export function getInteractiveSessionIds(): string[] {
  return Array.from(interactiveSessions.keys())
}
