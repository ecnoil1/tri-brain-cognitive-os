/**
 * Cognitive Atom 6: [Archetypes A6/A7/A8 · Complex Systems, Feedback Loops & Delay Emergence]
 * Positive/Negative Feedback Loops, Perception/Action Delay & Cycle Emergence
 * (Transforms prose-heavy Economics, Biology, Sociology & System Architecture concepts into playable dynamics!)
 */
(function () {
  const K = window.PRISM.Kernel;
  const P = window.PRISM.Primitives;

  function runSim(state) {
    return K.systems.simulateDelayedFeedback({
      tMax: 40,
      dt: 0.1,
      target: 100,
      initStock: 75,
      posGain: state.params.posGain,
      negGain: state.params.negGain,
      delay: state.params.delay,
      shockAmp: state.params.shockAmp,
      shockTime: state.params.shockTime,
      wNeg: state.getTermWeight('neg'),
      wDelay: state.getTermWeight('delay'),
      wPos: state.getTermWeight('pos'),
      wShock: state.getTermWeight('shock')
    });
  }

  window.PRISM.registerAtom({
    id: 'system-feedback-emergence',
    title: '正负反馈回路、时间延迟与复杂系统震荡涌现',
    subtitle: '把经济学、生物学、社会治理与分布式工程中的长篇文字理论，还原为一眼看穿的动态因果机制',
    domain: 'systems-emergence',
    domainLabel: 'A6 · 复杂系统·因果与延迟涌现',
    essence: '复杂系统之所以违背直觉，不是因为参与者愚蠢，而是因为「存量具有积分惯性 + 负反馈信息存在时间延迟 τ」。当纠偏力度 × 延迟时间（K·τ）跨过临界阈值时，原本旨在维稳的理性调节反而会自己制造出繁荣-崩溃的周期律！',
    prerequisites: [
      { id: 'control-poles-dynamics', label: '阻尼耗散与稳定性边界' }
    ],
    isomorphisms: [
      { domain: '宏观经济学与货币政策', topic: '央行加息滞后与通胀-衰退周期', mapping: '通胀数据统计与利率传导存在 6~18 个月延迟 τ；若按滞后指标猛烈加息（高增益 K），待政策生效时经济已过冷，引发周期性硬着陆' },
      { domain: '商业供应链管理', topic: '牛鞭效应（Bullwhip Effect）', mapping: '终端消费微小波动经零售→批发→工厂层层备货延迟 τ 与恐慌放大，演变为上游产能暴涨与库存雪崩' },
      { domain: '生理医学与内分泌', topic: '血糖-胰岛素稳态与细胞因子风暴', mapping: '正常生理通过快速负反馈维持稳态；当受体延迟失敏或免疫正反馈（+R）压倒负反馈时即爆发失控风暴' },
      { domain: '云计算与分布式架构', topic: '微服务自动扩缩容雪崩震荡', mapping: '容器冷启动延迟 τ 期间指标持续报警，控制器超额扩容，启动完成后瞬间闲置又触发超额缩容' }
    ],

    formula: [
      { id: 'stockRate', latex: 'dS(t)/dt', label: '系统存量净流速', color: '#e2e8f0', desc: '水箱存量 S（如物价水平、库存、种群数量、血糖浓度）每秒的净增长或消退速度' },
      { op: '=' },
      { id: 'neg', latex: '− K_B · [S(t − τ) − S*]', label: '负反馈纠偏调节环 (-B)', color: '#38bdf8', termKey: 'neg', desc: '瞄准目标稳态 S*=100 的理性调节阀门：高了就泄流降温，低了就注水刺激' },
      { op: '←' },
      { id: 'delay', latex: '滞后时间 τ', label: '感知与执行延迟管道', color: '#a78bfa', termKey: 'delay', desc: '万恶之源：决策者看到的永远是 τ 秒之前的旧存量 S(t−τ)！静音此项可立即对比「零延迟上帝视角」的理想曲线' },
      { op: '+' },
      { id: 'pos', latex: '+ K_R · tanh(S − S*)', label: '正反馈顺周期放大 (+R)', color: '#fb7185', termKey: 'pos', desc: '追涨杀跌、羊群效应或病毒自我复制回路：偏离越大越加速推离稳态' },
      { op: '+' },
      { id: 'shock', latex: 'Δ_shock(t₀)', label: '外部黑天鹅冲击', color: '#fbbf24', termKey: 'shock', desc: '外部突发需求激增或供给冲击（可在右图直接左右上下拖拽冲击发生时间与强度！）' }
    ],

    termMixer: [
      { key: 'neg', label: '负反馈纠偏机制 (−B 稳态环)', color: '#38bdf8', enabled: true, weight: 1.0 },
      { key: 'delay', label: '信息与执行延迟管道 (τ)', color: '#a78bfa', enabled: true, weight: 1.0 },
      { key: 'pos', label: '正反馈自我强化 (+R 顺周期)', color: '#fb7185', enabled: false, weight: 1.0 },
      { key: 'shock', label: '外部黑天鹅冲击脉冲', color: '#fbbf24', enabled: true, weight: 1.0 }
    ],

    params: [
      { key: 'negGain', label: '纠偏干预力度 K_B（猛药程度）', min: 0.05, max: 1.1, step: 0.05, value: 0.5, digits: 2 },
      { key: 'delay', label: '系统反馈延迟 τ（淋浴水温滞后）', min: 0.0, max: 8.0, step: 0.2, value: 4.2, unit: 's', digits: 1 },
      { key: 'posGain', label: '正反馈顺周期强度 K_R', min: 0.0, max: 0.5, step: 0.02, value: 0.14, digits: 2 },
      { key: 'shockAmp', label: '突发冲击强度', min: -35, max: 45, step: 1, value: 24, digits: 0 },
      { key: 'shockTime', label: '冲击发生时刻 t₀', min: 3, max: 25, step: 0.5, value: 9.0, unit: 's', digits: 1 }
    ],

    acts: [
      {
        tag: '第一幕 · 旧直觉的困境',
        title: '酒店洗澡拧水龙头：为什么每个人都在纠偏，水温却忽冷忽热？',
        narrative: '文字教材只画一个静态箭头「偏高 → 下调」，让你误以为有负反馈就一定稳定。看右图<strong>蓝实线（带延迟 τ=4.2s 的真实世界）</strong>与<strong>灰虚线（零延迟理想世界）</strong>的惊人反差：完全相同的理性纠偏公式，仅仅因为管道里有 4.2 秒延迟，系统就陷入了反复冲过头的牛鞭震荡！',
        insight: '核心顿悟：静态因果箭头图隐藏了最致命的时间维度——当存量已经到达目标 S*=100 时，滞后管道里传来的还是「仍然太低，继续猛开阀门！」的过期信号。',
        preset: { solo: null, terms: { neg: true, delay: true, pos: false, shock: true }, params: { negGain: 0.5, delay: 4.2, shockAmp: 24, shockTime: 9.0 } },
        highlightTokens: ['neg', 'delay']
      },
      {
        tag: '第二幕 · 关掉延迟（Mute Delay）',
        title: '零延迟基准世界：没有滞后，负反馈永远优雅平滑',
        narrative: '我们在混音台<strong>静音了【延迟管道 τ】</strong>。看！无论你把纠偏力度 K_B 拉得多高，或者在右图随便拖拽黄色黑天鹅冲击手柄，存量水箱都会在冲击后立刻单调平滑地贴回目标线 100，绝无半点超调震荡！',
        insight: '核心顿悟：单纯的一阶负反馈绝不会震荡；震荡是「负反馈 + 时间延迟（等价于高阶相位滞后）」共同孕育的涌现产物。',
        preset: { solo: null, terms: { neg: true, delay: false, pos: false, shock: true }, params: { negGain: 0.65, delay: 4.2, shockAmp: 28, shockTime: 9.0 } },
        highlightTokens: ['neg']
      },
      {
        tag: '第三幕 · 善意的灾难：延迟下「猛药纠偏」引发自激周期律',
        title: '当 K_B × τ 跨过 π/2 临界值：调控者自己变成了震荡发动机！',
        narrative: '重新开启延迟 τ=4.6s，并把<strong>纠偏干预力度 K_B 猛增到 0.75</strong>！触目惊心的一幕发生了：外部冲击早就过去了，但过猛的纠偏与滞后合谋，把衰减波动变成了<strong>永不平息的自激极限环周期（繁荣→过热紧缩→萧条→过度刺激）</strong>！',
        insight: '核心顿悟：在长延迟系统（宏观经济、人才培养、生态修复）中，「反应越激进，系统越崩溃」是一条铁一般的数学定律。',
        preset: { solo: null, terms: { neg: true, delay: true, pos: false, shock: true }, params: { negGain: 0.75, delay: 4.6, shockAmp: 15, shockTime: 7.0 } },
        highlightTokens: ['neg', 'delay']
      },
      {
        tag: '第四幕 · 叠加正反馈（+R 顺周期羊群效应）',
        title: '正负反馈博弈：泡沫加速与体制锁死',
        narrative: '现在开启<strong>【正反馈自我强化 +R】</strong>（金融加杠杆追涨、舆情恐慌传染、温室冰盖融化反照率下降）。正反馈在平衡点附近不断推波助澜放大振幅；如果此时关掉负反馈（Mute -B），系统将彻底失控冲顶锁死！',
        insight: '核心顿悟：世间一切演化史，本质上都是「负责创新的正反馈（指数爆发）」与「负责秩序的负反馈（边界约束）」之间的控制权争夺。',
        preset: { solo: null, terms: { neg: true, delay: true, pos: true, shock: true }, params: { negGain: 0.55, delay: 3.4, posGain: 0.22, shockAmp: 22, shockTime: 8.5 } },
        highlightTokens: ['pos', 'neg']
      },
      {
        tag: '第五幕 · 破局之道：缩短信息延迟 vs 克制干预增益',
        title: '顶级治理者与架构师的两把手术刀',
        narrative: '面对高延迟复杂系统，如何消弭危机？只有两条根本出路：<strong>第一（治本）：改造信息基础设施缩短延迟 τ</strong>（实时高频监测、前瞻领先指标微分预测）；<strong>第二（治标）：若客观延迟 τ 无法缩短，则必须主动克制干预力度 K_B</strong>，用温和渐进换取不折腾！',
        insight: '核心顿悟：看懂了 K_B · τ 乘积不变量，你就同时看懂了老子「治大国若烹小鲜」与现代鲁棒控制理论的同一内核。',
        preset: { solo: null, terms: { neg: true, delay: true, pos: true, shock: true }, params: { negGain: 0.25, delay: 3.0, posGain: 0.08, shockAmp: 24, shockTime: 9.0 } },
        highlightTokens: ['neg', 'delay', 'shock']
      }
    ],

    challenge: {
      title: '10 秒动手微挑战：长延迟危机下的温和稳态治理',
      prompt: '在苛刻的高滞后现实约束下（保持【负反馈】、【延迟 τ ≥ 4.5s】与【外部冲击 ≥ 20】均开启），请调校纠偏力度 K_B 与正反馈参数，使系统峰值超调 < 10 且末期震荡波幅 < 4！',
      check(state) {
        const condOk =
          state.getTermWeight('neg') > 0.5 &&
          state.getTermWeight('delay') > 0.5 &&
          state.getTermWeight('shock') > 0.5 &&
          state.params.delay >= 4.49 &&
          Math.abs(state.params.shockAmp) >= 19.9;
        const sim = runSim(state);
        const passed = condOk && sim.overshoot < 10 && sim.lateSwing < 4.0 && Math.abs(sim.series[sim.series.length - 1].stock - 100) < 8;
        return {
          passed,
          progressText:
            '当前峰值超调 = ' +
            K.formatNum(sim.overshoot, 1) +
            '，末期震荡幅度 = ' +
            K.formatNum(sim.lateSwing, 1) +
            (condOk ? '（目标：超调 < 10 且末期波幅 < 4）' : '（请保持负反馈、延迟[τ≥4.5s]与冲击[|Δ|≥20]处于激活状态！）')
        };
      },
      successMsg: '大师级调控！在长达 4.5 秒的客观滞后下，你克制住了“下猛药”的冲动（将 K_B 控制在约 0.20~0.30 安全窗口），让冲击平稳软着陆而未诱发次生周期震荡！'
    },

    onDrag(state, handleId, wx, wy) {
      if (handleId === 'shock') {
        state.params.shockTime = K.clamp(Math.round(wx * 2) / 2, 3, 25);
        state.params.shockAmp = K.clamp(Math.round(wy - 100), -35, 45);
        state.targetParams.shockTime = state.params.shockTime;
        state.targetParams.shockAmp = state.params.shockAmp;
      }
    },

    getMetrics(state) {
      const sim = runSim(state);
      return [
        { label: '系统涌现模态', value: sim.regime },
        { label: '回路稳定积 K_B·τ', value: K.formatNum(sim.loopProduct, 2) + (sim.loopProduct > 1.57 ? ' (>π/2 失稳!)' : ' (安全)') },
        { label: '超调峰值偏离', value: '+' + K.formatNum(sim.overshoot, 1) },
        { label: '末期持续震荡波幅', value: K.formatNum(sim.lateSwing, 1) }
      ];
    },

    render(state, canvasInfo, interact) {
      const { ctx, width, height, palette } = canvasInfo;
      const panes = P.splitDualSpace(ctx, width, height, palette, {
        ratio: 0.43,
        leftTitle: '因果回路与存量-延迟管道拓扑（动态实时回放）',
        rightTitle: '时间演化双轨对照（蓝：真实延迟系统 vs 灰虚线：零延迟基准）',
        leftColor: palette.orange,
        rightColor: palette.cyan
      });

      const sim = runSim(state);
      const playIdx = Math.floor((state.time * 42) % sim.series.length);
      const snap = sim.series[playIdx];

      // --- LEFT PANE: Interactive Stock-Flow + Causal Loop + Delay Pipe Schematic ---
      const l = panes.leftRect;
      const cx = l.x + l.w * 0.5;
      const cy = l.y + l.h * 0.47;
      ctx.save();

      // Central Stock Water Tank
      const tankW = Math.min(108, l.w * 0.36);
      const tankH = Math.min(126, l.h * 0.42);
      const tankX = cx - tankW / 2;
      const tankY = cy - tankH / 2;
      const fillRatio = K.clamp(snap.stock / 200, 0.04, 1.0);
      const targetRatio = 100 / 200;

      ctx.fillStyle = P.withAlpha(palette.cyan, 0.12);
      ctx.fillRect(tankX, tankY, tankW, tankH);
      ctx.fillStyle = P.withAlpha(snap.stock > 115 ? palette.rose : palette.cyan, 0.58);
      ctx.fillRect(tankX, tankY + tankH * (1 - fillRatio), tankW, tankH * fillRatio);

      // Target S* = 100 waterline
      const ty = tankY + tankH * (1 - targetRatio);
      ctx.strokeStyle = palette.emerald;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tankX - 10, ty);
      ctx.lineTo(tankX + tankW + 10, ty);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 2;
      ctx.strokeRect(tankX, tankY, tankW, tankH);

      ctx.fillStyle = palette.text;
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('存量 S=' + K.formatNum(snap.stock, 0), cx, tankY + tankH / 2);
      ctx.font = '11.5px system-ui, sans-serif';
      ctx.fillStyle = palette.emerald;
      ctx.fillText('目标 S*=100', cx, tankY - 8);

      // Left Negative Feedback Loop (-B) + Delay Pipe
      const negActive = state.getTermWeight('neg') > 0.05;
      const delayActive = state.getTermWeight('delay') > 0.05 && state.params.delay > 0.05;
      ctx.strokeStyle = negActive ? palette.cyan : P.withAlpha(palette.muted, 0.25);
      ctx.lineWidth = state.hoveredToken === 'neg' ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.arc(tankX - 24, cy, 42, Math.PI * 0.35, Math.PI * 1.65, false);
      ctx.stroke();

      ctx.fillStyle = negActive ? palette.cyan : palette.muted;
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillText('−B 纠偏环', tankX - 42, cy - 4);
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText('流量 ' + (snap.negFlow >= 0 ? '+' : '') + K.formatNum(snap.negFlow, 1), tankX - 42, cy + 12);

      // Delay Pipeline badge at bottom of loop
      const pipeW = Math.min(180, l.w - 24);
      const pipeX = cx - pipeW / 2;
      const pipeY = tankY + tankH + 20;
      ctx.fillStyle = delayActive ? P.withAlpha(palette.violet, 0.2) : palette.faint;
      ctx.strokeStyle = delayActive ? palette.violet : palette.paneBorder;
      ctx.lineWidth = state.hoveredToken === 'delay' ? 2.6 : 1.4;
      ctx.fillRect(pipeX, pipeY, pipeW, 24);
      ctx.strokeRect(pipeX, pipeY, pipeW, 24);

      if (delayActive) {
        // Moving signal dots inside delay pipe
        for (let d = 0; d < 4; d++) {
          const prog = ((state.time * 0.6 + d * 0.25) % 1);
          ctx.fillStyle = palette.violet;
          ctx.beginPath();
          ctx.arc(pipeX + 10 + prog * (pipeW - 20), pipeY + 12, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = delayActive ? palette.text : palette.muted;
      ctx.font = '600 11.5px system-ui, sans-serif';
      ctx.fillText(
        delayActive
          ? '滞后感知管道 τ=' + K.formatNum(sim.delayTau, 1) + 's (旧读数=' + K.formatNum(snap.perceived, 0) + ')'
          : '滞后管道已旁路 (τ = 0 实时感知)',
        cx,
        pipeY + 38
      );

      // Right Positive Feedback Loop (+R)
      const posActive = state.getTermWeight('pos') > 0.05 && state.params.posGain > 0.005;
      ctx.strokeStyle = posActive ? palette.rose : P.withAlpha(palette.muted, 0.22);
      ctx.lineWidth = state.hoveredToken === 'pos' ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.arc(tankX + tankW + 24, cy, 42, -Math.PI * 0.65, Math.PI * 0.65, false);
      ctx.stroke();

      ctx.fillStyle = posActive ? palette.rose : palette.muted;
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillText('+R 强化环', tankX + tankW + 42, cy - 4);
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(posActive ? ('放大 ' + K.formatNum(snap.posFlow, 1)) : '(已静音)', tankX + tankW + 42, cy + 12);
      ctx.restore();

      // --- RIGHT PANE: Dual Trajectory Time Series ---
      const vpTime = P.createViewport(panes.rightRect, { xMin: 0, xMax: 40, yMin: 20, yMax: 195 });
      P.drawAxes(ctx, vpTime, palette, { stepX: 5, stepY: 25, xLabel: '演化时间 t (s)', yLabel: '系统存量 S(t)' });

      // Equilibrium target line S* = 100
      P.drawPolyline(ctx, vpTime, [[0, 100], [40, 100]], P.withAlpha(palette.emerald, 0.7), 1.5, true);

      // Zero-delay counterfactual curve (grey dashed)
      const shadowPts = sim.series.map(function (pt) { return [pt.t, pt.noDelayStock]; });
      P.drawPolyline(ctx, vpTime, shadowPts, P.withAlpha(palette.muted, 0.65), 1.8, true);

      // Delayed perception curve S(t - tau) (violet thin dashed)
      if (delayActive) {
        const percPts = sim.series.map(function (pt) { return [pt.t, pt.perceived]; });
        P.drawPolyline(ctx, vpTime, percPts, P.withAlpha(palette.violet, state.hoveredToken === 'delay' ? 0.95 : 0.45), 1.6, true);
      }

      // Actual Stock Trajectory S(t)
      const realPts = sim.series.map(function (pt) { return [pt.t, pt.stock]; });
      P.drawPolyline(ctx, vpTime, realPts, palette.cyan, 2.7, false, true);

      // Playhead cursor synced with left water tank
      const sPlay = vpTime.toScreen(snap.t, snap.stock);
      ctx.save();
      ctx.fillStyle = palette.cyan;
      ctx.beginPath();
      ctx.arc(sPlay[0], sPlay[1], 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const handles = [];
      if (state.getTermWeight('shock') > 0.05) {
        const shockPos = [state.params.shockTime, 100 + state.params.shockAmp];
        P.drawArrow(ctx, vpTime, [state.params.shockTime, 100], shockPos, palette.amber, '外部冲击', {
          width: 2.5,
          glow: state.hoveredToken === 'shock'
        });
        handles.push({ id: 'shock', vp: vpTime, pos: shockPos, color: palette.amber, label: '拖拽冲击' });
        P.drawDragHandle(
          ctx,
          vpTime,
          shockPos,
          palette.amber,
          '冲击脉冲',
          interact.hoveredHandleId === 'shock',
          interact.activeHandleId === 'shock'
        );
      }

      P.drawBadge(
        ctx,
        panes.rightRect.x + 6,
        panes.rightRect.y + 6,
        '蓝实线：实际存量 S(t)   紫虚线：滞后感知 S(t−τ)   灰虚线：零延迟理想基准',
        palette.cyan,
        palette
      );

      return { handles };
    }
  });
})();
