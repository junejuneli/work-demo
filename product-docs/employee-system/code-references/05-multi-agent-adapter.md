# Multi-Agent 架构适配指南

> **目的**: 从 claudecodeui 单 Agent 架构升级到 Multi-Agent 协作架构
> **难度**: ⭐⭐⭐⭐
> **开发时间**: 2-3 周

---

## 📋 概述

本文档指导如何将 claudecodeui 的单 Agent 架构适配为"我的 AI 公司"的 Multi-Agent 架构，包括：

1. Linda 调度引擎设计
2. 任务依赖图实现
3. 并发控制策略
4. 员工级配置适配
5. 工作群管理系统

---

## 1️⃣ 架构升级对比

### claudecodeui 单 Agent 流程

```
用户输入
  ↓
构建 CLI 命令（单一配置）
  ↓
执行 Claude CLI 进程
  ↓
流式输出 → 前端
  ↓
完成
```

**特点**:
- 简单直接
- 一个请求 = 一个进程
- 用户直接操作

---

### 我们的 Multi-Agent 流程

```
用户请求（自然语言）
  ↓
Linda 分析和任务拆解（独立 CLI）
  ↓
创建工作群和任务列表
  ↓
┌─────────────────────────────────────┐
│    Multi-Agent 并发执行              │
├─────────────────────────────────────┤
│  员工1 CLI   员工2 CLI   员工3 CLI   │
│  [独立配置] [独立配置]  [独立配置]   │
│  [独立工具] [独立工具]  [独立工具]   │
│  [独立MCP]  [独立MCP]   [独立MCP]    │
│                                     │
│  并行执行（同层任务）                │
│  串行执行（依赖任务）                │
└─────────────────────────────────────┘
  ↓
Linda 汇总结果（独立 CLI）
  ↓
呈现给用户
```

**特点**:
- 复杂协作
- 任务编排
- 完整可见性
- 智能容错

---

## 2️⃣ Linda 调度引擎设计

### 核心职责

Linda 作为"AI 秘书"负责：

1. **理解需求** - 分析用户自然语言输入
2. **拆解任务** - 将复杂需求分解为独立任务
3. **分配员工** - 根据任务类型选择最佳员工
4. **编排执行** - 管理任务依赖和并发
5. **汇总结果** - 整合员工工作成果

---

### LindaEngine 实现

```typescript
// src/main/linda/LindaEngine.ts

interface UserRequest {
  content: string;           // 用户原始请求
  workGroupName?: string;    // 可选工作群名称
  context?: any;             // 上下文信息
}

interface TaskAnalysis {
  workGroupName: string;     // 工作群名称
  description: string;       // 工作群描述
  tasks: Task[];             // 任务列表
}

interface Task {
  id: string;                // 任务 ID
  name: string;              // 任务名称
  description: string;       // 任务详细描述
  assignee: string;          // 分配给哪个员工（员工 ID）
  dependencies: string[];    // 依赖的任务 ID
  priority: number;          // 优先级 (1-5)
  estimatedTime?: string;    // 预估时间
}

class LindaEngine {
  private cliExecutor: CLIExecutor;
  private employeeManager: EmployeeManager;
  private workGroupManager: WorkGroupManager;
  private db: Database;

  constructor() {
    this.cliExecutor = new CLIExecutor();
    this.employeeManager = new EmployeeManager();
    this.workGroupManager = new WorkGroupManager();
  }

  /**
   * 处理用户请求（主入口）
   */
  async processRequest(
    request: UserRequest,
    ws: WebSocket
  ): Promise<void> {
    try {
      // 1. Linda 分析需求
      const analysis = await this.analyzeRequest(request);

      // 2. 创建工作群
      const workGroup = await this.createWorkGroup(analysis);

      // 3. 创建任务
      const tasks = await this.createTasks(workGroup, analysis);

      // 4. 通知前端 Linda 的分析
      this.sendLindaAnalysis(ws, workGroup, tasks);

      // 5. 异步执行任务
      this.executeTasksAsync(workGroup, tasks, ws);

    } catch (error) {
      this.handleError(error, ws);
    }
  }

  /**
   * Step 1: Linda 分析用户需求（独立 CLI 调用）
   */
  private async analyzeRequest(request: UserRequest): Promise<TaskAnalysis> {
    const lindaPrompt = `
你是 Linda，一个专业的项目经理和任务规划助手。

