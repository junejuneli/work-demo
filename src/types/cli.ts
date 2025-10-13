/**
 * CLI Message Types
 * Defines the structure for CLI command interactions
 */

export interface CLIMessage {
  id: string
  type: 'command' | 'output' | 'error' | 'session-created' | 'complete'
  content: string
  timestamp: Date
  format?: 'text' | 'json' | 'code'
  status?: 'running' | 'completed' | 'error'
  role?: 'user' | 'assistant'
  // Additional fields for IPC messages
  data?: any
  sessionId?: string
  exitCode?: number
  error?: string
}

export interface PresetCommand {
  id: string
  label: string
  command: string
  description: string
  icon?: string
}

export interface CLIResponse {
  success: boolean
  output: string
  format: 'text' | 'json' | 'code'
  executionTime: number
}
