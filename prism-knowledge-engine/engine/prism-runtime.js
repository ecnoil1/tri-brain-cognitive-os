/**
 * PRISM Interactive Pedagogical Stage Runtime (v1.0)
 * Drives the 5-Act Epistemic Grammar, Formula-Visual Hover/Click Binding,
 * Equation Term Mixer (Solo/Mute/Weight), Direct Canvas Manipulation,
 * Micro-Challenge Evaluator, Fractal Drill-Down, and UI-to-AI State Telemetry.
 */
(function () {
  window.PRISM = window.PRISM || {};
  window.PRISM.Atoms = window.PRISM.Atoms || [];
  window.PRISM.AtomMap = window.PRISM.AtomMap || {};

  window.PRISM.registerAtom = function (atom) {
    if (!atom || !atom.id) return;
    if (!window.PRISM.AtomMap[atom.id]) {
      window.PRISM.Atoms.push(atom);
    } else {
      const idx = window.PRISM.Atoms.findIndex(function (a) { return a.id === atom.id; });
      if (idx >= 0) window.PRISM.Atoms[idx] = atom;
    }
    window.PRISM.AtomMap[atom.id] = atom;
  };

  class PrismRuntime {
    constructor(domRefs) {
      this.dom = domRefs;
      this.currentAtom = null;
      this.actIndex = 0;
      this.paused = false;
      this.hoveredToken = null;
      this.soloTermKey = null;
      this.activeHandleId = null;
      this.hoveredHandleId = null;
      this.challengeSolved = false;
      this.telemetryLog = [];
      this.lastFrameTime = performance.now();
      this.lastLayoutHandles = [];

      this.state = {
        time: 0,
        actIndex: 0,
        params: {},
        targetParams: {},
        terms: {},
        custom: {},
        hoveredToken: null,
        getTermWeight: this.getTermWeight.bind(this)
      };

      this._bindCanvasEvents();
      this._startLoop();
    }

    logEvent(action) {
      const stamp = new Date().toLocaleTimeString('zh-CN', { hour12: false });
      this.telemetryLog.push('[' + stamp + '] ' + action);
      if (this.telemetryLog.length > 8) this.telemetryLog.shift();
    }

    getTermWeight(key) {
      const t = this.state.terms[key];
      if (!t) return 1.0;
      if (this.soloTermKey) {
        return this.soloTermKey === key ? t.weight : 0.0;
      }
      return t.enabled ? t.weight : 0.0;
    }

    loadAtom(atomId, targetActIdx) {
      const atom = window.PRISM.AtomMap[atomId] || window.PRISM.Atoms[0];
      if (!atom) return;

      this.currentAtom = atom;
      this.actIndex = targetActIdx || 0;
      this.soloTermKey = null;
      this.hoveredToken = null;
      this.challengeSolved = false;
      this.telemetryLog = [];

      // Initialize parameters
      this.state.time = 0;
      this.state.params = {};
      this.state.targetParams = {};
      (atom.params || []).forEach((p) => {
        this.state.params[p.key] = p.value;
        this.state.targetParams[p.key] = p.value;
      });

      // Initialize term mixer channels
      this.state.terms = {};
      (atom.termMixer || []).forEach((tm) => {
        this.state.terms[tm.key] = {
          enabled: tm.enabled !== false,
          weight: tm.weight !== undefined ? tm.weight : 1.0
        };
      });

      this.state.custom = {};
      if (typeof atom.init === 'function') {
        atom.init(this.state);
      }

      this.goToAct(this.actIndex, true);
      this._renderSidebarCatalog();
      this._renderHeader();
      this._renderFormulaBar();
      this._renderMixer();
      this._renderParamSliders();
      this._renderChallengeCard();
      this._renderIsomorphisms();
      this.logEvent('载入认知原子：「' + atom.title + '」');
    }

    goToAct(index, immediate) {
      const atom = this.currentAtom;
      if (!atom || !atom.acts || !atom.acts.length) return;
      const clamped = Math.max(0, Math.min(atom.acts.length - 1, index));
      this.actIndex = clamped;
      this.state.actIndex = clamped;
      const act = atom.acts[clamped];

      if (act.preset) {
        if (act.preset.solo !== undefined) {
          this.soloTermKey = act.preset.solo;
        } else {
          this.soloTermKey = null;
        }
        if (act.preset.terms) {
          Object.keys(act.preset.terms).forEach((k) => {
            if (this.state.terms[k]) {
              this.state.terms[k].enabled = !!act.preset.terms[k];
            }
          });
        }
        if (act.preset.params) {
          Object.keys(act.preset.params).forEach((k) => {
            this.state.targetParams[k] = act.preset.params[k];
            if (immediate) this.state.params[k] = act.preset.params[k];
          });
        }
        if (typeof act.onEnter === 'function') {
          act.onEnter(this.state);
        }
      }

      this._renderActCard();
      this._renderFormulaBar();
      this._renderMixer();
      this._syncParamSlidersUI();
      this.logEvent('切换至第 ' + (clamped + 1) + ' 幕：' + act.title);
    }

    resetCurrentAtom() {
      if (!this.currentAtom) return;
      this.loadAtom(this.currentAtom.id, this.actIndex);
    }

    toggleTerm(key) {
      const t = this.state.terms[key];
      if (!t) return;
      if (this.soloTermKey === key) {
        this.soloTermKey = null;
      }
      t.enabled = !t.enabled;
      if (this.currentAtom && typeof this.currentAtom.onTermChange === 'function') {
        this.currentAtom.onTermChange(this.state, key);
      }
      this._renderMixer();
      this._renderFormulaBar();
      this.logEvent((t.enabled ? '开启' : '静音') + '方程/机制项 [' + key + ']');
    }

    toggleSolo(key) {
      this.soloTermKey = this.soloTermKey === key ? null : key;
      if (this.soloTermKey && this.state.terms[key]) {
        this.state.terms[key].enabled = true;
      }
      if (this.currentAtom && typeof this.currentAtom.onTermChange === 'function') {
        this.currentAtom.onTermChange(this.state, key);
      }
      this._renderMixer();
      this._renderFormulaBar();
      this.logEvent(this.soloTermKey ? '独奏 (SOLO) 项 [' + key + ']' : '解除独奏恢复全方程');
    }

    exportTelemetryPrompt() {
      const atom = this.currentAtom;
      if (!atom) return '';
      const act = atom.acts[this.actIndex];
      const metrics = typeof atom.getMetrics === 'function' ? atom.getMetrics(this.state) : [];
      const paramLines = (atom.params || []).map((p) => {
        return '  - ' + p.label + ' (' + p.key + ') = ' + window.PRISM.Kernel.formatNum(this.state.params[p.key], 3) + (p.unit ? ' ' + p.unit : '');
      }).join('\n');
      const termLines = (atom.termMixer || []).map((tm) => {
        const eff = this.getTermWeight(tm.key);
        return '  - ' + tm.label + ': 有效权重=' + eff.toFixed(2) + (this.soloTermKey === tm.key ? ' [SOLO独奏中]' : eff === 0 ? ' [MUTE已静音]' : ' [激活]');
      }).join('\n');
      const metricLines = metrics.map((m) => '  - ' + m.label + ': ' + m.value).join('\n');

      return [
        '【PRISM 可视化实验台 · 实时状态遥测快照】',
        '当前认知原子：' + atom.title + ' (' + atom.id + ')',
        '当前所处幕次：第 ' + (this.actIndex + 1) + ' 幕 — ' + (act ? act.title : ''),
        '微挑战状态：' + (this.challengeSolved ? '已完成达成' : '探索进行中'),
        '方程/机制混音台状态：\n' + (termLines || '  (无分项开关)'),
        '画布实时参数：\n' + (paramLines || '  (默认)'),
        '确定性内核实时读数：\n' + (metricLines || '  (默认)'),
        '最近交互轨迹：\n  ' + (this.telemetryLog.slice(-4).join('\n  ') || '刚载入'),
        '',
        '我的追问是：（请基于我上方实验台当前的真实参数与混音台状态，结合可视化直觉为我深入解答）'
      ].join('\n');
    }

    // =======================================================================
    // UI RENDERERS
    // =======================================================================
    _renderSidebarCatalog() {
      const container = this.dom.atomList;
      if (!container) return;
      container.innerHTML = '';

      window.PRISM.Atoms.forEach((atom) => {
        const active = this.currentAtom && this.currentAtom.id === atom.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'prism-atom-item' + (active ? ' active' : '');
        btn.innerHTML =
          '<div class="prism-atom-domain">' + (atom.domainLabel || atom.domain) + '</div>' +
          '<div class="prism-atom-title">' + atom.title + '</div>' +
          '<div class="prism-atom-sub">' + (atom.subtitle || '') + '</div>';
        btn.addEventListener('click', () => {
          this.loadAtom(atom.id, 0);
          if (window.innerWidth < 900 && this.dom.sidebar) {
            this.dom.sidebar.classList.remove('open');
          }
        });
        container.appendChild(btn);
      });
    }

    _renderHeader() {
      const atom = this.currentAtom;
      if (!atom) return;
      if (this.dom.title) this.dom.title.textContent = atom.title;
      if (this.dom.subtitle) this.dom.subtitle.textContent = atom.subtitle || '';
      if (this.dom.domainBadge) this.dom.domainBadge.textContent = atom.domainLabel || atom.domain;
      if (this.dom.essenceText) this.dom.essenceText.textContent = atom.essence || '';
    }

    _renderFormulaBar() {
      const bar = this.dom.formulaBar;
      const descBox = this.dom.formulaDesc;
      const atom = this.currentAtom;
      if (!bar || !atom) return;

      bar.innerHTML = '';
      const act = atom.acts && atom.acts[this.actIndex];
      const actHighlights = (act && act.highlightTokens) || [];

      (atom.formula || []).forEach((tok) => {
        if (tok.op) {
          const span = document.createElement('span');
          span.className = 'prism-formula-op';
          span.textContent = tok.op;
          bar.appendChild(span);
          return;
        }

        const isTermMuted = tok.termKey && this.getTermWeight(tok.termKey) === 0;
        const isActHighlighted = actHighlights.indexOf(tok.id) >= 0;

        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className =
          'prism-formula-token' +
          (isTermMuted ? ' muted' : '') +
          (isActHighlighted ? ' highlighted' : '');
        chip.style.setProperty('--tok-color', tok.color || '#38bdf8');

        chip.innerHTML =
          '<span class="tok-math">' + tok.latex + '</span>' +
          '<span class="tok-label">' + (isTermMuted ? '已静音' : tok.label) + '</span>';

        chip.addEventListener('mouseenter', () => {
          this.hoveredToken = tok.id;
          this.state.hoveredToken = tok.id;
          if (descBox) {
            descBox.innerHTML =
              '<strong style="color:' + (tok.color || '#38bdf8') + '">[' + tok.label + ']</strong> ' +
              (tok.desc || '') +
              (tok.termKey ? ' <em>（点击可直接开关此项）</em>' : '');
          }
        });

        chip.addEventListener('mouseleave', () => {
          this.hoveredToken = null;
          this.state.hoveredToken = null;
          this._setDefaultFormulaHint();
        });

        if (tok.termKey) {
          chip.addEventListener('click', () => this.toggleTerm(tok.termKey));
        }

        bar.appendChild(chip);
      });

      this._setDefaultFormulaHint();
    }

    _setDefaultFormulaHint() {
      if (!this.dom.formulaDesc) return;
      this.dom.formulaDesc.textContent =
        '提示：鼠标悬停上方彩色公式项可高亮画布对应几何/物理效应；点击带开关的项可直接静音证伪。';
    }

    _renderActCard() {
      const atom = this.currentAtom;
      if (!atom || !atom.acts) return;
      const act = atom.acts[this.actIndex];

      if (this.dom.actTabs) {
        this.dom.actTabs.innerHTML = '';
        atom.acts.forEach((a, idx) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'prism-act-tab' + (idx === this.actIndex ? ' active' : '');
          b.textContent = '第' + (idx + 1) + '幕';
          b.title = a.title;
          b.addEventListener('click', () => this.goToAct(idx, false));
          this.dom.actTabs.appendChild(b);
        });
      }

      if (this.dom.actTag) this.dom.actTag.textContent = act.tag || ('第 ' + (this.actIndex + 1) + ' 幕');
      if (this.dom.actTitle) this.dom.actTitle.textContent = act.title || '';
      if (this.dom.actNarrative) this.dom.actNarrative.innerHTML = act.narrative || '';
      if (this.dom.actInsight) this.dom.actInsight.textContent = act.insight || '';
      if (this.dom.prevActBtn) this.dom.prevActBtn.disabled = this.actIndex === 0;
      if (this.dom.nextActBtn) this.dom.nextActBtn.disabled = this.actIndex === atom.acts.length - 1;
    }

    _renderMixer() {
      const box = this.dom.mixerList;
      const atom = this.currentAtom;
      if (!box || !atom) return;
      box.innerHTML = '';

      (atom.termMixer || []).forEach((tm) => {
        const st = this.state.terms[tm.key];
        const eff = this.getTermWeight(tm.key);
        const isSolo = this.soloTermKey === tm.key;
        const isMuted = eff === 0;

        const row = document.createElement('div');
        row.className = 'prism-mixer-row' + (isMuted ? ' is-muted' : '');

        const left = document.createElement('div');
        left.className = 'prism-mixer-info';
        left.innerHTML =
          '<span class="prism-mixer-dot" style="background:' + tm.color + '"></span>' +
          '<span class="prism-mixer-name">' + tm.label + '</span>';

        const ctrls = document.createElement('div');
        ctrls.className = 'prism-mixer-btns';

        const muteBtn = document.createElement('button');
        muteBtn.type = 'button';
        muteBtn.className = 'prism-mini-btn' + (!isMuted ? ' on' : '');
        muteBtn.textContent = isMuted ? 'MUTE' : 'ON';
        muteBtn.addEventListener('click', () => this.toggleTerm(tm.key));

        const soloBtn = document.createElement('button');
        soloBtn.type = 'button';
        soloBtn.className = 'prism-mini-btn solo' + (isSolo ? ' active' : '');
        soloBtn.textContent = 'SOLO';
        soloBtn.addEventListener('click', () => this.toggleSolo(tm.key));

        ctrls.appendChild(muteBtn);
        ctrls.appendChild(soloBtn);
        row.appendChild(left);
        row.appendChild(ctrls);
        box.appendChild(row);
      });
    }

    _renderParamSliders() {
      const box = this.dom.paramList;
      const atom = this.currentAtom;
      if (!box || !atom) return;
      box.innerHTML = '';
      this._sliderRefs = {};

      (atom.params || []).forEach((p) => {
        const wrap = document.createElement('div');
        wrap.className = 'prism-param-row';

        const head = document.createElement('div');
        head.className = 'prism-param-head';
        const nameEl = document.createElement('span');
        nameEl.textContent = p.label;
        const valEl = document.createElement('span');
        valEl.className = 'prism-param-val';
        valEl.textContent =
          window.PRISM.Kernel.formatNum(this.state.params[p.key], p.digits !== undefined ? p.digits : 2) +
          (p.unit ? ' ' + p.unit : '');
        head.appendChild(nameEl);
        head.appendChild(valEl);

        const input = document.createElement('input');
        input.type = 'range';
        input.min = p.min;
        input.max = p.max;
        input.step = p.step;
        input.value = this.state.params[p.key];
        input.className = 'prism-slider';

        input.addEventListener('input', () => {
          const num = parseFloat(input.value);
          this.state.params[p.key] = num;
          this.state.targetParams[p.key] = num;
          valEl.textContent =
            window.PRISM.Kernel.formatNum(num, p.digits !== undefined ? p.digits : 2) +
            (p.unit ? ' ' + p.unit : '');
          if (typeof atom.onParamChange === 'function') {
            atom.onParamChange(this.state, p.key, num);
          }
        });

        input.addEventListener('change', () => {
          this.logEvent('调节参数 ' + p.label + ' = ' + input.value);
        });

        wrap.appendChild(head);
        wrap.appendChild(input);
        box.appendChild(wrap);
        this._sliderRefs[p.key] = { input, valEl, spec: p };
      });
    }

    _syncParamSlidersUI() {
      if (!this._sliderRefs) return;
      Object.keys(this._sliderRefs).forEach((k) => {
        const ref = this._sliderRefs[k];
        const v = this.state.params[k];
        if (document.activeElement !== ref.input) {
          ref.input.value = v;
        }
        ref.valEl.textContent =
          window.PRISM.Kernel.formatNum(v, ref.spec.digits !== undefined ? ref.spec.digits : 2) +
          (ref.spec.unit ? ' ' + ref.spec.unit : '');
      });
    }

    _renderChallengeCard() {
      const atom = this.currentAtom;
      if (!atom || !atom.challenge || !this.dom.challengeBox) return;
      this.dom.challengeTitle.textContent = atom.challenge.title;
      this.dom.challengePrompt.textContent = atom.challenge.prompt;
      this.dom.challengeStatus.textContent = '待完成：直接在画布拖拽或调节混音台达成目标';
      this.dom.challengeBox.classList.remove('solved');
    }

    _renderIsomorphisms() {
      const atom = this.currentAtom;
      if (!atom) return;

      if (this.dom.prereqList) {
        this.dom.prereqList.innerHTML = '';
        const prereqs = atom.prerequisites || [];
        if (!prereqs.length) {
          const tag = document.createElement('span');
          tag.className = 'prism-prereq-empty';
          tag.textContent = '零前置门槛 · 基础认知起点';
          this.dom.prereqList.appendChild(tag);
        } else {
          prereqs.forEach((pr) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'prism-prereq-chip';
            btn.textContent = '↳ 下钻：' + pr.label;
            btn.addEventListener('click', () => {
              if (window.PRISM.AtomMap[pr.id]) {
                this.loadAtom(pr.id, 0);
              }
            });
            this.dom.prereqList.appendChild(btn);
          });
        }
      }

      if (this.dom.isoGrid) {
        this.dom.isoGrid.innerHTML = '';
        (atom.isomorphisms || []).forEach((iso) => {
          const card = document.createElement('div');
          card.className = 'prism-iso-card';
          card.innerHTML =
            '<div class="prism-iso-domain">' + iso.domain + '</div>' +
            '<div class="prism-iso-topic">' + iso.topic + '</div>' +
            '<div class="prism-iso-map">' + iso.mapping + '</div>';
          if (iso.atomId && window.PRISM.AtomMap[iso.atomId]) {
            card.classList.add('clickable');
            card.addEventListener('click', () => this.loadAtom(iso.atomId, 0));
          }
          this.dom.isoGrid.appendChild(card);
        });
      }
    }

    // =======================================================================
    // POINTER DIRECT MANIPULATION & ANIMATION LOOP
    // =======================================================================
    _bindCanvasEvents() {
      const canvas = this.dom.canvas;
      if (!canvas) return;

      const getLocalPos = (e) => {
        const r = canvas.getBoundingClientRect();
        return [e.clientX - r.left, e.clientY - r.top];
      };

      canvas.addEventListener('pointerdown', (e) => {
        const pos = getLocalPos(e);
        const hit = this._hitTestHandle(pos[0], pos[1]);
        if (hit) {
          this.activeHandleId = hit.id;
          canvas.setPointerCapture(e.pointerId);
          canvas.style.cursor = 'grabbing';
          e.preventDefault();
        }
      });

      canvas.addEventListener('pointermove', (e) => {
        const pos = getLocalPos(e);
        if (this.activeHandleId && this.currentAtom && typeof this.currentAtom.onDrag === 'function') {
          const handle = this.lastLayoutHandles.find((h) => h.id === this.activeHandleId);
          if (handle && handle.vp) {
            const w = handle.vp.toWorld(pos[0], pos[1]);
            this.currentAtom.onDrag(this.state, this.activeHandleId, w[0], w[1]);
            this._syncParamSlidersUI();
          }
          return;
        }
        const hit = this._hitTestHandle(pos[0], pos[1]);
        this.hoveredHandleId = hit ? hit.id : null;
        canvas.style.cursor = hit ? 'grab' : 'default';
      });

      const endDrag = () => {
        if (this.activeHandleId) {
          this.logEvent('在画布上直接操纵手柄 [' + this.activeHandleId + ']');
          this.activeHandleId = null;
          canvas.style.cursor = this.hoveredHandleId ? 'grab' : 'default';
        }
      };

      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);
    }

    _hitTestHandle(sx, sy) {
      let best = null;
      let bestDist = 24;
      for (let i = 0; i < this.lastLayoutHandles.length; i++) {
        const h = this.lastLayoutHandles[i];
        if (!h.vp) continue;
        const s = h.vp.toScreen(h.pos[0], h.pos[1]);
        const d = Math.hypot(sx - s[0], sy - s[1]);
        if (d < bestDist) {
          bestDist = d;
          best = h;
        }
      }
      return best;
    }

    _startLoop() {
      const tick = (now) => {
        const rawDt = (now - this.lastFrameTime) / 1000;
        this.lastFrameTime = now;
        const dt = Math.min(0.05, Math.max(0.001, rawDt));

        if (this.currentAtom && this.dom.canvas) {
          // Smooth parameter tweening on Act transitions
          let tweened = false;
          Object.keys(this.state.targetParams).forEach((k) => {
            const cur = this.state.params[k];
            const tgt = this.state.targetParams[k];
            if (Math.abs(tgt - cur) > 1e-4) {
              this.state.params[k] = cur + (tgt - cur) * Math.min(1, dt * 8);
              tweened = true;
            } else {
              this.state.params[k] = tgt;
            }
          });
          if (tweened) this._syncParamSlidersUI();

          if (!this.paused) {
            this.state.time += dt;
            if (typeof this.currentAtom.step === 'function') {
              this.currentAtom.step(this.state, dt);
            }
          }

          const canvasInfo = window.PRISM.Primitives.setupCanvas(this.dom.canvas);
          const renderResult = this.currentAtom.render(this.state, canvasInfo, {
            hoveredHandleId: this.hoveredHandleId,
            activeHandleId: this.activeHandleId
          });

          this.lastLayoutHandles = (renderResult && renderResult.handles) || [];

          // Update live metrics
          if (this.dom.metricsBar && typeof this.currentAtom.getMetrics === 'function') {
            const metrics = this.currentAtom.getMetrics(this.state);
            this._updateMetricsDOM(metrics);
          }

          // Evaluate micro-challenge
          if (this.currentAtom.challenge && typeof this.currentAtom.challenge.check === 'function') {
            const res = this.currentAtom.challenge.check(this.state);
            if (res && this.dom.challengeStatus) {
              if (res.passed && !this.challengeSolved) {
                this.challengeSolved = true;
                this.dom.challengeBox.classList.add('solved');
                this.logEvent('达成微挑战：「' + this.currentAtom.challenge.title + '」');
              }
              this.dom.challengeStatus.textContent = this.challengeSolved
                ? '✓ 已通关！' + this.currentAtom.challenge.successMsg
                : (res.progressText || '探索中...');
            }
          }
        }

        requestAnimationFrame(tick);
      };

      requestAnimationFrame(tick);
    }

    _updateMetricsDOM(metrics) {
      const box = this.dom.metricsBar;
      if (!box) return;
      if (box.children.length !== metrics.length) {
        box.innerHTML = '';
        metrics.forEach(() => {
          const item = document.createElement('div');
          item.className = 'prism-metric-chip';
          item.innerHTML = '<span class="m-label"></span><span class="m-val"></span>';
          box.appendChild(item);
        });
      }
      metrics.forEach((m, i) => {
        const chip = box.children[i];
        chip.children[0].textContent = m.label;
        chip.children[1].textContent = m.value;
        chip.children[1].style.color = m.color || '';
      });
    }
  }

  window.PRISM.Runtime = PrismRuntime;
})();
