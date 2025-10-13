/**
 * LindaEngine - Linda调度引擎
 *
 * 核心职责:
 * 1. 理解用户需求
 * 2. 拆解任务
 * 3. 匹配并调度员工
 * 4. 监控进度
 * 5. 汇总结果
 */

import { execa } from 'execa'
import * as path from 'path'
import * as fs from 'fs-extra'
import { nanoid } from 'nanoid'
import { EmployeeManager, Task } from '../employee/EmployeeManager'

export interface UserRequest {
  text: string
  files?: Array<{
    name: string
    path: string
    size: number
    type: string
  }>
}

export interface WorkGroup {
  id: string
  name: string
  folderPath: string
  status: 'active' | 'completed' | 'failed'
  createdAt: number
  tasks: Task[]
}

export interface AnalysisResult {
  workGroupName: string
  tasks: Array<{
    name: string
    type: string
    description: string
    assignee: string
    estimatedTime: number
    requiredTools?: string[]
    dependencies?: string[]
  }>
}

export class LindaEngine {
  private employeeManager: EmployeeManager
  private workGroupsDir: string

  constructor(employeeManager: EmployeeManager, workGroupsDir: string) {
    this.employeeManager = employeeManager
    this.workGroupsDir = workGroupsDir
  }

  /**
   * 处理用户请求 (核心流程)
   */
  async processRequest(request: UserRequest): Promise<WorkGroup> {
    console.log('[Linda] 开始处理请求...')

    // 1. Linda分析需求
    const analysis = await this.analyzeRequest(request)
    console.log('[Linda] 需求分析完成:', analysis)

    // 2. 创建工作群
    const workGroup = await this.createWorkGroup(analysis.workGroupName)
    console.log('[Linda] 工作群已创建:', workGroup.folderPath)

    // 3. 复制用户文件到工作群
    if (request.files && request.files.length > 0) {
      await this.copyFilesToWorkGroup(request.files, workGroup.folderPath)
    }

    // 4. 创建任务
    const tasks = analysis.tasks.map(t => ({
      id: nanoid(),
      name: t.name,
      description: t.description,
      type: t.type,
      workDir: workGroup.folderPath,
      expectedOutput: '结果文件'
    }))

    workGroup.tasks = tasks

    // 5. 异步执行任务
    this.executeTasksAsync(workGroup, tasks, analysis.tasks)
      .catch(error => {
        console.error('[Linda] 任务执行失败:', error)
        workGroup.status = 'failed'
      })

    return workGroup
  }

  /**
   * 1. 分析需求 (Linda的第一个核心能力)
   */
  private async analyzeRequest(request: UserRequest): Promise<AnalysisResult> {
    const filesInfo = request.files
      ?.map(f => `- ${f.name} (${f.type}, ${this.formatSize(f.size)})`)
      .join('\n') || '无'

    const prompt = `
你是Linda,一个专业的项目经理型秘书。请分析老板的需求。

## 老板的需求
${request.text}

## 上传的文件
${filesInfo}

## 分析任务
请仔细分析需求,并返回JSON格式:
{
  "workGroupName": "工作群名称(简洁命名)",
  "tasks": [
    {
      "name": "任务名称",
      "type": "文档处理|数据分析|代码相关|文案创作|知识查询|图片处理|压缩包处理",
      "description": "详细的任务描述,包括具体要做什么",
      "assignee": "wendy|data|code|pen|research|image|archive",
      "estimatedTime": 5,
      "requiredTools": ["Read", "Write"],
      "dependencies": []
    }
  ]
}

**分析要点:**
1. 根据文件类型选择合适的员工:
   - PDF/Word/Excel/文档 → wendy(小文)
   - 数据分析/Excel分析 → data(小数)
   - 代码相关 → code(小码)
   - 写报告/邮件/文案 → pen(小笔)
   - 查询问答/研究 → research(小研)
   - 图片处理 → image(小图)
   - 压缩包 → archive(压缩包处理员)

2. 任务拆解原则:
   - 能一个人做的不拆分
   - 有明确依赖关系的按流水线拆分
   - 可以并行的独立拆分

3. 估算时间要合理(分钟)

请直接返回JSON,不要其他说明。
    `.trim()

    try {
      const { stdout } = await execa('claude', [
        '--print',
        '--output-format', 'json',
        '--dangerously-skip-permissions',
        '--append-system-prompt', '你是Linda,项目经理型秘书。只返回JSON,不要其他内容。',
        prompt
      ])

      // 解析JSON
      const json = JSON.parse(stdout)
      return json.content ? JSON.parse(json.content) : json

    } catch (error: any) {
      console.error('[Linda] 分析失败:', error.message)

      // 降级方案:返回默认分析结果
      return {
        workGroupName: '新任务',
        tasks: [{
          name: request.text.substring(0, 20),
          type: '通用任务',
          description: request.text,
          assignee: 'research',
          estimatedTime: 5
        }]
      }
    }
  }

