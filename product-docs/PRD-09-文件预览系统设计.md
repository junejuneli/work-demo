# PRD-09: 文件预览系统设计

> **文档版本**: v1.0
> **创建时间**: 2025-10-01 22:30
> **负责人**: Product Team
> **状态**: ✅ 最新
> **核心理念**: 智能预览 + 系统应用集成

---

## 1. 产品定位

### 1.1 为什么需要专门的预览系统

```
用户核心需求:
  ✅ 快速查看文件内容（无需打开完整应用）
  ✅ 确认文件是否正确（上传/下载前）
  ✅ 验证 AI 处理结果（是否符合预期）
  ✅ 多文件对比查看
  ✅ 不破坏原文件（只读预览）

产品价值:
  ✅ 提升用户信任（看到 AI 理解的内容）
  ✅ 减少等待时间（预览比打开完整应用快）
  ✅ 降低学习成本（在应用内完成所有操作）
  ✅ 提升工作效率（快速浏览大量文件）
```

### 1.2 设计原则

```
1. 快速响应
   • 小文件（< 5MB）: < 1 秒
   • 中等文件（5-50MB）: < 3 秒
   • 大文件（> 50MB）: 渐进式加载

2. 原生优先
   • 优先调用系统原生预览能力
   • 系统应用不可用时使用内置渲染
   • 保持与系统一致的体验

3. 功能适度
   • 预览为主，不是完整编辑器
   • 提供核心交互（缩放/翻页/搜索）
   • 避免功能过载

4. 安全隔离
   • 预览不修改原文件
   • 只读模式
   • 沙箱环境运行

5. 优雅降级
   • 无法预览时提供替代方案
   • 显示文件元信息
   • 提供外部打开选项
```

---

## 2. 预览策略矩阵

### 2.1 预览优先级策略

```
每种文件类型的预览策略优先级:

策略 1: 系统原生预览（Quick Look / Windows Preview）
  ✅ 优点: 快速、系统级支持、体验一致
  ❌ 缺点: 依赖系统、功能有限、样式可能不统一

策略 2: 系统默认应用
  ✅ 优点: 功能完整、用户熟悉
  ❌ 缺点: 启动慢、离开应用环境、可能编辑文件

策略 3: 内置渲染引擎
  ✅ 优点: 可控、统一体验、功能定制
  ❌ 缺点: 开发成本高、兼容性维护

策略 4: 在线服务 API
  ✅ 优点: 专业渲染、支持复杂格式
  ❌ 缺点: 需要网络、隐私问题、成本

策略 5: 降级展示（元信息 + 缩略图）
  ✅ 优点: 始终可用
  ❌ 缺点: 信息有限
```

### 2.2 各文件类型预览方案

| 文件类型 | 策略 1（首选） | 策略 2（备选） | 策略 3（降级） | 特殊考虑 |
|---------|--------------|--------------|--------------|----------|
| **PDF** | Quick Look | 系统 PDF 阅读器 | PDF.js 内置 | OCR 扫描版 |
| **图片** | 系统图片查看器 | - | Canvas 渲染 | HEIC/RAW 转换 |
| **Word** | Quick Look (预览) | Microsoft Word | Mammoth.js (HTML) | 格式保持 |
| **Excel** | Quick Look (预览) | Microsoft Excel | SheetJS (表格) | 公式计算 |
| **PPT** | Quick Look (预览) | PowerPoint | 提取缩略图 | 动画丢失 |
| **文本** | 系统编辑器 | VSCode/Sublime | Monaco Editor | 语法高亮 |
| **代码** | 系统编辑器 | IDE | Monaco Editor | 智能提示 |
| **视频** | 系统播放器 | VLC/QuickTime | HTML5 Video | 编码支持 |
| **音频** | 系统播放器 | - | HTML5 Audio | 波形图 |
| **压缩包** | Quick Look | 系统归档工具 | 目录树 | 不解压预览 |
| **Markdown** | - | Typora/VS Code | Marked.js | 实时渲染 |

---

## 3. 产品功能设计

### 3.1 预览窗口 UI 设计

#### 通用预览窗口

```
┌─────────────────────────────────────────────────────────────┐
│  📄 report.pdf                           [最小化] [最大化] [X]│
├─────────────────────────────────────────────────────────────┤
│  [← 返回] [⟳ 刷新] [外部打开] [下载]           [⚙️ 设置]    │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌────────────────────────────────────────────────────────┐│
│  │                                                         ││
│  │                   预览区域                              ││
│  │              （根据文件类型动态渲染）                     ││
│  │                                                         ││
│  │                                                         ││
│  └────────────────────────────────────────────────────────┘│
│                                                              │
├─────────────────────────────────────────────────────────────┤
│  页面: 1 / 50      [⟨ 上一页] [下一页 ⟩]      100% [−] [+] │
│                                                              │
│  📊 文件信息: 2.3 MB · PDF 文档 · 创建于 2025-10-01        │
└─────────────────────────────────────────────────────────────┘
```

#### 顶部操作栏

```
核心操作:
  [← 返回]      - 返回文件列表
  [⟳ 刷新]      - 重新加载预览
  [外部打开]    - 用系统默认应用打开
  [下载]        - 下载文件
  [⚙️ 设置]     - 预览设置（渲染引擎选择）

文件类型特定操作:
  PDF:      [打印] [搜索文本] [目录]
  图片:     [旋转] [适应屏幕] [实际大小]
  视频:     [播放/暂停] [快进/快退] [音量]
  代码:     [格式化] [语法高亮] [行号]
```

#### 底部状态栏

```
显示信息:
  • 当前位置（页码/时间/行号）
  • 总量（总页数/总时长/总行数）
  • 缩放比例
  • 文件元信息（大小/类型/日期）

交互控件:
  [⟨ 上一页] [下一页 ⟩]    - 翻页
  [−] [100%] [+]            - 缩放
```

---

### 3.2 各文件类型预览界面

#### PDF 预览

