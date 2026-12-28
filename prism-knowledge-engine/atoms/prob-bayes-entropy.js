/**
 * Cognitive Atom 4: [Archetype A4 · Probability, Uncertainty & Epistemic Updating]
 * Bayesian Belief Updating, 2D Probability Area & Shannon Information Gain
 */
(function () {
  const K = window.PRISM.Kernel;
  const P = window.PRISM.Primitives;

  function computeBayes(state) {
    return K.prob.bayes2D(
      state.params.prior,
      state.params.sens,
      state.params.fpr,
      {
        rounds: state.params.rounds,
        wPrior: state.getTermWeight('prior'),
        wLike: state.getTermWeight('like'),
        wNoise: state.getTermWeight('noise')
      }
    );
  }

  window.PRISM.registerAtom({
    id: 'prob-bayes-entropy',
    title: '贝叶斯信念更新、概率面积几何与信息增益',
    subtitle: '击碎人类最顽固的概率直觉盲区：条件概率不是背分式，而是「裁掉不可能的世界，重算剩余面积占比」',
    domain: 'prob-information',
    domainLabel: 'A4 · 概率·不确定性与信息更新',
    essence: '新证据本身并不直接等于结论，它只是先验信念的「面积过滤器」。后验概率 P(H|E) 的几何本质，是在所有触发阳性证据的面积（真阳性蓝块 + 假阳性红块）中，真阳性蓝块占了多大比例。',
    prerequisites: [],
    isomorphisms: [
      { domain: '临床医学与流行病筛查', topic: '罕见病假阳性悖论', mapping: '当患病先验仅 1% 时，哪怕检测试剂准确率高达 95%，单次阳性者中假阳性红块面积仍远大于真患病蓝块' },
      { domain: '自动驾驶与航天导航', topic: '卡尔曼滤波（Kalman Filter）', mapping: '动力学模型外推提供先验分布 P(H)，激光雷达观测提供似然 P(E|H)，每帧按不确定性反比融合出最优位置' },
      { domain: '信息论与大模型训练', topic: '香农熵消减与 KL 散度', mapping: '一次有效证据把分布从模糊推向尖锐，KL 散度 D_KL(后验||先验) 精确度量了这条证据带来了多少比特（Bits）的惊奇与信息量' },
      { domain: '科学哲学与司法证据学', topic: '奥卡姆剃刀与似然比（Bayes Factor）', mapping: '越离奇的假说先验越低，因此需要似然比 P(E|H)/P(E|¬H) 极高的超凡证据才能逆转后验信念' }
    ],

    formula: [
      { id: 'post', latex: 'P(H | E)', label: '后验信念度', color: '#34d399', desc: '观测到阳性证据 E 之后，假说 H 真正成立的重归一化面积占比 = 蓝块 / (蓝块 + 红块)' },
      { op: '=' },
      { id: 'prior', latex: 'P(H)', label: '先验基础率', color: '#38bdf8', termKey: 'prior', desc: '未看证据前假说成立的基础概率（左图竖直分割线宽度）；静音此项等价于退化为 50:50 无知先验' },
      { op: '×' },
      { id: 'like', latex: 'P(E | H)', label: '真阳性灵敏度', color: '#fbbf24', termKey: 'like', desc: '若假说为真时触发证据的概率（左侧蓝柱填充高度）' },
      { op: '÷' },
      { id: 'noise', latex: '[P(H)P(E|H) + P(¬H)P(E|¬H)]', label: '全证据面积（含假阳性误报）', color: '#fb7185', termKey: 'noise', desc: '分母中的第二项 P(¬H)·P(E|¬H) 是右侧红块假阳性面积——正是这块最容易被人类大脑漏算的红块稀释了真相！' }
    ],

    termMixer: [
      { key: 'prior', label: '先验基础率锚定 P(H)', color: '#38bdf8', enabled: true, weight: 1.0 },
      { key: 'like', label: '证据似然区分度 P(E|H)', color: '#fbbf24', enabled: true, weight: 1.0 },
      { key: 'noise', label: '假阳性误报噪声 P(E|¬H)', color: '#fb7185', enabled: true, weight: 1.0 }
    ],

    params: [
      { key: 'prior', label: '先验基础率 P(H)', min: 0.005, max: 0.95, step: 0.005, value: 0.02, digits: 3 },
      { key: 'sens', label: '真阳性灵敏度 P(E|H)', min: 0.05, max: 0.995, step: 0.005, value: 0.95, digits: 3 },
      { key: 'fpr', label: '假阳性误报率 P(E|¬H)', min: 0.002, max: 0.5, step: 0.002, value: 0.08, digits: 3 },
      { key: 'rounds', label: '独立重复观测轮数 n', min: 1, max: 5, step: 1, value: 1, unit: '轮', digits: 0 }
    ],

    acts: [
      {
        tag: '第一幕 · 旧直觉的困境',
        title: '95% 准确率的体检呈阳性，为什么我真正患病的概率只有 19.5%？',
        narrative: '几乎所有人第一次听到这个答案都会震惊。别算公式，直接看<strong>左图的 1×1 单位正方形面积</strong>！患病先验 P(H)=2% 意味着左边真患病窄条极细；而右边 98% 的健康人群哪怕只有 8% 误报，切出来的<strong>粉红色假阳性面积（0.078）也比蓝色真阳性面积（0.019）大 4 倍</strong>！',
        insight: '核心顿悟：人类直觉犯错的根源是「基础率忽视」——忘了庞大的基数乘以微小的误报率，也会产出巨大的假信号面积。',
        preset: { solo: null, terms: { prior: true, like: true, noise: true }, params: { prior: 0.02, sens: 0.95, fpr: 0.08, rounds: 1 } },
        highlightTokens: ['post', 'prior', 'noise']
      },
      {
        tag: '第二幕 · 面积裁切魔法',
        title: '什么叫「条件概率」？就是把灰暗的不可能世界直接剪掉！',
        narrative: '既然检测结果已经是阳性 E，所有未触发阳性的深色区域就彻底出局了。右上方<strong>对偶后验比例条</strong>所做的全部事情，就是把幸存下来的<strong>蓝块与红块拼在一起拉满到 100%</strong>。试着直接在左图横向拖动蓝色分割线改变先验 P(H)！',
        insight: '核心顿悟：贝叶斯公式分母那一长串求和根本不用死背，它只是「幸存下来的总发光面积」。',
        preset: { solo: null, terms: { prior: true, like: true, noise: true }, params: { prior: 0.15, sens: 0.92, fpr: 0.08, rounds: 1 } },
        highlightTokens: ['post', 'like']
      },
      {
        tag: '第三幕 · 混音台证伪实验',
        title: '静音先验 vs 静音误报噪声：谁才是信念反转的主宰？',
        narrative: '点击混音台<strong>静音【先验基础率】</strong>（退化为 50:50 等可能假设）：后验立刻飙升到 92%——这就是普通人脑中默认偷换的假先验！再恢复先验并<strong>静音【假阳性误报噪声】</strong>：红块消失，只要一例阳性立即 100% 锁定真相（绝对排他性铁证）。',
        insight: '核心顿悟：提升判断力的关键往往不是把灵敏度从 95% 卷到 99%，而是把假阳性误报率从 8% 压降到 0.5%！',
        preset: { solo: null, terms: { prior: true, like: true, noise: true }, params: { prior: 0.03, sens: 0.95, fpr: 0.06, rounds: 1 } },
        highlightTokens: ['prior', 'noise']
      },
      {
        tag: '第四幕 · 序贯贝叶斯：今天之果，明日之因',
        title: '为什么复查第二次阳性，确诊率会从 19.5% 暴涨到 74.2%，第三次达 97%？',
        narrative: '我们把<strong>独立观测轮数 n 调到了 3 轮</strong>（观察右下角信念阶梯曲线）！第一次检测后的后验概率（19.5%），直接变成第二次检测前的全新先验！每一轮有效独立证据都在以似然比 Λ = P(E|H)/P(E|¬H) 的指数级倍数碾碎假阳性泡沫。',
        insight: '核心顿悟：科学认知与机器学习的本质不是一次顿悟终极真理，而是用独立交叉证据做多轮贝叶斯迭代收敛。',
        preset: { solo: null, terms: { prior: true, like: true, noise: true }, params: { prior: 0.02, sens: 0.95, fpr: 0.08, rounds: 3 } },
        highlightTokens: ['post', 'prior', 'like']
      },
      {
        tag: '第五幕 · 信息论视角：证据值多少比特（Bits）？',
        title: '无效废话证据（似然比 = 1）与 KL 散度信息增益',
        narrative: '如果一个证据无论真假都会以相同概率出现（如本幕预设：P(E|H) = P(E|¬H) = 0.50），看左图水平线贯通齐平，后验严格等于先验，<strong>KL 散度信息增益 = 0.00 bits</strong>！真正的证据必须制造高度差（似然比偏离 1）。',
        insight: '核心顿悟：不能区分真假世界（P(E|H) = P(E|¬H)）的解释，在数学上携带的信息量严格为零——这正是波普尔「可证伪性」的信息论定量表达。',
        preset: { solo: null, terms: { prior: true, like: true, noise: true }, params: { prior: 0.25, sens: 0.50, fpr: 0.50, rounds: 2 } },
        highlightTokens: ['like', 'noise']
      }
    ],

    challenge: {
      title: '10 秒动手微挑战：罕见信号高置信锁定（先验 ≤ 3%，后验 ≥ 88%）',
      prompt: '保持罕见事件前提（先验 P(H) ≤ 0.03 且三项混音开关均处于 ON），通过在左图压低右侧红色误报高度 P(E|¬H) 或增加独立复测轮数 n，使最终后验置信度达到 88% 以上！',
      check(state) {
        const allOn =
          state.getTermWeight('prior') > 0.5 &&
          state.getTermWeight('like') > 0.5 &&
          state.getTermWeight('noise') > 0.5;
        const b = computeBayes(state);
        const rareOk = state.params.prior <= 0.0301;
        const passed = allOn && rareOk && b.seqPost >= 0.88;
        return {
          passed,
          progressText:
            '当前先验 = ' +
            K.formatNum(state.params.prior * 100, 1) +
            '%，最终后验 = ' +
            K.formatNum(b.seqPost * 100, 1) +
            '%（目标：三项均开启、先验 ≤ 3% 且后验 ≥ 88%）'
        };
      },
      successMsg: '漂亮！你亲手验证了在极低先验下锁定真相的两条正道：要么追求极高特异度（极低假阳性率），要么引入独立正交证据做多轮交叉验证！'
    },

    onDrag(state, handleId, wx, wy) {
      if (handleId === 'priorLine') {
        state.params.prior = K.clamp(Math.round(wx * 200) / 200, 0.005, 0.95);
        state.targetParams.prior = state.params.prior;
      } else if (handleId === 'sensLine') {
        state.params.sens = K.clamp(Math.round(wy * 200) / 200, 0.05, 0.995);
        state.targetParams.sens = state.params.sens;
      } else if (handleId === 'fprLine') {
        state.params.fpr = K.clamp(Math.round(wy * 500) / 500, 0.002, 0.5);
        state.targetParams.fpr = state.params.fpr;
      }
    },

    getMetrics(state) {
      const b = computeBayes(state);
      return [
        { label: '单次阳性后验 P(H|E)', value: K.formatNum(b.posterior * 100, 1) + '%' },
        { label: state.params.rounds + ' 轮累积后验 P(H|Eⁿ)', value: K.formatNum(b.seqPost * 100, 1) + '%' },
        { label: '似然比 Λ (证据强度)', value: K.formatNum(b.likelihoodRatio, 1) + 'x' },
        { label: '信息增益 D_KL', value: K.formatNum(b.klBits, 2) + ' bits' }
      ];
    },

    render(state, canvasInfo, interact) {
      const { ctx, width, height, palette } = canvasInfo;
      const panes = P.splitDualSpace(ctx, width, height, palette, {
        ratio: 0.5,
        leftTitle: '二维联合概率面积 1×1（直接拖拽竖线先验与左右高度）',
        rightTitle: '条件重归一化比例条 & 多轮贝叶斯信念演化',
        leftColor: palette.cyan,
        rightColor: palette.emerald
      });

      const b = computeBayes(state);
      const padL = panes.leftRect;
      const sqSize = Math.min(padL.w - 36, padL.h - 36);
      const sqRect = {
        x: padL.x + (padL.w - sqSize) * 0.5 + 8,
        y: padL.y + (padL.h - sqSize) * 0.5 - 2,
        w: sqSize,
        h: sqSize
      };
      const vpSq = P.createViewport(sqRect, { xMin: 0, xMax: 1, yMin: 0, yMax: 1 });

      // Draw 4 probability quadrants inside unit square
      const p00 = vpSq.toScreen(0, 0);
      const p11 = vpSq.toScreen(1, 1);
      const pPrior = vpSq.toScreen(b.effPrior, 0);
      const pSens = vpSq.toScreen(0, b.effSens);
      const pFpr = vpSq.toScreen(1, b.effFpr);

      ctx.save();
      // Background non-evidence region (faint)
      ctx.fillStyle = palette.isLight ? 'rgba(148, 163, 184, 0.16)' : 'rgba(30, 41, 59, 0.72)';
      ctx.fillRect(p00[0], p11[1], p11[0] - p00[0], p00[1] - p11[1]);

      // True Positive Area (Left bottom: width = effPrior, height = effSens)
      ctx.fillStyle = P.withAlpha(palette.cyan, state.hoveredToken === 'like' || state.hoveredToken === 'prior' ? 0.85 : 0.65);
      ctx.fillRect(p00[0], pSens[1], pPrior[0] - p00[0], p00[1] - pSens[1]);

      // False Positive Area (Right bottom: width = 1 - effPrior, height = effFpr)
      ctx.fillStyle = P.withAlpha(palette.rose, state.hoveredToken === 'noise' ? 0.88 : 0.65);
      ctx.fillRect(pPrior[0], pFpr[1], p11[0] - pPrior[0], p00[1] - pFpr[1]);

      // Unit square border & Prior vertical divider
      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(p00[0], p11[1], p11[0] - p00[0], p00[1] - p11[1]);

      ctx.strokeStyle = palette.cyan;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(pPrior[0], p11[1]);
      ctx.lineTo(pPrior[0], p00[1]);
      ctx.stroke();

      // Axis captions
      ctx.fillStyle = palette.text;
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('先验 P(H)=' + K.formatNum(b.effPrior * 100, 1) + '%', (p00[0] + p11[0]) / 2, p00[1] + 16);
      ctx.restore();

      const handles = [
        { id: 'priorLine', vp: vpSq, pos: [state.params.prior, 0.5], color: palette.cyan, label: '先验 P(H)' },
        { id: 'sensLine', vp: vpSq, pos: [Math.max(0.04, state.params.prior * 0.5), state.params.sens], color: palette.amber, label: '灵敏度' },
        { id: 'fprLine', vp: vpSq, pos: [0.5 + state.params.prior * 0.5, state.params.fpr], color: palette.rose, label: '误报率' }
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

      // --- RIGHT PANE: Normalized Posterior Bar (top) + Sequential Belief Curve (bottom) ---
      const r = panes.rightRect;
      ctx.save();

      // 1. Normalized Posterior Area Comparison Bar
      const barX = r.x + 12;
      const barY = r.y + 24;
      const barW = r.w - 24;
      const barH = 34;
      const postW = barW * b.posterior;

      ctx.font = '600 12px system-ui, sans-serif';
      ctx.fillStyle = palette.muted;
      ctx.fillText('单次阳性重归一化：真阳性蓝块 ' + K.formatNum(b.tpArea * 100, 2) + '% vs 假阳性红块 ' + K.formatNum(b.fpArea * 100, 2) + '%', barX, barY - 7);

      ctx.fillStyle = P.withAlpha(palette.cyan, 0.8);
      ctx.fillRect(barX, barY, postW, barH);
      ctx.fillStyle = P.withAlpha(palette.rose, 0.78);
      ctx.fillRect(barX + postW, barY, barW - postW, barH);
      ctx.strokeStyle = palette.paneBorder;
      ctx.strokeRect(barX, barY, barW, barH);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 12px system-ui, sans-serif';
      if (postW > 54) {
        ctx.fillText('真 ' + K.formatNum(b.posterior * 100, 1) + '%', barX + 8, barY + 21);
      }
      if (barW - postW > 64) {
        ctx.fillText('假阳性 ' + K.formatNum((1 - b.posterior) * 100, 1) + '%', barX + postW + 8, barY + 21);
      }
      ctx.restore();

      // 2. Multi-round Bayesian trajectory & Entropy drop chart
      const chartRect = {
        x: r.x + 10,
        y: barY + barH + 26,
        w: r.w - 20,
        h: Math.max(90, r.h - (barH + 62))
      };
      const maxRound = Math.max(5, state.params.rounds);
      const vpSeq = P.createViewport(chartRect, { xMin: 0, xMax: maxRound, yMin: 0, yMax: 1.05 });
      P.drawAxes(ctx, vpSeq, palette, { stepX: 1, stepY: 0.25, xLabel: '独立阳性证据轮数 n', yLabel: '信念度 / 香农熵' });

      // Compute full 5-round projection curve
      const projPts = [];
      const entPts = [];
      let curP = b.effPrior;
      for (let k = 0; k <= maxRound; k++) {
        projPts.push([k, curP]);
        entPts.push([k, K.prob.binaryEntropy(curP)]);
        const num = curP * b.effSens;
        const den = num + (1 - curP) * b.effFpr;
        curP = den > 1e-12 ? num / den : curP;
      }

      P.drawFilledCurve(ctx, vpSeq, projPts, 0, palette.emerald, 0.14);
      P.drawPolyline(ctx, vpSeq, projPts, palette.emerald, 2.6, false, true);
      P.drawPolyline(ctx, vpSeq, entPts, palette.amber, 1.8, true, false);

      // Highlight current selected round n
      const selR = Math.round(state.params.rounds);
      const selScreen = vpSeq.toScreen(selR, projPts[selR][1]);
      ctx.save();
      ctx.fillStyle = palette.emerald;
      ctx.beginPath();
      ctx.arc(selScreen[0], selScreen[1], 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      P.drawBadge(
        ctx,
        chartRect.x + 6,
        chartRect.y + 6,
        '绿实线：后验信念 P(H|Eⁿ)   黄虚线：不确定性香农熵 H (bits)',
        palette.emerald,
        palette
      );

      return { handles };
    }
  });
})();
