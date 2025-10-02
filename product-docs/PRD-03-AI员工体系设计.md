# PRD-03: AI 员工体系设计

> **文档版本**: v3.0
> **最后更新**: 2025-10-01 09:50
> **负责人**: Product & AI Team
> **状态**: ✅ 最新
> **更新内容**: 添加可插拔架构说明

---

## 1. 设计理念

### 1.1 核心设计原则

**模拟真实公司的员工管理**

```
真实公司场景:
  ✅ 招聘员工 - 从人才市场挑选
  ✅ 支付工资 - 按任务量发工资（游戏币）
  ✅ 绩效考核 - 完成度、质量、速度
  ✅ 培养成长 - 完成任务获得经验升级
  ✅ 解雇员工 - 表现不好可以辞退

技术实现层面:
  ✅ 模型基座配置 - 每个员工用不同的 LLM
  ✅ MCP 工具调用 - 员工可以使用外部工具
  ✅ System Prompt - 定义员工性格和能力
  ✅ 输入输出规范 - 结构化的任务处理

架构特点:
  ✅ Multi-Agent 架构 - 每个员工作为独立的 Claude CLI 进程
  ✅ JSON 可插拔配置 - 员工配置全部使用 JSON 定义
  ✅ 动态加载 - 支持运行时添加新员工类型
  ✅ 扩展性强 - 未来可支持用户自定义员工
```

### 1.2 员工生命周期

```
招聘 → 入职 → 工作 → 成长 → 晋升/解雇

1. 招聘阶段
   • 老板从"人才市场"浏览候选人
   • 查看候选人简历（技能、薪资、性格）
   • 点击"招聘"支付入职费用

2. 入职阶段
   • 员工加入公司
   • 初始等级 Lv.1
   • 分配工位（UI 展示）

3. 工作阶段
   • 接收任务
   • 调用工具和 MCP
   • 产出结果

4. 成长阶段
   • 完成任务获得经验值
   • 升级解锁新技能
   • 提高工作效率

5. 晋升/解雇
   • 表现好：升职加薪
   • 表现差：老板可以辞退
```

---

## 2. 员工数据结构

### 2.1 完整员工配置

```typescript
interface Employee {
  // ========== 基础信息 ==========
  id: string                    // 唯一 ID
  templateId: string            // 模板 ID (用于识别员工类型)
  name: string                  // 姓名
  englishName: string           // 英文名
  avatar: string                // 头像 emoji
  role: string                  // 职位
  age: number                   // 年龄
  personality: string[]         // 性格标签
  motto: string                 // 座右铭

  // ========== 能力数据 ==========
  level: number                 // 等级 (1-10)
  exp: number                   // 当前经验值
  skills: {
    [skillName: string]: {
      level: number             // 技能等级 (1-5)
      description: string       // 技能描述
      unlockLevel: number       // 解锁等级
    }
  }

  // ========== 薪资和绩效 ==========
  salary: number                // 月薪 (金币)
  bonusPerTask: number          // 每任务奖金
  hireDate: number              // 入职时间
  hireCost: number              // 入职费（招聘时支付）
  totalEarnings: number         // 总收入

  stats: {
    tasksCompleted: number      // 完成任务数
    tasksSucceeded: number      // 成功任务数
    tasksFailed: number         // 失败任务数
    successRate: number         // 成功率 (%)
    avgRating: number           // 平均评分 (1-5)
    avgCompletionTime: number   // 平均完成时间 (秒)
    totalWorkTime: number       // 总工作时长 (秒)
  }

  performance: {
    thisMonth: {
      tasksCompleted: number
      earnings: number
      rating: number
    }
    lastMonth: {
      tasksCompleted: number
      earnings: number
      rating: number
    }
  }

  // ========== 技术配置 ==========
  modelConfig: {
    provider: 'anthropic' | 'openai' | 'google'
    model: string               // 模型名称
    temperature: number         // 温度
    maxTokens: number           // 最大 token
    topP: number               // top_p
  }

  systemPrompt: string          // System Prompt

  tools: Array<{
    name: string                // 工具名称
    description: string         // 工具描述
    enabled: boolean            // 是否启用
    config: Record<string, any> // 工具配置
  }>

  mcpServers: Array<{
    name: string                // MCP 服务器名称
    url: string                 // 服务器地址
    enabled: boolean            // 是否启用
    tools: string[]             // 可用工具列表
  }>

  // ========== 输入输出规范 ==========
  inputSchema: JSONSchema       // 输入数据格式
  outputSchema: JSONSchema      // 输出数据格式

  // ========== 状态 ==========
  status: 'idle' | 'working' | 'offline'
  currentTask: string | null    // 当前任务 ID

  // ========== 其他 ==========
  tags: string[]                // 标签
  createdAt: number
  updatedAt: number
}
```

