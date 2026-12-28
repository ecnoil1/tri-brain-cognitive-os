# CORTEX 记忆皮层与个人数据集锻造厂 (v1.0)

> **CORTEX** (*Cognitive Consolidation, Bi-Temporal Memory & Dataset Foundry*) 是与 **PRISM（万物棱镜可视化知识工程）** 并排运行的双生核心基础设施。  
> 如果说 **PRISM** 是负责“拆解未知、看穿本质”的**前额叶视觉实验室**，那么 **CORTEX** 就是负责“收割每一次对话、夜间睡眠去噪巩固、消解新旧认知冲突、沉淀长效记忆与高纯度个人数据集”的**外接海马体与大脑皮层**。

---

## 一、核心工程设计原则

1. **不可变原始账本（Immutable Episodic Ledger）**：一切原始对话（Antigravity 本地 `brain/` 真实日志 + `inbox/` 外部 ChatGPT/Claude/Markdown 导入）只追加进 `ledger/`，保留精确 `conversation://<id>#step-<n>` 溯源指针，永不篡改原始历史，随时可全量重放编译。
2. **双时态版本演进记忆（Bi-Temporal Memory Superseding）**：拒绝普通向量库“新旧结论混杂打架”。每一条语义记忆均携带 `valid_from`、`valid_until`、`supersedes`、`superseded_by` 与 `supersede_reason`。当你的认知升级或架构推翻重来时，旧记忆自动退居历史链，默认检索只召回**现行有效真值**，同时完整保留你的**思想进化轨迹**。
3. **一源蒸馏，三路资产复利**：每次“睡眠巩固”同时产出：
   - **长效记忆数据库 (`memory/`)**：情景记忆 + 双时态语义断言 + 个人认知画像 + 程序性技能候选；
   - **活体双链概念知识库 (`wiki/`)**：按“概念主题”持续生长融合的 Markdown 双链卡片（原生兼容 Obsidian 与本地驾驶舱）；
   - **工业级个人数据集 (`datasets/`)**：自动生成 **SFT 黄金思维链集**、**DPO 纠偏偏好对比集**、**主动回忆间隔评测集** 与 **自包含原子命题 RAG 集**。
4. **十年数据主权与零外部依赖**：所有核心真相源均为纯文本 UTF-8 `.jsonl` 与 `.md`，底层引擎基于 Windows 原生 PowerShell 5.1 + 内嵌编译 `.NET C#` 高速中英混合分词与 BM25/图谱检索引擎，前端驾驶舱支持离线 `file://` 双击直开。

---

## 二、目录结构全景

