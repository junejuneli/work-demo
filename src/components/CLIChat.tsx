import { useState, useRef, useEffect } from 'react'
import { Button, Space, Badge, Avatar } from '@douyinfe/semi-ui'
import { IconTerminal, IconUser } from '@douyinfe/semi-icons'
import { CLIMessage } from '../types/cli'
import CommandOutput from './CommandOutput'

interface CLIChatProps {
  messages: CLIMessage[]
  onSendCommand: (command: string) => void
  isExecuting: boolean
}

/**
 * CLIChat Component
 * Custom chat interface for CLI command execution
 */
const CLIChat = ({ messages, onSendCommand, isExecuting }: CLIChatProps) => {
  const [inputValue, setInputValue] = useState('')
  const chatBottomRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = () => {
    if (inputValue.trim() && !isExecuting) {
      onSendCommand(inputValue.trim())
      setInputValue('')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Chat Messages Area */}
      <div style={{
        flex: 1,
        overflow: 'auto',
        padding: '16px',
        backgroundColor: '#fafafa'
      }}>
        {messages.map((msg) => {
          const isCommand = msg.type === 'command'

          return (
            <div
              key={msg.id}
              style={{
                display: 'flex',
                gap: '12px',
                marginBottom: '16px',
                flexDirection: isCommand ? 'row-reverse' : 'row',
                alignItems: 'flex-start'
              }}
            >
              {/* Avatar */}
              <Avatar
                size="small"
                style={{
                  backgroundColor: isCommand ? '#0077fa' : '#52c41a',
                  flexShrink: 0
                }}
              >
                {isCommand ? <IconUser /> : <IconTerminal />}
              </Avatar>

              {/* Message Content */}
              <div style={{
                flex: 1,
                maxWidth: '80%',
                alignSelf: isCommand ? 'flex-end' : 'flex-start'
              }}>
                {/* Message Header */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '6px',
                  flexDirection: isCommand ? 'row-reverse' : 'row'
                }}>
                  <span style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#8c8c8c'
                  }}>
                    {isCommand ? 'You' : 'CLI Output'}
                  </span>
                  <span style={{
                    fontSize: '11px',
                    color: '#bfbfbf'
                  }}>
                    {msg.timestamp.toLocaleTimeString()}
                  </span>
                  {msg.status && (
                    <Badge
                      count={msg.status}
                      type={
                        msg.status === 'completed'
                          ? 'success'
                          : msg.status === 'error'
                          ? 'danger'
                          : 'warning'
                      }
                      style={{ fontSize: '10px' }}
                    />
                  )}
                </div>

                {/* Message Body */}
                <div style={{ width: '100%' }}>
                  {isCommand ? (
                    <div style={{
                      backgroundColor: '#f0f6ff',
                      border: '1px solid #bdd7ff',
                      borderRadius: '8px',
                      padding: '12px 14px',
                      fontFamily: 'Monaco, Menlo, "Courier New", monospace',
                      fontSize: '13px',
                      color: '#0050b3'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <IconTerminal size="small" />
                        <span>{msg.content}</span>
                      </div>
                    </div>
                  ) : (
                    <div style={{
                      backgroundColor: '#fff',
                      border: '1px solid #e8e8e8',
                      borderRadius: '8px',
                      padding: '12px 14px'
                    }}>
                      <CommandOutput message={msg} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
        <div ref={chatBottomRef} />
      </div>

      {/* Input Area */}
      <div style={{
        borderTop: '1px solid #e8e8e8',
        padding: '16px',
        backgroundColor: '#fff'
      }}>
        <Space style={{ width: '100%' }} spacing="medium">
          <div style={{ flex: 1 }}>
            <textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Enter your command... (e.g., What's 2+2? or List all files)"
              disabled={isExecuting}
              style={{
                width: '100%',
                minHeight: '44px',
                maxHeight: '120px',
                padding: '10px 12px',
                fontSize: '14px',
                fontFamily: 'Monaco, Menlo, "Courier New", monospace',
                border: '1px solid #d9d9d9',
                borderRadius: '4px',
                resize: 'vertical',
                outline: 'none',
                transition: 'border-color 0.2s',
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#0077fa'
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#d9d9d9'
              }}
            />
          </div>
          <Button
            type="primary"
            onClick={handleSend}
            disabled={!inputValue.trim() || isExecuting}
            loading={isExecuting}
            size="large"
            style={{ minWidth: '100px' }}
          >
            {isExecuting ? 'Running...' : 'Send'}
          </Button>
        </Space>
      </div>
    </div>
  )
}

export default CLIChat