```
┌─────────────────────────────────────────────────────────────┐
│  📄 report.pdf                                        [X]     │
├─────────────────────────────────────────────────────────────┤
│  [← 返回] [🔍 搜索] [📑 目录] [打印] [外部打开]              │
├──────────────┬──────────────────────────────────────────────┤
│              │                                               │
│  📑 目录     │        ┌─────────────────────────┐          │
│              │        │                          │          │
│  • 摘要      │        │    [PDF 页面渲染]       │          │
│  • 第一章    │        │                          │          │
│    - 1.1 背景│        │                          │          │
│    - 1.2 目标│        │                          │          │
│  • 第二章    │        │                          │          │
│  • 结论      │        └─────────────────────────┘          │
│              │                                               │
│  🔍 搜索     │        页面 1 / 50                           │
│  [________]  │        [⟨] [⟩]       100% [−] [+]           │
│  [搜索]      │                                               │
│              │                                               │
└──────────────┴──────────────────────────────────────────────┘

功能:
  ✅ 分页浏览
  ✅ 缩放（25% - 400%）
  ✅ 全文搜索（高亮显示）
  ✅ 目录导航（跳转）
  ✅ 旋转页面
  ✅ 适应宽度/高度/页面
  ✅ 复制文本
  ✅ 打印
```

#### 图片预览

```
┌─────────────────────────────────────────────────────────────┐
│  🖼️ photo.jpg                                         [X]     │
├─────────────────────────────────────────────────────────────┤
│  [← 返回] [⟲ 逆时针] [⟳ 顺时针] [外部打开]                  │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│                    ┌──────────────┐                         │
│                    │              │                         │
│                    │    [图片]    │                         │
│                    │              │                         │
│                    └──────────────┘                         │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│  [适应屏幕] [实际大小] [充满窗口]      100% [−] [+]         │
│                                                              │
│  📊 3840 × 2160 · 2.5 MB · JPEG · 拍摄于 2025-10-01        │
│  📷 iPhone 15 Pro · ISO 100 · f/1.8 · 1/120s               │
└─────────────────────────────────────────────────────────────┘

功能:
  ✅ 缩放（10% - 500%）
  ✅ 拖拽移动
  ✅ 旋转（90° 增量）
  ✅ 适应屏幕/实际大小/充满窗口
  ✅ EXIF 信息显示
  ✅ 批量浏览（上一张/下一张）
  ✅ 幻灯片播放
```

#### Excel 预览

```
┌─────────────────────────────────────────────────────────────┐
│  📊 sales.xlsx                                        [X]     │
├─────────────────────────────────────────────────────────────┤
│  [← 返回] [外部打开] [导出 CSV]                              │
├─────────────────────────────────────────────────────────────┤
│  [Sheet1: 按地区] [Sheet2: 按产品] [Sheet3: 汇总]          │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────┬─────────┬─────────┬─────────┬─────────┐         │
│  │  A   │    B    │    C    │    D    │    E    │         │
│  ├──────┼─────────┼─────────┼─────────┼─────────┤         │
│  │  1   │  地区   │  1月    │  2月    │  3月    │         │
│  │  2   │  华东   │  1,020  │  1,080  │  1,140  │         │
│  │  3   │  华北   │    850  │    920  │    960  │         │
│  │  4   │  华南   │    680  │    720  │    790  │         │
│  │  5   │  西南   │    420  │    450  │    480  │         │
│  └──────┴─────────┴─────────┴─────────┴─────────┘         │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│  工作表: Sheet1 (按地区)          100% [−] [+]              │
│  📊 4 行 × 4 列 · 包含公式: 0 个                            │
└─────────────────────────────────────────────────────────────┘

功能:
  ✅ 工作表切换
  ✅ 表格滚动
  ✅ 单元格高亮
  ✅ 公式显示（原始值/计算结果）
  ✅ 冻结首行/首列
  ✅ 搜索单元格
  ✅ 导出 CSV
  ✅ 显示图表（静态渲染）
```

#### 代码预览

```
┌─────────────────────────────────────────────────────────────┐
│  💻 index.ts                                          [X]     │
├─────────────────────────────────────────────────────────────┤
│  [← 返回] [格式化] [外部打开]     TypeScript  [行号: 开]    │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│   1  import { useState } from 'react'                       │
│   2                                                          │
│   3  interface User {                                        │
│   4    id: number                                            │
│   5    name: string                                          │
│   6  }                                                       │
│   7                                                          │
│   8  export function App() {                                 │
│   9    const [users, setUsers] = useState<User[]>([])       │
│  10    return <div>Hello World</div>                         │
│  11  }                                                       │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│  TypeScript · 234 行 · 5.2 KB · UTF-8                       │
└─────────────────────────────────────────────────────────────┘

功能:
  ✅ 语法高亮（根据语言）
  ✅ 行号显示
  ✅ 代码折叠
  ✅ 搜索和替换
  ✅ 跳转到行
  ✅ 主题切换（亮/暗）
  ✅ 只读模式
```

#### 视频预览

```
┌─────────────────────────────────────────────────────────────┐
│  🎬 demo.mp4                                          [X]     │
├─────────────────────────────────────────────────────────────┤
│  [← 返回] [外部打开]                                         │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│                    ┌──────────────┐                         │
│                    │              │                         │
│                    │  [视频画面]  │                         │
│                    │              │                         │
│                    └──────────────┘                         │
│                                                              │
│  [▶] ━━━━━━●─────────────  02:30 / 05:45                   │
│                                                              │
│  [🔇] ━━━●─────  75%          [⚙️ 设置] [全屏]             │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│  📹 1920×1080 · 25 fps · H.264 · 45 MB                      │
└─────────────────────────────────────────────────────────────┘

功能:
  ✅ 播放/暂停
  ✅ 进度条拖拽
  ✅ 音量控制
  ✅ 播放速度（0.5x - 2x）
  ✅ 全屏播放
  ✅ 画质选择（如果有多清晰度）
  ✅ 字幕显示（如果有）
  ✅ 快进/快退（←/→ 键）
```

#### 压缩包预览

