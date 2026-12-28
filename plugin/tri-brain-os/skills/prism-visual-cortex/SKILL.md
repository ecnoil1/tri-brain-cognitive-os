---
name: prism-visual-cortex
description: >-
  Invokes Brain 1 (PRISM Visual Modeling Cortex) at
  __BRAIN_ROOT__\prism-knowledge-engine to decompose any
  complex math space, governing PDE, physical law, control system, or abstract prose
  theory into a 5-Act interactive visualization with Equation Term Mixer and deterministic
  math kernel, archiving the new Cognitive Atom locally. Use when the user wants visual
  intuition or a new PRISM interactive module.
---

# PRISM Visual Modeling Cortex Bridge (第一脑 · 万物棱镜视觉皮层)

## 核心资产路径
- 根目录：`__BRAIN_ROOT__\prism-knowledge-engine\`
- 八大万物原型总谱：`prism-knowledge-engine\.agents\skills\universal-decomposer\references\universal-ontology.md`
- 认知原子接口契约：`prism-knowledge-engine\.agents\skills\visual-dsl-compiler\references\atom-schema.md`
- 确定性数学物理内核：`prism-knowledge-engine\engine\math-kernel.js`

## 调用流程
1. 读取上述本体总谱与接口契约，将目标知识点拆解为 **认知五幕剧 + 彩色公式项绑定 + Solo/Mute 方程混音台 + 双屏对偶空间 + 画布直接拖拽手柄 + 10 秒防自动通关微挑战**。
2. 在对话中提供即时 Generative UI 交互预览，并将新认知原子保存至 `prism-knowledge-engine\atoms\<domain>-<slug>.js`。
3. 运行校验与自动挂载脚本，并触发全脑同步：
   ```powershell
   powershell -ExecutionPolicy Bypass -File "__BRAIN_ROOT__\prism-knowledge-engine\scripts\register-atom.ps1" -AtomPath "__BRAIN_ROOT__\prism-knowledge-engine\atoms\<file>.js" -Archetype "<archetype>" -Tags "<tags>"
   powershell -ExecutionPolicy Bypass -File "__BRAIN_ROOT__\callosum\sync-organism.ps1" -TriggerReason "prism_new_atom"
   ```
