/**
 * EmployeeManager - 可插拔员工管理系统
 *
 * 核心职责:
 * 1. 加载员工配置(JSON)
 * 2. 管理员工依赖
 * 3. 执行员工任务(Multi-Agent模式)
 */

import { execa } from 'execa'
import * as path from 'path'
import * as fs from 'fs-extra'

export interface EmployeeConfig {
  id: string
  name: string
  role: string
  avatar: string

  // 核心配置
  systemPrompt: string
  allowedTools: string[]
  disallowedTools?: string[]

  // MCP配置
  mcpConfigPath?: string

  // 依赖
  dependencies?: {
    npm?: string[]
    mcp?: Array<{ name: string; topics?: string[] }>
  }
}

export interface Task {
  id: string
  name: string
  description: string
  type: string
  workDir: string
  expectedOutput?: string
}

export interface TaskResult {
  taskId: string
  success: boolean
  output: string
  error?: string
  duration: number
}

export class EmployeeManager {
  private employees: Map<string, EmployeeConfig> = new Map()
  private employeesDir: string

  constructor(employeesDir: string) {
    this.employeesDir = employeesDir
  }

  /**
   * 加载员工配置
   */
  async loadEmployee(employeeId: string): Promise<EmployeeConfig> {
    const configPath = path.join(this.employeesDir, employeeId, 'employee.json')

    if (!await fs.pathExists(configPath)) {
      throw new Error(`员工配置不存在: ${employeeId}`)
    }

    const config = await fs.readJSON(configPath)
    this.employees.set(employeeId, config)

    return config
  }

  /**
   * 加载所有员工
   */
  async loadAllEmployees(): Promise<EmployeeConfig[]> {
    const dirs = await fs.readdir(this.employeesDir)
    const employees: EmployeeConfig[] = []

    for (const dir of dirs) {
      try {
        const employee = await this.loadEmployee(dir)
        employees.push(employee)
      } catch (error) {
        console.warn(`加载员工失败: ${dir}`, error)
      }
    }

    return employees
  }

  /**
   * 获取员工
   */
  getEmployee(employeeId: string): EmployeeConfig | undefined {
    return this.employees.get(employeeId)
  }

  /**
   * 执行任务 (Multi-Agent模式)
   */
  async executeTask(
    employeeId: string,
    task: Task,
    onProgress?: (chunk: string) => void
  ): Promise<TaskResult> {
    const employee = this.getEmployee(employeeId)

    if (!employee) {
      throw new Error(`员工不存在: ${employeeId}`)
    }

    const startTime = Date.now()

    try {
      // 构建Claude CLI命令
      const args = [
        '--print',                                  // 非交互模式
        '--output-format', 'json',                  // JSON输出
        '--dangerously-skip-permissions',           // 跳过权限检查
      ]

      // 系统Prompt(员工人设)
      args.push('--append-system-prompt', employee.systemPrompt)

      // 允许的工具
      if (employee.allowedTools.length > 0) {
        args.push('--allowed-tools', ...employee.allowedTools)
      }

      // 禁止的工具
      if (employee.disallowedTools && employee.disallowedTools.length > 0) {
        args.push('--disallowed-tools', ...employee.disallowedTools)
      }

      // MCP配置
      if (employee.mcpConfigPath) {
        args.push('--mcp-config', employee.mcpConfigPath)
      }

      // Session ID(隔离会话)
      args.push('--session-id', `${task.id}_${employeeId}`)

      // 任务描述
      const prompt = this.buildTaskPrompt(task)
      args.push(prompt)

      // 执行Claude CLI
      const { stdout, stderr } = await execa('claude', args, {
        cwd: task.workDir,
        env: process.env
      })

      const duration = Date.now() - startTime

      // 解析输出
      let output = stdout
      try {
        const json = JSON.parse(stdout)
        output = json.content || stdout
      } catch {
        // 如果不是JSON,直接使用原始输出
      }

      return {
        taskId: task.id,
        success: true,
        output,
        error: stderr || undefined,
        duration
      }

    } catch (error: any) {
      const duration = Date.now() - startTime

      return {
        taskId: task.id,
        success: false,
        output: '',
        error: error.message,
        duration
      }
    }
  }

  /**
   * 构建任务Prompt
   */
  private buildTaskPrompt(task: Task): string {
    return `
## 当前任务
${task.description}

## 任务要求
- 任务名称: ${task.name}
- 任务类型: ${task.type}
- 工作目录: ${task.workDir}
${task.expectedOutput ? `- 期望输出: ${task.expectedOutput}` : ''}

## 工作指南
1. 仔细分析任务要求
2. 使用合适的工具完成任务
3. 确保输出完整且准确
4. 将结果保存到工作目录

请开始执行任务。
    `.trim()
  }

  /**
   * 健康检查
   */
  async checkHealth(employeeId: string): Promise<{
    healthy: boolean
    issues: string[]
  }> {
    const employee = this.getEmployee(employeeId)

    if (!employee) {
      return {
        healthy: false,
        issues: ['员工不存在']
      }
    }

    const issues: string[] = []

    // 检查MCP配置
    if (employee.mcpConfigPath) {
      if (!await fs.pathExists(employee.mcpConfigPath)) {
        issues.push('MCP配置文件不存在')
      }
    }

    // 检查依赖
    if (employee.dependencies?.npm) {
      // TODO: 检查npm依赖是否安装
    }

    return {
      healthy: issues.length === 0,
      issues
    }
  }
}
