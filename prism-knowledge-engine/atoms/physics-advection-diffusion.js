/**
 * Cognitive Atom 2: [Archetype A2 · Fields, Flux & Governing PDEs]
 * Advection-Diffusion-Reaction Governing Equation (Skeleton of Navier-Stokes & Transport)
 */
(function () {
  const K = window.PRISM.Kernel;
  const P = window.PRISM.Primitives;

  const DOMAIN_L = 10.0;
  const GRID_N = 160;

  function resetWave(state) {
    state.custom.u = K.pde.createInitialProfile1D(GRID_N, DOMAIN_L, 3.0, 0.55, 1.35);
    state.custom.initialPeak = 1.35;
    state.custom.particles = [];
    for (let i = 0; i < 26; i++) {
      state.custom.particles.push({
        x: (i / 26) * DOMAIN_L,
        yOffset: ((i * 37) % 10) / 10
      });
    }
  }

  window.PRISM.registerAtom({
    id: 'physics-advection-diffusion',
    title: '输运-扩散-源汇偏微分控制方程',
    subtitle: '拆解 Navier-Stokes 与万物场演化的三块母体积木：随流搬运、梯度抹平与局地生灭',
    domain: 'fields-pde',
    domainLabel: 'A2 · 场·通量与控制方程',
    essence: '几乎所有连续物理场（流体动量、热量、污染物、电磁能量乃至期权价格）的控制方程，都是同一套微元守恒账本：局地变化率 = 对流搬运进出差 + 扩散削峰填谷 + 局地源汇注入。',
    prerequisites: [
      { id: 'math-svd-eigen', label: '空间线性算子与变换基础' }
    ],
    isomorphisms: [
      { domain: '流体力学', topic: 'Navier-Stokes 动量控制方程', mapping: '(u·∇)u 即非线性对流搬运项，ν∇²u 即分子粘性动量扩散项，−∇p/ρ 与外力即动量源项' },
      { domain: '金融衍生品工程', topic: 'Black-Scholes 期权定价 PDE', mapping: '资产期望收益率漂移项对应对流输运，波动率 σ² 引起的二阶导项完全对应热扩散' },
      { domain: '发育生物学', topic: '图灵反应-扩散形态发生', mapping: '两种化学形态素以不同扩散系数 ν 扩散，并叠加非线性反应源项 S(u)，自发涌现出猎豹斑纹' },
      { domain: '半导体器件物理', topic: '载流子漂移-扩散方程', mapping: '电场驱动电子定向漂移（对流）与浓度梯度热运动（扩散）共同决定芯片沟道电流' }
    ],

    formula: [
      { id: 'lhs', latex: '∂u / ∂t', label: '局地变化率', color: '#e2e8f0', desc: '盯住空间固定观测点 x₀，看到浓度/温度/动量 u 随时间上升还是下降' },
      { op: '=' },
      { id: 'adv', latex: '− c · ∂u/∂x', label: '对流输运项', color: '#38bdf8', termKey: 'adv', desc: '背景流场以速度 c 整体搬运波形：上游浓度高于下游时（∂u/∂x < 0），局地浓度上升' },
      { op: '+' },
      { id: 'diff', latex: 'ν · ∂²u/∂x²', label: '扩散耗散项', color: '#a78bfa', termKey: 'diff', desc: '二阶导即「曲率」：波峰处曲率为负被向下削平，波谷处曲率为正被向上填满，不可逆抹平一切梯度' },
      { op: '+' },
      { id: 'src', latex: 'S(x, u)', label: '源汇反应项', color: '#fb923c', termKey: 'src', desc: '外部热源/烟囱持续注入与自然衰减吸收，打破纯守恒形成动态驻定羽流' }
    ],

    termMixer: [
      { key: 'adv', label: '对流输运项 (−c·∂u/∂x)', color: '#38bdf8', enabled: true, weight: 1.0 },
      { key: 'diff', label: '扩散耗散项 (ν·∂²u/∂x²)', color: '#a78bfa', enabled: true, weight: 1.0 },
      { key: 'src', label: '源汇注入项 S(x,u)', color: '#fb923c', enabled: false, weight: 1.0 }
    ],

    params: [
      { key: 'c', label: '背景流速 c', min: -2.4, max: 2.4, step: 0.1, value: 1.2, unit: 'm/s', digits: 1 },
      { key: 'nu', label: '扩散/粘性系数 ν', min: 0.0, max: 0.35, step: 0.005, value: 0.05, unit: 'm²/s', digits: 3 },
      { key: 'sourcePos', label: '注入源位置 x_s', min: 1.0, max: 9.0, step: 0.1, value: 2.5, unit: 'm', digits: 1 },
      { key: 'probeX', label: '微元探针位置 x₀', min: 0.8, max: 9.2, step: 0.1, value: 4.5, unit: 'm', digits: 1 }
    ],

    acts: [
      {
        tag: '第一幕 · 旧直觉的困境',
        title: '河流里的一团墨水，为什么一边跑一边变矮变胖？',
        narrative: '看着偏微分方程里的一阶导 ∂u/∂x 和二阶导 ∂²u/∂x² 混在一起很容易发懵。其实它们各自干着截然不同的活！观察左图正在向右流动并逐渐摊平的波包，以及右图<strong>微元控制体 [x₀, x₀+Δx]</strong> 内部的实时通量账本。',
        insight: '核心顿悟：偏微分方程不是天书，它只是对一个极小盒子里「每秒进了多少、出了多少、生了多少」的记账单。',
        preset: { solo: null, terms: { adv: true, diff: true, src: false }, params: { c: 1.2, nu: 0.05, probeX: 4.5 } },
        onEnter(state) { resetWave(state); },
        highlightTokens: ['lhs', 'adv', 'diff']
      },
      {
        tag: '第二幕 · 独奏对流项（Solo Advection）',
        title: '关掉扩散：纯粹的「刚性搬运」不损失任何峰值信息',
        narrative: '我们已通过混音台<strong>独奏（SOLO）对流项 −c·∂u/∂x</strong>。看！波包像坐在传送带上一样匀速平移，底部示踪粒子与波形严格同步。为什么带负号？拖动绿色探针到波峰右侧迎风坡（此处斜率 ∂u/∂x < 0），上游高浓度正涌入该微元，所以 -c·∂u/∂x > 0（局地上升）！',
        insight: '核心顿悟：一阶空间导数 + 时间一阶导数 = 纯输运平移，波形的熵与尖锐度保持守恒。',
        preset: { solo: 'adv', params: { c: 1.4, nu: 0.05 } },
        onEnter(state) { resetWave(state); },
        highlightTokens: ['adv']
      },
      {
        tag: '第三幕 · 独奏扩散项（Solo Diffusion）',
        title: '关掉流速：二阶导数（曲率）是天然的「削峰填谷机」',
        narrative: '现在<strong>独奏（SOLO）扩散项 ν·∂²u/∂x²</strong>。流场静止了，但波包原地塌陷变宽！把绿色微元探针拖到波峰顶点：顶点比左右邻居都高，曲率 ∂²u/∂x² < 0，热量向两侧逃逸；拖到两侧波脚凹陷处，曲率 > 0，局地反而升温！',
        insight: '核心顿悟：拉普拉斯算子 ∇²u 的几何本质就是「邻居平均值减去我自己」——我比邻居高就往下掉，比邻居低就往上补。',
        preset: { solo: 'diff', params: { c: 0.0, nu: 0.14, probeX: 3.0 } },
        onEnter(state) { resetWave(state); },
        highlightTokens: ['diff']
      },
      {
        tag: '第四幕 · 全方程组装与驻定烟羽',
        title: '开启源汇项 S(x,u)：动态博弈涌现出「静态平衡轮廓」',
        narrative: '三项全部激活！你可以直接在左图<strong>拖拽橙色源点手柄 x_s</strong>。烟囱源源不断注入能量，对流把它吹向下游拉出长长的尾迹，扩散与耗散同时将其抹平吸收——最终系统达到 ∂u/∂t = 0 的<strong>非平衡定常稳态（不对称迎风陡峭、背风拖尾羽流）</strong>！',
        insight: '核心顿悟：宏观上看起来静止不变的火焰或烟羽轮廓，微观上是注入、输运与耗散三股通量每秒激烈抵消的动态平衡。',
        preset: { solo: null, terms: { adv: true, diff: true, src: true }, params: { c: 1.3, nu: 0.07, sourcePos: 2.5, probeX: 3.8 } },
        highlightTokens: ['adv', 'diff', 'src']
      },
      {
        tag: '第五幕 · 极限无量纲统治力：佩克莱数 Pe',
        title: '当对流碾压扩散（Pe ≫ 1）vs 扩散吞没对流（Pe ≪ 1）',
        narrative: '流体力学最核心的思维是<strong>无量纲比值</strong>（如雷诺数 Re、佩克莱数 Pe = |c|L/ν）。当 ν 极小、|c| 极大时，Pe 飙升，迎风面被压缩成极陡的<strong>边界层/激波锋面</strong>；反之当 ν 极大时，刚注入的信号瞬间向四面八方糊成一片。',
        insight: '核心顿悟：不需要解出复杂方程，只要看对流项与扩散项的量级比值（Pe / Re），就能预判整个物理世界的形态。',
        preset: { solo: null, terms: { adv: true, diff: true, src: true }, params: { c: 1.4, nu: 0.10, sourcePos: 2.2, probeX: 3.2 } },
        highlightTokens: ['adv', 'diff']
      }
    ],

    challenge: {
      title: '10 秒动手微挑战：调配高佩克莱数锋面羽流（Pe > 35）',
      prompt: '请同时保持【对流项】、【扩散项】（ν ≥ 0.005）与【源汇项】处于激活状态，调节流速 c 与扩散系数 ν，使对流主导无量纲数 Pe > 35 且峰值浓度 > 0.45！',
      check(state) {
        const wAdv = state.getTermWeight('adv');
        const wDiff = state.getTermWeight('diff');
        const wSrc = state.getTermWeight('src');
        const cEff = wAdv * state.params.c;
        const nuEff = wDiff * state.params.nu;
        const diag = K.pde.computeFieldDiagnostics1D(state.custom.u, DOMAIN_L, cEff, nuEff);
        const allOn = wAdv > 0.1 && nuEff >= 0.005 && wSrc > 0.1;
        const passed = allOn && diag.peclet > 35 && diag.peak > 0.45;
        return {
          passed,
          progressText:
            '当前 Pe = ' +
            (diag.peclet > 500 ? '∞' : K.formatNum(diag.peclet, 1)) +
            '，峰值 = ' +
            K.formatNum(diag.peak, 2) +
            (allOn ? '（目标：三项均开启、ν≥0.005 且 Pe > 35）' : '（请先确保对流、扩散[ν≥0.005]、源汇三项同时开启！）')
        };
      },
      successMsg: '达成高佩克莱数锋面输运！注意看源点上游几乎为零（信号无法逆流扩散），而下游形成狭长锋锐的输运尾迹——这正是高雷诺数薄边界层的成因！'
    },

    init(state) {
      resetWave(state);
    },

    step(state, dt) {
      const wAdv = state.getTermWeight('adv');
      const wDiff = state.getTermWeight('diff');
      const wSrc = state.getTermWeight('src');

      state.custom.u = K.pde.stepAdvectionDiffusion1D(state.custom.u, DOMAIN_L, dt, {
        wAdv,
        wDiff,
        wSrc,
        c: state.params.c,
        nu: state.params.nu,
        sourcePos: state.params.sourcePos,
        sourceAmp: 0.75,
        sinkRate: 0.42
      });

      // Advect tracer particles + Brownian jitter proportional to sqrt(nu)
      const cEff = wAdv * state.params.c;
      const nuEff = Math.max(0, wDiff * state.params.nu);
      const pts = state.custom.particles || [];
      for (let i = 0; i < pts.length; i++) {
        const jitter = (Math.sin(state.time * 17 + i * 11.3) * 0.5) * Math.sqrt(nuEff) * 0.25;
        pts[i].x = (pts[i].x + cEff * dt + jitter + DOMAIN_L) % DOMAIN_L;
      }
    },

    onDrag(state, handleId, wx) {
      if (handleId === 'probe') {
        state.params.probeX = K.clamp(Math.round(wx * 10) / 10, 0.5, DOMAIN_L - 0.5);
        state.targetParams.probeX = state.params.probeX;
      } else if (handleId === 'source') {
        state.params.sourcePos = K.clamp(Math.round(wx * 10) / 10, 0.8, DOMAIN_L - 0.8);
        state.targetParams.sourcePos = state.params.sourcePos;
      }
    },

    getMetrics(state) {
      const cEff = state.getTermWeight('adv') * state.params.c;
      const nuEff = state.getTermWeight('diff') * state.params.nu;
      const diag = K.pde.computeFieldDiagnostics1D(state.custom.u, DOMAIN_L, cEff, nuEff);
      return [
        { label: '佩克莱数 Pe = |c|L/ν', value: diag.peclet > 500 ? '∞ (纯输运)' : K.formatNum(diag.peclet, 1) },
        { label: '场总质量 ∫u dx', value: K.formatNum(diag.mass, 2) },
        { label: '场峰值 max(u)', value: K.formatNum(diag.peak, 2) },
        { label: '梯度能量 ∫u² dx', value: K.formatNum(diag.energy, 2) }
      ];
    },

    render(state, canvasInfo, interact) {
      const { ctx, width, height, palette } = canvasInfo;
      const panes = P.splitDualSpace(ctx, width, height, palette, {
        ratio: 0.58,
        leftTitle: '宏观连续场演化 u(x, t)（拖拽绿色微元探针 / 橙色注入源）',
        rightTitle: '对偶微元账本 [x₀−Δx, x₀+Δx]（局地通量与曲率分解）',
        leftColor: palette.cyan,
        rightColor: palette.violet
      });

      const vpField = P.createViewport(panes.leftRect, { xMin: 0, xMax: DOMAIN_L, yMin: -0.28, yMax: 1.75 });
      P.drawAxes(ctx, vpField, palette, { stepX: 2, stepY: 0.5, xLabel: '空间 x (m)', yLabel: '场量 u(x,t)' });

      const u = state.custom.u;
      const dx = DOMAIN_L / u.length;
      const curvePts = new Array(u.length);
      for (let i = 0; i < u.length; i++) {
        curvePts[i] = [i * dx, u[i]];
      }

      P.drawFilledCurve(ctx, vpField, curvePts, 0, palette.cyan, 0.2);
      P.drawPolyline(ctx, vpField, curvePts, palette.cyan, 2.6, false, true);

      // Tracer particles along channel bottom band (y in [-0.22, -0.05])
      const pts = state.custom.particles || [];
      vpField.clip(ctx, function () {
        ctx.fillStyle = P.withAlpha(palette.cyan, 0.75);
        for (let i = 0; i < pts.length; i++) {
          const py = -0.21 + pts[i].yOffset * 0.14;
          const s = vpField.toScreen(pts[i].x, py);
          ctx.beginPath();
          ctx.arc(s[0], s[1], 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Control volume highlight band around probeX
      const probeX = state.params.probeX;
      const idx = K.clamp(Math.round(probeX / dx) % u.length, 0, u.length - 1);
      const im1 = (idx - 1 + u.length) % u.length;
      const ip1 = (idx + 1) % u.length;
      const uVal = u[idx];

      const pLeft = vpField.toScreen(probeX - 0.25, 1.65);
      const pRight = vpField.toScreen(probeX + 0.25, -0.02);
      ctx.save();
      ctx.fillStyle = P.withAlpha(palette.emerald, 0.13);
      ctx.strokeStyle = P.withAlpha(palette.emerald, 0.75);
      ctx.setLineDash([4, 3]);
      ctx.fillRect(pLeft[0], pLeft[1], pRight[0] - pLeft[0], pRight[1] - pLeft[1]);
      ctx.strokeRect(pLeft[0], pLeft[1], pRight[0] - pLeft[0], pRight[1] - pLeft[1]);
      ctx.restore();

      const handles = [
        { id: 'probe', vp: vpField, pos: [probeX, uVal], color: palette.emerald, label: '探针 x₀' }
      ];

      if (state.getTermWeight('src') > 0.01) {
        const srcX = state.params.sourcePos;
        P.drawArrow(ctx, vpField, [srcX, -0.02], [srcX, 0.48], palette.orange, '源注入', { width: 2.6, glow: state.hoveredToken === 'src' });
        handles.push({ id: 'source', vp: vpField, pos: [srcX, 0.0], color: palette.orange, label: '源 x_s' });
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

      // --- RIGHT PANE: Infinitesimal Control Volume Flux Budget ---
      const vpBox = P.createViewport(panes.rightRect, { xMin: -1.6, xMax: 1.6, yMin: -1.45, yMax: 1.45 });
      const cEff = state.getTermWeight('adv') * state.params.c;
      const nuEff = state.getTermWeight('diff') * state.params.nu;
      const wSrc = state.getTermWeight('src');

      const dudx = (u[ip1] - u[im1]) / (2 * dx);
      const d2udx2 = (u[ip1] - 2 * uVal + u[im1]) / (dx * dx);
      let dist = Math.abs(probeX - state.params.sourcePos);
      if (dist > 0.5 * DOMAIN_L) dist = DOMAIN_L - dist;
      const srcContrib = wSrc * (0.75 * Math.exp(-0.5 * Math.pow(dist / 0.45, 2)) - 0.42 * uVal);

      const advContrib = -cEff * dudx;
      const diffContrib = nuEff * d2udx2;
      const netDudt = advContrib + diffContrib + srcContrib;

      // Draw Control Volume Box
      const tl = vpBox.toScreen(-0.7, 0.65);
      const br = vpBox.toScreen(0.7, -0.65);
      ctx.save();
      ctx.fillStyle = P.withAlpha(palette.emerald, 0.08);
      ctx.strokeStyle = palette.emerald;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 4]);
      ctx.fillRect(tl[0], tl[1], br[0] - tl[0], br[1] - tl[1]);
      ctx.strokeRect(tl[0], tl[1], br[0] - tl[0], br[1] - tl[1]);
      ctx.restore();

      // Local slope tangent preview inside control volume
      const locPts = [
        [-0.65, K.clamp((u[im1] - uVal) * 2.5, -0.55, 0.55)],
        [0, 0],
        [0.65, K.clamp((u[ip1] - uVal) * 2.5, -0.55, 0.55)]
      ];
      P.drawPolyline(ctx, vpBox, locPts, P.withAlpha(palette.cyan, 0.55), 2, false);

      // Advection flux arrows (left & right faces)
      const advArrowLen = K.clamp(advContrib * 0.65, -0.95, 0.95);
      if (Math.abs(cEff) > 0.01) {
        const dir = cEff >= 0 ? 1 : -1;
        P.drawArrow(ctx, vpBox, [-1.35, 0.2], [-0.75, 0.2], palette.cyan, '流入', {
          width: state.hoveredToken === 'adv' ? 3.4 : 2.2,
          glow: state.hoveredToken === 'adv'
        });
        P.drawArrow(ctx, vpBox, [0.75, 0.2], [1.35, 0.2], P.withAlpha(palette.cyan, 0.65), dir > 0 ? '流出' : '', {
          width: 2.0
        });
      }

      // Three vertical contribution bars inside/around control volume
      function drawTermVector(xPos, val, color, tag, tokenMatch) {
        const vClamped = K.clamp(val * 0.6, -1.05, 1.05);
        const hi = state.hoveredToken === tokenMatch;
        if (Math.abs(vClamped) > 0.02) {
          P.drawArrow(ctx, vpBox, [xPos, -0.15], [xPos, -0.15 + vClamped], color, tag, {
            width: hi ? 3.8 : 2.6,
            glow: hi
          });
        }
      }

      drawTermVector(-0.42, advContrib, palette.cyan, '对流', 'adv');
      drawTermVector(0.0, diffContrib, palette.violet, '扩散曲率', 'diff');
      drawTermVector(0.42, srcContrib, palette.orange, '源汇', 'src');

      P.drawBadge(
        ctx,
        panes.rightRect.x + 6,
        panes.rightRect.y + panes.rightRect.h - 28,
        '净变化率 ∂u/∂t = ' + (netDudt >= 0 ? '+' : '') + K.formatNum(netDudt, 2),
        netDudt >= 0 ? palette.emerald : palette.rose,
        palette
      );

      return { handles };
    }
  });
})();
