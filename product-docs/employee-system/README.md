# 员工系统设计文档

> **版本**: v3.0 Final - Multi-Agent Architecture
> **更新时间**: 2025-10-01 09:36
> **状态**: ✅ 设计完成
> **核心特性**: Multi-Agent + 可插拔员工 + CLI Based + MCP + Electron 预装 + 智能容错

---

## 📚 文档概览

本目录包含"我的 AI 公司"员工系统的完整设计方案，这是一个**全新的、精简的、实用的**架构设计。

---

## 🎯 核心变更（v2.0 → v3.0）

### ❌ 取消的内容

1. **取消海量 Prompt 模板库**
   - 之前：为 47 个工具维护详细 Prompt
   - 现在：使用 Claude CLI + MCP (context7) 自动获取文档
   - 理由：CLI 自带工具文档，无需我们维护

2. **取消手动工具安装**
   - 之前：用户需要手动 npm install
   - 现在：核心工具预装到 Electron，可选工具按需下载
   - 理由：提升用户体验，避免网络问题

3. **取消硬编码员工**
   - 之前：员工逻辑写死在代码里
   - 现在：员工是 JSON 配置，可插拔
   - 理由：易于扩展，用户可自定义员工

### ✅ v3.0 Final 核心特性

1. **Multi-Agent 架构**
   - 每个员工独立 CLI 进程
   - 完整可见性（评分 4.65/5）
   - 真正可插拔、易调试

2. **员工 JSON 配置规范**
   - 一个 JSON 文件定义一个员工
   - 包含：角色、能力、工具依赖、CLI 配置
   - 支持可插拔安装/卸载

3. **智能容错机制**
   - 事事有响应，永不静默失败
   - 自动重试 + Linda 智能决策
   - 完整的错误分类和处理流程

4. **Electron 预装策略**
   - 核心工具（~9MB）预装到应用
   - 90% 功能离线可用
   - 可选工具按需下载

5. **MCP 集成**
   - 使用 context7 等 MCP 服务
   - Claude CLI 自动获取工具文档
   - 文档永远最新

---

## 📂 文档列表

### 1. [SIMPLIFIED-ARCHITECTURE.md](./SIMPLIFIED-ARCHITECTURE.md) ⭐ **必读**
**最重要的文档**，包含：
- Multi-Agent 架构决策
- 完整架构图
- 核心流程说明
- 代码示例
- 开发时间估算

### 2. [subagent-vs-multi-agent-comparison.md](./subagent-vs-multi-agent-comparison.md) ⭐ **架构决策**
**Multi-Agent vs SubAgent 详细对比**，包含：
- 两种模式对比分析
- 7 个维度评分（4.65/5 vs 2.65/5）
- 决策理由和推荐
- 实现复杂度对比

### 3. [error-handling-and-resilience.md](./error-handling-and-resilience.md) ⭐ **容错机制**
**错误处理与容错设计**，包含：
- 错误分类和处理流程
- Linda 智能决策机制
- 自动重试策略
- 用户决策 UI
- "事事有响应"保证

### 4. [claude-cli-capabilities.md](./claude-cli-capabilities.md)
**Claude CLI 深度解析**，包含：
- 所有参数详解
- 工具权限控制
- MCP 服务配置
- 实际应用场景

### 5. [employee-config-spec.md](./employee-config-spec.md)
**员工配置规范**，包含：
- JSON 配置结构
- 目录组织方式
- 依赖管理策略
- 安全和隔离机制

### 6. [employee-manager-arch.md](./employee-manager-arch.md)
**员工管理器架构**，包含：
- EmployeeManager 核心类
- ConfigLoader、Installer、Executor 等模块
- 数据库设计
- IPC 通信接口

### 7. [electron-bundling-strategy.md](./electron-bundling-strategy.md)
**Electron 预装策略**，包含：
- 预装包清单（14 个，~9MB）
- 按需下载策略
- electron-builder 配置
- ToolLoader 实现

---

## 🚀 快速开始

### 对于产品经理

阅读顺序：
1. [SIMPLIFIED-ARCHITECTURE.md](./SIMPLIFIED-ARCHITECTURE.md) - 了解整体架构
2. [employee-config-spec.md](./employee-config-spec.md) - 了解员工如何定义

### 对于开发工程师

阅读顺序：
1. [SIMPLIFIED-ARCHITECTURE.md](./SIMPLIFIED-ARCHITECTURE.md) - 了解整体架构
2. [subagent-vs-multi-agent-comparison.md](./subagent-vs-multi-agent-comparison.md) - 理解架构决策
3. [error-handling-and-resilience.md](./error-handling-and-resilience.md) - 理解容错机制
4. [employee-manager-arch.md](./employee-manager-arch.md) - 了解核心代码
5. [electron-bundling-strategy.md](./electron-bundling-strategy.md) - 了解打包策略

---

## 💡 关键设计决策

### 1. 为什么不需要 Prompt 模板库？

**之前的方案**:
```
维护 47 个工具的 Prompt 模板
每个工具 1-3 个场景
总共 100+ 个 Prompt
需要持续更新维护
```