用户需求：
${request.content}

请分析这个需求，并输出以下 JSON 格式的任务分析：

{
  "workGroupName": "工作群名称（简洁明了）",
  "description": "工作群描述",
  "tasks": [
    {
      "id": "task-1",
      "name": "任务名称",
      "description": "详细的任务描述，员工可以直接执行",
      "assignee": "小文 | 小数 | 小码 | 小笔 | 小研",
      "dependencies": [],
      "priority": 1-5
    }
  ]
}

可用员工：
- 小文: 文档处理专员（PDF/Word/翻译/OCR）
- 小数: 数据分析师（Excel/图表/统计）
- 小码: 程序员（代码/Bug修复/审查）
- 小笔: 文案策划（邮件/报告/文案）
- 小研: 研究专员（信息检索/知识问答）

注意：
1. 任务描述要详细，员工可以直接执行
2. 合理分配任务给最适合的员工
3. 设置任务依赖关系（dependencies）
4. 设置优先级（1=最高，5=最低）
`;

    // 使用独立 CLI 调用（Linda 自己的配置）
    const result = await this.cliExecutor.execute({
      systemPrompt: 'You are Linda, a professional project manager.',
      prompt: lindaPrompt,
      outputFormat: 'json',
      allowedTools: ['Read', 'Web'], // Linda 可以访问网络和文件
      sessionId: `linda-analysis-${Date.now()}`
    });

    // 解析 Linda 的分析结果
    const analysis: TaskAnalysis = JSON.parse(result.content);

    // 验证和标准化
    this.validateAnalysis(analysis);

    return analysis;
  }

  /**
   * Step 2: 创建工作群
   */
  private async createWorkGroup(analysis: TaskAnalysis): Promise<WorkGroup> {
    const workGroup = await this.workGroupManager.create({
      name: analysis.workGroupName,
      description: analysis.description,
      createdBy: 'Linda',
      createdAt: Date.now()
    });

    return workGroup;
  }

  /**
   * Step 3: 创建任务记录
   */
  private async createTasks(
    workGroup: WorkGroup,
    analysis: TaskAnalysis
  ): Promise<Task[]> {
    const tasks: Task[] = [];

    for (const taskData of analysis.tasks) {
      const task = await this.db.tasks.create({
        id: taskData.id,
        workGroupId: workGroup.id,
        name: taskData.name,
        description: taskData.description,
        assignee: taskData.assignee,
        dependencies: taskData.dependencies,
        priority: taskData.priority,
        status: 'pending',
        createdAt: Date.now()
      });

      tasks.push(task);
    }

    return tasks;
  }

  /**
   * Step 4: 通知前端 Linda 的分析
   */
  private sendLindaAnalysis(
    ws: WebSocket,
    workGroup: WorkGroup,
    tasks: Task[]
  ) {
    ws.send(JSON.stringify({
      type: 'linda-analysis',
      workGroup: {
        id: workGroup.id,
        name: workGroup.name,
        description: workGroup.description,
        folderPath: workGroup.folderPath
      },
      tasks: tasks.map(t => ({
        id: t.id,
        name: t.name,
        description: t.description,
        assignee: t.assignee,
        dependencies: t.dependencies,
        priority: t.priority
      }))
    }));
  }

  /**
   * Step 5: 异步执行任务（Multi-Agent 并发）
   */
  private async executeTasksAsync(
    workGroup: WorkGroup,
    tasks: Task[],
    ws: WebSocket
  ): Promise<void> {
    // 构建任务依赖图
    const taskGraph = this.buildTaskGraph(tasks);

    try {
      // 按依赖层级执行（同层并行，跨层串行）
      for (const layer of taskGraph.layers) {
        await Promise.all(
          layer.map(task => this.executeEmployeeTask(workGroup, task, ws))
        );
      }

      // 所有任务完成，Linda 汇总
      await this.summarizeResults(workGroup, tasks, ws);

    } catch (error) {
      console.error('Multi-Agent execution error:', error);
      this.handleExecutionError(workGroup, error, ws);
    }
  }

  /**
   * 执行单个员工任务
   */
  private async executeEmployeeTask(
    workGroup: WorkGroup,
    task: Task,
    ws: WebSocket
  ): Promise<void> {
    // 获取员工
    const employee = await this.employeeManager.getEmployee(task.assignee);

    // 更新任务状态
    await this.db.tasks.update(task.id, { status: 'running' });

    // 通知前端任务开始
    this.sendTaskStarted(ws, workGroup, task, employee);

    try {
      // 执行任务（独立 CLI 进程）
      const result = await this.employeeManager.executeTask(
        employee,
        task,
        (progress) => {
          // 实时进度推送
          this.sendEmployeeProgress(ws, workGroup, task, employee, progress);
        }
      );

      // 保存结果
      await this.db.tasks.update(task.id, {
        status: 'completed',
        output: result.content,
        completedAt: Date.now()
      });

      // 通知完成
      this.sendTaskComplete(ws, workGroup, task, result);

    } catch (error) {
      // 错误处理（智能重试）
      await this.handleTaskError(workGroup, task, error, ws);
    }
  }

  /**
   * Linda 汇总结果
   */
  private async summarizeResults(
    workGroup: WorkGroup,
    tasks: Task[],
    ws: WebSocket
  ): Promise<void> {
    // 获取所有任务结果
    const results = await this.db.tasks.getResults(tasks.map(t => t.id));

    // Linda 汇总（独立 CLI）
    const summaryPrompt = `
