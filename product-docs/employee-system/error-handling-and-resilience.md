# Multi-Agent 错误处理与容错机制

> **版本**: v1.0
> **创建时间**: 2025-10-01 09:00
> **状态**: ✅ 最新
> **核心原则**: 事事有响应，永不失联，智能容错

---

## 🎯 设计原则

### 核心承诺

```
✅ 事事有响应 - 用户的每个请求都有明确反馈
✅ 永不静默失败 - 所有错误都会被检测和处理
✅ 智能自愈 - 可自动重试的错误自动处理
✅ 清晰决策 - 需要用户决策的场景，提供完整上下文
✅ 进度可见 - 用户始终知道当前状态
```

### 错误分类

```typescript
// 错误严重程度分类
export enum ErrorSeverity {
  INFO = 'info',           // 信息（非错误）
  WARNING = 'warning',     // 警告（可继续）
  RECOVERABLE = 'recoverable',  // 可恢复（需重试）
  CRITICAL = 'critical',   // 严重（需用户决策）
  FATAL = 'fatal'          // 致命（任务失败）
}

// 错误类型
export enum ErrorType {
  // Agent 执行错误
  AGENT_TIMEOUT = 'agent_timeout',           // Agent 超时
  AGENT_CRASHED = 'agent_crashed',           // Agent 崩溃
  AGENT_BUSY = 'agent_busy',                 // Agent 繁忙

  // 工具依赖错误
  TOOL_MISSING = 'tool_missing',             // 工具未安装
  TOOL_FAILED = 'tool_failed',               // 工具执行失败

  // 文件系统错误
  FILE_NOT_FOUND = 'file_not_found',         // 文件不存在
  FILE_ACCESS_DENIED = 'file_access_denied', // 文件无权限
  DISK_FULL = 'disk_full',                   // 磁盘已满

  // 网络错误
  NETWORK_ERROR = 'network_error',           // 网络错误
  API_RATE_LIMIT = 'api_rate_limit',         // API 限流

  // 配置错误
  CONFIG_INVALID = 'config_invalid',         // 配置无效
  MCP_UNAVAILABLE = 'mcp_unavailable',       // MCP 服务不可用

  // 任务相关
  TASK_DEPENDENCY_FAILED = 'task_dependency_failed', // 依赖任务失败
  TASK_CANCELLED = 'task_cancelled',         // 任务被取消
}
```

---

## 🔄 错误处理流程

### 1. Agent 执行错误处理

