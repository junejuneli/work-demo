# 04 · 发票白名单与价税校验

来源用例: product-docs/office-buddy-cases/finance/case-04-vat-invoice-validate.md

目标
- 对供应商白名单、价税合计与重复进行校验，输出无效发票清单。

输入
- 发票：attachments/invoices/invoices_2025-09.csv
- 白名单：attachments/invoices/whitelist.json
- 输出目录建议：fin_output/invoices_2025-09/

输出与验收
- invoice_validated.csv：记录逐票校验结果
- invalid_list.csv：仅包含 INV-003，Issue 含 duplicate

可能的用户发问
- 是否支持增值税税率不同的边界？如何处理价税四舍五入？

可能用到的工具
- CSV/JSON 解析、重复检测（键策略）、金额校验