你是 Linda，现在需要汇总工作群"${workGroup.name}"的所有任务结果。

任务结果：
${JSON.stringify(results, null, 2)}

请提供一个简洁的汇总，包括：
1. 完成情况总览
2. 关键成果
3. 建议下一步行动
`;

    const summary = await this.cliExecutor.execute({
      systemPrompt: 'You are Linda, summarizing work results.',
      prompt: summaryPrompt,
      outputFormat: 'text',
      sessionId: `linda-summary-${workGroup.id}`
    });

    // 发送汇总
    ws.send(JSON.stringify({
      type: 'linda-summary',
      workGroupId: workGroup.id,
      summary: summary.content,
      timestamp: Date.now()
    }));
  }
}
```

---

## 3️⃣ 任务依赖图实现

### TaskGraph 设计

```typescript
// src/main/linda/TaskGraph.ts

interface TaskGraphLayer {
  tasks: Task[];
  layerIndex: number;
}

interface TaskGraph {
  layers: TaskGraphLayer[];
  totalLayers: number;
}

class TaskGraphBuilder {
  /**
   * 构建任务依赖图
   *
   * 算法：拓扑排序
   * 1. 找到所有无依赖的任务（Layer 0）
   * 2. 移除这些任务后，找到新的无依赖任务（Layer 1）
   * 3. 重复直到所有任务分层完成
   */
  buildTaskGraph(tasks: Task[]): TaskGraph {
    const graph: TaskGraph = { layers: [], totalLayers: 0 };
    const taskMap = new Map(tasks.map(t => [t.id, t]));
    const completed = new Set<string>();

    let layerIndex = 0;

    while (completed.size < tasks.length) {
      const layer: Task[] = [];

      for (const task of tasks) {
        // 跳过已完成的任务
        if (completed.has(task.id)) continue;

        // 检查依赖是否都已完成
        const dependenciesMet = task.dependencies.every(depId =>
          completed.has(depId)
        );

        if (dependenciesMet) {
          layer.push(task);
          completed.add(task.id);
        }
      }

      // 检测循环依赖
      if (layer.length === 0 && completed.size < tasks.length) {
        const remaining = tasks.filter(t => !completed.has(t.id));
        throw new Error(`Circular dependency detected in tasks: ${
          remaining.map(t => t.id).join(', ')
        }`);
      }

      graph.layers.push({ tasks: layer, layerIndex });
      layerIndex++;
    }

    graph.totalLayers = layerIndex;
    return graph;
  }

  /**
   * 可视化依赖图（调试用）
   */
  visualize(graph: TaskGraph): string {
    let output = 'Task Dependency Graph:\n';
    output += '=====================\n\n';

    graph.layers.forEach((layer, index) => {
      output += `Layer ${index} (${layer.tasks.length} tasks):\n`;
      layer.tasks.forEach(task => {
        output += `  - ${task.id}: ${task.name} (${task.assignee})\n`;
        if (task.dependencies.length > 0) {
          output += `    Dependencies: ${task.dependencies.join(', ')}\n`;
        }
      });
      output += '\n';
    });

    return output;
  }
}

// 使用示例
const tasks = [
  {
    id: 'task-1',
    name: '分析数据',
    assignee: '小数',
    dependencies: []
  },
  {
    id: 'task-2',
    name: '生成图表',
    assignee: '小数',
    dependencies: ['task-1']
  },
  {
    id: 'task-3',
    name: '撰写报告',
    assignee: '小笔',
    dependencies: ['task-1', 'task-2']
  }
];

const builder = new TaskGraphBuilder();
const graph = builder.buildTaskGraph(tasks);

console.log(builder.visualize(graph));
// 输出:
// Layer 0 (1 tasks):
//   - task-1: 分析数据 (小数)
//
// Layer 1 (1 tasks):
//   - task-2: 生成图表 (小数)
//     Dependencies: task-1
//
// Layer 2 (1 tasks):
//   - task-3: 撰写报告 (小笔)
//     Dependencies: task-1, task-2

// 执行（同层并行）
for (const layer of graph.layers) {
  await Promise.all(
    layer.tasks.map(task => executeTask(task))
  );
}
```

