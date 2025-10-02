# 09 · 网页线索抽取/截图/去重

来源用例: product-docs/office-buddy-cases/sales/case-03-web-leads-extract.md

目标
- 从本地网页抽取公司线索，合并去重并截图存证。

输入
- 页面：attachments/web/leads-site1.html, attachments/web/leads-site2.html
- CRM：attachments/crm-export.csv
- 输出目录建议：sales_output/leads_2025-10/

输出与验收
- leads_extracted.csv：包含 Acme Ltd, Bright Co, Delta Inc
- leads_deduped.csv：去除 CRM 已存在的 Acme Ltd（cto@acme.example）
- screenshots/site1.png, site2.png

可能的用户发问
- 无法联网时如何截图？不同网页结构如何适配抽取规则？

可能用到的工具
- HTML 解析（选择器/正则）、CSV 去重合并、无头浏览器截图
