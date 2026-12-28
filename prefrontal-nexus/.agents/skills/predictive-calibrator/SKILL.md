---
name: predictive-calibrator
description: >-
  Extracts falsifiable predictions with explicit probabilities, resolves outcomes to
  compute exact Brier Score, ECE, and Shannon Surprise bits, and automatically feeds
  high-surprise misses back into CORTEX's DPO dataset. Use whenever the user makes a
  key forecast, evaluates an experiment outcome, or reviews judgment calibration.
---

# Predictive Coding & Calibration Engine (预测编码与置信度校准器)

此技能贯彻大脑自由能与预测编码原则：拒绝“事后诸葛亮”，一切关键判断都必须先锁定概率与证伪信号，再接受现实误差（Surprise）的冷酷校准。

## 执行流程

1. **锁定先验预测（登记开放预测）**：
   - 将用户的模糊判断转化为带明确截止日期、主观把握概率 $p \in [0.01, 0.99]$ 与**可观测证伪条件**的记录：
     ```powershell
     powershell -ExecutionPolicy Bypass -File .\scripts\nexus-cli.ps1 -Action AddPrediction -Domain "<领域>" -Claim "<可证伪断言>" -Prob 0.78 -Deadline "2027-01-31" -Falsification "<满足什么现象即算错>"
     ```
2. **结算现实结果（自动触发三脑回流）**：
   - 当现实结果揭晓（`1` = 成立，`0` = 证伪）时执行：
     ```powershell
     powershell -ExecutionPolicy Bypass -File .\scripts\nexus-cli.ps1 -Action ResolvePrediction -TargetId "pred-XXXX" -Outcome 0 -PostMortem "<根因复盘>"
     ```
   - 若单条惊奇值 $\ge 2.0\text{ bits}$（高自信被打脸），脚本将自动向 `../cortex-memory-foundry/datasets/dpo_preferences.jsonl` 写入一条纠偏偏好样本。
3. **刷新校准曲线与驾驶舱**：
   运行 `.\scripts\build-nexus-bundle.ps1` 与 `.\scripts\verify-nexus.ps1`。
