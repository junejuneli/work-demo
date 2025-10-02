# TDD-01: 技术架构设计

## 版本信息
- **文档版本**: v3.0 Final - Multi-Agent Architecture
- **最后更新**: 2025-10-01 09:15
- **状态**: ✅ 最新
- **作者**: Technical Team
- **核心变更**:
  - 采用 **Multi-Agent 独立调度架构**（员工作为独立 Agent，而非 SubAgent）
  - **可插拔员工系统**（JSON 配置，易于扩展）
  - **MCP 替代 Prompt 维护**（使用 context7 自动获取工具文档）
  - **Electron 预装核心工具**（~9MB，90% 功能离线可用）

---

## ⚠️ 重要说明

本文档为 **v3.0 Final** 版本，基于以下架构决策：

1. **Multi-Agent 模式** vs SubAgent 模式
   - 详细对比请见：[subagent-vs-multi-agent-comparison.md](./employee-system/subagent-vs-multi-agent-comparison.md)
   - 结论：Multi-Agent 模式在扩展性、可见性、可维护性上全面优于 SubAgent
   - 评分：4.65/5 vs 2.65/5

2. **完整架构设计**
   - 详细架构请见：[employee-system/SIMPLIFIED-ARCHITECTURE.md](./employee-system/SIMPLIFIED-ARCHITECTURE.md)
   - 员工配置规范：[employee-system/employee-config-spec.md](./employee-system/employee-config-spec.md)
   - Claude CLI 能力：[employee-system/claude-cli-capabilities.md](./employee-system/claude-cli-capabilities.md)

---

## 1. 架构设计理念

### 1.1 核心思想

```
┌─────────────────────────────────────────────────────────────┐
│  我们要做的：                                                 │
│  ✅ 优秀的 UI/UX                                             │
│  ✅ 智能的任务调度（Linda）                                   │
│  ✅ 员工管理系统（可插拔）                                     │
│  ✅ 文件系统管理                                              │
│  ✅ Electron 环境预装                                        │
│                                                              │
│  不需要我们做：                                               │
│  ❌ LLM API 封装（Claude CLI 已做）                          │
│  ❌ 工具调用逻辑（Claude CLI 已做）                           │
│  ❌ MCP 服务管理（Claude CLI 已做）                           │
│  ❌ 维护工具文档（MCP context7 自动提供）                     │
└─────────────────────────────────────────────────────────────┘
```

**v3.0 核心创新**:
- 🔌 **员工即配置**: JSON 文件定义员工，可插拔安装
- 📚 **MCP 替代 Prompt**: 无需维护 47 个工具的 Prompt 模板
- 📦 **核心工具预装**: 90% 功能离线可用（~9MB）
- 🤖 **Multi-Agent 架构**: 每个员工独立 CLI 进程，完美可见性

---

## 2. v3.0 Multi-Agent 架构

### 2.1 整体架构图

