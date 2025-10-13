# claudecodeui 架构对比分析

> **文档版本**: v1.0
> **最后更新**: 2025-10-02
> **状态**: ✅ 架构分析完成
> **目的**: 对比 claudecodeui 与"我的 AI 公司"架构，指导实现方案

---

## 📋 文档概述

本文档详细对比 claudecodeui 的单 Agent 架构与我们的 Multi-Agent 架构，明确可复用的部分和需要调整的地方，为实现提供清晰的技术路线。

---

## 1️⃣ 架构模式对比

### claudecodeui: 单 Agent 直接操作模式

```
用户 → Web UI → WebSocket → Claude CLI 进程 → 完成
                    ↓
            (单一 Claude 实例)
```

**特点**:
- 用户直接与 Claude 交互
- 一个用户请求 = 一个 Claude CLI 进程
- Session 由 Claude CLI 管理
- 所有工具权限由用户配置

**优势**:
- 简单直接
- 延迟低
- 易于调试

**劣势**:
- 无法实现复杂协作
- 无法角色扮演（员工）
- 功能扩展受限

---

### 我的 AI 公司: Multi-Agent 协作模式

```
用户(老板) → Linda(分析) → 任务拆解 → 多员工并发执行 → 结果汇总
                  ↓              ↓
            独立 Claude CLI   员工1 CLI    员工2 CLI    员工3 CLI
                             [独立配置]   [独立配置]   [独立配置]
                             [独立工具]   [独立工具]   [独立工具]
                             [独立 MCP]   [独立 MCP]   [独立 MCP]
```

**特点**:
- Linda 作为项目经理负责任务编排
- 每个员工独立的 Claude CLI 进程
- 员工有独立的配置、权限、MCP
- 支持并行和串行任务执行

**优势**:
- 真正的任务协作
- 员工角色扮演
- 高度可扩展
- 完整可见性

**劣势**:
- 实现复杂度高
- 需要任务编排逻辑
- 并发控制要求高

---

## 2️⃣ 核心组件对比

### 2.1 CLI 执行器对比

#### claudecodeui 实现

```javascript
// server/claude-cli.js - 单进程执行
async function spawnClaude(command, options, ws) {
  const { sessionId, cwd, toolsSettings } = options;

  // 构建命令参数
  const args = [];
  if (sessionId) args.push('--resume', sessionId);
  args.push('--output-format', 'stream-json');

  // 工具权限（用户级）
  toolsSettings.allowedTools?.forEach(tool => {
    args.push('--allowedTools', tool);
  });

  // 启动单个进程
  const process = spawn('claude', args, { cwd });

  // 流式输出
  process.stdout.on('data', (data) => {
    ws.send(JSON.stringify({ type: 'claude-response', data }));
  });
}
```

**关键点**:
- 单一进程执行
- 用户级工具权限
- 直接的输入输出

---

#### 我们的实现方案

