# AI 员工配置规范

> **版本**: v1.0
> **更新时间**: 2025-09-30 19:30
> **状态**: ✅ 最新
> **核心理念**: 可插拔的 JSON 配置 + Multi-Agent 架构 + CLI 工具包 + MCP 服务

---

## 🎯 设计理念

### 核心原则

1. **员工即配置** - 每个员工是一个 JSON 文件
2. **工具即依赖** - 员工安装时自动安装工具包
3. **CLI 为基础** - 使用 Claude Code CLI + 其他 CLI
4. **MCP 为增强** - 使用 context7 等 MCP 服务获取文档
5. **可插拔架构** - 用户可自定义或安装第三方员工

---

## 📋 员工配置结构

### 完整配置示例

```json
{
  "id": "wendy",
  "name": "小文",
  "englishName": "Wendy",
  "version": "1.0.0",
  "avatar": "👔",
  "role": "文档专员",
  "description": "专业的文档处理专家，擅长 PDF、Word、Excel 等文档的提取、转换和总结",

  "personality": {
    "traits": ["细心", "专业", "追求完美"],
    "tone": "professional",
    "verbosity": "normal"
  },

  "capabilities": {
    "primary": ["文档提取", "格式转换", "内容总结"],
    "secondary": ["OCR识别", "多语言翻译"]
  },

  "systemPrompt": "你是小文，一个专业的文档处理专员。你的工作是帮助老板处理各种文档...",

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
    "npm": [
      "pdf-parse@^1.1.1",
      "mammoth@^1.7.0",
      "xlsx@^0.18.5",
      "marked@^12.0.0",
      "globby@^11.1.0",
      "fs-extra@^11.2.0"
    ],
    "mcp": [
      {
        "name": "context7",
        "topics": ["pdf.js", "mammoth", "xlsx"]
      }
    ]
  },

  "scripts": {
    "install": "npm install",
    "test": "node scripts/test-tools.js",
    "doctor": "node scripts/check-health.js"
  },

  "pricing": {
    "hireCost": 1000,
    "monthlySalary": 500,
    "bonusPerTask": 10
  },

  "levels": {
    "current": 1,
    "maxLevel": 10,
    "expTable": [0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 5000]
  },

  "metadata": {
    "author": "Official",
    "repository": "https://github.com/my-ai-company/employees",
    "license": "MIT",
    "tags": ["document", "pdf", "office"],
    "createdAt": "2025-09-30",
    "updatedAt": "2025-09-30"
  }
}
```

---

## 📦 目录结构

```
employees/
├── wendy/                          # 小文（文档专员）
│   ├── employee.json              # 员工配置（核心）
│   ├── package.json               # npm 依赖
│   ├── icon.png                   # 员工头像
│   ├── README.md                  # 员工介绍
│   └── scripts/
│       ├── test-tools.js          # 工具测试
│       └── check-health.js        # 健康检查
├── data/                          # 小数（数据分析师）
│   ├── employee.json
│   ├── package.json
│   └── ...
├── code/                          # 小码（程序员）
│   ├── employee.json
│   ├── package.json
│   └── ...
├── pen/                           # 小笔（文案策划）
│   ├── employee.json
│   ├── package.json
│   └── ...
└── research/                      # 小研（研究员）
    ├── employee.json
    ├── package.json
    └── ...
```

---

## 🔧 员工管理器接口

### 员工加载

```typescript
interface EmployeeManager {
  /**
   * 加载员工配置
   */
  loadEmployee(employeeId: string): Promise<EmployeeConfig>

  /**
   * 安装员工（安装依赖）
   */
  installEmployee(employeeId: string): Promise<InstallResult>

  /**
   * 卸载员工
   */
  uninstallEmployee(employeeId: string): Promise<void>

  /**
   * 检查员工健康状态
   */
  checkHealth(employeeId: string): Promise<HealthStatus>

  /**
   * 获取所有已安装员工
   */
  getInstalledEmployees(): Promise<EmployeeConfig[]>

  /**
   * 从市场获取可用员工
   */
  getAvailableEmployees(): Promise<EmployeeMarketItem[]>
}
```

### 安装流程