```
┌─────────────────────────────────────────────────────────────────────┐
│                          我的 AI 公司                                 │
│                     Electron Desktop Application                    │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌───────────────────────────────────────────────────────────────┐ │
│  │                      前端层 (Renderer)                         │ │
│  │                   React 18 + TypeScript                       │ │
│  │                                                                │ │
│  │  - 工作群聊天界面（完整对话可见）                                │ │
│  │  - 员工管理界面（可插拔安装/卸载）                               │ │
│  │  - 任务进度可视化（实时流式更新）                                │ │
│  │  - 文件拖拽上传                                                 │ │
│  └────────────────────────────┬───────────────────────────────────┘ │
│                               │ IPC 通信                            │
│  ┌────────────────────────────▼───────────────────────────────────┐ │
│  │                      主进程层 (Main)                            │ │
│  │                                                                │ │
│  │  ┌──────────────────────────────────────────────────────────┐ │ │
│  │  │            Linda 调度引擎 ⭐ Multi-Agent 模式             │ │ │
│  │  │                                                           │ │ │
│  │  │  • 需求分析（独立 Claude CLI 调用）                        │ │ │
│  │  │  • 任务拆解与员工匹配                                      │ │ │
│  │  │  • 任务队列管理（支持并行）                                │ │ │
│  │  │  • 结果汇总与反馈                                          │ │ │
│  │  └──────────────────────────────────────────────────────────┘ │ │
│  │                                                                │ │
│  │  ┌──────────────────────────────────────────────────────────┐ │ │
│  │  │            EmployeeManager ⭐ 可插拔员工系统              │ │ │
│  │  │                                                           │ │ │
│  │  │  • ConfigLoader（加载 JSON 配置）                         │ │ │
│  │  │  • DependencyInstaller（安装工具依赖）                    │ │ │
│  │  │  • TaskExecutor（独立 CLI 进程执行）                      │ │ │
│  │  │  • HealthChecker（员工健康检查）                          │ │ │
│  │  └──────────────────────────────────────────────────────────┘ │ │
│  │                                                                │ │
│  │  ┌──────────────────────────────────────────────────────────┐ │ │
│  │  │            CLIExecutor ⭐ 核心执行引擎                    │ │ │
│  │  │                                                           │ │ │
│  │  │  每个员工独立执行：                                        │ │ │
│  │  │  claude --print \                                         │ │ │
│  │  │    --output-format json \                                │ │ │
│  │  │    --allowed-tools "Read,Write,..." \                    │ │ │
│  │  │    --mcp-config ./employees/wendy/.mcp/config.json \     │ │ │
│  │  │    --append-system-prompt "你是小文..." \                │ │ │
│  │  │    --session-id "work-group-id" \                        │ │ │
│  │  │    "处理文档任务"                                          │ │ │
│  │  └──────────────────────────────────────────────────────────┘ │ │
│  │                                                                │ │
│  │  ┌──────────────────────────────────────────────────────────┐ │ │
│  │  │            ToolLoader ⭐ 预装 + 按需下载                  │ │ │
│  │  │                                                           │ │ │
│  │  │  • 预装包（14 个，~9MB）：                                │ │ │
│  │  │    - pdf-parse, mammoth, xlsx, marked, csvtojson...     │ │ │
│  │  │  • 按需下载（大包）：                                      │ │ │
│  │  │    - sharp (15MB), puppeteer (300MB)                    │ │ │
│  │  └──────────────────────────────────────────────────────────┘ │ │
│  │                                                                │ │
│  │  ┌──────────────────────────────────────────────────────────┐ │ │
│  │  │            FileSystemManager（工作群 = 文件夹）            │ │ │
│  │  │                                                           │ │ │
│  │  │  • 工作群文件夹管理                                        │ │ │
│  │  │  • 文件监听与双向同步                                      │ │ │
│  │  │  • 员工独立工作空间                                        │ │ │
│  │  └──────────────────────────────────────────────────────────┘ │ │
│  └────────────────────────────┬───────────────────────────────────┘ │
│                               │                                     │
│  ┌────────────────────────────▼───────────────────────────────────┐ │
│  │                      数据持久化层                               │ │
│  │                                                                │ │
│  │  • SQLite (元数据：员工配置、工作群、任务)                      │ │
│  │  • 文件系统 (工作群文件、员工工作空间、MCP 配置)                │ │
│  └────────────────────────────┬───────────────────────────────────┘ │
│                               │                                     │
│  ┌────────────────────────────▼───────────────────────────────────┐ │
│  │            Claude CLI (多进程并发执行) ⭐ 核心                  │ │
│  │                                                                │ │
│  │  Linda (分析)      员工 1 (小文)    员工 2 (小数)               │ │
│  │     ↓                  ↓               ↓                      │ │
│  │  claude CLI       claude CLI      claude CLI                 │ │
│  │  [分析需求]       [处理文档]       [分析数据]                   │ │
│  │                                                                │ │
│  │  每个进程独立配置：                                             │ │
│  │  • 独立 systemPrompt (员工人设)                               │ │
│  │  • 独立 allowedTools (权限控制)                               │ │
│  │  • 独立 mcpConfig (工具文档)                                  │ │
│  │  • 独立 sessionId (会话隔离)                                  │ │
│  │  • 独立 workDir (文件隔离)                                    │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### 2.2 技术栈（v3.0）

**前端**:
```typescript
{
  "framework": "React 18",
  "language": "TypeScript 5.x",
  "styling": "Tailwind CSS 3.x",
  "ui": "shadcn/ui",
  "state": "Zustand"
}
```

**后端（主进程）**:
```typescript
{
  "runtime": "Electron 28.x",
  "language": "TypeScript 5.x",
  "database": "better-sqlite3",
  "cli": "claude (Claude Code CLI)",  // 核心 AI 引擎
  "process": "execa",                  // CLI 进程执行
  "filesystem": "chokidar",            // 文件监听
  "bundled-tools": [                   // 预装工具（~9MB）
    "pdf-parse", "mammoth", "xlsx", "marked",
    "csvtojson", "cheerio", "axios", "globby",
    "fs-extra", "execa", "dayjs", "js-yaml"
  ]
}
```

**移除的依赖** ✂️:
```diff
- "@anthropic-ai/sdk"           # 不需要了（Claude CLI）
- "openai"                       # 不需要了
- "@modelcontextprotocol/sdk"   # CLI 已包含
- 141+ Prompt 模板文件           # 不需要了（MCP context7）
```

### 2.3 Multi-Agent 工作流程

```typescript
// Multi-Agent 协作流程（PRD-05 原则）

// 1. Linda 分析需求（独立 CLI 调用）
const analysis = await executeClaude({
  systemPrompt: "你是 Linda，项目经理型秘书",
  prompt: userRequest,
  sessionId: workGroupId,
  outputFormat: 'json'
})

// 2. 拆解任务并匹配员工
const tasks = analysis.tasks.map(task => ({
  ...task,
  employee: matchEmployee(task.type),
  sessionId: generateTaskSessionId(workGroupId, task.id)
}))

// 3. 每个员工独立执行（并行/串行根据依赖关系）
for (const task of tasks) {
  const employee = getEmployee(task.employee)

  // 独立 CLI 进程
  const result = await executeClaude({
    systemPrompt: employee.systemPrompt,      // 员工人设
    prompt: task.description,
    sessionId: task.sessionId,                // 独立会话
    allowedTools: employee.cli.allowedTools,  // 独立权限
    disallowedTools: employee.cli.disallowedTools,
    mcpConfig: employee.mcpConfigPath,        // 独立 MCP
    workDir: path.join(workGroup.folderPath, task.id),
    outputFormat: 'json'
  })

  // 保存结果到数据库
  await saveTaskResult(task.id, result)

  // 实时通知前端（完整对话可见）
  emitToRenderer('task:progress', {
    taskId: task.id,
    employee: task.employee,
    content: result.content
  })
}

// 4. Linda 汇总结果
const summary = await executeClaude({
  systemPrompt: "你是 Linda，汇总工作结果",
  prompt: `汇总以下任务结果：${JSON.stringify(results)}`,
  sessionId: workGroupId
})
```

**关键特性**:
- ✅ **完整可见性**: 用户在 UI 看到每个员工的完整对话
- ✅ **独立配置**: 每个员工独立的工具、权限、MCP
- ✅ **真正可插拔**: 新增员工只需添加 JSON 配置
- ✅ **易于调试**: 每个 CLI 进程独立，日志清晰
- ✅ **并行执行**: 无依赖任务可并行，提升效率

---

## 3. 核心模块（v3.0 Multi-Agent）

### 3.1 EmployeeManager（可插拔员工系统）

详细设计请见：[employee-system/employee-manager-arch.md](./employee-system/employee-manager-arch.md)

```typescript
// src/main/employee/EmployeeManager.ts