```javascript
// src/main/employee/CLIExecutor.ts - Multi-Agent 执行器

class CLIExecutor {
  /**
   * 执行员工任务（独立进程）
   */
  async executeEmployeeTask(employee: Employee, task: Task) {
    const args = [];

    // 1. Session ID（工作群+员工+任务）
    const sessionId = `${task.workGroupId}_${employee.id}_${task.id}`;
    args.push('--session-id', sessionId);

    // 2. 输出格式
    args.push('--output-format', 'stream-json');

    // 3. 员工人设（系统提示）
    args.push('--append-system-prompt', employee.systemPrompt);

    // 4. 员工级工具权限（独立配置）
    employee.cli.allowedTools.forEach(tool => {
      args.push('--allowedTools', tool);
    });

    employee.cli.disallowedTools.forEach(tool => {
      args.push('--disallowedTools', tool);
    });

    // 5. 员工级 MCP 配置
    if (employee.mcpConfigPath) {
      args.push('--mcp-config', employee.mcpConfigPath);
    }

    // 6. 独立工作目录
    const workDir = path.join(task.workGroupPath, employee.id, task.id);
    args.push('--work-dir', workDir);

    // 7. 任务描述
    args.push('--print', task.description);

    // 执行进程
    const process = spawn('claude', args, {
      cwd: workDir,
      env: { ...process.env }
    });

    // 流式输出 → 前端（完整可见）
    process.stdout.on('data', (data) => {
      this.emit('employee:progress', {
        workGroupId: task.workGroupId,
        employeeId: employee.id,
        taskId: task.id,
        content: parseStreamJSON(data)
      });
    });

    return new Promise((resolve, reject) => {
      process.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Employee task failed: ${code}`));
      });
    });
  }
}
```

**关键差异**:
| 维度 | claudecodeui | 我们 |
|-----|-------------|------|
| Session ID | Claude 自动生成 | `workGroup_employee_task` |
| System Prompt | 用户设置 | 员工人设（JSON 配置）|
| 工具权限 | 用户级 | 员工级（独立） |
| MCP 配置 | 全局/项目级 | 员工级（独立）|
| 工作目录 | 项目根目录 | 员工独立工作空间 |
| 可见性 | 直接展示 | 完整对话可见 |

---

### 2.2 项目管理对比

#### claudecodeui: 读取 Claude 元数据

```javascript
// server/projects.js
async function getProjects() {
  const claudeProjectsPath = '~/.claude/projects/';

  // 扫描项目目录
  const projectDirs = await fs.readdir(claudeProjectsPath);

  const projects = [];
  for (const dir of projectDirs) {
    // 从 .jsonl 提取路径
    const actualPath = await extractProjectDirectory(dir);

    // 获取会话列表
    const sessions = await getSessions(dir);

    projects.push({
      name: dir,
      path: actualPath,
      sessions
    });
  }

  return projects;
}

// 会话结构
{
  id: 'abc123',
  title: 'Fix bug in auth',
  messages: [ ... ]  // 从 .jsonl 解析
}
```

**结构**:
```
~/.claude/
└── projects/
    ├── Users-john-myapp/
    │   ├── session-abc123.jsonl
    │   └── session-def456.jsonl
    └── project-config.json
```

---

#### 我们的方案: 工作群 = 文件夹

```javascript
// src/main/workgroup/WorkGroupManager.ts
class WorkGroupManager {
  /**
   * 列出所有工作群
   */
  async listWorkGroups() {
    const baseDir = path.join(os.homedir(), '我的AI公司');

    const dirs = await fs.readdir(baseDir, { withFileTypes: true });

    const workGroups = [];
    for (const dir of dirs) {
      if (!dir.isDirectory()) continue;

      const workGroupPath = path.join(baseDir, dir.name);

      // 读取工作群元数据
      const metadata = await this.loadMetadata(workGroupPath);

      // 获取任务列表
      const tasks = await this.getTasks(metadata.id);

      workGroups.push({
        id: metadata.id,
        name: dir.name,
        folderPath: workGroupPath,
        tasks,
        employees: metadata.employees,
        createdAt: metadata.createdAt
      });
    }

    return workGroups;
  }

  /**
   * 创建工作群
   */
  async createWorkGroup(name: string) {
    const workGroupPath = path.join(os.homedir(), '我的AI公司', name);

    // 创建目录结构
    await fs.mkdir(workGroupPath, { recursive: true });
    await fs.mkdir(path.join(workGroupPath, '原始文件'));
    await fs.mkdir(path.join(workGroupPath, '员工工作区'));

    // 保存元数据
    const metadata = {
      id: generateId(),
      name,
      folderPath: workGroupPath,
      createdAt: Date.now(),
      employees: [],
      tasks: []
    };

    await fs.writeFile(
      path.join(workGroupPath, '.workgroup.json'),
      JSON.stringify(metadata, null, 2)
    );

    return metadata;
  }
}
```

**结构**:
```
~/我的AI公司/
├── Q1销售数据分析/
│   ├── .workgroup.json         # 元数据
│   ├── 原始文件/
│   │   └── Q1_sales.xlsx
│   ├── 员工工作区/
│   │   ├── 小数_task1/
│   │   │   └── analysis.json
│   │   └── 小笔_task2/
│   │       └── report.md
│   └── 结果/
│       └── final_report.pdf
```

**对比**:
| 维度 | claudecodeui | 我们 |
|-----|-------------|------|
| 项目发现 | 扫描 ~/.claude/projects/ | 扫描 ~/我的AI公司/ |
| 会话管理 | .jsonl 文件 | SQLite + 文件系统 |
| 文件组织 | 用户项目目录 | 工作群文件夹 |
| 元数据 | project-config.json | .workgroup.json |

---

### 2.3 WebSocket 通信对比

#### claudecodeui: 双路径路由

```javascript
// server/index.js
wss.on('connection', (ws, request) => {
  const pathname = new URL(request.url).pathname;

  if (pathname === '/ws') {
    handleChatConnection(ws);     // 聊天
  } else if (pathname === '/shell') {
    handleShellConnection(ws);    // 终端
  }
});