```
┌─────────────────────────────────────────────────────────────┐
│  📦 project.zip                                       [X]     │
├─────────────────────────────────────────────────────────────┤
│  [← 返回] [解压全部] [外部打开]                              │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  📂 project/                                    85 个文件    │
│    ├─ 📂 src/                                  45 个文件    │
│    │   ├─ 📂 components/                       12 个文件    │
│    │   │   ├─ 📄 Button.tsx                    2.3 KB      │
│    │   │   ├─ 📄 Input.tsx                     1.8 KB      │
│    │   │   └─ 📄 Modal.tsx                     3.1 KB      │
│    │   ├─ 📂 utils/                            8 个文件     │
│    │   └─ 📄 index.ts                          0.5 KB      │
│    ├─ 📂 public/                               15 个文件    │
│    │   └─ 🖼️ logo.png                          45 KB       │
│    ├─ 📄 package.json                          1.2 KB      │
│    └─ 📄 README.md                             2.5 KB      │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│  📊 压缩前: 15.8 MB · 压缩后: 3.2 MB · 压缩率: 79.7%        │
│  [全部展开] [全部收起] [搜索文件]                           │
└─────────────────────────────────────────────────────────────┘

功能:
  ✅ 目录树展示
  ✅ 展开/收起文件夹
  ✅ 文件类型图标
  ✅ 文件大小显示
  ✅ 搜索文件名
  ✅ 提取单个文件
  ✅ 文件类型统计
  ✅ 预览压缩包内文件（不解压）
```

---

## 4. 系统应用集成方案

### 4.1 macOS Quick Look 集成

#### 实现原理

```typescript
// macOS Quick Look API 调用
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

class MacOSQuickLook {
  // 使用 Quick Look 预览文件
  async preview(filePath: string): Promise<void> {
    // qlmanage 是 macOS 自带的 Quick Look 命令行工具
    const command = `qlmanage -p "${filePath}"`

    try {
      await execAsync(command)
    } catch (error) {
      // Quick Look 失败，降级到内置预览
      throw new Error('Quick Look unavailable')
    }
  }

  // 检查 Quick Look 是否支持该文件类型
  async isSupported(filePath: string): Promise<boolean> {
    const command = `qlmanage -t "${filePath}"`

    try {
      const { stdout } = await execAsync(command)
      return !stdout.includes('No thumbnail')
    } catch {
      return false
    }
  }

  // 生成缩略图（在列表中显示）
  async generateThumbnail(
    filePath: string,
    outputPath: string,
    size: number = 256
  ): Promise<void> {
    const command = `qlmanage -t -s ${size} -o "${outputPath}" "${filePath}"`
    await execAsync(command)
  }
}
```

#### 支持的文件类型

```
macOS Quick Look 原生支持:
  ✅ PDF
  ✅ 图片（JPG/PNG/GIF/HEIC等）
  ✅ 视频（MP4/MOV等）
  ✅ 音频（MP3/M4A等）
  ✅ Office 文档（需要安装 Office）
  ✅ 代码文件（纯文本）
  ✅ 压缩包（显示列表）
  ✅ iWork 文档（Pages/Numbers/Keynote）

不支持（需要内置渲染）:
  ❌ 加密文件
  ❌ 某些专业格式
  ❌ 自定义格式
```

#### Electron 集成示例

```typescript
// Electron Main Process
import { BrowserWindow, shell } from 'electron'
import { MacOSQuickLook } from './quicklook'

const quickLook = new MacOSQuickLook()

// IPC 处理预览请求
ipcMain.handle('preview-file', async (event, filePath: string) => {
  // 策略 1: 尝试 Quick Look
  if (await quickLook.isSupported(filePath)) {
    try {
      await quickLook.preview(filePath)
      return { success: true, method: 'quicklook' }
    } catch (error) {
      // Quick Look 失败，继续尝试其他方案
    }
  }

  // 策略 2: 使用系统默认应用
  try {
    await shell.openPath(filePath)
    return { success: true, method: 'system-app' }
  } catch (error) {
    // 系统应用失败
  }

  // 策略 3: 降级到内置预览
  return { success: false, fallback: 'builtin-renderer' }
})
```

---

### 4.2 Windows 文件预览集成

#### Windows Preview Handler

```typescript
import { exec } from 'child_process'
import { promisify } from 'util'
import * as path from 'path'

const execAsync = promisify(exec)

class WindowsPreview {
  // 使用 Windows 预览处理程序
  async preview(filePath: string): Promise<void> {
    // Windows 没有直接的预览 API，使用 PowerShell
    const command = `powershell -Command "& {
      Add-Type -AssemblyName PresentationFramework
      [System.Windows.MessageBox]::Show('Preview: ${filePath}')
    }"`

    // 更好的方案：嵌入 WebView2 使用 Windows.Data.Pdf
    // 或使用第三方库如 Windows-Preview-Handler
  }

  // 使用系统默认应用打开
  async openWithDefaultApp(filePath: string): Promise<void> {
    const command = `start "" "${filePath}"`
    await execAsync(command)
  }

  // 获取文件关联的应用
  async getAssociatedApp(extension: string): Promise<string> {
    const command = `assoc ${extension}`
    const { stdout } = await execAsync(command)
    return stdout.trim()
  }
}
```

#### Windows 特定实现

```typescript
// 使用 Windows.Data.Pdf (UWP API)
class WindowsPdfPreview {
  async renderPdf(filePath: string): Promise<ImageData[]> {
    // 通过 Edge WebView2 调用 Windows.Data.Pdf
    const pages: ImageData[] = []

    // 伪代码
    const pdfDocument = await Windows.Data.Pdf.PdfDocument.loadFromFileAsync(filePath)

    for (let i = 0; i < pdfDocument.pageCount; i++) {
      const page = pdfDocument.getPage(i)
      const imageData = await page.renderToStreamAsync()
      pages.push(imageData)
    }

    return pages
  }
}
```

---

### 4.3 跨平台统一接口

```typescript
// 预览管理器（跨平台抽象层）
class FilePreviewManager {
  private platform: 'darwin' | 'win32' | 'linux'
  private macPreview?: MacOSQuickLook
  private winPreview?: WindowsPreview
  private fallbackRenderer: BuiltinRenderer

  constructor() {
    this.platform = process.platform as any
    this.fallbackRenderer = new BuiltinRenderer()

    if (this.platform === 'darwin') {
      this.macPreview = new MacOSQuickLook()
    } else if (this.platform === 'win32') {
      this.winPreview = new WindowsPreview()
    }
  }

  // 统一的预览接口
  async preview(file: FileInfo, options: PreviewOptions): Promise<PreviewResult> {
    const strategy = await this.selectStrategy(file, options)

    switch (strategy) {
      case 'system-native':
        return await this.previewWithSystemNative(file)

      case 'system-app':
        return await this.openWithSystemApp(file)

      case 'builtin':
        return await this.previewWithBuiltin(file, options)

      case 'unavailable':
        return this.showUnavailableMessage(file)
    }
  }

