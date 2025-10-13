/**
 * 使用示例 - 如何使用Linda和EmployeeManager
 *
 * 这个文件展示了如何让Linda处理用户请求并调度员工完成任务
 */

import * as path from 'path'
import * as os from 'os'
import { EmployeeManager } from './employee/EmployeeManager'
import { LindaEngine } from './linda/LindaEngine'

async function main() {
  console.log('=== Linda文秘助手演示 ===\n')

  // 1. 初始化EmployeeManager
  const employeesDir = path.join(__dirname, '../../employees')
  const employeeManager = new EmployeeManager(employeesDir)

  console.log('1. 加载员工配置...')
  await employeeManager.loadAllEmployees()
  console.log('   ✅ 员工已加载\n')

  // 2. 初始化Linda引擎
  const workGroupsDir = path.join(os.homedir(), 'Documents/我的AI公司')
  const linda = new LindaEngine(employeeManager, workGroupsDir)

  // 3. 模拟用户请求
  console.log('2. 用户请求:')
  const userRequest = {
    text: '帮我总结这个PDF文档的主要内容,并生成一个Markdown格式的摘要',
    files: [
      {
        name: 'report.pdf',
        path: '/path/to/report.pdf',  // 实际使用时替换为真实路径
        size: 1024 * 1024 * 2,  // 2MB
        type: 'application/pdf'
      }
    ]
  }
  console.log(`   需求: ${userRequest.text}`)
  console.log(`   文件: ${userRequest.files[0].name}\n`)

  // 4. Linda处理请求
  console.log('3. Linda开始工作...\n')
  const workGroup = await linda.processRequest(userRequest)

  console.log('4. 工作群已创建:')
  console.log(`   名称: ${workGroup.name}`)
  console.log(`   ID: ${workGroup.id}`)
  console.log(`   路径: ${workGroup.folderPath}`)
  console.log(`   任务数: ${workGroup.tasks.length}\n`)

  console.log('5. 任务列表:')
  workGroup.tasks.forEach((task, index) => {
    console.log(`   ${index + 1}. ${task.name}`)
    console.log(`      类型: ${task.type}`)
    console.log(`      描述: ${task.description}`)
  })

  console.log('\n✅ 演示完成!')
  console.log(`\n💡 提示: 查看工作群文件夹查看结果:`)
  console.log(`   ${workGroup.folderPath}`)
}

// 运行示例
if (require.main === module) {
  main().catch(error => {
    console.error('❌ 错误:', error.message)
    process.exit(1)
  })
}

/**
 * 🎯 核心流程总结:
 *
 * 1. 用户输入需求 + 上传文件
 *    ↓
 * 2. Linda分析需求 (调用Claude CLI)
 *    - 理解用户意图
 *    - 识别文件类型
 *    - 拆解任务
 *    - 匹配合适的员工
 *    ↓
 * 3. 创建工作群(对应一个文件夹)
 *    ↓
 * 4. 每个员工独立执行任务 (Multi-Agent)
 *    - 小文处理PDF
 *    - 小笔撰写摘要
 *    - 等等...
 *    ↓
 * 5. Linda汇总结果并反馈给用户
 *
 * ✨ 关键特性:
 * - 每个员工都是独立的Claude CLI进程
 * - 完全的工作可见性(在UI中显示每个员工的工作过程)
 * - 工作群=文件夹,所有文件都可以在OS中直接查看
 * - 可插拔的员工系统(通过JSON配置添加新员工)
 */

export { main as runExample }