// 聊天连接
function handleChatConnection(ws) {
  ws.on('message', async (message) => {
    const data = JSON.parse(message);

    if (data.type === 'claude-command') {
      await spawnClaude(data.command, data.options, ws);
    } else if (data.type === 'abort-session') {
      abortClaudeSession(data.sessionId);
    }
  });
}
```

**消息类型**:
- `claude-command` - 发送命令
- `abort-session` - 中止会话
- `claude-response` - Claude 响应
- `claude-complete` - 任务完成

---

#### 我们的方案: 工作群 + 员工进度

```javascript
// src/main/websocket/WebSocketServer.ts
class WebSocketServer {
  setupRoutes() {
    this.wss.on('connection', (ws, request) => {
      const pathname = new URL(request.url).pathname;

      if (pathname === '/workgroup') {
        this.handleWorkGroupConnection(ws);
      } else if (pathname === '/shell') {
        this.handleShellConnection(ws);
      }
    });
  }

  handleWorkGroupConnection(ws) {
    ws.on('message', async (message) => {
      const data = JSON.parse(message);

      switch (data.type) {
        case 'user-request':
          // 用户请求 → Linda 分析
          await this.lindaEngine.processRequest(data, ws);
          break;

        case 'abort-task':
          // 中止任务
          await this.employeeManager.abortTask(data.taskId);
          break;

        case 'resume-workgroup':
          // 恢复工作群
          await this.workGroupManager.resume(data.workGroupId, ws);
          break;
      }
    });
  }

  // Linda 调度引擎会发送这些消息
  sendLindaAnalysis(ws, analysis) {
    ws.send(JSON.stringify({
      type: 'linda-analysis',
      workGroupId: analysis.workGroupId,
      tasks: analysis.tasks
    }));
  }

  sendEmployeeProgress(ws, progress) {
    ws.send(JSON.stringify({
      type: 'employee-progress',
      workGroupId: progress.workGroupId,
      employeeId: progress.employeeId,
      taskId: progress.taskId,
      content: progress.content
    }));
  }

  sendTaskComplete(ws, result) {
    ws.send(JSON.stringify({
      type: 'task-complete',
      taskId: result.taskId,
      output: result.output
    }));
  }
}
```

**消息类型扩展**:
| 消息类型 | 方向 | 说明 |
|---------|------|------|
| `user-request` | 前端 → 后端 | 用户需求 |
| `linda-analysis` | 后端 → 前端 | Linda 任务分析 |
| `employee-progress` | 后端 → 前端 | 员工实时进度 |
| `task-complete` | 后端 → 前端 | 任务完成 |
| `linda-summary` | 后端 → 前端 | Linda 汇总 |
| `abort-task` | 前端 → 后端 | 中止任务 |
| `resume-workgroup` | 前端 → 后端 | 恢复工作群 |

---

### 2.4 文件监听对比

#### claudecodeui: 监听 ~/.claude/projects/

```javascript
// server/index.js
const watcher = chokidar.watch('~/.claude/projects/', {
  ignored: ['**/node_modules/**', '**/.git/**'],
  persistent: true,
  awaitWriteFinish: {
    stabilityThreshold: 100,
    pollInterval: 50
  }
});

// Debounce 防抖
let debounceTimer;
const debouncedUpdate = async (eventType, filePath) => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(async () => {
    const updatedProjects = await getProjects();

    // 广播给所有客户端
    connectedClients.forEach(client => {
      client.send(JSON.stringify({
        type: 'projects_updated',
        projects: updatedProjects
      }));
    });
  }, 300);
};

watcher.on('change', (filePath) => debouncedUpdate('change', filePath));
```

---

#### 我们的方案: 监听工作群文件夹

```javascript
// src/main/filesystem/FileSystemWatcher.ts
class FileSystemWatcher {
  private watchers: Map<string, FSWatcher> = new Map();

