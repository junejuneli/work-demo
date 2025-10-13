import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom'
import { Layout, Avatar, Space, Typography, Button, Badge } from '@douyinfe/semi-ui'
import { IconTerminal, IconBolt, IconUser } from '@douyinfe/semi-icons'
import Home from './pages/Home'
import CLIDemo from './pages/CLIDemo'
import EmployeeDetail from './pages/EmployeeDetail'
import ChatWorkspace from './pages/ChatWorkspace'
import './App.css'

const { Header, Footer } = Layout
const { Title, Text } = Typography

function AppContent() {
  const location = useLocation()
  const isHome = location.pathname === '/'

  return (
    <Layout className="app-layout" style={{ minHeight: '100vh' }}>
      {/* Only show header on home page */}
      {isHome && (
        <Header className="app-header">
          <div className="header-content">
            <Space>
              <Avatar
                size="small"
                style={{ backgroundColor: '#7c66ff' }}
              >
                WD
              </Avatar>
              <Title heading={3} style={{ margin: 0 }}>
                Work Demo
              </Title>
            </Space>
            <Space>
              <Link to="/cli-demo">
                <Button icon={<IconTerminal />} type="primary">
                  CLI Demo
                </Button>
              </Link>
              <Link to="/employee/detail">
                <Button icon={<IconUser />} theme="solid">
                  员工详情页
                </Button>
              </Link>
              <Link to="/chat">
                <Button theme="light">
                  群聊界面
                </Button>
              </Link>
              <Badge count={0} type="danger">
                <Button icon={<IconBolt />} theme="solid">
                  Actions
                </Button>
              </Badge>
            </Space>
          </div>
        </Header>
      )}

      {/* Routes */}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/cli-demo" element={<CLIDemo />} />
        <Route path="/employee/detail" element={<EmployeeDetail />} />
        <Route path="/chat" element={<ChatWorkspace />} />
      </Routes>

      {/* Only show footer on home page */}
      {isHome && (
        <Footer className="app-footer">
          <Text type="tertiary" size="small">
            Built with Electron + React + TypeScript + Vite + Semi Design
          </Text>
        </Footer>
      )}
    </Layout>
  )
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  )
}

export default App