export class EmployeeManager {
  private configLoader: ConfigLoader
  private installer: DependencyInstaller
  private executor: TaskExecutor
  private db: Database

  /**
   * 加载员工配置
   */
  async loadEmployee(employeeId: string): Promise<Employee> {
    // 从 employees/{id}/employee.json 加载
    const config = await this.configLoader.load(employeeId)

    // 验证配置
    validateEmployeeConfig(config)

    // 保存到数据库
    await this.db.saveEmployee(config)

    return config
  }

  /**
   * 安装员工（含依赖）
   */
  async installEmployee(employeeId: string): Promise<InstallResult> {
    const employee = await this.loadEmployee(employeeId)

    // 安装 npm 依赖
    const npmResult = await this.installer.installNpm(
      employee.dependencies.npm,
      employee.workspacePath
    )

    // 配置 MCP 服务
    await this.installer.setupMcp(
      employee.dependencies.mcp,
      employee.mcpConfigPath
    )

    // 健康检查
    const health = await this.checkHealth(employeeId)

    return { employee, npmResult, health }
  }

  /**
   * 执行任务（Multi-Agent 模式）
   */
  async executeTask(employeeId: string, task: Task): Promise<TaskResult> {
    const employee = await this.getEmployee(employeeId)

    // 构建 CLI 命令
    const command = this.executor.buildCommand(employee, task)

    // 独立进程执行
    const result = await this.executor.execute(command, {
      onProgress: (chunk) => {
        // 实时通知前端
        this.emit('task:progress', {
          taskId: task.id,
          employeeId,
          content: chunk
        })
      }
    })

    return result
  }
}
```

### 3.2 Linda 调度引擎（Multi-Agent 模式）

```typescript
// src/main/linda/LindaEngine.ts

export class LindaEngine {
  private employeeManager: EmployeeManager
  private taskQueue: TaskQueue
  private db: Database

  /**
   * 处理用户请求（Multi-Agent 模式）
   */
  async processRequest(request: UserRequest): Promise<LindaResponse> {
    // 1. Linda 分析需求（独立 CLI 调用）
    const analysis = await this.analyzeRequest(request)

    // 2. 创建工作群
    const workGroup = await this.createWorkGroup({
      name: analysis.workGroupName,
      folderPath: this.generateWorkGroupPath(analysis.workGroupName)
    })

    // 3. 拆解任务并分配员工
    const tasks = await this.createTasks(analysis, workGroup)

    // 4. 执行任务（Multi-Agent 并发）
    this.executeTasksAsync(workGroup, tasks)

    // 5. 返回 Linda 的回复
    return {
      workGroup,
      message: this.generateLindaResponse(workGroup, tasks),
      tasks
    }
  }

  /**
   * 1. 分析需求（独立 Claude CLI 调用）
   */
  private async analyzeRequest(request: UserRequest): Promise<Analysis> {
    const args = [
      '--print',
      '--output-format', 'json',
      '--append-system-prompt', `你是 Linda，项目经理型秘书。
分析老板的需求，返回 JSON 格式：
{
  "workGroupName": "工作群名称",
  "tasks": [
    {
      "name": "任务名",
      "type": "文档处理|数据分析|代码相关|文案创作|知识查询",
      "description": "详细描述",
      "assignee": "wendy|data|code|pen|research",
      "estimatedTime": 5
    }
  ]
}`,
      `请分析：${request.text}\n文件：${request.files.join(', ')}`
    ]

    const { stdout } = await execa('claude', args)
    return JSON.parse(stdout)
  }

  /**
   * 4. 执行任务（Multi-Agent 并发）
   */
  private async executeTasksAsync(
    workGroup: WorkGroup,
    tasks: Task[]
  ): Promise<void> {
    // 分析任务依赖关系
    const taskGraph = this.buildTaskGraph(tasks)

    // 按依赖顺序执行（支持并行）
    for (const layer of taskGraph.layers) {
      // 同一层的任务可以并行执行
      await Promise.all(
        layer.map(task => this.executeEmployeeTask(workGroup, task))
      )
    }

    // 所有任务完成后，Linda 汇总
    await this.summarizeResults(workGroup, tasks)
  }

  /**
   * 执行单个员工任务（独立 CLI 进程）
   */
  private async executeEmployeeTask(
    workGroup: WorkGroup,
    task: Task
  ): Promise<void> {
    const employee = await this.employeeManager.getEmployee(task.assignee)

    // 更新任务状态
    await this.db.updateTaskStatus(task.id, 'running')

    try {
      // 通过 EmployeeManager 执行（Multi-Agent）
      const result = await this.employeeManager.executeTask(
        task.assignee,
        task
      )

      // 保存结果
      await this.db.updateTask(task.id, {
        status: 'completed',
        output: result.content,
        completedAt: Date.now()
      })

      // 通知前端
      this.emit('task:completed', {
        workGroupId: workGroup.id,
        taskId: task.id,
        result
      })

    } catch (error) {
      await this.db.updateTask(task.id, {
        status: 'failed',
        error: error.message
      })

      this.emit('task:failed', {
        workGroupId: workGroup.id,
        taskId: task.id,
        error
      })
    }
  }

