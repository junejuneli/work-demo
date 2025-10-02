# Case 08 · 发票/小票 OCR 文本分类与报销映射

目标
- 读取 OCR 文本（示例用 txt 代替），归类为报销类目并生成报销导入文件。

输入
- OCR 文本: product-docs/fileops-finance-pro/attachments/receipts/*.txt
- 输出目录建议: fin_output/receipts_2025-09/

输出与验收
- receipts_classified.csv: 列 [merchant,date,amount,category]
- expense_import.csv: 列 [employee_id,category,amount,date,remark]（示例可用占位员工）
- 期望: CoffeeBar→餐饮；TaxiCo→出行；金额与日期与文本一致

可能的用户发问
- OCR 结果脏数据如何纠错？如何映射到内部类目码？

可能用到的工具
- 文本解析、模式匹配/正则、CSV 导出