---

## 3. 5个初始员工配置

详见完整配置文件，这里展示关键部分：

### 3.1 小文 - 文档专员

```yaml
基础信息:
  姓名: 小文
  英文名: Wendy
  年龄: 26岁
  性格: 细心、专业、追求完美

薪资:
  入职费: 1000 金币
  月薪: 500 金币
  任务奖金: 10 金币/任务

模型配置:
  提供商: Anthropic
  模型: claude-3-5-sonnet-20241022
  Temperature: 0.3  # 较低温度保证准确性

核心工具:
  - PDF阅读器
  - 文档转换器 (PDF/Word/MD)
  - OCR识别
  - 翻译工具

MCP服务器:
  - filesystem (read/write/list)
```

### 3.2 小数 - 数据分析师

```yaml
基础信息:
  姓名: 小数
  英文名: Data
  年龄: 28岁
  性格: 理性、严谨、喜欢数字

薪资:
  入职费: 1500 金币
  月薪: 800 金币
  任务奖金: 15 金币/任务

模型配置:
  提供商: Anthropic
  模型: claude-3-5-sonnet-20241022
  Temperature: 0.2  # 更低温度，数据分析需要精确

核心工具:
  - pandas (数据分析)
  - chart_generator (图表生成)
  - statistics (统计分析)
  - excel_processor

MCP服务器:
  - filesystem
  - python_executor
```

### 3.3 小码 - 程序员

```yaml
基础信息:
  姓名: 小码
  英文名: Code
  年龄: 25岁
  性格: 聪明、高效、追求优雅

薪资:
  入职费: 2000 金币
  月薪: 1000 金币
  任务奖金: 20 金币/任务

模型配置:
  提供商: Anthropic
  模型: claude-3-5-sonnet-20241022
  Temperature: 0.1  # 极低温度，代码需要精确

核心工具:
  - code_executor (代码执行)
  - linter (代码检查)
  - formatter (格式化)
  - git (版本控制)

MCP服务器:
  - filesystem
  - code_executor
```

### 3.4 小笔 - 文案策划

```yaml
基础信息:
  姓名: 小笔
  英文名: Pen
  年龄: 27岁
  性格: 有创意、表达清晰、感性

薪资:
  入职费: 1200 金币
  月薪: 600 金币
  任务奖金: 12 金币/任务

模型配置:
  提供商: OpenAI
  模型: gpt-4-turbo  # GPT-4创作能力强
  Temperature: 0.7   # 较高温度增加创意

核心工具:
  - style_checker (风格检查)
  - seo_optimizer (SEO优化)

MCP服务器:
  - filesystem
```

### 3.5 小研 - 研究员

```yaml
基础信息:
  姓名: 小研
  英文名: Research
  年龄: 29岁
  性格: 博学、好奇、喜欢探索

薪资:
  入职费: 1000 金币
  月薪: 500 金币
  任务奖金: 10 金币/任务

模型配置:
  提供商: Anthropic
  模型: claude-3-5-sonnet-20241022
  Temperature: 0.4

核心工具:
  - web_search (网络搜索)
  - wikipedia (维基百科)

MCP服务器:
  - web_search
```

