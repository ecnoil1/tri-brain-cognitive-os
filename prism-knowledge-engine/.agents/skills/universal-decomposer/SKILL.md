---
name: universal-decomposer
description: >-
  Decomposes any user question across mathematics, physics, governing equations,
  engineering, computer science, economics, biology, or abstract humanities into
  PRISM's 8 Universal Structural Archetypes and a 5-Act interactive visual blueprint.
  Use whenever the user asks to understand, explain, derive, or visualize any concept or phenomenon.
---

# Universal Epistemic Decomposer (万物认知解构器)

此技能负责将提问者的任何问题从“静态文字/冰冷符号”转化为**可分步操纵的五幕剧认知蓝图**。

## 解构步骤

1. **查阅万物八大结构原型总谱**：
   按需读取 [universal-ontology.md](./references/universal-ontology.md)，识别当前问题归属于哪一个（或哪两个组合）底层原型：
   - `space-transform`（A1：空间、变换与不变量）
   - `fields-pde`（A2：场、微元通量与控制方程）
   - `dynamics-control`（A3：动力系统、相空间与反馈控制）
   - `prob-information`（A4：不确定性、概率分布与信息更新）
   - `landscape-equilibrium`（A5：地形曲面、约束权衡与博弈均衡）
   - `systems-emergence`（A6：存量-流量、因果回路与延迟涌现）
   - `discrete-protocol`（A7：离散状态流转、协议时序与计算机制）
   - `conceptual-topology`（A8：概念拓扑、公理依赖树与辩证张力空间）

2. **检索本地库同构资产**：
   读取 `atoms/registry.js` 与 `graph/isomorphism-map.js`：
   - 若提问概念已有高度同构的认知原子（如询问“RLC 电路暂态”与 `control-poles-dynamics` 同构，或询问“供应链牛鞭效应”与 `system-feedback-emergence` 同构），必须显式建立**跨学科同构映射**与前置下钻链接 `prerequisites`。

3. **输出标准「五幕剧教学蓝图」**：
   在进入代码编译前，确保设计包含以下 5 个认知锚点：
   - **本质一句话（Essence）**：剥离术语行话，直指支配该现象的不变量或博弈关系。
   - **彩色公式/机制拆解条（Formula / Mechanism Tokens）**：将控制方程或非数学因果律写成 3~4 个彩色模块，每个模块附带直观物理/现实含义。
   - **方程/机制混音台（Term Mixer）**：设计 3~4 个可独立 `Solo` / `Mute` 的核心作用项（例如：关掉粘性、关掉时间延迟、抽掉某条哲学公理、静音假阳性噪声）。
   - **双屏对偶视口（Dual-Space Portal）**：明确左屏画什么（原空间/直接拖拽手柄）、右屏画什么（对偶空间/时间演化/微元账本/相空间）。
   - **五幕递进剧本（Acts 1–5）**：
     1. 旧直觉的困境（展示矛盾）
     2. 极简玩具模型（Solo 单项剥离噪音）
     3. 逐项组装机制（混音台全开看交互）
     4. 对偶空间透视（揭示深层不变量）
     5. 极限失稳边界（奇异/发散/反例压力测试）
   - **10 秒动手微挑战（Micro-Challenge）**：定义一个可由确定性数值条件 `check(state)` 自动判定的画布操纵目标。

4. **移交编译与校验**：
   蓝图确定后，激活 `visual-dsl-compiler`、`deterministic-verifier` 与 `stage-renderer-vault` 完成交互生成与本地归档。
