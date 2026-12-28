---
name: nexus-prefrontal-audit
description: >-
  Invokes Brain 3 (PREFRONTAL-NEXUS Executive, Calibration & DMN Engine) at
  __BRAIN_ROOT__\prefrontal-nexus to log or resolve
  falsifiable predictions (Brier/ECE/Surprise with automatic CORTEX DPO feedback),
  run anti-sycophancy 4-Persona Theory-of-Mind Pre-Mortem audits, mine distant DMN
  cross-domain hypotheses, and consult the user's Value Compass. Use for decisions,
  audits, forecasts, and creative synthesis.
---

# PREFRONTAL-NEXUS Executive & DMN Bridge (第三脑 · 前额叶元认知与创造中枢)

## 核心资产路径
- 根目录：`__BRAIN_ROOT__\prefrontal-nexus\`

## 常用确定性命令

1. **登记或结算可证伪预测（高惊奇 ≥ 2.0 bits 自动回流 CORTEX DPO）**：
   ```powershell
   powershell -ExecutionPolicy Bypass -File "__BRAIN_ROOT__\prefrontal-nexus\scripts\nexus-cli.ps1" -Action AddPrediction -Domain "<领域>" -Claim "<预测>" -Prob 0.75 -Deadline "2027-02-01" -Falsification "<证伪条件>"
   powershell -ExecutionPolicy Bypass -File "__BRAIN_ROOT__\prefrontal-nexus\scripts\nexus-cli.ps1" -Action ResolvePrediction -TargetId "pred-XXXX" -Outcome 0 -PostMortem "<复盘>"
   ```

2. **运行 DMN 远距离结构同构碰撞挖掘器**：
   ```powershell
   powershell -ExecutionPolicy Bypass -File "__BRAIN_ROOT__\prefrontal-nexus\scripts\dmn-collide.ps1" -TopN 6
   ```
   基于挖掘出的高距离概念对与 PRISM A1–A8 结构桥梁生成可证伪假说，再通过 `nexus-cli.ps1 -Action AddHypothesis` 归档。

3. **执行四视角反谄媚事前验尸审计**：
   严格按 `prefrontal-nexus\.agents\skills\metacognitive-auditor\SKILL.md` 输出六维偏误指纹、脆弱前提、事前验尸死因、30 天定量止损红线与四重独立心智视角评判，写入 `ledger\audits.jsonl`。

4. **同步全脑总线**：
   ```powershell
   powershell -ExecutionPolicy Bypass -File "__BRAIN_ROOT__\callosum\sync-organism.ps1" -TriggerReason "nexus_update"
   ```
