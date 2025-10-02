# 🏢 我的 AI 公司 - 产品文档

> **让每个职场人都拥有自己的 AI 团队**

> **架构版本**: v3.0 Final - Multi-Agent Architecture
> **最后更新**: 2025-10-01 22:35
> **文档状态**: ✅ MVP 方案完成，可开始开发

---

## 📋 文档体系总览

本项目采用 **Multi-Agent + CLI Based + MCP + 可插拔员工** 架构，核心理念是让用户"当老板"，通过秘书 Linda 智能调度多个 AI 员工完成工作。

### 文档分类

```
product-docs/
├── README.md                    # 本文件 - 导航中心
│
├── 📘 PRD (产品需求文档)
│   ├── PRD-01-产品核心定位.md        ⭐ 产品愿景和定位
│   ├── PRD-02-Linda秘书Agent设计.md  ⭐ Linda 的角色和能力
│   ├── PRD-03-AI员工体系设计.md      ⭐ 5 个核心员工
│   ├── PRD-04-UI交互设计.md          ⭐ 用户界面设计
│   ├── PRD-05-任务协作机制.md        ⭐ 任务流程和协作
│   ├── PRD-06-用户生命周期设计.md    ⭐ 用户完整生命周期
│   ├── PRD-07-MVP最终方案.md         ⭐⭐⭐ MVP 核心（必读）
│   ├── PRD-08-文件处理系统设计.md    ⭐⭐ 文件处理核心能力
│   └── PRD-09-文件预览系统设计.md    ⭐⭐ 文件预览系统
│
├── 📗 TDD (技术设计文档)
│   └── TDD-01-技术架构设计.md         ⭐ 完整技术架构
│
├── 📒 PLAN (执行规划)
│   └── PLAN-01-MVP跨团队执行蓝图.md    ⭐ 开发执行路线图
│
├── 📦 DELIVERY (交付成果)
│   └── DEL-01-MVP交付执行报告.md       ⭐ 一次性交付说明
│
└── 📙 员工系统设计 (详细技术方案)
    └── employee-system/
        ├── README.md                         # 员工系统导航
        ├── SIMPLIFIED-ARCHITECTURE.md        ⭐ 精简架构设计
        ├── subagent-vs-multi-agent-comparison.md  ⭐ 架构决策
        ├── error-handling-and-resilience.md  ⭐ 容错机制
        ├── claude-cli-capabilities.md        # CLI 能力解析
        ├── employee-config-spec.md           # 员工配置规范
        ├── employee-manager-arch.md          # 员工管理器
        └── electron-bundling-strategy.md     # 预装策略
```

---

## 🎯 快速导航

### 👔 产品经理阅读路线

**目标**: 理解产品定位、MVP 核心、用户体验

1. [PRD-01: 产品核心定位](./PRD-01-产品核心定位.md) - 5 分钟
   - 产品愿景："让每个人都拥有自己的 AI 团队"
   - 目标用户：职场人士、创业者、自由职业者
   - 核心价值：体验"当老板"的感觉

2. [PRD-07: MVP 最终方案](./PRD-07-MVP最终方案.md) ⭐⭐⭐ **必读** - 25 分钟
   - 两大核心价值：工作群协作 + 文件系统交互
   - Linda 项目经理角色（不是简单路由器）
   - 文件理解与确认机制
   - 动态任务协调
   - 文件系统双向同步
   - 完整技术架构
   - 4-5 周开发计划

3. [PRD-03: AI 员工体系设计](./PRD-03-AI员工体系设计.md) - 10 分钟
   - 5 个核心员工：小文、小数、小码、小笔、小研
   - 员工能力矩阵
   - 招聘和成长系统

4. [PRD-02: Linda 秘书 Agent 设计](./PRD-02-Linda秘书Agent设计.md) - 10 分钟
   - Linda 的角色：理解需求、拆解任务、协调团队
   - 多秘书风格系统
   - 智能容错机制

5. [PRD-04: UI 交互设计](./PRD-04-UI交互设计.md) - 15 分钟
   - 主界面布局（老板办公室风格）
   - 工作群 = 文件夹设计
   - 任务委派交互流程

