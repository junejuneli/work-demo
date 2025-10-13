# CLI 执行器实现参考

> **来源**: claudecodeui/server/claude-cli.js
> **可复用度**: ⭐⭐⭐⭐⭐
> **复用建议**: 命令构建和流式解析逻辑可直接复用

---

## 📋 核心功能

claudecodeui 的 CLI 执行器提供了完整的 Claude CLI 集成方案，包括：

1. ✅ 命令参数构建
2. ✅ 跨平台进程执行
3. ✅ 流式 JSON 输出解析
4. ✅ Session ID 自动捕获
5. ✅ 错误处理和资源清理
6. ✅ 图片处理（base64 → 临时文件）

---

## 1️⃣ 命令参数构建

### 原始实现

```javascript
// claudecodeui/server/claude-cli.js
async function spawnClaude(command, options = {}, ws) {
  const { sessionId, cwd, resume, toolsSettings, permissionMode, images } = options;

  const args = [];

  // 1. Resume 标志
  if (resume && sessionId) {
    args.push('--resume', sessionId);
  }

  // 2. 输出格式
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
  if (permissionMode && permissionMode !== 'default') {
    args.push('--permission-mode', permissionMode);
  }

  // 6. 工具权限
  if (toolsSettings.skipPermissions && permissionMode !== 'plan') {
    args.push('--dangerously-skip-permissions');
  } else {
    // 允许的工具
    if (toolsSettings.allowedTools) {
      toolsSettings.allowedTools.forEach(tool => {
        args.push('--allowedTools', tool);
      });
    }

    // 禁止的工具
    if (toolsSettings.disallowedTools) {
      toolsSettings.disallowedTools.forEach(tool => {
        args.push('--disallowedTools', tool);
      });
    }
  }

  // 7. 用户命令
  if (command && command.trim()) {
    args.push('--print', '--', command);
  }

  return args;
}
```

**关键参数说明**:

| 参数 | 用途 | 示例 |
|-----|------|------|
| `--resume <sessionId>` | 恢复已有会话 | `--resume abc123` |
| `--output-format stream-json` | 流式 JSON 输出 | 逐行解析 |
| `--verbose` | 详细输出 | 包含调试信息 |
| `--mcp-config <path>` | MCP 配置文件 | `~/.claude.json` |
| `--model <model>` | 选择模型 | `sonnet`, `opus` |
| `--permission-mode <mode>` | 权限模式 | `plan`, `execute` |
| `--allowedTools <tool>` | 允许的工具 | `Read`, `Write` |
| `--disallowedTools <tool>` | 禁止的工具 | `Bash(rm:*)` |
| `--print -- <command>` | 非交互命令 | 打印后退出 |

---

### 适配到我们的架构

```typescript
// src/main/employee/CLIExecutor.ts
class CLIExecutor {
  /**
   * 构建员工任务命令
   */
  buildEmployeeCommand(employee: Employee, task: Task): string[] {
    const args = [];

    // 1. Session ID（结构化：工作群_员工_任务）
    const sessionId = `${task.workGroupId}_${employee.id}_${task.id}`;
    args.push('--session-id', sessionId);

    // 2. 输出格式（复用）
    args.push('--output-format', 'stream-json', '--verbose');

    // 3. 员工人设（新增：System Prompt）
    args.push('--append-system-prompt', employee.systemPrompt);

    // 4. 员工级 MCP 配置（调整：员工独立配置）
    if (employee.mcpConfigPath) {
      args.push('--mcp-config', employee.mcpConfigPath);
    }

    // 5. 模型选择（复用）
    if (employee.preferredModel) {
      args.push('--model', employee.preferredModel);
    }

    // 6. 员工级工具权限（调整：从员工配置读取）
    employee.cli.allowedTools.forEach(tool => {
      args.push('--allowedTools', tool);
    });

    employee.cli.disallowedTools.forEach(tool => {
      args.push('--disallowedTools', tool);
    });

    // 7. 任务描述（复用 --print 模式）
    args.push('--print', '--', task.description);

    return args;
  }
}
```