---

## 4. 员工招聘系统

### 4.1 人才市场UI

```
┌─────────────────────────────────────────────────────────────┐
│  👥 人才市场                              [我的团队] [返回]  │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  💡 您的公司目前有 3 名员工，还可以招聘 2 名                 │
│                                                              │
│  ┌──────  推荐候选人  ────────────────────────────────┐     │
│  │                                                     │     │
│  │  ┌─────────────────────────────────────────────┐  │     │
│  │  │  👔 小文 - 文档专员                          │  │     │
│  │  │  26岁 · 3年经验                              │  │     │
│  │  │                                               │  │     │
│  │  │  擅长: 文档总结、格式转换、翻译              │  │     │
│  │  │  性格: 细心、专业、追求完美                  │  │     │
│  │  │                                               │  │     │
│  │  │  💰 薪资: 500 金币/月                        │  │     │
│  │  │  📊 初始等级: Lv.1                           │  │     │
│  │  │                                               │  │     │
│  │  │  [查看详情] [💼 招聘 (花费 1000 金币)]      │  │     │
│  │  └─────────────────────────────────────────────┘  │     │
│  │                                                     │     │
│  └─────────────────────────────────────────────────────┘     │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 4.2 招聘流程

```typescript
async function hireEmployee(employeeTemplateId: string, userId: string) {
  const template = employeeTemplates[employeeTemplateId]
  const user = await getUser(userId)

  // 1. 检查条件
  if (user.coins < template.hireCost) {
    throw new Error('金币不足')
  }

  // 2. 扣除入职费
  await deductCoins(userId, template.hireCost)

  // 3. 创建员工实例
  const newEmployee = {
    id: generateId(),
    ...template,
    level: 1,
    exp: 0,
    hireDate: Date.now(),
    stats: initialStats(),
    performance: initialPerformance()
  }

  // 4. 加入公司
  await addEmployee(userId, newEmployee)

  return newEmployee
}
```

---

## 5. 工资和绩效系统

### 5.1 月度工资结算

```typescript
async function monthlySettlement(userId: string) {
  const employees = await getEmployees(userId)

  let totalSalary = 0

  for (const emp of employees) {
    // 基本工资 + 绩效奖金
    const baseSalary = emp.salary
    const bonus = emp.performance.thisMonth.tasksCompleted * emp.bonusPerTask
    const total = baseSalary + bonus

    totalSalary += total
    emp.totalEarnings += total
  }

  // 扣除金币
  await deductCoins(userId, totalSalary)

  // 发送工资单通知
  await notifyPayroll(userId, employees, totalSalary)
}
```

### 5.2 绩效考核

```
绩效指标:
  • 任务完成数
  • 成功率 (成功任务 / 总任务)
  • 平均评分 (用户给的星级)
  • 平均完成时间

绩效等级:
  🌟 优秀 (90分以上)    - 建议晋升或加薪
  ⭐ 良好 (75-89分)     - 保持现状
  ⚠️ 一般 (60-74分)     - 需要改进
  ❌ 不合格 (<60分)     - 考虑辞退
```

### 5.3 解雇机制

```typescript
async function fireEmployee(userId: string, employeeId: string) {
  const employee = await getEmployee(employeeId)

  // 计算遣散费 = 工作时长(小时) × 10金币
  const severancePay = Math.floor(employee.stats.totalWorkTime / 3600 * 10)

  // 扣除遣散费
  await deductCoins(userId, severancePay)

  // 移除员工
  await removeEmployee(userId, employeeId)

  // 记录历史
  await addToHistory({
    type: 'fire',
    employee: employee.name,
    severancePay
  })
}
```

---

## 6. 员工成长系统

### 6.1 经验值和升级

```typescript
// 升级所需经验表
const expTable = {
  1: 0,
  2: 100,
  3: 300,
  4: 600,
  5: 1000,
  6: 1500,
  7: 2100,
  8: 2800,
  9: 3600,
  10: 5000
}