6. [PRD-05: 任务协作机制](./PRD-05-任务协作机制.md) - 10 分钟
   - 任务生命周期
   - 4 种协作模式
   - 质量保证流程

7. [PRD-06: 用户生命周期设计](./PRD-06-用户生命周期设计.md) - 15 分钟
   - 完整用户生命周期（注册→使用→付费→流失）
   - Onboarding 流程设计
   - 设置系统、员工管理、工作群管理
   - 数据中心和统计
   - 成就系统和付费订阅
   - 流失检测与挽回策略

8. [PRD-08: 文件处理系统设计](./PRD-08-文件处理系统设计.md) ⭐⭐ **核心能力** - 20 分钟
   - 文件处理是系统核心竞争力
   - FileCoordinator（文件协调员）设计
   - 5 个专业文件处理 Agent（文档/图片/压缩包/音视频/代码）
   - Linda 与文件处理深度集成
   - 技术实现和工具选型

9. [PRD-09: 文件预览系统设计](./PRD-09-文件预览系统设计.md) ⭐⭐ **核心能力** - 20 分钟
   - 文件预览产品定位和设计原则
   - 预览策略矩阵（系统原生 → 内置渲染 → 降级）
   - macOS Quick Look 集成
   - Windows Preview Handler 集成
   - 跨平台统一接口
   - 内置渲染引擎（PDF/图片/Excel/代码/视频等）
   - 用户偏好和性能优化

**总计**: ~130 分钟，全面了解产品（核心 MVP 仅需 50 分钟）

---

### 💻 开发工程师阅读路线

**目标**: 理解技术架构、实现细节、开发路线图

#### 第一阶段：理解核心架构（30 分钟）

1. [TDD-01: 技术架构设计](./TDD-01-技术架构设计.md) ⭐ **必读**
   - Multi-Agent 架构总览
   - 技术栈选型
   - 开发路线图（4-5 周）

2. [employee-system/SIMPLIFIED-ARCHITECTURE.md](./employee-system/SIMPLIFIED-ARCHITECTURE.md) ⭐ **必读**
   - 精简版架构设计
   - Multi-Agent 决策说明
   - 核心流程图

#### 第二阶段：理解关键决策（20 分钟）

3. [employee-system/subagent-vs-multi-agent-comparison.md](./employee-system/subagent-vs-multi-agent-comparison.md) ⭐
   - 为什么选择 Multi-Agent 模式
   - 详细对比（4.65/5 vs 2.65/5）
   - 实现复杂度分析

4. [employee-system/error-handling-and-resilience.md](./employee-system/error-handling-and-resilience.md) ⭐
   - 错误分类和处理流程
   - Linda 智能决策机制
   - "事事有响应"保证

#### 第三阶段：深入技术细节（40 分钟）

5. [employee-system/claude-cli-capabilities.md](./employee-system/claude-cli-capabilities.md)
   - Claude CLI 所有参数详解
   - 工具权限控制
   - MCP 服务配置

6. [employee-system/employee-config-spec.md](./employee-system/employee-config-spec.md)
   - 员工 JSON 配置规范
   - 依赖管理策略
   - 安全隔离机制

7. [employee-system/employee-manager-arch.md](./employee-system/employee-manager-arch.md)
   - EmployeeManager 核心类设计
   - 完整代码示例
   - IPC 通信接口

8. [employee-system/electron-bundling-strategy.md](./employee-system/electron-bundling-strategy.md)
   - 核心工具预装（14 个，~9MB）
   - 按需下载策略
   - electron-builder 配置

**总计**: ~90 分钟，掌握全部技术细节

---

## 🚀 核心架构概览

### 设计理念

```
✅ 我们要做的：
   • 优秀的 UI/UX
   • 智能的任务调度（Linda）
   • Multi-Agent 员工协作（独立进程）
   • 员工管理系统（可插拔）
   • 文件系统管理
   • Electron 环境预装

❌ 我们不需要做的：
   • LLM API 封装（Claude CLI 已做）
   • 工具调用逻辑（Claude CLI 已做）
   • MCP 服务管理（Claude CLI 已做）
   • 维护工具文档（MCP context7 自动提供）
   • 维护 Prompt 模板（MCP 自动获取）
```

