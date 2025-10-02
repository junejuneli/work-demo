# Case 05 · AP 付款建议与银行批量文件

目标
- 基于应付未清项，生成付款建议清单与银行批量代付文件（示例格式）。

输入
- 应付账款: product-docs/fileops-finance-pro/attachments/ap_open_items.csv
- 输出目录建议: fin_output/ap_payment_2025-10/

输出与验收
- payment_proposal_2025-10.csv: 列 [vendor,invoice_no,amount,bank_account,priority]
- bank_batch_2025-10.csv: 列 [account,amount,beneficiary,remark]（由 proposal 派生）
- 规则: 所有到期日 ≤ 当月 20 日的发票标记为 `priority=HIGH`

可能的用户发问
- 支持部分付款或折扣吗？不同银行的批量字段如何适配？

可能用到的工具
- CSV 过滤与字段映射、日期处理、文件导出
