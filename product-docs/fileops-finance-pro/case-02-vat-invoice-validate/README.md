# Case 02 · 发票白名单与价税校验

来源: office-buddy finance/case-04-vat-invoice-validate

目标
- 校验供应商白名单、价税合计与重复发票，输出无效清单。

输入
- 发票: product-docs/office-buddy-cases/finance/attachments/invoices/invoices_2025-09.csv
- 白名单: product-docs/office-buddy-cases/finance/attachments/invoices/whitelist.json
- 输出目录建议: fin_output/invoices_2025-09/

输出与验收
- invoice_validated.csv: 逐票结果
- invalid_list.csv: 仅 INV-003（duplicate）

可能的用户发问
- 是否允许价税四舍五入误差？供应商名称模糊匹配如何处理？

可能用到的工具
- CSV/JSON 解析、键去重、金额校验、结果分流导出
