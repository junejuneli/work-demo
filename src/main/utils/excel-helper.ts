/**
 * AI友好的Excel处理工具类
 *
 * 基于 ExcelJS 封装，让AI Agent可以轻松处理Excel文件
 * 设计原则：语义化、易理解、防错
 */

import ExcelJS from 'exceljs'
import * as path from 'path'
import * as fs from 'fs-extra'

/**
 * 数据分析结果
 */
export interface DataAnalysis {
  rowCount: number
  columnCount: number
  columns: Array<{
    name: string
    type: 'number' | 'string' | 'date' | 'formula' | 'mixed'
    stats?: {
      sum?: number
      avg?: number
      min?: number
      max?: number
      count: number
      nullCount: number
    }
  }>
  summary: string
}

/**
 * Excel工作表数据
 */
export interface SheetData {
  name: string
  rowCount: number
  columnCount: number
  headers: string[]
  rows: any[][]
}

/**
 * AI友好的Excel助手类
 */
export class AIExcelHelper {
  private workbook: ExcelJS.Workbook

  constructor() {
    this.workbook = new ExcelJS.Workbook()
  }

  // ========== 读取功能 ==========

  /**
   * 读取Excel文件
   * @param filePath Excel文件路径
   * @returns 文件是否读取成功
   */
  async readFile(filePath: string): Promise<boolean> {
    try {
      await this.workbook.xlsx.readFile(filePath)
      return true
    } catch (error: any) {
      throw new Error(`无法读取Excel文件: ${error.message}`)
    }
  }

  /**
   * 获取所有工作表名称
   * @returns 工作表名称数组
   */
  getSheetNames(): string[] {
    return this.workbook.worksheets.map(ws => ws.name)
  }

