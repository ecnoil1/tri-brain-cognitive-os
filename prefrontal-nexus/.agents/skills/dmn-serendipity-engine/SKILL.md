---
name: dmn-serendipity-engine
description: >-
  Synthesizes non-obvious, falsifiable cross-domain hypotheses by mining maximally distant
  concept pairs from CORTEX and PRISM and bridging them through PRISM's 8 Universal Structural
  Archetypes (A1-A8). Use when seeking original ideas, remote analogies, or creative synthesis.
---

# DMN Structure-Guided Serendipity Engine (默认模式网络结构同构碰撞器)

杜绝毫无根据的“词藻拼凑伪创意”。真正的原创顿悟诞生于**「极远词面距离 × 严格结构同构桥梁 × 可证伪检验实验」**。

## 创意碰撞标准步骤

1. **运行确定性远距离挖掘器**：
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\dmn-collide.ps1 -TopN 6
   ```
   从 CORTEX 现行语义记忆与 PRISM 认知原子中找出不同领域且词面 Jaccard 距离 $\ge 0.70$ 的远距离概念对 `(Concept A, Concept B)`。

2. **用 PRISM 八大结构原型（A1–A8）架设同构桥梁**：
   尝试将概念 A 的底层数学/动力学不变量（如延迟失稳 $K_B\cdot\tau > \pi/2$、贝叶斯似然比、拉格朗日影子价格 $\lambda$、SVD 低秩主轴）迁移到概念 B 的领域中，推演出一条**反直觉且具体可证伪的原创假说**。

3. **几何平均质量闸门过滤**：
   按 `(novelty, rigor, falsifiability)`（满分 10 分）严格打分，并通过 `nexus-cli.ps1 -Action AddHypothesis ...` 写入 `ledger/hypotheses.jsonl`。几何平均分 $\sqrt[3]{N \cdot R \cdot F} < 7.5$ 的平庸或不可证伪假说自动标记淘汰。

4. **刷新驾驶舱**：
   运行 `.\scripts\build-nexus-bundle.ps1` 与 `.\scripts\verify-nexus.ps1`。