**调整点对比**:

| 维度 | claudecodeui | 我们的调整 |
|-----|-------------|-----------|
| Session ID | Claude 自动生成 | `workGroup_employee_task` |
| System Prompt | 无 | 员工人设（JSON 配置）|
| MCP 配置 | 全局/项目级 | 员工级（独立配置）|
| 工具权限 | 用户设置 | 员工级（JSON 配置）|
| 工作目录 | 项目根目录 | 员工独立工作区 |

---

## 2️⃣ 跨平台进程执行

### 原始实现

```javascript
// claudecodeui/server/claude-cli.js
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

**✅ 可直接复用**:

```typescript
// src/main/employee/CLIExecutor.ts
import { spawn } from 'child_process';
import crossSpawn from 'cross-spawn';

class CLIExecutor {
  private spawnCLI(command: string, args: string[], options: any) {
    const spawnFn = process.platform === 'win32' ? crossSpawn : spawn;

    return spawnFn(command, args, {
      cwd: options.cwd || process.cwd(),
      stdio: ['pipe', 'pipe', 'pipe'],
      env: {
        ...process.env,
        ...options.env
      }
    });
  }
}
```

---

## 3️⃣ 流式 JSON 输出解析

### 原始实现

```javascript
// claudecodeui/server/claude-cli.js
claudeProcess.stdout.on('data', (data) => {
  const rawOutput = data.toString();
  const lines = rawOutput.split('\n').filter(line => line.trim());

  for (const line of lines) {
    try {
      const response = JSON.parse(line);

      // 捕获 session ID
      if (response.session_id && !capturedSessionId) {
        capturedSessionId = response.session_id;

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
      // 非 JSON 输出
      ws.send(JSON.stringify({
        type: 'claude-output',
        data: line
      }));
    }
  }
});
```

**✅ 可直接复用（封装成工具函数）**:

```typescript
// src/main/utils/stream-parser.ts
export function parseStreamJSON(data: Buffer): Array<JSONResponse | TextResponse> {
  const rawOutput = data.toString();
  const lines = rawOutput.split('\n').filter(line => line.trim());

  return lines.map(line => {
    try {
      return { type: 'json', data: JSON.parse(line) };
    } catch (error) {
      return { type: 'text', data: line };
    }
  });
}

// 使用
import { parseStreamJSON } from '@/utils/stream-parser';

process.stdout.on('data', (data) => {
  const responses = parseStreamJSON(data);

  responses.forEach(response => {
    if (response.type === 'json') {
      // 处理 JSON 响应
      handleJSONResponse(response.data);
    } else {
      // 处理文本输出
      handleTextOutput(response.data);
    }
  });
});
```

---

## 4️⃣ Session ID 捕获

### 原始实现

```javascript
// claudecodeui/server/claude-cli.js
let capturedSessionId = sessionId;

claudeProcess.stdout.on('data', (data) => {
  const lines = parseStreamJSON(data);

  for (const line of lines) {
    if (line.type === 'json') {
      const response = line.data;

      // 捕获 Session ID
      if (response.session_id && !capturedSessionId) {
        capturedSessionId = response.session_id;

        // 更新进程 Map
        activeClaudeProcesses.delete(processKey);
        activeClaudeProcesses.set(capturedSessionId, claudeProcess);

        // 通知前端（仅新会话）
        if (!sessionId) {
          ws.send(JSON.stringify({
            type: 'session-created',
            sessionId: capturedSessionId
          }));
        }
      }
    }
  }
});
```

**✅ 可直接复用（封装成事件处理器）**:

```typescript
// src/main/employee/SessionCapture.ts
export class SessionCapture {
  private capturedSessionId: string | null = null;

  constructor(private initialSessionId?: string) {
    this.capturedSessionId = initialSessionId || null;
  }

  handleResponse(response: any, onCapture?: (sessionId: string) => void) {
    if (response.session_id && !this.capturedSessionId) {
      this.capturedSessionId = response.session_id;

      // 触发回调
      if (onCapture) {
        onCapture(this.capturedSessionId);
      }
    }

    return this.capturedSessionId;
  }

  getSessionId(): string | null {
    return this.capturedSessionId;
  }
}

// 使用
const capture = new SessionCapture(task.sessionId);

process.stdout.on('data', (data) => {
  const responses = parseStreamJSON(data);

  responses.forEach(response => {
    if (response.type === 'json') {
      capture.handleResponse(response.data, (sessionId) => {
        // Session 首次捕获
        console.log('Captured session ID:', sessionId);
        this.updateTaskSession(task.id, sessionId);
      });
    }
  });
});
```

---

## 5️⃣ 错误处理和资源清理

### 原始实现

```javascript
// claudecodeui/server/claude-cli.js

// 存储活跃进程
let activeClaudeProcesses = new Map();

// 启动时存储
const processKey = capturedSessionId || sessionId || Date.now().toString();
activeClaudeProcesses.set(processKey, claudeProcess);

// 临时文件附加
claudeProcess.tempImagePaths = tempImagePaths;
claudeProcess.tempDir = tempDir;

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

    if (claudeProcess.tempDir) {
      await fs.rm(claudeProcess.tempDir, { recursive: true, force: true });
    }
  }

  // 通知前端
  ws.send(JSON.stringify({
    type: 'claude-complete',
    exitCode: code
  }));

  if (code === 0) {
    resolve();
  } else {
    reject(new Error(`Claude CLI exited with code ${code}`));
  }
});