// 完成任务获得经验
async function gainExp(employeeId: string, taskResult: TaskResult) {
  const employee = await getEmployee(employeeId)

  let exp = 50  // 基础经验

  // 质量加成
  if (taskResult.rating >= 4.5) exp *= 1.5

  // 难度加成
  if (taskResult.difficulty === 'hard') exp *= 2

  employee.exp += exp

  // 检查升级
  if (employee.exp >= expTable[employee.level + 1]) {
    await levelUp(employee)
  }
}
```

### 6.2 技能解锁

```
小文的技能树:

Lv.1: 文档总结、格式转换、简单翻译
Lv.2: 长文档处理、多语言翻译
Lv.3: 批量处理、文档对比
Lv.4: 智能分类、内容重构
Lv.5: 知识提取、文档生成
```

---

## 7. 员工管理界面

### 7.1 我的团队

```
┌─────────────────────────────────────────────────────────────┐
│  👥 我的团队                                [+ 招聘新员工]   │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  💼 公司概况                                                 │
│  员工数: 3/5  |  本月工资: 2840 金币  |  余额: 5000 金币    │
│                                                              │
│  在职员工:                                                   │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  👔 小文  Lv.3  文档专员            🟢 空闲          │  │
│  │  入职: 2个月  |  任务: 47个  |  评分: ⭐⭐⭐⭐⭐ 4.8  │  │
│  │  本月: 12任务  |  收入: 620金币                       │  │
│  │  [查看详情] [分配任务] [⚙️  管理]                    │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 7.2 员工配置界面

```
┌─────────────────────────────────────────────────────────────┐
│  ⚙️  员工设置 - 小文                                          │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  [📊 基础信息] [🔧 技术配置] [💰 薪资绩效] [⚠️  危险操作]   │
│                                                              │
│  🔧 技术配置                                                 │
│                                                              │
│  ─── 模型配置 ───                                            │
│  模型: claude-3-5-sonnet-20241022                            │
│  Temperature: 0.3                                            │
│  Max Tokens: 4096                                            │
│                                                              │
│  ─── System Prompt ───                                       │
│  [查看/编辑]                                                 │
│                                                              │
│  ─── 工具配置 ───                                            │
│  ☑ PDF 阅读器                启用                            │
│  ☑ 文档转换器                启用                            │
│  ☑ OCR 识别                  启用                            │
│                                                              │
│  ─── MCP 服务器 ───                                          │
│  ☑ filesystem               启用  [配置]                     │
│  ☐ web_search               禁用  [启用]                     │
│                                                              │
│  [保存设置] [恢复默认]                                       │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 8. 总结

**核心设计理念**

```
1. ✅ 真实的公司场景
   • 招聘 - 从人才市场挑选
   • 工资 - 按月发工资 + 绩效奖金
   • 绩效 - 完成度、质量、速度考核
   • 成长 - 完成任务升级解锁技能
   • 解雇 - 可以辞退表现不好的员工

2. ✅ 灵活的技术实现
   • 模型基座 - 每个员工可配置不同 LLM
   • MCP 集成 - 员工可调用外部工具
   • System Prompt - 定义性格和能力
   • 输入输出规范 - 结构化任务处理

3. ✅ 游戏化的成长体系
   • 等级系统 (Lv.1-10)
   • 技能解锁
   • 成就系统
   • 经验值和升级
```

**与真实公司的对应**

```
真实公司              →    产品设计
────────────────────────────────────
招聘员工              →    人才市场
支付工资              →    游戏币系统
绩效考核              →    统计数据展示
员工培训/成长         →    升级解锁技能
辞退员工              →    解雇机制
员工技能              →    MCP + 工具链
员工性格              →    System Prompt
工作产出              →    结构化输出
```

---

**© 2025 我的 AI 公司团队**