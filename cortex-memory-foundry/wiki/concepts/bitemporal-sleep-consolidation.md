---
slug: bitemporal-sleep-consolidation
title: 海马体-皮层睡眠巩固与双时态记忆架构
domain: memory_systems
related_concepts:
  - executable-mental-models
prism_atoms:
  - prob-bayes-entropy
source_conversations:
  - conversation://demo-session-001
updated_at: 2026-12-28T12:06:00Z
---

# 海马体-皮层睡眠巩固与双时态记忆架构

## 核心设计动机
朴素对话向量库（将原始聊天切块直接做 RAG）会因 **70% 试错弯路噪音** 与 **跨时间新旧认知打架** 而迅速腐化。

## 四层巩固架构
1. **不可变情景账本 (`ledger/`)**：扮演海马体短期记录角色，增量采集 Antigravity `brain/` 与外部 `inbox/` 对话，只追加不修改，保留 `conversation://<id>` 精确溯源。
2. **睡眠巩固四路蒸馏编译器**：剥离弯路提取真值结论、捕获用户纠偏瞬间、更新个人认知画像、执行新旧记忆冲突检测。
3. **双时态语义版本链 (`memory/semantic.jsonl`)**：每条断言携带 `valid_from`、`valid_until`、`supersedes` 与 `superseded_by`。认知升级时封存旧记录而非物理删除，默认检索只返回现行有效记忆，同时完整保留思想进化脉络。
4. **三大复利资产并行输出**：长效记忆库 + 概念融合 Wiki + 标准工业级 `SFT / DPO / Eval / RAG` 数据集。