### 核心创新点

1. **Multi-Agent 架构** - 每个员工独立 CLI 进程，完整可见性（评分 4.65/5 vs 2.65/5）
2. **事事有响应** - Linda 智能容错，自动重试 + 老板决策，永不静默失败
3. **员工即配置** - JSON 文件定义员工，可插拔安装
4. **MCP 替代 Prompt** - 无需维护 141+ 工具文档，文档永远最新
5. **核心工具预装** - 90% 功能离线可用（~9MB）
6. **CLI Based** - 底层能力使用 Claude CLI

### 架构对比

| 特性 | v1.0 (自研) | v2.0 (CLI) | v3.0 Final ⭐ | 改进幅度 |
|-----|-----------|-----------|-------------|----------|
| LLM 集成 | 自研 SDK | Claude CLI | Claude CLI | 开箱即用 |
| Prompt 维护 | 需要 | 需要 | **不需要 (MCP)** | 节省 141+ 模板 |
| 协作模式 | 单 Agent | 未定义 | **Multi-Agent** | 完整可见性 |
| 员工架构 | 硬编码 | 硬编码 | **JSON 可插拔** | 真正可扩展 |
| 工具安装 | 手动 | 手动 | **核心预装** | 90% 离线可用 |
| 错误处理 | 基础 | 基础 | **智能容错** | 事事有响应 |
| 开发时间 | 7 周 | 5 周 | **4-5 周** | 节省 40% |
| 可见性 | 低 | 低 | **高** | 用户看到所有对话 |
| 可扩展性 | 低 | 中 | **高** | 独立配置/MCP |

---

## 📊 核心指标

### 技术指标

- **应用体积**: ~160MB（核心工具预装仅增加 10MB）
- **离线可用**: 90% 功能
- **开发时间**: 4-5 周
- **代码量**: ~15,000 行
- **核心预装包**: 14 个，~9MB

### 用户体验指标（目标）

- **任务理解准确率**: > 90%
- **任务完成成功率**: > 95%
- **平均任务用时**: < 5 分钟
- **用户满意度**: > 4.5/5.0
- **错误自动处理率**: > 95%

---

## 🛠 技术栈

### 前端
- **Electron 28+**: 跨平台桌面框架
- **React 18 + TypeScript 5**: UI 框架
- **TailwindCSS 3.x**: 样式系统
- **Zustand**: 状态管理
- **shadcn/ui**: UI 组件库

### AI 能力（核心）
- **Claude CLI**: 主要 AI 引擎
- **MCP (context7)**: 自动获取工具文档
- **预装工具包**: pdf-parse, xlsx, mammoth 等（~9MB）

### 后端服务
- **Node.js 18+**: 运行时环境
- **better-sqlite3**: 本地数据库
- **execa**: CLI 执行
- **chokidar**: 文件监听

---

## 📅 开发路线图

### Phase 1-2: 基础框架（2 周）

**Week 1: 核心基础**
- EmployeeManager 核心类
- ConfigLoader（JSON 配置加载）
- CLIExecutor（Claude CLI 执行封装）
- 基础 UI 组件（React + TypeScript）
- IPC 通信层
- SQLite 数据库初始化

**Week 2: 员工系统**
- DependencyInstaller（npm 依赖安装）
- MCP 配置管理
- ToolLoader（预装包 + 按需下载）
- 员工健康检查
- 5 个核心员工 JSON 配置

### Phase 3-4: 核心功能（2 周）

**Week 3: Linda + 调度**
- Linda 需求分析引擎（Claude CLI）
- 任务拆解逻辑
- 员工匹配算法
- Multi-Agent 任务执行流程
- TaskQueue（支持并行）
- 错误处理和智能重试

**Week 4: 工作群 + 文件**
- 工作群创建和管理
- 文件系统管理（工作群 = 文件夹）
- 文件监听与同步（chokidar）
- 员工独立工作空间
- 任务结果保存和读取

### Phase 5: 优化打磨（1 周）

- UI/UX 优化（流式输出、进度显示）
- 性能优化（并发控制、缓存）
- 错误处理和重试机制完善
- Linda 决策 UI
- 日志和调试工具
- E2E 测试

