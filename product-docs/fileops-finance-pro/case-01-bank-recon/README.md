# Case 01 · 银行对账与未达项

来源: office-buddy finance/case-03-bank-reconciliation

目标
- 匹配银行流水与 ERP 总账，输出逐项匹配结果与未达项汇总。

输入
- 银行流水: product-docs/office-buddy-cases/finance/attachments/bank/stmt_2025-09.csv
- 账面凭证: product-docs/office-buddy-cases/finance/attachments/erp/ledger_2025-09.csv
- 输出目录建议: fin_output/bank_recon_2025-09/

输出与验收
- bank_recon_2025-09.csv: 列 [source,item,date,amount,match_key,status,matched_doc_no]
- recon_summary.md: 匹配率、银行未达=1（Opening Balance）、账面未达=0

可能的用户发问
- 日期/金额容差如何配置？描述字段需不需要正则清洗？

可能用到的工具
- CSV 解析与 join、字符串规范化（去空格/大小写）、日期容差匹配、聚合统计