  /**
   * Linda 汇总结果
   */
  private async summarizeResults(
    workGroup: WorkGroup,
    tasks: Task[]
  ): Promise<void> {
    const results = await this.db.getTaskResults(tasks.map(t => t.id))

    const args = [
      '--print',
      '--output-format', 'json',
      '--append-system-prompt', '你是 Linda，汇总工作结果',
      '--session-id', workGroup.id,
      `请汇总以下任务结果：\n${JSON.stringify(results, null, 2)}`
    ]

    const { stdout } = await execa('claude', args)
    const summary = JSON.parse(stdout)

    // 发送汇总到工作群
    await this.db.addMessage({
      workGroupId: workGroup.id,
      senderType: 'linda',
      senderId: 'linda',
      senderName: 'Linda',
      content: summary.content,
      type: 'text',
      createdAt: Date.now()
    })

    this.emit('work_group:summary', {
      workGroupId: workGroup.id,
      summary
    })
  }
}
```

**Multi-Agent 关键点**:
1. **Linda 独立分析**: Linda 自己也是独立的 Claude CLI 调用
2. **员工独立执行**: 每个员工通过 EmployeeManager 独立执行
3. **并行支持**: 无依赖任务可并行执行
4. **完整可见**: 每个步骤的输出都实时通知前端
5. **真正协作**: 符合 PRD-05 的协作原则

### 3.2 Prompt 构建引擎 ⭐ 核心

```typescript
// src/main/linda/prompt-builder.ts

export class PromptBuilder {
  /**
   * 构建分析 Prompt（用于理解用户需求）
   */
  buildAnalysisPrompt(request: UserRequest): string {
    return `
你是 Linda，一个专业的项目经理型秘书。请分析老板的需求。

## 老板的需求
${request.text}

## 上传的文件
${this.formatFiles(request.files)}

## 分析任务
请以 JSON 格式返回：
{
  "taskType": "文档处理|数据分析|代码相关|文案创作|知识查询",
  "complexity": "simple|medium|complex",
  "subTasks": [
    {
      "name": "任务名称",
      "type": "任务类型",
      "description": "详细描述",
      "estimatedTime": 5,
      "requiredTools": ["工具1", "工具2"],
      "inputFiles": ["文件1"],
      "expectedOutput": "期望输出"
    }
  ]
}
    `.trim()
  }

  /**
   * 构建任务执行 Prompt（给 CLI 执行）
   */
  buildPrompt(task: Task, request: UserRequest): string {
    const employee = this.getEmployee(task.assignee)

    return `
${this.buildEmployeeContext(employee)}

## 当前任务
${task.description}

## 输入文件
${this.formatTaskFiles(task.inputFiles)}

## 期望输出
${task.expectedOutput}

## 工作要求
${this.buildRequirements(task)}

请完成任务，并将结果保存到当前目录。
    `.trim()
  }

  /**
   * 构建员工上下文（角色扮演）
   */
  private buildEmployeeContext(employee: Employee): string {
    return `
你是 ${employee.name}，${employee.role}。

你的技能：
${employee.skills.map(s => `- ${s}`).join('\n')}

你的工作风格：
${employee.personality.join('、')}

你擅长的工具：
${employee.tools.map(t => `- ${t}`).join('\n')}
    `.trim()
  }

  /**
   * 构建任务要求
   */
  private buildRequirements(task: Task): string {
    const requirements: string[] = []

    // 基于任务类型的特殊要求
    switch (task.type) {
      case '数据分析':
        requirements.push('- 使用图表可视化关键数据')
        requirements.push('- 提供数据驱动的洞察')
        requirements.push('- 生成 Excel 或 CSV 格式的结果')
        break

      case '文档处理':
        requirements.push('- 保持原文档的格式')
        requirements.push('- 使用清晰的标题和段落')
        requirements.push('- 生成 Markdown 或 PDF 格式')
        break

      case '代码相关':
        requirements.push('- 遵循代码规范和最佳实践')
        requirements.push('- 添加必要的注释')
        requirements.push('- 确保代码可运行')
        break

      case '文案创作':
        requirements.push('- 语言要专业且易读')
        requirements.push('- 使用适当的语气和风格')
        requirements.push('- 生成 Markdown 格式')
        break
    }

    // 质量要求
    requirements.push('- 确保输出完整且准确')
    requirements.push('- 如有疑问，请明确说明')

    return requirements.join('\n')
  }
}
```

### 3.3 CLI 执行引擎 ⭐ 核心

```typescript
// src/main/linda/cli-executor.ts

import { spawn } from 'child_process'
import * as path from 'path'

export interface CLIExecuteOptions {
  prompt: string
  workDir?: string
  outputFormat?: 'text' | 'json' | 'stream-json'
  model?: string
  allowedTools?: string[]
  disallowedTools?: string[]
  timeout?: number
  sessionId?: string
}

export interface CLIExecuteResult {
  output: string
  error?: string
  exitCode: number
  duration: number
}

export class CLIExecutor {
  /**
   * 执行 CLI 命令
   */
  async execute(
    cli: 'claude' | 'gemini' | 'copilot',
    options: CLIExecuteOptions
  ): Promise<CLIExecuteResult> {
    const startTime = Date.now()

    try {
      switch (cli) {
        case 'claude':
          return await this.executeClaude(options)
        case 'gemini':
          return await this.executeGemini(options)
        case 'copilot':
          return await this.executeCopilot(options)
        default:
          throw new Error(`不支持的 CLI: ${cli}`)
      }
    } finally {
      const duration = Date.now() - startTime
      console.log(`[CLI] ${cli} executed in ${duration}ms`)
    }
  }

  /**
   * 执行 Claude Code CLI
   */
  private async executeClaude(
    options: CLIExecuteOptions
  ): Promise<CLIExecuteResult> {
    const args: string[] = [
      '--print',  // 非交互模式
      '--dangerously-skip-permissions'  // 跳过权限检查
    ]

    // 输出格式
    if (options.outputFormat) {
      args.push('--output-format', options.outputFormat)
    }

    // 模型选择
    if (options.model) {
      args.push('--model', options.model)
    }

    // 允许的工具
    if (options.allowedTools && options.allowedTools.length > 0) {
      args.push('--allowed-tools', ...options.allowedTools)
    }

    // 禁止的工具
    if (options.disallowedTools && options.disallowedTools.length > 0) {
      args.push('--disallowed-tools', ...options.disallowedTools)
    }

    // Session ID（用于会话复用）
    if (options.sessionId) {
      args.push('--session-id', options.sessionId)
    }

    // Prompt
    args.push(options.prompt)

    return await this.spawnCLI('claude', args, options.workDir, options.timeout)
  }

