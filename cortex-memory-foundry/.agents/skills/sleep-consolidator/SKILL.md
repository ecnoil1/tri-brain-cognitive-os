---
name: sleep-consolidator
description: >-
  Executes CORTEX's biomimetic Sleep Consolidation pipeline: distills raw ledger turns
  into bi-temporal semantic memories (with conflict superseding), episodic milestones,
  concept-centric Wiki pages, and SFT/DPO/Eval/RAG JSONL datasets. Use when consolidating
  conversations into long-term memory, knowledge base, or training datasets.
---

# Biomimetic Sleep Consolidator (海马体-皮层睡眠巩固编译器)

此技能将 `ledger/turns.jsonl` 中的原始对话流水提纯为高信噪比的长效记忆、双链概念卡片与工业级数据集。

## 四路睡眠巩固标准流程

1. **同步最新原始账本**：
   先运行 `.\scripts\harvest.ps1` 确保 `ledger/` 为最新状态。

2. **新旧记忆冲突检测与双时态写入（Bi-Temporal Governance）**：
   - 对提炼出的每一条核心论断，先用 `.\scripts\query-memory.ps1 -Query "<主题关键词>"` 检查现有记忆。
   - **若为全新知识**：调用 `.\scripts\consolidate.ps1 -Action AddSemantic ...` 写入。
   - **若修正或推翻了既有记忆**：严禁直接删除旧行！必须调用：
     ```powershell
     powershell -ExecutionPolicy Bypass -File .\scripts\consolidate.ps1 -Action Supersede -TargetId "<旧sem-id>" -Topic "<主题>" -Claim "<新真值断言>" -Reason "<为何推翻演进>" -SourceConvId "<会话ID>"
     ```

3. **主题概念知识库融合（Concept-Centric Wiki Merge）**：
   - 检查 `wiki/concepts/` 是否已存在对应主题 `.md`。若存在则**增量融合新洞见与 `[[双向链接]]`**；若不存在则新建概念页并登记至 `wiki/index.md`。

4. **四套高纯度数据集锻造（Dataset Foundry）**：
   - **SFT 黄金推理集 (`datasets/sft_golden_reasoning.jsonl`)**：剥离所有试错报错弯路，合成为纯净的第一性原理问答与 `distilled_cot`。
   - **DPO 纠偏偏好集 (`datasets/dpo_preferences.jsonl`)**：提取用户纠正平庸/错误思路或认知升级的对比对（`chosen` vs `rejected` + `critique`）。
   - **主动回忆评测集 (`datasets/active_recall_eval.jsonl`)**：构造反直觉边界测试题并关联 `prism_atom_id`。
   - **自包含原子命题集 (`datasets/rag_atomic_chunks.jsonl`)**：消除代词指代，写出独立可读的原子知识块。

5. **双向同步 PRISM、刷新驾驶舱并执行全库自检**：
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\sync-prism.ps1
   powershell -ExecutionPolicy Bypass -File .\scripts\build-bundle.ps1
   powershell -ExecutionPolicy Bypass -File .\scripts\verify-foundry.ps1
   ```
