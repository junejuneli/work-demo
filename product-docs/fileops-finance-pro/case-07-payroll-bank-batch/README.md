# Case 07 · 薪资银行代发批量文件（格式映射）

目标
- 读取薪资明细，生成银行代发所需字段格式（示例），用于上传网银。

输入
- 薪资明细（来自 HR 案例输出）: hr_output/payroll_2025-09/payroll_2025-09.csv
- 银行账户: product-docs/office-buddy-cases/hr/attachments/bank-info.csv
- 输出目录建议: fin_output/payroll_batch_2025-09/

输出与验收
- bank_batch_payroll_2025-09.csv: 列 [account_no,account_name,amount,remark]
- 仅包含实发金额>0 的员工；金额两位小数；remark 含“Payroll 2025-09”

可能的用户发问
- 不同银行模板差异如何配置？批次金额上限如何切分？

可能用到的工具
- CSV join、金额格式化、字段映射
