# Excel处理快速上手指南

> 为AI文件处理助手准备的ExcelJS使用指南

## 🎯 快速结论

**推荐使用：ExcelJS** ✅

**一句话总结**：ExcelJS的API更友好、功能更完整（免费）、TypeScript支持更好，非常适合AI Agent使用。

---

## 📦 安装

```bash
# 推荐：使用pnpm
pnpm add exceljs

# 或者npm
npm install exceljs

# 或者yarn
yarn add exceljs
```

**包大小**：~8MB（可接受）
**依赖项**：无外部依赖

---

## 🚀 5分钟快速上手

### 1. 读取Excel文件

```typescript
import ExcelJS from 'exceljs'

const workbook = new ExcelJS.Workbook()
await workbook.xlsx.readFile('data.xlsx')

// 获取第一个工作表
const worksheet = workbook.worksheets[0]

// 遍历所有行
worksheet.eachRow((row, rowNumber) => {
  console.log(`第${rowNumber}行:`, row.values)
})
```

### 2. 写入Excel文件

```typescript
const workbook = new ExcelJS.Workbook()
const worksheet = workbook.addWorksheet('我的工作表')

// 添加表头
worksheet.addRow(['姓名', '年龄', '城市'])

// 添加数据
worksheet.addRow(['张三', 25, '北京'])
worksheet.addRow(['李四', 30, '上海'])

// 保存文件
await workbook.xlsx.writeFile('output.xlsx')
```

### 3. 格式化单元格

```typescript
// 设置表头样式
const headerRow = worksheet.getRow(1)
headerRow.font = { bold: true, size: 14 }
headerRow.fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF4472C4' }
}

// 设置数字格式
worksheet.getColumn(2).numFmt = '¥#,##0.00'  // 货币格式
worksheet.getColumn(3).numFmt = '0.00%'      // 百分比格式

// 自动调整列宽
worksheet.columns.forEach(column => {
  column.width = 15
})
```

---

## 🤖 AI友好的封装使用

我们已经为你创建了AI友好的工具类：`AIExcelHelper`

### 使用封装类

```typescript
import { AIExcelHelper } from '../src/main/utils/excel-helper'

const helper = new AIExcelHelper()

// 1. 分析Excel文件
await helper.readFile('data.xlsx')
const analysis = helper.analyzeData()
console.log(analysis.summary)

// 2. 生成报告
helper.createWorkbook()
helper.addSheet('报告')
helper.writeHeaders('报告', ['月份', '销售额', '增长率'])
helper.writeRows('报告', [
  ['1月', 10000, 0.15],
  ['2月', 12000, 0.20]
])
helper.setNumberFormat('报告', 2, 'currency')
helper.setNumberFormat('报告', 3, 'percentage')
helper.autoFitColumns('报告')
await helper.saveFile('report.xlsx')
```

**优势**：
- ✅ 语义化的方法名
- ✅ 自动格式化
- ✅ 错误处理完善
- ✅ TypeScript类型支持

---

## 📊 常见场景代码片段

### 场景1：读取并分析数据

```typescript
const workbook = new ExcelJS.Workbook()
await workbook.xlsx.readFile('sales.xlsx')
const worksheet = workbook.worksheets[0]

// 计算总销售额
let totalSales = 0
worksheet.eachRow((row, rowNumber) => {
  if (rowNumber > 1) {  // 跳过表头
    totalSales += Number(row.getCell(2).value) || 0
  }
})

console.log(`总销售额: ¥${totalSales.toLocaleString()}`)
```

### 场景2：生成格式化报告

```typescript
const workbook = new ExcelJS.Workbook()
const worksheet = workbook.addWorksheet('销售报告')

// 添加标题行
const titleRow = worksheet.addRow(['Q1 销售报告'])
titleRow.font = { size: 18, bold: true }
worksheet.mergeCells('A1:C1')
titleRow.alignment = { horizontal: 'center' }

// 添加空行
worksheet.addRow([])

// 添加数据表头
const headerRow = worksheet.addRow(['产品', '销售额', '完成率'])
headerRow.font = { bold: true }
headerRow.fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFD9D9D9' }
}

// 添加数据
worksheet.addRow(['产品A', 15000, 0.95])
worksheet.addRow(['产品B', 12000, 0.85])
worksheet.addRow(['产品C', 18000, 1.05])

// 格式化
worksheet.getColumn(2).numFmt = '¥#,##0.00'
worksheet.getColumn(3).numFmt = '0.00%'

// 添加条件格式（完成率>100%高亮）
worksheet.addConditionalFormatting({
  ref: 'C4:C6',
  rules: [{
    type: 'cellIs',
    operator: 'greaterThan',
    formulae: [1],
    style: {
      fill: {
        type: 'pattern',
        pattern: 'solid',
        bgColor: { argb: 'FF90EE90' }
      }
    }
  }]
})

await workbook.xlsx.writeFile('sales_report.xlsx')
```

### 场景3：数据透视