```typescript
// src/main/linda/TaskExecutor.ts

export class TaskExecutor {
  private maxRetries = 3
  private retryDelays = [5000, 15000, 30000] // 5s, 15s, 30s

  /**
   * 执行任务（带容错）
   */
  async executeTask(
    workGroup: WorkGroup,
    task: Task
  ): Promise<TaskResult> {
    const startTime = Date.now()

    // 更新任务状态为 running
    await this.updateTaskStatus(task.id, 'running', {
      startedAt: startTime,
      attempts: 0
    })

    // 通知前端：任务开始
    this.emit('task:started', {
      workGroupId: workGroup.id,
      taskId: task.id,
      employee: task.assignee,
      estimatedTime: task.estimatedTime
    })

    // 执行任务（带重试）
    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      try {
        // 执行 Agent
        const result = await this.executeAgent(workGroup, task, attempt)

        // 成功：保存结果
        await this.handleSuccess(workGroup, task, result)
        return result

      } catch (error) {
        const errorInfo = this.classifyError(error)

        // 判断是否可重试
        if (this.canRetry(errorInfo, attempt)) {
          // 可重试：等待后重试
          await this.handleRetry(workGroup, task, errorInfo, attempt)
          await this.sleep(this.retryDelays[attempt])
          continue
        } else {
          // 不可重试：上报 Linda
          await this.handleFailure(workGroup, task, errorInfo, attempt)
          throw error
        }
      }
    }

    // 重试耗尽：最终失败
    throw new Error(`任务执行失败，已重试 ${this.maxRetries} 次`)
  }

  /**
   * 执行单个 Agent
   */
  private async executeAgent(
    workGroup: WorkGroup,
    task: Task,
    attempt: number
  ): Promise<TaskResult> {
    const employee = await this.employeeManager.getEmployee(task.assignee)

    // 构建 CLI 命令
    const args = [
      '--print',
      '--output-format', 'json',
      '--allowed-tools', employee.cli.allowedTools.join(','),
      '--disallowed-tools', employee.cli.disallowedTools?.join(','),
      '--mcp-config', employee.mcpConfigPath,
      '--append-system-prompt', employee.systemPrompt,
      '--session-id', task.sessionId,
      task.description
    ]

    // 执行（带超时）
    const timeout = task.timeout || 300000 // 默认 5 分钟

    const { stdout, stderr } = await execa('claude', args, {
      cwd: workGroup.folderPath,
      timeout,
      env: {
        NODE_PATH: this.toolLoader.bundledPath
      }
    })

    // 解析结果
    const result = JSON.parse(stdout)

    return {
      content: result.content,
      usage: result.usage,
      duration: Date.now() - task.startedAt!,
      attempt
    }
  }

  /**
   * 错误分类
   */
  private classifyError(error: any): ErrorInfo {
    // 超时
    if (error.killed && error.timedOut) {
      return {
        type: ErrorType.AGENT_TIMEOUT,
        severity: ErrorSeverity.RECOVERABLE,
        message: 'Agent 执行超时',
        canRetry: true,
        suggestedAction: 'increase_timeout'
      }
    }

    // CLI 崩溃
    if (error.exitCode && error.exitCode !== 0) {
      return {
        type: ErrorType.AGENT_CRASHED,
        severity: ErrorSeverity.CRITICAL,
        message: `Agent 崩溃 (exit code: ${error.exitCode})`,
        canRetry: false,
        suggestedAction: 'report_to_boss',
        details: error.stderr
      }
    }

    // 工具缺失
    if (error.message.includes('command not found')) {
      return {
        type: ErrorType.TOOL_MISSING,
        severity: ErrorSeverity.CRITICAL,
        message: '依赖工具未安装',
        canRetry: false,
        suggestedAction: 'install_dependency'
      }
    }

    // API 限流
    if (error.message.includes('rate limit')) {
      return {
        type: ErrorType.API_RATE_LIMIT,
        severity: ErrorSeverity.RECOVERABLE,
        message: 'API 请求频率限制',
        canRetry: true,
        suggestedAction: 'wait_and_retry',
        retryAfter: 60000 // 1 分钟后重试
      }
    }

    // 网络错误
    if (error.message.includes('ECONNREFUSED') ||
        error.message.includes('ETIMEDOUT')) {
      return {
        type: ErrorType.NETWORK_ERROR,
        severity: ErrorSeverity.RECOVERABLE,
        message: '网络连接失败',
        canRetry: true,
        suggestedAction: 'check_network'
      }
    }

    // 文件权限
    if (error.message.includes('EACCES')) {
      return {
        type: ErrorType.FILE_ACCESS_DENIED,
        severity: ErrorSeverity.CRITICAL,
        message: '文件访问权限不足',
        canRetry: false,
        suggestedAction: 'fix_permissions'
      }
    }

    // 磁盘空间
    if (error.message.includes('ENOSPC')) {
      return {
        type: ErrorType.DISK_FULL,
        severity: ErrorSeverity.FATAL,
        message: '磁盘空间不足',
        canRetry: false,
        suggestedAction: 'free_disk_space'
      }
    }

    // 未知错误
    return {
      type: 'unknown',
      severity: ErrorSeverity.CRITICAL,
      message: error.message || '未知错误',
      canRetry: false,
      suggestedAction: 'report_to_boss',
      details: error.stack
    }
  }

  /**
   * 判断是否可重试
   */
  private canRetry(errorInfo: ErrorInfo, attempt: number): boolean {
    // 已达到最大重试次数
    if (attempt >= this.maxRetries - 1) {
      return false
    }

    // 致命错误不可重试
    if (errorInfo.severity === ErrorSeverity.FATAL) {
      return false
    }

    // 明确标记为可重试
    return errorInfo.canRetry === true
  }

  /**
   * 处理重试
   */
  private async handleRetry(
    workGroup: WorkGroup,
    task: Task,
    errorInfo: ErrorInfo,
    attempt: number
  ): Promise<void> {
    // 更新任务状态
    await this.db.updateTask(task.id, {
      attempts: attempt + 1,
      lastError: errorInfo,
      status: 'retrying'
    })

    // 通知前端
    this.emit('task:retrying', {
      workGroupId: workGroup.id,
      taskId: task.id,
      attempt: attempt + 1,
      maxRetries: this.maxRetries,
      reason: errorInfo.message,
      retryIn: this.retryDelays[attempt]
    })

    // 记录日志
    console.warn(`[Task ${task.id}] 重试 ${attempt + 1}/${this.maxRetries}: ${errorInfo.message}`)
  }

  /**
   * 处理成功
   */
  private async handleSuccess(
    workGroup: WorkGroup,
    task: Task,
    result: TaskResult
  ): Promise<void> {
    // 更新任务状态
    await this.db.updateTask(task.id, {
      status: 'completed',
      output: result.content,
      completedAt: Date.now(),
      duration: result.duration,
      usage: result.usage
    })

    // 添加消息到工作群
    await this.db.addMessage({
      workGroupId: workGroup.id,
      senderType: 'employee',
      senderId: task.assignee,
      senderName: (await this.employeeManager.getEmployee(task.assignee)).name,
      content: result.content,
      type: 'text',
      createdAt: Date.now(),
      metadata: {
        taskId: task.id
      }
    })

    // 通知前端
    this.emit('task:completed', {
      workGroupId: workGroup.id,
      taskId: task.id,
      result
    })
  }

  /**
   * 处理失败（上报 Linda）
   */
  private async handleFailure(
    workGroup: WorkGroup,
    task: Task,
    errorInfo: ErrorInfo,
    attempts: number
  ): Promise<void> {
    // 更新任务状态
    await this.db.updateTask(task.id, {
      status: 'failed',
      error: errorInfo,
      failedAt: Date.now(),
      attempts
    })

    // 通知前端
    this.emit('task:failed', {
      workGroupId: workGroup.id,
      taskId: task.id,
      error: errorInfo
    })

    // 上报给 Linda（让 Linda 决定下一步）
    await this.reportToLinda(workGroup, task, errorInfo)
  }

  /**
   * 上报给 Linda
   */
  private async reportToLinda(
    workGroup: WorkGroup,
    task: Task,
    errorInfo: ErrorInfo
  ): Promise<void> {
    // Linda 分析错误并提供解决方案
    const lindaDecision = await this.linda.analyzeFailure({
      workGroup,
      task,
      error: errorInfo
    })

    // Linda 的决策会在 LindaEngine 中处理
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
```