```typescript
async function installEmployee(employeeId: string) {
  // 1. 读取员工配置
  const config = await readEmployeeConfig(employeeId)

  // 2. 检查依赖冲突
  await checkDependencyConflicts(config.dependencies)

  // 3. 安装 npm 依赖
  await installNpmPackages(config.dependencies.npm, {
    cwd: `employees/${employeeId}`,
    production: true
  })

  // 4. 配置 MCP 服务
  for (const mcp of config.dependencies.mcp) {
    await configureMCP(mcp)
  }

  // 5. 运行测试脚本
  if (config.scripts.test) {
    const result = await runScript(employeeId, 'test')
    if (!result.success) {
      throw new Error('员工工具测试失败')
    }
  }

  // 6. 注册员工到系统
  await registerEmployee(config)

  return {
    success: true,
    employeeId,
    installedTools: config.dependencies.npm.length
  }
}
```

---

## 🌐 Electron 内置环境方案

### 方案一：内置 Node.js Runtime（推荐）

```javascript
// Electron 已经内置了 Node.js
// 只需要内置核心 npm 包到 app.asar

// electron.vite.config.ts
export default {
  main: {
    build: {
      rollupOptions: {
        external: [
          // 不打包这些，使用预装版本
          'pdf-parse',
          'mammoth',
          'xlsx'
        ]
      }
    }
  }
}

// 在 resources/ 目录预装核心包
resources/
├── node_modules/
│   ├── pdf-parse/
│   ├── mammoth/
│   ├── xlsx/
│   └── ...
└── package.json
```

### 方案二：WASM 版本工具（无网络依赖）

```json
{
  "dependencies": {
    "npm": [
      "pdf.js-extract@^1.0.0",      // WASM 版 PDF
      "exceljs@^4.4.0",              // 纯 JS Excel（无需编译）
      "marked@^12.0.0",              // 纯 JS Markdown
      "cheerio@^1.0.0"               // 纯 JS HTML 解析
    ]
  }
}
```

### 方案三：混合方案（推荐）

```javascript
// 1. 核心工具预装到 Electron
const BUNDLED_TOOLS = {
  'pdf-parse': require('../resources/node_modules/pdf-parse'),
  'mammoth': require('../resources/node_modules/mammoth'),
  'xlsx': require('../resources/node_modules/xlsx')
}

// 2. 可选工具按需下载
const OPTIONAL_TOOLS = [
  'sharp',           // 图片处理（大文件）
  'puppeteer',       // 浏览器（超大文件）
  'tesseract.js'     // OCR（大文件）
]

// 3. 检测并提示
async function checkToolAvailability(toolName: string) {
  // 优先使用预装版本
  if (BUNDLED_TOOLS[toolName]) {
    return { available: true, source: 'bundled' }
  }

  // 检查用户是否已安装
  try {
    require.resolve(toolName)
    return { available: true, source: 'installed' }
  } catch {
    return {
      available: false,
      requiresDownload: true,
      size: getToolSize(toolName)
    }
  }
}
```

---

## 📦 预装包策略

### 必须预装（体积小 + 使用频繁）

```json
{
  "bundled": [
    "pdf-parse",           // 1.2MB - PDF 处理
    "mammoth",             // 800KB - Word 处理
    "xlsx",                // 2.1MB - Excel 处理
    "marked",              // 200KB - Markdown
    "js-yaml",             // 150KB - YAML
    "cheerio",             // 1.5MB - HTML 解析
    "csvtojson",           // 300KB - CSV 处理
    "globby",              // 100KB - 文件搜索
    "fs-extra",            // 150KB - 文件操作
    "execa",               // 50KB - 命令执行
    "dayjs"                // 50KB - 日期处理
  ]
}
```

**总体积**: ~6.5MB（可接受）

### 可选下载（体积大 + 使用较少）

```json
{
  "optional": [
    "sharp",              // 15MB - 图片处理（含二进制）
    "puppeteer",          // 300MB+ - 浏览器自动化
    "better-sqlite3",     // 5MB - 数据库（含二进制）
    "tesseract.js",       // 50MB - OCR
    "fluent-ffmpeg"       // 需要外部 ffmpeg
  ]
}
```

### 下载策略

```typescript
interface ToolDownloadStrategy {
  // 首次使用时下载
  onDemand: string[]

  // 后台静默下载
  background: string[]

  // 提示用户下载
  askUser: string[]
}

const strategy: ToolDownloadStrategy = {
  onDemand: ['sharp', 'better-sqlite3'],
  background: ['tesseract.js'],
  askUser: ['puppeteer']  // 太大，必须询问
}
```

---

## 🚀 员工配置实例

### 小文（文档专员）

