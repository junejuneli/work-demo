# Linda文秘助手 - 实现指南

## 🎯 你要搭建什么

一个能够**处理任何文件并且都做得很好**的AI文秘助手(Linda)。

## 🏗️ 架构原理

```
用户请求: "帮我总结这个PDF"
         ↓
    Linda分析 (Claude CLI)
    - 理解需求: 需要总结PDF
    - 文件类型: PDF文档
    - 匹配员工: 小文(文档处理专员)
         ↓
    创建工作群(文件夹)
         ↓
    小文开始工作 (独立Claude CLI进程)
    - 使用Read工具读取PDF
    - 提取关键信息
    - 生成Markdown摘要
    - 保存到"处理结果"文件夹
         ↓
    Linda汇总结果
    - 检查质量
    - 生成工作总结
    - 反馈给用户
```

### 为什么能处理"任何文件"?

通过**FileCoordinator + 专业Agent体系**:

| 文件类型 | 负责的Agent | 能做什么 |
|---------|------------|---------|
| PDF/Word/Excel | 小文(DocAgent) | 总结、转换、提取、分析 |
| 图片 | 小图(ImageAgent) | OCR、压缩、格式转换、去重 |
| 压缩包 | ArchiveAgent | 解压、浏览、提取 |
| 音视频 | MediaAgent | 转码、剪辑、提取音频 |
| 代码 | 小码(CodeAgent) | 格式化、审查、生成文档 |

**关键**: Linda会自动识别文件类型,并调度合适的Agent处理!

## 📦 已实现的核心代码

我已经为你创建了以下文件:

### 1. `src/main/employee/EmployeeManager.ts`
**员工管理器** - 负责:
- 加载员工配置(JSON)
- 执行员工任务(独立Claude CLI进程)
- 健康检查

```typescript
// 使用示例
const manager = new EmployeeManager('./employees')
await manager.loadAllEmployees()

// 让小文处理任务
const result = await manager.executeTask('wendy', {
  id: 'task-1',
  name: '总结PDF',
  description: '提取PDF的核心内容并总结',
  type: '文档处理',
  workDir: '/path/to/workgroup'
})
```

### 2. `src/main/linda/LindaEngine.ts`
**Linda调度引擎** - 负责:
- 分析用户需求(调用Claude CLI)
- 拆解任务
- 创建工作群
- 调度员工执行
- 汇总结果

```typescript
// 使用示例
const linda = new LindaEngine(employeeManager, '~/Documents/我的AI公司')

const workGroup = await linda.processRequest({
  text: '帮我分析这个Excel表格',
  files: [{ name: 'data.xlsx', path: '/path/to/data.xlsx', ... }]
})
```

### 3. `employees/wendy/employee.json`
**员工配置示例** - 小文的配置:
- 人设(systemPrompt)
- 允许的工具
- 依赖的npm包
- MCP配置

## 🚀 下一步行动

### Phase 1: 完善员工配置 (1-2天)

创建其他核心员工的配置:

```bash
employees/
├── wendy/          # ✅ 已创建 - 文档处理
│   └── employee.json
├── data/           # ⏳ 待创建 - 数据分析
│   └── employee.json
├── image/          # ⏳ 待创建 - 图片处理
│   └── employee.json
├── code/           # ⏳ 待创建 - 代码处理
│   └── employee.json
└── pen/            # ⏳ 待创建 - 文案创作
    └── employee.json
```

**模板** (复制小文的配置并修改):
```json
{
  "id": "data",
  "name": "小数",
  "role": "数据分析师",
  "avatar": "📊",
  "systemPrompt": "你是小数,擅长Excel/CSV数据分析...",
  "allowedTools": ["Read", "Write", "Bash(python:*)"],
  "dependencies": {
    "npm": ["xlsx", "csv-parse", "pandas"]
  }
}
```

### Phase 2: 集成到Electron主进程 (2-3天)

在`src/main/index.ts`中集成Linda:

```typescript
import { EmployeeManager } from './employee/EmployeeManager'
import { LindaEngine } from './linda/LindaEngine'

// 初始化
const employeeManager = new EmployeeManager(employeesPath)
const linda = new LindaEngine(employeeManager, workGroupsPath)

// 监听IPC请求
ipcMain.handle('linda:process-request', async (event, request) => {
  const workGroup = await linda.processRequest(request)
  return workGroup
})
```

### Phase 3: UI界面 (3-5天)

创建React组件:

```typescript
// src/renderer/components/ChatInput.tsx
function ChatInput() {
  const handleSubmit = async (text, files) => {
    // 调用IPC
    const workGroup = await window.electron.ipcRenderer.invoke(
      'linda:process-request',
      { text, files }
    )

    // 显示工作群
    showWorkGroup(workGroup)
  }

  return <form onSubmit={handleSubmit}>...</form>
}
```

### Phase 4: 文件处理增强 (根据需求)

按照`PRD-08-文件处理系统设计.md`,逐步实现:

1. **MVP阶段** (必须):
   - DocAgent: PDF/Excel/Word基础处理
   - ImageAgent: 压缩、格式转换、OCR
   - ArchiveAgent: ZIP解压缩

2. **V1.1阶段** (重要):
   - 图片批量处理、去重
   - Word/PPT支持
   - 高级Excel功能

## 🔑 关键要点

### 1. 不需要使用SDK

你的架构基于**Claude CLI**,不是SDK:

```bash
# ❌ 错误的理解
npm install @anthropic-ai/sdk

# ✅ 正确的方式
# 直接调用已安装的claude命令
claude --print "任务描述"
```

### 2. Multi-Agent模式

每个员工都是**独立的CLI进程**:

```typescript
// Linda分析需求 - 独立进程1
await execa('claude', ['--print', ...lindaArgs])

// 小文处理文档 - 独立进程2
await execa('claude', ['--print', ...wendyArgs])

// 小笔写报告 - 独立进程3
await execa('claude', ['--print', ...penArgs])
```

好处:
- ✅ 完整可见性(用户看到每个员工的完整对话)
- ✅ 真正隔离(每个员工独立配置、独立权限)
- ✅ 易于调试(每个进程独立日志)

### 3. 工作群=文件夹

```
~/Documents/我的AI公司/
└── Q1销售数据分析_abc123/        # 工作群
    ├── 原始文件/
    │   └── sales.xlsx              # 用户上传的文件
    ├── 处理结果/
    │   ├── analysis.json           # 小数生成的分析
    │   ├── report.md               # 小笔生成的报告
    │   └── chart.png               # 生成的图表
    └── SUMMARY.md                  # Linda的工作总结
```

用户可以直接在OS中查看所有文件!

## 📚 参考文档

你的项目已经有完整的设计文档:

1. **PRD-02-Linda秘书Agent设计.md** - Linda的5大核心能力
2. **PRD-08-文件处理系统设计.md** - 文件处理体系(10种格式)
3. **TDD-01-技术架构设计.md** - Multi-Agent架构详解

## 🎓 学习路径

### 如果你是前端开发者:
1. 先看懂`LindaEngine.ts`的工作流程
2. 理解`processRequest()`方法
3. 创建React UI组件调用Linda

### 如果你是后端开发者:
1. 先看懂`EmployeeManager.ts`
2. 理解`executeTask()`方法
3. 创建更多员工配置

### 如果你对AI不太了解:
1. 理解Prompt的作用(就是给AI的"工作指令")
2. 理解SystemPrompt(员工的"人设")
3. 看`employee.json`里的`systemPrompt`字段

## 💡 快速测试

运行示例代码:

```bash
# 1. 安装依赖
pnpm install

# 2. 确保claude已安装
claude --version

# 3. 运行示例(需要先修改文件路径)
npx tsx src/main/example-usage.ts
```

## ❓ 常见问题

### Q: 为什么不直接用SDK?
A: 因为CLI已经帮你做好了所有底层工作(LLM调用、MCP管理、工具执行),你只需要专注于业务逻辑。

### Q: 如何添加新员工?
A: 只需在`employees/`下创建新文件夹和`employee.json`配置文件,EmployeeManager会自动加载。

### Q: 如何处理大文件?
A: 参考`PRD-08`的大文件处理策略(流式处理、分块读取、询问用户)。

### Q: 如何提高处理质量?
A: 优化员工的`systemPrompt`,明确工作要求和输出规范。

## 🎉 总结

你已经有了:
- ✅ 完整的架构设计(Multi-Agent模式)
- ✅ 核心代码实现(EmployeeManager + LindaEngine)
- ✅ 示例员工配置(小文)
- ✅ 文件处理体系设计(10种格式支持)

下一步只需要:
1. 完善员工配置
2. 集成到Electron
3. 创建UI界面
4. 测试和优化

**预计4-5周完成MVP!** 🚀

---

有问题可以参考项目文档,或者询问我具体的实现细节。
