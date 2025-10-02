# Electron 内置环境策略

> **版本**: v1.0
> **更新时间**: 2025-09-30 19:40
> **状态**: ✅ 最新
> **目标**: 核心工具预装（~9MB），90% 功能离线可用

---

## 🎯 内置策略总览

### 核心原则

1. **必需的 = 内置** - 高频使用的工具必须预装
2. **体积可控** - 总体积控制在合理范围（<50MB）
3. **纯 JS 优先** - 避免二进制依赖，跨平台兼容
4. **渐进增强** - 可选工具按需下载

---

## 📦 Electron 打包结构

```
MyAICompany.app/
├── Contents/
│   ├── MacOS/
│   │   └── MyAICompany              # Electron 主程序
│   ├── Resources/
│   │   ├── app.asar                 # 应用代码（压缩）
│   │   ├── app.asar.unpacked/       # 无法打包的文件
│   │   │   └── node_modules/        # 预装的工具包
│   │   │       ├── pdf-parse/       ✅ 预装
│   │   │       ├── mammoth/         ✅ 预装
│   │   │       ├── xlsx/            ✅ 预装
│   │   │       ├── marked/          ✅ 预装
│   │   │       ├── csvtojson/       ✅ 预装
│   │   │       ├── cheerio/         ✅ 预装
│   │   │       ├── globby/          ✅ 预装
│   │   │       └── ...
│   │   └── bundled-tools.json       # 预装工具清单
│   └── Info.plist
```

---

## ✅ 必须预装的工具（核心包）

### 分类 1：文档处理（~5MB）

```json
{
  "category": "document",
  "packages": [
    "pdf-parse@^1.1.1",           // 1.2MB - PDF 文本提取
    "mammoth@^1.7.0",             // 800KB - Word 转换
    "xlsx@^0.18.5",               // 2.1MB - Excel 处理
    "marked@^12.0.0"              // 200KB - Markdown 解析
  ],
  "reason": "文档处理是核心功能，必须离线可用",
  "totalSize": "~4.3MB"
}
```

### 分类 2：数据处理（~1.5MB）

```json
{
  "category": "data",
  "packages": [
    "csvtojson@^2.0.10",          // 300KB - CSV 转 JSON
    "fast-csv@^5.0.0",            // 500KB - CSV 写入
    "js-yaml@^4.1.0"              // 150KB - YAML 处理
  ],
  "reason": "数据分析基础工具",
  "totalSize": "~950KB"
}
```

### 分类 3：文件操作（~1MB）

```json
{
  "category": "file",
  "packages": [
    "globby@^11.1.0",             // 100KB - 文件搜索
    "fs-extra@^11.2.0",           // 150KB - 文件操作增强
    "chokidar@^3.6.0"             // 800KB - 文件监听
  ],
  "reason": "文件系统操作基础",
  "totalSize": "~1.05MB"
}
```

### 分类 4：网络请求（~3MB）

```json
{
  "category": "network",
  "packages": [
    "axios@^1.7.0",               // 500KB - HTTP 客户端
    "cheerio@^1.0.0-rc.12",       // 1.5MB - HTML 解析
    "node-fetch@^2.7.0"           // 100KB - Fetch API
  ],
  "reason": "网络请求和网页抓取",
  "totalSize": "~2.1MB"
}
```

### 分类 5：工具库（~500KB）

```json
{
  "category": "utility",
  "packages": [
    "dayjs@^1.11.10",             // 50KB - 日期处理
    "execa@^5.1.1",               // 50KB - 命令执行
    "dotenv@^16.4.0",             // 50KB - 环境变量
    "chalk@^4.1.2"                // 50KB - 终端美化
  ],
  "reason": "通用工具库",
  "totalSize": "~200KB"
}
```

### 总计

```
文档处理: 4.3MB
数据处理: 950KB
文件操作: 1.05MB
网络请求: 2.1MB
工具库:   200KB
-------------------
总计:     ~8.6MB  ✅ 完全可接受
```

---

## ⚠️ 不预装的工具（按需下载）

### 分类 1：大体积二进制包

```json
{
  "category": "binary-heavy",
  "packages": [
    {
      "name": "sharp",
      "size": "15MB",
      "reason": "包含编译二进制，体积大",
      "whenToDownload": "首次使用图片处理功能时"
    },
    {
      "name": "better-sqlite3",
      "size": "5MB",
      "reason": "包含编译二进制",
      "whenToDownload": "首次使用数据库功能时"
    },
    {
      "name": "puppeteer",
      "size": "300MB+",
      "reason": "包含完整 Chromium 浏览器",
      "whenToDownload": "用户明确选择使用时"
    }
  ]
}
```

### 分类 2：低频使用工具

```json
{
  "category": "low-frequency",
  "packages": [
    {
      "name": "tesseract.js",
      "size": "50MB",
      "reason": "OCR 模型文件大，使用频率低",
      "whenToDownload": "首次使用 OCR 功能时"
    },
    {
      "name": "fluent-ffmpeg",
      "size": "需要系统 ffmpeg",
      "reason": "依赖外部程序",
      "whenToDownload": "需要时提示用户安装系统依赖"
    }
  ]
}
```

