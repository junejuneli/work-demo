# PRD-05 任务协作机制

## 版本信息
- **文档版本**: v3.0
- **最后更新**: 2025-10-01 09:52
- **作者**: Product Team
- **状态**: ✅ 最新
- **更新内容**: 与 Multi-Agent 架构对齐，添加智能容错机制

---

## 1. 协作机制概述

### 1.1 设计目标

任务协作机制是 **"我的 AI 公司"** 的核心引擎，它定义了从老板下达需求到最终交付成果的完整流程。设计目标：

- ✅ **模拟真实公司协作**: 像真实公司一样，有明确的任务分工、汇报机制、质量把关
- ✅ **透明可追溯**: 老板能随时看到每个员工在做什么、进度如何
- ✅ **智能容错**: 任务失败时自动重试、转交，不让老板操心，**事事有响应**
- ✅ **灵活扩展**: 支持简单任务（单员工）到复杂任务（多员工协作）

**技术实现基础**：
- 基于 **Multi-Agent 架构**，每个员工作为独立的 Claude CLI Agent 运行
- Linda 作为中央协调器，负责任务编排和智能容错
- 三级容错机制确保任务永不静默失败

### 1.2 核心原则

```
原则 1: Linda 是唯一的项目经理
  ✅ 只有 Linda 能拆解任务、分配工作
  ✅ 员工之间不直接沟通，都通过 Linda 中转
  ✅ 老板只和 Linda 对话（除非想直接找某个员工）

原则 2: 工作群是协作的基本单位
  ✅ 一个需求 = 一个工作群
  ✅ 工作群内的所有对话、文件都存储在对应的 OS 文件夹
  ✅ 工作群可以长期存在，老板可以随时回来继续讨论

原则 3: 任务状态清晰可见
  ✅ 每个任务都有明确状态: 待办 / 进行中 / 已完成 / 失败
  ✅ 员工状态实时更新: 空闲 / 工作中
  ✅ 老板可以随时查看任务详情
```

---

## 2. 任务生命周期

### 2.1 完整流程图

```
┌─────────────────────────────────────────────────────────────┐
│                         老板下达需求                          │
│           "帮我分析 Q1 销售数据，生成一份报告"                 │
└───────────────────────────┬─────────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  Step 1: Linda 理解需求                                       │
│  - 提取关键信息: 目标、输入文件、期望输出                      │
│  - 判断任务类型: 数据分析 + 文档生成                           │
│  - 估算复杂度: 中等（需要 2 名员工）                           │
└───────────────────────────┬─────────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  Step 2: Linda 拆解任务                                       │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ Task 1: 分析 Excel 数据                              │    │
│  │   - 负责人: 小数 (Data)                              │    │
│  │   - 输入: sales_Q1.xlsx                             │    │
│  │   - 输出: analysis_result.json                      │    │
│  │   - 预计时间: 3 分钟                                 │    │
│  └─────────────────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ Task 2: 撰写分析报告                                 │    │
│  │   - 负责人: 小笔 (Pen)                               │    │
│  │   - 输入: analysis_result.json (依赖 Task 1)        │    │
│  │   - 输出: Q1_sales_report.md                        │    │
│  │   - 预计时间: 2 分钟                                 │    │
│  └─────────────────────────────────────────────────────┘    │
└───────────────────────────┬─────────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  Step 3: Linda 创建工作群                                     │
│  - 群名称: "Q1 销售数据分析"                                   │
│  - 拉入员工: 小数、小笔                                        │
│  - 创建文件夹: ~/Documents/我的AI公司/Q1销售数据分析/          │
│  - 生成任务看板（UI 展示）                                     │
└───────────────────────────┬─────────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  Step 4: 员工执行任务                                         │
│  ┌────────────────────────────────────────────────────┐     │
│  │ [小数] 开始执行 Task 1                              │     │
│  │  09:00  读取 sales_Q1.xlsx                         │     │
│  │  09:01  计算销售总额、同比增长...                   │     │
│  │  09:02  生成图表数据                                │     │
│  │  09:03  ✅ 完成，输出 analysis_result.json         │     │
│  └────────────────────────────────────────────────────┘     │
│  ┌────────────────────────────────────────────────────┐     │
│  │ [Linda] 检验 Task 1 成果                           │     │
│  │  ✅ 文件存在且格式正确                              │     │
│  │  ✅ 包含必要字段: total, growth, chart_data        │     │
│  │  ✅ 通过质量检查，分配 Task 2                       │     │
│  └────────────────────────────────────────────────────┘     │
│  ┌────────────────────────────────────────────────────┐     │
│  │ [小笔] 开始执行 Task 2                              │     │
│  │  09:04  读取 analysis_result.json                  │     │
│  │  09:05  撰写报告结构、填充数据                      │     │
│  │  09:06  ✅ 完成，输出 Q1_sales_report.md           │     │
│  └────────────────────────────────────────────────────┘     │
└───────────────────────────┬─────────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  Step 5: Linda 验收和汇报                                     │
│  - 检查所有任务是否完成                                        │
│  - 验证最终成果质量                                           │
│  - 生成工作总结                                               │
│  - 向老板汇报                                                 │
│                                                              │
│  💬 Linda: "老板，Q1 销售数据分析已完成！"                     │
│     ✅ 销售总额: 250万元，同比增长 15%                         │
│     ✅ 报告已生成: Q1_sales_report.md                         │
│     ✅ 图表已保存: sales_trend.png                            │
│     📊 任务统计: 2 个子任务，耗时 6 分钟                       │
│     👥 参与员工: 小数、小笔                                    │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 状态流转

每个任务（Task）和工作群（WorkGroup）都有明确的状态：

```typescript
// 任务状态
enum TaskStatus {
  PENDING = 'pending',         // 待办（等待前置任务完成）
  QUEUED = 'queued',          // 已排队（可以开始执行）
  IN_PROGRESS = 'in_progress', // 进行中
  REVIEWING = 'reviewing',     // 检验中（Linda 在检查）
  COMPLETED = 'completed',     // 已完成
  FAILED = 'failed',          // 失败（需要重试或转交）
  CANCELLED = 'cancelled'     // 已取消
}

