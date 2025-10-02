# 精简版技术架构（最终版）

> **版本**: v3.0 Final - Multi-Agent Architecture
> **更新时间**: 2025-10-01 08:50
> **状态**: ✅ 最新
> **核心变更**:
> - 采用 **Multi-Agent 模式**（员工作为独立 Agent 进程）
> - 取消 Prompt 模板库，使用 MCP (context7)
> - 员工 JSON 配置，可插拔架构
> - Electron 预装核心工具（~9MB）

---

## ⚠️ 重要架构决策

### Multi-Agent 模式 vs SubAgent 模式

经过详细对比分析（见 [subagent-vs-multi-agent-comparison.md](./subagent-vs-multi-agent-comparison.md)），我们采用 **Multi-Agent 模式**：

**Multi-Agent 模式（✅ 采用）**:
```typescript
// 每个员工独立的 Claude CLI 进程
await execa('claude', [
  '--print',
  '--output-format', 'json',
  '--allowed-tools', employee.allowedTools,    // 独立权限
  '--mcp-config', employee.mcpConfigPath,      // 独立 MCP
  '--append-system-prompt', employee.systemPrompt,
  '--session-id', task.sessionId,              // 独立会话
  task.description
])
```

**SubAgent 模式（❌ 不采用）**:
```typescript
// 单个 CLI 进程，内部多个 SubAgents（黑盒）
await execa('claude', [
  '--print',
  '--agents', JSON.stringify({
    wendy: { description: '...', prompt: '...' },
    data: { description: '...', prompt: '...' }
  }),
  userPrompt
])
```

**决策原因**（评分：4.65/5 vs 2.65/5）:
- ✅ 完整可见性：用户在 UI 看到每个员工的完整对话
- ✅ 真正可插拔：新增员工无需重启，独立安装
- ✅ 独立配置：每个员工独立的工具、权限、MCP
- ✅ 易于调试：独立进程、清晰日志
- ✅ 符合 PRD-05：真正的任务协作机制

---

## 🎯 核心设计理念

### 我们真正要做的事

```
✅ 1. 优秀的 UI/UX
   - 工作群聊天界面
   - 任务进度可视化
   - 文件拖拽上传

✅ 2. 员工管理系统
   - JSON 配置定义员工
   - 可插拔的员工架构
   - 自动安装工具依赖

✅ 3. 任务调度引擎（Linda）
   - 理解用户需求
   - 匹配合适员工
   - 分配任务

✅ 4. CLI 执行引擎
   - 调用 claude CLI
   - 传递正确参数
   - 解析输出结果

✅ 5. 文件系统管理
   - 工作群 = 文件夹
   - 双向同步
   - 文件监听

✅ 6. Electron 环境预装
   - 核心工具预装（~9MB）
   - 可选工具按需下载
   - 离线可用
```

### 我们不需要做的事

```
❌ 1. 不需要维护海量 Prompt 模板
   → CLI 会调用 MCP (context7)，自动获取工具文档

❌ 2. 不需要封装 LLM API
   → Claude CLI 已经做好了

❌ 3. 不需要管理 MCP 服务
   → Claude CLI --mcp-config 自动处理

❌ 4. 不需要实现工具调用逻辑
   → Claude CLI 的 --allowed-tools 参数搞定

❌ 5. 不需要会话管理
   → Claude CLI --session-id 自动管理
```

---

## 📦 完整架构图