```text
cortex-memory-foundry/
├── GEMINI.md                          # 工作区常驻记忆宪章（自动启用记忆检索与睡眠巩固工作流）
├── README.md                          # 架构说明与操作手册
├── launch.bat                         # Windows 一键启动器（打开记忆星图与数据集驾驶舱）
├── index.html                         # CORTEX 离线可视化记忆星图、双时态检索与数据集驾驶舱
│
├── .agents/skills/                    # 四大记忆与数据集 AI 技能矩阵
│   ├── conversation-harvester/        # 技能 1：多源对话增量收割（Antigravity brain + inbox 外部平台）
│   ├── sleep-consolidator/            # 技能 2：四路睡眠巩固编译器（提纯记忆/消解冲突/更Wiki/锻造数据集）
│   ├── memory-retriever/              # 技能 3：中英混合 BM25 + 双时态有效态 + 概念图谱联合检索
│   └── prism-symbiosis/               # 技能 4：CORTEX <-> PRISM 双向联动（盲区派单可视化 & 已掌握模型回写）
│
├── schemas/
│   └── data-contracts.md              # 账本、双时态记忆、知识卡片与四大数据集严格字段契约
│
├── inbox/                             # 外部对话导入投递箱（拖入 ChatGPT/Claude JSON 或 Markdown 即自动解析）
│   └── README.md
│
├── ledger/                            # Layer 0：不可变原始情景账本（自动由收割机维护）
│   ├── sessions.jsonl                 # 会话级元数据、模型与 Token 统计
│   ├── turns.jsonl                    # 标准化逐轮对话（纯净提问、思维链摘要、工具轨迹、最终回复）
│   └── watermarks.json                # 增量收割水位线游标（幂等防重）
│
├── memory/                            # Layer 1A：双时态长效记忆数据库
│   ├── episodic.jsonl                 # 情景记忆时间轴（关键里程碑、决策与顿悟事件）
│   ├── semantic.jsonl                 # 双时态语义断言库（支持 Supersede 新旧演进链）
│   ├── procedural.jsonl               # 程序性工作流与避坑铁律（可晋升为 AI Skill / Rule）
│   ├── profile.json                   # 个人认知画像、思维偏好与已掌握心智模型图谱
│   └── prism_queue.jsonl              # 待移交 PRISM 生成交互可视化的难点孵化队列
│
├── wiki/                              # Layer 1B：按概念聚合生长的活体双链知识库
│   ├── index.md                       # 知识库总目录与主题拓扑
│   └── concepts/                      # 概念主题卡片（含 [[双向链接]]、对话溯源与 PRISM 原子锚点）
│
├── datasets/                          # Layer 1C：个人高纯度数据集锻造厂（标准 HuggingFace / TRL JSONL）
│   ├── sft_golden_reasoning.jsonl     # SFT 黄金第一性原理推理指令集
│   ├── dpo_preferences.jsonl          # DPO 纠偏与认知审美偏好对比集 (Chosen vs Rejected + Critique)
│   ├── active_recall_eval.jsonl       # 主动回忆与反直觉边界评测题库
│   └── rag_atomic_chunks.jsonl        # 去指代消解的自包含原子知识命题集
│
├── data/
│   └── cortex-bundle.js               # 自动编译的离线前端数据镜像（供 index.html 在 file:// 下零延迟渲染）
│
├── styles/
│   └── cortex.css                     # 记忆驾驶舱响应式亮/暗双主题样式
│
├── ui/
│   └── cortex-app.js                  # 力导向记忆星图画布、客户端混合检索、双时态演进对比与数据集导出引擎
│
└── scripts/                           # 原生 PowerShell + 内嵌 .NET C# 高性能工程管线
    ├── CortexCore.cs                  # .NET C# 核心引擎（JSONL 高速解析、CJK 二元分词 + Okapi BM25 混合检索）
    ├── harvest.ps1                    # 自动增量扫描 Antigravity 本地 brain/ 与 inbox/ 并写入 ledger/
    ├── query-memory.ps1               # 命令行/AI 混合记忆检索器（支持现行有效过滤、双时态历史链、图扩展）
    ├── consolidate.ps1                # 记忆新增、双时态推翻取代（Supersede）、数据集安全追加与校验 CLI
    ├── sync-prism.ps1                 # 与 ../prism-knowledge-engine 双向同步认知原子与掌握度锚点
    ├── build-bundle.ps1               # 将全部 JSONL + Wiki 编译打包为 data/cortex-bundle.js 刷新驾驶舱
    └── verify-foundry.ps1             # 全库 Schema 完整性、双时态无环性、数据集格式与索引健康度自检
```

---

## 三、快速上手命令

### 1. 打开可视化记忆星图与数据集驾驶舱
直接双击 `launch.bat` 或用浏览器打开 `index.html`。

### 2. 一键增量收割所有本地新对话并刷新驾驶舱
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\harvest.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\sync-prism.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\build-bundle.ps1
```

### 3. 混合检索你的长效记忆（支持中英文、公式符号与历史演进链）
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\query-memory.ps1 -Query "可视化知识工程 确定性内核 双时态" -TopK 5
powershell -ExecutionPolicy Bypass -File .\scripts\query-memory.ps1 -Query "对话知识库架构" -IncludeSuperseded
```

### 4. 在 Antigravity 中开启“全自动夜间睡眠巩固”
将本目录设为工作区后，对 AI 说：
- *“执行一次睡眠巩固（Sleep Consolidation），把最新收割的对话提纯进长效记忆库、概念 Wiki 和 SFT/DPO 数据集”*；
- 或输入 `/schedule` 配置每日定时后台自动化任务，实现真正的“白天自由对话探索，夜间自动结晶为长期记忆与训练数据集”。
