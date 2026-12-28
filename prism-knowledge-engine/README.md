# 万物棱镜 PRISM — 可视化知识工程系统 (v1.0)

> **PRISM** (*Pedagogical Reasoning & Interactive Simulation Matrix*) 是一套**「可执行心智模型（Executable Mental Model）」知识工程底座**。  
> 核心使命：**消除抽象符号/冗长文字与人类直觉之间的鸿沟**——无论提问者询问数学空间、物理控制方程、自动控制、概率信息、博弈经济，还是原本仅靠文字与简图传播的复杂社科、生物机制、分布式系统与哲学逻辑，都在**每一步推导与演化中用可操控、确定性的可视化辅助理解直达本质**。

---

## 一、核心设计哲学（四大认知支柱）

1. **认知五幕剧（5-Act Epistemic Grammar）**：拒绝教科书“先甩定义再证定理”的反直觉压缩格式，一切知识强制按 **「旧直觉困境 → 极简玩具模型 → 方程/机制逐项组装 → 对偶空间透视 → 极限失稳边界」** 五步展开。
2. **方程与机制混音台（Equation & Mechanism Term Mixer）**：把控制方程或系统机制的每一项变成可独立 **`Solo`（独奏）/ `Mute`（静音）/ 调节权重** 的通道，并与画布上的几何矢量、物理通量、因果回路进行颜色同构绑定。
3. **直接操纵 + 对偶空间传送门（Direct Manipulation & Dual-Space Portal）**：直接在画布上拖拽基向量、复平面极点、约束流形切点或冲击源；同屏左右联动展示同一对象在两个对偶空间（如 $s$ 平面 ↔ 时域响应、原空间 ↔ 相空间、先验面积 ↔ 后验分布）中的实时映射。
4. **薄 AI 编排 + 厚确定性内核 + 本地复利沉淀（Knowledge Flywheel）**：AI 负责教学拆解与场景编排，所有轨迹、场分布、特征分解、微积分与反馈延迟均由本地确定性内核 `engine/math-kernel.js` 精确求解，杜绝“AI 视觉幻觉”，并将每次问答生成的高质量单元永久沉淀入 `atoms/` 本地库。

---

## 二、本地库目录架构

```text
prism-knowledge-engine/
├── GEMINI.md                          # Antigravity 工作区常驻认知宪章（打开工作区后自动接管一切提问）
├── README.md                          # 系统架构说明与使用指南
├── launch.bat                         # Windows 一键启动器（零依赖直接打开交互式知识工作台）
├── index.html                         # PRISM 本地可视化知识工作台（兼容 file:// 离线直开与本地 HTTP）
│
├── .agents/skills/                    # AI 技能矩阵（打开本目录为工作区后自动挂载）
│   ├── universal-decomposer/          # 技能 1：万物问题认知解构与八大原型路由
│   ├── visual-dsl-compiler/           # 技能 2：五幕剧、方程混音台与认知原子 DSL 编译
│   ├── deterministic-verifier/        # 技能 3：确定性数学/物理/逻辑真值校验规范
│   └── stage-renderer-vault/          # 技能 4：实时交互渲染与本地知识库自动归档
│
├── engine/                            # 零外部依赖确定性计算与交互引擎
│   ├── math-kernel.js                 # 线性代数/SVD、RK4 微分方程、PDE 有限差分、控制频域、贝叶斯、优化与延迟反馈内核
│   ├── visual-primitives.js           # HiDPI 自适应主题画布原语（空间网格变形、场与通量、双屏对偶视口、因果图、拖拽手柄）
│   └── prism-runtime.js               # 五幕剧状态机、公式-图形双向悬停绑定、方程混音台、微挑战判定、状态遥测导出
│
├── styles/
│   └── prism.css                      # 科学实验台级响应式双主题样式表（支持亮色/暗色无缝切换）
│
├── atoms/                             # 本地已验证「认知原子（Cognitive Atoms）」资产库
│   ├── registry.js                    # 认知原子注册表（支持离线 file:// 免服务器直接加载）
│   ├── math-svd-eigen.js              # [原型 1 · 数学空间] 线性变换、特征向量与奇异值分解 (SVD)
│   ├── physics-advection-diffusion.js # [原型 2 · 控制方程] 输运-扩散-源汇偏微分控制方程（带方程混音台）
│   ├── control-poles-dynamics.js      # [原型 3 · 控制动力] 复平面极点配置 ↔ 时域响应与相空间轨迹
│   ├── prob-bayes-entropy.js          # [原型 4 · 概率信息] 贝叶斯信念更新、二维概率面积与信息增益
│   ├── opt-lagrange-equilibrium.js    # [原型 5 · 优化博弈] 拉格朗日乘子法与约束流形相切均衡几何
│   └── system-feedback-emergence.js   # [原型 6 · 复杂系统] 正负反馈、时间延迟与系统震荡涌现（跨社科/经济/生物/工程）
│
├── graph/
│   └── isomorphism-map.js             # 万物八大结构原型总谱与跨学科同构映射网络
│
└── scripts/                           # 本地工程化自动化脚本（原生 Windows PowerShell 5.1，零第三方依赖）
    ├── verify-atom.ps1                # 校验认知原子结构完整性、五幕剧契约与确定性内核调用
    ├── register-atom.ps1              # 自动验证并将新生成的认知原子注册进本地库与 index.html
    └── serve.ps1                      # 可选：基于 .NET HttpListener 的零依赖本地 HTTP 服务
```

---

## 三、如何立即使用

### 方式 A：直接运行本地交互知识工作台（零依赖，双击即用）
1. 双击根目录下的 `launch.bat`，或直接用浏览器（Edge / Chrome）打开 `index.html`。
2. 在工作台中可以：
   - 切换 **6 大跨学科标杆认知原子**，逐步体验 **认知五幕剧**；
   - 悬停或点击**彩色公式项**，观察画布中对应几何量/物理通量的实时高亮；
   - 使用 **方程与机制混音台（Term Mixer）** 对任意项进行 `Solo` / `Mute`；
   - 直接在画布上**拖拽蓝色/橙色交互手柄**，并完成底部的**10 秒动手微挑战**；
   - 打开 **「万物八大原型与跨学科同构图谱」** 查看同一数学/系统结构如何贯通物理、金融、生物、计算机与人文社科；
   - 点击 **「复制当前实验状态向 AI 追问」**，将你在画布上的实时参数快照发给 AI 进行苏格拉底式深度探讨。

### 方式 B：在 Antigravity 中设为工作区，解答世间万物并持续扩充本地库
1. 在 Antigravity 中将本仓库（或 `prism-knowledge-engine/` 目录）设为 **Active Workspace（当前活动工作区）**。
2. `GEMINI.md` 与 `.agents/skills/` 将自动激活。
3. 直接用自然语言向 AI 提问**任何领域的任何问题**（例如：*“帮我彻底看懂麦克斯韦方程组的旋度耦合”*、*“可视化解释宏观经济里的不可能三角与汇率冲击”*、*“用交互分步方式讲透 Transformer 的 QKV 注意力几何空间”*、*“为什么分布式共识会出现脑裂，Raft 怎么解决”*）。
4. AI 将自动：
   - 按**八大万物结构原型**完成认知解构；
   - 调用 `engine/math-kernel.js` 编写确定性交互仿真；
   - 在对话侧边栏直接渲染**可交互可视化舞台**供你边问边玩；
   - 通过 `scripts/verify-atom.ps1` 与 `scripts/register-atom.ps1` 将新知识永久归档至 `atoms/` 本地库，让你的知识工程越用越博大。
