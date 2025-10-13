import { useMemo } from 'react'
import {
  Layout,
  Avatar,
  Typography,
  Space,
  Button,
  Input,
  Tag,
  Badge,
  Tooltip,
  Divider,
  Tabs,
  Card,
  TextArea
} from '@douyinfe/semi-ui'
import {
  IconPlus,
  IconCommentStroked,
  IconCalendarStroked,
  IconCloudStroked,
  IconSetting,
  IconSearch,
  IconBellStroked,
  IconMoreStroked,
  IconUserGroup,
  IconFile,
  IconComponentStroked,
  IconEmoji,
  IconImage,
  IconPaperclip,
  IconSendStroked,
  IconTick
} from '@douyinfe/semi-icons'
import chatIllustration from '../ui/image.png'
import './ChatWorkspace.css'

const { Sider, Content } = Layout
const { Title, Text, Paragraph } = Typography

interface ConversationItem {
  id: string
  title: string
  subTitle: string
  time: string
  unread?: number
  tag?: string
  type?: 'robot' | 'external'
  pinned?: boolean
}

type MessageType = 'text' | 'card'

interface BaseMessage {
  id: string
  author: string
  avatar: string
  role?: string
  direction: 'left' | 'right'
  time?: string
  type: MessageType
}

interface TextMessage extends BaseMessage {
  type: 'text'
  content: string
  status?: 'read' | 'delivered'
}

interface CardMessage extends BaseMessage {
  type: 'card'
  title: string
  description: string
  editable?: boolean
}

type Message = TextMessage | CardMessage

const conversations: ConversationItem[] = [
  {
    id: 'secure-center',
    title: '账号安全中心',
    subTitle: '安全提醒通知',
    time: '22:22',
    unread: 1,
    type: 'robot'
  },
  {
    id: 'plugin-share',
    title: '多维表格插件交流群',
    subTitle: '插件小助手：限时免费体验券，用得上点这里',
    time: '14:29',
    tag: '机器人'
  },
  {
    id: 'bean-team',
    title: '豆包·火山引擎字段管理',
    subTitle: '小影：请问写的测试报告为...',
    time: '7月31日',
    tag: '项目'
  },
  {
    id: 'assistant',
    title: '李剑君的飞书助手',
    subTitle: '飞书助手：全新飞书 AI 让企业更高效',
    time: '7月10日',
    tag: '机器人'
  },
  {
    id: 'travel',
    title: '飞行社',
    subTitle: '机票人：本周机票...等你来选',
    time: '7月8日',
    type: 'robot'
  },
  {
    id: 'designer',
    title: '插画师妖怪',
    subTitle: '云文档：以微前端低代码形态点燃创作',
    time: '7月1日',
    tag: '外部',
    pinned: true
  },
  {
    id: 'mail',
    title: '邮箱助手',
    subTitle: 'Linjianjun，你的邮件绝佳',
    time: '6月6日',
    type: 'robot'
  },
  {
    id: 'today',
    title: '简洁卡片·个人任务看板',
    subTitle: '个人任务仪表盘',
    time: '5月13日',
    type: 'robot'
  }
]

const messageTimeline: (Message | { type: 'divider'; id: string; label: string })[] = [
  {
    id: 'msg-001',
    author: '云文档',
    avatar: '🐱',
    role: '外部',
    direction: 'left',
    type: 'text',
    content: '以前没用过嘛',
    status: 'read'
  },
  {
    id: 'msg-002',
    author: '插画师妖怪',
    avatar: '🧑🏻‍🎨',
    direction: 'right',
    type: 'text',
    content: '坐班的时候用过 是飞书还是啥我忘了\n也是办公的'
  },
  {
    type: 'divider',
    id: 'divider-01',
    label: '2月10日'
  },
  {
    id: 'msg-003',
    author: '下午茶1',
    avatar: '🍵',
    direction: 'left',
    role: '外部',
    type: 'card',
    title: '画了4种风格，主要在细边的区别，个人比较中意2，老大怎么看，另外还有更喜欢的地方？',
    description: '你可编辑'
  },
  {
    id: 'msg-004',
    author: '插画师妖怪',
    avatar: '🧑🏻‍🎨',
    direction: 'right',
    type: 'text',
    content: 'OK吗',
    time: '已编辑'
  }
]

