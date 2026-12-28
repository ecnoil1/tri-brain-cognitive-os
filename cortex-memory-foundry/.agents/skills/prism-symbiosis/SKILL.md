---
name: prism-symbiosis
description: >-
  Bridges CORTEX long-term memory with the sibling PRISM Visual Knowledge Engine
  (prism-knowledge-engine): dispatches difficult multi-turn concepts into PRISM's visual
  compilation queue and syncs verified PRISM Cognitive Atoms back as cognitive anchors.
  Use when linking memory insights with interactive visualizations.
---

# CORTEX <-> PRISM Twin-Engine Symbiosis (双引擎协同桥)

连接 `cortex-memory-foundry`（记忆与数据集皮层）与兄弟库 `../prism-knowledge-engine`（万物棱镜可视化舞台）。

## 双向联动协议

1. **正向盲区孵化（CORTEX → PRISM）**：
   在对话账本中发现用户反复追问（≥ 2 轮）或涉及复杂数学空间、控制方程、系统机制的难点时：
   - 调用 `.\scripts\consolidate.ps1 -Action QueuePrism -Title "<概念名>" -Category "<原型A1-A8>" -Summary "<直觉痛点>"` 登记入队列；
   - 或直接前往 `..\prism-knowledge-engine\atoms\` 按五幕剧规范编译新认知原子并注册。

2. **反向掌握度回写（PRISM → CORTEX）**：
   每当 PRISM 新增认知原子后，运行：
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\sync-prism.ps1
   powershell -ExecutionPolicy Bypass -File .\scripts\build-bundle.ps1
   ```
   使新心智模型立即出现在 CORTEX 记忆星图与 `memory/profile.json` 同构锚点列表中。
