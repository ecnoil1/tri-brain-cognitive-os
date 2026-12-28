/**
 * Cognitive Atom 5: [Archetype A5 · Landscapes, Constrained Trade-offs & Equilibria]
 * Lagrange Multipliers & Constrained Equilibrium Tangency Geometry
 */
(function () {
  const K = window.PRISM.Kernel;
  const P = window.PRISM.Primitives;

  function makeObjective(state) {
    const px = state.params.peakX;
    const py = state.params.peakY;
    return function (x, y) {
      const dx = x - px;
      const dy = y - py;
      return 6.0 - (0.75 * dx * dx + 1.15 * dy * dy + 0.35 * dx * dy);
    };
  }

  function makeConstraint(state) {
    const R = state.params.radius;
    return function (x, y) {
      // Slightly deformed elliptical/curved constraint budget g(x, y) - R^2 = 0
      return x * x + 1.35 * y * y - R * R;
    };
  }

  function pointOnConstraint(theta, radius) {
    return [radius * Math.cos(theta), (radius / Math.sqrt(1.35)) * Math.sin(theta)];
  }

  window.PRISM.registerAtom({
    id: 'opt-lagrange-equilibrium',
    title: '拉格朗日乘子与约束流形相切均衡',
    subtitle: '为什么一切戴着镣铐的最优选择与博弈均衡，最终都归结为「两条等高线相切、两支梯度向量共线」？',
    domain: 'landscape-equilibrium',
    domainLabel: 'A5 · 地形·约束权衡与均衡',
    essence: '只要目标等高线还在穿过约束轨道，你就一定存在不为零的「切向爬坡分力」继续变好；唯有当目标等高线与约束轨道恰好相切时，爬坡梯度 ∇f 完全垂直于轨道（与约束法向量 ∇g 共线），一切切向改进空间归零，均衡诞生。',
    prerequisites: [
      { id: 'math-svd-eigen', label: '空间向量投影与正交分解' }
    ],
    isomorphisms: [
      { domain: '微观经济学', topic: '消费者效用最大化与影子价格 λ', mapping: '无差异效用等高线与预算约束线相切；拉格朗日乘子 λ 精确等于「预算每放松 1 元能多买到多少边际效用（影子价格）」' },
      { domain: '统计物理与信息论', topic: '最大熵原理推导玻尔兹曼分布', mapping: '在总能量守恒约束下最大化香农熵，拉格朗日乘子 β = 1/(k_B T) 正是温度的倒数！', atomId: 'prob-bayes-entropy' },
      { domain: '机器学习', topic: '支持向量机 (SVM) 与正则化权重衰减', mapping: 'L2 正则化等价于把参数限制在半径为 R 的球面约束内寻找损失地形等高线的最外切点' },
      { domain: '分析力学与几何光学', topic: '最小作用量原理与费马折射定律', mapping: '在所有满足端点约束的路径流形上，真实物理轨迹位于作用量泛函一阶变分（切向梯度）为零的驻点' }
    ],

    formula: [
      { id: 'gradF', latex: '∇f(x, y)', label: '目标最速爬升梯度', color: '#34d399', termKey: 'gradF', desc: '指向无约束山峰最陡上升方向的绿色向量（始终垂直于目标地形等高线）' },
      { op: '=' },
      { id: 'gradG', latex: 'λ · ∇g(x, y)', label: '约束法向阻抗力', color: '#a78bfa', termKey: 'gradG', desc: '垂直于约束轨道的紫色法向量（轨道墙壁所能提供的全部支撑反力）；λ 即拉格朗日影子乘子' },
      { op: '+' },
      { id: 'tang', latex: '∇_∥ f (均衡时 = 0)', label: '切向残余滑动力', color: '#fbbf24', termKey: 'tang', desc: '∇f 沿着约束轨道切线方向的黄色投影分力——只要它不为 0，珠子就会沿着轨道继续滑向更高处！' }
    ],

    termMixer: [
      { key: 'gradF', label: '目标爬升梯度 ∇f', color: '#34d399', enabled: true, weight: 1.0 },
      { key: 'gradG', label: '约束轨道法向量 ∇g', color: '#a78bfa', enabled: true, weight: 1.0 },
      { key: 'tang', label: '切向残余驱动力 ∇_∥f', color: '#fbbf24', enabled: true, weight: 1.0 }
    ],

    params: [
      { key: 'theta', label: '轨道探索位置角 θ', min: -180, max: 180, step: 0.5, value: 128, unit: '°', digits: 1 },
      { key: 'radius', label: '资源预算约束半径 R', min: 0.7, max: 2.3, step: 0.05, value: 1.45, digits: 2 },
      { key: 'peakX', label: '理想山峰横坐标 x*', min: -2.0, max: 2.2, step: 0.05, value: 1.55, digits: 2 },
      { key: 'peakY', label: '理想山峰纵坐标 y*', min: -2.0, max: 2.0, step: 0.05, value: 1.15, digits: 2 }
    ],

    acts: [
      {
        tag: '第一幕 · 旧直觉的困境',
        title: '山顶明明在右上角，但我被锁在椭圆形铁轨上过不去！',
        narrative: '如果没约束，最优解当然是山顶 ∇f = 0（白星处）。但现实世界永远有预算、能量或物理规律的铁轨约束 g(x,y)=c（白色椭圆轨道）。试着在左图<strong>直接沿着椭圆轨道拖动橙色探索珠</strong>，观察右图沿轨道展开的海拔高度如何变化！',
        insight: '核心顿悟：受约束优化不是找整座山的最高点，而是找「铁轨所能触碰到的最高那条等高线」。',
        preset: { solo: null, terms: { gradF: true, gradG: true, tang: true }, params: { theta: 128, radius: 1.45, peakX: 1.55, peakY: 1.15 } },
        highlightTokens: ['gradF', 'tang']
      },
      {
        tag: '第二幕 · 力的正交分解：为什么还没到最优？',
        title: '只要黄色「切向驱动力 ∇_∥f」还存在，你就还能继续变好',
        narrative: '看当前探索珠上的三支箭头：绿色目标梯度 ∇f 可以分解为<strong>紫色法向分力（被铁轨死死顶住抵消）</strong>和<strong>黄色切向分力 ∇_∥f（顺着铁轨推你前进）</strong>。几何上，此时等高线与铁轨是「相交穿越」而非「相切」！',
        insight: '核心顿悟：非均衡态的几何判据只有一个——目标等高线刺穿了约束边界，黄色切向滑动力不为零。',
        preset: { solo: null, terms: { gradF: true, gradG: true, tang: true }, params: { theta: 82, radius: 1.45, peakX: 1.55, peakY: 1.15 } },
        highlightTokens: ['tang', 'gradG']
      },
      {
        tag: '第三幕 · 相切瞬间：∇f = λ ∇g 的几何奇迹',
        title: '当切向力归零：目标梯度与约束法向完美共线！',
        narrative: '我们已经把探索珠移到了约 θ = 41.5° 附近！看：<strong>黄色切向驱动力彻底消失了，绿色 ∇f 与紫色 ∇g 站在同一条直线上</strong>，经过珠子的那条高亮等高线与椭圆铁轨刚好「轻轻一吻（相切）」！这就是拉格朗日方程 ∇f = λ∇g 的全部秘密！',
        insight: '核心顿悟：所谓拉格朗日乘子法，不过是用代数方程「两向量平行（∇f = λ∇g）」去精准捕捉几何上的「相切点」。',
        preset: { solo: null, terms: { gradF: true, gradG: true, tang: true }, params: { theta: 42.9, radius: 1.45, peakX: 1.55, peakY: 1.15 } },
        highlightTokens: ['gradF', 'gradG']
      },
      {
        tag: '第四幕 · 影子价格 λ 的真实含义',
        title: '放松一点点预算半径 R，最高收益能涨多少？',
        narrative: '拉格朗日乘子 λ 绝不是凑数的辅助变量！试着微调右侧<strong>【资源预算约束半径 R】滑块</strong>（从 1.45 拉到 1.65）：铁轨向外扩张，触碰到更高的等高线。<strong>乘子 λ 精确衡量了「约束每放宽一单位，最优目标值能提升多少」（经济学中的影子价格）</strong>！',
        insight: '核心顿悟：当 λ 很大时说明这条约束卡得你极痛（高价值瓶颈）；当 λ = 0 时说明约束根本没起作用。',
        preset: { solo: null, terms: { gradF: true, gradG: true, tang: true }, params: { theta: 42.9, radius: 1.75, peakX: 1.55, peakY: 1.15 } },
        highlightTokens: ['gradG']
      },
      {
        tag: '第五幕 · 陷阱警示：相切既可能是最高峰，也可能是最深谷！',
        title: '反方向共线（λ < 0）：同样满足 ∇f = λ∇g 的最差极小点',
        narrative: '把珠子拖到椭圆左下角背向山峰的一侧（θ ≈ −137.1°）：这里<strong>切向力同样为零，∇f 与 ∇g 依然共线（只是方向相反，λ < 0）</strong>，等高线同样与铁轨相切——但却是整条轨道上的最低谷！',
        insight: '核心顿悟：一阶条件 ∇f = λ∇g 只负责找出所有平坦驻点（极大、极小或鞍点），必须结合曲率（二阶海森条件）或全局剖面分辨峰谷。',
        preset: { solo: null, terms: { gradF: true, gradG: true, tang: true }, params: { theta: -137.1, radius: 1.45, peakX: 1.55, peakY: 1.15 } },
        highlightTokens: ['gradF', 'gradG', 'tang']
      }
    ],

    challenge: {
      title: '10 秒动手微挑战：移动山峰并亲手锁定全新拉格朗日切点',
      prompt: '先在左图拖动粉红色无约束山峰 ★ 到一个新位置（偏离初始点 > 0.2），再沿椭圆约束轨道拖动橙色探索珠，锁定新的全局最优切点（切向残余力 |∇_∥f| < 0.08 且梯度共线度 > 99.7%）！',
      check(state) {
        const fFn = makeObjective(state);
        const gFn = makeConstraint(state);
        const rad = (state.params.theta * Math.PI) / 180;
        const pt = pointOnConstraint(rad, state.params.radius);
        const eq = K.opt.analyzeConstraintEquilibrium(fFn, gFn, pt[0], pt[1]);
        const movedPeak = Math.hypot(state.params.peakX - 1.55, state.params.peakY - 1.15) > 0.2;
        const anti = pointOnConstraint(rad + Math.PI, state.params.radius);
        const isMaxSide = eq.value >= fFn(anti[0], anti[1]);
        const passed = movedPeak && isMaxSide && Math.abs(eq.tangentForce) < 0.08 && eq.alignmentPct > 99.7;
        return {
          passed,
          progressText: !movedPeak
            ? '第一步：请先在左图拖动粉红色「无约束山峰 ★」到一个新坐标！'
            : '当前切向残余力 |∇_∥f| = ' +
              K.formatNum(Math.abs(eq.tangentForce), 3) +
              '，共线度 = ' +
              K.formatNum(eq.alignmentPct, 2) +
              '%（' + (isMaxSide ? '位于高值侧，微调探索珠至切向力 < 0.08！' : '当前在低谷侧，请滑向靠近山峰的对侧！') + '）'
        };
      },
      successMsg: '精准相切！此时等高线与约束流形共享同一条切线，法向量完美平衡爬坡梯度（∇f = λ∇g），再无任何可行改进方向！'
    },

    onDrag(state, handleId, wx, wy) {
      if (handleId === 'bead') {
        const scaledY = wy * Math.sqrt(1.35);
        const deg = Math.round(((Math.atan2(scaledY, wx) * 180) / Math.PI) * 2) / 2;
        state.params.theta = deg;
        state.targetParams.theta = deg;
      } else if (handleId === 'peak') {
        state.params.peakX = K.clamp(Math.round(wx * 20) / 20, -2.0, 2.2);
        state.params.peakY = K.clamp(Math.round(wy * 20) / 20, -2.0, 2.0);
        state.targetParams.peakX = state.params.peakX;
        state.targetParams.peakY = state.params.peakY;
      }
    },

    getMetrics(state) {
      const fFn = makeObjective(state);
      const gFn = makeConstraint(state);
      const rad = (state.params.theta * Math.PI) / 180;
      const pt = pointOnConstraint(rad, state.params.radius);
      const eq = K.opt.analyzeConstraintEquilibrium(fFn, gFn, pt[0], pt[1]);
      return [
        { label: '目标收益 f(x, y)', value: K.formatNum(eq.value, 3) },
        { label: '切向滑动力 |∇_∥f|', value: K.formatNum(Math.abs(eq.tangentForce), 3) },
        { label: '拉格朗日乘子 λ', value: K.formatNum(eq.lambdaEst, 3) },
        { label: '梯度共线对齐度', value: K.formatNum(eq.alignmentPct, 2) + '%' }
      ];
    },

    render(state, canvasInfo, interact) {
      const { ctx, width, height, palette } = canvasInfo;
      const panes = P.splitDualSpace(ctx, width, height, palette, {
        ratio: 0.54,
        leftTitle: '二维目标地形等高线 + 约束流形（拖拽轨道珠子或山峰 ★）',
        rightTitle: '对偶一维展开：沿约束轨道一圈的收益剖面 f(θ) 与切向力',
        leftColor: palette.emerald,
        rightColor: palette.amber
      });

      const vp2D = P.createSquareViewport(panes.leftRect, 2.65);
      const fFn = makeObjective(state);
      const gFn = makeConstraint(state);

      P.drawContourField(ctx, vp2D, fFn, palette, { nx: 52, ny: 44, levels: 10 });
      P.drawAxes(ctx, vp2D, palette, { stepX: 1, stepY: 1, xLabel: 'x', yLabel: 'y' });

      // Constraint ellipse g(x,y) = 0
      const trackPts = [];
      for (let i = 0; i <= 120; i++) {
        const ang = (i / 120) * Math.PI * 2;
        trackPts.push(pointOnConstraint(ang, state.params.radius));
      }
      P.drawPolyline(ctx, vp2D, trackPts, palette.isLight ? '#0f172a' : '#f8fafc', 2.4, false);

      // Current bead & active tangent level curve check
      const rad = (state.params.theta * Math.PI) / 180;
      const pt = pointOnConstraint(rad, state.params.radius);
      const eq = K.opt.analyzeConstraintEquilibrium(fFn, gFn, pt[0], pt[1]);

      // Vector arrows scaled neatly for display
      const scale = 0.28;
      if (state.getTermWeight('gradG') > 0.05) {
        const nLen = 0.95;
        const gDir = [pt[0] + eq.unitNormal[0] * nLen, pt[1] + eq.unitNormal[1] * nLen];
        P.drawArrow(ctx, vp2D, pt, gDir, palette.violet, '∇g 法向', {
          width: state.hoveredToken === 'gradG' ? 3.5 : 2.3,
          glow: state.hoveredToken === 'gradG'
        });
      }

      if (state.getTermWeight('gradF') > 0.05) {
        const fTip = [pt[0] + eq.gradF[0] * scale, pt[1] + eq.gradF[1] * scale];
        P.drawArrow(ctx, vp2D, pt, fTip, palette.emerald, '∇f', {
          width: state.hoveredToken === 'gradF' ? 3.6 : 2.7,
          glow: true
        });
      }

      if (state.getTermWeight('tang') > 0.05 && Math.abs(eq.tangentForce) > 0.02) {
        const tTip = [pt[0] + eq.tangentVec[0] * scale * 1.3, pt[1] + eq.tangentVec[1] * scale * 1.3];
        P.drawArrow(ctx, vp2D, pt, tTip, palette.amber, '切向力 ∇_∥f', {
          width: state.hoveredToken === 'tang' ? 3.8 : 2.8,
          glow: true
        });
      }

      const peakPos = [state.params.peakX, state.params.peakY];
      const handles = [
        { id: 'bead', vp: vp2D, pos: pt, color: palette.orange, label: '探索珠' },
        { id: 'peak', vp: vp2D, pos: peakPos, color: palette.rose, label: '无约束山峰 ★' }
      ];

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

      // --- RIGHT PANE: Unwrapped 1D Objective Profile f(theta) along Constraint ---
      const profPts = [];
      const tangPts = [];
      let fMin = Infinity, fMax = -Infinity;
      for (let deg = -180; deg <= 180; deg += 3) {
        const rAng = (deg * Math.PI) / 180;
        const p = pointOnConstraint(rAng, state.params.radius);
        const info = K.opt.analyzeConstraintEquilibrium(fFn, gFn, p[0], p[1]);
        profPts.push([deg, info.value]);
        tangPts.push([deg, info.tangentForce]);
        if (info.value < fMin) fMin = info.value;
        if (info.value > fMax) fMax = info.value;
      }

      const padY = Math.max(0.8, (fMax - fMin) * 0.2);
      const vp1D = P.createViewport(panes.rightRect, {
        xMin: -180,
        xMax: 180,
        yMin: Math.min(-2.5, fMin - padY),
        yMax: Math.max(6.5, fMax + padY)
      });

      P.drawAxes(ctx, vp1D, palette, { stepX: 90, stepY: 2, xLabel: '轨道角度 θ (°)', yLabel: '轨道收益 f(θ) / 切向力' });
      P.drawFilledCurve(ctx, vp1D, profPts, vp1D.world.yMin, palette.emerald, 0.14);
      P.drawPolyline(ctx, vp1D, profPts, palette.emerald, 2.5, false, true);
      if (state.getTermWeight('tang') > 0.05) {
        P.drawPolyline(ctx, vp1D, tangPts, palette.amber, 1.8, true);
      }

      // Current bead marker on 1D curve
      const sBead1D = vp1D.toScreen(state.params.theta, eq.value);
      ctx.save();
      ctx.fillStyle = palette.orange;
      ctx.beginPath();
      ctx.arc(sBead1D[0], sBead1D[1], 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      P.drawBadge(
        ctx,
        panes.rightRect.x + 6,
        panes.rightRect.y + 6,
        Math.abs(eq.tangentForce) < 0.08 ? '✓ 已达相切驻点（∇f ∥ ∇g）' : '绿实线：轨道高度 f(θ)   黄虚线：切向力',
        Math.abs(eq.tangentForce) < 0.08 ? palette.emerald : palette.amber,
        palette
      );

      return { handles };
    }
  });
})();
