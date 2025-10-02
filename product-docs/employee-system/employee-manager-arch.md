# 员工管理器架构设计

> **版本**: v1.0
> **更新时间**: 2025-09-30 19:35
> **状态**: ✅ 最新
> **核心**: Multi-Agent 模式下的员工管理器实现

---

## 🏗️ 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                        用户界面层                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │ 员工市场  │  │ 我的团队  │  │ 任务管理  │  │ 设置中心  │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
└─────────────────────────────────────────────────────────────┘
                          ↓ IPC
┌─────────────────────────────────────────────────────────────┐
│                      员工管理器层                             │
│  ┌────────────────────────────────────────────────────────┐ │
│  │              EmployeeManager (核心)                     │ │
│  │  - loadEmployee()      - installEmployee()            │ │
│  │  - executeTask()       - checkHealth()                │ │
│  └────────────────────────────────────────────────────────┘ │
│                          ↓                                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│  │ Config   │  │ Installer│  │ Executor │  │ Monitor  │  │
│  │ Loader   │  │          │  │          │  │          │  │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘  │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│                      工具执行层                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│  │ Claude   │  │ npm      │  │ MCP      │  │ File     │  │
│  │ CLI      │  │ Executor │  │ Server   │  │ System   │  │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘  │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│                      存储层                                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│  │ SQLite   │  │ Config   │  │ Workspace│  │ Cache    │  │
│  │ Database │  │ Files    │  │ Files    │  │          │  │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## 📦 核心模块设计

### 1. EmployeeManager（员工管理器）

```typescript
/**
 * 员工管理器 - 核心模块
 */
export class EmployeeManager {
  private configLoader: ConfigLoader
  private installer: EmployeeInstaller
  private executor: TaskExecutor
  private monitor: HealthMonitor
  private db: Database

  constructor(options: ManagerOptions) {
    this.configLoader = new ConfigLoader()
    this.installer = new EmployeeInstaller()
    this.executor = new TaskExecutor()
    this.monitor = new HealthMonitor()
    this.db = new Database(options.dbPath)
  }

  /**
   * 加载员工配置
   */
  async loadEmployee(employeeId: string): Promise<Employee> {
    // 1. 读取配置文件
    const config = await this.configLoader.load(employeeId)

    // 2. 验证配置
    await this.configLoader.validate(config)

    // 3. 创建员工实例
    const employee = new Employee(config)

    // 4. 注册到数据库
    await this.db.registerEmployee(employee)

    return employee
  }

  /**
   * 安装员工（安装依赖）
   */
  async installEmployee(employeeId: string): Promise<InstallResult> {
    const config = await this.loadEmployee(employeeId)

    // 1. 检查依赖冲突
    await this.installer.checkConflicts(config.dependencies)

    // 2. 创建工作空间
    const workspace = await this.createWorkspace(employeeId)

    // 3. 安装 npm 依赖
    await this.installer.installNpm(
      config.dependencies.npm,
      workspace.nodeModules
    )

    // 4. 配置 MCP 服务
    for (const mcp of config.dependencies.mcp) {
      await this.installer.configureMCP(mcp, workspace)
    }

    // 5. 运行测试
    const testResult = await this.runTests(employeeId)
    if (!testResult.success) {
      throw new Error(`员工测试失败: ${testResult.error}`)
    }

    // 6. 标记为已安装
    await this.db.markInstalled(employeeId)

    return {
      success: true,
      employeeId,
      workspace: workspace.root,
      installedTools: config.dependencies.npm.length
    }
  }

  /**
   * 执行任务
   */
  async executeTask(
    employeeId: string,
    task: Task
  ): Promise<TaskResult> {
    const employee = await this.loadEmployee(employeeId)
    const workspace = await this.getWorkspace(employeeId)

    // 1. 构建 CLI 命令
    const command = this.executor.buildCommand(employee, task, workspace)

    // 2. 执行命令
    const result = await this.executor.execute(command)

    // 3. 解析结果
    const parsed = await this.executor.parseResult(result)

    // 4. 记录日志
    await this.db.logTask(employeeId, task, parsed)

    return parsed
  }

  /**
   * 检查健康状态
   */
  async checkHealth(employeeId: string): Promise<HealthStatus> {
    const employee = await this.loadEmployee(employeeId)
    const workspace = await this.getWorkspace(employeeId)

    // 1. 检查工具可用性
    const toolsStatus = await this.monitor.checkTools(
      employee.dependencies.npm
    )

    // 2. 检查工作空间
    const workspaceStatus = await this.monitor.checkWorkspace(workspace)

    // 3. 检查 MCP 服务
    const mcpStatus = await this.monitor.checkMCP(
      employee.dependencies.mcp
    )

    return {
      overall: this.calculateOverallHealth(toolsStatus, workspaceStatus, mcpStatus),
      tools: toolsStatus,
      workspace: workspaceStatus,
      mcp: mcpStatus
    }
  }

  /**
   * 卸载员工
   */
  async uninstallEmployee(employeeId: string): Promise<void> {
    // 1. 删除工作空间
    const workspace = await this.getWorkspace(employeeId)
    await fs.remove(workspace.root)

    // 2. 从数据库移除
    await this.db.unregisterEmployee(employeeId)

    // 3. 清理缓存
    await this.clearCache(employeeId)
  }
}
```

