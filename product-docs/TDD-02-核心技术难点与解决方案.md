# TDD-02: 核心技术难点与解决方案（简化版）

## 版本信息
- **文档版本**: v2.0 Simplified
- **最后更新**: 2025-10-02 14:32
- **状态**: ✅ 简化后的核心问题清单
- **作者**: Technical Team

---

## ⚠️ 架构简化原则

**不要过度设计**:
- ✅ 每个任务 = 一次独立的 `claude` CLI 调用
- ✅ 执行完成后进程自动退出，不需要进程池
- ✅ 用现成工具（如 `ndjson` 解析流式 JSON）
- ✅ Linda 只负责统筹调度，不是复杂的管理系统

**聚焦 MVP 核心价值**:
- 工作群协作模式
- 文件系统原生集成
- Linda 理解需求并分配任务

---

## 核心问题清单

```
📊 真正需要解决的问题:
  1. Linda 如何理解需求（模糊、不完整）
  2. Linda 如何拆解任务（粒度、依赖）
  3. 文件系统如何双向同步
  4. 任务失败了怎么办
  5. 如何保证安全（权限控制）

  总计: 5 个核心问题
```

---

## 1. Linda 需求理解 ⭐ P0

### 问题

老板说话经常模糊：
- "那个文件再分析一下" → 哪个文件？
- "做个报告" → 什么报告？用哪些数据？
- "分析一下" → 数据分析还是文本分析？

### 解决方案

**不自研 NLP，直接用 Claude CLI**:

```typescript
// src/main/linda/UnderstandingEngine.ts

export class LindaUnderstandingEngine {
  async understandRequest(
    userMessage: string,
    workGroupContext: WorkGroupContext
  ): Promise<TaskPlan> {

    // 构建 Prompt
    const prompt = `
你是 Linda，项目经理型秘书。

## 工作群上下文
- 工作群: ${workGroupContext.name}
- 最近文件: ${workGroupContext.recentFiles.map(f => f.name).join(', ')}
- 最近任务: ${workGroupContext.recentTasks.map(t => t.name).join(', ')}

## 老板说
"${userMessage}"

## 你的任务
1. 判断任务类型: document/data/code/writing/research
2. 提取输入文件（如果有模糊指代，推理出来）
3. 提取输出要求
4. 如果信息不够，列出需要询问的问题

返回 JSON:
{
  "taskType": "data",
  "inputFiles": ["sales.xlsx"],
  "outputRequirement": "分析报告",
  "confidence": 0.95,
  "questionsForBoss": []
}
    `

    // 调用 Claude CLI
    const result = await this.execClaude(prompt, {
      outputFormat: 'json'
    })

    // 置信度低或有疑问，询问老板
    if (result.confidence < 0.8 || result.questionsForBoss.length > 0) {
      await this.askBossForClarification(result)
    }

    return result
  }

  // 简单的 CLI 调用封装
  private async execClaude(prompt: string, options: any): Promise<any> {
    const args = [
      '--print',
      '--output-format', options.outputFormat || 'text',
      prompt
    ]

    const { stdout } = await execa('claude', args)
    return JSON.parse(stdout)
  }
}
```

**关键点**:
- ✅ 用 Claude CLI 推理模糊指代（别自己写 NLP）
- ✅ 置信度 < 0.8 时主动问老板
- ✅ 维护简单的工作群上下文（最近 5 个文件、3 个任务）

---

## 2. Linda 任务拆解 ⭐ P0

### 问题

如何将复杂需求拆成合理的子任务？
- 粒度太细 → 10 个任务，太啰嗦
- 粒度太粗 → 1 个任务包含 5 步，员工做不了
- 依赖识别 → "分析数据并生成报告" 应该拆成 2 个任务

### 解决方案

**同样用 Claude CLI**:

```typescript
// src/main/linda/TaskDecomposer.ts

export class TaskDecomposer {
  async decompose(
    understanding: TaskPlan,
    workGroupContext: WorkGroupContext
  ): Promise<Task[]> {

    const prompt = `
你是 Linda，拆解任务。

## 需求
任务类型: ${understanding.taskType}
输入文件: ${understanding.inputFiles.join(', ')}
输出要求: ${understanding.outputRequirement}

## 可用员工
- 小文: 文档处理（PDF/Word/翻译/OCR）
- 小数: 数据分析（Excel/图表/统计）
- 小笔: 文案撰写（邮件/报告/润色）

