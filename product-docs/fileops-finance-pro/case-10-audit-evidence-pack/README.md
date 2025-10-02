# Case 10 · 审计取证包（清单+校验和+打包）

目标
- 针对指定目录树，生成文件清单与 SHA256 校验和，并打包为审计取证包。

输入
- 目录根: 可选（示例使用） product-docs/office-buddy-cases/finance/attachments/
- 输出目录建议: fin_output/audit_pack_2025-09/

输出与验收
- evidence_manifest.csv: 列 [path,size,sha256]
- audit_pack_2025-09.zip：包含 manifest 与原始文件结构
- 期望: manifest 行数 = 被收集文件总数；sha256 为小写 64 位十六进制

可能的用户发问
- 是否排除大文件/二进制？是否需要按类型过滤或忽略路径？

可能用到的工具
- 目录遍历、文件哈希、CSV 导出、zip 打包