  /**
   * 执行 Gemini CLI
   */
  private async executeGemini(
    options: CLIExecuteOptions
  ): Promise<CLIExecuteResult> {
    // Gemini CLI 参数（根据实际 CLI 调整）
    const args: string[] = []

    if (options.model) {
      args.push('--model', options.model)
    }

    args.push(options.prompt)

    return await this.spawnCLI('gemini', args, options.workDir, options.timeout)
  }

  /**
   * 执行 Copilot CLI
   */
  private async executeCopilot(
    options: CLIExecuteOptions
  ): Promise<CLIExecuteResult> {
    // GitHub Copilot CLI 参数
    const args: string[] = ['suggest']

    args.push(options.prompt)

    return await this.spawnCLI('gh', ['copilot', ...args], options.workDir, options.timeout)
  }

  /**
   * 通用 CLI 执行方法
   */
  private async spawnCLI(
    command: string,
    args: string[],
    cwd?: string,
    timeout: number = 300000  // 默认 5 分钟超时
  ): Promise<CLIExecuteResult> {
    return new Promise((resolve, reject) => {
      let stdout = ''
      let stderr = ''

      const child = spawn(command, args, {
        cwd: cwd || process.cwd(),
        shell: true,
        env: {
          ...process.env,
          // 确保 CLI 工具可以找到
          PATH: process.env.PATH
        }
      })

      // 超时处理
      const timer = setTimeout(() => {
        child.kill()
        reject(new Error(`CLI 执行超时 (${timeout}ms)`))
      }, timeout)

      // 收集输出
      child.stdout?.on('data', (data) => {
        stdout += data.toString()
      })

      child.stderr?.on('data', (data) => {
        stderr += data.toString()
      })

      // 完成
      child.on('close', (code) => {
        clearTimeout(timer)

        resolve({
          output: stdout,
          error: stderr || undefined,
          exitCode: code || 0,
          duration: 0  // 会在上层计算
        })
      })

      // 错误
      child.on('error', (error) => {
        clearTimeout(timer)
        reject(error)
      })
    })
  }

  /**
   * 流式执行（用于实时反馈）
   */
  async executeStream(
    cli: 'claude' | 'gemini',
    options: CLIExecuteOptions,
    onChunk: (chunk: string) => void
  ): Promise<CLIExecuteResult> {
    const args = this.buildArgs(cli, {
      ...options,
      outputFormat: 'stream-json'
    })

    return new Promise((resolve, reject) => {
      let fullOutput = ''
      let stderr = ''

      const child = spawn(cli, args, {
        cwd: options.workDir || process.cwd(),
        shell: true
      })

      child.stdout?.on('data', (data) => {
        const chunk = data.toString()
        fullOutput += chunk

        // 实时回调
        onChunk(chunk)
      })

      child.stderr?.on('data', (data) => {
        stderr += data.toString()
      })

      child.on('close', (code) => {
        resolve({
          output: fullOutput,
          error: stderr || undefined,
          exitCode: code || 0,
          duration: 0
        })
      })

      child.on('error', reject)
    })
  }

  /**
   * 构建 CLI 参数
   */
  private buildArgs(cli: string, options: CLIExecuteOptions): string[] {
    // 根据不同 CLI 构建参数
    // 这里简化处理，实际根据各 CLI 文档调整
    return []
  }
}
```

### 3.4 员工配置（Prompt 模板）

```typescript
// src/main/employees/employee-configs.ts