  /**
   * 获取工作表数据（AI友好格式）
   * @param sheetName 工作表名称（可选，默认第一个）
   * @returns 结构化的数据
   */
  getSheetData(sheetName?: string): SheetData {
    const worksheet = sheetName
      ? this.workbook.getWorksheet(sheetName)
      : this.workbook.worksheets[0]

    if (!worksheet) {
      throw new Error(`工作表不存在: ${sheetName}`)
    }

    // 提取表头
    const headers: string[] = []
    const firstRow = worksheet.getRow(1)
    firstRow.eachCell((cell, colNumber) => {
      headers[colNumber - 1] = String(cell.value || `Column${colNumber}`)
    })

    // 提取数据行
    const rows: any[][] = []
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return // 跳过表头

      const rowData: any[] = []
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        rowData[colNumber - 1] = this.getCellValue(cell)
      })
      rows.push(rowData)
    })

    return {
      name: worksheet.name,
      rowCount: worksheet.rowCount,
      columnCount: worksheet.columnCount,
      headers,
      rows
    }
  }

  /**
   * 分析数据（提供统计信息）
   * @param sheetName 工作表名称
   * @returns 数据分析结果
   */
  analyzeData(sheetName?: string): DataAnalysis {
    const sheetData = this.getSheetData(sheetName)
    const worksheet = sheetName
      ? this.workbook.getWorksheet(sheetName)
      : this.workbook.worksheets[0]

    if (!worksheet) {
      throw new Error(`工作表不存在`)
    }

    // 分析每一列
    const columns = sheetData.headers.map((header, colIndex) => {
      const columnValues = sheetData.rows.map(row => row[colIndex])
      const type = this.detectColumnType(columnValues)
      const stats = type === 'number' ? this.calculateStats(columnValues) : undefined

      return {
        name: header,
        type,
        stats
      }
    })

    // 生成摘要
    const summary = this.generateSummary(sheetData, columns)

    return {
      rowCount: sheetData.rowCount,
      columnCount: sheetData.columnCount,
      columns,
      summary
    }
  }

  // ========== 写入功能 ==========

  /**
   * 创建新的工作簿
   */
  createWorkbook(): void {
    this.workbook = new ExcelJS.Workbook()
    this.workbook.creator = 'AI Excel Assistant'
    this.workbook.created = new Date()
  }

  /**
   * 添加工作表
   * @param sheetName 工作表名称
   * @returns 是否添加成功
   */
  addSheet(sheetName: string): boolean {
    try {
      this.workbook.addWorksheet(sheetName)
      return true
    } catch (error) {
      return false
    }
  }

  /**
   * 写入表头（自动格式化）
   * @param sheetName 工作表名称
   * @param headers 表头数组
   */
  writeHeaders(sheetName: string, headers: string[]): void {
    const worksheet = this.workbook.getWorksheet(sheetName)
    if (!worksheet) {
      throw new Error(`工作表不存在: ${sheetName}`)
    }

    // 写入表头
    worksheet.addRow(headers)

    // 自动格式化表头
    const headerRow = worksheet.getRow(1)
    headerRow.font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } }
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }
    }
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' }
    headerRow.height = 20

    // 设置边框
    headers.forEach((_, colIndex) => {
      const cell = headerRow.getCell(colIndex + 1)
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      }
    })
  }

  /**
   * 写入数据行
   * @param sheetName 工作表名称
   * @param rows 数据行数组
   */
  writeRows(sheetName: string, rows: any[][]): void {
    const worksheet = this.workbook.getWorksheet(sheetName)
    if (!worksheet) {
      throw new Error(`工作表不存在: ${sheetName}`)
    }

    rows.forEach(rowData => {
      const row = worksheet.addRow(rowData)

      // 添加边框
      row.eachCell((cell, colNumber) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        }
      })
    })
  }

  /**
   * 自动调整列宽
   * @param sheetName 工作表名称
   */
  autoFitColumns(sheetName: string): void {
    const worksheet = this.workbook.getWorksheet(sheetName)
    if (!worksheet) return

    worksheet.columns.forEach(column => {
      let maxLength = 10 // 最小宽度
      column.eachCell({ includeEmpty: true }, cell => {
        const cellValue = String(cell.value || '')
        maxLength = Math.max(maxLength, cellValue.length)
      })
      column.width = Math.min(maxLength + 2, 50) // 最大50
    })
  }

  /**
   * 设置数字格式
   * @param sheetName 工作表名称
   * @param columnIndex 列索引（从1开始）
   * @param format 格式类型
   */
  setNumberFormat(
    sheetName: string,
    columnIndex: number,
    format: 'currency' | 'percentage' | 'decimal' | 'integer'
  ): void {
    const worksheet = this.workbook.getWorksheet(sheetName)
    if (!worksheet) return

    const formatMap = {
      currency: '¥#,##0.00',
      percentage: '0.00%',
      decimal: '#,##0.00',
      integer: '#,##0'
    }

    const column = worksheet.getColumn(columnIndex)
    column.numFmt = formatMap[format]
  }

  /**
   * 添加条件格式（突出显示）
   * @param sheetName 工作表名称
   * @param range 范围，如 'B2:B100'
   * @param type 类型
   */
  addConditionalFormatting(
    sheetName: string,
    range: string,
    type: 'top10' | 'bottom10' | 'aboveAverage' | 'belowAverage'
  ): void {
    const worksheet = this.workbook.getWorksheet(sheetName)
    if (!worksheet) return

    // ExcelJS的条件格式API
    // 这里简化处理，实际可以根据需求扩展
    worksheet.addConditionalFormatting({
      ref: range,
      rules: [
        {
          type: type === 'top10' ? 'top10' : type === 'bottom10' ? 'top10' : 'aboveAverage',
          priority: 1,
          style: {
            fill: {
              type: 'pattern',
              pattern: 'solid',
              bgColor: { argb: type.includes('top') || type === 'aboveAverage' ? 'FF90EE90' : 'FFFF6B6B' }
            }
          },
          ...(type.includes('10') && { rank: 10, bottom: type === 'bottom10' })
        }
      ]
    })
  }

  /**
   * 保存文件
   * @param outputPath 输出路径
   */
  async saveFile(outputPath: string): Promise<void> {
    try {
      await fs.ensureDir(path.dirname(outputPath))
      await this.workbook.xlsx.writeFile(outputPath)
    } catch (error: any) {
      throw new Error(`无法保存Excel文件: ${error.message}`)
    }
  }

  // ========== 高级功能 ==========

  /**
   * 生成数据透视摘要（简化版）
   * @param sheetData 原始数据
   * @param groupBy 分组列
   * @param aggregateColumn 聚合列
   * @param aggregateFunction 聚合函数
   * @returns 透视结果
   */
  createPivotSummary(
    sheetData: SheetData,
    groupBy: string,
    aggregateColumn: string,
    aggregateFunction: 'sum' | 'avg' | 'count' | 'max' | 'min'
  ): Array<{ group: string; value: number }> {
    const groupIndex = sheetData.headers.indexOf(groupBy)
    const aggIndex = sheetData.headers.indexOf(aggregateColumn)

    if (groupIndex === -1 || aggIndex === -1) {
      throw new Error(`列不存在: ${groupBy} 或 ${aggregateColumn}`)
    }

    // 分组聚合
    const grouped = new Map<string, number[]>()
    sheetData.rows.forEach(row => {
      const groupValue = String(row[groupIndex] || 'Unknown')
      const aggValue = Number(row[aggIndex]) || 0

      if (!grouped.has(groupValue)) {
        grouped.set(groupValue, [])
      }
      grouped.get(groupValue)!.push(aggValue)
    })

    // 计算聚合值
    const result: Array<{ group: string; value: number }> = []
    grouped.forEach((values, group) => {
      let value = 0
      switch (aggregateFunction) {
        case 'sum':
          value = values.reduce((a, b) => a + b, 0)
          break
        case 'avg':
          value = values.reduce((a, b) => a + b, 0) / values.length
          break
        case 'count':
          value = values.length
          break
        case 'max':
          value = Math.max(...values)
          break
        case 'min':
          value = Math.min(...values)
          break
      }
      result.push({ group, value })
    })

    return result.sort((a, b) => b.value - a.value)
  }

  // ========== 私有工具方法 ==========

  /**
   * 获取单元格值（统一处理）
   */
  private getCellValue(cell: ExcelJS.Cell): any {
    if (cell.formula) {
      return cell.result || cell.formula
    }
    if (cell.value && typeof cell.value === 'object') {
      return String(cell.value)
    }
    return cell.value
  }

  /**
   * 检测列类型
   */
  private detectColumnType(values: any[]): 'number' | 'string' | 'date' | 'formula' | 'mixed' {
    const nonNullValues = values.filter(v => v != null && v !== '')
    if (nonNullValues.length === 0) return 'string'

    const types = new Set(nonNullValues.map(v => typeof v))

    if (types.size === 1) {
      const type = Array.from(types)[0]
      if (type === 'number') return 'number'
      if (type === 'string') {
        // 检查是否是日期格式
        const datePattern = /^\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4}/
        if (nonNullValues.every(v => datePattern.test(String(v)))) {
          return 'date'
        }
        return 'string'
      }
    }

    return 'mixed'
  }

  /**
   * 计算统计信息
   */
  private calculateStats(values: any[]): {
    sum: number
    avg: number
    min: number
    max: number
    count: number
    nullCount: number
  } {
    const numbers = values.filter(v => typeof v === 'number' && !isNaN(v))
    const nullCount = values.length - numbers.length

    if (numbers.length === 0) {
      return { sum: 0, avg: 0, min: 0, max: 0, count: 0, nullCount }
    }

    const sum = numbers.reduce((a, b) => a + b, 0)
    const avg = sum / numbers.length
    const min = Math.min(...numbers)
    const max = Math.max(...numbers)

    return { sum, avg, min, max, count: numbers.length, nullCount }
  }

  /**
   * 生成数据摘要
   */
  private generateSummary(sheetData: SheetData, columns: DataAnalysis['columns']): string {
    const summary: string[] = []

    summary.push(`数据概览:`)
    summary.push(`- 工作表: ${sheetData.name}`)
    summary.push(`- 总行数: ${sheetData.rowCount} (含表头)`)
    summary.push(`- 总列数: ${sheetData.columnCount}`)
    summary.push(``)

    summary.push(`列信息:`)
    columns.forEach((col, index) => {
      summary.push(`${index + 1}. ${col.name} (${col.type})`)
      if (col.stats) {
        summary.push(`   - 总和: ${col.stats.sum.toFixed(2)}`)
        summary.push(`   - 平均: ${col.stats.avg.toFixed(2)}`)
        summary.push(`   - 最小: ${col.stats.min.toFixed(2)}`)
        summary.push(`   - 最大: ${col.stats.max.toFixed(2)}`)
        summary.push(`   - 有效值: ${col.stats.count}`)
      }
    })

    return summary.join('\n')
  }
}

/**
 * 快捷方法：分析Excel文件
 */
export async function analyzeExcelFile(filePath: string): Promise<DataAnalysis> {
  const helper = new AIExcelHelper()
  await helper.readFile(filePath)
  return helper.analyzeData()
}

/**
 * 快捷方法：生成简单报告
 */
export async function generateSimpleReport(
  data: any[][],
  headers: string[],
  outputPath: string
): Promise<void> {
  const helper = new AIExcelHelper()
  helper.createWorkbook()
  helper.addSheet('Report')
  helper.writeHeaders('Report', headers)
  helper.writeRows('Report', data)
  helper.autoFitColumns('Report')
  await helper.saveFile(outputPath)
}
