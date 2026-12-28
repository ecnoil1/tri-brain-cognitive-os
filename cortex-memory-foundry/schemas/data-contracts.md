# CORTEX 数据结构与字段契约规范 (Data Contracts v1.0)

所有持久化真相源文件均采用 **UTF-8 无 BOM 编码** 的 `.jsonl`（每行一个独立 JSON 对象）或带 YAML 元数据的 `.md`，保证零锁定与十年可读性。

---

## 1. Layer 0：不可变原始情景账本 (`ledger/`)

### 1.1 `ledger/sessions.jsonl`
记录每个会话的全局元数据与统计：
```json
{
  "conv_id": "demo-session-001",
  "source_platform": "antigravity",
  "conv_uri": "conversation://demo-session-001",
  "title": "开启可视化知识工程 PRISM 与长效记忆系统架构设计",
  "started_at": "2026-12-27T07:32:18Z",
  "updated_at": "2026-12-28T11:59:40Z",
  "user_turn_count": 5,
  "assistant_turn_count": 4,
  "total_steps": 87,
  "models_used": ["gemini-4-neon-high", "gemini-4-carbon-high"],
  "total_input_tokens": 210450,
  "total_output_tokens": 48200,
  "artifacts_generated": ["prism_interactive_preview.html"],
  "content_hash": "sha256-..."
}
```

### 1.2 `ledger/turns.jsonl`
将含大量工具调用的原始日志清洗配对为高可读性的「用户提问 → 推理轨迹 → 最终回复」轮次单元：
```json
{
  "turn_id": "28b1a1b7-turn-01",
  "conv_id": "demo-session-001",
  "turn_index": 1,
  "timestamp": "2026-12-27T07:32:18Z",
  "user_prompt": "我想要开启一项知识工程...",
  "thinking_summary": "识别出符号与直觉断裂的核心矛盾，设计四层认知解构与确定性内核架构...",
  "tools_invoked": [],
  "assistant_response": "你描述的本质上不是一个做 PPT/画图工具的项目...",
  "model": "gemini-4-neon-high",
  "step_span": [0, 1]
}
```

---

## 2. Layer 1A：双时态长效记忆数据库 (`memory/`)

### 2.1 `memory/episodic.jsonl`（情景事件记忆）
```json
{
  "id": "ep-20261227-01",
  "conv_id": "demo-session-001",
  "conv_uri": "conversation://demo-session-001",
  "timestamp": "2026-12-27T08:30:00Z",
  "title": "从零构建 PRISM 万物棱镜可视化知识工程 v1.0",
  "summary": "确立了五幕剧认知文法、方程混音台、双屏对偶空间与确定性数学内核架构，落地六大跨学科标杆认知原子。",
  "key_decisions": ["采用经典 IIFE 模块兼容 file:// 离线直开", "计算交给确定性内核杜绝 AI 视觉幻觉"],
  "breakthroughs": ["万物八大结构原型归约法", "方程混音台 Solo/Mute 反事实证伪交互"],
  "tags": ["PRISM", "知识工程", "可视化", "系统架构"],
  "prism_atoms": ["math-svd-eigen", "physics-advection-diffusion", "control-poles-dynamics", "prob-bayes-entropy", "opt-lagrange-equilibrium", "system-feedback-emergence"]
}
```

### 2.2 `memory/semantic.jsonl`（双时态语义断言记忆）
核心特性：**旧认知绝不静默覆盖**，通过 `valid_until` 与 `superseded_by` 构建思想演进有向链：
```json
{
  "id": "sem-0002",
  "topic": "知识可视化技术架构",
  "claim": "教学可视化必须遵循『薄 AI 编排 + 厚确定性计算内核』：AI 仅负责五幕剧叙事与声明式参数配置，所有微分方程、SVD 分解、概率面积与等高线必须由确定性数学内核实时求解。",
  "category": "architectural_principle",
  "importance": 5,
  "confidence": 0.99,
  "tags": ["确定性内核", "防幻觉", "PRISM", "AI编译"],
  "valid_from": "2026-12-27T08:00:50Z",
  "valid_until": null,
  "supersedes": "sem-0001",
  "superseded_by": null,
  "supersede_reason": "推翻了让大模型每次从零手写全量 Canvas/动画坐标代码的初步设想，消除了物理失真与风格割裂风险。",
  "source_conv_id": "demo-session-001",
  "source_turn_id": "28b1a1b7-turn-02",
  "wiki_slug": "executable-mental-models",
  "prism_atom_id": "physics-advection-diffusion"
}
```

### 2.3 `memory/procedural.jsonl`（程序性工作流与工程铁律）
```json
{
  "id": "proc-0001",
  "title": "Windows 本地离线 Web 知识工程零依赖兼容铁律",
  "trigger_context": "当在无 Node/Python 环境的 Windows 本地构建可离线直开的多文件交互前端或 PowerShell 自动化脚本时",
  "procedure": "前端模块使用经典 <script> + IIFE 挂载全局命名空间（避免 file:// 下 ES Module CORS 拦截）；PowerShell 5.1 脚本源码保持纯 ASCII 字符并通过显式 UTF8Encoding(false) 读写中文 JSONL/Markdown，彻底免疫 GBK 编码解析故障。",
  "evidence_count": 2,
  "promoted_target": ".agents/skills/stage-renderer-vault/SKILL.md",
  "created_at": "2026-12-27T08:15:00Z"
}
```

---

## 3. Layer 1C：个人高纯度数据集锻造厂 (`datasets/`)

1. **`datasets/sft_golden_reasoning.jsonl`**：兼容 HuggingFace TRL / ShareGPT 微调规范，包含 `id`、`domain`、`messages`（`system` / `user` / `assistant`）、`distilled_cot`、`quality_score`、`source_uri`。
2. **`datasets/dpo_preferences.jsonl`**：兼容标准 DPO 偏好对齐训练，包含 `id`、`domain`、`prompt`、`chosen`、`rejected`、`critique`、`design_principle`、`source_uri`。
3. **`datasets/active_recall_eval.jsonl`**：主动回忆与认知边界测试题库，包含 `id`、`concept`、`archetype`、`question`、`trap_intuition`（常见错误直觉）、`essence_answer`、`verification_experiment`、`prism_atom_id`。
4. **`datasets/rag_atomic_chunks.jsonl`**：消除上下文指代歧义的自包含原子命题块，包含 `id`、`topic_path`、`atomic_proposition`、`keywords`、`active_status`、`source_uri`。