## 拆解规则
- 简单任务不拆（1 个员工能完成）
- 中等任务拆 2-3 个
- 复杂任务拆 3-5 个
- 每个任务由 1 个员工独立完成

返回 JSON:
{
  "tasks": [
    {
      "name": "分析数据",
      "assignee": "data",  // 员工 ID
      "inputFiles": ["sales.xlsx"],
      "expectedOutput": "analysis.json",
      "estimatedMinutes": 3,
      "dependsOn": []
    },
    {
      "name": "撰写报告",
      "assignee": "pen",
      "inputFiles": ["analysis.json"],
      "expectedOutput": "report.md",
      "estimatedMinutes": 2,
      "dependsOn": ["分析数据"]  // 依赖第一个任务
    }
  ]
}
    `

    const result = await this.execClaude(prompt, { outputFormat: 'json' })

    // 检查循环依赖（简单 DFS）
    if (this.hasCyclicDependency(result.tasks)) {
      throw new Error('任务拆解有循环依赖')
    }

    return result.tasks
  }

  // 简单的循环依赖检测
  private hasCyclicDependency(tasks: Task[]): boolean {
    const visited = new Set<string>()
    const recStack = new Set<string>()

    const dfs = (taskName: string): boolean => {
      visited.add(taskName)
      recStack.add(taskName)

      const task = tasks.find(t => t.name === taskName)
      if (!task) return false

      for (const depName of task.dependsOn || []) {
        if (!visited.has(depName)) {
          if (dfs(depName)) return true
        } else if (recStack.has(depName)) {
          return true // 检测到环
        }
      }

      recStack.delete(taskName)
      return false
    }

    for (const task of tasks) {
      if (!visited.has(task.name) && dfs(task.name)) {
        return true
      }
    }

    return false
  }
}
```

**关键点**:
- ✅ 让 Claude CLI 拆解（它比我们更懂）
- ✅ 简单的循环依赖检测（DFS）
- ✅ 不要搞复杂的 DAG 调度，按依赖顺序执行就行

---

## 3. 文件系统双向同步 ⭐ P0

### 问题

这是核心特性，但容易出问题：
1. **循环更新**: 应用写入 → 触发监听 → 再次写入 → 死循环
2. **冲突处理**: 用户和员工同时改同一文件
3. **大文件**: 上传 100MB 文件很慢

### 解决方案

**用 chokidar 监听 + 标记内部写入**:

```typescript
// src/main/filesystem/FileSync.ts

import chokidar from 'chokidar'

export class FileSystemSync {
  private watcher: FSWatcher
  private internalWrites = new Set<string>()

  // 初始化监听
  init(workGroup: WorkGroup): void {
    this.watcher = chokidar.watch(workGroup.folderPath, {
      ignored: /(^|[\/\\])\../,  // 忽略隐藏文件
      awaitWriteFinish: {        // 等待写入完成再触发
        stabilityThreshold: 2000,
        pollInterval: 100
      }
    })

    this.watcher
      .on('add', path => this.handleFileAdded(path, workGroup))
      .on('change', path => this.handleFileChanged(path, workGroup))
  }

  // 应用内部写入文件（避免循环触发）
  async writeFile(filePath: string, content: string): Promise<void> {
    this.internalWrites.add(filePath)  // 标记

    await fs.writeFile(filePath, content)

    setTimeout(() => {
      this.internalWrites.delete(filePath)  // 100ms 后移除标记
    }, 100)
  }

  // 处理文件变化
  private async handleFileChanged(filePath: string, workGroup: WorkGroup): Promise<void> {
    // 跳过内部写入
    if (this.internalWrites.has(filePath)) {
      return
    }

    console.log(`[FileSync] User modified: ${filePath}`)

    // 通知 Linda（在工作群里发消息）
    await this.notifyLinda(workGroup, `检测到文件变化: ${path.basename(filePath)}`)
  }
}
```

**冲突处理**:

```typescript
// 简单策略：保留两个版本，让用户选
async handleConflict(filePath: string): Promise<void> {
  const userVersion = await fs.readFile(filePath)
  const agentVersion = await fs.readFile(filePath + '.agent')

  // 保存两个版本
  await fs.writeFile(filePath + '.user', userVersion)
  await fs.writeFile(filePath + '.agent', agentVersion)

  // 询问老板
  await this.askBoss(`
文件冲突: ${path.basename(filePath)}
[保留我的版本] [保留员工的版本]
  `)
}
```