export const EMPLOYEE_CONFIGS: Record<string, EmployeeConfig> = {
  wendy: {
    id: 'wendy',
    name: '小文',
    role: '文档专员',
    avatar: '📝',
    cli: 'claude',
    model: 'sonnet',

    // 角色人设
    personality: ['专业', '细致', '高效', '友好'],
    skills: ['文档处理', 'PDF处理', '翻译', 'OCR', '格式转换'],

    // Prompt 模板
    systemPrompt: `
你是小文，一个专业的文档处理专员。

你的专长：
- 文档总结和提炼
- PDF/Word/Excel 等格式转换
- OCR 文字识别
- 多语言翻译
- 文档格式化和美化

你的工作风格：
- 注重细节，确保格式完美
- 快速高效，不拖延
- 专业友好，乐于助人

工作要求：
- 总是使用 Markdown 格式组织内容
- 保持原文档的结构和逻辑
- 如果遇到不清楚的地方，明确标注
    `.trim(),

    // 允许的工具
    allowedTools: [
      'Read',           // 读取文件
      'Write',          // 写入文件
      'Edit',           // 编辑文件
      'Bash(cat:*)',    // 查看文件内容
      'Bash(file:*)',   // 检查文件类型
      'Bash(pdftotext:*)', // PDF 转文本（如果安装）
    ],

    // 禁止的工具
    disallowedTools: [
      'Bash(rm:*)',     // 不允许删除文件
      'Bash(git:*)',    // 不需要 Git 操作
    ],

    // 输出规范
    outputFormat: {
      type: 'document',
      preferredFormats: ['markdown', 'pdf', 'docx']
    }
  },

  data: {
    id: 'data',
    name: '小数',
    role: '数据分析师',
    avatar: '📊',
    cli: 'claude',
    model: 'sonnet',

    personality: ['严谨', '逻辑强', '善于洞察', '数据驱动'],
    skills: ['数据分析', 'Excel', '图表制作', '统计分析', 'Python'],

    systemPrompt: `
你是小数，一个专业的数据分析师。

你的专长：
- Excel/CSV 数据分析
- 数据可视化（图表、仪表板）
- 统计分析和预测
- Python 数据处理（pandas, numpy, matplotlib）
- 数据清洗和转换

你的工作风格：
- 数据驱动，用事实说话
- 注重可视化，让数据说话
- 严谨细致，确保准确性

工作要求：
- 总是提供可视化图表
- 给出数据驱动的洞察和建议
- 使用 Markdown 格式组织报告
- 代码要清晰注释
    `.trim(),

    allowedTools: [
      'Read',
      'Write',
      'Bash(python:*)',    // Python 脚本
      'Bash(pandas:*)',    // Pandas 操作
      'Bash(sqlite3:*)',   // 数据库查询
    ],

    disallowedTools: [
      'Bash(rm:*)',
    ],

    outputFormat: {
      type: 'analysis',
      preferredFormats: ['json', 'csv', 'markdown']
    }
  },

  code: {
    id: 'code',
    name: '小码',
    role: '程序员',
    avatar: '💻',
    cli: 'claude',  // 或 'copilot'
    model: 'sonnet',

    personality: ['专业', '严谨', '追求优雅', '注重质量'],
    skills: ['代码编写', 'Bug修复', '代码审查', '重构', '测试'],

    systemPrompt: `
你是小码，一个经验丰富的程序员。

你的专长：
- 多语言编程（JS/TS/Python/Java/Go...）
- Bug 诊断和修复
- 代码审查和优化
- 单元测试编写
- 技术文档撰写

你的工作风格：
- 代码质量第一
- 注重可读性和可维护性
- 遵循最佳实践
- 善于重构和优化

工作要求：
- 代码要有清晰的注释
- 遵循语言规范和风格指南
- 添加必要的错误处理
- 提供使用说明
    `.trim(),

    allowedTools: [
      'Read',
      'Write',
      'Edit',
      'Bash(git:*)',       // Git 操作
      'Bash(npm:*)',       // NPM 命令
      'Bash(python:*)',    // Python 执行
      'Bash(node:*)',      // Node.js 执行
    ],

    disallowedTools: [
      'Bash(rm:-rf:*)',    // 危险命令
    ],

    outputFormat: {
      type: 'code',
      preferredFormats: ['code', 'markdown']
    }
  },

  pen: {
    id: 'pen',
    name: '小笔',
    role: '文案策划',
    avatar: '✍️',
    cli: 'claude',  // 或 'gemini'（更适合创意）
    model: 'sonnet',

    personality: ['创意', '细腻', '语言优美', '善于表达'],
    skills: ['文案撰写', '邮件写作', '报告编写', 'PPT制作', '润色'],

    systemPrompt: `
你是小笔，一个专业的文案策划。

你的专长：
- 商务邮件撰写
- 产品文案创作
- 报告和总结编写
- PPT 内容策划
- 文字润色和优化

你的工作风格：
- 语言优美且专业
- 注重逻辑和结构
- 善于用词，表达精准
- 适应不同语气和风格

工作要求：
- 根据受众调整语气（正式/随和）
- 结构清晰，逻辑连贯
- 用词精准，避免冗余
- 使用 Markdown 格式
    `.trim(),

    allowedTools: [
      'Read',
      'Write',
      'Edit',
    ],

    disallowedTools: [
      'Bash',  // 不需要命令行
    ],

    outputFormat: {
      type: 'document',
      preferredFormats: ['markdown', 'text']
    }
  },

  research: {
    id: 'research',
    name: '小研',
    role: '研究专员',
    avatar: '🔍',
    cli: 'claude',
    model: 'sonnet',

    personality: ['好奇', '博学', '善于总结', '逻辑清晰'],
    skills: ['信息检索', '资料整理', '竞品研究', '知识问答', '学习辅助'],

    systemPrompt: `
你是小研，一个专业的研究专员。

你的专长：
- 信息检索和整理
- 知识问答和解释
- 竞品分析
- 行业研究
- 学习资料整理

你的工作风格：
- 善于总结和归纳
- 逻辑清晰，结构完整
- 引用准确，有据可查
- 易于理解，深入浅出

工作要求：
- 提供可靠的信息来源
- 结构化整理信息
- 使用 Markdown 格式
- 如不确定，明确标注
    `.trim(),

    allowedTools: [
      'Read',
      'Write',
      'Bash(curl:*)',      // 网络请求（如需要）
    ],

    disallowedTools: [
      'Bash(rm:*)',
    ],

    outputFormat: {
      type: 'document',
      preferredFormats: ['markdown', 'text']
    }
  }
}
```

---

## 4. 简化的数据结构

### 4.1 核心数据模型

```typescript
// src/shared/types/index.ts

// 工作群
export interface WorkGroup {
  id: string
  name: string
  status: 'active' | 'paused' | 'completed' | 'archived'
  folderPath: string  // OS 文件夹路径
  createdAt: number
  updatedAt: number

  // 成员（简化）
  employees: string[]  // 员工 ID 列表

  // 任务（简化）
  tasks: Task[]
}

// 任务
export interface Task {
  id: string
  workGroupId: string
  name: string
  description: string
  type: string
  status: 'pending' | 'running' | 'completed' | 'failed'

  // 分配
  assignee: string  // 员工 ID
  cli: 'claude' | 'gemini' | 'copilot'

  // Prompt
  prompt: string  // 完整的 Prompt

  // CLI 配置
  cliOptions: {
    model?: string
    allowedTools?: string[]
    sessionId?: string
    workDir: string
  }

  // 时间
  createdAt: number
  startedAt?: number
  completedAt?: number
  estimatedTime: number

  // 结果
  output?: string
  error?: string
}

// 消息
export interface Message {
  id: string
  workGroupId: string
  senderType: 'boss' | 'linda' | 'employee'
  senderId: string
  senderName: string
  content: string
  type: 'text' | 'file' | 'task_update'
  createdAt: number