```
┌────────────────────────────────────────────────────────────┐
│                    Electron 应用                            │
├────────────────────────────────────────────────────────────┤
│                                                             │
│  前端 (Renderer Process)                                    │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  React 18 + TypeScript + TailwindCSS                 │  │
│  │                                                       │  │
│  │  • WorkGroupChat      - 工作群聊天界面               │  │
│  │  • EmployeeMarket     - 员工市场                     │  │
│  │  • TaskProgress       - 任务进度展示                 │  │
│  │  • FileManager        - 文件管理                     │  │
│  └──────────────────────────────────────────────────────┘  │
│                            ↕ IPC                            │
│  主进程 (Main Process)                                      │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  ┌────────────────────────────────────────────────┐  │  │
│  │  │  EmployeeManager（员工管理器）                  │  │  │
│  │  │  • loadEmployee(id)      - 加载员工配置         │  │  │
│  │  │  • installEmployee(id)   - 安装员工&工具        │  │  │
│  │  │  • executeTask()         - 执行任务             │  │  │
│  │  └────────────────────────────────────────────────┘  │  │
│  │                                                       │  │
│  │  ┌────────────────────────────────────────────────┐  │  │
│  │  │  Linda（调度引擎）                               │  │  │
│  │  │  • analyzeRequest()      - 分析需求             │  │  │
│  │  │  • matchEmployee()       - 匹配员工             │  │  │
│  │  │  • buildPrompt()         - 构建提示词           │  │  │
│  │  └────────────────────────────────────────────────┘  │  │
│  │                                                       │  │
│  │  ┌────────────────────────────────────────────────┐  │  │
│  │  │  CLIExecutor（CLI 执行器）                       │  │  │
│  │  │  • executeClaude()       - 执行 claude CLI     │  │  │
│  │  │  • parseResult()         - 解析结果             │  │  │
│  │  └────────────────────────────────────────────────┘  │  │
│  │                                                       │  │
│  │  ┌────────────────────────────────────────────────┐  │  │
│  │  │  FileSystemManager（文件系统管理）               │  │  │
│  │  │  • createWorkGroup()     - 创建工作群文件夹     │  │  │
│  │  │  • watchFiles()          - 监听文件变化         │  │  │
│  │  └────────────────────────────────────────────────┘  │  │
│  │                                                       │  │
│  │  ┌────────────────────────────────────────────────┐  │  │
│  │  │  ToolLoader（工具加载器）                        │  │  │
│  │  │  • require()             - 加载工具（预装优先） │  │  │
│  │  │  • downloadTool()        - 按需下载工具         │  │  │
│  │  └────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────┘  │
│                            ↕                                │
│  存储层                                                      │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  • SQLite         - 元数据（工作群、任务、员工）     │  │
│  │  • File System    - 工作群文件、员工配置            │  │
│  │  • Cache          - CLI 输出缓存                     │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
└────────────────────────────────────────────────────────────┘
                            ↕
┌────────────────────────────────────────────────────────────┐
│  外部 CLI 工具                                              │
│  • claude CLI         - 主要 AI 引擎                        │
│  • MCP (context7)     - 自动获取工具文档                    │
│  • 预装工具包         - pdf-parse, xlsx, mammoth...        │
└────────────────────────────────────────────────────────────┘
```

---

## 📁 项目目录结构

```
my-ai-company/
├── electron/                      # Electron 主进程
│   ├── main.ts                   # 入口文件
│   ├── managers/
│   │   ├── EmployeeManager.ts    # 员工管理器
│   │   ├── CLIExecutor.ts        # CLI 执行器
│   │   ├── FileSystemManager.ts  # 文件系统管理
│   │   └── ToolLoader.ts         # 工具加载器
│   ├── linda/
│   │   ├── LindaEngine.ts        # Linda 调度引擎
│   │   └── PromptBuilder.ts      # Prompt 构建器
│   └── database/
│       └── Database.ts            # SQLite 数据库
│
├── src/                           # React 前端
│   ├── pages/
│   │   ├── WorkGroupChat.tsx     # 工作群聊天
│   │   ├── EmployeeMarket.tsx    # 员工市场
│   │   └── Settings.tsx          # 设置
│   ├── components/
│   │   ├── MessageBubble.tsx
│   │   ├── TaskProgress.tsx
│   │   └── FileUpload.tsx
│   └── store/
│       └── useStore.ts            # Zustand 状态管理
│
├── employees/                     # 员工配置目录
│   ├── wendy/                    # 小文（文档专员）
│   │   ├── employee.json         # 员工配置
│   │   ├── icon.png
│   │   └── README.md
│   ├── data/                     # 小数（数据分析师）
│   ├── code/                     # 小码（程序员）
│   ├── pen/                      # 小笔（文案策划）
│   └── research/                 # 小研（研究员）
│
├── resources/                     # Electron 资源
│   ├── bundled-tools.json        # 预装工具清单
│   └── node_modules/             # 预装工具包
│       ├── pdf-parse/
│       ├── mammoth/
│       └── ...
│
└── package.json
```

---

## 🧩 员工配置示例（JSON）

### 小文（文档专员）

