# PREFRONTAL-NEXUS — 第三脑：前额叶元认知·预测校准·创造碰撞·推演中枢 (v1.0)

> **PREFRONTAL-NEXUS** 是你个人“外接数字大脑（Tri-Brain Cognitive OS）”的**最高层执行与元认知中枢**，与第一脑 **PRISM（万物棱镜可视化建模皮层）**、第二脑 **CORTEX（海马体睡眠巩固与双时态记忆皮层）** 共同构成完整的三脑闭环。

---

## 一、核心职责：补齐人脑五大最高阶能力

| 子引擎 | 对应人脑神经机制 | 解决的核心痛点 | 确定性工程载体 |
| :--- | :--- | :--- | :--- |
| **① 预测编码与置信度校准仪** | 自由能原理 / 预测误差（Surprise） | 打破“事后诸葛亮”与过度自信，用真实数学指标量化判断力 | `ledger/predictions.jsonl` + `NexusMath.cs`（实时计算 **Brier Score**、**ECE 校准误差**、**香农惊奇比特**；高惊奇误判自动回流 CORTEX DPO） |
| **② 元认知审计与四视角心智剧场** | 前扣带皮层（ACC）+ 心智理论（ToM）+ 事前验尸 | 根治 AI “顺着用户夸”的谄媚病，暴露隐含脆弱假设与思维偏误 | `ledger/audits.jsonl` + 四重强约束对抗角色（最强反方钢人 / 第一性原理物理学家 / 苛刻工程审稿官 / 五年后的自己）+ 30 天可观测止损信号 |
| **③ DMN 结构同构创意碰撞器** | 默认模式网络（DMN）远程类比与孵化 | 突破检索的“近邻收敛”，跨界生出可证伪的原创科学/架构假说 | `scripts/dmn-collide.ps1` + `ledger/hypotheses.jsonl`（刻意寻找**词面距离极远、但可由 PRISM A1–A8 原型架桥**的远距离概念对，按 `新颖度 × 结构严谨度 × 可证伪性` 严苛过滤） |
| **④ 价值罗盘与注意力守门人** | 腹内侧前额叶（vmPFC）躯体标记与价值函数 | 在无限的知识与诱惑中守卫有限生命注意力，放大最高复利方向 | `ledger/compass.json`（北极星目标树、复利权重、高心流领域与反分心红线） |

---

## 二、目录结构

```text
prefrontal-nexus/
├── GEMINI.md                        # 第三脑常驻反谄媚与元认知宪章
├── README.md                        # 架构与使用手册
├── launch.bat                       # Windows 一键启动器（支持 --sync 重算指标与 DMN 候选池）
├── index.html                       # NEXUS 离线交互驾驶舱（校准曲线画布、偏误雷达、DMN 碰撞台、价值罗盘）
│
├── .agents/skills/                  # 四大前额叶 AI 技能矩阵
│   ├── predictive-calibrator/       # 技能 1：预测抽取、Brier 结算与高惊奇回流 DPO
│   ├── metacognitive-auditor/       # 技能 2：ACC 偏误扫描、四视角对抗剧场与事前验尸
│   ├── dmn-serendipity-engine/      # 技能 3：基于 PRISM 原型的远距离结构同构创意碰撞
│   └── value-attention-compass/     # 技能 4：长期北极星对齐与注意力复利审计
│
├── ledger/                          # 纯文本 UTF-8 真相源（十年数据主权）
│   ├── predictions.jsonl            # 可证伪预测与 Brier/惊奇值账本
│   ├── audits.jsonl                 # 元认知审计、偏误指纹与四视角事前验尸报告
│   ├── hypotheses.jsonl             # DMN 跨界原创假说库（含可证伪验证实验）
│   └── compass.json                 # 个人价值罗盘与注意力守门规则
│
├── scripts/                         # 原生 PowerShell 5.1 + 内嵌编译 .NET C# 确定性引擎
│   ├── NexusMath.cs                 # Brier Score / ECE / Log-Loss 惊奇比特 / DMN 远距离挖掘器
│   ├── nexus-cli.ps1                # 预测录入、结果结算（高惊奇自动同步 CORTEX DPO）、审计与假说落盘 CLI
│   ├── dmn-collide.ps1              # 实时扫描 CORTEX + PRISM 全库挖掘高距离跨界碰撞候选对
│   ├── build-nexus-bundle.ps1       # 打包全量账本与确定性统计至 data/nexus-bundle.js
│   └── verify-nexus.ps1             # 全库 Schema、概率区间、Brier 数学复算与三脑连通性自检
│
├── data/nexus-bundle.js             # 离线前端数据镜像（支持 file:// 免服务器直开）
├── styles/nexus.css                 # 前额叶指挥中心响应式双主题样式
└── ui/nexus-app.js                  # 校准曲线画布、偏误雷达画布、四视角剧场与交互式 DMN 实验室
```

---

## 三、常用本地命令行操作

```powershell
# 1. 登记一条新的可证伪预测（带主观把握概率 0.01~0.99）
powershell -ExecutionPolicy Bypass -File .\scripts\nexus-cli.ps1 -Action AddPrediction -Domain "AI工程" -Claim "..." -Prob 0.80 -Deadline "2027-01-31" -Falsification "..."

# 2. 结算预测结果（自动计算 Brier 分与惊奇比特；若惊奇 > 2.0 bits 自动向 CORTEX DPO 队列派发复盘样本！）
powershell -ExecutionPolicy Bypass -File .\scripts\nexus-cli.ps1 -Action ResolvePrediction -TargetId "pred-0005" -Outcome 1 -PostMortem "..."

# 3. 运行 DMN 远距离结构碰撞挖掘器（跨 CORTEX 记忆与 PRISM 八大原型找出词面最遥远的概念对）
powershell -ExecutionPolicy Bypass -File .\scripts\dmn-collide.ps1 -TopN 5

# 4. 重编译驾驶舱数据并执行全库数学自检
powershell -ExecutionPolicy Bypass -File .\scripts\build-nexus-bundle.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\verify-nexus.ps1
```