// 工作群状态
enum WorkGroupStatus {
  PLANNING = 'planning',       // 规划中（Linda 在拆解任务）
  ACTIVE = 'active',          // 活跃（有任务在执行）
  PAUSED = 'paused',          // 暂停（老板或 Linda 主动暂停）
  COMPLETED = 'completed',     // 已完成（所有任务完成）
  ARCHIVED = 'archived'       // 已归档（老板归档）
}

// 员工状态
enum EmployeeStatus {
  IDLE = 'idle',              // 空闲
  BUSY = 'busy',              // 工作中
  OFFLINE = 'offline'         // 离线（未配置或禁用）
}
```

---

## 3. 协作模式

### 3.1 单员工模式（Simple Task）

适用于简单任务，只需一名员工完成：

```
老板: "帮我把这个 PDF 转成 Word"

Linda: 收到！我让小文帮您处理。
  ↓
[小文] 执行: PDF → Word
  ↓
Linda: 老板，已完成！文件已保存到工作群。
```

**特点**:
- 无依赖关系
- 单一输入 → 单一输出
- 执行时间短（通常 < 5 分钟）

### 3.2 流水线模式（Pipeline Task）

多个员工按顺序协作，上一个的输出是下一个的输入：

```
老板: "把这篇英文论文翻译成中文，然后润色一下"

Linda: 收到！我安排小文翻译，小笔润色。
  ↓
[小文] 翻译: paper_en.pdf → paper_zh.md
  ↓
[Linda] 检验: ✅ 翻译完整，传递给小笔
  ↓
[小笔] 润色: paper_zh.md → paper_zh_polished.md
  ↓
Linda: 老板，已完成！
```

**特点**:
- 严格的依赖关系: Task 2 依赖 Task 1
- 中间产物作为下一步输入
- Linda 负责质量把关（检验中间结果）

### 3.3 并行模式（Parallel Task）

多个员工同时工作，最后汇总：

```
老板: "分析这 3 份竞品报告，找出他们的优势和不足"

Linda: 收到！我让小研、小文、小笔分别分析。
  ↓
[小研] 分析竞品 A → report_A.md
[小文] 分析竞品 B → report_B.md  (并行执行)
[小笔] 分析竞品 C → report_C.md
  ↓