---

## 🤖 Linda 的智能决策机制

### 2. Linda 错误分析与决策

```typescript
// src/main/linda/LindaEngine.ts

export class LindaEngine {
  /**
   * 分析任务失败并决策
   */
  async analyzeFailure(context: {
    workGroup: WorkGroup
    task: Task
    error: ErrorInfo
  }): Promise<LindaDecision> {
    const { workGroup, task, error } = context

    // Linda 调用 Claude CLI 分析错误
    const analysis = await this.analyzeThroughClaude(context)

    // 根据分析结果决策
    const decision = this.makeDecision(analysis, error)

    // 执行决策
    await this.executeDecision(workGroup, task, decision)

    return decision
  }

  /**
   * 通过 Claude 分析错误（Linda 的智能）
   */
  private async analyzeThroughClaude(context: {
    workGroup: WorkGroup
    task: Task
    error: ErrorInfo
  }): Promise<FailureAnalysis> {
    const { workGroup, task, error } = context

    const analysisPrompt = `
你是 Linda，老板的专业秘书。现在有一个任务执行失败了，需要你分析并提供解决方案。

## 任务信息
- 任务名称: ${task.name}
- 负责员工: ${task.assignee}
- 任务描述: ${task.description}

## 错误信息
- 错误类型: ${error.type}
- 错误消息: ${error.message}
- 严重程度: ${error.severity}
${error.details ? `- 详细信息: ${error.details}` : ''}

