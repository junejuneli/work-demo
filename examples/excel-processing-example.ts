/**
 * Excel处理示例 - 展示AI Agent如何使用ExcelJS处理Excel文件
 *
 * 场景：小数（数据分析师）处理销售数据Excel
 */

import { AIExcelHelper, analyzeExcelFile } from '../src/main/utils/excel-helper'
import * as path from 'path'

/**
 * 示例1：分析销售数据
 */
async function example1_analyzeSalesData() {
  console.log('=== 示例1：分析销售数据 ===\n')

  const helper = new AIExcelHelper()

  // 1. 读取Excel文件
  await helper.readFile('./test-data/sales.xlsx')

  // 2. 获取工作表列表
  const sheets = helper.getSheetNames()
  console.log(`发现 ${sheets.length} 个工作表:`, sheets)

  // 3. 分析数据
  const analysis = helper.analyzeData('销售数据')
  console.log('\n数据分析结果:')
  console.log(analysis.summary)

  // 4. 提取数据
  const sheetData = helper.getSheetData('销售数据')
  console.log(`\n数据预览 (前3行):`)
  console.log('表头:', sheetData.headers)
  sheetData.rows.slice(0, 3).forEach((row, index) => {
    console.log(`第${index + 1}行:`, row)
  })

  return { helper, sheetData, analysis }
}

/**
 * 示例2：生成分析报告
 */
async function example2_generateReport() {
  console.log('\n\n=== 示例2：生成分析报告 ===\n')

  const helper = new AIExcelHelper()

  // 1. 创建新工作簿
  helper.createWorkbook()
  helper.addSheet('销售分析报告')

  // 2. 写入表头
  const headers = ['月份', '销售额', '完成率', '排名']
  helper.writeHeaders('销售分析报告', headers)

  // 3. 写入数据
  const data = [
    ['1月', 120000, 0.85, 3],
    ['2月', 150000, 1.05, 1],
    ['3月', 135000, 0.95, 2],
    ['4月', 118000, 0.82, 4]
  ]
  helper.writeRows('销售分析报告', data)

  // 4. 格式化数据
  helper.setNumberFormat('销售分析报告', 2, 'currency')  // B列：货币格式
  helper.setNumberFormat('销售分析报告', 3, 'percentage')  // C列：百分比格式
  helper.setNumberFormat('销售分析报告', 4, 'integer')  // D列：整数格式

  // 5. 自动调整列宽
  helper.autoFitColumns('销售分析报告')

  // 6. 添加条件格式（突出显示高销售额）
  helper.addConditionalFormatting('销售分析报告', 'B2:B5', 'top10')

  // 7. 保存文件
  const outputPath = './output/sales_report.xlsx'
  await helper.saveFile(outputPath)

  console.log(`✅ 报告已生成: ${outputPath}`)
}

/**
 * 示例3：数据透视分析
 */
async function example3_pivotAnalysis() {
  console.log('\n\n=== 示例3：数据透视分析 ===\n')

  const helper = new AIExcelHelper()
  await helper.readFile('./test-data/sales.xlsx')

  // 获取原始数据
  const sheetData = helper.getSheetData('销售数据')

  // 按地区汇总销售额
  const pivot = helper.createPivotSummary(
    sheetData,
    '地区',      // 分组列
    '销售额',    // 聚合列
    'sum'       // 聚合函数
  )

  console.log('按地区汇总销售额:')
  pivot.forEach(item => {
    console.log(`  ${item.group}: ¥${item.value.toLocaleString()}`)
  })

  // 生成透视报告
  helper.createWorkbook()
  helper.addSheet('地区销售统计')

  const pivotHeaders = ['地区', '总销售额']
  helper.writeHeaders('地区销售统计', pivotHeaders)

  const pivotRows = pivot.map(item => [item.group, item.value])
  helper.writeRows('地区销售统计', pivotRows)

  helper.setNumberFormat('地区销售统计', 2, 'currency')
  helper.autoFitColumns('地区销售统计')

  await helper.saveFile('./output/region_pivot.xlsx')
  console.log('✅ 透视报告已生成')
}

/**
 * 示例4：快捷方法使用
 */
async function example4_quickMethods() {
  console.log('\n\n=== 示例4：快捷方法 ===\n')

  // 快速分析
  const analysis = await analyzeExcelFile('./test-data/sales.xlsx')
  console.log('快速分析结果:')
  console.log(analysis.summary)
}

/**
 * 示例5：AI Agent完整工作流
 *
 * 模拟小数（AI Agent）接收任务并处理
 */
