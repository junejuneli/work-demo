# 01 · 批量简历解析/去重/打分与匿名化

来源用例: product-docs/office-buddy-cases/hr/case-03-resume-batch.md

目标
- 将多份简历批处理为结构化数据，去重打分，输出入围清单与匿名化材料并打包。

输入
- 附件目录：product-docs/office-buddy-cases/hr/attachments/resumes/
  - resume-001.txt, resume-002.txt, resume-003.txt
  - jd-product-ops.md（用于匹配打分）
- 输出目录建议：hr_output/resumes_2025-09/

输出与验收
- parsed.csv：3 行（含重复）
- dedup.csv：2 行（以电话/邮箱去重）
- scored.csv：列 [name, phone, email, score, reasons]
- shortlist.csv：仅保留分数≥70 的候选人（预期 1 人：李华）
- anonymized/：入围者脱敏文本（姓名→候选人A，电话/邮箱打码）
- shortlist_package.zip：打包入围材料

可能的用户发问
- 支持 PDF/Doc 简历吗？如何自定义匹配关键词与权重？输出目录可配置吗？

可能用到的工具
- 文件系统读写、CSV 解析/合并、关键词匹配与打分、PII 脱敏、zip 打包
