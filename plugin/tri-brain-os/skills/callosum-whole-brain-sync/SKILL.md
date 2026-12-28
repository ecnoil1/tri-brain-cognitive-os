---
name: callosum-whole-brain-sync
description: >-
  Runs the Corpus Callosum whole-brain neural reflex pipeline (harvesting new local
  conversations, syncing PRISM atoms, computing synaptic vitality hot/warm/cold tiers,
  rebuilding CORTEX and NEXUS bundles, updating Thalamus working memory, and verifying
  all 3 brains + global plugin health). Use after major sessions or when synchronizing
  the entire Tri-Brain Cognitive OS.
---

# Corpus Callosum Whole-Brain Sync & Health Reflex (胼胝体全脑反射同步器)

## 一键全脑反射同步与健康度自检

```powershell
powershell -ExecutionPolicy Bypass -File "__BRAIN_ROOT__\callosum\sync-organism.ps1" -TriggerReason "agent_reflex_sync"
powershell -ExecutionPolicy Bypass -File "__BRAIN_ROOT__\callosum\verify-organism.ps1"
```

## 同步完成的七重神经反射
1. CORTEX 增量收割本地 `brain/` 与 `inbox/` 对话进不可变账本；
2. PRISM 认知原子反向同步至 CORTEX 认知画像锚点；
3. 突触活力代谢公式计算每条语义记忆的 Hot / Warm / Cold 温度并识别 Schema 抽象压缩簇；
4. 刷新 CORTEX 离线驾驶舱镜像；
5. 重算 NEXUS 精确 Brier Score / ECE 并挖掘最新 DMN 远距离概念对；
6. 更新丘脑工作记忆引导包 `callosum/working-memory.json`；
7. 发布统一神经总线 `callosum/brain-bus.json` & `brain-bus.js`，刷新活体总控台 `brain-hub.html`。