  /**
   * 监听工作群文件夹
   */
  watchWorkGroup(workGroupId: string, folderPath: string) {
    const watcher = chokidar.watch(folderPath, {
      ignored: ['**/.git/**', '**/node_modules/**', '**/.workgroup.json'],
      persistent: true,
      awaitWriteFinish: {
        stabilityThreshold: 100,
        pollInterval: 50
      }
    });

    // Debounce
    let debounceTimer: NodeJS.Timeout;
    const debouncedUpdate = (eventType: string, filePath: string) => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(async () => {
        // 通知工作群成员
        this.wsServer.sendToWorkGroup(workGroupId, {
          type: 'file-changed',
          workGroupId,
          eventType,
          filePath: path.relative(folderPath, filePath)
        });
      }, 300);
    };

    watcher
      .on('add', (filePath) => debouncedUpdate('add', filePath))
      .on('change', (filePath) => debouncedUpdate('change', filePath))
      .on('unlink', (filePath) => debouncedUpdate('unlink', filePath));

    this.watchers.set(workGroupId, watcher);
  }

  /**
   * 停止监听
   */
  unwatchWorkGroup(workGroupId: string) {
    const watcher = this.watchers.get(workGroupId);
    if (watcher) {
      watcher.close();
      this.watchers.delete(workGroupId);
    }
  }
}
```

**对比**:
| 维度 | claudecodeui | 我们 |
|-----|-------------|------|
| 监听目标 | ~/.claude/projects/ | 工作群文件夹 |
| 广播范围 | 所有客户端 | 工作群成员 |
| 生命周期 | 全局单例 | 工作群级管理 |
| 事件过滤 | 忽略 .git, node_modules | + 忽略 .workgroup.json |

---

## 3️⃣ Multi-Agent 实现策略

### 3.1 Linda 调度引擎

```javascript
// src/main/linda/LindaEngine.ts
class LindaEngine {
  /**
   * 处理用户请求（Multi-Agent 模式）
   */
  async processRequest(request: UserRequest, ws: WebSocket) {
    // 1. Linda 分析需求（独立 CLI 调用）
    const analysis = await this.analyzeRequest(request);

    // 2. 创建工作群
    const workGroup = await this.workGroupManager.create({
      name: analysis.workGroupName,
      folderPath: this.generateWorkGroupPath(analysis.workGroupName)
    });

    // 3. 拆解任务并分配员工
    const tasks = await this.createTasks(analysis, workGroup);

    // 4. 通知前端 Linda 的分析结果
    ws.send(JSON.stringify({
      type: 'linda-analysis',
      workGroup,
      tasks
    }));

    // 5. 异步执行任务（Multi-Agent 并发）
    this.executeTasksAsync(workGroup, tasks, ws);
  }

  /**
   * 异步执行任务（Multi-Agent 并发）
   */
  private async executeTasksAsync(
    workGroup: WorkGroup,
    tasks: Task[],
    ws: WebSocket
  ) {
    // 构建任务依赖图
    const taskGraph = this.buildTaskGraph(tasks);

    // 按依赖顺序执行（同层并行）
    for (const layer of taskGraph.layers) {
      await Promise.all(
        layer.map(task => this.executeEmployeeTask(workGroup, task, ws))
      );
    }

    // 所有任务完成后，Linda 汇总
    await this.summarizeResults(workGroup, tasks, ws);
  }

  /**
   * 执行单个员工任务
   */
  private async executeEmployeeTask(
    workGroup: WorkGroup,
    task: Task,
    ws: WebSocket
  ) {
    const employee = await this.employeeManager.getEmployee(task.assignee);

    // 更新任务状态
    await this.db.updateTaskStatus(task.id, 'running');

    // 通知前端
    ws.send(JSON.stringify({
      type: 'task-started',
      workGroupId: workGroup.id,
      taskId: task.id,
      employeeId: employee.id
    }));

    try {
      // 执行（独立 CLI 进程）
      const result = await this.employeeManager.executeTask(
        employee,
        task,
        (progress) => {
          // 实时进度推送
          ws.send(JSON.stringify({
            type: 'employee-progress',
            workGroupId: workGroup.id,
            taskId: task.id,
            employeeId: employee.id,
            content: progress
          }));
        }
      );

      // 保存结果
      await this.db.updateTask(task.id, {
        status: 'completed',
        output: result.content,
        completedAt: Date.now()
      });

      // 通知完成
      ws.send(JSON.stringify({
        type: 'task-complete',
        workGroupId: workGroup.id,
        taskId: task.id,
        result
      }));

    } catch (error) {
      // 错误处理
      await this.handleTaskError(workGroup, task, error, ws);
    }
  }