[Linda] 汇总: 所有报告 → summary.md
  ↓
Linda: 老板，分析完成！已生成汇总报告。
```

**特点**:
- 无依赖关系，可并行
- 最后需要汇总（Linda 或指定员工）
- 提升效率（3 个任务同时进行）

### 3.4 迭代模式（Iterative Task）

需要多次优化的任务：

```
老板: "写一份产品发布文案，要吸引人"

Linda: 收到！我让小笔先写初稿。
  ↓
[小笔] 生成: draft_v1.md
  ↓
[Linda] 检验: 质量一般，建议优化
  ↓
Linda: 老板，初稿完成了，您看看？
老板: 太平淡了，再改改
  ↓
[Linda] 传达反馈给小笔
  ↓
[小笔] 优化: draft_v2.md
  ↓
Linda: 老板，这版怎么样？
老板: 可以了！
```

**特点**:
- 老板参与决策
- 支持多轮迭代
- Linda 传达反馈（而非老板直接和员工沟通）

---

## 4. 任务依赖管理

### 4.1 依赖类型

```typescript
interface TaskDependency {
  taskId: string               // 当前任务 ID
  dependsOn: string[]          // 依赖的任务 ID 列表
  dependencyType: 'all' | 'any' // all: 所有依赖完成才能开始
                                // any: 任一依赖完成就能开始
  inputMapping: {              // 输入映射
    [inputKey: string]: {
      sourceTaskId: string     // 来源任务
      sourceOutputKey: string  // 来源输出字段
    }
  }
}
```

### 4.2 依赖解析示例

```typescript
// 示例: 数据分析 → 报告撰写 → PPT 制作

const tasks: Task[] = [
  {
    id: 'task_1',
    name: '分析数据',
    assignee: '小数',
    dependsOn: [],
    input: { file: 'data.xlsx' },
    output: { result: 'analysis.json' }
  },
  {
    id: 'task_2',
    name: '撰写报告',
    assignee: '小笔',
    dependsOn: ['task_1'],
    dependencyType: 'all',
    inputMapping: {
      analysisData: {
        sourceTaskId: 'task_1',
        sourceOutputKey: 'result'
      }
    }
  },
  {
    id: 'task_3',
    name: '制作 PPT',
    assignee: '小文',
    dependsOn: ['task_2'],
    inputMapping: {
      reportContent: {
        sourceTaskId: 'task_2',
        sourceOutputKey: 'reportFile'
      }
    }
  }
]
```

### 4.3 DAG 任务图

Linda 内部维护一个 **有向无环图 (DAG)** 来管理任务依赖：

```
         ┌──────────┐
         │  Task 1  │
         │  (小数)  │
         └─────┬────┘
               │
               ▼
         ┌──────────┐
         │  Task 2  │
         │  (小笔)  │
         └─────┬────┘
               │
               ▼
         ┌──────────┐
         │  Task 3  │
         │  (小文)  │
         └──────────┘
```

**规则**:
- ✅ 只有当所有前置任务完成，当前任务才能执行
- ✅ 支持并行分支（一个任务可以触发多个后续任务）
- ❌ 不允许循环依赖（会导致死锁）

---

## 5. 质量检验机制

### 5.1 Linda 的检验职责

每个任务完成后，Linda 必须检验成果质量，才能传递给下一个环节：

```typescript
interface QualityCheck {
  taskId: string
  checkType: 'auto' | 'manual' // 自动检验 / 人工检验（老板确认）
  criteria: {                  // 检验标准
    fileExists?: string[]      // 必须生成的文件
    schemaValid?: JSONSchema   // 输出格式校验
    contentCheck?: {           // 内容检查
      minLength?: number       // 最小长度
      keywords?: string[]      // 必须包含的关键词
      format?: 'json' | 'markdown' | 'text'
    }
  }
  result: 'pass' | 'fail' | 'pending'
  failureReason?: string
}
```

### 5.2 自动检验示例

```typescript
// 小数完成数据分析后，Linda 自动检验

const check: QualityCheck = {
  taskId: 'task_1',
  checkType: 'auto',
  criteria: {
    fileExists: ['analysis.json'],
    schemaValid: {
      type: 'object',
      required: ['total', 'growth', 'chartData'],
      properties: {
        total: { type: 'number' },
        growth: { type: 'number' },
        chartData: { type: 'array' }
      }
    }
  }
}

