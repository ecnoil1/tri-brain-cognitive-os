# CORTEX 外部对话导入投递箱 (`inbox/`)

除了自动扫描 Antigravity 本地 `brain/` 对话日志外，你可以随时将其他 AI 平台或笔记软件导出的文件放入本目录，运行 `scripts\harvest.ps1` 即可自动识别并统一清洗进 `ledger/` 账本：

## 原生支持的 4 种外部格式

1. **ChatGPT 官方导出 (`*.chatgpt.json` 或含 `mapping` 树的 `*.json`)**
   - Settings → Data Controls → Export Data 解压出的 `conversations.json` 直接拖入本目录。
2. **Claude 官方导出 (`*.claude.json` 或含 `chat_messages` 的 `*.json`)**
   - Claude 导出的对话 JSON 文件直接拖入本目录。
3. **通用 OpenAI / ShareGPT 消息流 (`*.jsonl`)**
   - 每行包含 `{"title": "...", "messages": [{"role": "user", "content": "..."}, {"role": "assistant", "content": "..."}]}`。
4. **Markdown 对话笔记 (`*.md`，`README.md` 除外)**
   - 支持 `## User` / `## Assistant`（或 `## 提问` / `## 回答`）分段，也支持普通读书/思考笔记自动作为单轮自省情景导入。