  // 选择最佳预览策略
  private async selectStrategy(
    file: FileInfo,
    options: PreviewOptions
  ): Promise<PreviewStrategy> {

    // 用户偏好
    if (options.forceBuiltin) {
      return 'builtin'
    }

    // macOS Quick Look
    if (this.platform === 'darwin' && this.macPreview) {
      if (await this.macPreview.isSupported(file.path)) {
        return 'system-native'
      }
    }

    // Windows Preview Handler
    if (this.platform === 'win32' && this.winPreview) {
      // Windows 的预览支持比较有限，优先使用内置
      if (this.fallbackRenderer.supports(file.type)) {
        return 'builtin'
      }
    }

    // 检查内置渲染器是否支持
    if (this.fallbackRenderer.supports(file.type)) {
      return 'builtin'
    }

    // 尝试系统默认应用
    if (options.allowSystemApp) {
      return 'system-app'
    }

    // 无法预览
    return 'unavailable'
  }

  // macOS 原生预览
  private async previewWithSystemNative(file: FileInfo): Promise<PreviewResult> {
    if (this.platform === 'darwin' && this.macPreview) {
      await this.macPreview.preview(file.path)
      return {
        success: true,
        method: 'system-native',
        platform: 'macOS Quick Look'
      }
    }

    throw new Error('System native preview not available')
  }

  // 系统默认应用打开
  private async openWithSystemApp(file: FileInfo): Promise<PreviewResult> {
    if (this.platform === 'darwin') {
      await shell.openPath(file.path)
    } else if (this.platform === 'win32' && this.winPreview) {
      await this.winPreview.openWithDefaultApp(file.path)
    }

    return {
      success: true,
      method: 'system-app',
      note: '已在外部应用中打开'
    }
  }

  // 内置渲染器预览
  private async previewWithBuiltin(
    file: FileInfo,
    options: PreviewOptions
  ): Promise<PreviewResult> {

    const renderer = this.fallbackRenderer.getRenderer(file.type)
    const content = await renderer.render(file, options)

    return {
      success: true,
      method: 'builtin',
      content
    }
  }

  // 无法预览时的处理
  private showUnavailableMessage(file: FileInfo): PreviewResult {
    return {
      success: false,
      method: 'unavailable',
      message: `无法预览 ${file.type} 格式的文件`,
      suggestions: [
        '使用外部应用打开',
        '下载到本地查看'
      ]
    }
  }
}
```

---

## 5. 内置渲染引擎设计

### 5.1 渲染器架构

```typescript
// 渲染器基类
abstract class FileRenderer {
  abstract supports(fileType: string): boolean
  abstract async render(file: FileInfo, options: RenderOptions): Promise<RenderedContent>
  abstract async getThumbnail(file: FileInfo, size: number): Promise<ImageData>
}

// 渲染器注册表
class RendererRegistry {
  private renderers: Map<string, FileRenderer> = new Map()

  register(fileType: string, renderer: FileRenderer) {
    this.renderers.set(fileType, renderer)
  }

  getRenderer(fileType: string): FileRenderer | null {
    return this.renderers.get(fileType) || null
  }

  supports(fileType: string): boolean {
    return this.renderers.has(fileType)
  }
}

// 内置渲染器管理
class BuiltinRenderer {
  private registry = new RendererRegistry()

  constructor() {
    // 注册各类型渲染器
    this.registry.register('pdf', new PdfRenderer())
    this.registry.register('image', new ImageRenderer())
    this.registry.register('text', new TextRenderer())
    this.registry.register('code', new CodeRenderer())
    this.registry.register('video', new VideoRenderer())
    this.registry.register('audio', new AudioRenderer())
    this.registry.register('excel', new ExcelRenderer())
    this.registry.register('word', new WordRenderer())
    this.registry.register('markdown', new MarkdownRenderer())
    this.registry.register('archive', new ArchiveRenderer())
  }

  supports(fileType: string): boolean {
    return this.registry.supports(fileType)
  }

  getRenderer(fileType: string): FileRenderer {
    const renderer = this.registry.getRenderer(fileType)
    if (!renderer) {
      throw new Error(`No renderer for ${fileType}`)
    }
    return renderer
  }
}
```

### 5.2 各类型渲染器实现

#### PDF 渲染器

```typescript
import * as pdfjs from 'pdfjs-dist'

class PdfRenderer extends FileRenderer {
  supports(fileType: string): boolean {
    return fileType === 'pdf'
  }

  async render(file: FileInfo, options: RenderOptions): Promise<RenderedContent> {
    // 使用 PDF.js
    const loadingTask = pdfjs.getDocument(file.path)
    const pdf = await loadingTask.promise

    const pages: PageData[] = []

    // 渲染指定页面范围（支持懒加载）
    const startPage = options.startPage || 1
    const endPage = options.endPage || pdf.numPages

    for (let pageNum = startPage; pageNum <= endPage; pageNum++) {
      const page = await pdf.getPage(pageNum)
      const viewport = page.getViewport({ scale: options.scale || 1.5 })

      // 创建 canvas 渲染
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')!
      canvas.width = viewport.width
      canvas.height = viewport.height

      await page.render({
        canvasContext: context,
        viewport: viewport
      }).promise

      pages.push({
        pageNumber: pageNum,
        canvas: canvas,
        width: viewport.width,
        height: viewport.height
      })
    }

    return {
      type: 'pdf',
      pages,
      totalPages: pdf.numPages,
      metadata: await pdf.getMetadata()
    }
  }

  async getThumbnail(file: FileInfo, size: number): Promise<ImageData> {
    // 渲染第一页作为缩略图
    const pdf = await pdfjs.getDocument(file.path).promise
    const page = await pdf.getPage(1)
    const scale = size / Math.max(page.view[2], page.view[3])
    const viewport = page.getViewport({ scale })

    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')!
    canvas.width = viewport.width
    canvas.height = viewport.height

    await page.render({ canvasContext: context, viewport }).promise

    return context.getImageData(0, 0, canvas.width, canvas.height)
  }