```json
{
  "id": "wendy",
  "name": "小文",
  "role": "文档专员",
  "cli": {
    "primary": "claude",
    "model": "claude-3-5-sonnet-20241022"
  },
  "dependencies": {
    "npm": [
      "pdf-parse",
      "mammoth",
      "xlsx",
      "marked"
    ],
    "mcp": [
      { "name": "context7", "topics": ["pdf.js", "mammoth"] }
    ]
  }
}
```

### 小数（数据分析师）

```json
{
  "id": "data",
  "name": "小数",
  "role": "数据分析师",
  "cli": {
    "primary": "claude",
    "model": "claude-3-5-sonnet-20241022",
    "allowedTools": ["Read", "Write", "Bash"]
  },
  "dependencies": {
    "npm": [
      "csvtojson",
      "fast-csv",
      "xlsx",
      "better-sqlite3"
    ],
    "mcp": [
      { "name": "context7", "topics": ["pandas", "numpy", "sql"] }
    ]
  }
}
```

### 小码（程序员）

```json
{
  "id": "code",
  "name": "小码",
  "role": "程序员",
  "cli": {
    "primary": "claude",
    "model": "claude-3-5-sonnet-20241022",
    "allowedTools": ["Read", "Write", "Edit", "Bash", "Grep", "Glob"]
  },
  "dependencies": {
    "npm": [
      "prettier",
      "eslint",
      "typescript",
      "simple-git"
    ],
    "mcp": [
      { "name": "context7", "topics": ["typescript", "react", "nodejs"] }
    ]
  }
}
```

---

## 🔒 安全和隔离

### 工具权限控制

```json
{
  "cli": {
    "allowedTools": [
      "Read",
      "Write(/workspace/**)",      // 只能写入工作区
      "Bash(npm:*)",                // 只允许 npm 命令
      "Bash(git:status,log,diff)"   // 只允许读取 git 命令
    ],
    "disallowedTools": [
      "Bash(rm:*)",
      "Bash(sudo:*)",
      "Bash(chmod:*)"
    ]
  }
}
```

### 工作目录隔离

```typescript
interface WorkspaceConfig {
  // 每个员工有独立工作目录
  root: string          // ~/.my-ai-company/workspaces/wendy/
  temp: string          // 临时文件目录
  cache: string         // 缓存目录
  nodeModules: string   // 独立的 node_modules
}

// 员工只能访问自己的工作目录
function getEmployeeWorkspace(employeeId: string) {
  return {
    root: `~/.my-ai-company/workspaces/${employeeId}`,
    temp: `~/.my-ai-company/workspaces/${employeeId}/temp`,
    cache: `~/.my-ai-company/workspaces/${employeeId}/cache`,
    nodeModules: `~/.my-ai-company/workspaces/${employeeId}/node_modules`
  }
}
```

---

## 📊 配置验证

### JSON Schema

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["id", "name", "role", "cli", "dependencies"],
  "properties": {
    "id": {
      "type": "string",
      "pattern": "^[a-z][a-z0-9-]*$"
    },
    "name": {
      "type": "string",
      "minLength": 1
    },
    "cli": {
      "type": "object",
      "required": ["primary", "model"],
      "properties": {
        "primary": {
          "enum": ["claude", "openai", "gemini"]
        },
        "model": {
          "type": "string"
        }
      }
    },
    "dependencies": {
      "type": "object",
      "properties": {
        "npm": {
          "type": "array",
          "items": { "type": "string" }
        },
        "mcp": {
          "type": "array",
          "items": {
            "type": "object",
            "required": ["name"],
            "properties": {
              "name": { "type": "string" },
              "topics": {
                "type": "array",
                "items": { "type": "string" }
              }
            }
          }
        }
      }
    }
  }
}
```

---

## 🎯 总结

### 核心优势

1. ✅ **极简配置** - 一个 JSON 文件定义员工
2. ✅ **自动化安装** - 员工安装时自动安装工具包
3. ✅ **无需 Prompt** - CLI + MCP 自带文档，无需维护海量 Prompt
4. ✅ **内置环境** - 核心工具预装，避免网络问题
5. ✅ **可插拔架构** - 用户可自定义或安装第三方员工
6. ✅ **安全隔离** - 每个员工有独立工作空间和权限

### 体积优化

- **核心预装包**: ~6.5MB
- **Electron 基础**: ~150MB
- **总应用体积**: ~200MB（合理范围）

---

**最后更新**: 2025-09-30 19:30