// Linda 执行检查
if (fs.existsSync('analysis.json')) {
  const data = JSON.parse(fs.readFileSync('analysis.json'))
  if (validateSchema(data, check.criteria.schemaValid)) {
    check.result = 'pass'
    // ✅ 通过！分配下一个任务
  } else {
    check.result = 'fail'
    check.failureReason = '数据格式不符合要求'
    // ❌ 失败！重试或转交
  }
}
```

### 5.3 人工检验（老板确认）

某些任务需要老板确认才算完成：

```
[小笔] 完成报告初稿
  ↓
[Linda] 自动检查: ✅ 格式正确、长度足够
  ↓
Linda: 老板，报告初稿完成了，您看看是否满意？
  [查看报告] [满意] [需要修改]
  ↓
老板点击 [满意]
  ↓
Linda: 收到！我安排下一步工作。
```

---

## 6. 异常处理与重试

### 6.1 失败场景

任务可能因为多种原因失败：

| 失败类型 | 原因 | 处理策略 |
|---------|------|---------|
| **工具错误** | LLM API 超时、工具调用失败 | 自动重试 3 次 |
| **输入错误** | 文件不存在、格式错误 | 提示老板检查输入 |
| **输出不合格** | 不符合质量标准 | 重新执行或转交其他员工 |
| **超时** | 执行时间超过预期 | 询问老板是否继续等待 |
| **员工不可用** | 员工被禁用或配置错误 | 转交其他员工或提示老板 |

### 6.2 重试策略

```typescript
interface RetryPolicy {
  maxRetries: number            // 最大重试次数
  retryDelay: number           // 重试间隔（秒）
  backoffMultiplier: number    // 延迟倍增系数
  retryableErrors: string[]    // 可重试的错误类型
}

// 默认策略
const defaultRetryPolicy: RetryPolicy = {
  maxRetries: 3,
  retryDelay: 5,
  backoffMultiplier: 2,
  retryableErrors: ['timeout', 'api_error', 'rate_limit']
}

// 执行逻辑
async function executeTaskWithRetry(task: Task, policy: RetryPolicy) {
  let attempt = 0
  let delay = policy.retryDelay

  while (attempt < policy.maxRetries) {
    try {
      const result = await executeTask(task)
      return result // ✅ 成功
    } catch (error) {
      attempt++
      if (!policy.retryableErrors.includes(error.type)) {
        throw error // ❌ 不可重试的错误，直接抛出
      }
      if (attempt >= policy.maxRetries) {
        throw error // ❌ 重试次数用尽
      }

      // 等待后重试
      await sleep(delay * 1000)
      delay *= policy.backoffMultiplier

      // 通知老板
      notifyBoss(`任务失败，正在重试（第 ${attempt} 次）...`)
    }
  }
}
```

### 6.3 转交机制

如果员工多次失败，Linda 可以转交给其他员工：

```
[小文] 尝试转换文件格式，失败 3 次
  ↓
[Linda] 判断: 小文可能不擅长这个任务
  ↓
Linda: 老板，小文处理这个文件遇到了困难，我让小码试试？
  [同意] [取消任务]
  ↓
老板点击 [同意]
  ↓
[Linda] 将任务重新分配给小码
  ↓
[小码] 成功完成！
```

---

## 7. 进度跟踪与汇报

### 7.1 实时进度展示

老板可以随时查看任务进度：

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  工作群: Q1 销售数据分析
  状态: 进行中 🟡

  任务进度:
  ✅ 分析数据 (小数) - 已完成 - 3 分钟
  🟡 撰写报告 (小笔) - 进行中 - 已用 1 分钟
  ⏳ 制作 PPT (小文) - 待办

  总进度: 33% (1/3)
  预计剩余: 4 分钟
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### 7.2 关键节点汇报

Linda 在关键节点主动汇报：

| 节点 | 汇报内容 |
|-----|---------|
| **任务开始** | "收到！我安排 X 位员工处理，预计 Y 分钟完成。" |
| **里程碑完成** | "第一阶段完成！数据分析结果已生成。" |
| **遇到问题** | "遇到一点小问题，正在处理..." |
| **需要确认** | "初稿完成，请您过目。" |
| **任务完成** | "全部完成！结果已保存到工作群。" |

### 7.3 工作总结

任务完成后，Linda 生成工作总结：

```markdown
## 工作总结：Q1 销售数据分析

