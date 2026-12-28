---
name: value-attention-compass
description: >-
  Evaluates task priorities, learning topics, and attention allocation against the user's
  long-term North-Star Value Compass and anti-distraction redlines. Use when deciding what
  to learn or build next, pruning low-leverage distractions, or running a weekly review.
---

# Value Compass & Attention Gatekeeper (价值罗盘与注意力守门人)

生命注意力是最稀缺的约束资源。此技能基于 `ledger/compass.json` 对一切新想法、新工具与学习主题执行冷酷的边际复利审计。

## 执行步骤

1. **读取个人价值罗盘**：
   查阅 `ledger/compass.json` 中的长期北极星使命、各领域复利杠杆分（`leverage_score`）、心流能量分（`flow_energy`）、当前占比与目标占比差距，以及 4 条反分心红线。
2. **执行拉格朗日注意力均衡审计**：
   对比“提议投入的新事项”与现有高复利领域的边际产出梯度：
   - 若该事项属于低杠杆外观折腾或信息囤积，明确亮红牌并建议延迟或砍掉；
   - 若该事项直击高杠杆盲区，建议将其派单至 `../prism-knowledge-engine` 或登记为 `predictions.jsonl` 实战目标。
