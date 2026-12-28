---
name: memory-retriever
description: >-
  Queries CORTEX's bi-temporal long-term memory database and user cognitive profile
  using hybrid CJK-BM25 retrieval before answering complex questions or continuing prior
  work. Use whenever historical decisions, user preferences, or previously mastered mental
  models can enrich the current response.
---

# Hybrid Bi-Temporal Memory Retriever (长效记忆混合检索器)

在回答跨周期架构设计、个性化学习或延续性工程问题前，先调取用户的长效记忆皮层。

## 检索步骤

1. **读取个人认知画像与已锚定心智模型**：
   读取 `memory/profile.json`，掌握用户的思维偏好、反感模式以及在 PRISM 中已掌握的心智模型锚点。

2. **执行现行有效记忆混合检索**：
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\query-memory.ps1 -Query "<核心概念与实体词>" -TopK 6
   ```
   - 默认仅返回 `valid_until == null` 的**现行有效记忆**，自动屏蔽已淘汰的旧假设，同时在 `_lineage` 中展示思想演进背景。
   - 如用户专门询问“我以前的想法是怎么演变成现在的？”，追加 `-IncludeSuperseded` 参数。
   - 如需回查具体原话细节，追加 `-IncludeRawTurns` 参数或按 `source_conv_id` 查阅 `ledger/turns.jsonl`。
