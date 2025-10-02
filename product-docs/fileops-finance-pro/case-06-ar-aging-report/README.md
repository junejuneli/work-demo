# Case 06 · AR 账龄分析与催款清单

目标
- 读取应收未清项，输出账龄分桶与催款清单。

输入
- 应收账款: product-docs/fileops-finance-pro/attachments/ar_open_items.csv
- 输出目录建议: fin_output/ar_aging_2025-10/

输出与验收
- ar_aging_2025-10.csv: 列 [customer,amount,bucket]，分桶: 0-30/31-60/61-90/90+
- dunning_list.md: 按从旧到新列出需催款的客户与发票
- 期望: AR-0009 属于 90+；AR-0008 属于 61-90；AR-0007 属于 31-60（以 2025-10-01 为基准日）

可能的用户发问
- 基准日期可否指定？多币种如何换算？

可能用到的工具
- CSV 解析、日期/账龄计算、Markdown 清单
