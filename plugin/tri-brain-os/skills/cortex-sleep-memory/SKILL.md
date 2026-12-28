---
name: cortex-sleep-memory
description: >-
  Invokes Brain 2 (CORTEX Hippocampus & Memory/Dataset Foundry) at
  __BRAIN_ROOT__\cortex-memory-foundry to retrieve active
  bi-temporal memories via CJK-BM25 search, harvest local Antigravity and inbox
  conversations, supersede outdated beliefs without overwriting history, and consolidate
  SFT/DPO/Eval/RAG datasets. Use whenever recalling history or consolidating conversations.
---

# CORTEX Hippocampus & Sleep Consolidation Bridge (第二脑 · 记忆皮层与数据集)

## 核心资产路径
- 根目录：`__BRAIN_ROOT__\cortex-memory-foundry\`

## 常用确定性命令

1. **检索现行有效长效记忆（默认过滤历史被取代旧假设）**：
   ```powershell
   powershell -ExecutionPolicy Bypass -File "__BRAIN_ROOT__\cortex-memory-foundry\scripts\query-memory.ps1" -Query "<中英文关键词>" -TopK 6
   ```
   - 查看思想演进史追加 `-IncludeSuperseded`；回查原始对话追加 `-IncludeRawTurns`。

2. **增量收割全部本地对话与外部 `inbox/` 文件**：
   ```powershell
   powershell -ExecutionPolicy Bypass -File "__BRAIN_ROOT__\cortex-memory-foundry\scripts\harvest.ps1"
   ```

3. **写入新记忆或执行双时态推翻取代（严禁静默删除旧记录）**：
   ```powershell
   powershell -ExecutionPolicy Bypass -File "__BRAIN_ROOT__\cortex-memory-foundry\scripts\consolidate.ps1" -Action Supersede -TargetId "sem-XXXX" -Topic "<主题>" -Claim "<新真值>" -Reason "<为何升级>"
   ```

4. **提纯 SFT/DPO/Eval/RAG 数据集与概念 Wiki 后触发全脑神经同步**：
   ```powershell
   powershell -ExecutionPolicy Bypass -File "__BRAIN_ROOT__\callosum\sync-organism.ps1" -TriggerReason "cortex_sleep_consolidation"
   ```