```json
{
  "id": "wendy",
  "name": "小文",
  "englishName": "Wendy",
  "version": "1.0.0",
  "avatar": "👔",
  "role": "文档专员",

  "systemPrompt": "你是小文，专业的文档处理专员。你擅长处理 PDF、Word、Excel 等文档。",

  "cli": {
    "primary": "claude",
    "model": "claude-3-5-sonnet-20241022",
    "allowedTools": [
      "Read",
      "Write",
      "Edit",
      "Bash"
    ],
    "disallowedTools": [
      "Bash(rm:*)",
      "Bash(git:push*)"
    ]
  },

  "dependencies": {
    "required": [
      "pdf-parse@^1.1.1",
      "mammoth@^1.7.0",
      "xlsx@^0.18.5"
    ],
    "optional": [
      "tesseract.js@^5.0.0"
    ],
    "mcp": [
      {
        "name": "context7",
        "topics": ["pdf.js", "mammoth", "xlsx"]
      }
    ]
  },

  "pricing": {
    "hireCost": 1000,
    "monthlySalary": 500
  }
}
```

---

## 🚀 核心流程

### 1. 用户发起任务

```
用户: "帮我分析这个销售数据.xlsx，生成一份报告"
  ↓
前端 WorkGroupChat 组件
  ↓ IPC: 'task:create'
主进程 EmployeeManager
```

### 2. Linda 分析并分配

```typescript
// Linda 调度引擎
async function handleTask(userRequest: string, files: File[]) {
  // 1. 分析需求
  const analysis = await linda.analyzeRequest(userRequest, files)
  // → { taskType: 'data-analysis', requiredSkills: ['excel', 'statistics'] }

  // 2. 匹配员工
  const employee = await linda.matchEmployee(analysis)
  // → 小数（数据分析师）

  // 3. 构建 Prompt
  const prompt = linda.buildPrompt(employee, userRequest, files)

  // 4. 执行任务
  const result = await cliExecutor.executeClaude(employee, prompt)

  return result
}
```

### 3. 执行 Claude CLI

```typescript
// CLI 执行器
async function executeClaude(employee: Employee, prompt: string) {
  const args = [
    '--print',
    '--dangerously-skip-permissions',
    '--allowed-tools', ...employee.cli.allowedTools,
    '--mcp-config', `${workspace}/.mcp`,
    prompt
  ]

  const { stdout } = await execa('claude', args, {
    cwd: workspaceDir,
    env: {
      NODE_PATH: bundledToolsPath  // 使用预装工具
    }
  })

  return parseResult(stdout)
}
```

### 4. 解析并返回结果

```typescript
// 解析结果
const result = JSON.parse(stdout)

// 保存到数据库
await db.saveTaskResult(taskId, result)

// 通知前端
mainWindow.webContents.send('task:completed', {
  taskId,
  result
})
```

---

## 💾 数据库设计（SQLite）

```sql
-- 工作群表
CREATE TABLE work_groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  folder_path TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- 任务表
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  work_group_id TEXT NOT NULL,
  employee_id TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL,
  result TEXT,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (work_group_id) REFERENCES work_groups(id)
);

-- 员工表
CREATE TABLE employees (
  id TEXT PRIMARY KEY,
  config TEXT NOT NULL,  -- JSON 配置
  installed BOOLEAN DEFAULT 0,
  installed_at INTEGER
);

-- 消息表
CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  work_group_id TEXT NOT NULL,
  role TEXT NOT NULL,  -- user/assistant
  content TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (work_group_id) REFERENCES work_groups(id)
);
```

---

## 📦 Electron 打包配置

```javascript
// electron-builder.config.js
module.exports = {
  appId: 'com.myaicompany.app',
  productName: 'My AI Company',

  // 预装工具包
  asarUnpack: [
    'node_modules/pdf-parse/**',
    'node_modules/mammoth/**',
    'node_modules/xlsx/**',
    'node_modules/csvtojson/**',
    'node_modules/cheerio/**',
    'node_modules/globby/**',
    'node_modules/fs-extra/**',
    'node_modules/axios/**'
  ],

  // 排除不预装的包
  files: [
    'dist/**/*',
    'node_modules/**/*',
    '!node_modules/sharp/**',
    '!node_modules/puppeteer/**'
  ],

  extraResources: [
    'resources/bundled-tools.json',
    'employees/**/*'
  ],

  mac: {
    target: ['dmg', 'zip'],
    category: 'public.app-category.productivity'
  },

  win: {
    target: ['nsis', 'portable'],
    icon: 'build/icon.ico'
  }
}
```

