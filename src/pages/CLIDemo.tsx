import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, Button, Space, Typography, Divider, Layout, Avatar } from '@douyinfe/semi-ui'
import { IconTerminal, IconDelete, IconCode, IconList, IconSearch, IconArrowLeft, IconStop } from '@douyinfe/semi-icons'
import { CLIMessage, PresetCommand } from '../types/cli'
import CLIChat from '../components/CLIChat'

const { Title, Text } = Typography
const { Header, Content } = Layout

// Preset commands for quick testing
const PRESET_COMMANDS: PresetCommand[] = [
  {
    id: '1',
    label: 'Simple Math',
    command: "What's 2+2?",
    description: 'Test basic CLI execution',
    icon: 'chart'
  },
  {
    id: '2',
    label: 'List Files',
    command: 'List all TypeScript files in the src directory',
    description: 'Use Read tool to list files',
    icon: 'list'
  },
  {
    id: '3',
    label: 'Hello World',
    command: 'Hello! Can you introduce yourself?',
    description: 'Test conversation',
    icon: 'code'
  },
  {
    id: '4',
    label: 'Project Info',
    command: 'What kind of project is this? Read package.json and tell me.',
    description: 'Test file reading',
    icon: 'code'
  }
]


const CLIDemo = () => {
  const navigate = useNavigate()
  const [messages, setMessages] = useState<CLIMessage[]>([])
  const [isExecuting, setIsExecuting] = useState(false)
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null)
  const sessionCleanupRef = useRef<(() => void) | null>(null)
  const sessionIdRef = useRef<string | null>(null)
  const currentOutputIdRef = useRef<string | null>(null)
  const sessionTerminationRef = useRef<'user' | 'clear' | 'unmount' | 'error' | null>(null)

  const appendToOutputMessage = (messageId: string | null, chunk: string) => {
    if (!messageId || !chunk) {
      return
    }

    const sanitized = chunk.replace(/\r/g, '')

    setMessages(prev =>
      prev.map(msg => {
        if (msg.id === messageId) {
          return {
            ...msg,
            content: (msg.content || '') + sanitized,
            format: 'text'
          }
        }
        return msg
      })
    )
  }

  const updateRunningMessagesStatus = (status: 'completed' | 'error') => {
    setMessages(prev =>
      prev.map(msg => (msg.status === 'running' ? { ...msg, status } : msg))
    )
  }

  const appendSystemMessage = (content: string, status: 'completed' | 'error' = 'completed') => {
    const message: CLIMessage = {
      id: `sys-${Date.now()}`,
      type: 'output',
      content,
      timestamp: new Date(),
      format: 'text',
      status,
      role: 'assistant'
    }

    setMessages(prev => [...prev, message])
  }

  const resetSessionState = () => {
    sessionCleanupRef.current?.()
    sessionCleanupRef.current = null
    sessionIdRef.current = null
    currentOutputIdRef.current = null
    sessionTerminationRef.current = null
    setCurrentSessionId(null)
  }

  // Execute command with real CLI
  const executeCommand = async (command: string) => {
    const trimmed = command.trim()
    if (!trimmed) {
      return
    }

    setIsExecuting(true)

    const commandMsg: CLIMessage = {
      id: `cmd-${Date.now()}`,
      type: 'command',
      content: trimmed,
      timestamp: new Date(),
      role: 'user'
    }

    const outputMsgId = `out-${Date.now()}`
    const outputMsg: CLIMessage = {
      id: outputMsgId,
      type: 'output',
      content: '',
      timestamp: new Date(),
      format: 'text',
      status: 'running',
      role: 'assistant'
    }

    currentOutputIdRef.current = outputMsgId
    setMessages(prev => [...prev, commandMsg, outputMsg])

    try {
      if (!currentSessionId) {
        const result = await window.electron.cli.startInteractive(
          {
            command: 'claude',
            initialInput: trimmed,
            appendNewLine: true
          },
          {
            onData: (payload: { sessionId: string; data: string }) => {
              if (!sessionIdRef.current || payload.sessionId !== sessionIdRef.current) {
                return
              }

              appendToOutputMessage(currentOutputIdRef.current, payload.data)
              setIsExecuting(false)
            },
            onExit: (payload: { sessionId: string; exitCode: number; signal?: number }) => {
              if (!sessionIdRef.current || payload.sessionId !== sessionIdRef.current) {
                return
              }

              const status = payload.exitCode === 0 ? 'completed' : 'error'
              const reason = sessionTerminationRef.current

              if (reason !== 'clear' && reason !== 'unmount') {
                if (reason === 'user') {
                  appendSystemMessage('Session terminated by user.', status)
                } else if (reason === 'error') {
                  appendSystemMessage('Session terminated after an error.', 'error')
                } else {
                  appendSystemMessage(
                    `Session ended with code ${payload.exitCode}${
                      payload.signal !== undefined ? ` (signal ${payload.signal})` : ''
                    }.`,
                    status
                  )
                }
              }

              updateRunningMessagesStatus(status)
              setIsExecuting(false)
              resetSessionState()
            }
          }
        )

        if (!result.success || !result.sessionId) {
          const errorText = result.error || 'Failed to start CLI session.'
          setMessages(prev =>
            prev.map(msg =>
              msg.id === outputMsgId
                ? {
                    ...msg,
                    type: 'error',
                    content: errorText,
                    status: 'error'
                  }
                : msg
            )
          )
          setIsExecuting(false)
          return
        }

        setCurrentSessionId(result.sessionId)
        sessionIdRef.current = result.sessionId
        sessionCleanupRef.current = result.dispose ?? null
        sessionTerminationRef.current = null
      } else {
        const response = await window.electron.cli.sendInput(currentSessionId, trimmed, {
          appendNewLine: true
        })

        if (!response.success) {
          setMessages(prev =>
            prev.map(msg =>
              msg.id === outputMsgId
                ? {
                    ...msg,
                    type: 'error',
                    content: 'Failed to send input to CLI session.',
                    status: 'error'
                  }
                : msg
            )
          )
          appendSystemMessage('Failed to deliver input to CLI session.', 'error')
          if (sessionIdRef.current) {
            sessionTerminationRef.current = 'error'
            await window.electron.cli.stopSession(sessionIdRef.current)
          }
          setIsExecuting(false)
          return
        }
      }
    } catch (error) {
      console.error('CLI interaction failed:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'

      setMessages(prev =>
        prev.map(msg =>
          msg.id === outputMsgId
            ? {
                ...msg,
                type: 'error',
                content: `Error: ${errorMessage}`,
                status: 'error'
              }
            : msg
        )
      )

      appendSystemMessage(`CLI error: ${errorMessage}`, 'error')
      if (sessionIdRef.current) {
        sessionTerminationRef.current = 'error'
        try {
          await window.electron.cli.stopSession(sessionIdRef.current)
        } catch (stopError) {
          console.error('Failed to stop CLI session after error:', stopError)
          resetSessionState()
        }
      } else {
        resetSessionState()
      }
      setIsExecuting(false)
    }
  }

  // Format CLI output data
  const handleClearChat = async () => {
    if (sessionIdRef.current) {
      sessionTerminationRef.current = 'clear'
      await window.electron.cli.stopSession(sessionIdRef.current)
      resetSessionState()
    }

    resetSessionState()
    setMessages([])
    setIsExecuting(false)
  }

  const handleEndSession = async () => {
    if (!sessionIdRef.current) {
      return
    }

    sessionTerminationRef.current = 'user'
    try {
      await window.electron.cli.stopSession(sessionIdRef.current)
    } catch (error) {
      console.error('Failed to stop session manually:', error)
      appendSystemMessage('Failed to terminate session cleanly.', 'error')
      resetSessionState()
      setIsExecuting(false)
    }
  }

  const handlePresetCommand = (command: string) => {
    executeCommand(command)
  }

  useEffect(() => {
    return () => {
      if (sessionIdRef.current) {
        sessionTerminationRef.current = 'unmount'
        void window.electron.cli.stopSession(sessionIdRef.current)
      }
      sessionCleanupRef.current?.()
    }
  }, [])

  return (
    <Layout style={{ minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
      {/* Header */}
      <Header style={{
        backgroundColor: '#fff',
        borderBottom: '1px solid #e8e8e8',
        padding: '16px 24px',
        height: 'auto'
      }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <Space align="center" style={{ width: '100%', justifyContent: 'space-between' }}>
            <Space align="center">
              <Button
                icon={<IconArrowLeft />}
                type="tertiary"
                onClick={() => navigate('/')}
              >
                Back
              </Button>
              <Avatar
                size="default"
                style={{ backgroundColor: '#0077fa' }}
              >
                <IconTerminal />
              </Avatar>
              <div>
                <Title heading={3} style={{ margin: 0 }}>
                  CLI Demo - Command Visualization
                </Title>
                <Text type="tertiary" size="small">
                  Interactive CLI command execution with streaming output
                  {currentSessionId && (
                    <span style={{ marginLeft: '8px', color: '#0077fa' }}>
                      (Session: {currentSessionId.substring(0, 8)}...)
                    </span>
                  )}
                </Text>
              </div>
            </Space>
            <Space spacing="tight">
              <Button
                icon={<IconStop />}
                type="tertiary"
                onClick={handleEndSession}
                disabled={!currentSessionId}
              >
                End Session
              </Button>
              <Button
                icon={<IconDelete />}
                type="tertiary"
                onClick={handleClearChat}
                disabled={(messages.length === 0 && !currentSessionId) || isExecuting}
              >
                Clear Chat
              </Button>
            </Space>
          </Space>
        </div>
      </Header>

      {/* Main Content */}
      <Content style={{ padding: '24px' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: '280px 1fr',
            gap: '24px',
            height: 'calc(100vh - 140px)'
          }}>
            {/* Sidebar - Preset Commands */}
            <Card
              title="Preset Commands"
              headerExtraContent={
                <Text type="tertiary" size="small">Quick Actions</Text>
              }
              style={{ height: '100%', overflow: 'auto' }}
            >
              <Space vertical spacing="medium" style={{ width: '100%' }}>
                <Text type="tertiary" size="small">
                  Click any preset to execute the command:
                </Text>

                <Divider margin="8px" />

                {PRESET_COMMANDS.map((preset) => (
                  <Button
                    key={preset.id}
                    block
                    type="tertiary"
                    onClick={() => handlePresetCommand(preset.command)}
                    disabled={isExecuting}
                    icon={
                      preset.icon === 'chart' ? <IconSearch /> :
                      preset.icon === 'list' ? <IconList /> :
                      preset.icon === 'code' ? <IconCode /> :
                      <IconTerminal />
                    }
                    style={{
                      height: 'auto',
                      padding: '12px',
                      textAlign: 'left',
                      justifyContent: 'flex-start'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, marginBottom: '4px' }}>
                        {preset.label}
                      </div>
                      <div style={{
                        fontSize: '12px',
                        color: '#8c8c8c',
                        fontFamily: 'monospace',
                        marginBottom: '4px',
                        wordBreak: 'break-all'
                      }}>
                        {preset.command}
                      </div>
                      <div style={{ fontSize: '11px', color: '#bfbfbf' }}>
                        {preset.description}
                      </div>
                    </div>
                  </Button>
                ))}

                <Divider margin="8px" />

                <div style={{
                  padding: '12px',
                  backgroundColor: '#f5f5f5',
                  borderRadius: '4px',
                  fontSize: '12px',
                  lineHeight: '1.6'
                }}>
                  <Text type="tertiary" size="small">
                    <strong>Features:</strong>
                    <ul style={{ margin: '8px 0', paddingLeft: '20px' }}>
                      <li>Real-time CLI streaming from the Electron backend</li>
                      <li>Send successive prompts without leaving the session</li>
                      <li>Manual session termination and cleanup controls</li>
                      <li>Error surface for interrupted sessions</li>
                    </ul>
                  </Text>
                </div>
              </Space>
            </Card>

            {/* Main Chat Area */}
            <Card
              style={{ height: '100%', padding: 0, overflow: 'hidden' }}
              bodyStyle={{ padding: 0, height: '100%' }}
            >
              {messages.length === 0 ? (
                <div style={{
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'column',
                  gap: '16px',
                  padding: '40px',
                  textAlign: 'center'
                }}>
                  <IconTerminal size="extra-large" style={{ color: '#d9d9d9' }} />
                  <div>
                    <Title heading={4} style={{ color: '#8c8c8c', marginBottom: '8px' }}>
                      No commands yet
                    </Title>
                    <Text type="tertiary">
                      Type a CLI command below or select a preset from the sidebar to get started
                    </Text>
                  </div>
                </div>
              ) : (
                <CLIChat
                  messages={messages}
                  onSendCommand={executeCommand}
                  isExecuting={isExecuting}
                />
              )}
            </Card>
          </div>
        </div>
      </Content>
    </Layout>
  )
}

export default CLIDemo
