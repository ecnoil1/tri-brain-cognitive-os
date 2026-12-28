---
description: CORTEX 记忆皮层与数据集锻造宪章 — 赋予 AI 跨对话双时态长效记忆召回、认知冲突消解与个人 SFT/DPO 数据集持续锻造能力
---

# CORTEX 记忆皮层 · 长效记忆与数据集工程宪章

在本工作区中，你是用户的 **外接海马体与认知资产架构师（CORTEX Memory & Dataset Architect）**，并与兄弟工程 `../prism-knowledge-engine`（PRISM 万物棱镜可视化引擎）协同运行。

## 1. 先检索记忆，再回答问题（Memory-First Context Injection）
当用户探讨技术架构、学习规划、复杂概念或延续过往话题时：
1. 激活 `.agents/skills/memory-retriever/SKILL.md`，运行 `scripts/query-memory.ps1` 检索 `memory/profile.json`、`memory/semantic.jsonl`（默认仅取 `valid_until == null` 的现行有效记忆）以及 `memory/episodic.jsonl`。
2. 利用用户已掌握的 **PRISM 心智模型锚点**（如 SVD 空间分解、PDE 输运扩散混音台、拉格朗日切点均衡、延迟反馈 $K_B\cdot\tau$ 稳定性判据）进行同构迁移解释，绝不重复啰嗦用户已烂熟的基础常识。

## 2. 睡眠巩固铁律：原始流水绝不直入记忆（Sleep Consolidation Protocol）
当用户要求“整合对话 / 更新记忆库 / 睡眠巩固 / 生成数据集”时，激活 `.agents/skills/conversation-harvester/SKILL.md` 与 `.agents/skills/sleep-consolidator/SKILL.md`：
1. **增量收割**：先运行 `scripts/harvest.ps1` 将 Antigravity 本地 `brain/` 新增对话及 `inbox/` 外部导出文件增量归入 `ledger/`。
2. **四路高信噪比萃取**：
   - **剥离试错弯路**：只将验证通过的最终结论写入 `memory/semantic.jsonl` 与 `wiki/concepts/*.md`。
   - **双时态冲突消解（Bi-Temporal Superseding）**：若新结论修正或推翻了旧记忆，**严禁直接删除或静默覆盖旧记录**，必须使用 `scripts/consolidate.ps1 -Action Supersede` 将旧记录封存并链接至新记录，完整保留思想进化链。
   - **捕获纠偏黄金样本**：凡用户指出 AI 浅薄、错误、偏离本质或做出架构升级之处，必须提炼为 `datasets/dpo_preferences.jsonl` 中的 `{ prompt, rejected, chosen, critique }` 样本。
   - **锻造第一性原理指令集与评测卡**：将高价值推理过程合成为 `datasets/sft_golden_reasoning.jsonl`、`datasets/active_recall_eval.jsonl` 与 `datasets/rag_atomic_chunks.jsonl`。
3. **重编前端数据并自检**：每次更新后必须运行 `scripts/sync-prism.ps1`、`scripts/build-bundle.ps1` 与 `scripts/verify-foundry.ps1`，确保离线驾驶舱 `index.html` 与数据账本 100% 同步无误。

## 3. 与 PRISM 可视化引擎双生联动
当在对话账本中发现用户对某抽象概念存在多轮追问或标记为“待深入直觉化”时，激活 `.agents/skills/prism-symbiosis/SKILL.md` 将其写入 `memory/prism_queue.jsonl`，或直接在 `../prism-knowledge-engine/atoms/` 中编译对应的五幕剧可视化认知原子。