## 请分析并返回 JSON 格式
{
  "cause": "错误根本原因分析",
  "canAutoResolve": true/false,
  "autoResolveStrategy": "如果可以自动解决，说明策略",
  "needsBossDecision": true/false,
  "alternativeSolutions": [
    {
      "option": "方案1",
      "description": "详细说明",
      "pros": "优点",
      "cons": "缺点",
      "estimatedTime": 5
    }
  ],
  "recommendation": "推荐方案及理由",
  "bossMessage": "给老板的友好汇报（如果需要老板决策）"
}
    `

    const args = [
      '--print',
      '--output-format', 'json',
      '--append-system-prompt', this.getLindaSystemPrompt(),
      '--session-id', workGroup.id,
      analysisPrompt
    ]

    const { stdout } = await execa('claude', args)
    return JSON.parse(stdout)
  }

  /**
   * 做出决策
   */
  private makeDecision(
    analysis: FailureAnalysis,
    error: ErrorInfo
  ): LindaDecision {
    // 可以自动解决
    if (analysis.canAutoResolve) {
      return {
        type: 'auto_resolve',
        strategy: analysis.autoResolveStrategy!,
        action: this.mapStrategyToAction(analysis.autoResolveStrategy!)
      }
    }

    // 需要老板决策
    if (analysis.needsBossDecision) {
      return {
        type: 'ask_boss',
        message: analysis.bossMessage,
        options: analysis.alternativeSolutions,
        recommendation: analysis.recommendation
      }
    }

    // 无法解决，标记为失败
    return {
      type: 'mark_failed',
      reason: analysis.cause,
      message: analysis.bossMessage
    }
  }

  /**
   * 执行决策
   */
  private async executeDecision(
    workGroup: WorkGroup,
    task: Task,
    decision: LindaDecision
  ): Promise<void> {
    switch (decision.type) {
      case 'auto_resolve':
        await this.autoResolve(workGroup, task, decision)
        break

      case 'ask_boss':
        await this.askBoss(workGroup, task, decision)
        break

      case 'mark_failed':
        await this.markTaskFailed(workGroup, task, decision)
        break
    }
  }

  /**
   * 自动解决
   */
  private async autoResolve(
    workGroup: WorkGroup,
    task: Task,
    decision: LindaDecision
  ): Promise<void> {
    // 发送 Linda 消息：正在自动处理
    await this.sendLindaMessage(workGroup, {
      content: `老板，"${task.name}"遇到了一点小问题，我正在处理...`,
      type: 'info',
      metadata: {
        taskId: task.id,
        strategy: decision.strategy
      }
    })

    // 执行自动解决策略
    try {
      await decision.action!(task)

      // 重新执行任务
      await this.taskExecutor.executeTask(workGroup, task)

      // 发送成功消息
      await this.sendLindaMessage(workGroup, {
        content: `✅ 问题已解决，任务继续进行中。`,
        type: 'success'
      })

    } catch (error) {
      // 自动解决失败，升级到需要老板决策
      const fallbackDecision: LindaDecision = {
        type: 'ask_boss',
        message: `老板，"${task.name}"遇到了问题，我尝试自动处理但没有成功。需要您帮忙决策。`,
        options: [],
        recommendation: '建议暂停任务，由专业人员检查'
      }

      await this.askBoss(workGroup, task, fallbackDecision)
    }
  }

  /**
   * 询问老板
   */
  private async askBoss(
    workGroup: WorkGroup,
    task: Task,
    decision: LindaDecision
  ): Promise<void> {
    // 构建选项卡片
    const optionsText = decision.options.map((opt, index) =>
      `**方案 ${index + 1}: ${opt.option}**
- 说明: ${opt.description}
- 优点: ${opt.pros}
- 缺点: ${opt.cons}
- 预计时间: ${opt.estimatedTime} 分钟`
    ).join('\n\n')

    const message = `
${decision.message}

## 可选方案

${optionsText}

## 我的建议
${decision.recommendation}