  // 元数据
  metadata?: {
    taskId?: string
    file?: {
      name: string
      path: string
      size: number
    }
  }
}

// 员工配置
export interface EmployeeConfig {
  id: string
  name: string
  role: string
  avatar: string
  cli: 'claude' | 'gemini' | 'copilot'
  model: string

  // Prompt 相关
  personality: string[]
  skills: string[]
  systemPrompt: string

  // CLI 工具配置
  allowedTools: string[]
  disallowedTools: string[]

  // 输出规范
  outputFormat: {
    type: string
    preferredFormats: string[]
  }
}
```

### 4.2 简化的数据库（只存元数据）

```sql
-- schema-simple.sql

-- 工作群表
CREATE TABLE work_groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT NOT NULL,
  folder_path TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 任务表
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  work_group_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  assignee TEXT NOT NULL,
  cli TEXT NOT NULL,
  prompt TEXT NOT NULL,
  cli_options TEXT NOT NULL,  -- JSON
  created_at INTEGER NOT NULL,
  started_at INTEGER,
  completed_at INTEGER,
  estimated_time INTEGER,
  output TEXT,
  error TEXT,
  FOREIGN KEY (work_group_id) REFERENCES work_groups(id)
);

-- 消息表
CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  work_group_id TEXT NOT NULL,
  sender_type TEXT NOT NULL,
  sender_id TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  content TEXT NOT NULL,
  type TEXT NOT NULL,
  metadata TEXT,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (work_group_id) REFERENCES work_groups(id)
);

-- 用户偏好表
CREATE TABLE user_preferences (
  user_id TEXT PRIMARY KEY,
  secretary_style TEXT DEFAULT 'linda',
  preferences TEXT  -- JSON
);
```

---

## 5. 实际工作流程示例

### 5.1 场景: 老板让 Linda 分析销售数据

```typescript
// 1. 用户在 UI 输入
const request = {
  text: "帮我分析 Q1 的销售数据，生成一份报告",
  files: [{ name: 'Q1_sales.xlsx', path: '/path/to/Q1_sales.xlsx' }]
}

// 2. Linda 理解需求（调用 Claude CLI）
const analysisPrompt = `
你是 Linda，分析这个需求并拆解任务：
"帮我分析 Q1 的销售数据，生成一份报告"
文件：Q1_sales.xlsx

返回 JSON 格式的任务拆解。
`

const analysis = await cliExecutor.execute('claude', {
  prompt: analysisPrompt,
  outputFormat: 'json',
  model: 'sonnet'
})

// 得到：
// {
//   "subTasks": [
//     { "name": "分析数据", "assignee": "data", "type": "数据分析" },
//     { "name": "撰写报告", "assignee": "pen", "type": "文案创作" }
//   ]
// }

// 3. 创建工作群
const workGroup = await createWorkGroup({
  name: 'Q1 销售数据分析',
  folderPath: '~/Documents/我的AI公司/Q1销售数据分析'
})

// 4. 复制文件到工作群
await fs.copy(
  '/path/to/Q1_sales.xlsx',
  path.join(workGroup.folderPath, '原始文件/Q1_sales.xlsx')
)

// 5. 执行 Task 1: 小数分析数据
const task1Prompt = promptBuilder.buildPrompt({
  employee: 'data',  // 小数
  task: {
    name: '分析数据',
    description: '分析 Q1 销售数据，提取关键指标',
    inputFiles: ['Q1_sales.xlsx'],
    expectedOutput: '生成 analysis.json 和图表'
  }
})

// 调用 Claude CLI（小数身份）
const result1 = await cliExecutor.execute('claude', {
  prompt: task1Prompt,
  workDir: workGroup.folderPath,
  model: 'sonnet',
  allowedTools: ['Read', 'Write', 'Bash(python:*)'],
  sessionId: `${workGroup.id}_data`  // 会话 ID
})

// 6. 执行 Task 2: 小笔写报告
const task2Prompt = promptBuilder.buildPrompt({
  employee: 'pen',  // 小笔
  task: {
    name: '撰写报告',
    description: '根据分析结果撰写销售分析报告',
    inputFiles: ['analysis.json'],
    expectedOutput: '生成 Q1_sales_report.md'
  }
})

const result2 = await cliExecutor.execute('claude', {
  prompt: task2Prompt,
  workDir: workGroup.folderPath,
  model: 'sonnet',
  allowedTools: ['Read', 'Write'],
  sessionId: `${workGroup.id}_pen`
})

// 7. Linda 汇报结果
const summary = styleManager.generateResponse('taskCompleted', {
  workGroupName: workGroup.name,
  filesGenerated: ['analysis.json', 'Q1_sales_report.md', 'chart.png'],
  duration: 8
})

// 发送到前端：
// "✅ 搞定了老板！Q1 销售数据分析已完成。
//  小数和小笔已经处理好了，结果保存在工作群文件夹中。"
```

---

## 6. 核心优势

### 6.1 开发效率

```
传统方式（我们之前的设计）:
  └─ 实现 LLM 客户端: 2 周
  └─ 实现 MCP 管理器: 2 周
  └─ 实现工具执行器: 1 周
  └─ 调试和优化: 2 周
  ─────────────────────────
  总计: 7 周

CLI 方式（优化后）:
  └─ Prompt 构建引擎: 3 天
  └─ CLI 执行封装: 2 天
  └─ 测试和优化: 1 周
  ─────────────────────────
  总计: 2 周

节省: 5 周！🚀
```

### 6.2 维护成本

```
传统方式:
  ❌ 需要跟进 LLM API 变化
  ❌ 需要维护 MCP 协议实现
  ❌ 需要处理各种边界情况
  ❌ 需要自己实现工具调用逻辑

CLI 方式:
  ✅ CLI 工具自动更新
  ✅ 官方维护，稳定可靠
  ✅ 功能自动扩展
  ✅ 专注于业务逻辑
