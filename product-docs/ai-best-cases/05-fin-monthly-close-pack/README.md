# 05 · 月结关账包生成（P&L/BS/附注/打包）

来源用例: product-docs/office-buddy-cases/finance/case-05-monthly-close-pack.md

目标
- 基于试算表生成损益表、（简化）资产负债表与附注并打包归档。

输入
- 试算表：attachments/close/trial_balance_2025-09.csv
- 口径说明：attachments/close/policy.md
- 输出目录建议：fin_output/close_2025-09/

输出与验收
- pnl_2025-09.csv：收入=12000；费用=9500；净利=2500
- bs_2025-09.csv：简化列示（示例）
- notes_2025-09.md：含预算/对账差异摘要
- 压缩包：close_package_2025-09.zip

可能的用户发问
- 是否支持多会计科目映射与期初余额？附注可否引用其它用例结果？

可能用到的工具
- CSV 聚合、会计口径映射、Markdown 生成、zip 打包
