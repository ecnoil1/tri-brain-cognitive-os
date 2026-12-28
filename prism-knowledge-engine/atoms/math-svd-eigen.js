/**
 * Cognitive Atom 1: [Archetype A1 · Space, Transformation & Invariance]
 * Linear Transformation, Eigenvectors & Singular Value Decomposition (SVD)
 */
(function () {
  const K = window.PRISM.Kernel;
  const P = window.PRISM.Primitives;

  function buildEffectiveMatrix(state) {
    const p = state.params;
    const Mraw = [
      [p.a11, p.a12],
      [p.a21, p.a22]
    ];
    const svd = K.linalg.svd2(Mraw);
    const wVt = state.getTermWeight('vt');
    const wSig = state.getTermWeight('sigma');
    const wU = state.getTermWeight('u');

    const I = [[1, 0], [0, 1]];
    const VtEff = K.linalg.lerpMat2(I, svd.Vt, K.clamp(wVt, 0, 1));
    const SigEff = [
      [K.lerp(1, svd.s1, K.clamp(wSig, 0, 1)), 0],
      [0, K.lerp(1, svd.s2, K.clamp(wSig, 0, 1))]
    ];
    const UEff = K.linalg.lerpMat2(I, svd.U, K.clamp(wU, 0, 1));

    const M = K.linalg.matMul2(UEff, K.linalg.matMul2(SigEff, VtEff));
    return { Mraw, M, svd, eig: K.linalg.eigen2(M) };
  }

  window.PRISM.registerAtom({
    id: 'math-svd-eigen',
    title: '空间线性变换、特征向量与奇异值分解 (SVD)',
    subtitle: '揭开矩阵数字方阵背后的几何真相：一切线性纠缠都只是「旋转 → 正交伸缩 → 旋转」',
    domain: 'space-transform',
    domainLabel: 'A1 · 空间变换与不变量',
    essence: '矩阵不是一堆死数字，而是空间的「变形动作」。特征向量是在变形中不偏转方向的骨架轴；而奇异值分解 (A = U Σ Vᵀ) 证明了任何复杂的变形都能拆解为两步正交旋转夹一步纯粹坐标轴拉伸。',
    prerequisites: [],
    isomorphisms: [
      { domain: '数据科学与 AI', topic: 'PCA 降维与大模型 LoRA 低秩微调', mapping: '保留最大奇异值 σ₁ 对应的主方向，丢弃接近 0 的次要奇异方向，用极少参数抓住高维空间骨架' },
      { domain: '连续介质力学', topic: '应变张量与主应力方向', mapping: '材料微元受力扭曲时，奇异向量给出纯拉伸/压缩无剪切的主轴方向' },
      { domain: '量子力学与振动', topic: '算符本征态与多自由度简正模态', mapping: '在特征基坐标系下，原本互相耦合的微分方程彻底解耦为各自独立的单自由度演化', atomId: 'control-poles-dynamics' },
      { domain: '图像与信号压缩', topic: '低秩矩阵近似', mapping: '一张复杂图像矩阵只取前 k 个奇异值分量 uᵢ·σᵢ·vᵢᵀ 叠加即可高保真还原' }
    ],

    formula: [
      { id: 'ax', latex: 'A · x', label: '空间总变换', color: '#e2e8f0', desc: '矩阵 A 作用于任意输入向量 x，将单位圆映射为倾斜椭圆，网格发生剪切与缩放' },
      { op: '=' },
      { id: 'u', latex: 'U', label: '终态正交旋转', color: '#fb7185', termKey: 'u', desc: '左奇异正交矩阵：将拉伸后的标准椭圆旋转/反射到最终姿态（不改变面积与夹角）' },
      { op: '·' },
      { id: 'sigma', latex: 'Σ (σ₁, σ₂)', label: '主轴纯伸缩', color: '#fbbf24', termKey: 'sigma', desc: '奇异值对角阵：沿相互垂直的主轴分别拉伸 σ₁ 倍与 σ₂ 倍，面积缩放率恰为 σ₁·σ₂ = |det A|' },
      { op: '·' },
      { id: 'vt', latex: 'Vᵀ', label: '初态对齐旋转', color: '#38bdf8', termKey: 'vt', desc: '右奇异正交矩阵转置：先把输入空间的主方向旋转对齐到标准坐标轴' }
    ],

    termMixer: [
      { key: 'vt', label: '第一步：初态对齐旋转 Vᵀ', color: '#38bdf8', enabled: true, weight: 1.0 },
      { key: 'sigma', label: '第二步：正交主轴伸缩 Σ', color: '#fbbf24', enabled: true, weight: 1.0 },
      { key: 'u', label: '第三步：终态定向旋转 U', color: '#fb7185', enabled: true, weight: 1.0 }
    ],

    params: [
      { key: 'a11', label: '基向量 a₁ 横坐标 (a₁₁)', min: -2.2, max: 2.2, step: 0.05, value: 1.5, digits: 2 },
      { key: 'a21', label: '基向量 a₁ 纵坐标 (a₂₁)', min: -2.2, max: 2.2, step: 0.05, value: 0.5, digits: 2 },
      { key: 'a12', label: '基向量 a₂ 横坐标 (a₁₂)', min: -2.2, max: 2.2, step: 0.05, value: 0.6, digits: 2 },
      { key: 'a22', label: '基向量 a₂ 纵坐标 (a₂₂)', min: -2.2, max: 2.2, step: 0.05, value: 1.2, digits: 2 },
      { key: 'probeAngle', label: '探测向量 x 角度 θ', min: -180, max: 180, step: 1, value: 68, unit: '°', digits: 0 }
    ],

    acts: [
      {
        tag: '第一幕 · 旧直觉的困境',
        title: '为什么四个数字相乘会把空间拧成麻花？',
        narrative: '教科书让你背诵行乘列的乘法口诀，却掩盖了核心事实：<strong>矩阵的两列，就是原空间标准基向量 i=(1,0) 和 j=(0,1) 变形后的新落点</strong>。试着直接在右图拖拽基向量终点，或转动左图的橙色探测向量 x，观察几乎所有向量在变换后都偏离了原来的方向。',
        insight: '核心顿悟：只要盯住两个基向量落去了哪里，整个线性空间中无穷多个点的命运就已经被唯一锁死。',
        preset: { params: { a11: 1.5, a21: 0.5, a12: 0.6, a22: 1.2, probeAngle: 68 }, terms: { vt: true, sigma: true, u: true } },
        highlightTokens: ['ax']
      },
      {
        tag: '第二幕 · 极简玩具模型',
        title: '如果只允许沿坐标轴纯粹伸缩（Solo Σ）',
        narrative: '我们已经为你<strong>独奏（SOLO）了中间的纯伸缩项 Σ</strong>，静音了两端旋转。此时网格不再倾斜剪切，水平方向伸长 σ₁ 倍，垂直方向缩放 σ₂ 倍，单位圆干干净净地变成正放的椭圆。',
        insight: '核心顿悟：世界上最简单的矩阵就是对角阵——各个维度彻底解耦，互不干扰。',
        preset: { solo: 'sigma', params: { a11: 1.6, a21: 0.6, a12: 0.6, a22: 1.1 } },
        highlightTokens: ['sigma']
      },
      {
        tag: '第三幕 · 逐项组装 SVD',
        title: '任何扭曲矩阵 = 旋转 Vᵀ → 纯伸缩 Σ → 旋转 U',
        narrative: '现在三项全部开启！尝试在右侧<strong>方程混音台</strong>依次静音 U 或 Vᵀ：你会亲眼看到，无论矩阵多么歪斜非对称，它总是先把一对相互垂直的输入方向（右奇异向量 v₁, v₂）转正，拉伸 σ₁, σ₂ 倍后，再转到输出椭圆的长短半轴（左奇异向量 u₁, u₂）！',
        insight: '核心顿悟：SVD 告诉我们「正交性」从未真正消失——总有一对互相垂直的输入轴，变形后依然互相垂直！',
        preset: { solo: null, terms: { vt: true, sigma: true, u: true }, params: { a11: 1.5, a21: 0.8, a12: -0.3, a22: 1.1 } },
        highlightTokens: ['u', 'sigma', 'vt']
      },
      {
        tag: '第四幕 · 对偶空间与特征不变量',
        title: '寻找变形中「绝不偏转方向」的脊梁：特征向量',
        narrative: '注意区分两组轴：<strong>奇异向量（黄/粉虚线椭圆半轴）追求正交性</strong>，而<strong>特征向量（绿色贯穿轴）追求方向不变（A·x = λ·x）</strong>。在左图直接拖拽橙色探测向量 x 绕圈旋转，观察右图中虚线原方向 x 与实线输出 A·x 何时完全重合！',
        insight: '核心顿悟：当探测向量落在特征轴上时，复杂的矩阵乘法瞬间退化为简单的标量数乘 λ·x。',
        preset: { solo: null, terms: { vt: true, sigma: true, u: true }, params: { a11: 1.5, a21: 0.5, a12: 0.6, a22: 1.2, probeAngle: 25 } },
        highlightTokens: ['ax']
      },
      {
        tag: '第五幕 · 极限失稳与空间坍缩',
        title: '奇异退化（det A = 0）与纯旋转无实特征值',
        narrative: '当两列基向量共线时（本幕预设），<strong>第二个奇异值 σ₂ 归零，行列式 det A = 0</strong>！整个二维平面被彻底压扁成一条一维直线，丢失的信息永远无法求逆找回。你还可以把 a₁₂ 设为 -1、a₂₁ 设为 1 体验没有任何实特征向量的纯旋转矩阵！',
        insight: '核心顿悟：矩阵不可逆的几何本质不是“除以零报错”，而是高维体积坍缩成了低维薄片（核空间非零）。',
        preset: { solo: null, terms: { vt: true, sigma: true, u: true }, params: { a11: 1.4, a21: 0.7, a12: 0.8, a22: 0.4, probeAngle: -26 } },
        highlightTokens: ['sigma']
      }
    ],

    challenge: {
      title: '10 秒动手微挑战：亲手捕获特征向量（Eigenvector Hunting）',
      prompt: '在左侧原空间直接拖动橙色探测向量 x（或调节角度 θ），使右图中变换后的输出向量 A·x 与输入方向 x 完全共线（夹角误差 |sin Δθ| < 0.04，且 |A·x| > 0.3）！',
      check(state) {
        const info = buildEffectiveMatrix(state);
        const rad = (state.params.probeAngle * Math.PI) / 180;
        const x = [Math.cos(rad), Math.sin(rad)];
        const ax = K.linalg.matVec2(info.M, x);
        const lenAx = K.linalg.norm2(ax);
        const cross = Math.abs(x[0] * ax[1] - x[1] * ax[0]) / Math.max(1e-6, lenAx);
        const passed = lenAx > 0.3 && cross < 0.04;
        return {
          passed,
          progressText:
            '当前方向偏角 |sin Δθ| = ' +
            K.formatNum(cross, 3) +
            (info.eig.hasReal ? '（目标 < 0.04，继续转动橙色手柄对齐绿色特征轴！）' : '（当前矩阵为旋转态无实特征向量，请先调整基向量使判别式 ≥ 0）')
        };
      },
      successMsg: '你亲手捕获了不变子空间！此时 A·x = λ·x，矩阵在这个方向上只做纯伸缩而不产生任何旋转偏折。'
    },

    onDrag(state, handleId, wx, wy) {
      if (handleId === 'probe') {
        const deg = Math.round((Math.atan2(wy, wx) * 180) / Math.PI);
        state.params.probeAngle = deg;
        state.targetParams.probeAngle = deg;
      } else if (handleId === 'col1') {
        state.params.a11 = K.clamp(Math.round(wx * 20) / 20, -2.2, 2.2);
        state.params.a21 = K.clamp(Math.round(wy * 20) / 20, -2.2, 2.2);
        state.targetParams.a11 = state.params.a11;
        state.targetParams.a21 = state.params.a21;
      } else if (handleId === 'col2') {
        state.params.a12 = K.clamp(Math.round(wx * 20) / 20, -2.2, 2.2);
        state.params.a22 = K.clamp(Math.round(wy * 20) / 20, -2.2, 2.2);
        state.targetParams.a12 = state.params.a12;
        state.targetParams.a22 = state.params.a22;
      }
    },

    getMetrics(state) {
      const info = buildEffectiveMatrix(state);
      const det = K.linalg.det2(info.M);
      const svd = info.svd;
      const eigStr = info.eig.hasReal
        ? K.formatNum(info.eig.values[0], 2) + ', ' + K.formatNum(info.eig.values[1], 2)
        : K.formatNum(info.eig.realPart, 2) + ' ± ' + K.formatNum(info.eig.imagPart, 2) + 'i';
      return [
        { label: '面积缩放率 det(A)', value: K.formatNum(det, 2) + (Math.abs(det) < 0.05 ? ' (坍缩!)' : 'x') },
        { label: '奇异值 (σ₁, σ₂)', value: K.formatNum(svd.s1, 2) + ', ' + K.formatNum(svd.s2, 2) },
        { label: '特征值 (λ₁, λ₂)', value: eigStr },
        { label: '条件数 κ = σ₁/σ₂', value: svd.s2 > 1e-3 ? K.formatNum(svd.s1 / svd.s2, 1) : '∞ (奇异)' }
      ];
    },

    render(state, canvasInfo, interact) {
      const { ctx, width, height, palette } = canvasInfo;
      const panes = P.splitDualSpace(ctx, width, height, palette, {
        leftTitle: '原空间 ℝ²（拖拽橙色探测向量 x）',
        rightTitle: '变换后空间 A·ℝ²（可直接拖拽基向量 a₁, a₂）',
        leftColor: palette.cyan,
        rightColor: palette.rose
      });

      const vpLeft = P.createSquareViewport(panes.leftRect, 2.4);
      const vpRight = P.createSquareViewport(panes.rightRect, 2.8);

      const info = buildEffectiveMatrix(state);
      const M = info.M;
      const svd = info.svd;
      const rad = (state.params.probeAngle * Math.PI) / 180;
      const xVec = [Math.cos(rad), Math.sin(rad)];
      const axVec = K.linalg.matVec2(M, xVec);

      // --- LEFT PANE: Original Input Space ---
      P.drawAxes(ctx, vpLeft, palette, { stepX: 1, stepY: 1, xLabel: 'x₁', yLabel: 'x₂' });
      P.drawUnitCircleMap(ctx, vpLeft, function (v) { return v; }, palette.cyan, 0.09);

      // Right singular vectors v1, v2 (orthogonal input principal axes)
      const hiVt = state.hoveredToken === 'vt';
      P.drawArrow(ctx, vpLeft, [0, 0], svd.v1, palette.amber, 'v₁', {
        width: hiVt ? 3.2 : 1.8,
        dashed: true,
        glow: hiVt
      });
      P.drawArrow(ctx, vpLeft, [0, 0], svd.v2, palette.amber, 'v₂', {
        width: hiVt ? 3.2 : 1.6,
        dashed: true,
        glow: hiVt
      });

      // Standard basis & draggable input vector x
      P.drawArrow(ctx, vpLeft, [0, 0], [1, 0], palette.cyan, 'i', { width: 2 });
      P.drawArrow(ctx, vpLeft, [0, 0], [0, 1], palette.violet, 'j', { width: 2 });
      P.drawArrow(ctx, vpLeft, [0, 0], xVec, palette.orange, 'x', { width: 3, glow: true });

      // --- RIGHT PANE: Transformed Output Space ---
      P.drawAxes(ctx, vpRight, palette, { stepX: 1, stepY: 1, xLabel: 'y₁', yLabel: 'y₂' });

      // Warped coordinate grid & unit circle -> ellipse
      P.drawWarpedGrid(
        ctx,
        vpRight,
        function (v) { return K.linalg.matVec2(M, v); },
        P.withAlpha(palette.cyan, 0.24),
        { extent: 3, step: 1 }
      );
      P.drawUnitCircleMap(
        ctx,
        vpRight,
        function (v) { return K.linalg.matVec2(M, v); },
        state.hoveredToken === 'sigma' ? palette.amber : palette.rose,
        0.14
      );

      // Real Eigen-axes lines if real eigenvalues exist
      if (info.eig.hasReal) {
        info.eig.vectors.forEach(function (ev, idx) {
          const pts = [[-3.5 * ev[0], -3.5 * ev[1]], [3.5 * ev[0], 3.5 * ev[1]]];
          P.drawPolyline(ctx, vpRight, pts, P.withAlpha(palette.emerald, 0.55), 1.6, true);
          P.drawBadge(
            ctx,
            vpRight.rect.x + 8,
            vpRight.rect.y + 8 + idx * 26,
            '特征轴 λ' + (idx + 1) + ' = ' + K.formatNum(info.eig.values[idx], 2),
            palette.emerald,
            palette
          );
        });
      } else {
        P.drawBadge(ctx, vpRight.rect.x + 8, vpRight.rect.y + 8, '复特征值：空间含持续旋转无不动直线', palette.violet, palette);
      }

      // Left singular principal semi-axes sigma1*u1, sigma2*u2
      const u1Scaled = K.linalg.matVec2(M, svd.v1);
      const u2Scaled = K.linalg.matVec2(M, svd.v2);
      const hiU = state.hoveredToken === 'u' || state.hoveredToken === 'sigma';
      P.drawArrow(ctx, vpRight, [0, 0], u1Scaled, palette.amber, 'σ₁u₁', { width: hiU ? 3.2 : 1.9, dashed: true, glow: hiU });
      P.drawArrow(ctx, vpRight, [0, 0], u2Scaled, palette.amber, 'σ₂u₂', { width: hiU ? 3.2 : 1.7, dashed: true, glow: hiU });

      // Transformed basis columns a1, a2
      const col1 = [M[0][0], M[1][0]];
      const col2 = [M[0][1], M[1][1]];
      P.drawArrow(ctx, vpRight, [0, 0], col1, palette.cyan, 'a₁', { width: 2.5 });
      P.drawArrow(ctx, vpRight, [0, 0], col2, palette.violet, 'a₂', { width: 2.5 });

      // Ghost reference of input x direction vs actual output A*x
      P.drawArrow(ctx, vpRight, [0, 0], xVec, P.withAlpha(palette.orange, 0.42), '原x方向', { width: 1.8, dashed: true });
      P.drawArrow(ctx, vpRight, [0, 0], axVec, palette.orange, 'A·x', { width: 3.2, glow: true });

      // Interactive Drag Handles
      const handles = [
        { id: 'probe', vp: vpLeft, pos: xVec, color: palette.orange, label: '拖拽 x' }
      ];
      if ( state.getTermWeight('vt') > 0.99 && state.getTermWeight('sigma') > 0.99 && state.getTermWeight('u') > 0.99 ) {
        handles.push(
          { id: 'col1', vp: vpRight, pos: col1, color: palette.cyan, label: 'a₁' },
          { id: 'col2', vp: vpRight, pos: col2, color: palette.violet, label: 'a₂' }
        );
      }

      handles.forEach(function (h) {
        P.drawDragHandle(
          ctx,
          h.vp,
          h.pos,
          h.color,
          h.label,
          interact.hoveredHandleId === h.id,
          interact.activeHandleId === h.id
        );
      });

      return { handles };
    }
  });
})();