---

## 🔧 实现方案

### 1. electron-builder 配置

```javascript
// electron-builder.config.js
module.exports = {
  appId: 'com.myaicompany.app',
  productName: 'My AI Company',

  // 不打包到 asar 的文件
  asarUnpack: [
    'node_modules/pdf-parse/**',
    'node_modules/mammoth/**',
    'node_modules/xlsx/**',
    'node_modules/marked/**',
    'node_modules/csvtojson/**',
    'node_modules/cheerio/**',
    'node_modules/globby/**',
    'node_modules/fs-extra/**',
    'node_modules/axios/**',
    // ... 其他预装包
  ],

  files: [
    'dist/**/*',
    'node_modules/**/*',
    '!node_modules/sharp/**',
    '!node_modules/puppeteer/**',
    '!node_modules/better-sqlite3/**',
    // 排除不预装的包
  ],

  extraResources: [
    {
      from: 'bundled-tools.json',
      to: 'bundled-tools.json'
    }
  ]
}
```

### 2. 预装包清单文件

```json
// resources/bundled-tools.json
{
  "version": "1.0.0",
  "updatedAt": "2025-09-30",
  "packages": {
    "pdf-parse": {
      "version": "1.1.1",
      "path": "app.asar.unpacked/node_modules/pdf-parse",
      "category": "document"
    },
    "mammoth": {
      "version": "1.7.0",
      "path": "app.asar.unpacked/node_modules/mammoth",
      "category": "document"
    },
    "xlsx": {
      "version": "0.18.5",
      "path": "app.asar.unpacked/node_modules/xlsx",
      "category": "document"
    }
    // ... 其他包
  }
}
```

### 3. 工具加载器

```typescript
/**
 * 工具加载器 - 优先使用预装版本
 */
export class ToolLoader {
  private bundledTools: Map<string, string>

  constructor() {
    this.loadBundledToolsList()
  }

  /**
   * 加载预装工具清单
   */
  private async loadBundledToolsList() {
    const bundledPath = path.join(
      process.resourcesPath,
      'bundled-tools.json'
    )

    if (await fs.pathExists(bundledPath)) {
      const data = await fs.readJson(bundledPath)
      this.bundledTools = new Map(
        Object.entries(data.packages).map(([name, info]: any) => [
          name,
          path.join(process.resourcesPath, info.path)
        ])
      )
    }
  }

  /**
   * 加载工具
   */
  async require(packageName: string): Promise<any> {
    // 1. 优先使用预装版本
    if (this.bundledTools.has(packageName)) {
      const bundledPath = this.bundledTools.get(packageName)
      console.log(`✅ 使用预装版本: ${packageName}`)
      return require(bundledPath)
    }

    // 2. 尝试从用户安装目录加载
    const userPath = this.getUserToolPath(packageName)
    if (await fs.pathExists(userPath)) {
      console.log(`✅ 使用用户安装版本: ${packageName}`)
      return require(userPath)
    }

    // 3. 工具不可用，需要下载
    throw new ToolNotAvailableError(packageName)
  }

  /**
   * 检查工具可用性
   */
  async isAvailable(packageName: string): Promise<ToolAvailability> {
    if (this.bundledTools.has(packageName)) {
      return {
        available: true,
        source: 'bundled',
        needsDownload: false
      }
    }

    const userPath = this.getUserToolPath(packageName)
    if (await fs.pathExists(userPath)) {
      return {
        available: true,
        source: 'user-installed',
        needsDownload: false
      }
    }

    return {
      available: false,
      source: null,
      needsDownload: true,
      estimatedSize: this.getEstimatedSize(packageName)
    }
  }

  /**
   * 按需下载工具
   */
  async downloadTool(packageName: string): Promise<void> {
    const targetDir = this.getUserToolPath(packageName)

    // 显示下载进度
    const progressCallback = (progress: number) => {
      // 发送进度到 UI
      this.sendProgress(packageName, progress)
    }

    // 使用 npm 下载到用户目录
    await this.npmInstall(packageName, targetDir, progressCallback)
  }

  private getUserToolPath(packageName: string): string {
    return path.join(
      app.getPath('userData'),
      'tools',
      packageName
    )
  }

  private getEstimatedSize(packageName: string): string {
    const sizeMap = {
      'sharp': '15MB',
      'puppeteer': '300MB',
      'tesseract.js': '50MB',
      'better-sqlite3': '5MB'
    }
    return sizeMap[packageName] || '未知'
  }
}
```

### 4. 按需下载 UI