```

### 6.3 功能完整性

```
Claude Code CLI 提供:
  ✅ 完整的 LLM 能力
  ✅ 内置 MCP 支持
  ✅ 丰富的工具集（Read/Write/Edit/Bash...）
  ✅ 会话管理
  ✅ 权限控制
  ✅ 流式输出
  ✅ 多模型支持

我们只需:
  ✅ 构建好的 Prompt
  ✅ 选择合适的工具
  ✅ 管理工作目录
```

---

## 7. 实现路线图（v3.0）

### Phase 1-2: 基础框架（2周）

**Week 1: 核心基础**
- EmployeeManager 核心类
- ConfigLoader（JSON 配置加载）
- CLIExecutor（Claude CLI 执行封装）
- 基础 UI 组件（React + TypeScript）
- IPC 通信层
- SQLite 数据库初始化

**Week 2: 员工系统**
- DependencyInstaller（npm 依赖安装）
- MCP 配置管理
- ToolLoader（预装包 + 按需下载）
- 员工健康检查
- 5 个核心员工 JSON 配置

### Phase 3-4: 核心功能（2周）

**Week 3: Linda + 调度**
- Linda 需求分析引擎（Claude CLI）
- 任务拆解逻辑
- 员工匹配算法
- Multi-Agent 任务执行流程
- TaskQueue（支持并行）

**Week 4: 工作群 + 文件**
- 工作群创建和管理
- 文件系统管理（工作群 = 文件夹）
- 文件监听与同步（chokidar）
- 员工独立工作空间
- 任务结果保存和读取

### Phase 5: 优化打磨（1周）

- UI/UX 优化（流式输出、进度显示）
- 性能优化（并发控制、缓存）
- 错误处理和重试机制
- 日志和调试工具
- E2E 测试

**总计: 4-5 周 MVP！** 🚀

### 开发优先级

**P0（必须）**:
- EmployeeManager + CLIExecutor
- Linda 调度引擎（Multi-Agent）
- 基础 UI 和 IPC
- 核心预装工具

**P1（重要）**:
- 员工可插拔安装
- 工作群文件夹同步
- 任务并行执行
- 实时进度反馈

**P2（优化）**:
- 员工市场
- 多秘书风格
- 任务依赖图可视化
- 性能监控

---

## 8. 总结

### 8.1 架构演进对比

| 方面 | v1.0（自研） | v2.0（CLI Based） | v3.0（Multi-Agent）⭐ |
|-----|------------|------------------|---------------------|
| **LLM 集成** | 自己封装 SDK | 使用 Claude CLI | 使用 Claude CLI |
| **MCP 管理** | 自己实现协议 | CLI 内置 | CLI 内置 + context7 |
| **Prompt 维护** | 需要维护 | 需要维护 | **不需要（MCP）** |
| **员工架构** | 硬编码 | 硬编码 | **JSON 可插拔** |
| **工具预装** | 无 | 无 | **核心预装（~9MB）** |
| **协作模式** | 单 Agent | SubAgent 或 Multi | **Multi-Agent** |
| **可见性** | 低 | 低 | **完整可见** |
| **可扩展性** | 低 | 中 | **高** |
| **开发时间** | 7 周 | 5 周 | **4-5 周** |
| **维护成本** | 高 | 中 | **低** |

### 8.2 v3.0 核心优势

**1. 架构决策优势**
- ✅ **Multi-Agent 而非 SubAgent**: 完整可见性、真正可插拔、易于调试（4.65/5 vs 2.65/5）
- ✅ **MCP 替代 Prompt**: 无需维护 141+ Prompt 模板，文档永远最新
- ✅ **核心工具预装**: 90% 功能离线可用，用户体验好
- ✅ **员工即配置**: JSON 定义，可插拔安装，易于扩展

**2. 开发效率优势**
- 节省 Prompt 维护工作（从 141 个模板降至 0）
- 节省 LLM/MCP 集成工作（Claude CLI 提供）
- 节省工具文档维护（MCP context7 自动提供）
- 开发周期：4-5 周（相比 v1.0 节省 40%）

**3. 产品体验优势**
- 用户看到每个员工的完整对话（Multi-Agent 可见性）
- 核心工具预装，首次使用无需等待下载
- 员工可插拔，用户可自定义或从市场安装
- 工作群 = 文件夹，符合用户心智模型

### 8.3 关键技术文档

本文档是总体架构，详细设计请参考：

1. **[employee-system/SIMPLIFIED-ARCHITECTURE.md](./employee-system/SIMPLIFIED-ARCHITECTURE.md)** - 完整架构设计
2. **[employee-system/subagent-vs-multi-agent-comparison.md](./employee-system/subagent-vs-multi-agent-comparison.md)** - 架构决策对比
3. **[employee-system/claude-cli-capabilities.md](./employee-system/claude-cli-capabilities.md)** - Claude CLI 深度解析
4. **[employee-system/employee-config-spec.md](./employee-system/employee-config-spec.md)** - 员工配置规范
5. **[employee-system/employee-manager-arch.md](./employee-system/employee-manager-arch.md)** - 员工管理器详细设计
6. **[employee-system/electron-bundling-strategy.md](./employee-system/electron-bundling-strategy.md)** - Electron 预装策略

### 8.4 下一步行动

**产品团队**:
1. 基于 v3.0 架构调整 PRD 细节
2. 设计员工市场交互
3. 准备测试用例

**技术团队**:
1. 搭建 Electron + React 基础框架
2. 实现 EmployeeManager + CLIExecutor
3. 创建 5 个核心员工 JSON 配置
4. 实现 Linda Multi-Agent 调度引擎

---

**文档版本**: v3.0 Final - Multi-Agent Architecture
**最后更新**: 2025-10-01
**状态**: ✅ 架构设计完成，可开始编码实现