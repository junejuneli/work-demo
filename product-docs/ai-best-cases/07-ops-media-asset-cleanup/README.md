# 07 · 媒体资产清洗/重命名/打包

来源用例: product-docs/office-buddy-cases/operations/case-03-media-asset-cleanup.md

目标
- 依据规则清洗与重命名媒体资产，生成清单并打包归档。

输入
- 媒体：attachments/ops-assets/*
- 规则：attachments/rename-rules.json
- 输出目录建议：ops_output/assets_2025-09/

输出与验收
- rename_manifest.csv 映射清单
- renamed/ 目录中的重命名副本
- ops-media-package.zip 打包

可能的用户发问
- 中文文件名如何处理大小写？能否保留原文件并复制到新目录？

可能用到的工具
- 文件系统、字符串规范化、CSV 输出、zip 打包