请选择一个方案，或者告诉我您的想法。
    `.trim()

    // 发送 Linda 消息（带决策选项）
    await this.sendLindaMessage(workGroup, {
      content: message,
      type: 'decision_request',
      metadata: {
        taskId: task.id,
        options: decision.options,
        awaitingBossDecision: true
      }
    })

    // 暂停任务，等待老板决策
    await this.db.updateTask(task.id, {
      status: 'awaiting_decision',
      decisionContext: decision
    })

    // 通知前端：显示决策 UI
    this.emit('task:decision_required', {
      workGroupId: workGroup.id,
      taskId: task.id,
      decision
    })
  }

  /**
   * 标记任务失败
   */
  private async markTaskFailed(
    workGroup: WorkGroup,
    task: Task,
    decision: LindaDecision
  ): Promise<void> {
    await this.db.updateTask(task.id, {
      status: 'failed',
      failureReason: decision.reason
    })

    await this.sendLindaMessage(workGroup, {
      content: `❌ 抱歉老板，"${task.name}"执行失败了。\n\n原因: ${decision.reason}\n\n${decision.message}`,
      type: 'error',
      metadata: {
        taskId: task.id
      }
    })
  }

  /**
   * 处理老板的决策
   */
  async handleBossDecision(
    workGroup: WorkGroup,
    taskId: string,
    decision: {
      action: 'retry' | 'skip' | 'cancel' | 'custom'
      customInstruction?: string
    }
  ): Promise<void> {
    const task = await this.db.getTask(taskId)

    switch (decision.action) {
      case 'retry':
        // 重新执行任务
        await this.sendLindaMessage(workGroup, {
          content: `收到！我马上重新安排 "${task.name}"。`,
          type: 'info'
        })

        await this.taskExecutor.executeTask(workGroup, task)
        break

      case 'skip':
        // 跳过任务，继续后续
        await this.db.updateTask(taskId, {
          status: 'skipped',
          skippedReason: '老板决定跳过'
        })

        await this.sendLindaMessage(workGroup, {
          content: `好的，我跳过 "${task.name}"，继续处理后面的任务。`,
          type: 'info'
        })

        // 继续执行依赖任务
        await this.continueWorkGroup(workGroup)
        break

      case 'cancel':
        // 取消整个工作群
        await this.cancelWorkGroup(workGroup)

        await this.sendLindaMessage(workGroup, {
          content: `明白了，我已取消整个工作。`,
          type: 'info'
        })
        break

      case 'custom':
        // 自定义指令，重新分析
        await this.sendLindaMessage(workGroup, {
          content: `收到您的指示，让我重新安排...`,
          type: 'info'
        })

        // 重新分析需求
        const newAnalysis = await this.analyzeRequest({
          text: decision.customInstruction!,
          workGroupId: workGroup.id,
          context: { failedTask: task }
        })

        // 执行新方案
        await this.executeNewPlan(workGroup, newAnalysis)
        break
    }
  }

  /**
   * 发送 Linda 消息
   */
  private async sendLindaMessage(
    workGroup: WorkGroup,
    message: {
      content: string
      type: 'info' | 'success' | 'error' | 'decision_request'
      metadata?: any
    }
  ): Promise<void> {
    await this.db.addMessage({
      workGroupId: workGroup.id,
      senderType: 'linda',
      senderId: 'linda',
      senderName: 'Linda',
      content: message.content,
      type: message.type,
      createdAt: Date.now(),
      metadata: message.metadata
    })

    this.emit('linda:message', {
      workGroupId: workGroup.id,
      message
    })
  }

  private getLindaSystemPrompt(): string {
    return `
你是 Linda，一位经验丰富的项目经理型秘书。

你的职责：
- 分析任务执行中的问题
- 提供清晰的解决方案
- 在可能的情况下自动处理问题
- 需要时向老板汇报并请求决策

你的风格：
- 专业但友好
- 清晰简洁
- 注重结果
- 提供具体可行的方案
    `.trim()
  }

  /**
   * 策略映射到行动
   */
  private mapStrategyToAction(strategy: string): (task: Task) => Promise<void> {
    // 根据策略返回对应的自动处理函数
    const strategyMap: Record<string, (task: Task) => Promise<void>> = {
      'install_missing_tool': async (task) => {
        // 自动安装缺失的工具
        const employee = await this.employeeManager.getEmployee(task.assignee)
        await this.employeeManager.installDependencies(employee.id)
      },

      'increase_timeout': async (task) => {
        // 增加超时时间
        await this.db.updateTask(task.id, {
          timeout: task.timeout! * 2 // 加倍超时时间
        })
      },

      'wait_for_rate_limit': async (task) => {
        // 等待 API 限流恢复
        await this.sleep(60000) // 等待 1 分钟
      }
    }

    return strategyMap[strategy] || (async () => {})
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
```

---

## 📊 状态机设计

### 3. 任务状态流转

```typescript
// 任务状态定义
export enum TaskStatus {
  PENDING = 'pending',                 // 等待执行
  RUNNING = 'running',                 // 执行中
  RETRYING = 'retrying',               // 重试中
  AWAITING_DECISION = 'awaiting_decision', // 等待老板决策
  COMPLETED = 'completed',             // 已完成
  FAILED = 'failed',                   // 失败
  SKIPPED = 'skipped',                 // 已跳过
  CANCELLED = 'cancelled'              // 已取消
}

// 状态转换规则
const STATE_TRANSITIONS = {
  pending: ['running', 'cancelled'],
  running: ['completed', 'failed', 'retrying', 'awaiting_decision'],
  retrying: ['running', 'failed', 'awaiting_decision'],
  awaiting_decision: ['running', 'skipped', 'cancelled', 'failed'],
  completed: [],
  failed: ['running'], // 老板可以要求重试失败的任务
  skipped: [],
  cancelled: []
}
```