```typescript
const workbook = new ExcelJS.Workbook()
await workbook.xlsx.readFile('data.xlsx')
const worksheet = workbook.worksheets[0]

// 按地区分组统计
const regionSales = new Map<string, number>()

worksheet.eachRow((row, rowNumber) => {
  if (rowNumber > 1) {
    const region = String(row.getCell(1).value)
    const sales = Number(row.getCell(2).value) || 0

    regionSales.set(region, (regionSales.get(region) || 0) + sales)
  }
})

// 生成透视报告
const pivotWS = workbook.addWorksheet('地区汇总')
pivotWS.addRow(['地区', '总销售额'])

Array.from(regionSales.entries())
  .sort((a, b) => b[1] - a[1])  // 按销售额降序
  .forEach(([region, sales]) => {
    pivotWS.addRow([region, sales])
  })

pivotWS.getColumn(2).numFmt = '¥#,##0.00'
await workbook.xlsx.writeFile('pivot.xlsx')
```

---

## ⚡ 性能优化建议

### 1. 文件大小限制

```typescript
// 检查文件大小
const stats = await fs.stat(filePath)
const sizeMB = stats.size / 1024 / 1024

if (sizeMB > 20) {
  throw new Error('文件过大，建议<20MB')
}
```

### 2. 流式读取（大文件）

```typescript
const workbookReader = new ExcelJS.stream.xlsx.WorkbookReader(filePath)

for await (const worksheetReader of workbookReader) {
  for await (const row of worksheetReader) {
    // 逐行处理，内存占用低
    console.log(row.values)
  }
}
```

### 3. 避免频繁样式设置

```typescript
// ❌ 低效：每个单元格单独设置
worksheet.eachRow(row => {
  row.eachCell(cell => {
    cell.font = { size: 12 }
  })
})

// ✅ 高效：批量设置
worksheet.eachRow(row => {
  row.font = { size: 12 }
})
```

---

## 🎨 常用样式速查

### 字体

```typescript
cell.font = {
  name: 'Arial',
  size: 12,
  bold: true,
  italic: false,
  underline: false,
  color: { argb: 'FFFF0000' }  // 红色
}
```

### 填充

```typescript
cell.fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFFFFF00' }  // 黄色背景
}
```

### 边框

```typescript
cell.border = {
  top: { style: 'thin' },
  left: { style: 'thin' },
  bottom: { style: 'thin' },
  right: { style: 'thin' }
}
```

### 对齐

```typescript
cell.alignment = {
  vertical: 'middle',
  horizontal: 'center',
  wrapText: true  // 自动换行
}
```

### 数字格式

```typescript
column.numFmt = '¥#,##0.00'       // 货币
column.numFmt = '0.00%'           // 百分比
column.numFmt = '#,##0'           // 千分位整数
column.numFmt = '0.00'            // 小数
column.numFmt = 'yyyy-mm-dd'      // 日期
```

---

## ❗ 常见错误和解决方案

### 1. 文件读取失败

```typescript
// ❌ 错误
const workbook = await workbook.xlsx.readFile('not-exist.xlsx')

// ✅ 正确
try {
  await workbook.xlsx.readFile(filePath)
} catch (error) {
  if (error.code === 'ENOENT') {
    console.error('文件不存在')
  } else {
    console.error('文件格式错误')
  }
}
```

### 2. 单元格值为null

```typescript
// ❌ 可能出错
const value = worksheet.getCell('A1').value
console.log(value.toString())  // 如果value是null会崩溃

// ✅ 安全处理
const value = worksheet.getCell('A1').value || 'empty'
console.log(String(value))
```

### 3. 公式vs值

```typescript
const cell = worksheet.getCell('A1')

// 获取公式
console.log(cell.formula)  // "=SUM(B1:B10)"

// 获取计算结果
console.log(cell.result)   // 1500

// 获取显示值（优先结果）
console.log(cell.value)    // 如果有公式返回结果，否则返回原值
```

---

## 🆚 ExcelJS vs SheetJS 速查

| 功能 | ExcelJS | SheetJS (免费) |
|-----|---------|---------------|
| 读取.xlsx | ✅ | ✅ |
| 写入.xlsx | ✅ | ✅ |
| 样式格式化 | ✅ 完整支持 | ❌ 需要Pro |
| 图表支持 | ⚠️ 部分 | ❌ |
| TypeScript | ✅ 内置 | ⚠️ 需要@types |
| API友好度 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ |
| 性能 | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| 包大小 | 8MB | 2MB |
| AI友好度 | 95% | 70% |

**结论**：
- 需要格式化 → ExcelJS ✅
- 超大文件（>50MB） → SheetJS
- 纯数据处理 → 都可以
- AI助手场景 → ExcelJS ✅✅✅

---

## 📚 更多资源

- [ExcelJS GitHub](https://github.com/exceljs/exceljs)
- [完整API文档](https://github.com/exceljs/exceljs#readme)
- [示例代码](../examples/excel-processing-example.ts)
- [AI友好工具类](../src/main/utils/excel-helper.ts)
- [详细对比文档](./EXCEL_LIBRARY_COMPARISON.md)

---

## 💡 最佳实践

1. **文件大小限制**：<20MB推荐ExcelJS，>50MB使用SheetJS
2. **错误处理**：总是用try-catch包裹文件操作
3. **类型安全**：使用TypeScript，避免运行时错误
4. **格式统一**：封装常用样式为预设模板
5. **性能优化**：大文件使用流式处理
6. **用户体验**：显示进度条、提供错误提示

---

**创建日期**: 2025-10-12
**适用于**: AI Excel处理助手
**推荐库**: ExcelJS ✅
