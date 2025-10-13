import { Typography } from '@douyinfe/semi-ui'
import { CLIMessage } from '../types/cli'

const { Text } = Typography

interface CommandOutputProps {
  message: CLIMessage
}

/**
 * CommandOutput Component
 * Formats and displays CLI output based on the format type
 */
const CommandOutput = ({ message }: CommandOutputProps) => {
  const { content, format, type } = message

  // Format JSON output with syntax highlighting
  const formatJSON = (jsonString: string) => {
    try {
      const parsed = JSON.parse(jsonString)
      const formatted = JSON.stringify(parsed, null, 2)

      // Simple syntax highlighting using spans
      return formatted
        .split('\n')
        .map((line, index) => {
          let highlightedLine = line

          // Highlight keys
          highlightedLine = highlightedLine.replace(
            /"([^"]+)":/g,
            '<span style="color: #0077fa; font-weight: 600;">"$1"</span>:'
          )

          // Highlight string values
          highlightedLine = highlightedLine.replace(
            /: "([^"]+)"/g,
            ': <span style="color: #52c41a;">"$1"</span>'
          )

          // Highlight numbers
          highlightedLine = highlightedLine.replace(
            /: (\d+)/g,
            ': <span style="color: #ff7875;">$1</span>'
          )

          // Highlight booleans
          highlightedLine = highlightedLine.replace(
            /: (true|false)/g,
            ': <span style="color: #fa8c16;">$1</span>'
          )

          return (
            <div key={index} dangerouslySetInnerHTML={{ __html: highlightedLine }} />
          )
        })
    } catch {
      return content
    }
  }

  // Render based on format type
  if (type === 'error') {
    return (
      <div style={{
        backgroundColor: '#fff1f0',
        border: '1px solid #ffccc7',
        borderRadius: '4px',
        padding: '12px',
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#cf1322'
      }}>
        <Text style={{ color: '#cf1322' }}>{content}</Text>
      </div>
    )
  }

  if (format === 'json') {
    return (
      <div style={{
        backgroundColor: '#f5f5f5',
        border: '1px solid #d9d9d9',
        borderRadius: '4px',
        padding: '12px',
        fontFamily: 'Monaco, Menlo, "Courier New", monospace',
        fontSize: '13px',
        lineHeight: '1.6',
        overflow: 'auto',
        maxHeight: '500px'
      }}>
        {formatJSON(content)}
      </div>
    )
  }

  if (format === 'code') {
    return (
      <div style={{
        backgroundColor: '#f5f5f5',
        border: '1px solid #d9d9d9',
        borderRadius: '4px',
        padding: '12px',
        fontFamily: 'Monaco, Menlo, "Courier New", monospace',
        fontSize: '13px',
        lineHeight: '1.6',
        overflow: 'auto',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word'
      }}>
        <Text style={{ fontFamily: 'inherit' }}>{content}</Text>
      </div>
    )
  }

  // Default text format
  return (
    <div style={{
      padding: '8px 0',
      lineHeight: '1.6',
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word'
    }}>
      <Text>{content}</Text>
    </div>
  )
}

export default CommandOutput
