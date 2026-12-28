---
name: visual-dsl-compiler
description: >-
  Compiles a 5-Act pedagogical blueprint into a valid PRISM Cognitive Atom JavaScript
  module using PRISM.Kernel and PRISM.Primitives, complete with Term Mixer, Dual-Space
  viewports, direct canvas drag handles, and micro-challenge evaluation. Use when authoring
  or extending visual explanations in the PRISM repository.
---

# Visual DSL Compiler (PRISM 认知原子编译器)

此技能负责将教学蓝图编译为符合本地引擎契约的 `atoms/<domain>-<slug>.js` 模块。

## 编译流程

1. **读取认知原子接口规范**：
   编写新原子前，请查阅 [atom-schema.md](./references/atom-schema.md) 获取 `window.PRISM.registerAtom`、`PRISM.Kernel` 与 `PRISM.Primitives` 的完整 API 签名。

2. **遵循三大交互设计准则**：
   - **直接操纵优先**：至少提供 1 个画布内可直接拖拽的几何手柄（通过 `render()` 返回 `{ handles: [...] }` 并在 `onDrag(state, id, wx, wy)` 中回写 `state.params` 与 `state.targetParams`）。
   - **混音台真实生效**：在数值计算与渲染中必须读取 `state.getTermWeight('<key>')`，确保用户点击 `MUTE` 或 `SOLO` 时物理方程/因果机制发生真实的动力学改变，而非仅隐藏图层。
   - **悬停双向高亮**：在 `render()` 中检查 `state.hoveredToken`，当用户鼠标悬停顶部公式项时，对画布上对应的箭头、区域或包络线开启加粗与 `glow: true` 高亮。

3. **文件命名与编码规范**：
   - 存放路径：`atoms/<archetypePrefix>-<topic-slug>.js`（使用 UTF-8 编码，经典 IIFE 闭包 `(function () { ... })();`，保证离线 `file://` 与 `http://` 双环境零报错运行）。