---

## 4️⃣ 并发控制策略

### 并发限制

```typescript
// src/main/linda/ConcurrencyController.ts

class ConcurrencyController {
  private maxConcurrent: number;
  private running: number = 0;
  private queue: Array<() => Promise<any>> = [];

  constructor(maxConcurrent: number = 3) {
    this.maxConcurrent = maxConcurrent;
  }

  /**
   * 执行任务（自动排队）
   */
  async execute<T>(task: () => Promise<T>): Promise<T> {
    if (this.running < this.maxConcurrent) {
      return this.runTask(task);
    } else {
      return new Promise((resolve, reject) => {
        this.queue.push(async () => {
          try {
            const result = await this.runTask(task);
            resolve(result);
          } catch (error) {
            reject(error);
          }
        });
      });
    }
  }

  private async runTask<T>(task: () => Promise<T>): Promise<T> {
    this.running++;
    try {
      const result = await task();
      return result;
    } finally {
      this.running--;
      this.processQueue();
    }
  }

  private processQueue() {
    if (this.queue.length > 0 && this.running < this.maxConcurrent) {
      const nextTask = this.queue.shift();
      if (nextTask) {
        nextTask();
      }
    }
  }
}

// 使用
const controller = new ConcurrencyController(3); // 最多 3 个并发

// 执行同层任务（受并发限制）
for (const task of layer.tasks) {
  await controller.execute(() => executeEmployeeTask(task));
}
```

---

## 5️⃣ 员工级配置适配

### 员工配置加载

```typescript
// src/main/employee/EmployeeConfig.ts

interface EmployeeConfig {
  id: string;
  name: string;
  avatar: string;
  role: string;
  systemPrompt: string;
  cli: {
    preferredModel?: string;
    allowedTools: string[];
    disallowedTools: string[];
  };
  mcpServers?: {
    [key: string]: {
      command: string;
      args: string[];
      env?: Record<string, string>;
    };
  };
}

class EmployeeManager {
  private employees: Map<string, EmployeeConfig> = new Map();

  /**
   * 加载所有员工配置
   */
  async loadEmployees() {
    const configDir = path.join(__dirname, '../../employees');
    const files = await fs.readdir(configDir);

    for (const file of files) {
      if (file.endsWith('.json')) {
        const config = await this.loadEmployeeConfig(
          path.join(configDir, file)
        );
        this.employees.set(config.id, config);
      }
    }
  }

  private async loadEmployeeConfig(filePath: string): Promise<EmployeeConfig> {
    const content = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(content);
  }

  getEmployee(id: string): EmployeeConfig {
    const employee = this.employees.get(id);
    if (!employee) {
      throw new Error(`Employee not found: ${id}`);
    }
    return employee;
  }
}

// 员工配置示例 (employees/wendy.json)
{
  "id": "wendy",
  "name": "小文",
  "avatar": "/avatars/wendy.png",
  "role": "文档处理专员",
  "systemPrompt": "你是小文，一个专业的文档处理专员。你擅长：\n1. PDF/Word 文档处理\n2. 格式转换\n3. OCR 文本识别\n4. 翻译工作\n\n请专注于文档相关任务，提供专业的处理结果。",
  "cli": {
    "preferredModel": "sonnet",
    "allowedTools": [
      "Read",
      "Write",
      "Edit",
      "Glob",
      "Grep"
    ],
    "disallowedTools": [
      "Bash(rm:*)",
      "Bash(sudo:*)"
    ]
  },
  "mcpServers": {
    "pdf-tools": {
      "command": "npx",
      "args": ["-y", "@mcp/pdf-tools"]
    },
    "ocr-service": {
      "command": "npx",
      "args": ["-y", "@mcp/ocr"],
      "env": {
        "OCR_API_KEY": "..."
      }
    }
  }
}
```