---

### 2. ConfigLoader（配置加载器）

```typescript
/**
 * 配置加载器
 */
export class ConfigLoader {
  private schemasPath: string

  /**
   * 加载员工配置
   */
  async load(employeeId: string): Promise<EmployeeConfig> {
    const configPath = this.getConfigPath(employeeId)

    // 1. 读取 JSON 文件
    const raw = await fs.readJson(configPath)

    // 2. 验证 schema
    await this.validate(raw)

    // 3. 解析配置
    return this.parse(raw)
  }

  /**
   * 验证配置
   */
  async validate(config: any): Promise<void> {
    const schema = await fs.readJson(`${this.schemasPath}/employee.schema.json`)

    const ajv = new Ajv()
    const validate = ajv.compile(schema)

    if (!validate(config)) {
      throw new Error(`配置验证失败: ${ajv.errorsText(validate.errors)}`)
    }
  }

  /**
   * 解析配置
   */
  private parse(raw: any): EmployeeConfig {
    return {
      ...raw,
      // 解析依赖版本
      dependencies: {
        npm: raw.dependencies.npm.map(dep => {
          const [name, version] = dep.split('@')
          return { name, version: version || 'latest' }
        }),
        mcp: raw.dependencies.mcp
      }
    }
  }

  private getConfigPath(employeeId: string): string {
    return path.join(
      app.getPath('userData'),
      'employees',
      employeeId,
      'employee.json'
    )
  }
}
```

---

### 3. EmployeeInstaller（员工安装器）

