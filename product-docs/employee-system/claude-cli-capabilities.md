# Claude CLI 能力深度解析

> **版本**: v1.0
> **更新时间**: 2025-09-30 19:45
> **状态**: ✅ 最新
> **目标**: 深入理解 Claude CLI，为 Multi-Agent 员工系统提供技术支撑

---

## 🎯 Claude CLI 核心能力概览

### 1. 两种运行模式

| 模式 | 命令 | 用途 | 适用场景 |
|-----|------|------|---------|
| **交互模式** | `claude` | 启动交互式会话 | 开发调试 |
| **非交互模式** | `claude --print` | 执行后输出结果并退出 | **我们的应用** ⭐ |

**我们使用**: `--print` 模式（非交互）

---

## 🔧 关键参数详解

### 1. 输入输出控制

#### `--print` 非交互模式

```bash
# 基础用法
claude --print "帮我分析这个文件"

# 特点：
# ✅ 执行完立即退出
# ✅ 输出结果到 stdout
# ✅ 跳过工作区信任对话框
# ⚠️ 只在信任的目录使用
```

#### `--output-format` 输出格式

```bash
# 文本格式（默认）
claude --print --output-format text "你好"

# JSON 格式（单次结果）⭐ 推荐
claude --print --output-format json "分析数据"
# 输出: {"content": "...", "usage": {...}}

# 流式 JSON（实时流式）
claude --print --output-format stream-json "写代码"
# 输出: 多行 JSON，每行一个事件
```

**推荐使用**: `json` 格式，便于解析

#### `--input-format` 输入格式

```bash
# 文本格式（默认）
echo "你好" | claude --print

# 流式 JSON（高级场景）
cat request.json | claude --print --input-format stream-json
```

---

### 2. 工具权限控制 ⭐ 核心功能

#### `--allowed-tools` 允许的工具

```bash
# 允许特定工具
claude --print --allowed-tools "Read,Write,Edit" "处理文件"

# 允许特定命令
claude --print --allowed-tools "Bash(git:status,log)" "查看Git状态"

# 使用通配符
claude --print --allowed-tools "Bash(npm:*)" "运行npm命令"
```

**实际应用**（员工配置）:
```json
{
  "id": "wendy",
  "cli": {
    "allowedTools": [
      "Read",           // 读取文件
      "Write",          // 写入文件
      "Edit",           // 编辑文件
      "Bash(cat:*)",    // cat 命令
      "Bash(ls:*)"      // ls 命令
    ]
  }
}
```

#### `--disallowed-tools` 禁止的工具

```bash
# 禁止危险操作
claude --print --disallowed-tools "Bash(rm:*),Bash(sudo:*)" "安全操作"
```

**安全配置示例**:
```json
{
  "cli": {
    "allowedTools": ["Read", "Write", "Bash"],
    "disallowedTools": [
      "Bash(rm:*)",       // 禁止删除
      "Bash(sudo:*)",     // 禁止 sudo
      "Bash(chmod:*)",    // 禁止修改权限
      "Bash(git:push*)"   // 禁止 git push
    ]
  }
}
```

---

### 3. MCP 服务配置 ⭐ 核心功能

#### `--mcp-config` MCP 配置

```bash
# 从文件加载
claude --print --mcp-config ./mcp-config.json "使用MCP"

# 从多个文件加载
claude --print --mcp-config ./mcp1.json ./mcp2.json "使用多个MCP"

# 直接传递 JSON 字符串
claude --print --mcp-config '{"server": "context7"}' "使用context7"
```

**MCP 配置文件示例**:
```json
{
  "mcpServers": {
    "context7": {
      "command": "npx",
      "args": ["-y", "@context7/mcp"],
      "env": {
        "CONTEXT7_API_KEY": "your-key"
      }
    }
  }
}
```

**我们的应用场景**:
```typescript
// 为每个员工创建独立的 MCP 配置
const mcpConfigPath = path.join(
  workspace.root,
  '.mcp',
  'config.json'
)

// 执行时传递 MCP 配置
const args = [
  '--print',
  '--mcp-config', mcpConfigPath,
  prompt
]
```

#### `--strict-mcp-config` 严格模式

```bash
# 只使用指定的 MCP，忽略全局配置
claude --print --strict-mcp-config --mcp-config ./mcp.json "使用"
```

---

### 4. 会话管理

#### `--session-id` 指定会话 ID

```bash
# 使用特定会话 ID
claude --print --session-id "550e8400-e29b-41d4-a716-446655440000" "继续对话"
```