### 📊 任务概况
- **需求**: 分析 Q1 销售数据，生成报告
- **耗时**: 6 分钟
- **状态**: ✅ 已完成

### 👥 参与员工
- **小数** (数据分析师): 分析数据，生成图表
- **小笔** (文案): 撰写分析报告

### 📁 生成文件
- `analysis_result.json` - 数据分析结果
- `Q1_sales_report.md` - 销售分析报告
- `sales_trend.png` - 销售趋势图

### 💡 关键发现
- Q1 销售总额 250 万元，同比增长 15%
- 主要增长来自产品 A 和产品 B
- 产品 C 销量下滑，建议重点关注

### 💰 成本统计
- 小数: 工作 3 分钟，奖金 +5 金币
- 小笔: 工作 2 分钟，奖金 +3 金币
```

---

## 8. 沟通机制

### 8.1 对话流程

所有沟通都在工作群内进行：

```typescript
interface Message {
  id: string
  workGroupId: string
  sender: 'boss' | 'linda' | string  // string = 员工 ID
  senderName: string
  content: string
  type: 'text' | 'file' | 'image' | 'task_update'
  timestamp: number
  metadata?: {
    taskId?: string          // 关联的任务 ID
    fileUrl?: string         // 文件链接
    taskStatus?: TaskStatus  // 任务状态更新
  }
}
```

### 8.2 对话示例

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  工作群: Q1 销售数据分析
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[老板] 09:00
帮我分析 Q1 销售数据，生成一份报告
📎 sales_Q1.xlsx

[Linda] 09:00
收到！我安排小数分析数据，小笔撰写报告。
预计 5 分钟完成。

[小数] 09:01
开始分析数据... 🔄

[小数] 09:03
分析完成！销售总额 250 万元，同比增长 15%。
📎 analysis_result.json

[Linda] 09:03
小数做得不错！我让小笔开始写报告。

[小笔] 09:04
收到！正在撰写... ✍️

[小笔] 09:06
报告完成！
📎 Q1_sales_report.md

[Linda] 09:06
老板，全部完成了！
✅ 数据分析: 250万元，增长 15%
✅ 报告已生成: Q1_sales_report.md
您还需要我做什么吗？

[老板] 09:07
可以了，辛苦了！
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### 8.3 @提及机制

老板可以直接 @某个员工（绕过 Linda）：

```
[老板] @小笔 这个报告再润色一下，要更专业
  ↓
[小笔] 收到！马上修改。
  ↓
[Linda] (旁观，不干预，但记录到任务日志)
```

---

## 9. 数据结构设计

### 9.1 WorkGroup（工作群）

```typescript
interface WorkGroup {
  id: string
  name: string
  status: WorkGroupStatus
  createdAt: number
  updatedAt: number

  // 成员
  boss: string                    // 老板 ID（通常是用户 ID）
  linda: string                   // Linda ID（固定）
  employees: string[]             // 员工 ID 列表

  // 任务
  tasks: Task[]                   // 所有子任务
  taskGraph: DAG                  // 任务依赖图

  // 文件系统
  folderPath: string              // 对应的 OS 文件夹路径
  files: FileReference[]          // 工作群内的文件

  // 聊天记录
  messages: Message[]             // 所有对话

  // 统计
  stats: {
    totalTasks: number
    completedTasks: number
    failedTasks: number
    totalTime: number             // 总耗时（分钟）
    totalCost: number             // 总成本（金币）
  }
}
```

### 9.2 Task（任务）

```typescript
interface Task {
  id: string
  workGroupId: string
  name: string
  description: string
  status: TaskStatus

  // 分配
  assignee: string                // 负责员工 ID
  assignedAt: number
  startedAt?: number
  completedAt?: number

  // 依赖
  dependsOn: string[]             // 依赖的任务 ID
  dependencyType: 'all' | 'any'
  inputMapping: Record<string, InputMapping>

  // 输入输出
  input: Record<string, any>      // 输入数据
  output?: Record<string, any>    // 输出数据