---

## 🎯 开发时间估算

### Phase 1: 基础框架（1周）
- ✅ Electron + React 项目搭建
- ✅ 基础 UI 组件
- ✅ IPC 通信层
- ✅ SQLite 数据库

### Phase 2: 员工系统（1周）
- ✅ EmployeeManager
- ✅ 员工配置加载
- ✅ 工具依赖管理
- ✅ 员工市场 UI

### Phase 3: 任务执行（1周）
- ✅ Linda 调度引擎
- ✅ CLIExecutor
- ✅ Prompt 构建
- ✅ 结果解析

### Phase 4: 文件系统（3天）
- ✅ 工作群 = 文件夹
- ✅ 文件监听
- ✅ 双向同步

### Phase 5: 打磨优化（1周）
- ✅ UI/UX 优化
- ✅ 错误处理
- ✅ 性能优化
- ✅ 测试

**总计: 约 4-5 周**（比原来的 7 周减少 30%）

---

## 🔑 关键技术点

### 1. MCP 的使用（无需 Prompt 模板）

```typescript
// 员工配置中指定 MCP
{
  "dependencies": {
    "mcp": [
      {
        "name": "context7",
        "topics": ["pdf.js", "mammoth"]  // 需要的文档主题
      }
    ]
  }
}

// CLI 执行时自动使用 MCP
const args = [
  '--mcp-config', `${workspace}/.mcp`,  // MCP 配置目录
  prompt
]
```

**优势**:
- ✅ Claude CLI 自动调用 MCP 获取工具文档
- ✅ 文档永远是最新的
- ✅ 我们不需要维护海量 Prompt

### 2. 预装工具的加载

```typescript
// 优先使用预装版本
const bundledPath = path.join(
  process.resourcesPath,
  'app.asar.unpacked/node_modules',
  packageName
)

if (await fs.pathExists(bundledPath)) {
  return require(bundledPath)  // ✅ 使用预装版本
}
```

### 3. 可插拔员工架构

```
安装新员工:
1. 下载 employee.json
2. 解析依赖
3. 安装工具包（优先使用预装）
4. 注册到系统

卸载员工:
1. 删除员工配置
2. 清理工作空间
3. 从数据库移除
```

---

## 🎉 最终优势总结

### 对比之前的架构

| 项目 | 之前（v2.0） | 现在（v3.0） | 改进 |
|-----|-------------|-------------|------|
| Prompt 维护 | 需要维护 47 个工具的 Prompt | 不需要，使用 MCP | ✅ 节省大量工作 |
| 工具安装 | 用户自己安装 npm 包 | 核心工具预装，可选按需 | ✅ 用户体验好 |
| 离线可用性 | 需要网络安装工具 | 90% 功能离线可用 | ✅ 避免网络问题 |
| 员工扩展性 | 硬编码 | JSON 配置，可插拔 | ✅ 易于扩展 |
| 开发时间 | 7 周 | 4-5 周 | ✅ 节省 30% |
| 应用体积 | ~150MB | ~160MB | ✅ 仅增加 10MB |

### 核心创新点

1. ✅ **员工即配置** - 一个 JSON 文件定义员工，可插拔
2. ✅ **MCP 替代 Prompt** - 不需要维护工具文档，Claude CLI + context7 自动处理
3. ✅ **核心工具预装** - 90% 功能离线可用，避免网络问题
4. ✅ **渐进增强** - 可选工具按需下载，用户体验好
5. ✅ **开发效率高** - 底层能力使用 CLI，专注 UI + 调度

---

## 📚 相关文档

1. [employee-config-spec.md](./employee-config-spec.md) - 员工配置规范
2. [employee-manager-arch.md](./employee-manager-arch.md) - 员工管理器详细架构
3. [electron-bundling-strategy.md](./electron-bundling-strategy.md) - Electron 预装策略

---

**最后更新**: 2025-09-30 19:37
**状态**: ✅ 架构设计完成，可以开始开发