**应用场景**:
```typescript
// 为每个工作群创建独立会话
const sessionId = workGroup.id  // 使用工作群 ID 作为会话 ID

const args = [
  '--print',
  '--session-id', sessionId,
  prompt
]

// 同一工作群的多次对话会保持上下文
```

#### `--continue` 继续最近的对话

```bash
# 继续上次对话
claude --print --continue "继续刚才的话题"
```

#### `--resume` 恢复特定对话

```bash
# 恢复指定会话
claude --print --resume "session-id" "恢复对话"

# 交互式选择会话
claude --resume
```

---

### 5. 模型选择

#### `--model` 指定模型

```bash
# 使用别名
claude --print --model sonnet "用Sonnet模型"
claude --print --model opus "用Opus模型"

# 使用完整名称
claude --print --model "claude-sonnet-4-5-20250929" "用特定版本"
```

**员工配置**:
```json
{
  "id": "wendy",
  "cli": {
    "model": "claude-3-5-sonnet-20241022"
  }
}
```

#### `--fallback-model` 备用模型

```bash
# 主模型过载时自动切换
claude --print --model opus --fallback-model sonnet "任务"
```

---

### 6. 系统提示词

#### `--append-system-prompt` 追加系统提示

```bash
claude --print --append-system-prompt "你是一个专业的文档处理专家" "处理PDF"
```

**应用场景**:
```typescript
// 员工配置中的 systemPrompt
const args = [
  '--print',
  '--append-system-prompt', employee.systemPrompt,
  userPrompt
]
```

---

### 7. 工作目录控制

#### `--add-dir` 添加可访问目录

```bash
# 允许访问额外目录
claude --print --add-dir /path/to/data "处理数据"
```

#### `--dangerously-skip-permissions` 跳过权限检查

```bash
# 跳过所有权限检查（沙箱环境）
claude --print --dangerously-skip-permissions "任务"
```

**⚠️ 安全警告**: 只在可控环境使用

---

### 8. 权限模式

#### `--permission-mode` 权限模式

```bash
# 接受所有编辑
claude --print --permission-mode acceptEdits "批量修改"

# 跳过所有权限
claude --print --permission-mode bypassPermissions "自动化任务"

# 计划模式
claude --print --permission-mode plan "制定计划"
```

| 模式 | 说明 | 适用场景 |
|-----|------|---------|
| `default` | 默认，需要确认 | 交互式使用 |
| `acceptEdits` | 自动接受所有编辑 | 批量文件处理 |
| `bypassPermissions` | 跳过所有权限 | 完全自动化 |
| `plan` | 计划模式 | 只生成计划不执行 |

---

### 9. 调试和日志

#### `--debug` 调试模式

```bash
# 启用调试
claude --print --debug "任务"

# 过滤特定类别
claude --print --debug "api,hooks" "任务"

# 排除特定类别
claude --print --debug "!statsig,!file" "任务"
```

#### `--verbose` 详细输出

```bash
claude --print --verbose "任务"
```

---

## 🎯 我们的应用场景

### 场景 1: 文档处理（小文）

```typescript
async function processDocument(file: string) {
  const args = [
    '--print',
    '--output-format', 'json',
    '--allowed-tools', 'Read,Write',
    '--disallowed-tools', 'Bash(rm:*)',
    '--mcp-config', './employees/wendy/.mcp/config.json',
    '--append-system-prompt', employee.systemPrompt,
    '--session-id', workGroupId,
    `请分析文件 ${file} 并生成总结`
  ]

  const { stdout } = await execa('claude', args, {
    cwd: workspace.root,
    env: {
      NODE_PATH: bundledToolsPath
    }
  })

  return JSON.parse(stdout)
}
```

### 场景 2: 数据分析（小数）

```typescript
async function analyzeData(csvFile: string) {
  const args = [
    '--print',
    '--output-format', 'json',
    '--allowed-tools', 'Read,Write,Bash(node:*)',
    '--mcp-config', './employees/data/.mcp/config.json',
    '--append-system-prompt', `你是小数，数据分析专家。
使用 csvtojson 解析 CSV，使用 simple-statistics 进行统计分析。`,
    '--session-id', workGroupId,
    `分析 ${csvFile}，生成统计报告`
  ]

  const { stdout } = await execa('claude', args, {
    cwd: workspace.root
  })

  return JSON.parse(stdout)
}
```

### 场景 3: 代码处理（小码）