  /**
   * 2. 创建工作群
   */
  private async createWorkGroup(name: string): Promise<WorkGroup> {
    const id = nanoid()
    const folderPath = path.join(this.workGroupsDir, `${name}_${id}`)

    await fs.ensureDir(folderPath)
    await fs.ensureDir(path.join(folderPath, '原始文件'))
    await fs.ensureDir(path.join(folderPath, '处理结果'))

    return {
      id,
      name,
      folderPath,
      status: 'active',
      createdAt: Date.now(),
      tasks: []
    }
  }

  /**
   * 3. 复制文件到工作群
   */
  private async copyFilesToWorkGroup(
    files: Array<{ name: string; path: string }>,
    workGroupPath: string
  ): Promise<void> {
    const targetDir = path.join(workGroupPath, '原始文件')

    for (const file of files) {
      const targetPath = path.join(targetDir, file.name)
      await fs.copy(file.path, targetPath)
      console.log(`[Linda] 文件已复制: ${file.name}`)
    }
  }

  /**
   * 4. 执行任务 (Multi-Agent模式)
   */
  private async executeTasksAsync(
    workGroup: WorkGroup,
    tasks: Task[],
    analysisT tasks: AnalysisResult['tasks']
  ): Promise<void> {
    console.log(`[Linda] 开始执行 ${tasks.length} 个任务...`)

    // 按依赖关系分层
    const taskLayers = this.buildTaskLayers(analysisT asks)

    for (let layerIndex = 0; layerIndex < taskLayers.length; layerIndex++) {
      const layer = taskLayers[layerIndex]
      console.log(`[Linda] 执行第 ${layerIndex + 1} 层任务 (${layer.length}个)`)

      // 同一层的任务并行执行
      await Promise.all(
        layer.map(async (taskInfo) => {
          const task = tasks.find(t => t.name === taskInfo.name)
          if (!task) return

          try {
            console.log(`[Linda] ${taskInfo.assignee} 开始处理: ${task.name}`)

            const result = await this.employeeManager.executeTask(
              taskInfo.assignee,
              task
            )

            if (result.success) {
              console.log(`[Linda] ✅ ${task.name} 完成 (${result.duration}ms)`)
            } else {
              console.error(`[Linda] ❌ ${task.name} 失败:`, result.error)
            }

          } catch (error: any) {
            console.error(`[Linda] 任务执行异常:`, error.message)
          }
        })
      )
    }

    workGroup.status = 'completed'
    console.log('[Linda] 所有任务执行完成!')

    // 6. 汇总结果
    await this.summarizeResults(workGroup)
  }

  /**
   * 构建任务依赖层级
   */
  private buildTaskLayers(tasks: AnalysisResult['tasks']): Array<AnalysisResult['tasks']> {
    // 简化版:暂不处理复杂依赖,按顺序分层
    // TODO: 实现真正的依赖图分析

    const layers: Array<AnalysisResult['tasks']> = []
    const processed = new Set<string>()

    while (processed.size < tasks.length) {
      const currentLayer = tasks.filter(task => {
        if (processed.has(task.name)) return false

        // 检查依赖是否都已处理
        if (task.dependencies && task.dependencies.length > 0) {
          return task.dependencies.every(dep => processed.has(dep))
        }

        return true
      })

      if (currentLayer.length === 0) break

      layers.push(currentLayer)
      currentLayer.forEach(task => processed.add(task.name))
    }

    return layers
  }

  /**
   * 5. 汇总结果
   */
  private async summarizeResults(workGroup: WorkGroup): Promise<void> {
    const resultsDir = path.join(workGroup.folderPath, '处理结果')
    const files = await fs.readdir(resultsDir)

    const summary = `
# ${workGroup.name} - 工作总结

## 任务概览
- 工作群: ${workGroup.name}
- 任务数: ${workGroup.tasks.length}
- 状态: ${workGroup.status === 'completed' ? '✅ 已完成' : '❌ 失败'}
- 创建时间: ${new Date(workGroup.createdAt).toLocaleString()}

## 任务清单
${workGroup.tasks.map(t => `- ${t.name} (${t.type})`).join('\n')}

## 生成的文件
${files.length > 0 ? files.map(f => `- ${f}`).join('\n') : '无'}

## 工作群位置
\`${workGroup.folderPath}\`

---
由 Linda 生成 • ${new Date().toLocaleString()}
    `.trim()

    const summaryPath = path.join(workGroup.folderPath, 'SUMMARY.md')
    await fs.writeFile(summaryPath, summary, 'utf-8')

    console.log('[Linda] 工作总结已生成:', summaryPath)
  }

  /**
   * 工具函数
   */
  private formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes}B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`
    return `${(bytes / 1024 / 1024).toFixed(1)}MB`
  }
}
