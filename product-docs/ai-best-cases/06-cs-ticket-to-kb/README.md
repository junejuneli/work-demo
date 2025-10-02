# 06 · 工单清洗→知识库条目与索引

来源用例: product-docs/office-buddy-cases/customer-support/case-03-ticket-to-kb.md

目标
- 将已关闭工单批量转化为结构化知识库条目，并更新索引与打包。

输入
- 工单：attachments/helpdesk_export_2025-09.csv
- 索引：attachments/kb/index.md
- 输出目录建议：cs_output/kb_2025-09/

输出与验收
- kb-*.md 共 3 篇（T-1001/1002/1003），结构包括：问题/适用范围/解决方案/步骤/注意事项
- kb_index.md 分组列出条目；附件索引文件被幂等追加
- kb_package_2025-09.zip

可能的用户发问
- 如何识别适用范围与相似问？可否避免重复条目？

可能用到的工具
- CSV 解析、Markdown 生成、索引文件幂等更新、zip 打包
