# Case 04 · 预算 vs 实际偏差分析

来源: office-buddy finance/case-02-budget-variance（扩展验收）

目标
- 读取预算与实际 CSV，计算偏差与偏差率，识别 >20% 异常项并给出建议。

输入
- 数据: product-docs/office-buddy-cases/finance/attachments/finance-budget.csv
- 输出目录建议: fin_output/budget_2025-09/

输出与验收
- budget_variance_2025-09.csv: 列 [category,plan,actual,variance,variance_rate]
- summary.md: TOP 异常项（Cloud, LLM API）与 2-3 条可执行建议

可能的用户发问
- 多个月份如何汇总？异常阈值可配置吗？

可能用到的工具
- CSV 计算、排序与筛选、Markdown 生成