  // PDF 特有功能
  async searchText(file: FileInfo, query: string): Promise<SearchResult[]> {
    const pdf = await pdfjs.getDocument(file.path).promise
    const results: SearchResult[] = []

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const textContent = await page.getTextContent()
      const text = textContent.items.map((item: any) => item.str).join(' ')

      if (text.toLowerCase().includes(query.toLowerCase())) {
        results.push({
          page: i,
          text: text.substring(0, 200) // 预览
        })
      }
    }

    return results
  }

  async extractText(file: FileInfo): Promise<string> {
    const pdf = await pdfjs.getDocument(file.path).promise
    let fullText = ''

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const textContent = await page.getTextContent()
      const pageText = textContent.items.map((item: any) => item.str).join(' ')
      fullText += pageText + '\n\n'
    }

    return fullText
  }
}
```

#### 图片渲染器

```typescript
import sharp from 'sharp'

class ImageRenderer extends FileRenderer {
  supports(fileType: string): boolean {
    return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'].includes(fileType)
  }

  async render(file: FileInfo, options: RenderOptions): Promise<RenderedContent> {
    // 读取图片信息
    const image = sharp(file.path)
    const metadata = await image.metadata()

    // 根据选项处理图片
    let processedImage = image

    if (options.maxWidth || options.maxHeight) {
      processedImage = processedImage.resize({
        width: options.maxWidth,
        height: options.maxHeight,
        fit: 'inside'
      })
    }

    // 转换为 base64 用于显示
    const buffer = await processedImage.toBuffer()
    const base64 = buffer.toString('base64')
    const dataUrl = `data:${metadata.format};base64,${base64}`

    return {
      type: 'image',
      dataUrl,
      width: metadata.width!,
      height: metadata.height!,
      format: metadata.format!,
      exif: metadata.exif
    }
  }

  async getThumbnail(file: FileInfo, size: number): Promise<ImageData> {
    const buffer = await sharp(file.path)
      .resize(size, size, { fit: 'inside' })
      .toBuffer()

    return this.bufferToImageData(buffer)
  }

  // 图片特有功能
  async analyzeColors(file: FileInfo): Promise<ColorPalette> {
    const image = sharp(file.path)
    const { dominant } = await image.stats()

    return {
      dominant: `rgb(${dominant.r}, ${dominant.g}, ${dominant.b})`,
      palette: [] // 可以用第三方库如 node-vibrant 提取色板
    }
  }

  async extractExif(file: FileInfo): Promise<ExifData> {
    const metadata = await sharp(file.path).metadata()
    return {
      camera: metadata.exif?.Make,
      lens: metadata.exif?.LensModel,
      iso: metadata.exif?.ISOSpeedRatings,
      shutterSpeed: metadata.exif?.ExposureTime,
      aperture: metadata.exif?.FNumber,
      dateTaken: metadata.exif?.DateTimeOriginal
    }
  }
}
```

#### Excel 渲染器

```typescript
import * as XLSX from 'xlsx'

class ExcelRenderer extends FileRenderer {
  supports(fileType: string): boolean {
    return ['xlsx', 'xls', 'csv'].includes(fileType)
  }

  async render(file: FileInfo, options: RenderOptions): Promise<RenderedContent> {
    // 读取 Excel 文件
    const workbook = XLSX.readFile(file.path)

    // 渲染所有工作表
    const sheets: SheetData[] = []

    for (const sheetName of workbook.SheetNames) {
      const worksheet = workbook.Sheets[sheetName]

      // 转换为 JSON
      const data = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: ''
      }) as any[][]

      // 获取范围
      const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1')

      sheets.push({
        name: sheetName,
        data: data,
        rows: range.e.r + 1,
        cols: range.e.c + 1
      })
    }

    return {
      type: 'excel',
      sheets,
      activeSheet: options.activeSheet || 0
    }
  }

  async getThumbnail(file: FileInfo, size: number): Promise<ImageData> {
    // 渲染第一个工作表的前几行作为缩略图
    const content = await this.render(file, { startRow: 0, endRow: 5 })
    return this.renderTableToImage(content.sheets[0].data, size)
  }

  // Excel 特有功能
  async getFormulas(file: FileInfo, sheetName: string): Promise<FormulaInfo[]> {
    const workbook = XLSX.readFile(file.path)
    const worksheet = workbook.Sheets[sheetName]
    const formulas: FormulaInfo[] = []

    for (const cellAddress in worksheet) {
      if (cellAddress[0] === '!') continue
      const cell = worksheet[cellAddress]
      if (cell.f) {
        formulas.push({
          cell: cellAddress,
          formula: cell.f,
          value: cell.v
        })
      }
    }

    return formulas
  }

  async analyzeData(file: FileInfo, sheetName: string): Promise<DataAnalysis> {
    const workbook = XLSX.readFile(file.path)
    const worksheet = workbook.Sheets[sheetName]
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][]

    // 基础统计
    return {
      rows: data.length,
      cols: data[0]?.length || 0,
      numericColumns: this.detectNumericColumns(data),
      dateColumns: this.detectDateColumns(data),
      emptyCell: this.countEmptyCells(data)
    }
  }
}
```

#### 代码渲染器

```typescript
import { Monaco } from '@monaco-editor/react'
import Prism from 'prismjs'

class CodeRenderer extends FileRenderer {
  private supportedLanguages = [
    'javascript', 'typescript', 'python', 'java', 'go',
    'rust', 'c', 'cpp', 'csharp', 'php', 'ruby'
  ]

  supports(fileType: string): boolean {
    return this.supportedLanguages.includes(fileType)
  }

  async render(file: FileInfo, options: RenderOptions): Promise<RenderedContent> {
    // 读取文件内容
    const content = await fs.readFile(file.path, 'utf-8')

    // 检测语言
    const language = this.detectLanguage(file.extension)

    // 语法高亮
    const highlighted = Prism.highlight(
      content,
      Prism.languages[language],
      language
    )

    return {
      type: 'code',
      content: content,
      highlighted: highlighted,
      language: language,
      lines: content.split('\n').length
    }
  }

  async getThumbnail(file: FileInfo, size: number): Promise<ImageData> {
    // 渲染前几行代码作为缩略图
    const content = await this.render(file, { maxLines: 10 })
    return this.renderCodeToImage(content.highlighted, size)
  }