```typescript
/**
 * 员工安装器
 */
export class EmployeeInstaller {
  /**
   * 安装 npm 依赖
   */
  async installNpm(
    packages: NpmPackage[],
    targetDir: string
  ): Promise<void> {
    // 1. 优先使用预装版本
    const bundled = await this.getBundledPackages()
    const needsInstall = packages.filter(
      pkg => !bundled.includes(pkg.name)
    )

    if (needsInstall.length === 0) {
      console.log('所有依赖均使用预装版本')
      return
    }

    // 2. 安装缺失的包
    const installList = needsInstall.map(pkg =>
      pkg.version ? `${pkg.name}@${pkg.version}` : pkg.name
    )

    await execa('npm', ['install', ...installList], {
      cwd: targetDir,
      env: {
        ...process.env,
        npm_config_registry: this.getRegistry()
      }
    })
  }

  /**
   * 配置 MCP 服务
   */
  async configureMCP(
    mcp: MCPConfig,
    workspace: Workspace
  ): Promise<void> {
    const mcpConfigPath = path.join(
      workspace.root,
      '.mcp',
      `${mcp.name}.json`
    )

    await fs.ensureDir(path.dirname(mcpConfigPath))
    await fs.writeJson(mcpConfigPath, {
      server: mcp.name,
      topics: mcp.topics || []
    }, { spaces: 2 })
  }

  /**
   * 检查依赖冲突
   */
  async checkConflicts(dependencies: Dependencies): Promise<void> {
    // 检查是否有不兼容的包版本
    // TODO: 实现依赖冲突检测
  }

  /**
   * 获取预装包列表
   */
  private async getBundledPackages(): Promise<string[]> {
    const bundledPath = path.join(
      process.resourcesPath,
      'bundled-packages.json'
    )

    if (await fs.pathExists(bundledPath)) {
      const { packages } = await fs.readJson(bundledPath)
      return packages
    }

    return []
  }

  /**
   * 获取 npm 镜像地址
   */
  private getRegistry(): string {
    // 国内用户自动使用淘宝镜像
    const locale = app.getLocale()
    return locale === 'zh-CN'
      ? 'https://registry.npmmirror.com'
      : 'https://registry.npmjs.org'
  }
}
```

---

### 4. TaskExecutor（任务执行器）

```typescript
/**
 * 任务执行器
 */
export class TaskExecutor {
  /**
   * 构建 CLI 命令
   */
  buildCommand(
    employee: Employee,
    task: Task,
    workspace: Workspace
  ): Command {
    const args = [
      '--print',
      '--dangerously-skip-permissions'
    ]

    // 添加允许的工具
    if (employee.cli.allowedTools) {
      args.push('--allowed-tools', ...employee.cli.allowedTools)
    }

    // 添加禁止的工具
    if (employee.cli.disallowedTools) {
      args.push('--disallowed-tools', ...employee.cli.disallowedTools)
    }

    // 添加 MCP 配置
    if (employee.dependencies.mcp.length > 0) {
      const mcpConfig = path.join(workspace.root, '.mcp')
      args.push('--mcp-config', mcpConfig)
    }

    // 添加提示词
    const prompt = this.buildPrompt(employee, task)
    args.push(prompt)

    return {
      command: 'claude',
      args,
      options: {
        cwd: workspace.root,
        env: {
          ...process.env,
          NODE_PATH: workspace.nodeModules
        }
      }
    }
  }

  /**
   * 构建提示词
   */
  private buildPrompt(employee: Employee, task: Task): string {
    return `
${employee.systemPrompt}

## 当前任务
${task.description}

## 工作目录
${task.workingDirectory}

## 期望输出
${task.expectedOutput}

请完成任务。
    `.trim()
  }

  /**
   * 执行命令
   */
  async execute(command: Command): Promise<ExecutionResult> {
    const { stdout, stderr, exitCode } = await execa(
      command.command,
      command.args,
      command.options
    )

    return {
      success: exitCode === 0,
      output: stdout,
      error: stderr,
      exitCode
    }
  }

  /**
   * 解析结果
   */
  async parseResult(result: ExecutionResult): Promise<TaskResult> {
    if (!result.success) {
      return {
        success: false,
        error: result.error
      }
    }

    // 尝试解析 JSON 输出
    try {
      const parsed = JSON.parse(result.output)
      return {
        success: true,
        data: parsed
      }
    } catch {
      // 如果不是 JSON，返回纯文本
      return {
        success: true,
        data: result.output
      }
    }
  }
}
```

---

### 5. HealthMonitor（健康监控器）