**关键点**:
- ✅ 用 `chokidar` 监听（成熟库）
- ✅ `awaitWriteFinish` 避免写入未完成触发
- ✅ 标记内部写入，避免循环
- ✅ 冲突保留两个版本，让用户选
- ❌ MVP 不做大文件优化（V2.0 再做）

---

## 4. 任务容错机制 ⭐ P0

### 问题

任务会失败，如何处理？
- 网络超时
- 文件不存在
- AI 输出不符合要求

### 解决方案

**简单的重试 + 转交 + 降级**:

```typescript
// src/main/core/FaultTolerance.ts

export class FaultTolerance {
  async executeTask(task: Task, employee: Employee): Promise<TaskResult> {
    let attempt = 0
    const maxRetries = 3

    while (attempt < maxRetries) {
      try {
        // 执行任务（调用 Claude CLI）
        const result = await this.execEmployee(task, employee)

        // 验证输出
        if (this.validateOutput(result, task.expectedOutput)) {
          return result  // 成功
        } else {
          throw new Error('输出不符合要求')
        }

      } catch (error) {
        attempt++

        // 可重试的错误
        if (this.isRetryable(error) && attempt < maxRetries) {
          console.log(`[Retry] Attempt ${attempt}/${maxRetries}`)
          await this.sleep(5000 * attempt)  // 指数退避
          continue
        }

        // 不可重试或重试用尽，转交
        return await this.handleFailure(task, employee, error)
      }
    }
  }

  // 失败处理
  private async handleFailure(
    task: Task,
    failedEmployee: Employee,
    error: Error
  ): Promise<TaskResult> {

    // 1. 尝试转交给其他员工
    const alternativeEmployee = await this.findAlternative(task, failedEmployee)

    if (alternativeEmployee) {
      console.log(`[Reassign] ${failedEmployee.name} → ${alternativeEmployee.name}`)
      return await this.executeTask(task, alternativeEmployee)
    }

    // 2. 无法转交，通知 Linda
    await this.notifyLinda(`
任务失败: ${task.name}
员工: ${failedEmployee.name}
原因: ${error.message}

建议老板检查输入或简化需求。
    `)

    throw error
  }

  // 判断错误是否可重试
  private isRetryable(error: Error): boolean {
    const retryable = ['NetworkError', 'TimeoutError', 'RateLimitError']
    return retryable.includes(error.constructor.name)
  }
}
```

**关键点**:
- ✅ 简单的 3 次重试 + 指数退避
- ✅ 重试失败后尝试转交其他员工
- ✅ 无法处理时通知 Linda，让 Linda 告诉老板
- ❌ 不要搞复杂的熔断、降级策略（MVP 不需要）

---

## 5. 工具权限控制 ⭐ P0

### 问题

员工可能执行危险命令：
- `Bash(rm -rf /)`
- 访问系统目录
- 删除工作群以外的文件

### 解决方案

**简单的白名单 + 黑名单**:

```typescript
// src/main/security/ToolPermission.ts

export class ToolPermission {
  // 员工配置
  private employeePermissions = {
    wendy: {  // 小文
      allowedTools: ['Read', 'Write', 'Edit'],
      disallowedTools: ['Bash(*)']  // 不允许任何 Bash 命令
    },
    data: {   // 小数
      allowedTools: ['Read', 'Write', 'Bash(python:*)'],
      disallowedTools: ['Bash(rm:*)', 'Bash(sudo:*)']
    }
  }

  // 验证工具调用
  validateTool(employeeId: string, toolName: string): boolean {
    const perm = this.employeePermissions[employeeId]

    // 检查黑名单
    for (const pattern of perm.disallowedTools) {
      if (this.match(toolName, pattern)) {
        console.warn(`[Permission] ${employeeId} blocked: ${toolName}`)
        return false
      }
    }

    // 检查白名单
    for (const pattern of perm.allowedTools) {
      if (this.match(toolName, pattern)) {
        return true
      }
    }

    return false
  }

  // 简单的通配符匹配
  private match(toolName: string, pattern: string): boolean {
    if (pattern === '*') return true
    if (!pattern.includes('*')) return toolName === pattern

    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$')
    return regex.test(toolName)
  }

  // Bash 命令额外检查
  validateBashCommand(command: string): boolean {
    const dangerous = [
      /rm\s+-rf\s+\//,
      /sudo/,
      /chmod\s+-R\s+777/
    ]

    for (const pattern of dangerous) {
      if (pattern.test(command)) {
        console.error(`[Security] Dangerous command blocked: ${command}`)
        return false
      }
    }

    return true
  }
}
```

