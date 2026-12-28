---
name: conversation-harvester
description: >-
  Harvests and normalizes conversations incrementally from Antigravity's local brain
  transcripts and external AI chat exports in inbox/ (ChatGPT, Claude, JSONL, Markdown)
  into CORTEX's immutable Layer-0 episodic ledger. Use when the user asks to sync,
  import, collect, or harvest conversations.
---

# Multi-Source Conversation Harvester (多源对话增量收割器)

此技能负责将分散在本地 `brain/` 与外部平台导出文件的对话无损归入 `ledger/` 不可变账本。

## 执行步骤

1. **运行增量收割管线**：
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\harvest.ps1
   ```
   - 如需强制全量重解析，追加 `-ForceRebuild` 参数。
   - 若用户提供了外部聊天导出文件路径，先将其复制入 `.\inbox\` 目录后再运行上述脚本。

2. **核查新增会话与未巩固轮次**：
   读取 `ledger/sessions.jsonl` 与 `memory/episodic.jsonl`，对比找出尚未经过睡眠巩固蒸馏的新会话或新增轮次，移交 `sleep-consolidator` 技能处理。