  private detectLanguage(extension: string): string {
    const map: Record<string, string> = {
      'js': 'javascript',
      'ts': 'typescript',
      'py': 'python',
      'java': 'java',
      'go': 'go',
      'rs': 'rust',
      'c': 'c',
      'cpp': 'cpp',
      'cs': 'csharp',
      'php': 'php',
      'rb': 'ruby'
    }
    return map[extension] || 'text'
  }

  // 代码特有功能
  async analyzeCode(file: FileInfo): Promise<CodeAnalysis> {
    const content = await fs.readFile(file.path, 'utf-8')

    return {
      lines: content.split('\n').length,
      characters: content.length,
      codeLines: this.countCodeLines(content),
      commentLines: this.countCommentLines(content),
      blankLines: this.countBlankLines(content)
    }
  }
}
```

#### 视频/音频渲染器

```typescript
class VideoRenderer extends FileRenderer {
  supports(fileType: string): boolean {
    return ['mp4', 'webm', 'ogg', 'mov', 'avi'].includes(fileType)
  }

  async render(file: FileInfo, options: RenderOptions): Promise<RenderedContent> {
    // HTML5 Video 标签支持的格式可以直接播放
    const supportedByBrowser = ['mp4', 'webm', 'ogg'].includes(file.extension)

    if (supportedByBrowser) {
      return {
        type: 'video',
        method: 'html5',
        src: file.path,
        metadata: await this.getMetadata(file.path)
      }
    } else {
      // 需要转码的格式，使用 ffmpeg 转换
      const convertedPath = await this.convertToMp4(file.path)
      return {
        type: 'video',
        method: 'converted',
        src: convertedPath,
        metadata: await this.getMetadata(file.path)
      }
    }
  }

  async getThumbnail(file: FileInfo, size: number): Promise<ImageData> {
    // 使用 ffmpeg 提取视频帧作为缩略图
    const thumbnailPath = await this.extractFrame(file.path, '00:00:01')
    return this.loadImageData(thumbnailPath, size)
  }

  private async getMetadata(filePath: string): Promise<VideoMetadata> {
    // 使用 ffprobe 获取视频信息
    const command = `ffprobe -v quiet -print_format json -show_format -show_streams "${filePath}"`
    const { stdout } = await execAsync(command)
    const info = JSON.parse(stdout)

    return {
      duration: parseFloat(info.format.duration),
      width: info.streams[0].width,
      height: info.streams[0].height,
      fps: eval(info.streams[0].r_frame_rate), // "30/1" -> 30
      codec: info.streams[0].codec_name,
      bitrate: parseInt(info.format.bit_rate)
    }
  }

  private async extractFrame(videoPath: string, timestamp: string): Promise<string> {
    const outputPath = `${tmpdir()}/thumbnail_${Date.now()}.jpg`
    const command = `ffmpeg -ss ${timestamp} -i "${videoPath}" -vframes 1 "${outputPath}"`
    await execAsync(command)
    return outputPath
  }

  private async convertToMp4(videoPath: string): Promise<string> {
    const outputPath = `${tmpdir()}/converted_${Date.now()}.mp4`
    const command = `ffmpeg -i "${videoPath}" -c:v libx264 -c:a aac "${outputPath}"`
    await execAsync(command)
    return outputPath
  }
}

class AudioRenderer extends FileRenderer {
  supports(fileType: string): boolean {
    return ['mp3', 'wav', 'ogg', 'aac', 'm4a'].includes(fileType)
  }

  async render(file: FileInfo, options: RenderOptions): Promise<RenderedContent> {
    return {
      type: 'audio',
      src: file.path,
      metadata: await this.getMetadata(file.path),
      waveform: options.showWaveform ? await this.generateWaveform(file.path) : null
    }
  }

  async getThumbnail(file: FileInfo, size: number): Promise<ImageData> {
    // 音频缩略图：显示波形或封面
    if (await this.hasEmbeddedCover(file.path)) {
      return this.extractCover(file.path, size)
    } else {
      return this.generateWaveformThumbnail(file.path, size)
    }
  }

  private async getMetadata(filePath: string): Promise<AudioMetadata> {
    const command = `ffprobe -v quiet -print_format json -show_format "${filePath}"`
    const { stdout } = await execAsync(command)
    const info = JSON.parse(stdout)

    return {
      duration: parseFloat(info.format.duration),
      bitrate: parseInt(info.format.bit_rate),
      sampleRate: info.streams[0].sample_rate,
      channels: info.streams[0].channels,
      title: info.format.tags?.title,
      artist: info.format.tags?.artist,
      album: info.format.tags?.album
    }
  }

  private async generateWaveform(filePath: string): Promise<number[]> {
    // 生成音频波形数据
    // 可以使用 wavefile 或 audiowaveform 库
    return []
  }
}
```

---

## 6. 预览设置与用户偏好

### 6.1 预览设置界面

```
┌─────────────────────────────────────────────────────────────┐
│  ⚙️ 预览设置                                         [X]     │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  预览引擎选择:                                               │
│  ◉ 自动选择（推荐）                                         │
│  ○ 优先使用系统原生预览（macOS Quick Look）                 │
│  ○ 优先使用内置预览                                         │
│  ○ 始终使用外部应用打开                                     │
│                                                              │
│  ────────────────────────────────────────────────────────  │
│                                                              │
│  PDF 预览:                                                   │
│  ☑️ 启用 PDF.js 渲染                                        │
│  默认缩放: [适应页面 ▼]                                     │
│  最大缓存页数: [50       ]                                  │
│                                                              │
│  ────────────────────────────────────────────────────────  │
│                                                              │
│  图片预览:                                                   │
│  ☑️ 自动旋转（根据 EXIF）                                   │
│  ☑️ 显示 EXIF 信息                                          │
│  最大预览尺寸: [2048px   ]                                  │
│                                                              │
│  ────────────────────────────────────────────────────────  │
│                                                              │
│  代码预览:                                                   │
│  ☑️ 语法高亮                                                │
│  ☑️ 显示行号                                                │
│  主题: [VS Code Dark ▼]                                     │
│  字体大小: [14px     ]                                      │
│                                                              │
│  ────────────────────────────────────────────────────────  │
│                                                              │
│  性能:                                                       │
│  ☑️ 生成缩略图缓存                                          │
│  缓存大小限制: [500 MB   ]                                  │
│  [清理缓存]                                                 │
│                                                              │
│  ────────────────────────────────────────────────────────  │
│                                                              │
│                            [重置默认] [取消] [保存]         │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 6.2 用户偏好配置