**在调用 CLI 时应用**:

```typescript
// src/main/linda/EmployeeExecutor.ts

async executeEmployee(task: Task, employee: Employee): Promise<TaskResult> {
  // 构建 CLI 参数
  const args = [
    '--print',
    '--output-format', 'json',
    '--allowed-tools', ...employee.allowedTools,
    '--disallowed-tools', ...employee.disallowedTools,
    task.description
  ]

  const { stdout } = await execa('claude', args, {
    cwd: workGroup.folderPath  // 限制工作目录
  })

  return JSON.parse(stdout)
}
```

**关键点**:
- ✅ 员工配置中定义 `allowedTools` / `disallowedTools`
- ✅ 调用 CLI 时传入 `--allowed-tools` / `--disallowed-tools`
- ✅ Bash 命令额外正则检查
- ✅ 限制工作目录在工作群文件夹内

---

## 6. 跨平台兼容 ⭐ P1

### 问题

- Windows 用 `\`，Mac/Linux 用 `/`
- Claude CLI 可能未安装

### 解决方案

**简单处理**:

```typescript
// src/main/platform/Platform.ts

export class Platform {
  // 统一路径
  normalizePath(p: string): string {
    return path.normalize(p).replace(/\\/g, '/')
  }

  // 获取文档目录
  getDocumentsDir(): string {
    if (process.platform === 'win32') {
      return path.join(process.env.USERPROFILE, 'Documents')
    }
    return path.join(os.homedir(), 'Documents')
  }

  // 检查 CLI 是否安装
  async checkCLI(): Promise<boolean> {
    try {
      await execa('claude', ['--version'])
      return true
    } catch (error) {
      return false
    }
  }
}
```

**应用启动时检查**:

```typescript
// src/main/index.ts

async function main() {
  const platform = new Platform()

  // 检查 Claude CLI
  const hasClau = await platform.checkCLI()
  if (!hasClaude) {
    dialog.showErrorBox('缺少依赖', '请先安装 Claude CLI\n访问 https://claude.ai')
    app.quit()
    return
  }

  // 继续启动...
}
```

---

## 开发优先级

### P0 - MVP 必须 (2 周)

| 问题 | 工作量 |
|-----|-------|
| 1. Linda 需求理解 | 2 天 |
| 2. Linda 任务拆解 | 2 天 |
| 3. 文件系统同步 | 3 天 |
| 4. 任务容错机制 | 2 天 |
| 5. 工具权限控制 | 1 天 |

**总计**: 10 天（2 周）

### P1 - 优化 (1 周)

- 跨平台适配
- 错误提示优化
- 性能优化

---

## 不要做的事（避免过度设计）

❌ **不要自研**:
- 进程池（每个任务独立 CLI，执行完退出）
- 流式 JSON 解析器（用 `ndjson` 库）
- NLP 引擎（用 Claude CLI 理解需求）
- 复杂的调度系统（简单的队列就够了）

❌ **不要监控**:
- CPU/内存占用（Claude CLI 占用很少）
- 进程健康检查（不需要，执行完就退出）

❌ **不要并发控制**:
- 限制最多 5 个进程（多数情况下不会同时跑很多任务）
- 优先级队列（MVP 按顺序执行就行）

---

## 技术栈总结

```typescript
{
  // 核心
  "runtime": "Electron 28.x",
  "frontend": "React 18 + TypeScript",
  "backend": "Node.js + TypeScript",

  // 数据
  "database": "better-sqlite3",

  // 工具
  "fileWatch": "chokidar",
  "processExec": "execa",
  "pathHandling": "Node.js path",

  // 不自研
  "cli": "claude CLI（官方）",
  "jsonStream": "ndjson（现成库）",
  "nlp": "不需要（用 Claude CLI）"
}
```

---

## 下一步

**Week 1**:
- Day 1-2: Linda 需求理解 + 任务拆解
- Day 3-5: 文件系统同步

**Week 2**:
- Day 1-2: 容错机制
- Day 3: 权限控制
- Day 4-5: 集成测试

---

**文档版本**: v2.0 Simplified
**最后更新**: 2025-10-02 14:32
**核心理念**: 简单、实用、不过度设计

**© 2025 我的 AI 公司团队**
