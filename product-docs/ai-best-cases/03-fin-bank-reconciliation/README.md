# 03 · 银行对账与未达项

来源用例: product-docs/office-buddy-cases/finance/case-03-bank-reconciliation.md

目标
- 匹配银行流水与 ERP 总账，生成未达项与对账汇总。

输入
- 银行：attachments/bank/stmt_2025-09.csv
- 账面：attachments/erp/ledger_2025-09.csv
- 输出目录建议：fin_output/bank_recon_2025-09/

输出与验收
- bank_recon_2025-09.csv：包含 matched/unmatched-bank/unmatched-ledger 状态
- recon_summary.md：银行未达=1（Opening Balance），账面未达=0

可能的用户发问
- 描述模糊时如何匹配？能否设置日期容差与金额容差？

可能用到的工具
- CSV 解析、模糊匹配（描述清洗、日期容差）、差异汇总