  // 质量检验
  qualityCheck?: QualityCheck

  // 重试
  retryPolicy: RetryPolicy
  retryCount: number

  // 统计
  estimatedTime?: number          // 预计耗时（分钟）
  actualTime?: number             // 实际耗时（分钟）
  cost?: number                   // 成本（金币）
}
```

### 9.3 DAG（任务依赖图）

```typescript
interface DAG {
  nodes: {
    [taskId: string]: {
      task: Task
      inDegree: number            // 入度（依赖的任务数）
      outDegree: number           // 出度（被依赖的任务数）
      dependencies: string[]      // 依赖的任务
      dependents: string[]        // 依赖此任务的任务
    }
  }

  // 拓扑排序结果（执行顺序）
  topologicalOrder: string[]

  // 关键路径（最长路径，决定总耗时）
  criticalPath: string[]
}
```

---

## 10. UI 展示

### 10.1 任务看板

```
┌─────────────────────────────────────────────────────────────┐
│  工作群: Q1 销售数据分析                    [暂停] [归档]     │
├─────────────────────────────────────────────────────────────┤
│  📋 任务看板                                                 │
│                                                              │
│  ┌──────────┐     ┌──────────┐     ┌──────────┐            │
│  │ 待办 (1) │     │ 进行中(1)│     │ 已完成(1)│            │
│  ├──────────┤     ├──────────┤     ├──────────┤            │
│  │          │     │ 📝 撰写  │     │ ✅ 分析  │            │
│  │ 📊 制作  │     │ 报告     │     │ 数据     │            │
│  │ PPT      │     │          │     │          │            │
│  │          │     │ 负责: 小笔│     │ 负责: 小数│            │
│  │ 负责: 小文│     │ 1/2 分钟 │     │ 3 分钟   │            │
│  │          │     │          │     │          │            │
│  └──────────┘     └──────────┘     └──────────┘            │
│                                                              │
│  总进度: ██████░░░░░░░░░░ 33%                               │
│  预计剩余: 4 分钟                                            │
└─────────────────────────────────────────────────────────────┘
```

### 10.2 甘特图（时间线）

```
┌─────────────────────────────────────────────────────────────┐
│  📅 时间线                                                    │
├─────────────────────────────────────────────────────────────┤
│              09:00    09:03    09:06    09:09               │
│  分析数据    ████████                                        │
│  (小数)                                                      │
│                                                              │
│  撰写报告              ████████                              │
│  (小笔)                                                      │
│                                                              │
│  制作PPT                         ████████                   │
│  (小文)                                                      │
└─────────────────────────────────────────────────────────────┘
```

---

## 11. 技术实现要点

### 11.1 Linda 的核心引擎

```typescript
class LindaEngine {
  // 1. 理解需求
  async understandRequest(request: string, files: File[]): Promise<TaskPlan> {
    // 调用 LLM 提取关键信息
    const intent = await this.llm.extractIntent(request)
    const taskType = this.classifyTaskType(intent)

    return {
      goal: intent.goal,
      taskType,
      estimatedComplexity: 'medium',
      files
    }
  }

  // 2. 拆解任务
  async decomposeTasks(plan: TaskPlan): Promise<Task[]> {
    // 根据任务类型和复杂度拆解
    const tasks = await this.llm.generateTaskGraph({
      goal: plan.goal,
      availableEmployees: this.getAvailableEmployees(),
      files: plan.files
    })

    // 构建 DAG
    const dag = this.buildDAG(tasks)

    return tasks
  }

  // 3. 分配任务
  async assignTasks(tasks: Task[]): Promise<void> {
    const sortedTasks = this.topologicalSort(tasks)

    for (const task of sortedTasks) {
      if (this.canExecute(task)) {
        const employee = this.selectEmployee(task)
        await this.executeTask(task, employee)
      }
    }
  }

  // 4. 监控进度
  async monitorProgress(workGroupId: string): Promise<void> {
    // 定期检查任务状态
    setInterval(async () => {
      const workGroup = await this.getWorkGroup(workGroupId)
      const activeTasks = workGroup.tasks.filter(t => t.status === 'in_progress')

      for (const task of activeTasks) {
        // 检查是否超时
        if (this.isTimeout(task)) {
          await this.handleTimeout(task)
        }

        // 检查进度
        const progress = await this.checkProgress(task)
        this.updateUI(workGroupId, task.id, progress)
      }
    }, 5000) // 每 5 秒检查一次
  }

