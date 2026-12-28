/**
 * PREFRONTAL-NEXUS Interactive Cockpit Engine (v1.0)
 * Renders Exact Calibration Curve Canvas, 6-Axis Bias Radar Canvas,
 * 4-Persona Theory-of-Mind Adversarial Arena, DMN Collision Workbench, & Value Compass.
 */
(function () {
  const DATA = window.NEXUS_DATA || {
    calibration: { bins: [] }, predictions: [], audits: [], hypotheses: [], dmn_candidates: [], compass: { domains: [] }
  };

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function isLight() {
    return document.documentElement.classList.contains('light');
  }

  function setupHiDPI(canvas) {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(260, Math.floor(r.width || 560));
    const h = Math.max(240, Math.floor(r.height || 340));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h, light: isLight() };
  }

  // Client-side exact Brier/ECE recalculator so interactive what-if simulation is 100% live!
  const simOutcomes = {}; // Temporary interactive resolution overrides for open predictions

  function computeLiveCalibration() {
    const preds = DATA.predictions || [];
    let resolved = 0, open = 0, highSurp = 0, sumBs = 0, sumSurp = 0, sumBias = 0;
    const mids = [0.1, 0.3, 0.5, 0.7, 0.9];
    const bins = mids.map((m) => ({ mid: m, count: 0, sumP: 0, sumY: 0 }));

    preds.forEach((pr) => {
      const hasReal = pr.outcome !== null && pr.outcome !== undefined && pr.outcome !== '';
      const hasSim = simOutcomes[pr.id] !== undefined;
      if (!hasReal && !hasSim) { open++; return; }

      const p = Number(pr.probability);
      const y = hasReal ? (Number(pr.outcome) >= 0.5 ? 1 : 0) : simOutcomes[pr.id];
      const bs = (p - y) * (p - y);
      const pObs = Math.max(0.001, Math.min(0.999, y ? p : (1 - p)));
      const surp = -Math.log2(pObs);

      resolved++;
      sumBs += bs;
      sumSurp += surp;
      sumBias += (p - y);
      if (surp >= 2.0) highSurp++;

      const idx = Math.min(4, Math.max(0, Math.floor(p * 5)));
      bins[idx].count++;
      bins[idx].sumP += p;
      bins[idx].sumY += y;
    });

    let ece = 0;
    bins.forEach((b) => {
      if (b.count > 0 && resolved > 0) {
        ece += (b.count / resolved) * Math.abs((b.sumY / b.count) - (b.sumP / b.count));
      }
    });

    const meanBrier = resolved ? sumBs / resolved : 0;
    const meanSurp = resolved ? sumSurp / resolved : 0;
    const bias = resolved ? sumBias / resolved : 0;
    const verdict = !resolved ? '样本不足' : bias > 0.08 ? '偏过度自信' : bias < -0.08 ? '偏保守低估' : '校准良好';

    return { total: preds.length, resolved, open, highSurp, meanBrier, meanSurp, ece, bias, verdict, bins };
  }

  function updateKpis() {
    const cal = computeLiveCalibration();
    document.getElementById('kpiBrier').textContent = cal.meanBrier.toFixed(3);
    document.getElementById('kpiBrierSub').textContent = `ECE=${cal.ece.toFixed(3)} · ${cal.verdict} (0.00最优 / 0.25随机)`;
    document.getElementById('kpiSurp').textContent = cal.meanSurp.toFixed(2) + ' bits';
    document.getElementById('kpiSurpSub').textContent = `已结算 ${cal.resolved} 条 · 高惊奇打脸 ${cal.highSurp} 条 · 开放 ${cal.open} 条`;
    document.getElementById('kpiAudits').textContent = `${(DATA.audits || []).length} 份审计`;
    document.getElementById('kpiAuditsSub').textContent = '四视角心智对抗 + 30天止损红线';
    document.getElementById('kpiDmn').textContent = `${(DATA.hypotheses || []).length} 条假说`;
    const avgDmn = (DATA.hypotheses || []).reduce((a, h) => a + (h.dmn_composite_score || 0), 0) / Math.max(1, (DATA.hypotheses || []).length);
    document.getElementById('kpiDmnSub').textContent = `几何平均质量分 ${avgDmn.toFixed(2)}/10 · 候选池 ${(DATA.dmn_candidates || []).length} 对`;
  }

  // Tab navigation
  const tabs = document.querySelectorAll('.nx-tab');
  const views = document.querySelectorAll('.nx-view');
  tabs.forEach((t) => {
    t.addEventListener('click', () => {
      tabs.forEach((x) => x.classList.remove('active'));
      views.forEach((v) => v.classList.remove('active'));
      t.classList.add('active');
      const v = document.getElementById(t.getAttribute('data-view'));
      if (v) v.classList.add('active');
      redrawAllCanvases();
    });
  });

  document.getElementById('themeBtn').addEventListener('click', () => {
    document.documentElement.classList.toggle('light');
    redrawAllCanvases();
  });

  // =========================================================================
  // TAB 1: CALIBRATION CURVE CANVAS + PREDICTIONS LEDGER
  // =========================================================================
  function drawCalibrationCanvas() {
    const canvas = document.getElementById('calibrationCanvas');
    if (!canvas || !canvas.offsetParent) return;
    const { ctx, w, h, light } = setupHiDPI(canvas);
    const cal = computeLiveCalibration();

    ctx.fillStyle = light ? '#f8fafc' : '#090d1a';
    ctx.fillRect(0, 0, w, h);

    const pad = { l: 52, r: 22, t: 28, b: 42 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const toX = (p) => pad.l + p * pw;
    const toY = (r) => pad.t + ph - r * ph;

    // Shaded Overconfidence (below diagonal) & Underconfidence (above diagonal) zones
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    ctx.lineTo(toX(1), toY(1));
    ctx.lineTo(toX(1), toY(0));
    ctx.closePath();
    ctx.fillStyle = light ? 'rgba(225, 29, 72, 0.06)' : 'rgba(251, 113, 133, 0.08)';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    ctx.lineTo(toX(1), toY(1));
    ctx.lineTo(toX(0), toY(1));
    ctx.closePath();
    ctx.fillStyle = light ? 'rgba(2, 132, 199, 0.05)' : 'rgba(56, 189, 248, 0.07)';
    ctx.fill();

    // Grid & labels
    ctx.strokeStyle = light ? 'rgba(100,116,139,0.2)' : 'rgba(148,163,184,0.14)';
    ctx.fillStyle = light ? '#475569' : '#94a3b8';
    ctx.font = '11.5px system-ui, sans-serif';
    for (let i = 0; i <= 5; i++) {
      const v = i * 0.2;
      ctx.beginPath(); ctx.moveTo(toX(v), toY(0)); ctx.lineTo(toX(v), toY(1)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(toX(0), toY(v)); ctx.lineTo(toX(1), toY(v)); ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillText((v * 100).toFixed(0) + '%', toX(v), toY(0) + 18);
      ctx.textAlign = 'right';
      ctx.fillText((v * 100).toFixed(0) + '%', pad.l - 8, toY(v) + 4);
    }

    // Ideal y = x diagonal
    ctx.save();
    ctx.strokeStyle = light ? '#059669' : '#34d399';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    ctx.lineTo(toX(1), toY(1));
    ctx.stroke();
    ctx.restore();

    // Zone text annotations
    ctx.fillStyle = light ? '#e11d48' : '#fb7185';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('过度自信区 (自以为稳却被打脸)', toX(0.97), toY(0.12));
    ctx.fillStyle = light ? '#0284c7' : '#38bdf8';
    ctx.textAlign = 'left';
    ctx.fillText('保守低估区 (实际命中率高于预期)', toX(0.04), toY(0.88));

    // Plot active calibration curve connecting non-empty bins
    const activeBins = cal.bins.filter((b) => b.count > 0);
    if (activeBins.length > 0) {
      ctx.strokeStyle = light ? '#d97706' : '#fbbf24';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      activeBins.forEach((b, idx) => {
        const px = toX(b.sumP / b.count);
        const py = toY(b.sumY / b.count);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      activeBins.forEach((b) => {
        const avgP = b.sumP / b.count;
        const rate = b.sumY / b.count;
        const sx = toX(avgP), sy = toY(rate);
        const rad = Math.min(13, 6 + b.count * 2);

        ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fillStyle = light ? '#d97706' : '#fbbf24';
        ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8; ctx.stroke();

        ctx.fillStyle = light ? '#0f172a' : '#f8fafc';
        ctx.font = '700 11.5px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`n=${b.count} (${Math.round(rate * 100)}%)`, sx, sy - rad - 6);
      });
    }

    ctx.fillStyle = light ? '#0f172a' : '#e2e8f0';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('主观预测把握概率 p', pad.l + pw / 2, h - 8);
  }

  function renderPredictionsList() {
    const box = document.getElementById('predictionsList');
    box.innerHTML = '';
    (DATA.predictions || []).forEach((pr) => {
      const isOpen = pr.status === 'open';
      const simVal = simOutcomes[pr.id];
      const highSurp = pr.surprise_bits && pr.surprise_bits >= 2.0;

      const card = document.createElement('div');
      card.className = 'nx-item';
      if (highSurp) card.style.borderColor = 'var(--nx-rose)';

      let badgeHtml = isOpen
        ? `<span class="nx-badge" style="background:rgba(56,189,248,0.18);color:var(--nx-cyan)">开放待验 · 截止 ${esc(pr.deadline)}</span>`
        : highSurp
          ? `<span class="nx-badge" style="background:rgba(251,113,133,0.22);color:var(--nx-rose)">高惊奇打脸 ${pr.surprise_bits} bits · 已回流 DPO</span>`
          : `<span class="nx-badge" style="background:rgba(52,211,153,0.18);color:var(--nx-emerald)">已结算 · Brier=${pr.brier_score}</span>`;

      card.innerHTML =
        `<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;align-items:center;">` +
          `<div>${badgeHtml}<span class="nx-badge" style="background:rgba(251,191,36,0.18);color:var(--nx-amber)">把握度 p=${Math.round(pr.probability * 100)}%</span><strong>[${esc(pr.id)}] ${esc(pr.domain)}</strong></div>` +
          (!isOpen ? `<span style="font-size:12px;font-family:monospace;color:${pr.outcome ? 'var(--nx-emerald)' : 'var(--nx-rose)'}">现实结果 = ${pr.outcome ? '成立 (1)' : '证伪 (0)'}</span>` : '') +
        `</div>` +
        `<div style="margin:6px 0;font-size:13.5px;">${esc(pr.claim)}</div>` +
        `<div style="font-size:12px;color:var(--nx-muted);"><strong>证伪红线：</strong>${esc(pr.falsification_signal)}</div>` +
        (pr.post_mortem ? `<div style="margin-top:6px;padding:7px 10px;border-radius:6px;background:var(--nx-card);border-left:3px solid ${highSurp ? 'var(--nx-rose)' : 'var(--nx-emerald)'};font-size:12px;">${esc(pr.post_mortem)}</div>` : '') +
        (isOpen
          ? `<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;">` +
              `<span style="font-size:11.5px;color:var(--nx-muted);">沙盘预演结算对校准曲线的影响：</span>` +
              `<button type="button" class="nx-btn sim-y" style="padding:3px 9px;font-size:11.5px;${simVal === 1 ? 'border-color:var(--nx-emerald);color:var(--nx-emerald)' : ''}">假设成立 (1)</button>` +
              `<button type="button" class="nx-btn sim-n" style="padding:3px 9px;font-size:11.5px;${simVal === 0 ? 'border-color:var(--nx-rose);color:var(--nx-rose)' : ''}">假设打脸 (0)</button>` +
              (simVal !== undefined ? `<button type="button" class="nx-btn sim-clr" style="padding:3px 8px;font-size:11px;">清除预演</button>` : '') +
            `</div>`
          : '');

      if (isOpen) {
        card.querySelector('.sim-y').onclick = () => { simOutcomes[pr.id] = 1; updateKpis(); drawCalibrationCanvas(); renderPredictionsList(); };
        card.querySelector('.sim-n').onclick = () => { simOutcomes[pr.id] = 0; updateKpis(); drawCalibrationCanvas(); renderPredictionsList(); };
        const clr = card.querySelector('.sim-clr');
        if (clr) clr.onclick = () => { delete simOutcomes[pr.id]; updateKpis(); drawCalibrationCanvas(); renderPredictionsList(); };
      }
      box.appendChild(card);
    });
  }

  // =========================================================================
  // TAB 2: ACC BIAS RADAR CANVAS & 4-PERSONA THEORY-OF-MIND ARENA
  // =========================================================================
  let currentAuditIdx = 0;
  let currentPersonaKey = 'steelman_skeptic';

  function drawBiasRadar() {
    const canvas = document.getElementById('biasRadarCanvas');
    if (!canvas || !canvas.offsetParent) return;
    const audit = (DATA.audits || [])[currentAuditIdx];
    if (!audit || !audit.bias_fingerprint) return;
    const { ctx, w, h, light } = setupHiDPI(canvas);

    ctx.fillStyle = light ? '#f8fafc' : '#090d1a';
    ctx.fillRect(0, 0, w, h);

    const axes = [
      ['builder_illusion', '建构工具陷阱'],
      ['overconfidence', '过度自信'],
      ['scope_creep', '范围膨胀'],
      ['fluency_illusion', '流畅性幻觉'],
      ['sunk_cost', '沉没成本'],
      ['echo_chamber', '单人回音室']
    ];
    const cx = w / 2, cy = h / 2 + 4, maxR = Math.min(w, h) * 0.34;

    // Concentric hexagon rings
    for (let ring = 1; ring <= 4; ring++) {
      const r = (maxR * ring) / 4;
      ctx.beginPath();
      axes.forEach((_, i) => {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / axes.length;
        const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.strokeStyle = light ? 'rgba(100,116,139,0.22)' : 'rgba(148,163,184,0.16)';
      ctx.stroke();
    }

    // Spokes & Labels
    ctx.font = '600 12px system-ui, sans-serif';
    axes.forEach(([k, lbl], i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / axes.length;
      const x = cx + Math.cos(ang) * maxR, y = cy + Math.sin(ang) * maxR;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y);
      ctx.strokeStyle = light ? 'rgba(100,116,139,0.22)' : 'rgba(148,163,184,0.16)';
      ctx.stroke();

      const lx = cx + Math.cos(ang) * (maxR + 24);
      const ly = cy + Math.sin(ang) * (maxR + 18);
      ctx.fillStyle = light ? '#0f172a' : '#e2e8f0';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${lbl} (${audit.bias_fingerprint[k] || 0})`, lx, ly);
    });

    // Bias polygon
    ctx.beginPath();
    axes.forEach(([k], i) => {
      const val = Math.min(100, Math.max(0, Number(audit.bias_fingerprint[k] || 0))) / 100;
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / axes.length;
      const x = cx + Math.cos(ang) * maxR * val;
      const y = cy + Math.sin(ang) * maxR * val;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = light ? 'rgba(225, 29, 72, 0.2)' : 'rgba(251, 113, 133, 0.24)';
    ctx.fill();
    ctx.strokeStyle = light ? '#e11d48' : '#fb7185';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  function renderAuditView() {
    const audits = DATA.audits || [];
    const sel = document.getElementById('auditSelector');
    sel.innerHTML = '';
    audits.forEach((a, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nx-btn' + (i === currentAuditIdx ? ' primary' : '');
      b.textContent = `[${a.id}] ${a.domain}`;
      b.onclick = () => { currentAuditIdx = i; renderAuditView(); drawBiasRadar(); };
      sel.appendChild(b);
    });

    const audit = audits[currentAuditIdx];
    if (!audit) return;

    document.getElementById('auditHeaderBox').innerHTML =
      `<div style="font-size:12px;color:var(--nx-rose);font-weight:700;">风险定级：${esc(audit.overall_risk_level)}</div>` +
      `<div style="font-size:15.5px;font-weight:800;margin:4px 0;">审计对象：${esc(audit.target_decision)}</div>` +
      `<div style="margin-top:8px;padding:9px 12px;border-radius:8px;background:rgba(251,113,133,0.1);border-left:3px solid var(--nx-rose);font-size:12.5px;"><strong>🛑 30 天定量止损红线 (Kill Criteria)：</strong>${esc(audit.kill_criteria_30d)}</div>`;

    // 4-Persona Tabs
    const pKeys = [
      ['steelman_skeptic', '⚔ 最强反方钢人'],
      ['first_principles_physicist', '⚛ 第一性原理物理学家'],
      ['harsh_engineer', '🔧 苛刻工程审稿官'],
      ['future_self_5yr', '⏳ 五年后的自己']
    ];
    const pBar = document.getElementById('personaTabs');
    pBar.innerHTML = '';
    pKeys.forEach(([k, lbl]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nx-persona-btn' + (k === currentPersonaKey ? ' active' : '');
      b.textContent = lbl;
      b.onclick = () => { currentPersonaKey = k; renderAuditView(); };
      pBar.appendChild(b);
    });

    const pObj = (audit.four_perspectives || {})[currentPersonaKey] || {};
    document.getElementById('personaDetailBox').innerHTML =
      `<div style="font-weight:800;color:var(--nx-amber);font-size:14px;">${esc(pObj.role)}</div>` +
      `<p style="font-size:13.5px;margin:7px 0;">${esc(pObj.verdict)}</p>` +
      `<div style="padding:8px 11px;border-radius:7px;background:var(--nx-card);border-left:3px solid var(--nx-amber);font-size:12.5px;"><strong>直击灵魂反问：</strong>${esc(pObj.sharp_question)}</div>`;

    document.getElementById('premortemList').innerHTML =
      `<div style="font-weight:700;font-size:13px;margin-bottom:6px;color:var(--nx-rose);">☠ 事前验尸推演（假设 1 年后项目彻底失败）：</div>` +
      (audit.premortem_failure_modes || []).map((m) => `<div style="font-size:12.5px;margin-bottom:5px;">• ${esc(m)}</div>`).join('') +
      `<div style="font-weight:700;font-size:13px;margin:10px 0 6px;color:var(--nx-cyan);">🧊 隐含脆弱前提清单：</div>` +
      (audit.fragile_assumptions || []).map((m) => `<div style="font-size:12.5px;margin-bottom:4px;color:var(--nx-muted);">• ${esc(m)}</div>`).join('');
  }

  // =========================================================================
  // TAB 3: DMN STRUCTURE-GUIDED SERENDIPITY ENGINE
  // =========================================================================
  let candIdx = 0;

  function renderDmnWorkbench() {
    const cands = DATA.dmn_candidates || [];
    const slot = document.getElementById('dmnCandidateSlot');
    if (cands.length) {
      const c = cands[candIdx % cands.length];
      slot.innerHTML =
        `<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;align-items:center;">` +
          `<span class="nx-badge" style="background:rgba(167,139,250,0.2);color:var(--nx-violet)">词面距离 d = ${c.lexical_distance}（极远跨界）</span>` +
          `<span class="nx-badge" style="background:rgba(56,189,248,0.18);color:var(--nx-cyan)">结构架桥：${esc(c.suggested_bridge)}</span>` +
        `</div>` +
        `<div style="display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;margin:10px 0;">` +
          `<div class="nx-card" style="padding:10px;"><div style="font-size:11px;color:var(--nx-emerald);font-weight:700;">概念 A (${esc(c.concept_a_domain)})</div><div style="font-weight:700;font-size:13px;">${esc(c.concept_a_title)}</div></div>` +
          `<div style="font-size:20px;font-weight:900;color:var(--nx-amber);">⚡</div>` +
          `<div class="nx-card" style="padding:10px;"><div style="font-size:11px;color:var(--nx-cyan);font-weight:700;">概念 B (${esc(c.concept_b_domain)})</div><div style="font-weight:700;font-size:13px;">${esc(c.concept_b_title)}</div></div>` +
        `</div>`;
    }

    const hBox = document.getElementById('hypothesesList');
    hBox.innerHTML = '';
    (DATA.hypotheses || []).forEach((h) => {
      const el = document.createElement('div');
      el.className = 'nx-item';
      el.innerHTML =
        `<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;align-items:center;">` +
          `<div><span class="nx-badge" style="background:rgba(251,191,36,0.2);color:var(--nx-amber)">DMN 几何分 ${h.dmn_composite_score} / 10</span><span class="nx-badge" style="background:rgba(167,139,250,0.18);color:var(--nx-violet)">${esc(h.bridge_archetype)}</span><strong>[${esc(h.id)}]</strong></div>` +
          `<span style="font-size:11.5px;color:var(--nx-muted);font-family:monospace;">新颖 ${h.novelty} × 严谨 ${h.rigor} × 可证伪 ${h.falsifiability}</span>` +
        `</div>` +
        `<div style="font-size:12px;color:var(--nx-cyan);margin:5px 0;">碰撞源：<strong>${esc(h.concept_a)}</strong> ⚡ <strong>${esc(h.concept_b)}</strong></div>` +
        `<div style="font-size:13.5px;font-weight:600;margin:6px 0;">${esc(h.hypothesis)}</div>` +
        `<div style="font-size:12px;color:var(--nx-muted);"><strong>不变量迁移：</strong>${esc(h.invariant_transfer)}</div>` +
        `<div style="margin-top:6px;padding:7px 10px;border-radius:6px;background:var(--nx-card);border-left:3px solid var(--nx-emerald);font-size:12px;"><strong>🔬 可证伪检验实验：</strong>${esc(h.falsification_test)}</div>`;
      hBox.appendChild(el);
    });
  }

  document.getElementById('nextDmnPairBtn').addEventListener('click', () => {
    candIdx++;
    renderDmnWorkbench();
  });

  document.getElementById('copyDmnPromptBtn').addEventListener('click', function () {
    const cands = DATA.dmn_candidates || [];
    const c = cands[candIdx % Math.max(1, cands.length)];
    if (!c) return;
    const prompt = [
      '请激活 PREFRONTAL-NEXUS 的 dmn-serendipity-engine 技能，对以下由确定性距离挖掘器发现的远距离概念对执行结构同构创意碰撞：',
      `- 概念 A：${c.concept_a_title} (${c.concept_a_domain})`,
      `- 概念 B：${c.concept_b_title} (${c.concept_b_domain})`,
      `- 指定 PRISM 结构桥梁：${c.suggested_bridge}`,
      '要求：拒绝空洞词藻比喻！推演出 1 条非显而易见且带具体可证伪检验实验的原创假说，并用几何平均分（新颖 × 严谨 × 可证伪）打分后通过 scripts/nexus-cli.ps1 -Action AddHypothesis 归档入库。'
    ].join('\n');
    if (navigator.clipboard) navigator.clipboard.writeText(prompt);
    const orig = this.textContent;
    this.textContent = '✓ 已复制 DMN 碰撞编译指令！';
    setTimeout(() => { this.textContent = orig; }, 2200);
  });

  // =========================================================================
  // TAB 4: VALUE COMPASS & ATTENTION GATEKEEPER
  // =========================================================================
  function drawCompassCanvas() {
    const canvas = document.getElementById('compassCanvas');
    if (!canvas || !canvas.offsetParent) return;
    const { ctx, w, h, light } = setupHiDPI(canvas);
    const domains = (DATA.compass && DATA.compass.domains) || [];

    ctx.fillStyle = light ? '#f8fafc' : '#090d1a';
    ctx.fillRect(0, 0, w, h);

    const pad = { l: 52, r: 24, t: 28, b: 40 };
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const toX = (v) => pad.l + (v / 10) * pw;
    const toY = (v) => pad.t + ph - (v / 10) * ph;

    // Quadrant guides at 5.0
    ctx.strokeStyle = light ? 'rgba(100,116,139,0.24)' : 'rgba(148,163,184,0.18)';
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(toX(5), toY(0)); ctx.lineTo(toX(5), toY(10)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toX(0), toY(5)); ctx.lineTo(toX(10), toY(5)); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = light ? '#059669' : '#34d399';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('黄金高复利心流区 (重仓投入)', toX(9.8), toY(9.4));
    ctx.fillStyle = light ? '#e11d48' : '#fb7185';
    ctx.textAlign = 'left';
    ctx.fillText('低杠杆消耗区 (严格限流)', toX(0.3), toY(1.0));

    const cols = ['#38bdf8', '#34d399', '#a78bfa', '#fb7185'];
    domains.forEach((d, i) => {
      const sx = toX(d.leverage_score), sy = toY(d.flow_energy);
      const rad = 10 + (d.current_allocation_pct || 10) * 0.45;
      const col = cols[i % cols.length];

      ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fillStyle = col + '44'; ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.stroke();

      ctx.fillStyle = light ? '#0f172a' : '#f8fafc';
      ctx.font = '700 11.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${d.name.slice(0, 12)} (${d.current_allocation_pct}%→${d.target_allocation_pct}%)`, sx, sy - rad - 7);
    });

    ctx.fillStyle = light ? '#475569' : '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText('长期认知复利杠杆分 (0 → 10)', pad.l + pw / 2, h - 10);
  }

  function renderCompassDetails() {
    const c = DATA.compass || {};
    document.getElementById('northStarBox').textContent = c.north_star_mission || '';
    const rBox = document.getElementById('redlinesList');
    rBox.innerHTML = (c.anti_distraction_redlines || [])
      .map((r) => `<div class="nx-item" style="border-left:3px solid var(--nx-rose);font-size:13px;">${esc(r)}</div>`)
      .join('');
  }

  function redrawAllCanvases() {
    drawCalibrationCanvas();
    drawBiasRadar();
    drawCompassCanvas();
  }

  window.addEventListener('resize', redrawAllCanvases);
  updateKpis();
  renderPredictionsList();
  renderAuditView();
  renderDmnWorkbench();
  renderCompassDetails();
  redrawAllCanvases();
})();