```typescript
interface PreviewPreferences {
  // 全局设置
  global: {
    defaultStrategy: 'auto' | 'system-native' | 'builtin' | 'external'
    enableThumbnailCache: boolean
    cacheSize: number // MB
    maxMemoryUsage: number // MB
  }

  // PDF 设置
  pdf: {
    enablePdfJs: boolean
    defaultZoom: 'fit-page' | 'fit-width' | number
    maxCachedPages: number
    enableTextSelection: boolean
    enableSearch: boolean
  }

  // 图片设置
  image: {
    autoRotate: boolean
    showExif: boolean
    maxPreviewSize: number // 像素
    defaultZoom: 'fit-screen' | 'actual-size' | number
  }

  // 视频设置
  video: {
    autoPlay: boolean
    defaultVolume: number // 0-100
    showControls: boolean
    defaultQuality: 'auto' | '1080p' | '720p' | '480p'
  }

  // 代码设置
  code: {
    enableSyntaxHighlight: boolean
    showLineNumbers: boolean
    theme: string
    fontSize: number
    tabSize: number
  }

  // Excel 设置
  excel: {
    maxDisplayRows: number
    maxDisplayCols: number
    showFormulas: boolean
    freezeFirstRow: boolean
  }
}

// 偏好设置管理器
class PreferencesManager {
  private preferences: PreviewPreferences
  private configPath: string

  constructor() {
    this.configPath = path.join(app.getPath('userData'), 'preview-preferences.json')
    this.preferences = this.load()
  }

  load(): PreviewPreferences {
    try {
      const data = fs.readFileSync(this.configPath, 'utf-8')
      return JSON.parse(data)
    } catch {
      return this.getDefaultPreferences()
    }
  }

  save(): void {
    fs.writeFileSync(
      this.configPath,
      JSON.stringify(this.preferences, null, 2)
    )
  }

  get(): PreviewPreferences {
    return this.preferences
  }

  set(prefs: Partial<PreviewPreferences>): void {
    this.preferences = { ...this.preferences, ...prefs }
    this.save()
  }

  reset(): void {
    this.preferences = this.getDefaultPreferences()
    this.save()
  }

  private getDefaultPreferences(): PreviewPreferences {
    return {
      global: {
        defaultStrategy: 'auto',
        enableThumbnailCache: true,
        cacheSize: 500,
        maxMemoryUsage: 1024
      },
      pdf: {
        enablePdfJs: true,
        defaultZoom: 'fit-page',
        maxCachedPages: 50,
        enableTextSelection: true,
        enableSearch: true
      },
      image: {
        autoRotate: true,
        showExif: true,
        maxPreviewSize: 2048,
        defaultZoom: 'fit-screen'
      },
      video: {
        autoPlay: false,
        defaultVolume: 75,
        showControls: true,
        defaultQuality: 'auto'
      },
      code: {
        enableSyntaxHighlight: true,
        showLineNumbers: true,
        theme: 'vs-dark',
        fontSize: 14,
        tabSize: 2
      },
      excel: {
        maxDisplayRows: 1000,
        maxDisplayCols: 50,
        showFormulas: false,
        freezeFirstRow: true
      }
    }
  }
}
```

---

## 7. 性能优化

### 7.1 懒加载与虚拟滚动

```typescript
// PDF 懒加载示例
class LazyPdfRenderer {
  private loadedPages: Set<number> = new Set()
  private renderQueue: number[] = []

  async renderVisiblePages(
    pdf: PDFDocument,
    viewport: Viewport
  ): Promise<void> {
    // 计算可见页面
    const visiblePages = this.getVisiblePages(pdf, viewport)

    // 优先渲染可见页面
    for (const pageNum of visiblePages) {
      if (!this.loadedPages.has(pageNum)) {
        await this.renderPage(pdf, pageNum)
        this.loadedPages.add(pageNum)
      }
    }

    // 预加载相邻页面
    const preloadPages = this.getPreloadPages(visiblePages)
    this.renderQueue.push(...preloadPages)
    this.processQueue(pdf)
  }

  private getVisiblePages(pdf: PDFDocument, viewport: Viewport): number[] {
    // 根据滚动位置计算可见页面
    const pageHeight = 1000 // 假设固定高度
    const startPage = Math.floor(viewport.scrollTop / pageHeight) + 1
    const endPage = Math.ceil(viewport.scrollBottom / pageHeight) + 1

    return Array.from(
      { length: endPage - startPage + 1 },
      (_, i) => startPage + i
    ).filter(page => page >= 1 && page <= pdf.numPages)
  }

  private getPreloadPages(visiblePages: number[]): number[] {
    // 预加载前后各 2 页
    const preload: number[] = []
    const first = visiblePages[0]
    const last = visiblePages[visiblePages.length - 1]

    if (first > 1) {
      preload.push(first - 1, first - 2)
    }
    preload.push(last + 1, last + 2)

    return preload.filter(p => p >= 1 && !this.loadedPages.has(p))
  }

  private async processQueue(pdf: PDFDocument): Promise<void> {
    while (this.renderQueue.length > 0) {
      const pageNum = this.renderQueue.shift()!
      if (!this.loadedPages.has(pageNum)) {
        await this.renderPage(pdf, pageNum)
        this.loadedPages.add(pageNum)
      }
    }
  }
}
```

### 7.2 缩略图缓存