const workspaceTabs = [
  { key: 'chat', label: '消息' },
  { key: 'docs', label: '云文档' }
]

function renderMessage(message: Message | { type: 'divider'; id: string; label: string }) {
  if (message.type === 'divider') {
    return (
      <Divider key={message.id} className="chat-thread__divider">
        {message.label}
      </Divider>
    )
  }

  const isRight = message.direction === 'right'

  return (
    <div
      key={message.id}
      className={`chat-message${isRight ? ' chat-message--self' : ''}`}
    >
      <Space align="start" spacing="medium">
        {!isRight && (
          <Avatar size="small" className="chat-message__avatar">
            {message.avatar}
          </Avatar>
        )}
        <Space vertical spacing="tight" align={isRight ? 'end' : 'start'}>
          <Space align="center" spacing="tight">
            <Text size="small" type="secondary">
              {message.author}
            </Text>
            {'role' in message && message.role && (
              <Tag size="small" type="light" color={message.role === '外部' ? 'orange' : 'blue'}>
                {message.role}
              </Tag>
            )}
            {message.time && (
              <Text size="small" type="tertiary">
                {message.time}
              </Text>
            )}
          </Space>
          {message.type === 'text' ? (
            <div className="chat-message__bubble">
              <Paragraph spacing="extended">{message.content}</Paragraph>
              {message.status === 'read' && (
                <Space align="center" spacing={4} className="chat-message__status">
                  <IconTick style={{ fontSize: 12 }} />
                  <Text size="small" type="tertiary">
                    已读
                  </Text>
                </Space>
              )}
            </div>
          ) : (
            <Card className="chat-message__card" bordered={false}>
              <Space vertical spacing="tight">
                <Text>{message.title}</Text>
                <div className="chat-message__illustrations">
                  {new Array(4).fill(0).map((_, index) => (
                    <img src={chatIllustration} alt={`草图 ${index + 1}`} key={index} />
                  ))}
                </div>
                <Text type="tertiary" size="small">
                  {message.description}
                </Text>
              </Space>
            </Card>
          )}
        </Space>
        {isRight && (
          <Avatar size="small" className="chat-message__avatar">
            {message.avatar}
          </Avatar>
        )}
      </Space>
    </div>
  )
}

