# 代码参考示例

> **目录说明**: 本目录包含从 claudecodeui 提取的关键代码参考，用于指导"我的 AI 公司"项目的实现

---

## 📂 目录结构

```
code-references/
├── README.md                          # 本文件
├── 01-cli-executor.md                 # CLI 执行器实现参考
├── 02-websocket-server.md             # WebSocket 服务器参考
├── 03-file-watcher.md                 # 文件监听系统参考
├── 04-mcp-config.md                   # MCP 配置管理参考
└── 05-multi-agent-adapter.md          # Multi-Agent 适配示例
```

---

## 📋 文件索引

### 1. CLI 执行器 (`01-cli-executor.md`)

**内容**:
- claudecodeui 的 CLI 执行实现
- 命令参数构建逻辑
- 流式 JSON 输出解析
- Session ID 捕获机制
- 跨平台兼容性处理

**可复用度**: ⭐⭐⭐⭐⭐

**参考价值**:
- 直接复用命令构建逻辑
- 学习流式输出处理
- 参考错误处理策略

---

### 2. WebSocket 服务器 (`02-websocket-server.md`)

**内容**:
- WebSocket 服务器架构
- JWT 认证机制
- 多路径路由实现
- 实时消息推送
- 会话保护系统

**可复用度**: ⭐⭐⭐⭐⭐

**参考价值**:
- 直接复用认证逻辑
- 学习路由设计
- 参考会话保护机制

---

### 3. 文件监听系统 (`03-file-watcher.md`)

**内容**:
- Chokidar 配置最佳实践
- Debounce 防抖优化
- 智能过滤规则
- 广播更新机制

**可复用度**: ⭐⭐⭐⭐⭐

**参考价值**:
- 直接复用配置
- 学习性能优化
- 参考更新策略

---

### 4. MCP 配置管理 (`04-mcp-config.md`)

**内容**:
- MCP 配置自动检测
- 全局/项目级配置区分
- Claude CLI MCP 命令封装
- 多种传输方式支持

**可复用度**: ⭐⭐⭐⭐

**参考价值**:
- 复用检测逻辑
- 学习配置管理
- 参考命令封装

---

### 5. Multi-Agent 适配 (`05-multi-agent-adapter.md`)

**内容**:
- 从单 Agent 到 Multi-Agent 的改造
- Linda 调度引擎设计
- 任务依赖图实现
- 并发控制策略
- 员工级配置适配

**可复用度**: ⭐⭐⭐

**参考价值**:
- 学习架构升级思路
- 参考并发控制
- 理解调度逻辑

---

## 🎯 使用建议

### 对于后端开发者

**优先阅读**:
1. `01-cli-executor.md` - 理解 CLI 集成核心
2. `02-websocket-server.md` - 掌握实时通信
3. `05-multi-agent-adapter.md` - 理解架构升级

**实现顺序**:
1. Week 1: 基于 `01` 实现 CLIExecutor
2. Week 1: 基于 `02` 实现 WebSocketServer
3. Week 2: 基于 `05` 实现 LindaEngine
4. Week 3: 基于 `03` 实现 FileWatcher
5. Week 4: 基于 `04` 完善 MCP 管理

---

### 对于架构师

**关键关注点**:
1. `05-multi-agent-adapter.md` - 架构升级策略
2. `02-websocket-server.md` - 通信架构设计
3. `01-cli-executor.md` - 核心执行引擎

**决策参考**:
- Multi-Agent 并发模型
- 工作群 vs 项目概念
- Session 管理策略
- 错误处理机制

---

## 🔗 相关文档

- **技术参考**: `../TDD-02-claudecodeui技术参考.md`
- **架构对比**: `../claudecodeui-architecture-analysis.md`
- **总体架构**: `../TDD-01-技术架构设计.md`
- **员工系统**: `../SIMPLIFIED-ARCHITECTURE.md`

---

## 📝 使用说明

### 如何使用这些参考

1. **理解原理**: 先阅读对应的 `.md` 文件，理解实现原理
2. **提取逻辑**: 识别可复用的核心逻辑
3. **适配调整**: 根据我们的 Multi-Agent 架构调整
4. **测试验证**: 确保调整后的代码符合需求

### 复用注意事项

**✅ 可直接复用**:
- 命令参数构建
- 流式输出解析
- WebSocket 认证
- 文件监听配置
- MCP 配置检测

**⚠️ 需要调整**:
- Session ID 格式
- 工作目录结构
- System Prompt 加载
- 工具权限配置
- 错误处理逻辑

---

**文档维护**: 代码示例将持续更新
**最后更新**: 2025-10-02
