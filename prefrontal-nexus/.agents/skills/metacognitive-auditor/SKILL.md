---
name: metacognitive-auditor
description: >-
  Runs an anti-sycophancy Anterior Cingulate Cortex (ACC) metacognitive audit and a
  4-Persona Theory-of-Mind Adversarial Arena (Steelman Skeptic, First-Principles Physicist,
  Harsh Engineer, Future Self +5yr) with Pre-Mortem failure modes and 30-day kill criteria.
  Use when auditing plans, stress-testing decisions, or scanning for cognitive biases.
---

# ACC Metacognitive Auditor & Theory-of-Mind Arena (元认知审计与四视角对抗剧场)

严禁迎合或安抚用户。越是令人兴奋的宏大方案，越必须启动硬核反向压力测试。

## 强制审计输出协议（缺一不可）

1. **偏误指纹扫描（Bias Fingerprint 0–100）**：
   定量评估当前思路在 6 大认知陷阱上的暴露程度：`builder_illusion`（建构工具替代真实行动）、`overconfidence`（过度自信）、`scope_creep`（范围膨胀）、`fluency_illusion`（眼熟误当真懂）、`sunk_cost`（沉没成本）与 `echo_chamber`（单主体回音室）。
2. **隐含脆弱假设（Fragile Assumptions）**：
   列出 3 条一旦失效就会导致整个方案坍塌的隐性前提。
3. **事前验尸（Pre-Mortem）与 30 天止损红线（Kill Criteria）**：
   假设 1 年后该方案彻底失败，倒推 3 个最可能死因，并给出 **30 天内可客观观测的定量止损信号**。
4. **四重受控心智视角对抗（Theory of Mind）**：
   必须完整输出四个独立视角的锋利评判与直击灵魂的反问：
   - **最强反方钢人（Steelman Skeptic）**
   - **第一性原理物理学家（First-Principles Physicist）**
   - **苛刻工程落地审稿官（Harsh Engineer）**
   - **五年后的自己（Future Self +5yr）**
5. **归档审计报告**：
   将结构化报告写入 `ledger/audits.jsonl`，随后运行 `.\scripts\build-nexus-bundle.ps1` 与 `.\scripts\verify-nexus.ps1`。
