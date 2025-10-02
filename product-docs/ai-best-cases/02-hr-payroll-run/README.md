# 02 · 薪资核算与银行代发/雇主成本

来源用例: product-docs/office-buddy-cases/hr/case-04-payroll-run.md

目标
- 基于员工、出勤、奖金、费率与规则，计算应发/个税/实发/单位缴与雇主成本，并生成代发清单。

输入
- employees.csv, attendance_2025-09.csv, bonus_2025-09.csv,
  social-insurance-rates.csv, payroll-rules.json, bank-info.csv
  （路径：product-docs/office-buddy-cases/hr/attachments/）
- 输出目录建议：hr_output/payroll_2025-09/

输出与验收（关键数值）
- E001 实发= 14208.31；E002 实发= 17898.85；E003 实发= 5175.27
- payroll_2025-09.csv / bank_transfer_2025-09.csv / employer_cost_2025-09.csv

可能的用户发问
- 如何配置个税级距/起征额？入离职当月如何按工作日比例计薪？

可能用到的工具
- CSV/JSON 解析、公式计算与四舍五入、合并输出、数据一致性校验
