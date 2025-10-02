# Case 09 · 供应商对账单核对（对 ERP 明细）

目标
- 对齐供应商对账单与内部 ERP 应付明细，输出差异清单。

输入
- 供应商对账: product-docs/fileops-finance-pro/attachments/vendor_statement_acme.csv
- 内部明细: product-docs/office-buddy-cases/finance/attachments/invoices/invoices_2025-09.csv
- 输出目录建议: fin_output/vendor_recon_2025-09/

输出与验收
- vendor_recon.csv: 列 [reference,vendor,amount,ledger_match,issues[]]
- 期望: INV-001/002/004 均能匹配；无金额差异；无多记/漏记

可能的用户发问
- 供应商名称大小写/空格不一致如何处理？不同币种如何折算？

可能用到的工具
- CSV join、字段归一化、差异检测