**总计: 4-5 周 MVP！** 🚀

---

## 💡 关键技术决策

### 1. 为什么采用 Multi-Agent 而非 SubAgent？

**详细对比**: [employee-system/subagent-vs-multi-agent-comparison.md](./employee-system/subagent-vs-multi-agent-comparison.md)

**Multi-Agent（✅ 采用 - 评分 4.65/5）**:
- ✅ 完整可见性：用户看到每个员工的完整对话
- ✅ 真正可插拔：独立进程、独立配置
- ✅ 独立权限：每个员工独立的工具、MCP
- ✅ 易于调试：清晰的进程隔离
- ✅ 符合 PRD-05：真正的任务协作机制

**SubAgent（❌ 不采用 - 评分 2.65/5）**:
- ❌ 黑盒执行：看不到内部员工对话
- ❌ 无法独立配置：所有员工共享工具和 MCP
- ❌ 难以扩展：新增员工需要重启

### 2. 为什么不需要 Prompt 模板？

**之前**: 需要为 47 个工具维护 141 个 Prompt 模板
**现在**: Claude CLI + MCP (context7) 自动获取工具文档

```bash
# CLI 自动调用 MCP 获取最新文档
claude --print --mcp-config .mcp "使用 pdf-parse 处理 PDF"
```

**优势**:
- ✅ 文档永远最新（工具官方维护）
- ✅ 节省大量维护工作
- ✅ 自动支持新工具

### 3. 为什么要预装工具？

**用户痛点**:
- 网络问题导致安装失败
- 首次使用需要等待下载
- 不知道要安装哪些包

**解决方案**: 核心工具（14 个，~9MB）预装到 Electron

**预装清单**:
```
pdf-parse (1.2MB), mammoth (800KB), xlsx (2.1MB), marked (200KB),
csvtojson (300KB), cheerio (1.5MB), axios (500KB), globby (100KB),
fs-extra (150KB), execa (200KB), dayjs (50KB), js-yaml (300KB),
simple-statistics (150KB), marked-terminal (200KB)
```

**效果**:
- ✅ 90% 功能立即可用
- ✅ 应用体积仅增加 ~10MB
- ✅ 首次使用体验极佳

### 4. 为什么员工用 JSON 配置？

**可插拔架构的优势**:
- ✅ 用户可自定义员工
- ✅ 第三方可发布员工包
- ✅ 员工可独立更新
- ✅ 易于测试和调试

**配置示例**:
```json
{
  "id": "wendy",
  "name": "小文",
  "role": "文档专员",
  "dependencies": {
    "npm": ["pdf-parse", "mammoth"],
    "mcp": [{"name": "context7", "topics": ["pdf.js"]}]
  },
  "cli": {
    "allowedTools": ["Read", "Write", "Edit"],
    "disallowedTools": ["Bash(rm:*)"]
  }
}
```

### 5. 为什么需要智能容错机制？

**详细设计**: [employee-system/error-handling-and-resilience.md](./employee-system/error-handling-and-resilience.md)

**核心承诺**: 事事有响应

**机制**:
- ✅ 自动重试（可恢复错误，最多 3 次）
- ✅ Linda 智能决策（分析错误 + 提供方案）
- ✅ 老板决策（提供多方案 + 推荐）
- ✅ 进度可见（实时状态更新）
- ✅ 完整日志（所有错误都被记录）

**效果**:
- 95% 的小问题用户无感知
- 5% 需要决策的问题都有清晰指引
- 100% 的任务都有明确结果

---

## 🎉 产品特色

### 1. 差异化定位

- ❌ **不是**: 又一个 ChatGPT 客户端
- ❌ **不是**: 简单的 AI 对话工具
- ✅ **而是**: 让你体验"当老板"的 AI 团队协作平台

### 2. 核心体验

#### 🎀 Linda 智能秘书
- 理解任意模糊需求
- 自动拆解复杂任务
- 智能分配最佳员工
- 智能容错和决策
- 支持多种沟通风格