```typescript
/**
 * 工具下载管理器
 */
export class ToolDownloadManager {
  /**
   * 检查并提示下载
   */
  async ensureToolAvailable(
    packageName: string,
    showPrompt = true
  ): Promise<boolean> {
    const availability = await toolLoader.isAvailable(packageName)

    if (availability.available) {
      return true
    }

    if (!showPrompt) {
      return false
    }

    // 显示下载对话框
    const userChoice = await dialog.showMessageBox({
      type: 'info',
      title: '需要下载工具',
      message: `功能需要使用 ${packageName}`,
      detail: `大小约 ${availability.estimatedSize}，是否现在下载？`,
      buttons: ['立即下载', '取消'],
      defaultId: 0,
      cancelId: 1
    })

    if (userChoice.response === 0) {
      // 用户同意下载
      await this.downloadWithProgress(packageName)
      return true
    }

    return false
  }

  /**
   * 后台静默下载
   */
  async downloadInBackground(packages: string[]): Promise<void> {
    for (const pkg of packages) {
      const availability = await toolLoader.isAvailable(pkg)

      if (!availability.available) {
        try {
          console.log(`后台下载: ${pkg}`)
          await toolLoader.downloadTool(pkg)
          console.log(`✅ ${pkg} 下载完成`)
        } catch (error) {
          console.error(`❌ ${pkg} 下载失败:`, error)
        }
      }
    }
  }

  private async downloadWithProgress(packageName: string): Promise<void> {
    // 创建进度窗口
    const progressWindow = new BrowserWindow({
      width: 400,
      height: 150,
      frame: false,
      transparent: true,
      alwaysOnTop: true
    })

    progressWindow.loadFile('progress.html')

    // 下载
    await toolLoader.downloadTool(packageName)

    // 关闭进度窗口
    progressWindow.close()
  }
}
```

---

## 🚀 员工配置集成

### 员工配置中指定依赖

```json
{
  "id": "wendy",
  "name": "小文",
  "dependencies": {
    "required": [
      "pdf-parse",    // ✅ 预装，立即可用
      "mammoth",      // ✅ 预装，立即可用
      "xlsx"          // ✅ 预装，立即可用
    ],
    "optional": [
      "tesseract.js"  // ⚠️ 按需下载，OCR 功能需要
    ]
  }
}
```

### 安装员工时检查依赖

```typescript
async function installEmployee(employeeId: string) {
  const config = await loadEmployeeConfig(employeeId)

  // 1. 检查必需依赖
  for (const tool of config.dependencies.required) {
    const availability = await toolLoader.isAvailable(tool)

    if (!availability.available) {
      throw new Error(`必需工具 ${tool} 不可用且无法下载`)
    }
  }

  // 2. 可选依赖 - 记录但不下载
  const optionalMissing = []
  for (const tool of config.dependencies.optional) {
    const availability = await toolLoader.isAvailable(tool)

    if (!availability.available) {
      optionalMissing.push(tool)
    }
  }

  if (optionalMissing.length > 0) {
    console.log(`可选工具未安装: ${optionalMissing.join(', ')}`)
    console.log('这些工具将在首次使用时自动下载')
  }

  // 3. 安装员工
  await registerEmployee(config)

  return {
    success: true,
    optionalMissing
  }
}
```

---

## 📊 预装策略对比

| 策略 | 预装大小 | 首次启动速度 | 离线可用性 | 用户体验 |
|-----|---------|------------|-----------|---------|
| **全部预装** | ~400MB | 慢 | 100% | ⭐⭐⭐ |
| **全部按需** | ~150MB | 快 | 0% | ⭐⭐ |
| **核心预装（推荐）** | ~160MB | 快 | 90% | ⭐⭐⭐⭐⭐ |

**推荐策略**: 核心预装
- 应用体积增加不到 10MB
- 90% 的功能立即可用
- 剩余 10% 按需下载，用户可接受

---

## 🎯 总结

### 预装包清单（最终版）

```json
{
  "bundled": [
    "pdf-parse",      // 1.2MB
    "mammoth",        // 800KB
    "xlsx",           // 2.1MB
    "marked",         // 200KB
    "csvtojson",      // 300KB
    "fast-csv",       // 500KB
    "js-yaml",        // 150KB
    "cheerio",        // 1.5MB
    "axios",          // 500KB
    "globby",         // 100KB
    "fs-extra",       // 150KB
    "chokidar",       // 800KB
    "dayjs",          // 50KB
    "execa"           // 50KB
  ],
  "totalSize": "~8.6MB",
  "coverage": "90% 功能立即可用"
}
```

### 按需下载清单

```json
{
  "onDemand": [
    "sharp",          // 15MB - 图片处理
    "better-sqlite3", // 5MB - 数据库
    "tesseract.js"    // 50MB - OCR
  ],
  "askUser": [
    "puppeteer"       // 300MB+ - 浏览器
  ]
}
```

### 核心优势

1. ✅ **体积可控** - 应用增加不到 10MB
2. ✅ **离线可用** - 90% 功能无需网络
3. ✅ **用户体验好** - 核心功能即装即用
4. ✅ **渐进增强** - 可选功能按需下载

---

**最后更新**: 2025-09-30 19:35