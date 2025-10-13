# TDD-02: claudecodeui 技术参考文档

> **文档版本**: v1.0
> **最后更新**: 2025-10-02
> **状态**: ✅ 技术参考分析完成
> **作者**: Technical Team
> **参考项目**: claudecodeui (Claude Code UI Web Interface)

---

## 📋 文档概述

本文档深入分析了开源项目 [claudecodeui](https://github.com/siteboon/claudecodeui) 的技术实现，提取可应用于"我的 AI 公司"项目的核心技术点和最佳实践。

**claudecodeui** 是一个为 Claude Code CLI 和 Cursor CLI 提供 Web/Mobile UI 界面的开源项目，提供了丰富的 CLI 集成、WebSocket 通信、项目管理等实现经验。

---

## 🏗️ 项目架构概览

### 技术栈

**后端 (Node.js + Express)**
```json
{
  "runtime": "Node.js 20+",
  "framework": "Express",
  "webSocket": "ws (WebSocketServer)",
  "database": "SQLite (better-sqlite3)",
  "pty": "node-pty",
  "process": "cross-spawn",
  "fileWatch": "chokidar"
}
```

**前端 (React + Vite)**
```json
{
  "framework": "React 18",
  "bundler": "Vite",
  "ui": "Tailwind CSS",
  "codeEditor": "CodeMirror",
  "terminal": "xterm.js"
}
```

### 系统架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                    claudecodeui 架构                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌───────────────┐    WebSocket     ┌──────────────────────┐   │
│  │  React 前端   │◄─────────────────►│  Express 后端        │   │
│  │               │    /ws (chat)     │                      │   │
│  │  - Chat UI    │    /shell (term)  │  - WebSocket Server  │   │
│  │  - File Tree  │                   │  - CLI Spawner       │   │
│  │  - Terminal   │                   │  - Project Manager   │   │
│  └───────────────┘                   └──────────┬───────────┘   │
│                                                  │               │
│                                       ┌──────────▼───────────┐   │
│                                       │   Claude CLI 进程     │   │
│                                       │                      │   │
│                                       │  spawn('claude', []) │   │
│                                       │  - 流式 JSON 输出    │   │
│                                       │  - Session 管理      │   │
│                                       │  - MCP 配置          │   │
│                                       └──────────────────────┘   │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              文件系统监听 (Chokidar)                       │  │
│  │                                                            │  │
│  │  ~/.claude/projects/ → 实时监听 → 广播更新                │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 1️⃣ Claude CLI 进程管理 ⭐⭐⭐

### 核心实现 (`server/claude-cli.js`)

#### 1.1 命令构建策略

```javascript
// 构建 Claude CLI 命令参数
async function spawnClaude(command, options = {}, ws) {
  const { sessionId, cwd, resume, toolsSettings, permissionMode, images } = options;

  const args = [];

  // 1. Resume 标志（如果有 session）
  if (resume && sessionId) {
    args.push('--resume', sessionId);
  }

  // 2. 输出格式和详细模式
  args.push('--output-format', 'stream-json', '--verbose');

  // 3. MCP 配置（如果有）
  const claudeConfigPath = path.join(os.homedir(), '.claude.json');
  if (fsSync.existsSync(claudeConfigPath)) {
    const config = JSON.parse(fsSync.readFileSync(claudeConfigPath, 'utf8'));
    if (config.mcpServers && Object.keys(config.mcpServers).length > 0) {
      args.push('--mcp-config', claudeConfigPath);
    }
  }

  // 4. 模型选择（新会话）
  if (!resume) {
    args.push('--model', 'sonnet');
  }

  // 5. 权限模式
  if (permissionMode === 'plan') {
    args.push('--permission-mode', 'plan');
  }

  // 6. 工具权限控制
  if (toolsSettings.allowedTools) {
    toolsSettings.allowedTools.forEach(tool => {
      args.push('--allowedTools', tool);
    });
  }

  // 7. 用户命令
  if (command && command.trim()) {
    args.push('--print', '--', command);
  }

  // 执行进程
  const claudeProcess = spawn('claude', args, {
    cwd: cwd || process.cwd(),
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env }
  });

  // ... 处理流式输出
}
```

**关键参数说明**:

| 参数 | 说明 | 示例 |
|-----|------|------|
| `--resume <sessionId>` | 恢复已有会话 | `--resume abc123` |
| `--output-format stream-json` | 流式 JSON 输出 | 逐行解析响应 |
| `--verbose` | 详细输出模式 | 包含更多调试信息 |
| `--mcp-config <path>` | MCP 配置文件路径 | `~/.claude.json` |
| `--model <model>` | 选择模型 | `sonnet`, `opus` |
| `--permission-mode <mode>` | 权限模式 | `plan`, `execute` |
| `--allowedTools <tool>` | 允许的工具 | `Read`, `Write` |
| `--disallowedTools <tool>` | 禁止的工具 | `Bash(rm:*)` |
| `--print` | 非交互模式 | 打印结果后退出 |

**✅ 可复用点**:
- 完整的参数构建逻辑
- MCP 配置自动检测
- 工具权限精细控制

---

#### 1.2 跨平台进程执行

```javascript
import { spawn } from 'child_process';
import crossSpawn from 'cross-spawn';

// Windows 使用 cross-spawn，其他平台使用原生 spawn
const spawnFunction = process.platform === 'win32' ? crossSpawn : spawn;

const claudeProcess = spawnFunction('claude', args, {
  cwd: workingDir,
  stdio: ['pipe', 'pipe', 'pipe'],
  env: {
    ...process.env,
    CLAUDE_CLI_PATH: process.env.CLAUDE_CLI_PATH || 'claude'
  }
});
```

**✅ 可复用点**:
- 跨平台兼容性处理
- 环境变量继承策略

---

#### 1.3 流式 JSON 输出解析

```javascript
claudeProcess.stdout.on('data', (data) => {
  const rawOutput = data.toString();
  const lines = rawOutput.split('\n').filter(line => line.trim());

  for (const line of lines) {
    try {
      const response = JSON.parse(line);

      // 捕获 session ID
      if (response.session_id && !capturedSessionId) {
        capturedSessionId = response.session_id;

        // 发送 session-created 事件
        ws.send(JSON.stringify({
          type: 'session-created',
          sessionId: capturedSessionId
        }));
      }

      // 发送解析后的响应
      ws.send(JSON.stringify({
        type: 'claude-response',
        data: response
      }));
    } catch (parseError) {
      // 非 JSON 输出，作为普通文本处理
      ws.send(JSON.stringify({
        type: 'claude-output',
        data: line
      }));
    }
  }
});
```

**关键逻辑**:
1. 按行拆分输出
2. 尝试 JSON 解析
3. 自动捕获 `session_id`
4. 区分 JSON 响应和普通文本

**✅ 可复用点**:
- 流式输出解析策略
- Session ID 自动捕获
- 多格式输出处理

---

#### 1.4 错误处理和进程清理

```javascript
// 存储活跃进程用于中止
let activeClaudeProcesses = new Map();

// 启动时存储进程
const processKey = capturedSessionId || sessionId || Date.now().toString();
activeClaudeProcesses.set(processKey, claudeProcess);

// stderr 处理
claudeProcess.stderr.on('data', (data) => {
  console.error('Claude CLI stderr:', data.toString());
  ws.send(JSON.stringify({
    type: 'claude-error',
    error: data.toString()
  }));
});

// 进程完成
claudeProcess.on('close', async (code) => {
  // 清理进程引用
  activeClaudeProcesses.delete(finalSessionId);

  // 清理临时文件
  if (claudeProcess.tempImagePaths) {
    for (const imagePath of claudeProcess.tempImagePaths) {
      await fs.unlink(imagePath).catch(err =>
        console.error(`Failed to delete temp image ${imagePath}:`, err)
      );
    }
  }

  // 通知前端
  ws.send(JSON.stringify({
    type: 'claude-complete',
    exitCode: code
  }));
});

// 中止会话
function abortClaudeSession(sessionId) {
  const process = activeClaudeProcesses.get(sessionId);
  if (process) {
    process.kill('SIGTERM');
    activeClaudeProcesses.delete(sessionId);
    return true;
  }
  return false;
}
```

**✅ 可复用点**:
- 进程生命周期管理
- 资源清理策略
- 优雅中止机制

---

## 2️⃣ WebSocket 双向通信 ⭐⭐⭐

### 2.1 WebSocket 服务器架构

```javascript
import { WebSocketServer } from 'ws';

// 创建 WebSocket 服务器
const wss = new WebSocketServer({
  server,  // HTTP 服务器实例
  verifyClient: (info) => {
    // 从 URL 参数或 Header 提取 token
    const url = new URL(info.req.url, 'http://localhost');
    const token = url.searchParams.get('token') ||
      info.req.headers.authorization?.split(' ')[1];

    // 验证 token
    const user = authenticateWebSocket(token);
    if (!user) {
      console.log('❌ WebSocket authentication failed');
      return false;
    }

    // 存储用户信息供后续使用
    info.req.user = user;
    return true;
  }
});
```

**✅ 可复用点**:
- WebSocket 认证机制
- Token 验证策略

---

### 2.2 多路径路由

```javascript
// 连接处理器 - 根据路径路由
wss.on('connection', (ws, request) => {
  const url = request.url;
  const urlObj = new URL(url, 'http://localhost');
  const pathname = urlObj.pathname;

  if (pathname === '/shell') {
    handleShellConnection(ws);  // 终端连接
  } else if (pathname === '/ws') {
    handleChatConnection(ws);   // 聊天连接
  } else {
    console.log('❌ Unknown WebSocket path:', pathname);
    ws.close();
  }
});
```

**路径说明**:
- `/ws` - 聊天界面，处理 Claude 对话
- `/shell` - 终端界面，提供交互式 shell

**✅ 可复用点**:
- 单一 WebSocket 服务器多路径路由
- 不同连接类型的分离处理

---

### 2.3 会话保护机制 ⭐ 创新点

**问题**: 自动项目更新会刷新侧边栏，导致正在进行的对话被打断

**解决方案**: Session Protection System

```javascript
// App.jsx - 会话保护系统
const [activeSessions, setActiveSessions] = useState(new Set());

// 判断更新是否为纯新增（不影响当前会话）
const isUpdateAdditive = (currentProjects, updatedProjects, selectedProject, selectedSession) => {
  if (!selectedProject || !selectedSession) {
    return true;  // 无活跃会话，允许所有更新
  }

  // 查找当前选中的项目和会话
  const currentSelectedProject = currentProjects?.find(p => p.name === selectedProject.name);
  const updatedSelectedProject = updatedProjects?.find(p => p.name === selectedProject.name);

  if (!currentSelectedProject || !updatedSelectedProject) {
    return false;  // 项目结构变化，不是纯新增
  }

  // 检查当前会话是否未变
  const currentSelectedSession = currentSelectedProject.sessions?.find(s => s.id === selectedSession.id);
  const updatedSelectedSession = updatedSelectedProject.sessions?.find(s => s.id === selectedSession.id);

  const sessionUnchanged =
    currentSelectedSession?.id === updatedSelectedSession?.id &&
    currentSelectedSession?.updated_at === updatedSelectedSession?.updated_at;

  return sessionUnchanged;
};

// WebSocket 消息处理
if (data.type === 'projects_updated') {
  // 检查是否有活跃会话需要保护
  if (activeSessions.size > 0) {
    // 仅允许纯新增更新
    if (isUpdateAdditive(projects, data.projects, selectedProject, selectedSession)) {
      setProjects(data.projects);
    } else {
      console.log('⏸️ Skipping update during active session');
    }
  } else {
    // 无活跃会话，正常更新
    setProjects(data.projects);
  }
}
```

**✅ 可借鉴点**:
- 保护活跃会话不被干扰的设计理念
- 智能更新过滤机制
- 用户体验优化思路

---

### 2.4 实时进度推送

```javascript
// 聊天连接处理
function handleChatConnection(ws) {
  connectedClients.add(ws);  // 添加到客户端集合

  ws.on('message', async (message) => {
    const data = JSON.parse(message);

    if (data.type === 'claude-command') {
      await spawnClaude(data.command, data.options, ws);
    } else if (data.type === 'abort-session') {
      const success = abortClaudeSession(data.sessionId);
      ws.send(JSON.stringify({
        type: 'session-aborted',
        sessionId: data.sessionId,
        success
      }));
    }
  });

  ws.on('close', () => {
    connectedClients.delete(ws);
  });
}
```

**✅ 可复用点**:
- 客户端连接管理
- 消息类型路由
- 进度实时推送

---

## 3️⃣ 项目发现与管理 ⭐⭐

### 3.1 Claude 项目发现机制

**目录结构**:
```
~/.claude/
├── projects/
│   ├── Users-john-myproject/     # 项目名 = 路径编码（/ → -）
│   │   ├── session-abc123.jsonl  # 会话文件
│   │   └── session-def456.jsonl
│   └── Users-alice-work-app/
│       └── session-xyz789.jsonl
└── project-config.json            # 项目元数据
```

**核心代码** (`server/projects.js`):

```javascript
/**
 * 项目发现策略：
 * 1. 扫描 ~/.claude/projects/ 目录
 * 2. 从 .jsonl 文件中提取实际项目路径（cwd 字段）
 * 3. 如果无会话，则解码目录名作为路径
 */
async function getProjects() {
  const claudeProjectsPath = path.join(os.homedir(), '.claude', 'projects');

  // 读取所有项目目录
  const projectDirs = await fs.readdir(claudeProjectsPath, { withFileTypes: true });

  const projects = [];

  for (const dir of projectDirs) {
    if (!dir.isDirectory()) continue;

    const projectPath = path.join(claudeProjectsPath, dir.name);

    // 从 JSONL 文件提取真实路径
    const actualPath = await extractProjectDirectory(dir.name);

    // 获取会话列表
    const sessions = await getSessions(dir.name);

    projects.push({
      name: dir.name,
      displayName: path.basename(actualPath),
      path: actualPath,
      sessionCount: sessions.total,
      sessions: sessions.sessions
    });
  }

  return projects;
}
```

**JSONL 文件解析**:

```javascript
async function extractProjectDirectory(projectName) {
  // 缓存查找
  if (projectDirectoryCache.has(projectName)) {
    return projectDirectoryCache.get(projectName);
  }

  const projectPath = path.join(os.homedir(), '.claude', 'projects', projectName);
  const files = await fs.readdir(projectPath);
  const jsonlFiles = files.filter(f => f.endsWith('.jsonl'));

  // 读取第一个 JSONL 文件的第一行
  if (jsonlFiles.length > 0) {
    const filePath = path.join(projectPath, jsonlFiles[0]);
    const fileStream = fsSync.createReadStream(filePath);
    const rl = readline.createInterface({ input: fileStream });

    for await (const line of rl) {
      const entry = JSON.parse(line);
      if (entry.cwd) {
        projectDirectoryCache.set(projectName, entry.cwd);
        return entry.cwd;
      }
    }
  }

  // Fallback: 解码目录名
  const decoded = projectName.replace(/-/g, '/');
  projectDirectoryCache.set(projectName, decoded);
  return decoded;
}
```

**✅ 可复用点**:
- 项目自动发现逻辑
- JSONL 文件解析策略
- 路径缓存优化

---

### 3.2 会话管理

```javascript
async function getSessions(projectName, limit = 5, offset = 0) {
  const projectPath = path.join(os.homedir(), '.claude', 'projects', projectName);
  const files = await fs.readdir(projectPath);
  const jsonlFiles = files.filter(f => f.endsWith('.jsonl'));

  const sessions = [];

  for (const file of jsonlFiles) {
    const sessionId = file.replace('.jsonl', '').replace('session-', '');
    const filePath = path.join(projectPath, file);
    const stats = await fs.stat(filePath);

    // 读取第一行和最后一行获取元数据
    const firstLine = await readFirstLine(filePath);
    const lastLine = await readLastLine(filePath);

    sessions.push({
      id: sessionId,
      title: extractTitle(firstLine),
      created_at: stats.birthtime.toISOString(),
      updated_at: stats.mtime.toISOString(),
      messageCount: await countLines(filePath)
    });
  }

  // 按更新时间排序
  sessions.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

  return {
    sessions: sessions.slice(offset, offset + limit),
    total: sessions.length
  };
}
```

**✅ 可复用点**:
- 会话元数据提取
- 分页查询实现
- 排序策略

---

## 4️⃣ 文件系统监听 ⭐⭐

### 4.1 Chokidar 实时监听

```javascript
import chokidar from 'chokidar';

const connectedClients = new Set();  // 保存所有 WebSocket 连接

async function setupProjectsWatcher() {
  const claudeProjectsPath = path.join(process.env.HOME, '.claude', 'projects');

  const watcher = chokidar.watch(claudeProjectsPath, {
    ignored: [
      '**/node_modules/**',
      '**/.git/**',
      '**/dist/**',
      '**/.DS_Store'
    ],
    persistent: true,
    ignoreInitial: true,     // 启动时不触发
    followSymlinks: false,
    depth: 10,               // 最大深度
    awaitWriteFinish: {
      stabilityThreshold: 100,  // 文件稳定 100ms 后触发
      pollInterval: 50
    }
  });

  // Debounce 防抖
  let debounceTimer;
  const debouncedUpdate = async (eventType, filePath) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => {
      // 清除缓存
      clearProjectDirectoryCache();

      // 获取更新后的项目列表
      const updatedProjects = await getProjects();

      // 广播给所有连接的客户端
      const updateMessage = JSON.stringify({
        type: 'projects_updated',
        projects: updatedProjects,
        timestamp: new Date().toISOString(),
        changeType: eventType,
        changedFile: path.relative(claudeProjectsPath, filePath)
      });

      connectedClients.forEach(client => {
        if (client.readyState === client.OPEN) {
          client.send(updateMessage);
        }
      });
    }, 300);  // 300ms 防抖
  };

  // 监听事件
  watcher
    .on('add', (filePath) => debouncedUpdate('add', filePath))
    .on('change', (filePath) => debouncedUpdate('change', filePath))
    .on('unlink', (filePath) => debouncedUpdate('unlink', filePath))
    .on('addDir', (dirPath) => debouncedUpdate('addDir', dirPath))
    .on('unlinkDir', (dirPath) => debouncedUpdate('unlinkDir', dirPath));
}
```

**关键配置**:
- `ignoreInitial: true` - 避免启动时大量触发
- `awaitWriteFinish` - 文件写入完成后才触发
- `debounce 300ms` - 防止频繁更新

**✅ 可复用点**:
- 文件监听完整配置
- Debounce 优化策略
- 广播更新机制

---

### 4.2 智能过滤

```javascript
const ignored = [
  '**/node_modules/**',   // 依赖目录
  '**/.git/**',           // Git 目录
  '**/dist/**',           // 构建产物
  '**/build/**',
  '**/*.tmp',             // 临时文件
  '**/*.swp',             // Vim 交换文件
  '**/.DS_Store'          // macOS 元数据
];
```

**✅ 可复用点**:
- 标准忽略规则
- 性能优化实践

---

## 5️⃣ MCP 服务管理 ⭐⭐

### 5.1 MCP 配置检测

```javascript
// 检测 MCP 配置
async function detectMcpConfig() {
  const claudeConfigPath = path.join(os.homedir(), '.claude.json');

  if (!fsSync.existsSync(claudeConfigPath)) {
    return null;
  }

  const config = JSON.parse(fsSync.readFileSync(claudeConfigPath, 'utf8'));

  // 检查全局 MCP 服务器
  if (config.mcpServers && Object.keys(config.mcpServers).length > 0) {
    console.log(`✅ Found ${Object.keys(config.mcpServers).length} global MCP servers`);
    return claudeConfigPath;
  }

  // 检查项目级 MCP 服务器
  if (config.claudeProjects) {
    const currentProjectPath = process.cwd();
    const projectConfig = config.claudeProjects[currentProjectPath];
    if (projectConfig && projectConfig.mcpServers) {
      console.log(`✅ Found project MCP servers`);
      return claudeConfigPath;
    }
  }

  return null;
}

// 使用时
const mcpConfigPath = await detectMcpConfig();
if (mcpConfigPath) {
  args.push('--mcp-config', mcpConfigPath);
}
```

**配置文件结构** (`~/.claude.json`):
```json
{
  "mcpServers": {
    "context7": {
      "command": "npx",
      "args": ["-y", "@context7/server"],
      "env": {
        "CONTEXT7_API_KEY": "..."
      }
    }
  },
  "claudeProjects": {
    "/path/to/project": {
      "mcpServers": {
        "project-specific-mcp": { ... }
      }
    }
  }
}
```

**✅ 可复用点**:
- MCP 配置自动检测
- 全局/项目级配置区分
- 条件性添加参数

---

### 5.2 MCP 服务管理 API

```javascript
// routes/mcp.js

// 列出 MCP 服务器
router.get('/cli/list', async (req, res) => {
  const process = spawn('claude', ['mcp', 'list']);

  let stdout = '';
  process.stdout.on('data', (data) => {
    stdout += data.toString();
  });

  process.on('close', (code) => {
    if (code === 0) {
      res.json({
        success: true,
        servers: parseClaudeListOutput(stdout)
      });
    } else {
      res.status(500).json({ error: 'Failed to list MCP servers' });
    }
  });
});

// 添加 MCP 服务器
router.post('/cli/add', async (req, res) => {
  const { name, type, command, args, scope, projectPath } = req.body;

  let cliArgs = ['mcp', 'add', '--scope', scope];

  if (type === 'stdio') {
    cliArgs.push(name, command, ...args);
  } else if (type === 'http') {
    cliArgs.push('--transport', 'http', name, url);
  }

  const options = { stdio: ['pipe', 'pipe', 'pipe'] };
  if (scope === 'local' && projectPath) {
    options.cwd = projectPath;
  }

  const process = spawn('claude', cliArgs, options);
  // ... 处理响应
});
```

**支持的传输方式**:
- `stdio` - 标准输入输出
- `http` - HTTP 请求
- `sse` - Server-Sent Events

**✅ 可复用点**:
- MCP 命令封装
- 多种传输方式支持
- 项目级/用户级区分

---

## 6️⃣ 认证与安全 ⭐

### 6.1 JWT 认证

```javascript
// middleware/auth.js
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// 生成 Token
function generateToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// HTTP 认证中间件
export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
}

// WebSocket 认证
export function authenticateWebSocket(token) {
  if (!token) return null;

  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
}
```

**✅ 可复用点**:
- JWT 标准认证流程
- HTTP 和 WebSocket 统一认证
- Token 验证中间件

---

### 6.2 SQLite 用户管理

```javascript
// database/db.js
import Database from 'better-sqlite3';

const db = new Database('server/database/auth.db');

// 初始化数据库
export function initializeDatabase() {
  const schema = `
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `;
  db.exec(schema);
}

// 用户操作
export const userDb = {
  create: (username, passwordHash) => {
    const stmt = db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)');
    return stmt.run(username, passwordHash);
  },

  findByUsername: (username) => {
    const stmt = db.prepare('SELECT * FROM users WHERE username = ?');
    return stmt.get(username);
  }
};
```

**✅ 可复用点**:
- SQLite 轻量级用户管理
- 数据库初始化脚本
- CRUD 操作封装

---

## 7️⃣ 终端集成 (PTY)

### 7.1 PTY (伪终端) 实现

```javascript
import pty from 'node-pty';

function handleShellConnection(ws) {
  ws.on('message', async (message) => {
    const data = JSON.parse(message);

    if (data.type === 'init') {
      const { projectPath, sessionId, provider } = data;

      // 构建 shell 命令
      let shellCommand;
      if (provider === 'claude') {
        if (sessionId) {
          shellCommand = `cd "${projectPath}" && claude --resume ${sessionId}`;
        } else {
          shellCommand = `cd "${projectPath}" && claude`;
        }
      }

      // 创建 PTY 进程
      const shellProcess = pty.spawn('bash', ['-c', shellCommand], {
        name: 'xterm-256color',
        cols: 80,
        rows: 24,
        cwd: process.env.HOME,
        env: {
          ...process.env,
          TERM: 'xterm-256color',
          COLORTERM: 'truecolor'
        }
      });

      // 处理输出
      shellProcess.onData((data) => {
        ws.send(JSON.stringify({
          type: 'output',
          data: data
        }));
      });

      // 处理输入
      ws.on('message', (msg) => {
        const inputData = JSON.parse(msg);
        if (inputData.type === 'input') {
          shellProcess.write(inputData.data);
        }
      });

      // 终端调整大小
      if (data.type === 'resize') {
        shellProcess.resize(data.cols, data.rows);
      }
    }
  });
}
```

**✅ 可复用点**:
- PTY 终端实现
- 实时输入输出处理
- 终端大小调整

---

## 📊 架构对比总结

### claudecodeui vs 我的 AI 公司

| 维度 | claudecodeui | 我的 AI 公司 | 差异分析 |
|-----|-------------|------------|---------|
| **定位** | Claude CLI UI 包装器 | AI 员工协作平台 | ⚠️ 需要调整 |
| **架构模式** | 单用户直接操作 CLI | Multi-Agent 调度 | ⚠️ 需要重构 |
| **CLI 使用** | 用户直接发命令 | 员工独立进程执行 | ⚠️ 需要封装 |
| **项目管理** | 读取 ~/.claude/projects/ | 工作群 = 文件夹 | ✅ 可借鉴发现机制 |
| **会话管理** | 基于 Claude Session ID | 工作群内任务会话 | ✅ 可复用 Session 逻辑 |
| **WebSocket** | /ws (chat) + /shell (term) | 工作群通信 + 员工进度 | ✅ 直接复用 |
| **文件监听** | ~/.claude/projects/ | 工作群文件夹 | ✅ 复用 Chokidar 方案 |
| **权限控制** | 用户配置工具权限 | 员工级独立权限 | ✅ 可复用参数构建 |
| **MCP 管理** | 用户级/项目级 | 员工级独立 MCP | ✅ 可复用检测逻辑 |
| **认证** | JWT + SQLite | 同样方案 | ✅ 直接复用 |

---

## ✅ 可直接复用的模块

### 1. CLI 执行器核心 (高优先级)

**文件**: `server/claude-cli.js`

**可复用部分**:
- ✅ 命令参数构建逻辑 (100%)
- ✅ 流式 JSON 输出解析 (100%)
- ✅ Session ID 捕获机制 (100%)
- ✅ 错误处理和资源清理 (100%)
- ✅ 跨平台进程执行 (100%)

**调整点**:
- 从单用户改为多员工并发执行
- 增加员工配置加载逻辑
- 独立的工作目录和 Session 管理

---

### 2. WebSocket 通信层 (高优先级)

**文件**: `server/index.js` (WebSocket 部分)

**可复用部分**:
- ✅ WebSocket 服务器架构 (100%)
- ✅ 认证和验证机制 (100%)
- ✅ 多路径路由 (80%)
- ✅ 实时消息推送 (100%)

**调整点**:
- 增加工作群路径 `/workgroup/:id`
- 员工进度推送机制
- Linda 调度消息类型

---

### 3. 文件监听系统 (中优先级)

**文件**: `server/index.js` (setupProjectsWatcher)

**可复用部分**:
- ✅ Chokidar 配置 (100%)
- ✅ Debounce 防抖优化 (100%)
- ✅ 广播更新机制 (100%)

**调整点**:
- 监听工作群文件夹而非 ~/.claude/projects/
- 文件变更通知到对应工作群

---

### 4. MCP 配置管理 (中优先级)

**文件**: `server/claude-cli.js` + `routes/mcp.js`

**可复用部分**:
- ✅ MCP 配置检测逻辑 (100%)
- ✅ Claude CLI MCP 命令封装 (90%)

**调整点**:
- 员工级独立 MCP 配置
- 从员工 JSON 配置加载 MCP

---

### 5. 认证系统 (低优先级)

**文件**: `middleware/auth.js` + `database/db.js`

**可复用部分**:
- ✅ JWT 认证逻辑 (100%)
- ✅ SQLite 用户管理 (100%)

**调整点**:
- 几乎无需调整，直接复用

---

## ⚠️ 需要重构的部分

### 1. 从单 Agent 到 Multi-Agent

**当前**: 用户直接操作一个 Claude CLI 进程

```javascript
// claudecodeui - 单进程
await spawnClaude(userCommand, options, ws);
```

**需要改为**: Linda 调度多个员工进程

```javascript
// 我们的架构 - Multi-Agent
const tasks = await linda.analyzeTasks(userRequest);

for (const task of tasks) {
  const employee = getEmployee(task.assignee);

  // 每个员工独立 CLI 进程
  await employeeManager.executeTask(employee, task, {
    sessionId: generateTaskSessionId(workGroupId, task.id),
    workDir: path.join(workGroup.folderPath, task.id),
    allowedTools: employee.cli.allowedTools,
    mcpConfig: employee.mcpConfigPath
  });
}
```

---

### 2. 项目发现 → 工作群管理

**当前**: 读取 `~/.claude/projects/`

```javascript
// claudecodeui
const projects = await getProjects();  // 从 ~/.claude 读取
```

**需要改为**: 管理工作群文件夹

```javascript
// 我们的架构
const workGroups = await workGroupManager.list();  // 从 ~/我的AI公司/ 读取

// 工作群结构
~/我的AI公司/
├── Q1销售数据分析/
│   ├── 原始文件/
│   │   └── Q1_sales.xlsx
│   ├── 小数工作区/
│   │   └── analysis.json
│   └── 小笔工作区/
│       └── report.md
```

---

### 3. Session 管理调整

**当前**: 基于 Claude CLI Session ID

**需要改为**: 工作群 + 任务 Session

```javascript
// Session ID 格式
const sessionId = `${workGroupId}_${employeeId}_${taskId}`;

// 示例
"workgroup-123_wendy_task-456"
```

---

## 🎯 实现建议

### Phase 1: 基础封装 (Week 1)

1. **CLIExecutor 类** - 基于 `claude-cli.js`
   - 封装命令构建逻辑
   - 添加员工配置支持
   - 实现 Multi-Agent 并发

2. **WebSocket 服务器** - 基于现有架构
   - 复用认证机制
   - 添加工作群路径路由
   - 实现员工进度推送

### Phase 2: 核心功能 (Week 2)

3. **EmployeeManager** - 结合 CLI 执行器
   - 员工配置加载
   - 工作空间管理
   - MCP 配置处理

4. **WorkGroupManager** - 参考项目发现机制
   - 工作群文件夹管理
   - 文件监听和同步
   - 任务结果保存

### Phase 3: 优化完善 (Week 3)

5. **Linda 调度引擎** - Multi-Agent 编排
   - 任务拆解和分配
   - 员工进程并发执行
   - 结果汇总和反馈

6. **错误处理** - 参考现有机制
   - 智能重试
   - 资源清理
   - 用户友好提示

---

## 📚 参考资源

### 项目地址
- **GitHub**: https://github.com/siteboon/claudecodeui
- **官网**: https://claudecodeui.siteboon.ai

### 核心依赖
```json
{
  "ws": "^8.14.2",              // WebSocket
  "cross-spawn": "^7.0.3",      // 跨平台进程
  "node-pty": "^1.1.0-beta34",  // 伪终端
  "chokidar": "^4.0.3",         // 文件监听
  "better-sqlite3": "^12.2.0",  // SQLite
  "jsonwebtoken": "^9.0.2"      // JWT 认证
}
```

### 关键文件索引

| 文件 | 功能 | 可复用度 |
|-----|------|---------|
| `server/claude-cli.js` | CLI 执行器 | ⭐⭐⭐⭐⭐ |
| `server/index.js` | WebSocket 服务器 | ⭐⭐⭐⭐⭐ |
| `server/projects.js` | 项目发现 | ⭐⭐⭐⭐ |
| `server/routes/mcp.js` | MCP 管理 | ⭐⭐⭐⭐ |
| `middleware/auth.js` | 认证中间件 | ⭐⭐⭐⭐⭐ |
| `src/App.jsx` | 会话保护机制 | ⭐⭐⭐ |

---

## 📝 总结

claudecodeui 提供了非常完整的 Claude CLI 集成实践，特别是在以下方面：

### ✅ 直接可用
1. CLI 命令构建和执行逻辑
2. WebSocket 实时通信架构
3. 文件监听和广播机制
4. MCP 配置检测和管理
5. JWT 认证和用户管理

### ⚠️ 需要调整
1. 从单 Agent 改为 Multi-Agent
2. 从用户项目改为工作群管理
3. 增加 Linda 调度层
4. 员工配置系统
5. 独立工作空间隔离

### 🎯 关键价值
- **节省开发时间**: 核心 CLI 集成逻辑可直接复用，节省至少 1-2 周
- **避免踩坑**: 已验证的跨平台、错误处理、资源管理方案
- **最佳实践**: WebSocket 通信、文件监听、进程管理的工程化实现

---

**文档版本**: v1.0
**最后更新**: 2025-10-02
**下一步**: 创建架构对比分析文档和代码参考示例