async function example5_aiAgentWorkflow() {
  console.log('\n\n=== 示例5：AI Agent完整工作流 ===\n')

  // 模拟Linda分配的任务
  const task = {
    description: '分析Q1销售数据，找出TOP3地区，生成分析报告',
    inputFile: './test-data/sales.xlsx',
    outputDir: './output'
  }

  console.log(`📋 任务: ${task.description}`)
  console.log(`📂 输入文件: ${task.inputFile}\n`)

  // 小数开始工作
  console.log('🤖 小数: 收到任务，开始处理...\n')

  const helper = new AIExcelHelper()

  try {
    // Step 1: 读取数据
    console.log('📖 Step 1: 读取数据')
    await helper.readFile(task.inputFile)
    const sheetData = helper.getSheetData()
    console.log(`   ✅ 读取成功: ${sheetData.rowCount}行数据\n`)

    // Step 2: 分析数据
    console.log('📊 Step 2: 分析数据')
    const pivot = helper.createPivotSummary(sheetData, '地区', '销售额', 'sum')
    const top3 = pivot.slice(0, 3)
    console.log('   TOP3地区:')
    top3.forEach((item, index) => {
      console.log(`     ${index + 1}. ${item.group}: ¥${item.value.toLocaleString()}`)
    })
    console.log()

    // Step 3: 生成报告
    console.log('📝 Step 3: 生成分析报告')
    helper.createWorkbook()

    // 添加"原始数据"工作表
    helper.addSheet('原始数据')
    helper.writeHeaders('原始数据', sheetData.headers)
    helper.writeRows('原始数据', sheetData.rows)
    helper.autoFitColumns('原始数据')

    // 添加"TOP3地区"工作表
    helper.addSheet('TOP3地区')
    helper.writeHeaders('TOP3地区', ['排名', '地区', '销售额', '占比'])

    const totalSales = pivot.reduce((sum, item) => sum + item.value, 0)
    const top3Rows = top3.map((item, index) => [
      index + 1,
      item.group,
      item.value,
      item.value / totalSales
    ])
    helper.writeRows('TOP3地区', top3Rows)
    helper.setNumberFormat('TOP3地区', 3, 'currency')
    helper.setNumberFormat('TOP3地区', 4, 'percentage')
    helper.autoFitColumns('TOP3地区')

    // 添加条件格式（高亮最高销售额）
    helper.addConditionalFormatting('TOP3地区', 'C2:C4', 'top10')

    // 添加"分析总结"工作表
    helper.addSheet('分析总结')
    const summaryHeaders = ['指标', '数值']
    helper.writeHeaders('分析总结', summaryHeaders)

    const summaryData = [
      ['Q1总销售额', totalSales],
      ['TOP1地区', top3[0].group],
      ['TOP1销售额', top3[0].value],
      ['TOP1占比', top3[0].value / totalSales],
      ['数据行数', sheetData.rowCount],
      ['分析日期', new Date().toLocaleDateString()]
    ]
    helper.writeRows('分析总结', summaryData)
    helper.setNumberFormat('分析总结', 2, 'decimal')
    helper.autoFitColumns('分析总结')

    // 保存报告
    const outputPath = path.join(task.outputDir, 'Q1_sales_analysis.xlsx')
    await helper.saveFile(outputPath)

    console.log(`   ✅ 报告已生成: ${outputPath}\n`)

    // Step 4: 总结
    console.log('✨ 任务完成总结:')
    console.log(`   • 分析了 ${sheetData.rowCount} 行销售数据`)
    console.log(`   • 找出TOP3地区: ${top3.map(t => t.group).join('、')}`)
    console.log(`   • 生成了包含3个工作表的分析报告`)
    console.log(`   • 使用了货币格式、百分比格式、条件格式`)
    console.log(`   • 报告已保存到: ${outputPath}`)

  } catch (error: any) {
    console.error('❌ 处理失败:', error.message)
  }
}

/**
 * 运行所有示例
 */
async function runAllExamples() {
  try {
    await example1_analyzeSalesData()
    await example2_generateReport()
    await example3_pivotAnalysis()
    await example4_quickMethods()
    await example5_aiAgentWorkflow()

    console.log('\n\n🎉 所有示例运行完成!')
  } catch (error: any) {
    console.error('❌ 错误:', error.message)
  }
}

// 运行示例
if (require.main === module) {
  runAllExamples()
}

/**
 * 🎓 学习要点:
 *
 * 1. ExcelJS vs SheetJS
 *    ✅ ExcelJS: API更友好，AI更容易使用
 *    ✅ ExcelJS: 支持完整格式化（免费）
 *    ⚠️ SheetJS: 性能更好但免费版功能少
 *
 * 2. AI友好的设计
 *    ✅ 语义化的方法名 (writeHeaders, autoFitColumns)
 *    ✅ 清晰的类型定义 (TypeScript)
 *    ✅ 统一的错误处理
 *
 * 3. 实际应用场景
 *    ✅ 数据分析：读取、分析、统计
 *    ✅ 报告生成：写入、格式化、美化
 *    ✅ 数据透视：分组、聚合、排序
 *
 * 4. 性能考虑
 *    ⚠️ ExcelJS处理<20MB文件性能良好
 *    ⚠️ 超大文件建议使用SheetJS或流式处理
 *
 * 5. 与AI Agent集成
 *    ✅ 封装复杂操作为简单方法
 *    ✅ 提供默认样式和格式
 *    ✅ 自动化常见任务
 */

export {
  example1_analyzeSalesData,
  example2_generateReport,
  example3_pivotAnalysis,
  example4_quickMethods,
  example5_aiAgentWorkflow
}
