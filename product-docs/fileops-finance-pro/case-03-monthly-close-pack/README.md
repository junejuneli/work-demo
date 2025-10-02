# Case 03 · 月结关账包（P&L/BS/附注/打包）

来源: office-buddy finance/case-05-monthly-close-pack

目标
- 从试算表生成损益表/（简化）资产负债表与附注，并统一打包。

输入
- 试算表: product-docs/office-buddy-cases/finance/attachments/close/trial_balance_2025-09.csv
- 口径: product-docs/office-buddy-cases/finance/attachments/close/policy.md
- 输出目录建议: fin_output/close_2025-09/

输出与验收
- pnl_2025-09.csv: 收入=12000；费用=9500；净利=2500
- bs_2025-09.csv: 简化列示
- notes_2025-09.md: 含差异摘要
- close_package_2025-09.zip

可能的用户发问
- 多会计科目映射？期初结转与损益结转如何处理？

可能用到的工具
- CSV 聚合、模板渲染、zip 打包