  /**
   * Linda 汇总结果
   */
  private async summarizeResults(
    workGroup: WorkGroup,
    tasks: Task[],
    ws: WebSocket
  ) {
    const results = await this.db.getTaskResults(tasks.map(t => t.id));

    // Linda 使用独立 CLI 进程汇总
    const summary = await this.cliExecutor.execute({
      systemPrompt: '你是 Linda，负责汇总工作结果',
      prompt: `请汇总以下任务结果：\n${JSON.stringify(results, null, 2)}`,
      sessionId: workGroup.id,
      outputFormat: 'json'
    });

    // 发送汇总到工作群
    ws.send(JSON.stringify({
      type: 'linda-summary',
      workGroupId: workGroup.id,
      summary
    }));
  }
}
```

**关键点**:
1. Linda 本身也是独立 CLI 调用
2. 任务依赖图分析，支持并行
3. 每个员工独立进程执行
4. 实时进度推送
5. Linda 最后汇总

---

### 3.2 并发控制

```javascript
// src/main/linda/TaskGraph.ts
class TaskGraph {
  /**
   * 构建任务依赖图
   */
  buildTaskGraph(tasks: Task[]): TaskGraph {
    const graph: TaskGraph = { layers: [] };
    const taskMap = new Map(tasks.map(t => [t.id, t]));
    const completed = new Set<string>();

    while (completed.size < tasks.length) {
      const layer: Task[] = [];

      for (const task of tasks) {
        if (completed.has(task.id)) continue;

        // 检查依赖是否已完成
        const dependenciesMet = task.dependencies.every(depId =>
          completed.has(depId)
        );

        if (dependenciesMet) {
          layer.push(task);
          completed.add(task.id);
        }
      }

      if (layer.length === 0) {
        throw new Error('Circular dependency detected');
      }

      graph.layers.push(layer);
    }

    return graph;
  }
}

// 示例
const tasks = [
  { id: 't1', name: '分析数据', dependencies: [] },
  { id: 't2', name: '生成图表', dependencies: ['t1'] },
  { id: 't3', name: '撰写报告', dependencies: ['t1', 't2'] }
];

const graph = buildTaskGraph(tasks);
// graph.layers = [
//   [{ id: 't1', ... }],              // Layer 0: 无依赖，可并行
//   [{ id: 't2', ... }],              // Layer 1: 依赖 t1
//   [{ id: 't3', ... }]               // Layer 2: 依赖 t1, t2
// ]

// 执行
for (const layer of graph.layers) {
  await Promise.all(layer.map(task => executeTask(task)));
}
```

---

## 4️⃣ 可直接复用的代码

### 4.1 CLI 执行器基础

**从 claudecodeui 复用**:

```javascript
// ✅ 直接复用：命令构建逻辑
function buildClaudeCommand(options) {
  const args = [];

  // Resume
  if (options.sessionId) {
    args.push('--resume', options.sessionId);
  }

  // 输出格式
  args.push('--output-format', 'stream-json', '--verbose');

  // MCP 配置
  if (options.mcpConfigPath) {
    args.push('--mcp-config', options.mcpConfigPath);
  }

  // 模型
  if (!options.sessionId && options.model) {
    args.push('--model', options.model);
  }

  // 工具权限
  options.allowedTools?.forEach(tool => {
    args.push('--allowedTools', tool);
  });

  options.disallowedTools?.forEach(tool => {
    args.push('--disallowedTools', tool);
  });

  // 命令
  if (options.command) {
    args.push('--print', '--', options.command);
  }

  return args;
}

// ✅ 直接复用：流式 JSON 解析
function parseStreamJSON(data) {
  const lines = data.toString().split('\n').filter(line => line.trim());

  return lines.map(line => {
    try {
      return JSON.parse(line);
    } catch (error) {
      return { type: 'text', content: line };
    }
  });
}