function ChatWorkspace() {
  const tabsNode = useMemo(() => (
    <Tabs type="button" defaultActiveKey="chat" className="chat-tabs">
      {workspaceTabs.map((tab) => (
        <Tabs.TabPane tab={tab.label} itemKey={tab.key} key={tab.key} />
      ))}
    </Tabs>
  ), [])

  return (
    <div className="chat-workspace">
      <Layout className="chat-workspace__layout">
        <Sider className="chat-sider-nav">
          <Space vertical align="center" className="chat-sider-nav__top" spacing={28}>
            <Avatar shape="square" size="large" className="chat-sider-nav__logo">
              创
            </Avatar>
            <Tooltip content="新建">
              <Button icon={<IconPlus />} theme="light" className="chat-sider-nav__action" />
            </Tooltip>
          </Space>
          <Space vertical align="center" className="chat-sider-nav__menu" spacing={24}>
            <Tooltip content="消息">
              <Button icon={<IconCommentStroked />} theme="borderless" className="chat-sider-nav__menu-item chat-sider-nav__menu-item--active" />
            </Tooltip>
            <Tooltip content="日历">
              <Button icon={<IconCalendarStroked />} theme="borderless" className="chat-sider-nav__menu-item" />
            </Tooltip>
            <Tooltip content="云文档">
              <Button icon={<IconCloudStroked />} theme="borderless" className="chat-sider-nav__menu-item" />
            </Tooltip>
            <Tooltip content="应用中心">
              <Button icon={<IconComponentStroked />} theme="borderless" className="chat-sider-nav__menu-item" />
            </Tooltip>
            <Tooltip content="文件">
              <Button icon={<IconFile />} theme="borderless" className="chat-sider-nav__menu-item" />
            </Tooltip>
          </Space>
          <Space vertical align="center" className="chat-sider-nav__bottom" spacing={20}>
            <Tooltip content="通知">
              <Button icon={<IconBellStroked />} theme="borderless" className="chat-sider-nav__menu-item" />
            </Tooltip>
            <Tooltip content="设置">
              <Button icon={<IconSetting />} theme="borderless" className="chat-sider-nav__menu-item" />
            </Tooltip>
            <Avatar size="small" className="chat-sider-nav__avatar">
              李
            </Avatar>
          </Space>
        </Sider>

        <Sider className="chat-sider-list">
          <div className="chat-sider-list__header">
            <Title heading={5}>消息</Title>
            <Button icon={<IconMoreStroked />} theme="borderless" />
          </div>
          <Input
            prefix={<IconSearch />} 
            placeholder="搜索"
            className="chat-sider-list__search"
          />
          <div className="chat-sider-list__tabs">{tabsNode}</div>
          <div className="chat-conversation-list">
            {conversations.map((item) => {
              const isActive = item.id === 'designer'
              return (
                <div
                  key={item.id}
                  className={`conversation-item${isActive ? ' conversation-item--active' : ''}`}
                >
                  <Avatar shape="square" className="conversation-item__avatar">
                    {item.title.slice(0, 2)}
                  </Avatar>
                  <div className="conversation-item__content">
                    <div className="conversation-item__top">
                      <Space align="center" spacing="tight">
                        <Text strong>{item.title}</Text>
                        {item.tag && (
                          <Tag size="small" type="light" color={item.tag === '外部' ? 'orange' : 'blue'}>
                            {item.tag}
                          </Tag>
                        )}
                        {item.pinned && <IconMoreStroked className="conversation-item__pin" />}
                      </Space>
                      <Text size="small" type="tertiary">
                        {item.time}
                      </Text>
                    </div>
                    <div className="conversation-item__bottom">
                      <Text type="tertiary" size="small" ellipsis>
                        {item.subTitle}
                      </Text>
                      {item.unread && (
                        <Badge count={item.unread} type="warning" className="conversation-item__badge" />
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </Sider>

        <Content className="chat-main">
          <header className="chat-main__header">
            <Space align="center" spacing={24}>
              <Space align="center" spacing="tight">
                <Avatar size="small" className="chat-main__avatar">
                  妖
                </Avatar>
                <div>
                  <Space align="center" spacing="tight">
                    <Title heading={4} style={{ margin: 0 }}>
                      插画师妖怪
                    </Title>
                    <Tag size="small" color="purple">
                      外部
                    </Tag>
                  </Space>
                  <Text type="tertiary" size="small">
                    以微前端低代码形态点燃创作
                  </Text>
                </div>
              </Space>
            </Space>
            <Space align="center" spacing={28}>
              <Button icon={<IconUserGroup />} theme="borderless">
                成员
              </Button>
              <Button icon={<IconFile />} theme="borderless">
                云文档
              </Button>
              <Button icon={<IconMoreStroked />} theme="borderless" />
            </Space>
          </header>

          <div className="chat-main__body">
            <div className="chat-thread">
              {messageTimeline.map((message) => renderMessage(message))}
            </div>
          </div>

          <div className="chat-composer">
            <Space align="center" spacing={24} className="chat-composer__toolbar">
              <Space spacing="medium">
                <Button icon={<IconEmoji />} theme="borderless" />
                <Button icon={<IconImage />} theme="borderless" />
                <Button icon={<IconPaperclip />} theme="borderless" />
              </Space>
              <Space align="center" spacing="tight" className="chat-composer__assist">
                <Button size="small" theme="light" icon={<IconFile />}>
                  云文档
                </Button>
                <Button size="small" theme="light" icon={<IconComponentStroked />}>
                  小程序
                </Button>
              </Space>
            </Space>
            <TextArea rows={3} placeholder="发送给 插画师妖怪" className="chat-composer__input" />
            <div className="chat-composer__actions">
              <Space align="center" spacing="tight">
                <Text type="tertiary" size="small">
                  按 Enter 发送，Shift+Enter 换行
                </Text>
              </Space>
              <Button type="primary" icon={<IconSendStroked />}>发送</Button>
            </div>
          </div>
        </Content>
      </Layout>
    </div>
  )
}

export default ChatWorkspace
