import { useMemo } from 'react'
import {
  Layout,
  Typography,
  Space,
  Button,
  Card,
  Avatar,
  Tag,
  Divider,
  Row,
  Col,
  Progress,
  List,
  Rating
} from '@douyinfe/semi-ui'
import { IconArrowLeft, IconChevronRight } from '@douyinfe/semi-icons'
import { useNavigate } from 'react-router-dom'
import './EmployeeDetail.css'

const { Content } = Layout
const { Title, Text } = Typography

type SkillLevel = '精通' | '熟练' | '待解锁'

interface SkillItem {
  name: string
  level: SkillLevel
  percent: number
  locked?: boolean
}

interface TaskItem {
  title: string
  group: string
  time: string
  rating: number
}

const metrics = [
  { label: '已完成任务', value: '47', tone: 'default' as const },
  { label: '成功率', value: '95.7%', tone: 'success' as const },
  { label: '平均评分', value: '4.8', tone: 'warning' as const },
  { label: '响应速度', value: '2.3h', tone: 'default' as const },
  { label: '总工作时长', value: '3:25', tone: 'default' as const },
  { label: '满意度', value: '98%', tone: 'success' as const }
]

const skills: SkillItem[] = [
  { name: '文档总结', level: '精通', percent: 95 },
  { name: '格式转换', level: '精通', percent: 90 },
  { name: '多语言翻译', level: '熟练', percent: 75 },
  { name: '信息提取', level: '精通', percent: 88 },
  { name: '批量文档处理', level: '待解锁', percent: 0, locked: true }
]

const recentTasks: TaskItem[] = [
  { title: '合同文档总结', group: 'Q1销售数据分析群', time: '3分钟前', rating: 5 },
  { title: '产品说明翻译', group: '产品介绍文案群', time: '1小时前', rating: 4.5 },
  { title: '会议纪要整理', group: '周会准备群', time: '今天 09:30', rating: 5 }
]

function EmployeeDetail() {
  const navigate = useNavigate()

  const renderMetric = (metric: typeof metrics[number]) => {
    const toneStyles = {
      success: { color: '#00b42a' },
      warning: { color: '#ff7d00' },
      default: { color: '#1c1f23' }
    } as const

    return (
      <Col xs={24} sm={12} md={8} key={metric.label}>
        <div className="metric-card">
          <span className="metric-value" style={toneStyles[metric.tone]}>
            {metric.value}
          </span>
          <span className="metric-label">{metric.label}</span>
        </div>
      </Col>
    )
  }

  const skillProgress = useMemo(() => (
    skills.map((skill) => (
      <div className={`skill-item${skill.locked ? ' skill-locked' : ''}`} key={skill.name}>
        <div className="skill-header">
          <Text className="skill-name">{skill.name}</Text>
          <span className="skill-level">{skill.level}</span>
        </div>
        <Progress
          percent={skill.percent}
          stroke={skill.locked ? 'rgba(0, 119, 250, 0.4)' : '#0077fa'}
          showInfo
          format={(percent) => `${percent ?? 0}%`}
          size="small"
        />
      </div>
    ))
  ), [])

  return (
    <Content className="employee-detail-page">
      <div className="employee-detail-wrapper">
        <header className="employee-detail-header">
          <Button
            theme="borderless"
            icon={<IconArrowLeft />}
            onClick={() => navigate(-1)}
            className="header-back-button"
          >
            返回
          </Button>
          <Title heading={4} className="header-title">
            员工详情
          </Title>
        </header>

        <Space vertical spacing="loose" style={{ width: '100%' }}>
          <Card className="employee-info-card" bordered>
            <Space align="start" spacing="loose" style={{ width: '100%' }}>
              <Avatar
                size="large"
                shape="square"
                style={{ backgroundColor: '#0077fa', width: 80, height: 80, fontSize: 32, borderRadius: 8 }}
              >
                张
              </Avatar>

              <div className="employee-info-main">
                <Space align="center" spacing="medium">
                  <Title heading={3} className="employee-name">
                    张文轩
                  </Title>
                  <Tag color="blue" className="employee-level">
                    L3
                  </Tag>
                  <Tag color="light-blue" className="employee-status">
                    空闲
                  </Tag>
                </Space>

                <Text className="employee-role">文档专员</Text>

                <Space spacing="loose" className="employee-meta">
                  <Text type="tertiary">入职时间：2024-01-15</Text>
                  <Text type="tertiary">工号：EMP-2024-001</Text>
                </Space>

                <Divider margin="16px 0" />

                <Row gutter={[16, 16]}>{metrics.map(renderMetric)}</Row>
              </div>
            </Space>
          </Card>

          <Row gutter={[16, 16]} align="top">
            <Col xs={24} lg={10}>
              <Card title="技能专长" bordered className="skill-card">
                <Space vertical spacing="loose" style={{ width: '100%' }}>
                  {skillProgress}
                </Space>
              </Card>
            </Col>

            <Col xs={24} lg={14}>
              <Card
                bordered
                title="最近完成任务"
                headerExtraContent={
                  <Button
                    theme="borderless"
                    className="view-all-link"
                    icon={<IconChevronRight style={{ fontSize: 14 }} />}
                    iconPosition="right"
                  >
                    查看全部
                  </Button>
                }
                className="tasks-card"
              >
                <List
                  dataSource={recentTasks}
                  split={false}
                  renderItem={(task) => (
                    <List.Item className="task-item" key={task.title}>
                      <Space vertical align="start" spacing="tight" style={{ width: '100%' }}>
                        <Space align="center" spacing="tight" style={{ width: '100%' }}>
                          <Title heading={5} className="task-title">
                            {task.title}
                          </Title>
                          <Text type="tertiary" size="small">
                            {task.time}
                          </Text>
                        </Space>
                        <Text type="tertiary">{task.group}</Text>
                        <Rating value={task.rating} size="small" allowHalf disabled />
                      </Space>
                    </List.Item>
                  )}
                />
              </Card>
            </Col>
          </Row>

          <Space spacing="medium">
            <Button type="primary" size="large">
              单独分配任务
            </Button>
            <Button type="secondary" size="large">
              加入工作群
            </Button>
          </Space>

          <Text type="tertiary" className="employee-footer">
            工作时长 3小时25分钟 · 总计完成 47 个任务
          </Text>
        </Space>
      </div>
    </Content>
  )
}

export default EmployeeDetail