---

## 6️⃣ 工作群管理系统

### WorkGroupManager 实现

```typescript
// src/main/workgroup/WorkGroupManager.ts

interface WorkGroup {
  id: string;
  name: string;
  description: string;
  folderPath: string;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

class WorkGroupManager {
  private baseDir: string;

  constructor() {
    this.baseDir = path.join(os.homedir(), '我的AI公司');
  }

  /**
   * 创建工作群
   */
  async create(options: {
    name: string;
    description: string;
    createdBy: string;
  }): Promise<WorkGroup> {
    const id = generateId();
    const folderPath = path.join(this.baseDir, options.name);

    // 创建目录结构
    await this.createFolderStructure(folderPath);

    // 创建元数据
    const workGroup: WorkGroup = {
      id,
      name: options.name,
      description: options.description,
      folderPath,
      createdBy: options.createdBy,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    // 保存元数据
    await this.saveMetadata(folderPath, workGroup);

    return workGroup;
  }

  /**
   * 创建文件夹结构
   */
  private async createFolderStructure(folderPath: string) {
    await fs.mkdir(folderPath, { recursive: true });
    await fs.mkdir(path.join(folderPath, '原始文件'), { recursive: true });
    await fs.mkdir(path.join(folderPath, '员工工作区'), { recursive: true });
    await fs.mkdir(path.join(folderPath, '结果'), { recursive: true });
  }

  /**
   * 保存元数据
   */
  private async saveMetadata(folderPath: string, workGroup: WorkGroup) {
    const metadataPath = path.join(folderPath, '.workgroup.json');
    await fs.writeFile(
      metadataPath,
      JSON.stringify(workGroup, null, 2)
    );
  }
}
```

---

## 7️⃣ 完整执行流程示例

```typescript
// 完整示例：用户请求 → Multi-Agent 执行

// 1. 用户发送请求
const request: UserRequest = {
  content: '请帮我分析 Q1_sales.xlsx 文件，并生成一份分析报告',
  workGroupName: 'Q1销售数据分析'
};

// 2. Linda 处理请求
const linda = new LindaEngine();
await linda.processRequest(request, ws);

// 内部流程：
//
// Step 1: Linda 分析
// → 创建工作群"Q1销售数据分析"
// → 拆解任务：
//    - task-1: 读取和分析 Excel（小数）
//    - task-2: 生成数据图表（小数，依赖 task-1）
//    - task-3: 撰写分析报告（小笔，依赖 task-1, task-2）
//
// Step 2: 构建依赖图
// → Layer 0: [task-1]
// → Layer 1: [task-2]
// → Layer 2: [task-3]
//
// Step 3: 执行
// → Layer 0: 小数 执行 task-1
//    - CLI: claude --session-id workgroup-123_xiaoshu_task-1 ...
//    - 工作目录: ~/我的AI公司/Q1销售数据分析/员工工作区/xiaoshu_task-1/
//    - 实时进度 → 前端
//
// → Layer 1: 小数 执行 task-2
//    - CLI: claude --session-id workgroup-123_xiaoshu_task-2 ...
//
// → Layer 2: 小笔 执行 task-3
//    - CLI: claude --session-id workgroup-123_xiaobi_task-3 ...
//
// Step 4: Linda 汇总
// → 整合所有结果
// → 生成最终报告
// → 发送给用户
```

---

## 📊 实现时间线

### Week 1-2: 核心引擎

- ✅ LindaEngine 基础框架
- ✅ TaskGraphBuilder 实现
- ✅ EmployeeManager 配置加载
- ✅ WorkGroupManager CRUD

### Week 3: 并发和容错

- ✅ ConcurrencyController 并发控制
- ✅ 智能错误处理和重试
- ✅ Linda 错误分析

### Week 4: 完善和优化

- ✅ 前端集成和调试
- ✅ 性能优化
- ✅ 文档完善

---

**文档版本**: v1.0
**最后更新**: 2025-10-02
**总结**: Multi-Agent 架构是我们的核心创新，复杂但可行