  // 5. 验收成果
  async verifyResult(task: Task): Promise<QualityCheckResult> {
    const check = task.qualityCheck

    // 自动检查
    const autoCheckResult = await this.runAutoCheck(task, check)

    if (autoCheckResult.pass) {
      return { pass: true }
    }

    // 需要人工确认
    if (check.checkType === 'manual') {
      const manualResult = await this.requestBossReview(task)
      return manualResult
    }

    return { pass: false, reason: autoCheckResult.reason }
  }
}
```

### 11.2 员工执行引擎

```typescript
class EmployeeExecutor {
  async executeTask(task: Task, employee: Employee): Promise<TaskResult> {
    // 1. 准备输入
    const input = await this.prepareInput(task)

    // 2. 调用员工的 LLM + Tools
    const result = await this.callLLM({
      model: employee.modelConfig,
      systemPrompt: employee.systemPrompt,
      input: input,
      tools: employee.tools,
      mcpServers: employee.mcpServers
    })

    // 3. 验证输出
    const isValid = this.validateOutput(result, task.outputSchema)

    if (!isValid) {
      throw new Error('输出不符合规范')
    }

    // 4. 保存输出
    await this.saveOutput(task, result)

    return {
      taskId: task.id,
      output: result,
      completedAt: Date.now()
    }
  }
}
```

---

## 12. 性能优化

### 12.1 并行执行

```typescript
// 检测可并行的任务
function findParallelTasks(tasks: Task[]): Task[][] {
  const layers: Task[][] = []
  const remaining = [...tasks]

  while (remaining.length > 0) {
    const layer = remaining.filter(task => {
      // 没有依赖，或依赖都已完成
      return task.dependsOn.every(depId =>
        !remaining.find(t => t.id === depId)
      )
    })

    if (layer.length === 0) {
      throw new Error('存在循环依赖')
    }

    layers.push(layer)
    remaining = remaining.filter(t => !layer.includes(t))
  }

  return layers
}

// 并行执行
async function executeInParallel(tasks: Task[]) {
  const layers = findParallelTasks(tasks)

  for (const layer of layers) {
    // 同一层的任务并行执行
    await Promise.all(layer.map(task => executeTask(task)))
  }
}
```

### 12.2 缓存机制

```typescript
// 缓存员工的输出，避免重复计算
class TaskCache {
  private cache = new Map<string, any>()

  getCacheKey(task: Task): string {
    return JSON.stringify({
      employee: task.assignee,
      input: task.input
    })
  }

  async get(task: Task): Promise<any | null> {
    const key = this.getCacheKey(task)
    return this.cache.get(key) || null
  }

  async set(task: Task, result: any): Promise<void> {
    const key = this.getCacheKey(task)
    this.cache.set(key, result)
  }
}
```

---

## 13. 总结

### 13.1 核心优势

✅ **模拟真实公司**: 从需求下达到成果交付，完整还原真实的职场协作流程

✅ **灵活可扩展**: 支持单员工、流水线、并行、迭代等多种协作模式

✅ **智能容错**: 自动重试、转交，减少老板操心

✅ **透明可控**: 实时进度、任务看板、工作总结，老板随时掌控全局

✅ **质量保障**: Linda 严格把关每个环节，确保成果质量

### 13.2 实现优先级

| 阶段 | 功能 | 优先级 |
|-----|------|-------|
| **MVP** | 单员工模式、流水线模式 | ⭐⭐⭐⭐⭐ |
| **V1.0** | 并行模式、自动重试、质量检验 | ⭐⭐⭐⭐ |
| **V2.0** | 迭代模式、任务缓存、甘特图 | ⭐⭐⭐ |
| **V3.0** | 智能转交、性能优化、高级分析 | ⭐⭐ |

### 13.3 下一步

完成 PRD 系列后，进入技术设计阶段：
- **TDD-01**: 技术架构设计（Electron + React + MCP 整合）
- **TDD-02**: 核心功能实现（Linda 引擎、员工执行器、文件系统同步）

---

**文档结束**