#### 👔 AI 员工团队
- **5 个核心员工**，各有专长
- **可插拔架构**，JSON 配置
- **自动安装**工具依赖
- **离线可用**，核心工具预装
- **独立配置**，各有权限

#### 🎮 游戏化设计
- 员工等级和技能树
- 老板成就系统
- 工作群 = 文件夹
- 质量评分和反馈

---

## 📄 文档维护

- **当前版本**: v3.0 Final - Multi-Agent Architecture
- **最后更新**: 2025-10-01 22:35
- **维护频率**: 按需更新
- **文档状态**: ✅ MVP 方案完成，可开始开发

### 文档版本记录

| 文档 | 版本 | 更新时间 | 状态 |
|-----|------|---------|------|
| README.md | v3.0 | 2025-10-01 09:35 | ✅ 最新 |
| TDD-01 | v3.0 Final | 2025-10-01 09:15 | ✅ 最新 |
| SIMPLIFIED-ARCHITECTURE | v3.0 Final | 2025-10-01 08:50 | ✅ 最新 |
| subagent-vs-multi-agent-comparison | v1.0 | 2025-10-01 08:30 | ✅ 最新 |
| error-handling-and-resilience | v1.0 | 2025-10-01 09:00 | ✅ 最新 |
| claude-cli-capabilities | v1.0 | 2025-09-30 19:45 | ✅ 最新 |
| employee-config-spec | v1.0 | 2025-09-30 19:30 | ✅ 最新 |
| employee-manager-arch | v1.0 | 2025-09-30 19:35 | ✅ 最新 |
| electron-bundling-strategy | v1.0 | 2025-09-30 19:40 | ✅ 最新 |
| PRD-01 to PRD-05 | v2.0 | 2025-09-30 19:24 | ⚠️ 需更新 |
| PRD-06 | v1.0 | 2025-10-01 20:34 | ✅ 最新 |
| PRD-07 | v1.0 | 2025-10-01 21:58 | ✅ 最新（MVP 核心）|
| PRD-08 | v2.0 | 2025-10-01 22:10 | ✅ 最新（文件处理）|
| PRD-09 | v1.0 | 2025-10-01 22:30 | ✅ 最新（文件预览）|

---

## 🎯 下一步行动

### 产品团队
1. 基于 v3.0 架构调整 PRD 细节（特别是错误处理部分）
2. 设计员工市场交互
3. 设计 Linda 决策 UI
4. 准备测试用例

### 技术团队
1. 搭建 Electron + React 基础框架
2. 实现 EmployeeManager + CLIExecutor
3. 创建 5 个核心员工 JSON 配置
4. 实现 Linda Multi-Agent 调度引擎
5. 实现错误处理和容错机制

### 设计团队
1. 设计 Linda 决策卡片 UI
2. 设计错误提示和重试界面
3. 设计工作群聊天界面
4. 设计员工管理界面

---

## ✅ 技术决策总结

所有关键技术决策已完成：

- ✅ **Multi-Agent vs SubAgent** - Multi-Agent（评分 4.65/5）
- ✅ **MCP vs Prompt 维护** - MCP（节省 141+ 模板）
- ✅ **预装 vs 全按需** - 核心预装（90% 离线可用）
- ✅ **硬编码 vs 可插拔** - JSON 可插拔
- ✅ **错误处理机制** - 智能容错（事事有响应）
- ✅ **协作模式** - 遵循 PRD-05 原则
- ✅ **开发路线** - 4-5 周 MVP

---

## 🎉 Let's Build Something Amazing!

这不仅仅是一个 AI 工具，而是一个让每个人都能拥有自己 AI 团队的梦想。

**v3.0 Final 核心优势**:
- ✅ **Multi-Agent 架构**：完整可见性、真正可插拔
- ✅ **事事有响应**：智能容错、永不失联
- ✅ **架构清晰**：易于理解和实现
- ✅ **开发时间短**：4-5 周（相比 v1.0 节省 40%）
- ✅ **维护成本低**：CLI + MCP，无需维护 Prompt
- ✅ **用户体验好**：预装核心工具，90% 离线可用

让我们一起打造这个有趣、有用、有温度的产品！

---

**© 2025 我的 AI 公司团队**