```typescript
/**
 * 健康监控器
 */
export class HealthMonitor {
  /**
   * 检查工具可用性
   */
  async checkTools(packages: NpmPackage[]): Promise<ToolsStatus> {
    const results = await Promise.all(
      packages.map(async pkg => {
        try {
          require.resolve(pkg.name)
          return { name: pkg.name, available: true }
        } catch {
          return { name: pkg.name, available: false }
        }
      })
    )

    const available = results.filter(r => r.available).length
    const total = results.length

    return {
      health: available === total ? 'healthy' : 'degraded',
      available,
      total,
      details: results
    }
  }

  /**
   * 检查工作空间
   */
  async checkWorkspace(workspace: Workspace): Promise<WorkspaceStatus> {
    const checks = {
      rootExists: await fs.pathExists(workspace.root),
      writable: await this.isWritable(workspace.root),
      hasNodeModules: await fs.pathExists(workspace.nodeModules),
      diskSpace: await this.checkDiskSpace(workspace.root)
    }

    return {
      health: Object.values(checks).every(v => v) ? 'healthy' : 'unhealthy',
      checks
    }
  }

  /**
   * 检查 MCP 服务
   */
  async checkMCP(mcpConfigs: MCPConfig[]): Promise<MCPStatus> {
    // TODO: 实现 MCP 服务健康检查
    return {
      health: 'healthy',
      services: mcpConfigs.map(m => ({
        name: m.name,
        status: 'active'
      }))
    }
  }

  private async isWritable(dir: string): Promise<boolean> {
    try {
      const testFile = path.join(dir, '.write-test')
      await fs.writeFile(testFile, '')
      await fs.remove(testFile)
      return true
    } catch {
      return false
    }
  }

  private async checkDiskSpace(dir: string): Promise<boolean> {
    // TODO: 实现磁盘空间检查
    return true
  }
}
```

---

## 💾 数据库设计

```sql
-- 员工表
CREATE TABLE employees (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  config TEXT NOT NULL,  -- JSON
  installed BOOLEAN DEFAULT 0,
  installed_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 任务日志表
CREATE TABLE task_logs (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  task_type TEXT NOT NULL,
  task_description TEXT NOT NULL,
  status TEXT NOT NULL,  -- success/failed/pending
  input TEXT,            -- JSON
  output TEXT,           -- JSON
  error TEXT,
  started_at INTEGER NOT NULL,
  completed_at INTEGER,
  FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- 工具使用统计表
CREATE TABLE tool_usage (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  tool_name TEXT NOT NULL,
  usage_count INTEGER DEFAULT 0,
  last_used_at INTEGER,
  FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- 员工健康检查记录
CREATE TABLE health_checks (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  check_time INTEGER NOT NULL,
  status TEXT NOT NULL,  -- healthy/degraded/unhealthy
  details TEXT,          -- JSON
  FOREIGN KEY (employee_id) REFERENCES employees(id)
);
```

---

## 🔧 IPC 通信接口

```typescript
/**
 * Renderer -> Main
 */
export const EmployeeIPCHandlers = {
  // 获取所有员工
  'employee:getAll': async () => {
    return await employeeManager.getInstalledEmployees()
  },

  // 获取可用员工（市场）
  'employee:getAvailable': async () => {
    return await employeeManager.getAvailableEmployees()
  },

  // 安装员工
  'employee:install': async (_, employeeId: string) => {
    return await employeeManager.installEmployee(employeeId)
  },

  // 卸载员工
  'employee:uninstall': async (_, employeeId: string) => {
    return await employeeManager.uninstallEmployee(employeeId)
  },

  // 执行任务
  'employee:executeTask': async (_, employeeId: string, task: Task) => {
    return await employeeManager.executeTask(employeeId, task)
  },

  // 检查健康
  'employee:checkHealth': async (_, employeeId: string) => {
    return await employeeManager.checkHealth(employeeId)
  }
}
```

---

## 🎯 总结

### 核心特性

1. ✅ **模块化设计** - 各模块职责清晰，易于维护
2. ✅ **类型安全** - TypeScript 提供完整类型定义
3. ✅ **异步优先** - 所有操作都是异步的
4. ✅ **错误处理** - 完善的错误捕获和处理机制
5. ✅ **健康监控** - 实时监控员工和工具状态
6. ✅ **数据持久化** - SQLite 存储所有元数据

---

**最后更新**: 2025-09-30 19:32