```typescript
async function formatCode(projectPath: string) {
  const args = [
    '--print',
    '--output-format', 'json',
    '--allowed-tools', 'Read,Write,Edit,Bash(prettier:*),Bash(eslint:*)',
    '--disallowed-tools', 'Bash(git:push*)',
    '--permission-mode', 'acceptEdits',  // 自动接受编辑
    '--mcp-config', './employees/code/.mcp/config.json',
    '--append-system-prompt', employee.systemPrompt,
    `格式化项目 ${projectPath} 的所有代码`
  ]

  const { stdout } = await execa('claude', args, {
    cwd: projectPath
  })

  return JSON.parse(stdout)
}
```

---

## 📊 输出格式详解

### JSON 格式输出

```json
{
  "content": "这是Claude的回复内容",
  "usage": {
    "input_tokens": 150,
    "output_tokens": 200
  },
  "stop_reason": "end_turn",
  "model": "claude-3-5-sonnet-20241022"
}
```

### 流式 JSON 输出

```json
{"type": "message_start", "message": {...}}
{"type": "content_block_start", "index": 0, "content_block": {...}}
{"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": "你好"}}
{"type": "content_block_stop", "index": 0}
{"type": "message_delta", "delta": {"stop_reason": "end_turn"}}
{"type": "message_stop"}
```

---

## 🔒 安全最佳实践

### 1. 工具权限最小化

```typescript
// ❌ 不好：给予过多权限
const args = ['--print', '--dangerously-skip-permissions', prompt]

// ✅ 好：明确指定允许的工具
const args = [
  '--print',
  '--allowed-tools', 'Read,Write',
  '--disallowed-tools', 'Bash(rm:*),Bash(sudo:*)',
  prompt
]
```

### 2. 工作目录隔离

```typescript
// 每个员工独立工作空间
const workspace = {
  root: `~/.my-ai-company/workspaces/${employeeId}`,
  temp: `~/.my-ai-company/workspaces/${employeeId}/temp`
}

// 执行 CLI 时限定工作目录
await execa('claude', args, {
  cwd: workspace.root  // 限制在员工工作空间
})
```

### 3. MCP 配置隔离

```typescript
// 每个员工独立的 MCP 配置
const mcpConfig = path.join(
  workspace.root,
  '.mcp',
  'config.json'
)

// 使用 --strict-mcp-config 避免使用全局配置
const args = [
  '--print',
  '--strict-mcp-config',
  '--mcp-config', mcpConfig,
  prompt
]
```

---

## 💡 高级用法

### 1. 批量处理

```typescript
async function batchProcess(files: string[]) {
  const results = []

  for (const file of files) {
    const result = await executeClaude({
      prompt: `处理文件 ${file}`,
      sessionId: workGroupId  // 共享会话，保持上下文
    })
    results.push(result)
  }

  return results
}
```

### 2. 错误处理和重试

```typescript
async function executeWithRetry(args: string[], maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const { stdout } = await execa('claude', args)
      return JSON.parse(stdout)
    } catch (error) {
      if (i === maxRetries - 1) throw error

      // 等待后重试
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)))
    }
  }
}
```

### 3. 流式处理（大任务）

```typescript
async function streamProcess(prompt: string) {
  const args = [
    '--print',
    '--output-format', 'stream-json',
    '--include-partial-messages',
    prompt
  ]

  const subprocess = execa('claude', args)

  // 监听输出流
  subprocess.stdout.on('data', (chunk) => {
    const lines = chunk.toString().split('\n')
    for (const line of lines) {
      if (line.trim()) {
        const event = JSON.parse(line)
        handleStreamEvent(event)
      }
    }
  })

  await subprocess
}
```

---

## 🎯 总结

### Claude CLI 为我们提供的能力

1. ✅ **非交互模式** - `--print` 适合自动化
2. ✅ **工具权限控制** - `--allowed-tools` / `--disallowed-tools`
3. ✅ **MCP 服务** - `--mcp-config` 自动获取工具文档
4. ✅ **会话管理** - `--session-id` 保持上下文
5. ✅ **模型选择** - `--model` 灵活切换
6. ✅ **系统提示词** - `--append-system-prompt` 定义员工角色
7. ✅ **JSON 输出** - `--output-format json` 易于解析
8. ✅ **安全控制** - 权限模式、工作目录限制

### 我们不需要自己实现的

1. ❌ LLM API 调用
2. ❌ 工具调用逻辑
3. ❌ MCP 服务管理
4. ❌ 会话状态管理
5. ❌ 流式输出处理
6. ❌ 错误重试机制

**结论**: Claude CLI 提供了完善的 AI 能力，我们只需要专注于**业务逻辑**、**UI/UX** 和**任务调度**。

---

**最后更新**: 2025-09-30 19:45