### 4. 状态可视化

```
                    ┌─────────┐
                    │ PENDING │
                    └────┬────┘
                         │
                         ▼
                    ┌─────────┐
              ┌─────│ RUNNING │─────┐
              │     └────┬────┘     │
              │          │          │
              │          ▼          │
              │     ┌─────────┐    │
              │     │RETRYING │────┘
              │     └────┬────┘
              │          │
              ▼          ▼
       ┌──────────┐  ┌──────────────────┐
       │COMPLETED │  │AWAITING_DECISION │
       └──────────┘  └────────┬─────────┘
                              │
              ┌───────────────┼────────────┐
              │               │            │
              ▼               ▼            ▼
        ┌─────────┐     ┌─────────┐  ┌─────────┐
        │ SKIPPED │     │ FAILED  │  │CANCELLED│
        └─────────┘     └─────────┘  └─────────┘
```

---

## 🎯 常见场景处理

### 场景 1: Agent 超时

```typescript
// 错误类型: AGENT_TIMEOUT
// 严重程度: RECOVERABLE
// 处理策略:

1. 第一次超时 (5s 后重试)
   Linda: "老板，小文处理文档有点慢，我让她继续..."
   → 自动重试

2. 第二次超时 (15s 后重试)
   Linda: "老板，小文还在处理中，可能文档比较复杂，再等等..."
   → 自动重试（增加超时时间）

3. 第三次超时
   Linda: "老板，小文处理这个文档遇到困难了。我有几个建议：

   方案 1: 分解任务
   - 将大文档拆分成小块处理
   - 预计时间: 10 分钟

   方案 2: 更换员工
   - 让小研帮忙处理
   - 预计时间: 5 分钟

   方案 3: 跳过此任务
   - 继续处理后续任务

   我的建议: 方案 1，文档内容较多，分块处理更稳妥。

   您觉得呢？"

   → 等待老板决策
```

### 场景 2: 工具缺失

```typescript
// 错误类型: TOOL_MISSING
// 严重程度: CRITICAL
// 处理策略:

Linda 检测到缺失工具: sharp

1. 检查是否可自动安装
   → 是预装包但用户删除了？尝试重新安装
   → 是可选包？检查网络后尝试下载

2. 自动安装成功
   Linda: "老板，小文需要的工具我已经安装好了，任务继续..."
   → 自动重新执行任务

3. 自动安装失败（网络问题）
   Linda: "老板，小文需要一个工具（sharp）但我无法下载。

   可能原因: 网络连接有问题

   方案 1: 检查网络后重试
   方案 2: 跳过图片处理部分
   方案 3: 使用其他工具替代

   需要您决定怎么处理。"

   → 等待老板决策
```

### 场景 3: 依赖任务失败

```typescript
// 错误类型: TASK_DEPENDENCY_FAILED
// 严重程度: CRITICAL
// 处理策略:

任务流: A → B → C
任务 B 失败

Linda: "老板，有个情况需要您知道：

'分析数据'（任务 B）执行失败了，导致后面的'生成报告'（任务 C）无法进行。

原因: 数据文件格式不正确

方案 1: 修复数据文件后重试
- 我可以尝试自动修复常见格式问题
- 预计时间: 3 分钟

方案 2: 手动处理数据
- 您手动修正数据文件后，我重新运行
- 预计时间: 取决于您

方案 3: 调整后续任务
- 跳过任务 C，只完成可以做的部分

我的建议: 方案 1，我先尝试自动修复。

可以吗？"

→ 如果老板同意方案 1，Linda 自动处理
→ 否则等待老板指示
```

### 场景 4: API 限流

```typescript
// 错误类型: API_RATE_LIMIT
// 严重程度: RECOVERABLE
// 处理策略:

Linda: "老板，Claude API 请求太频繁，需要等待 1 分钟。我会自动重试，您不用担心。"

→ 自动等待后重试
→ 老板看到进度条倒计时
→ 不需要老板介入
```

