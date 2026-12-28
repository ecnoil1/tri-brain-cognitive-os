/**
 * CORTEX Interactive Memory Constellation, Bi-Temporal Search & Dataset Foundry App (v1.0)
 * Zero external dependencies. Runs offline on file:// via data/cortex-bundle.js.
 */
(function () {
  const DATA = window.CORTEX_DATA || {
    profile: {}, sessions: [], turns: [], episodic: [], semantic: [],
    procedural: [], prism_queue: [], wiki: [], datasets: { sft: [], dpo: [], eval: [], rag: [] }
  };

  // =========================================================================
  // 1. HYBRID CJK-BIGRAM + IDENTIFIER BM25 SEARCH (Browser Mirror of CortexCore.cs)
  // =========================================================================
  function isCjk(code) {
    return (code >= 0x4e00 && code <= 0x9fff) || (code >= 0x3400 && code <= 0x4dbf);
  }

  function tokenize(text) {
    if (!text) return [];
    const s = String(text).toLowerCase();
    const out = [];
    const words = s.match(/[a-z0-9_]+(?:-[a-z0-9_]+)*/g) || [];
    words.forEach((w) => {
      out.push(w);
      if (w.indexOf('-') >= 0) w.split('-').forEach((p) => { if (p.length >= 2) out.push(p); });
    });
    let i = 0;
    while (i < s.length) {
      if (isCjk(s.charCodeAt(i))) {
        const start = i;
        while (i < s.length && isCjk(s.charCodeAt(i))) i++;
        for (let k = start; k < i; k++) {
          out.push(s[k]);
          if (k + 1 < i) out.push(s.slice(k, k + 2));
          if (k + 2 < i) out.push(s.slice(k, k + 3));
        }
      } else {
        i++;
      }
    }
    return out;
  }

  function rankRecords(query, records) {
    const qToks = Array.from(new Set(tokenize(query)));
    if (!qToks.length) {
      return records.map((r) => ({ item: r, score: 1 }));
    }
    return records
      .map((rec) => {
        const hi = [rec.topic, rec.title, (rec.tags || []).join(' ')].join(' ');
        const body = [rec.claim, rec.summary, rec.procedure, rec.supersede_reason].join(' ');
        const hiSet = tokenize(hi);
        const bodySet = tokenize(body);
        let score = 0;
        qToks.forEach((qt) => {
          const mult = qt.length >= 3 ? 2.2 : qt.length === 2 ? 1.5 : 0.35;
          hiSet.forEach((t) => { if (t === qt) score += 2.8 * mult; });
          bodySet.forEach((t) => { if (t === qt) score += 1.0 * mult; });
        });
        return { item: rec, score: Math.round(score * 100) / 100 };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
  }

  function downloadJsonl(filename, rows) {
    const content = rows.map((r) => JSON.stringify(r)).join('\n') + '\n';
    const blob = new Blob([content], { type: 'application/x-jsonlines;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // =========================================================================
  // 2. KPI HEADER & TABS INITIALIZATION
  // =========================================================================
  const semById = {};
  (DATA.semantic || []).forEach((s) => { semById[s.id] = s; });
  const activeSem = (DATA.semantic || []).filter((s) => !s.valid_until);
  const supSem = (DATA.semantic || []).filter((s) => !!s.valid_until);
  const ds = DATA.datasets || { sft: [], dpo: [], eval: [], rag: [] };
  const totalSamples = (ds.sft || []).length + (ds.dpo || []).length + (ds.eval || []).length + (ds.rag || []).length;
  const totalTokens = (DATA.sessions || []).reduce((acc, s) => acc + (s.total_input_tokens || 0) + (s.total_output_tokens || 0), 0);

  document.getElementById('kpiLedgerVal').textContent = `${(DATA.sessions || []).length} 会话 / ${(DATA.turns || []).length} 轮`;
  document.getElementById('kpiLedgerSub').textContent = `累计收割 ${(totalTokens / 1000).toFixed(1)}k Tokens · 不可变溯源`;
  document.getElementById('kpiMemVal').textContent = `${activeSem.length} 现行真值`;
  document.getElementById('kpiMemSub').textContent = `已封存 ${supSem.length} 条旧假设 · ${DATA.episodic.length} 情景 + ${DATA.procedural.length} 铁律`;
  document.getElementById('kpiWikiVal').textContent = `${(DATA.wiki || []).length} 概念节点`;
  document.getElementById('kpiWikiSub').textContent = `联动 ${((DATA.profile && DATA.profile.anchored_mental_models) || []).length} 颗 PRISM 可视化原子`;
  document.getElementById('kpiDsVal').textContent = `${totalSamples} 高纯样本`;
  document.getElementById('kpiDsSub').textContent = `SFT ${ds.sft.length} · DPO ${ds.dpo.length} · 评测 ${ds.eval.length} · RAG ${ds.rag.length}`;

  const tabs = document.querySelectorAll('.cx-tab');
  const views = document.querySelectorAll('.cx-view');
  tabs.forEach((t) => {
    t.addEventListener('click', () => {
      tabs.forEach((x) => x.classList.remove('active'));
      views.forEach((v) => v.classList.remove('active'));
      t.classList.add('active');
      const target = document.getElementById(t.getAttribute('data-view'));
      if (target) target.classList.add('active');
    });
  });

  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    document.documentElement.classList.toggle('light');
  });

  // =========================================================================
  // 3. VIEW 1: FORCE-DIRECTED MEMORY & CONCEPT CONSTELLATION GRAPH
  // =========================================================================
  const canvas = document.getElementById('memoryGraphCanvas');
  const nodes = [];
  const edges = [];
  const nodeMap = {};

  function addNode(id, label, type, payload, radius) {
    if (nodeMap[id]) return nodeMap[id];
    const angle = nodes.length * 2.39996;
    const dist = 45 + Math.sqrt(nodes.length) * 38;
    const n = {
      id, label, type, payload, r: radius || 14,
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      vx: 0, vy: 0
    };
    nodes.push(n);
    nodeMap[id] = n;
    return n;
  }

  function addEdge(src, tgt, kind) {
    if (nodeMap[src] && nodeMap[tgt] && src !== tgt) {
      edges.push({ source: nodeMap[src], target: nodeMap[tgt], kind });
    }
  }

  // Populate graph from real data
  (DATA.sessions || []).forEach((s) => {
    addNode('conv:' + s.conv_id, '会话 ' + s.conv_id.slice(0, 8), 'session', s, 17);
  });
  (DATA.wiki || []).forEach((w) => {
    addNode('wiki:' + w.slug, w.title, 'wiki', w, 16);
  });
  ((DATA.profile && DATA.profile.anchored_mental_models) || []).forEach((a) => {
    addNode('prism:' + a.atom_id, 'PRISM · ' + a.title.slice(0, 10), 'prism', a, 15);
  });
  (DATA.semantic || []).forEach((s) => {
    const isSup = !!s.valid_until;
    addNode(s.id, s.id + ' · ' + s.topic, isSup ? 'superseded' : 'semantic', s, isSup ? 11 : 15);
    if (s.source_conv_id) addEdge('conv:' + s.source_conv_id, s.id, 'provenance');
    if (s.wiki_slug) addEdge(s.id, 'wiki:' + s.wiki_slug, 'concept');
    if (s.prism_atom_id) addEdge(s.id, 'prism:' + s.prism_atom_id, 'prism');
  });
  (DATA.semantic || []).forEach((s) => {
    if (s.superseded_by) addEdge(s.id, s.superseded_by, 'supersede');
  });
  (DATA.wiki || []).forEach((w) => {
    (w.links || []).forEach((lnk) => addEdge('wiki:' + w.slug, 'wiki:' + lnk, 'wikilink'));
    (w.prism_atoms || []).forEach((pa) => addEdge('wiki:' + w.slug, 'prism:' + pa, 'prism'));
  });

  let selectedNode = nodes.find((n) => n.id === 'sem-0009') || nodes[0];
  let hoveredNode = null;
  let draggedNode = null;

  function renderInspector(node) {
    const box = document.getElementById('graphInspector');
    if (!box || !node) return;
    const p = node.payload || {};

    if (node.type === 'semantic' || node.type === 'superseded') {
      const prev = p.supersedes ? semById[p.supersedes] : null;
      const next = p.superseded_by ? semById[p.superseded_by] : null;
      box.innerHTML =
        `<div class="cx-badge" style="background:${node.type === 'semantic' ? 'rgba(52,211,153,0.18);color:var(--cx-emerald)' : 'rgba(251,113,133,0.18);color:var(--cx-rose)'}">${node.type === 'semantic' ? '现行有效语义记忆 (ACTIVE)' : '历史已取代假设 (SUPERSEDED)'}</div>` +
        `<h3 style="margin:8px 0 6px;font-size:16px;">[${escapeHtml(p.id)}] ${escapeHtml(p.topic)}</h3>` +
        `<p style="font-size:13px;margin:0 0 10px;">${escapeHtml(p.claim)}</p>` +
        (prev ? `<div class="cx-lineage-box"><strong>↑ 演进自旧假设 [${escapeHtml(prev.id)}]：</strong><br/><span style="text-decoration:line-through;opacity:0.8;">${escapeHtml(prev.claim)}</span><br/><strong style="color:var(--cx-amber);">推翻动因：</strong>${escapeHtml(p.supersede_reason || '')}</div>` : '') +
        (next ? `<div class="cx-lineage-box"><strong>↓ 已被新真值 [${escapeHtml(next.id)}] 取代：</strong><br/>${escapeHtml(next.claim)}</div>` : '') +
        `<div style="margin-top:10px;font-size:12px;color:var(--cx-muted);">生效时间：${escapeHtml(p.valid_from || '')}<br/>溯源会话：<code>conversation://${escapeHtml(p.source_conv_id || '')}</code></div>`;
    } else if (node.type === 'wiki') {
      box.innerHTML =
        `<div class="cx-badge" style="background:rgba(167,139,250,0.2);color:var(--cx-violet)">活体概念卡片 (Living Wiki)</div>` +
        `<h3 style="margin:8px 0 6px;font-size:16px;">[[${escapeHtml(p.slug)}]] ${escapeHtml(p.title)}</h3>` +
        `<pre style="white-space:pre-wrap;font-family:inherit;font-size:12.5px;color:var(--cx-muted);max-height:280px;overflow-y:auto;">${escapeHtml(p.markdown)}</pre>`;
    } else if (node.type === 'prism') {
      box.innerHTML =
        `<div class="cx-badge" style="background:rgba(251,191,36,0.2);color:var(--cx-amber)">PRISM 万物棱镜可视化原子</div>` +
        `<h3 style="margin:8px 0 6px;font-size:16px;">${escapeHtml(p.title)}</h3>` +
        `<p style="font-size:13px;color:var(--cx-muted);">结构原型：${escapeHtml(p.archetype)} · ID: <code>${escapeHtml(p.atom_id)}</code></p>` +
        `<a class="cx-btn prism-link" href="../prism-knowledge-engine/index.html" target="_blank">↗ 前往 PRISM 实验台交互操纵此模型</a>`;
    } else {
      box.innerHTML =
        `<div class="cx-badge" style="background:rgba(56,189,248,0.2);color:var(--cx-cyan)">不可变对话源 (Session Ledger)</div>` +
        `<h3 style="margin:8px 0 6px;font-size:15px;">${escapeHtml(p.title)}</h3>` +
        `<p style="font-size:12.5px;color:var(--cx-muted);">会话 ID：<code>${escapeHtml(p.conv_id)}</code><br/>轮次：${p.user_turn_count} 轮（${p.total_steps} 步）<br/>模型：${escapeHtml((p.models_used || []).join(', '))}</p>`;
    }
  }

  renderInspector(selectedNode);

  function nodeColor(type, isLight) {
    if (type === 'semantic') return isLight ? '#059669' : '#34d399';
    if (type === 'superseded') return isLight ? '#e11d48' : '#fb7185';
    if (type === 'wiki') return isLight ? '#7c3aed' : '#a78bfa';
    if (type === 'prism') return isLight ? '#d97706' : '#fbbf24';
    return isLight ? '#0284c7' : '#38bdf8';
  }

  function stepPhysics() {
    // Repulsion
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 1) { dx = 0.5; dy = 0.5; d2 = 1; }
        const d = Math.sqrt(d2);
        const f = 2600 / d2;
        const fx = (dx / d) * f, fy = (dy / d) * f;
        a.vx -= fx; a.vy -= fy;
        b.vx += fx; b.vy += fy;
      }
    }
    // Spring attraction
    edges.forEach((e) => {
      const dx = e.target.x - e.source.x, dy = e.target.y - e.source.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const ideal = e.kind === 'supersede' ? 78 : 115;
      const f = (d - ideal) * 0.025;
      const fx = (dx / d) * f, fy = (dy / d) * f;
      e.source.vx += fx; e.source.vy += fy;
      e.target.vx -= fx; e.target.vy -= fy;
    });
    // Center gravity & damping
    nodes.forEach((n) => {
      if (n === draggedNode) { n.vx = 0; n.vy = 0; return; }
      n.vx = (n.vx - n.x * 0.008) * 0.84;
      n.vy = (n.vy - n.y * 0.008) * 0.84;
      n.x += n.vx;
      n.y += n.vy;
    });
  }

  function drawGraph() {
    if (!canvas || !canvas.offsetParent) {
      requestAnimationFrame(drawGraph);
      return;
    }
    stepPhysics();

    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width)), h = Math.max(300, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const isLight = document.documentElement.classList.contains('light');
    ctx.fillStyle = isLight ? '#f8fafc' : '#080d1a';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2, cy = h / 2;

    // Edges
    edges.forEach((e) => {
      const x1 = cx + e.source.x, y1 = cy + e.source.y;
      const x2 = cx + e.target.x, y2 = cy + e.target.y;
      const isFocus = selectedNode && (e.source === selectedNode || e.target === selectedNode);
      ctx.save();
      if (e.kind === 'supersede') {
        ctx.strokeStyle = isLight ? '#e11d48' : '#fb7185';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 3]);
      } else {
        ctx.strokeStyle = isFocus
          ? (isLight ? 'rgba(2,132,199,0.75)' : 'rgba(56,189,248,0.75)')
          : (isLight ? 'rgba(100,116,139,0.22)' : 'rgba(148,163,184,0.2)');
        ctx.lineWidth = isFocus ? 2 : 1.1;
      }
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    });

    // Nodes
    nodes.forEach((n) => {
      const sx = cx + n.x, sy = cy + n.y;
      const col = nodeColor(n.type, isLight);
      const isSel = n === selectedNode || n === hoveredNode;
      ctx.save();
      if (isSel) {
        ctx.beginPath();
        ctx.arc(sx, sy, n.r + 6, 0, Math.PI * 2);
        ctx.fillStyle = isLight ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.12)';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(sx, sy, n.r, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.globalAlpha = n.type === 'superseded' ? 0.5 : 0.9;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = isSel ? 2.5 : 1.3;
      ctx.strokeStyle = '#ffffff';
      if (n.type === 'superseded') ctx.setLineDash([3, 2]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = isLight ? '#0f172a' : '#e2e8f0';
      ctx.font = (isSel ? '700 ' : '600 ') + '11.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(n.label, sx, sy + n.r + 14);
      ctx.restore();
    });

    requestAnimationFrame(drawGraph);
  }

  function hitNode(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const lx = clientX - r.left - r.width / 2;
    const ly = clientY - r.top - r.height / 2;
    for (let i = nodes.length - 1; i >= 0; i--) {
      if (Math.hypot(lx - nodes[i].x, ly - nodes[i].y) <= nodes[i].r + 7) return nodes[i];
    }
    return null;
  }

  canvas.addEventListener('pointerdown', (e) => {
    const hit = hitNode(e.clientX, e.clientY);
    if (hit) {
      draggedNode = hit;
      selectedNode = hit;
      renderInspector(hit);
      canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    if (draggedNode) {
      draggedNode.x = e.clientX - r.left - r.width / 2;
      draggedNode.y = e.clientY - r.top - r.height / 2;
      return;
    }
    hoveredNode = hitNode(e.clientX, e.clientY);
    canvas.style.cursor = hoveredNode ? 'grab' : 'default';
  });
  canvas.addEventListener('pointerup', () => { draggedNode = null; });
  requestAnimationFrame(drawGraph);

  // =========================================================================
  // 4. VIEW 2: BI-TEMPORAL HYBRID MEMORY SEARCH & LINEAGE EXPLORER
  // =========================================================================
  const searchInput = document.getElementById('memSearchInput');
  const showSupCheck = document.getElementById('showSupersededCheck');
  const layerSelect = document.getElementById('layerFilterSelect');
  const memResultsBox = document.getElementById('memResultsList');

  function buildSearchPool() {
    const pool = [];
    const wantLayer = layerSelect.value;
    const includeSup = showSupCheck.checked;

    if (wantLayer === 'all' || wantLayer === 'semantic') {
      (DATA.semantic || []).forEach((s) => {
        if (includeSup || !s.valid_until) pool.push(Object.assign({ _layer: '语义断言' }, s));
      });
    }
    if (wantLayer === 'all' || wantLayer === 'episodic') {
      (DATA.episodic || []).forEach((e) => pool.push(Object.assign({ _layer: '情景里程碑' }, e)));
    }
    if (wantLayer === 'all' || wantLayer === 'procedural') {
      (DATA.procedural || []).forEach((p) => pool.push(Object.assign({ _layer: '程序性铁律' }, p)));
    }
    return pool;
  }

  function renderMemorySearch() {
    const ranked = rankRecords(searchInput.value.trim(), buildSearchPool());
    memResultsBox.innerHTML = '';

    if (!ranked.length) {
      memResultsBox.innerHTML = '<div class="cx-mem-card">未匹配到记忆条目，请尝试更宽泛的关键词或勾选显示历史已演进记录。</div>';
      return;
    }

    ranked.forEach(({ item, score }) => {
      const isSup = !!item.valid_until;
      const prev = item.supersedes ? semById[item.supersedes] : null;
      const card = document.createElement('div');
      card.className = 'cx-mem-card' + (isSup ? ' superseded' : '');
      card.innerHTML =
        `<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">` +
          `<div>` +
            `<span class="cx-badge" style="background:rgba(52,211,153,0.16);color:var(--cx-emerald)">${escapeHtml(item._layer)}</span>` +
            `<span class="cx-badge" style="background:rgba(56,189,248,0.15);color:var(--cx-cyan)">${escapeHtml(item.id)}</span>` +
            (isSup ? `<span class="cx-badge" style="background:rgba(251,113,133,0.2);color:var(--cx-rose)">已被 ${escapeHtml(item.superseded_by)} 取代</span>` : '') +
            `<strong>${escapeHtml(item.topic || item.title)}</strong>` +
          `</div>` +
          `<span style="font-size:11.5px;color:var(--cx-muted);font-family:monospace;">BM25=${score} · ${escapeHtml((item.valid_from || item.timestamp || item.created_at || '').slice(0, 10))}</span>` +
        `</div>` +
        `<div style="margin-top:7px;font-size:13.5px;">${escapeHtml(item.claim || item.summary || item.procedure)}</div>` +
        (prev
          ? `<div class="cx-lineage-box">` +
              `<strong>思想演进溯源（已取代旧假设 ${escapeHtml(prev.id)}）：</strong><span style="text-decoration:line-through;opacity:0.8;">${escapeHtml(prev.claim)}</span>` +
              `<div style="margin-top:3px;color:var(--cx-amber);"><strong>认知升级原因：</strong>${escapeHtml(item.supersede_reason || '')}</div>` +
            `</div>`
          : '');
      memResultsBox.appendChild(card);
    });
  }

  searchInput.addEventListener('input', renderMemorySearch);
  showSupCheck.addEventListener('change', renderMemorySearch);
  layerSelect.addEventListener('change', renderMemorySearch);
  renderMemorySearch();

  document.getElementById('copyMemoryContextBtn').addEventListener('click', function () {
    const topItems = rankRecords(searchInput.value.trim(), buildSearchPool()).slice(0, 5);
    const prompt = [
      '【CORTEX 个人长效记忆皮层 · 现行有效上下文注入】',
      '认知偏好：' + ((DATA.profile.cognitive_style && DATA.profile.cognitive_style.preferred_explanation_mode) || ''),
      '相关现行有效记忆：',
      ...topItems.map((x) => `- [${x.item.id}] (${x.item.topic || x.item.title}): ${x.item.claim || x.item.summary || x.item.procedure}`)
    ].join('\n');
    if (navigator.clipboard) navigator.clipboard.writeText(prompt);
    const orig = this.textContent;
    this.textContent = '✓ 已复制现行记忆上下文！';
    setTimeout(() => { this.textContent = orig; }, 2000);
  });

  // =========================================================================
  // 5. VIEW 3: LIVING CONCEPT WIKI READER
  // =========================================================================
  const wikiNav = document.getElementById('wikiNavList');
  const wikiBody = document.getElementById('wikiArticleBox');

  function openWikiCard(slug) {
    const card = (DATA.wiki || []).find((w) => w.slug === slug) || DATA.wiki[0];
    if (!card) return;
    Array.from(wikiNav.children).forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-slug') === card.slug);
    });

    const formatted = escapeHtml(card.markdown)
      .replace(/^# (.+)$/gm, '<h2 style="margin:0 0 10px;font-size:19px;">$1</h2>')
      .replace(/^## (.+)$/gm, '<h3 style="margin:16px 0 6px;font-size:15px;color:var(--cx-cyan);">$1</h3>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\[\[([a-z0-9\-]+)\]\]/g, '<span class="cx-wikilink" data-jump="$1">[[$1]]</span>')
      .replace(/\n/g, '<br/>');

    const prismChips = (card.prism_atoms || [])
      .map((a) => `<a class="cx-btn prism-link" href="../prism-knowledge-engine/index.html" target="_blank">◈ PRISM 交互原子: ${escapeHtml(a)}</a>`)
      .join(' ');

    wikiBody.innerHTML =
      `<div style="margin-bottom:10px;display:flex;flex-wrap:wrap;gap:6px;">${prismChips}</div>` +
      `<div style="font-size:13.5px;line-height:1.7;">${formatted}</div>`;

    wikiBody.querySelectorAll('.cx-wikilink').forEach((el) => {
      el.addEventListener('click', () => openWikiCard(el.getAttribute('data-jump')));
    });
  }

  (DATA.wiki || []).forEach((w) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cx-wiki-nav-btn';
    btn.setAttribute('data-slug', w.slug);
    btn.innerHTML = `<div style="font-size:11px;color:var(--cx-violet);font-weight:700;">[[${escapeHtml(w.slug)}]]</div><div style="font-size:13.5px;font-weight:700;">${escapeHtml(w.title)}</div>`;
    btn.addEventListener('click', () => openWikiCard(w.slug));
    wikiNav.appendChild(btn);
  });
  openWikiCard((DATA.wiki[0] && DATA.wiki[0].slug) || '');

  // =========================================================================
  // 6. VIEW 4: DATASET FOUNDRY INSPECTOR (SFT / DPO / ACTIVE RECALL / RAG)
  // =========================================================================
  let currentDsTab = 'dpo';
  const dsBox = document.getElementById('datasetListBox');
  const dsButtons = document.querySelectorAll('[data-ds]');

  function renderDatasetView(kind) {
    currentDsTab = kind;
    dsButtons.forEach((b) => b.classList.toggle('primary', b.getAttribute('data-ds') === kind));
    dsBox.innerHTML = '';

    if (kind === 'dpo') {
      (ds.dpo || []).forEach((row) => {
        const el = document.createElement('div');
        el.className = 'cx-mem-card';
        el.innerHTML =
          `<div style="font-size:12px;color:var(--cx-amber);font-weight:700;">[${escapeHtml(row.id)}] 设计铁律：${escapeHtml(row.design_principle)}</div>` +
          `<div style="font-weight:700;margin:4px 0;">Prompt：${escapeHtml(row.prompt)}</div>` +
          `<div class="cx-dpo-pair">` +
            `<div class="cx-dpo-rej"><strong style="color:var(--cx-rose);">✗ Rejected（平庸/易腐方案）：</strong><br/>${escapeHtml(row.rejected)}</div>` +
            `<div class="cx-dpo-cho"><strong style="color:var(--cx-emerald);">✓ Chosen（第一性原理方案）：</strong><br/>${escapeHtml(row.chosen)}</div>` +
          `</div>` +
          `<div style="margin-top:8px;font-size:12px;color:var(--cx-muted);"><strong>纠偏根因剖析 (Critique)：</strong>${escapeHtml(row.critique)}</div>`;
        dsBox.appendChild(el);
      });
    } else if (kind === 'sft') {
      (ds.sft || []).forEach((row) => {
        const uMsg = (row.messages || []).find((m) => m.role === 'user') || {};
        const aMsg = (row.messages || []).find((m) => m.role === 'assistant') || {};
        const el = document.createElement('div');
        el.className = 'cx-mem-card';
        el.innerHTML =
          `<div style="font-size:12px;color:var(--cx-cyan);font-weight:700;">[${escapeHtml(row.id)}] 领域：${escapeHtml(row.domain)} · 质量分 ${row.quality_score}</div>` +
          `<div style="font-weight:700;margin:5px 0;">指令 (User)：${escapeHtml(uMsg.content)}</div>` +
          `<div style="font-size:12px;color:var(--cx-violet);background:var(--cx-card);padding:7px 10px;border-radius:6px;margin-bottom:6px;"><strong>提纯思维链 (Distilled CoT)：</strong>${escapeHtml(row.distilled_cot)}</div>` +
          `<pre style="white-space:pre-wrap;font-family:inherit;font-size:13px;margin:0;">${escapeHtml(aMsg.content)}</pre>`;
        dsBox.appendChild(el);
      });
    } else if (kind === 'eval') {
      (ds.eval || []).forEach((row) => {
        const el = document.createElement('div');
        el.className = 'cx-mem-card';
        el.innerHTML =
          `<div style="font-size:12px;color:var(--cx-amber);font-weight:700;">[${escapeHtml(row.id)}] ${escapeHtml(row.archetype)} · ${escapeHtml(row.concept)}</div>` +
          `<div style="font-weight:700;font-size:14px;margin:6px 0;">反直觉抽考题：${escapeHtml(row.question)}</div>` +
          `<div style="font-size:12px;color:var(--cx-rose);margin-bottom:8px;">⚠ 常见直觉陷阱：${escapeHtml(row.trap_intuition)}</div>` +
          `<button type="button" class="cx-btn primary reveal-btn">👁 揭晓本质不变量答案与 PRISM 实验</button>` +
          `<div class="eval-ans" style="display:none;margin-top:9px;padding:9px 12px;border-radius:7px;background:var(--cx-card);border-left:3px solid var(--cx-emerald);font-size:13px;">` +
            `<strong>本质解答：</strong>${escapeHtml(row.essence_answer)}<br/>` +
            `<span style="font-size:12px;color:var(--cx-cyan);"><strong>动手印证：</strong>${escapeHtml(row.verification_experiment)}</span>` +
          `</div>`;
        const btn = el.querySelector('.reveal-btn');
        const ans = el.querySelector('.eval-ans');
        btn.addEventListener('click', () => {
          ans.style.display = ans.style.display === 'none' ? 'block' : 'none';
        });
        dsBox.appendChild(el);
      });
    } else {
      (ds.rag || []).forEach((row) => {
        const el = document.createElement('div');
        el.className = 'cx-mem-card';
        el.innerHTML =
          `<div style="font-size:12px;color:var(--cx-emerald);font-weight:700;">[${escapeHtml(row.id)}] ${escapeHtml(row.topic_path)}</div>` +
          `<div style="margin:5px 0;font-size:13.5px;">${escapeHtml(row.atomic_proposition)}</div>` +
          `<div style="font-size:11.5px;color:var(--cx-muted);">关键词：${escapeHtml((row.keywords || []).join(' · '))}</div>`;
        dsBox.appendChild(el);
      });
    }
  }

  dsButtons.forEach((b) => {
    b.addEventListener('click', () => renderDatasetView(b.getAttribute('data-ds')));
  });
  renderDatasetView('dpo');

  document.getElementById('exportCurrentDsBtn').addEventListener('click', () => {
    const fileMap = {
      sft: 'sft_golden_reasoning.jsonl',
      dpo: 'dpo_preferences.jsonl',
      eval: 'active_recall_eval.jsonl',
      rag: 'rag_atomic_chunks.jsonl'
    };
    downloadJsonl(fileMap[currentDsTab], ds[currentDsTab] || []);
  });

  // =========================================================================
  // 7. VIEW 5: RAW EPISODIC LEDGER & PRISM INCUBATION QUEUE
  // =========================================================================
  const queueBox = document.getElementById('prismQueueBox');
  (DATA.prism_queue || []).forEach((q) => {
    const el = document.createElement('div');
    el.className = 'cx-mem-card';
    el.innerHTML =
      `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">` +
        `<div><span class="cx-badge" style="background:rgba(251,191,36,0.2);color:var(--cx-amber)">${escapeHtml(q.id)} · ${escapeHtml(q.archetype_hint)}</span><strong>${escapeHtml(q.concept)}</strong></div>` +
        `<button type="button" class="cx-btn prism-link copy-pq">📋 复制 PRISM 编译指令</button>` +
      `</div>` +
      `<div style="font-size:12.5px;color:var(--cx-muted);margin-top:5px;">认知痛点：${escapeHtml(q.pain_point)}</div>`;
    el.querySelector('.copy-pq').addEventListener('click', function () {
      const cmd = `请在 PRISM 万物棱镜工作区编译新认知原子：【${q.concept}】（原型：${q.archetype_hint}），重点攻克痛点：${q.pain_point}，完成后同步回 CORTEX 记忆库。`;
      if (navigator.clipboard) navigator.clipboard.writeText(cmd);
      this.textContent = '✓ 已复制指令';
    });
    queueBox.appendChild(el);
  });

  const turnsBox = document.getElementById('ledgerTurnsBox');
  (DATA.turns || []).forEach((t) => {
    const el = document.createElement('div');
    el.className = 'cx-mem-card';
    const respPreview = (t.assistant_response || '').slice(0, 260) + ((t.assistant_response || '').length > 260 ? ' ...' : '');
    el.innerHTML =
      `<div style="font-size:11.5px;color:var(--cx-cyan);font-family:monospace;">[${escapeHtml(t.turn_id)}] ${escapeHtml(t.timestamp)} · model=${escapeHtml(t.model)} · steps=[${(t.step_span || []).join('..')}]</div>` +
      `<div style="font-weight:700;margin:5px 0;">提问：${escapeHtml(t.user_prompt)}</div>` +
      (t.tools_invoked && t.tools_invoked.length ? `<div style="font-size:11.5px;color:var(--cx-violet);margin-bottom:4px;">调用工具链：${escapeHtml(t.tools_invoked.join(' → '))}</div>` : '') +
      `<div style="font-size:12.5px;color:var(--cx-muted);">${escapeHtml(respPreview)}</div>`;
    turnsBox.appendChild(el);
  });
})();
