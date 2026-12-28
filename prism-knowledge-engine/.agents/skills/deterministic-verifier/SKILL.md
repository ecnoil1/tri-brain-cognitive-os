---
name: deterministic-verifier
description: >-
  Verifies mathematical, physical, numerical, and structural integrity of PRISM
  Cognitive Atoms before delivering or archiving them. Use whenever creating or
  modifying any interactive simulation or Cognitive Atom.
---

# Deterministic Math & Physics Verifier (真值与稳定性校验器)

为了彻底杜绝大模型“手算假坐标”或“数值爆炸产生 NaN 白屏”误导学习者，所有可视化交付前必须通过以下四重确定性校验：

## 四重真值检查清单

1. **禁止伪造曲线（Zero Fake Curves）**：
   - 严禁用手写贝塞尔控制点去“模仿”正弦衰减、高斯扩散、相空间螺旋或贝叶斯后验。
   - 必须通过 `PRISM.Kernel`（或显式编写的确定性代数/差分/RK4 方程）由真实模型参数实时算出坐标点。

2. **数值稳定性与边界钳制（Numerical Stability Guard）**：
   - 偏微分方程推进必须检查 CFL 库朗数或自动分子步（参考 `K.pde.stepAdvectionDiffusion1D`）。
   - 指数增长或右半平面发散演示必须对渲染坐标施加 `K.clamp` 保护，防止 `Infinity` 或 `NaN` 污染 Canvas 上下文。
   - 除法运算分母必须加下界保护（如 `Math.max(1e-8, denom)`）。

3. **量纲与极限退化一致性（Limiting Case Sanity Check）**：
   - 检查混音台极限状态：当某一项被 `MUTE`（权重为 0）时，系统必须准确退化到对应的物理基准态（如扩散系数 $\nu=0$ 时波形不得无故耗散；阻尼为 0 时振幅必须守恒；似然比为 1 时后验必须严格等于先验）。

4. **执行自动化脚本校验**：
   在 PowerShell 中运行本地校验脚本验证语法括号平衡与五幕剧结构完整性：
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\verify-atom.ps1 -AtomPath .\atoms\<your-atom>.js
   ```
   校验返回退出码 `0` 后方可调用 `register-atom.ps1` 入库。
