/**
 * Cognitive Atom 3: [Archetype A3 · Dynamics, Phase Space & Control]
 * Complex s-Plane Pole Placement <-> Time-Domain Response & Phase Portrait
 */
(function () {
  const K = window.PRISM.Kernel;
  const P = window.PRISM.Primitives;

  function solveCurrentSystem(state) {
    return K.control.secondOrderStep(state.params.sigma, state.params.omegaD, {
      tMax: 8.0,
      steps: 320,
      wDamp: state.getTermWeight('damp'),
      wStiff: state.getTermWeight('stiff'),
      wInput: state.getTermWeight('input')
    });
  }

  window.PRISM.registerAtom({
    id: 'control-poles-dynamics',
    title: '复平面极点配置、时域响应与相空间稳定性',
    subtitle: '把二阶微分方程翻译成一张几何地图：极点在复平面上的坐标，直接决定系统的生死、快慢与震荡',
    domain: 'dynamics-control',
    domainLabel: 'A3 · 动力系统·相空间与控制',
    essence: '一切线性反馈与振动系统的命运都由特征极点 s = σ ± jω_d 统治：横坐标实部 σ 控制指数衰减或爆炸（e^{σt} 包络线），纵坐标虚部 ω_d 控制正弦震荡频率（cos ω_d t）。虚轴（σ = 0）就是稳定与崩溃的分水岭。',
    prerequisites: [
      { id: 'math-svd-eigen', label: '特征值与不变模态几何' }
    ],
    isomorphisms: [
      { domain: '机械工程与建筑抗震', topic: '质量-弹簧-阻尼减振器', mapping: '大楼阻尼器正是把结构极点从靠近虚轴的高震荡区向左半平面深处推移' },
      { domain: '电子电路与射频', topic: 'RLC 谐振回路暂态响应', mapping: '电阻 R 提供负实部耗散 σ = −R/(2L)，电感电容交换磁能电能产生虚部谐振频率 ω_d' },
      { domain: '自动驾驶与机器人', topic: 'PID / LQR 状态反馈控制', mapping: '比例增益 K_p 增大自然频率 ω_n，微分增益 K_d 增大阻尼把极点向左拉以消除超调摆动' },
      { domain: '宏观调控与供应链', topic: '延迟反馈导致的右半平面极点越界', mapping: '当调控滞后过大时，闭环极点穿过虚轴进入右半平面，引发经济周期自激震荡', atomId: 'system-feedback-emergence' }
    ],

    formula: [
      { id: 'inertia', latex: 'ÿ(t)', label: '惯性加速度', color: '#e2e8f0', desc: '系统状态的惯性冲量：即使误差已经归零，只要速度 ẏ ≠ 0 就会继续冲过头（超调根源）' },
      { op: '+' },
      { id: 'damp', latex: '2ζωₙ · ẏ(t)', label: '阻尼耗散项 (−2σ·ẏ)', color: '#34d399', termKey: 'damp', desc: '与速度成正比的摩擦/微分阻尼力，负责抽走系统动能，对应复平面极点的负实部 σ' },
      { op: '+' },
      { id: 'stiff', latex: 'ωₙ² · y(t)', label: '恢复刚度项', color: '#38bdf8', termKey: 'stiff', desc: '把偏离状态拉回平衡点的弹性恢复力，刚度越大响应越快（极点离原点距离 ωₙ 越远）' },
      { op: '=' },
      { id: 'input', latex: 'ωₙ² · u(t)', label: '目标阶跃驱动', color: '#fbbf24', termKey: 'input', desc: '外部设定的目标阶跃指令 u(t)=1；静音此项可观察系统从初始偏离 y(0)=1 自由释放的归零过程' }
    ],

    termMixer: [
      { key: 'damp', label: '阻尼耗散项 (2ζωₙ·ẏ)', color: '#34d399', enabled: true, weight: 1.0 },
      { key: 'stiff', label: '恢复刚度项 (ωₙ²·y)', color: '#38bdf8', enabled: true, weight: 1.0 },
      { key: 'input', label: '阶跃指令输入 u(t)', color: '#fbbf24', enabled: true, weight: 1.0 }
    ],

    params: [
      { key: 'sigma', label: '极点实部 σ（衰减/发散率）', min: -3.2, max: 0.9, step: 0.05, value: -0.65, unit: 'rad/s', digits: 2 },
      { key: 'omegaD', label: '极点虚部 ω_d（震荡角频率）', min: 0.0, max: 4.5, step: 0.05, value: 2.6, unit: 'rad/s', digits: 2 }
    ],

    acts: [
      {
        tag: '第一幕 · 旧直觉的困境',
        title: '为什么用力拉回目标，系统却总是冲过头来回摆？',
        narrative: '无人机悬停或恒温器控温时，刚度恢复力把系统推向目标 y=1，但到达目标瞬间系统拥有最大惯性速度，于是冲过头产生<strong>超调（Overshoot）</strong>！试着在左图<strong>直接拖拽粉红色极点 ×</strong>，看右图时间响应曲线如何随你的手实时变形！',
        insight: '核心顿悟：复平面是一张「动力学地图」——极点在哪，系统一生的轨迹就已经写定。',
        preset: { solo: null, terms: { damp: true, stiff: true, input: true }, params: { sigma: -0.55, omegaD: 2.8 } },
        highlightTokens: ['inertia', 'damp', 'stiff']
      },
      {
        tag: '第二幕 · 关掉阻尼（Mute Damping）',
        title: '极点落在虚轴（σ = 0）：永不停止的能量守恒拉锯',
        narrative: '我们<strong>静音了阻尼耗散项</strong>，极点恰好钉死在虚轴上（σ = 0）。动能与势能无损往复转换，时域呈等幅正弦波，右下方相空间小窗里的轨迹闭合为一个完美的椭圆<strong>中心（Center）</strong>。',
        insight: '核心顿悟：虚轴就是「零耗散边界」——极点在虚轴上的高度 ω_d 直接决定每秒钟来回震荡几个周期。',
        preset: { solo: null, terms: { damp: false, stiff: true, input: true }, params: { sigma: -0.55, omegaD: 2.6 } },
        highlightTokens: ['stiff']
      },
      {
        tag: '第三幕 · 实部包络与虚部频率的正交分工',
        title: '向左拖 = 更快衰减；向上拖 = 更快震荡',
        narrative: '重新开启阻尼！注意右图的<strong>绿色虚线指数包络 1 ± e^{σt}</strong>：当你在左图<strong>纯水平向左拖动极点</strong>时，震荡波长不变，但包络线迅速收紧；当你<strong>纯垂直向上拖动极点</strong>时，包络线收紧速度不变，但内部波形变得密集！',
        insight: '核心顿悟：欧拉公式 e^{(σ+jω_d)t} = e^{σt}(cos ω_d t + j sin ω_d t) 把「幅度衰减」与「相位旋转」完美拆成了复平面的横轴与纵轴。',
        preset: { solo: null, terms: { damp: true, stiff: true, input: true }, params: { sigma: -1.1, omegaD: 3.4 } },
        highlightTokens: ['damp', 'stiff']
      },
      {
        tag: '第四幕 · 黄金甜点：临界阻尼（ζ ≈ 1）',
        title: '把极点压到负实轴：快如闪电且零超调',
        narrative: '精密机械臂最怕冲过头撞坏工件。当极点虚部 ω_d 降为 0、落在负实轴深处时（阻尼比 ζ = 1），震荡彻底消失，系统以理论上最快的速度平滑贴合目标值，相空间轨迹直奔不动点吸引子！',
        insight: '核心顿悟：从原点连向极点的夹角余弦就是阻尼比 ζ = cos θ——角度越贴近负实轴，动作越沉稳干净。',
        preset: { solo: null, terms: { damp: true, stiff: true, input: true }, params: { sigma: -2.2, omegaD: 0.0 } },
        highlightTokens: ['damp', 'stiff', 'input']
      },
      {
        tag: '第五幕 · 穿越虚轴禁区：右半平面正反馈爆炸',
        title: '当 σ > 0 时：麦克风啸叫、桥梁风振与系统崩溃',
        narrative: '现在极点跨过虚轴踏入了<strong>红色右半平面禁区（σ = +0.28 > 0）</strong>！指数包络 e^{+σt} 从衰减变成了放大，任何微小扰动都会被不断泵入能量，振幅越来越大直至物理结构毁灭（塔科马海峡大桥风振坍塌即源于此）。',
        insight: '核心顿悟：一切控制工程的首要铁律只有一句话——把所有闭环极点死死按在复平面的左半边！',
        preset: { solo: null, terms: { damp: true, stiff: true, input: true }, params: { sigma: 0.28, omegaD: 2.5 } },
        highlightTokens: ['damp']
      }
    ],

    challenge: {
      title: '10 秒动手微挑战：工程师极点整定（超调 < 5% 且快速收敛）',
      prompt: '在左图复平面直接拖动极点 ×（保持三项开启），调出一套高性能控制器：系统稳定、超调量 < 5%，且在 t = 2.0 秒时响应已到达目标值 95% 以上（|y(2.0s) − 1| < 0.05）！',
      check(state) {
        const wInput = state.getTermWeight('input');
        const res = solveCurrentSystem(state);
        // Find y at t = 2.0s (index 80 of 320 for tMax=8)
        const idx2s = Math.min(res.trajectory.length - 1, Math.round((2.0 / 8.0) * 320));
        const yAt2s = res.trajectory[idx2s].state[0];
        const err2s = Math.abs(yAt2s - 1.0);
        const passed = wInput > 0.5 && res.stable && res.overshootPct < 5.0 && err2s < 0.05;
        return {
          passed,
          progressText:
            '当前超调 = ' +
            K.formatNum(res.overshootPct, 1) +
            '%，t=2s 误差 = ' +
            K.formatNum(err2s * 100, 1) +
            '%（目标：超调 < 5% 且 t=2s 误差 < 5%）'
        };
      },
      successMsg: '整定完美！你把极点放在了左半平面较深且靠近 45°~0° 阻尼锥的黄金区域（ζ ≥ 0.7，ωₙ ≥ 2.2），兼顾了高带宽响应速度与极低超调！'
    },

    onDrag(state, handleId, wx, wy) {
      if (handleId === 'pole') {
        state.params.sigma = K.clamp(Math.round(wx * 20) / 20, -3.2, 0.9);
        state.params.omegaD = K.clamp(Math.round(Math.abs(wy) * 20) / 20, 0.0, 4.5);
        state.targetParams.sigma = state.params.sigma;
        state.targetParams.omegaD = state.params.omegaD;
      }
    },

    getMetrics(state) {
      const res = solveCurrentSystem(state);
      return [
        { label: '动力学模态', value: res.regime },
        { label: '阻尼比 ζ', value: K.formatNum(res.zeta, 2) },
        { label: '自然频率 ωₙ', value: K.formatNum(res.wn, 2) + ' rad/s' },
        { label: '阶跃超调量 %OS', value: res.stable ? K.formatNum(res.overshootPct, 1) + '%' : '发散 ∞' }
      ];
    },

    render(state, canvasInfo, interact) {
      const { ctx, width, height, palette } = canvasInfo;
      const panes = P.splitDualSpace(ctx, width, height, palette, {
        ratio: 0.45,
        leftTitle: '复频域 s 平面（直接拖拽共轭极点 ×）',
        rightTitle: '时域响应 y(t) 与相空间吸引子轨线 (y, ẏ)',
        leftColor: palette.rose,
        rightColor: palette.emerald
      });

      const vpS = P.createViewport(panes.leftRect, { xMin: -3.5, xMax: 1.2, yMin: -4.8, yMax: 4.8 });
      const res = solveCurrentSystem(state);

      // Shade unstable Right-Half Plane (sigma > 0)
      vpS.clip(ctx, function () {
        const pZero = vpS.toScreen(0, 4.8);
        const pRight = vpS.toScreen(1.2, -4.8);
        ctx.fillStyle = P.withAlpha(palette.rose, 0.13);
        ctx.fillRect(pZero[0], pZero[1], pRight[0] - pZero[0], pRight[1] - pZero[1]);
      });

      P.drawAxes(ctx, vpS, palette, { stepX: 1, stepY: 1, xLabel: '实部 σ', yLabel: '虚部 jω' });

      // Constant zeta = 0.707 cone guide rays
      P.drawPolyline(ctx, vpS, [[0, 0], [-3.4, 3.4]], P.withAlpha(palette.emerald, 0.35), 1.3, true);
      P.drawPolyline(ctx, vpS, [[0, 0], [-3.4, -3.4]], P.withAlpha(palette.emerald, 0.35), 1.3, true);

      const effSigma = state.params.sigma * state.getTermWeight('damp');
      const effOmega = state.params.omegaD * Math.sqrt(Math.max(0.05, state.getTermWeight('stiff')));

      // Draw conjugate poles x
      function drawPoleCross(wx, wy, primary) {
        const s = vpS.toScreen(wx, wy);
        ctx.save();
        ctx.strokeStyle = primary ? palette.rose : P.withAlpha(palette.rose, 0.65);
        ctx.lineWidth = primary ? 3 : 2.2;
        const r = primary ? 7 : 5.5;
        ctx.beginPath();
        ctx.moveTo(s[0] - r, s[1] - r);
        ctx.lineTo(s[0] + r, s[1] + r);
        ctx.moveTo(s[0] - r, s[1] + r);
        ctx.lineTo(s[0] + r, s[1] - r);
        ctx.stroke();
        ctx.restore();
      }

      drawPoleCross(effSigma, effOmega, true);
      if (effOmega > 0.02) {
        drawPoleCross(effSigma, -effOmega, false);
      }

      P.drawBadge(
        ctx,
        panes.leftRect.x + 6,
        panes.leftRect.y + panes.leftRect.h - 26,
        effSigma < -1e-3 ? '左半平面：能量耗散稳定区' : effSigma > 1e-3 ? '右半平面：指数爆炸失稳区!' : '虚轴临界：等幅震荡',
        effSigma < -1e-3 ? palette.emerald : effSigma > 1e-3 ? palette.rose : palette.amber,
        palette
      );

      // Handle follows raw (sigma, omegaD) when damp & stiff active
      const handlePos = [state.params.sigma, state.params.omegaD];
      P.drawDragHandle(
        ctx,
        vpS,
        handlePos,
        palette.rose,
        '极点 s',
        interact.hoveredHandleId === 'pole',
        interact.activeHandleId === 'pole'
      );

      // --- RIGHT PANE: Time Response (top 62%) + Phase Portrait (bottom 35%) ---
      const rBox = panes.rightRect;
      const topH = Math.floor(rBox.h * 0.6);
      const botH = rBox.h - topH - 8;
      const vpTime = P.createViewport(
        { x: rBox.x, y: rBox.y, w: rBox.w, h: topH },
        { xMin: 0, xMax: 8.0, yMin: -0.6, yMax: 2.2 }
      );
      const vpPhase = P.createViewport(
        { x: rBox.x, y: rBox.y + topH + 8, w: rBox.w, h: botH },
        { xMin: -0.6, xMax: 2.1, yMin: -3.5, yMax: 3.5 }
      );

      P.drawAxes(ctx, vpTime, palette, { stepX: 1, stepY: 0.5, xLabel: '时间 t (s)', yLabel: '输出 y(t)' });

      const targetY = state.getTermWeight('input');
      P.drawPolyline(ctx, vpTime, [[0, targetY], [8, targetY]], P.withAlpha(palette.amber, 0.7), 1.5, true);

      // Exponential decay envelope 1 +/- exp(effSigma * t)
      if (state.getTermWeight('input') > 0.1 && effSigma < 0.35) {
        const envTop = [];
        const envBot = [];
        for (let i = 0; i <= 80; i++) {
          const t = (i / 80) * 8.0;
          const amp = Math.min(3.0, Math.exp(effSigma * t));
          envTop.push([t, targetY + amp]);
          envBot.push([t, targetY - amp]);
        }
        const hiEnv = state.hoveredToken === 'damp';
        P.drawPolyline(ctx, vpTime, envTop, P.withAlpha(palette.emerald, hiEnv ? 0.9 : 0.42), hiEnv ? 2.2 : 1.3, true);
        P.drawPolyline(ctx, vpTime, envBot, P.withAlpha(palette.emerald, hiEnv ? 0.9 : 0.42), hiEnv ? 2.2 : 1.3, true);
      }

      const timePts = res.trajectory.map(function (pt) {
        return [pt.t, K.clamp(pt.state[0], -2.5, 4.0)];
      });
      P.drawPolyline(
        ctx,
        vpTime,
        timePts,
        res.stable ? palette.cyan : palette.rose,
        2.6,
        false,
        true
      );

      // Phase Portrait sub-viewport (y vs dy/dt)
      ctx.save();
      ctx.strokeStyle = palette.paneBorder;
      ctx.strokeRect(vpPhase.rect.x, vpPhase.rect.y, vpPhase.rect.w, vpPhase.rect.h);
      ctx.restore();
      P.drawAxes(ctx, vpPhase, palette, { stepX: 0.5, stepY: 2, xLabel: '位置 y', yLabel: '相空间速度 ẏ' });

      const phasePts = res.trajectory.map(function (pt) {
        return [K.clamp(pt.state[0], -2, 3), K.clamp(pt.state[1], -6, 6)];
      });
      P.drawPolyline(ctx, vpPhase, phasePts, palette.violet, 2.0, false);

      // Animated phase dot sweeping along trajectory
      const animIdx = Math.floor((state.time * 45) % res.trajectory.length);
      const curPt = res.trajectory[animIdx];
      const sTimeDot = vpTime.toScreen(curPt.t, K.clamp(curPt.state[0], -0.55, 2.15));
      const sPhaseDot = vpPhase.toScreen(K.clamp(curPt.state[0], -0.55, 2.05), K.clamp(curPt.state[1], -3.4, 3.4));

      [sTimeDot, sPhaseDot].forEach(function (pt, idx) {
        ctx.save();
        ctx.fillStyle = idx === 0 ? palette.amber : palette.violet;
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      return {
        handles: [{ id: 'pole', vp: vpS, pos: handlePos, color: palette.rose, label: '拖拽极点' }]
      };
    }
  });
})();