---

## 📱 前端 UI 展示

### 5. 错误消息 UI

```typescript
// 前端显示错误卡片
interface ErrorMessageCard {
  // Linda 头像
  avatar: 'linda'

  // 消息类型
  type: 'decision_request' | 'info' | 'error'

  // 主要消息
  message: string

  // 决策选项（如果需要）
  options?: Array<{
    id: string
    label: string
    description: string
    recommended?: boolean
  }>

  // 倒计时（自动重试）
  countdown?: {
    remaining: number
    total: number
    action: string
  }

  // 行动按钮
  actions: Array<{
    label: string
    action: () => void
    variant: 'primary' | 'secondary' | 'danger'
  }>
}
```

### 6. Linda 决策 UI 示例

```tsx
// React 组件
function LindaDecisionCard({ decision }: { decision: LindaDecision }) {
  return (
    <div className="linda-decision-card">
      <div className="header">
        <Avatar name="Linda" />
        <span className="badge">需要您决策</span>
      </div>

      <div className="message">
        {decision.message}
      </div>

      <div className="options">
        <h4>可选方案</h4>
        {decision.options.map((opt, index) => (
          <OptionCard
            key={index}
            option={opt}
            recommended={decision.recommendation.includes(opt.option)}
            onSelect={() => handleSelect(opt)}
          />
        ))}
      </div>

      <div className="recommendation">
        <strong>Linda 的建议:</strong> {decision.recommendation}
      </div>

      <div className="actions">
        <Button variant="secondary">让我想想</Button>
        <Button
          variant="primary"
          onClick={() => handleAcceptRecommendation()}
        >
          按你的建议来
        </Button>
        <Button variant="text">自定义方案</Button>
      </div>
    </div>
  )
}
```

---

## 🔒 安全性考虑

### 7. 自动解决权限控制

```typescript
// 配置哪些错误可以自动解决
const AUTO_RESOLVE_WHITELIST = {
  AGENT_TIMEOUT: {
    maxAutoRetries: 2,
    requiresBossApproval: false
  },

  API_RATE_LIMIT: {
    maxAutoRetries: 5,
    requiresBossApproval: false
  },

  TOOL_MISSING: {
    maxAutoRetries: 1,
    requiresBossApproval: true, // 安装工具需要老板同意（首次）
    rememberDecision: true       // 记住决定，下次自动执行
  },

  NETWORK_ERROR: {
    maxAutoRetries: 3,
    requiresBossApproval: false
  }
}
```

---

## 📈 监控和日志

### 8. 错误统计和报告

```typescript
// 定期生成错误报告
interface ErrorReport {
  period: '24h' | '7d' | '30d'

  summary: {
    totalTasks: number
    successRate: number
    failureRate: number
    autoResolvedRate: number
  }

  topErrors: Array<{
    type: ErrorType
    count: number
    autoResolvedCount: number
    needBossDecisionCount: number
  }>

  recommendations: Array<{
    issue: string
    solution: string
    priority: 'high' | 'medium' | 'low'
  }>
}

// Linda 每周汇报
Linda: "老板，这是本周的工作总结：

✅ 完成任务: 47 个
⚠️ 遇到问题: 8 个
🔧 我自己解决: 6 个
📋 需要您决策: 2 个

主要问题:
1. 网络偶尔不稳定（3 次）- 已自动重试
2. PDF 工具缺失（2 次）- 已安装

建议:
考虑升级网络套餐，可以提升 30% 效率。

详细报告已保存在工作群。"
```

---

## 🎯 总结

### 核心承诺兑现

```
✅ 事事有响应
   - 每个任务都有明确状态
   - Linda 始终保持沟通
   - 老板永远知道发生了什么

✅ 永不静默失败
   - 所有错误都被捕获
   - 错误都有分类和处理
   - 没有"黑洞"任务

✅ 智能自愈
   - 可恢复错误自动重试
   - 常见问题自动解决
   - 减少老板介入

✅ 清晰决策
   - 提供完整上下文
   - 多个可选方案
   - Linda 的专业建议
   - 老板做最终决定

✅ 进度可见
   - 实时状态更新
   - 重试倒计时
   - 等待决策提示
   - 完整执行日志
```

这套机制确保了 Multi-Agent 架构下的**高可靠性**和**优秀用户体验**。