```typescript
import crypto from 'crypto'

class ThumbnailCache {
  private cacheDir: string
  private maxSize: number // MB
  private cache: Map<string, CachedThumbnail> = new Map()

  constructor(cacheDir: string, maxSize: number = 500) {
    this.cacheDir = cacheDir
    this.maxSize = maxSize * 1024 * 1024 // 转换为字节

    this.loadCache()
  }

  // 生成缓存 key
  private getCacheKey(filePath: string, size: number): string {
    const stat = fs.statSync(filePath)
    const input = `${filePath}:${stat.mtime.getTime()}:${size}`
    return crypto.createHash('md5').update(input).digest('hex')
  }

  // 获取缓存缩略图
  async get(filePath: string, size: number): Promise<ImageData | null> {
    const key = this.getCacheKey(filePath, size)
    const cachePath = path.join(this.cacheDir, `${key}.png`)

    if (fs.existsSync(cachePath)) {
      return this.loadImageData(cachePath)
    }

    return null
  }

  // 保存缩略图到缓存
  async set(filePath: string, size: number, imageData: ImageData): Promise<void> {
    const key = this.getCacheKey(filePath, size)
    const cachePath = path.join(this.cacheDir, `${key}.png`)

    await this.saveImageData(imageData, cachePath)

    this.cache.set(key, {
      path: cachePath,
      size: this.getFileSize(cachePath),
      createdAt: Date.now()
    })

    // 检查缓存大小
    await this.enforceLimit()
  }

  // 清理超出限制的缓存
  private async enforceLimit(): Promise<void> {
    const totalSize = Array.from(this.cache.values())
      .reduce((sum, item) => sum + item.size, 0)

    if (totalSize > this.maxSize) {
      // 按创建时间排序，删除最旧的
      const sorted = Array.from(this.cache.entries())
        .sort((a, b) => a[1].createdAt - b[1].createdAt)

      let removedSize = 0
      for (const [key, item] of sorted) {
        if (totalSize - removedSize <= this.maxSize * 0.8) {
          break
        }

        fs.unlinkSync(item.path)
        this.cache.delete(key)
        removedSize += item.size
      }
    }
  }

  // 清空缓存
  async clear(): Promise<void> {
    for (const item of this.cache.values()) {
      fs.unlinkSync(item.path)
    }
    this.cache.clear()
  }

  // 获取缓存统计信息
  getStats(): CacheStats {
    const items = Array.from(this.cache.values())
    const totalSize = items.reduce((sum, item) => sum + item.size, 0)

    return {
      count: items.length,
      size: totalSize,
      sizeFormatted: this.formatSize(totalSize),
      maxSize: this.maxSize,
      usage: totalSize / this.maxSize * 100
    }
  }
}
```

### 7.3 内存管理

```typescript
class MemoryManager {
  private maxMemory: number // 最大内存使用（字节）
  private currentUsage: number = 0
  private allocations: Map<string, MemoryAllocation> = new Map()

  constructor(maxMemoryMB: number = 1024) {
    this.maxMemory = maxMemoryMB * 1024 * 1024
  }

  // 分配内存
  async allocate(id: string, size: number): Promise<boolean> {
    if (this.currentUsage + size > this.maxMemory) {
      // 尝试释放一些内存
      await this.freeOldest(size)

      if (this.currentUsage + size > this.maxMemory) {
        return false // 内存不足
      }
    }

    this.allocations.set(id, {
      size,
      allocatedAt: Date.now(),
      lastAccessed: Date.now()
    })

    this.currentUsage += size
    return true
  }

  // 释放内存
  free(id: string): void {
    const allocation = this.allocations.get(id)
    if (allocation) {
      this.currentUsage -= allocation.size
      this.allocations.delete(id)
    }
  }

  // 更新访问时间
  touch(id: string): void {
    const allocation = this.allocations.get(id)
    if (allocation) {
      allocation.lastAccessed = Date.now()
    }
  }

  // 释放最旧的分配
  private async freeOldest(requiredSize: number): Promise<void> {
    const sorted = Array.from(this.allocations.entries())
      .sort((a, b) => a[1].lastAccessed - b[1].lastAccessed)

    let freedSize = 0
    for (const [id, allocation] of sorted) {
      if (freedSize >= requiredSize) {
        break
      }

      this.free(id)
      freedSize += allocation.size
    }
  }

  // 获取内存统计
  getStats(): MemoryStats {
    return {
      currentUsage: this.currentUsage,
      maxMemory: this.maxMemory,
      allocations: this.allocations.size,
      usage: this.currentUsage / this.maxMemory * 100
    }
  }
}
```

---

## 8. 开发优先级

### 8.1 MVP 阶段（Week 1）

```
Day 1-2: 核心架构
  ✅ FilePreviewManager 框架
  ✅ 跨平台策略选择
  ✅ 预览窗口基础 UI

Day 3-4: 系统集成
  ✅ macOS Quick Look 集成
  ✅ Windows 预览集成
  ✅ 系统应用打开

Day 5-7: 内置渲染器（高优先级）
  ✅ PDF 渲染器（PDF.js）
  ✅ 图片渲染器
  ✅ 文本/代码渲染器
```

### 8.2 V1.1 阶段（Week 2）

```
Day 1-3: 扩展渲染器
  ✅ Excel 渲染器
  ✅ 视频/音频渲染器
  ✅ 压缩包浏览器

Day 4-5: 性能优化
  ✅ 懒加载
  ✅ 缩略图缓存
  ✅ 内存管理

Day 6-7: 用户体验
  ✅ 预览设置界面
  ✅ 快捷键支持
  ✅ 批量浏览（上一张/下一张）
```

### 8.3 V2.0 阶段（后续）

```
✅ Word 渲染器
✅ PPT 渲染器
✅ Markdown 实时渲染
✅ 更多格式支持
✅ 高级功能（注释/标记）
```

---

## 9. 成功指标

```
性能指标:
  ✅ 小文件预览响应时间 < 1 秒
  ✅ 大文件首屏加载 < 3 秒
  ✅ 内存占用 < 500MB（单个预览）
  ✅ 缓存命中率 > 60%

用户体验指标:
  ✅ 预览成功率 > 95%
  ✅ 用户使用系统原生预览比例 > 50%（macOS）
  ✅ 用户使用内置预览比例 > 80%（Windows）
  ✅ 预览满意度 > 4.5/5

功能覆盖:
  ✅ 支持 20+ 种文件格式
  ✅ 每种格式至少 2 种预览策略
  ✅ 降级方案覆盖率 100%
```

---

**文件预览 = 用户信任的基础**

**通过智能策略选择 + 系统应用集成 + 内置渲染引擎，我们能够：**
- ✅ 提供快速、流畅的预览体验
- ✅ 充分利用系统原生能力
- ✅ 保证所有文件都能预览
- ✅ 让用户始终知道 AI 在处理什么

---

**© 2025 我的 AI 公司团队**