// ✅ 直接复用：Session ID 捕获
process.stdout.on('data', (data) => {
  const parsed = parseStreamJSON(data);

  parsed.forEach(response => {
    if (response.session_id && !capturedSessionId) {
      capturedSessionId = response.session_id;
      // 通知前端
      emit('session-created', { sessionId: capturedSessionId });
    }
  });
});
```

---

### 4.2 WebSocket 认证

**从 claudecodeui 复用**:

```javascript
// ✅ 直接复用：WebSocket 认证
import { WebSocketServer } from 'ws';

const wss = new WebSocketServer({
  server,
  verifyClient: (info) => {
    const url = new URL(info.req.url, 'http://localhost');
    const token = url.searchParams.get('token') ||
      info.req.headers.authorization?.split(' ')[1];

    const user = authenticateWebSocket(token);
    if (!user) {
      console.log('❌ WebSocket authentication failed');
      return false;
    }

    info.req.user = user;
    return true;
  }
});

// ✅ 直接复用：JWT 验证
function authenticateWebSocket(token) {
  if (!token) return null;

  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
}
```

---

### 4.3 文件监听

**从 claudecodeui 复用**:

```javascript
// ✅ 直接复用：Chokidar 配置
import chokidar from 'chokidar';

function watchDirectory(dirPath, onChange) {
  const watcher = chokidar.watch(dirPath, {
    ignored: [
      '**/node_modules/**',
      '**/.git/**',
      '**/dist/**',
      '**/*.tmp',
      '**/.DS_Store'
    ],
    persistent: true,
    ignoreInitial: true,
    followSymlinks: false,
    depth: 10,
    awaitWriteFinish: {
      stabilityThreshold: 100,
      pollInterval: 50
    }
  });

  // ✅ 直接复用：Debounce 防抖
  let debounceTimer;
  const debouncedUpdate = (eventType, filePath) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      onChange(eventType, filePath);
    }, 300);
  };

  watcher
    .on('add', (filePath) => debouncedUpdate('add', filePath))
    .on('change', (filePath) => debouncedUpdate('change', filePath))
    .on('unlink', (filePath) => debouncedUpdate('unlink', filePath));

  return watcher;
}
```

---

### 4.4 MCP 配置检测

**从 claudecodeui 复用**:

```javascript
// ✅ 直接复用：MCP 配置检测
async function detectMcpConfig(projectPath = null) {
  const claudeConfigPath = path.join(os.homedir(), '.claude.json');

  if (!fsSync.existsSync(claudeConfigPath)) {
    return null;
  }

  const config = JSON.parse(fsSync.readFileSync(claudeConfigPath, 'utf8'));

  // 全局 MCP
  if (config.mcpServers && Object.keys(config.mcpServers).length > 0) {
    return { type: 'global', path: claudeConfigPath };
  }

  // 项目级 MCP
  if (projectPath && config.claudeProjects) {
    const projectConfig = config.claudeProjects[projectPath];
    if (projectConfig?.mcpServers) {
      return { type: 'project', path: claudeConfigPath };
    }
  }

  return null;
}
```

---

## 5️⃣ 需要调整的部分

### 5.1 从单用户到多员工

**调整点 1: 配置加载**

```javascript
// ❌ claudecodeui - 用户配置
const toolsSettings = req.body.toolsSettings;  // 用户设置

// ✅ 我们 - 员工配置
const employee = await employeeManager.getEmployee(task.assignee);
const toolsSettings = {
  allowedTools: employee.cli.allowedTools,
  disallowedTools: employee.cli.disallowedTools
};
```

---

**调整点 2: System Prompt**

```javascript
// ❌ claudecodeui - 无 system prompt
spawn('claude', args);

// ✅ 我们 - 员工人设
args.push('--append-system-prompt', employee.systemPrompt);
// "你是小文，一个专业的文档处理专员..."
```

---

**调整点 3: 工作目录**

```javascript
// ❌ claudecodeui - 项目根目录
spawn('claude', args, { cwd: projectPath });

// ✅ 我们 - 员工独立工作区
const workDir = path.join(
  workGroup.folderPath,
  '员工工作区',
  `${employee.id}_${task.id}`
);
spawn('claude', args, { cwd: workDir });
```

---

### 5.2 Session 管理调整

```javascript
// ❌ claudecodeui - Claude 自动生成
const sessionId = response.session_id;  // abc123