// 进程错误
claudeProcess.on('error', (error) => {
  activeClaudeProcesses.delete(finalSessionId);
  ws.send(JSON.stringify({
    type: 'claude-error',
    error: error.message
  }));
  reject(error);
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

**✅ 可直接复用（封装成管理器）**:

```typescript
// src/main/employee/ProcessManager.ts
export class ProcessManager {
  private activeProcesses = new Map<string, ChildProcess>();

  register(sessionId: string, process: ChildProcess) {
    this.activeProcesses.set(sessionId, process);
  }

  unregister(sessionId: string) {
    this.activeProcesses.delete(sessionId);
  }

  abort(sessionId: string): boolean {
    const process = this.activeProcesses.get(sessionId);
    if (process) {
      process.kill('SIGTERM');
      this.unregister(sessionId);
      return true;
    }
    return false;
  }

  async cleanup(process: ChildProcess) {
    // 清理临时文件
    if (process.tempFiles) {
      for (const file of process.tempFiles) {
        await fs.unlink(file).catch(() => {});
      }
    }

    // 清理临时目录
    if (process.tempDir) {
      await fs.rm(process.tempDir, { recursive: true, force: true })
        .catch(() => {});
    }
  }
}

// 使用
const processManager = new ProcessManager();

// 启动
processManager.register(sessionId, process);

// 完成时清理
process.on('close', async () => {
  await processManager.cleanup(process);
  processManager.unregister(sessionId);
});

// 中止
processManager.abort(sessionId);
```

---

## 6️⃣ 图片处理（临时文件）

### 原始实现

```javascript
// claudecodeui/server/claude-cli.js

// 处理 base64 图片
const tempImagePaths = [];
let tempDir = null;

if (images && images.length > 0) {
  // 创建临时目录
  tempDir = path.join(workingDir, '.tmp', 'images', Date.now().toString());
  await fs.mkdir(tempDir, { recursive: true });

  // 保存图片
  for (const [index, image] of images.entries()) {
    const matches = image.data.match(/^data:([^;]+);base64,(.+)$/);
    const [, mimeType, base64Data] = matches;
    const extension = mimeType.split('/')[1] || 'png';
    const filename = `image_${index}.${extension}`;
    const filepath = path.join(tempDir, filename);

    await fs.writeFile(filepath, Buffer.from(base64Data, 'base64'));
    tempImagePaths.push(filepath);
  }

  // 修改命令，包含图片路径
  const imageNote = `\n\n[Images provided at the following paths:]\n${tempImagePaths.map((p, i) => `${i + 1}. ${p}`).join('\n')}`;
  command = command + imageNote;
}
```

**🤔 可选功能（根据需求决定是否复用）**:

如果我们需要支持图片输入，可以复用这个逻辑。

---

## 7️⃣ 完整使用示例

### claudecodeui 原始用法

```javascript
// 用户发送命令
ws.on('message', async (message) => {
  const data = JSON.parse(message);

  if (data.type === 'claude-command') {
    await spawnClaude(data.command, {
      sessionId: data.options.sessionId,
      cwd: data.options.projectPath,
      resume: data.options.resume,
      toolsSettings: data.options.toolsSettings,
      permissionMode: data.options.permissionMode
    }, ws);
  }
});
```

---

### 我们的 Multi-Agent 用法

```typescript
// src/main/employee/CLIExecutor.ts
class CLIExecutor {
  async executeEmployeeTask(
    employee: Employee,
    task: Task,
    onProgress: (content: any) => void
  ): Promise<TaskResult> {
    // 1. 构建命令
    const args = this.buildEmployeeCommand(employee, task);

    // 2. 准备工作目录
    const workDir = path.join(task.workGroupPath, employee.id, task.id);
    await fs.mkdir(workDir, { recursive: true });

    // 3. 启动进程
    const process = this.spawnCLI('claude', args, { cwd: workDir });

    // 4. 注册进程
    this.processManager.register(task.sessionId, process);

    // 5. Session 捕获
    const capture = new SessionCapture(task.sessionId);

    // 6. 流式输出处理
    process.stdout.on('data', (data) => {
      const responses = parseStreamJSON(data);

      responses.forEach(response => {
        if (response.type === 'json') {
          // 捕获 Session
          capture.handleResponse(response.data, (sessionId) => {
            this.updateTaskSession(task.id, sessionId);
          });

          // 实时进度
          onProgress(response.data);
        }
      });
    });

    // 7. 错误处理
    process.stderr.on('data', (data) => {
      console.error(`Employee ${employee.id} stderr:`, data.toString());
    });

    // 8. 完成处理
    return new Promise((resolve, reject) => {
      process.on('close', async (code) => {
        await this.processManager.cleanup(process);
        this.processManager.unregister(task.sessionId);

        if (code === 0) {
          resolve({ success: true, content: '...' });
        } else {
          reject(new Error(`Task failed with code ${code}`));
        }
      });

      process.on('error', (error) => {
        this.processManager.unregister(task.sessionId);
        reject(error);
      });
    });
  }
}
```

---

## 📊 复用度评估

| 模块 | 原始代码复用度 | 需要调整的部分 |
|-----|---------------|---------------|
| 命令构建 | 90% | 添加 System Prompt、员工配置 |
| 跨平台执行 | 100% | 无需调整 |
| 流式解析 | 100% | 可封装成工具函数 |
| Session 捕获 | 90% | 调整 Session ID 格式 |
| 错误处理 | 95% | 增加智能重试逻辑 |
| 资源清理 | 100% | 无需调整 |
| 图片处理 | 100% | 可选功能 |

**总体复用度**: ~95%

---

## ✅ 实现建议

### Week 1: 基础封装

1. **提取工具函数**
   - `parseStreamJSON()` - 流式解析
   - `buildCommandArgs()` - 命令构建

2. **创建管理器**
   - `ProcessManager` - 进程生命周期
   - `SessionCapture` - Session 捕获

3. **实现 CLIExecutor**
   - 基于 claudecodeui 的 `spawnClaude()`
   - 调整为员工任务执行

### Week 2: Multi-Agent 适配

4. **集成到 EmployeeManager**
   - 员工配置加载
   - CLI 执行器调用
   - 进度事件发射

5. **集成到 LindaEngine**
   - Linda 分析（独立 CLI）
   - 任务并发执行
   - 结果汇总（独立 CLI）

---

**文档版本**: v1.0
**最后更新**: 2025-10-02
**下一步**: 参考 WebSocket 服务器实现
