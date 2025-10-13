import { useState, useEffect } from 'react'
import { Button, Card, Space, Typography, Layout, Badge } from '@douyinfe/semi-ui'
import { IconGithubLogo, IconBox } from '@douyinfe/semi-icons'
import '../App.css'

const { Content } = Layout
const { Title, Text, Paragraph } = Typography

function Home() {
  const [count, setCount] = useState(0)
  const [message, setMessage] = useState('')

  useEffect(() => {
    // Listen for messages from main process
    if (window.electron) {
      const unsubscribe = window.electron.on('main-process-message', (msg: string) => {
        setMessage(`Message from main process: ${msg}`)
      })

      return () => {
        if (unsubscribe) unsubscribe()
      }
    }
  }, [])

  return (
    <Content className="app-content">
      <div className="content-wrapper">
        <Card
          title="Welcome to Electron + React + Vite"
          headerExtraContent={
            <Text link icon={<IconGithubLogo />}>
              GitHub
            </Text>
          }
          className="welcome-card"
        >
          <Space vertical align="start" spacing="loose">
            <Paragraph>
              This is a modern Electron application built with:
            </Paragraph>

            <Space wrap>
              <Badge count="Electron" type="primary" />
              <Badge count="React 19" type="success" />
              <Badge count="TypeScript" type="warning" />
              <Badge count="Vite" type="danger" />
              <Badge count="Semi Design" type="tertiary" />
            </Space>

            <div className="version-info">
              <Text type="tertiary" size="small">
                <div id="chrome-version">Chrome: Loading...</div>
                <div id="node-version">Node: Loading...</div>
                <div id="electron-version">Electron: Loading...</div>
              </Text>
            </div>

            {message && (
              <Text type="success" icon={<IconBox />}>
                {message}
              </Text>
            )}
          </Space>
        </Card>

        <Card title="Interactive Demo" className="demo-card">
          <Space vertical align="center" spacing="loose" style={{ width: '100%' }}>
            <div className="counter-display">
              <Title heading={2}>{count}</Title>
            </div>

            <Space>
              <Button
                type="primary"
                onClick={() => setCount((count) => count + 1)}
                size="large"
              >
                Increment
              </Button>
              <Button
                type="secondary"
                onClick={() => setCount((count) => count - 1)}
                size="large"
              >
                Decrement
              </Button>
              <Button
                type="tertiary"
                onClick={() => setCount(0)}
                size="large"
              >
                Reset
              </Button>
            </Space>

            <Text type="tertiary">
              Click the buttons to see React state management in action
            </Text>
          </Space>
        </Card>

        <Card title="Getting Started" className="info-card">
          <Space vertical spacing="loose">
            <Paragraph>
              Edit <Text code>src/App.tsx</Text> to start building your application.
              Hot reload is enabled, so your changes will appear instantly.
            </Paragraph>

            <Paragraph>
              The app uses Semi Design components for a polished UI.
              Check out the{' '}
              <a href="https://semi.design/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--semi-color-primary)' }}>
                Semi Design documentation
              </a>{' '}
              for more components.
            </Paragraph>

            <Paragraph type="tertiary" size="small">
              Electron main process communicates with the renderer through IPC.
              Check <Text code>electron/preload.ts</Text> for the API bridge.
            </Paragraph>
          </Space>
        </Card>
      </div>
    </Content>
  )
}

export default Home
