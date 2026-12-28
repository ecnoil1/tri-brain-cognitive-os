---
name: stage-renderer-vault
description: >-
  Delivers interactive visual explanations via two synchronized channels: an immediate
  live Generative UI artifact in the chat conversation and a permanent verified Cognitive
  Atom registered in the local PRISM Knowledge Vault. Use after compiling and verifying
  a visual explanation.
---

# Stage Renderer & Local Vault Archiver (交互渲染与本地库沉淀器)

每次响应用户的知识探索请求时，执行**「即时体验 + 永久入库」双轨交付**：

## 轨道一：永久沉淀至本地 PRISM 知识库
1. 将编写好的认知原子保存至 `atoms/<domain>-<slug>.js`。
2. 运行注册脚本（内部会自动调用 `verify-atom.ps1` 校验，并自动更新 `atoms/registry.js` 与 `index.html` 的脚本挂载列表）：
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\register-atom.ps1 -AtomPath .\atoms\<domain>-<slug>.js -Archetype <archetype-id> -Tags "标签1,标签2,标签3"
   ```

## 轨道二：在当前对话中即时生成交互预览
1. 读取内置 Generative UI 技能规范（允许加载 `https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js`，并使用语义化主题变量 `--background`、`--card`、`--foreground`、`--muted-foreground`、`--border`、`--primary`）。
2. 可参考 [standalone-atom-template.html](./resources/standalone-atom-template.html) 的自包含结构，在当前会话的 Artifact 目录创建可独立交互的 HTML 实验台（设置 `ArtifactMetadata` 的 `UserFacing: true, RequestFeedback: false`）。
3. 在回复中向用户提供：
   - 核心本质的一句话洞察；
   - 即时交互预览 Artifact 的可点击文件链接；
   - 本地知识库新增认知原子文件的可点击链接与 `index.html` 总工作台入口。
