# PRISM Cognitive Atom Schema & Engine API Reference

## 1. 认知原子注册结构 (`atoms/<slug>.js`)

```javascript
(function () {
  const K = window.PRISM.Kernel;
  const P = window.PRISM.Primitives;

  window.PRISM.registerAtom({
    id: 'domain-topic-slug',              // 唯一小写连字符 ID
    title: '知识点主标题',
    subtitle: '一句话副标题（点破直觉转换）',
    domain: 'fields-pde',                 // 八大原型 ID 之一
    domainLabel: 'A2 · 场·通量与控制方程',
    essence: '直指知识本质的不变量陈述（2~3句以内）',
    prerequisites: [                      // 分形下钻前置链接
      { id: 'math-svd-eigen', label: '前置概念名称' }
    ],
    isomorphisms: [                       // 跨学科同构映射（至少 3~4 个领域）
      { domain: '学科领域', topic: '同构现象名称', mapping: '变量与机制一一对应说明', atomId: '可选跳转ID' }
    ],
    formula: [                            // 彩色可悬停/点击公式或机制条
      { id: 'lhs', latex: '∂u/∂t', label: '局地变化率', color: '#e2e8f0', desc: '悬停直觉解释' },
      { op: '=' },
      { id: 'term1', latex: '−c·∂u/∂x', label: '对流项', color: '#38bdf8', termKey: 'adv', desc: '绑定 termKey 后点击公式即可直接静音该项' }
    ],
    termMixer: [                          // 方程/机制混音台通道（支持 ON/MUTE 与 SOLO）
      { key: 'adv', label: '对流输运项', color: '#38bdf8', enabled: true, weight: 1.0 }
    ],
    params: [                             // 连续参数滑块
      { key: 'c', label: '流速 c', min: -2, max: 2, step: 0.1, value: 1.0, unit: 'm/s', digits: 1 }
    ],
    acts: [                               // 严格 5 幕（Acts 1..5）
      {
        tag: '第一幕 · 旧直觉的困境',
        title: '分幕标题',
        narrative: '支持 <strong> 强调的分步引导说明',
        insight: '核心顿悟：一句话提炼本幕不变量',
        preset: { solo: null, terms: { adv: true }, params: { c: 1.0 } },
        highlightTokens: ['lhs', 'term1']
      }
      // ... 共 5 幕
    ],
    challenge: {                          // 10 秒动手微挑战
      title: '微挑战标题',
      prompt: '明确告知用户如何操作达成什么定量/几何现象',
      check(state) {
        return { passed: false, progressText: '实时进度反馈读数' };
      },
      successMsg: '通关后的深层原理揭示'
    },
    init(state) {},                       // 初始化 state.custom
    step(state, dt) {},                   // 每帧推进仿真（暂停时不调用）
    onDrag(state, handleId, wx, wy) {},   // 画布手柄直接拖拽回调
    getMetrics(state) {                   // 画布下方 3~4 个实时定量指标
      return [{ label: '指标名', value: '1.00' }];
    },
    render(state, canvasInfo, interact) { // 绘制双屏对偶视口并返回拖拽手柄列表
      // canvasInfo = { ctx, width, height, dpr, palette }
      return { handles: [] };
    }
  });
})();
```

## 2. 确定性内核速查 (`window.PRISM.Kernel`)
- `K.clamp(v, min, max)`, `K.lerp(a, b, t)`, `K.smoothstep(t)`, `K.linspace(a, b, n)`, `K.formatNum(v, digits)`
- `K.linalg`: `matVec2`, `matMul2`, `transpose2`, `rot2`, `lerpMat2`, `norm2`, `normalize2`, `dot2`, `det2`, `trace2`, `eigen2`, `svd2`, `interpolateSVDStage`
- `K.ode`: `rk4Step(derivFn, t, state, dt, params)`, `integrate(derivFn, t0, state0, dt, steps, params)`
- `K.pde`: `createInitialProfile1D`, `stepAdvectionDiffusion1D`, `computeFieldDiagnostics1D`, `diffOperators2D`
- `K.control`: `secondOrderStep(sigma, omegaD, opts)`
- `K.prob`: `binaryEntropy`, `binaryKL`, `bayes2D(prior, sens, fpr, opts)`
- `K.opt`: `grad2D`, `analyzeConstraintEquilibrium(fFn, gFn, x, y)`
- `K.systems`: `simulateDelayedFeedback(cfg)`

## 3. 视觉原语速查 (`window.PRISM.Primitives`)
- 布局与坐标：`P.splitDualSpace(ctx, width, height, palette, opts)`, `P.drawSinglePane(...)`, `P.createViewport(rect, worldBounds)`, `P.createSquareViewport(rect, halfExtent)`
- 几何与场渲染：`P.drawAxes`, `P.drawWarpedGrid`, `P.drawUnitCircleMap`, `P.drawArrow`, `P.drawPolyline`, `P.drawFilledCurve`, `P.drawContourField`, `P.drawDragHandle`, `P.drawBadge`, `P.withAlpha`
