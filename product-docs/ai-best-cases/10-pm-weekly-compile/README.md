# 10 · 周报自动汇编与归档

来源用例: product-docs/office-buddy-cases/project-manager/case-03-weekly-compile.md

目标
- 合并多源日报/更新，生成本周周报与精简邮件版，并打包归档。

输入
- 日报：attachments/dev-logs/2025-09-29.md, 2025-09-30.md
- 产品更新：attachments/product-updates.md
- 输出目录建议：pmo_output/weekly_2025W40/

输出与验收
- weekly_2025W40.md：章节=本周进展/下周计划/风险与阻塞/产品更新
- weekly_2025W40_email.md：≤200 字，1 段 + 3 要点
- weekly_package_2025W40.zip：包含周报与原始附件

可能的用户发问
- 重复项如何去重？如何自定义章节顺序与模板？

可能用到的工具
- Markdown 合并与模板化、文本去重、zip 打包