**现在的方案**:
```
Claude CLI + MCP (context7)
CLI 执行时自动获取工具文档
文档由工具官方维护，永远最新
我们只需传递工具名称
```

**示例**:
```typescript
// 之前：需要维护详细 Prompt
const prompt = `
你是小文，使用 pdf-parse 工具。

## 工具说明
pdf-parse 是一个 PDF 解析库...
【省略 500 字工具文档】

## 使用方法
const pdf = require('pdf-parse')
...
`

// 现在：只需指定工具
const args = [
  '--mcp-config', '.mcp',  // MCP 自动提供文档
  '--allowed-tools', 'Read,Write,Bash',
  userPrompt
]
```

### 2. 为什么要预装工具？

**用户痛点**:
- 网络问题导致安装失败
- 首次使用需要等待安装
- 不知道要安装哪些包

**解决方案**:
- 核心工具（14 个，~9MB）预装
- 90% 功能立即可用
- 应用体积仅增加 10MB

**对比**:
| 方案 | 应用体积 | 离线可用 | 首次体验 |
|-----|---------|---------|---------|
| 全部按需 | 150MB | 0% | ❌ 需要下载 |
| 全部预装 | 400MB | 100% | ❌ 体积太大 |
| **核心预装** | **160MB** | **90%** | **✅ 完美** |

### 3. 为什么员工要用 JSON 配置？

**可插拔架构的优势**:
- ✅ 用户可以自定义员工
- ✅ 第三方可以发布员工包
- ✅ 员工可以独立更新
- ✅ 易于扩展和测试

**示例**:
```json
// employees/wendy/employee.json
{
  "id": "wendy",
  "name": "小文",
  "role": "文档专员",
  "dependencies": {
    "required": ["pdf-parse", "mammoth", "xlsx"]
  }
}
```

安装员工：
```bash
# 方式1：从本地安装
employeeManager.installEmployee('./employees/wendy')

# 方式2：从市场安装
employeeManager.installFromMarket('wendy')

# 方式3：从 URL 安装
employeeManager.installFromURL('https://example.com/wendy.json')
```

---

## 📊 架构对比

### v2.0（CLI Based）

```
✅ 使用 CLI 工具
✅ 不封装 LLM API
❌ 需要维护 Prompt 模板
❌ 用户手动安装工具
❌ 员工硬编码
```

### v3.0（CLI + MCP + 可插拔）⭐ 当前版本

```
✅ 使用 CLI 工具
✅ 不封装 LLM API
✅ 使用 MCP 获取文档（无需 Prompt）
✅ 核心工具预装
✅ 员工可插拔（JSON 配置）
✅ 离线可用
```

---

## 🎯 开发优先级

### P0（必须实现）- Week 1-2

1. **EmployeeManager**
   - 加载/安装/卸载员工
   - 依赖管理
   - 健康检查

2. **CLIExecutor**
   - 执行 claude CLI
   - 参数构建
   - 结果解析

3. **基础 UI**
   - 工作群聊天界面
   - 员工列表

### P1（核心功能）- Week 3-4

1. **Linda 调度引擎**
   - 需求分析
   - 员工匹配
   - 任务分配

2. **文件系统管理**
   - 工作群 = 文件夹
   - 文件监听
   - 双向同步

3. **预装工具集成**
   - ToolLoader
   - 按需下载

### P2（优化增强）- Week 5

1. **员工市场**
2. **任务进度可视化**
3. **性能优化**
4. **错误处理**

---

## 🔗 相关文档

### PRD 文档
- [PRD-01: 产品核心定位](../PRD-01-产品核心定位.md)
- [PRD-02: Linda 秘书 Agent 设计](../PRD-02-Linda秘书Agent设计.md)
- [PRD-03: AI 员工体系设计](../PRD-03-AI员工体系设计.md)

### 技术文档
- [TDD-01: 技术架构设计](../TDD-01-技术架构设计.md)

### ~~已废弃~~
- ~~cli-tools-config/~~ - Prompt 模板库（v3.0 已取消）

---

## ✅ 设计完成度

- ✅ 员工 JSON 配置规范
- ✅ 员工管理器架构
- ✅ Electron 预装策略
- ✅ 完整架构图和流程
- ✅ 代码示例和最佳实践
- ✅ 数据库设计
- ✅ IPC 接口定义

**状态**: ✅ 设计完成，可以开始编码

---

## 🎉 总结

### 核心创新

1. **员工即配置** - JSON 定义，可插拔
2. **MCP 替代 Prompt** - 无需维护工具文档
3. **核心预装** - 离线可用，用户体验好
4. **CLI Based** - 开发效率高，维护成本低

### 开发效率

- **v1.0**: 7 周（完全自己实现）
- **v2.0**: 5 周（使用 CLI）
- **v3.0**: 4-5 周（CLI + MCP + 预装）

### 代码量估算

- **总代码**: ~15,000 行
- **TypeScript**: ~10,000 行（Electron 主进程 + 前端）
- **React 组件**: ~3,000 行
- **数据库/配置**: ~2,000 行

---

**创建时间**: 2025-09-30
**最后更新**: 2025-09-30 19:40
**状态**: ✅ 完成
**下一步**: 开始编码实现