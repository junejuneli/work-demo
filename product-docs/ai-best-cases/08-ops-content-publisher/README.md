# 08 · 内容日历→渠道稿件生成

来源用例: product-docs/office-buddy-cases/operations/case-04-content-publisher.md

目标
- 从内容日历与模板生成多渠道稿件文件与发布计划（可选截图）。

输入
- 日历：attachments/content_calendar.csv
- 模板：attachments/post-template.md
- 输出目录建议：ops_output/posts_2025-10/

输出与验收
- posts/*.md：按 `{date}-{channel}-{slug}.md` 命名
- publish_schedule.csv：列出 date,channel,filename,cta_link
- screenshots/*.png（若执行浏览器截图）

可能的用户发问
- slug 如何生成？CTA 链接如何配置？

可能用到的工具
- CSV/模板渲染、文件命名规范化、（可选）浏览器截图