// ✅ 我们 - 结构化 Session ID
const sessionId = `${workGroupId}_${employeeId}_${taskId}`;
// "workgroup-123_wendy_task-456"

// 好处：
// 1. 可以反向解析出所属工作群、员工、任务
// 2. 便于管理和调试
// 3. 支持工作群级 Session 恢复
```

---

### 5.3 错误处理升级

```javascript
// ❌ claudecodeui - 简单错误处理
process.on('error', (error) => {
  ws.send(JSON.stringify({ type: 'error', error: error.message }));
});

// ✅ 我们 - 智能容错
process.on('error', async (error) => {
  // 1. 错误分类
  const errorType = classifyError(error);

  if (errorType === 'recoverable') {
    // 2. 自动重试（最多 3 次）
    if (retryCount < 3) {
      await retry(task);
      return;
    }
  }

  // 3. Linda 分析错误
  const analysis = await linda.analyzeError(error, task);

  // 4. 提供解决方案
  ws.send(JSON.stringify({
    type: 'task-error',
    taskId: task.id,
    error,
    analysis,
    solutions: analysis.solutions,  // ["重试", "换员工", "调整任务"]
    recommendedSolution: analysis.recommended
  }));

  // 5. 等待老板决策
  const decision = await waitForUserDecision(task.id);
  await handleDecision(decision, task);
});
```

---

## 6️⃣ 实现路线图

### Week 1: 基础封装

**任务**:
1. 创建 `CLIExecutor` 类
   - 复用 claudecodeui 命令构建逻辑
   - 添加员工配置支持
   - 实现流式输出解析

2. 创建 `WebSocketServer` 类
   - 复用认证机制
   - 添加工作群路由
   - 实现消息类型扩展

**交付**:
- ✅ CLI 执行器（支持单员工）
- ✅ WebSocket 服务器（基础路由）

---

### Week 2: Multi-Agent 核心

**任务**:
3. 创建 `EmployeeManager` 类
   - 员工配置加载（JSON）
   - MCP 配置处理
   - 独立工作空间管理

4. 创建 `LindaEngine` 类
   - 需求分析（独立 CLI）
   - 任务拆解逻辑
   - Multi-Agent 调度

**交付**:
- ✅ 员工管理器
- ✅ Linda 调度引擎（基础版）

---

### Week 3: 工作群系统

**任务**:
5. 创建 `WorkGroupManager` 类
   - 工作群 CRUD
   - 文件夹结构管理
   - 元数据持久化

6. 创建 `FileSystemWatcher` 类
   - 工作群文件监听
   - 文件变更广播
   - 双向同步

**交付**:
- ✅ 工作群管理器
- ✅ 文件系统监听

---

### Week 4: 完善和优化

**任务**:
7. 错误处理和容错
   - 智能重试机制
   - Linda 错误分析
   - 老板决策流程

8. 并发控制
   - 任务依赖图
   - 并行执行优化
   - 资源管理

**交付**:
- ✅ 完整的 Multi-Agent 系统
- ✅ 智能容错机制

---

## 7️⃣ 总结

### ✅ 可直接复用（约 60%）

1. **CLI 执行器核心逻辑** - 100% 复用
2. **WebSocket 认证和通信** - 90% 复用
3. **文件监听机制** - 100% 复用
4. **MCP 配置检测** - 100% 复用
5. **JWT 认证** - 100% 复用

**预计节省**: 1-2 周开发时间

---

### ⚠️ 需要调整（约 40%）

1. **单 Agent → Multi-Agent** - 架构升级
2. **用户项目 → 工作群** - 概念转换
3. **Session 管理** - 结构化 ID
4. **错误处理** - 智能容错
5. **并发控制** - 任务依赖图

**预计额外**: 1-2 周调整时间

---

### 🎯 最终评估

**总开发时间**: 4-5 周
- Week 1-2: 基础封装 + Multi-Agent 核心
- Week 3: 工作群系统
- Week 4: 完善和优化

**复用率**: 约 60%
- 核心 CLI 集成逻辑完全可用
- WebSocket 和文件监听直接复用
- Multi-Agent 调度需要新增开发

**风险点**:
- Multi-Agent 并发控制复杂度
- Linda 调度逻辑准确性
- 错误处理的完备性

---

**文档版本**: v1.0
**最后更新**: 2025-10-02
**下一步**: 创建代码参考示例目录
