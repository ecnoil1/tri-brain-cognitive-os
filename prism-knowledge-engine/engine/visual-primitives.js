/**
 * PRISM Universal Visual Primitives Engine (v1.0)
 * HiDPI Canvas2D renderer with Dual-Space viewports, Marching-Squares contours,
 * Warped coordinate grids, Vector/Field arrows, and Direct-Manipulation handles.
 */
(function () {
  window.PRISM = window.PRISM || {};
  const K = window.PRISM.Kernel;

  function getPalette() {
    const isLight =
      document.documentElement.classList.contains('light') ||
      document.documentElement.getAttribute('data-theme') === 'light';
    if (isLight) {
      return {
        isLight: true,
        bg: '#f8fafc',
        paneBg: '#ffffff',
        paneBorder: '#cbd5e1',
        gridMinor: 'rgba(100, 116, 139, 0.13)',
        gridMajor: 'rgba(71, 85, 105, 0.26)',
        axis: 'rgba(30, 41, 59, 0.65)',
        text: '#0f172a',
        muted: '#475569',
        faint: 'rgba(15, 23, 42, 0.06)',
        cyan: '#0284c7',
        violet: '#7c3aed',
        emerald: '#059669',
        amber: '#d97706',
        rose: '#e11d48',
        orange: '#ea580c',
        teal: '#0d9488'
      };
    }
    return {
      isLight: false,
      bg: '#0b1120',
      paneBg: '#0f172a',
      paneBorder: 'rgba(148, 163, 184, 0.2)',
      gridMinor: 'rgba(148, 163, 184, 0.09)',
      gridMajor: 'rgba(148, 163, 184, 0.2)',
      axis: 'rgba(226, 232, 240, 0.55)',
      text: '#f1f5f9',
      muted: '#94a3b8',
      faint: 'rgba(241, 245, 249, 0.06)',
      cyan: '#38bdf8',
      violet: '#a78bfa',
      emerald: '#34d399',
      amber: '#fbbf24',
      rose: '#fb7185',
      orange: '#fb923c',
      teal: '#2dd4bf'
    };
  }

  function withAlpha(hexOrRgb, alpha) {
    if (!hexOrRgb) return 'rgba(148,163,184,' + alpha + ')';
    if (hexOrRgb.startsWith('rgba')) return hexOrRgb;
    if (hexOrRgb.startsWith('rgb(')) {
      return hexOrRgb.replace('rgb(', 'rgba(').replace(')', ', ' + alpha + ')');
    }
    const hex = hexOrRgb.replace('#', '');
    if (hex.length === 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
    }
    return hexOrRgb;
  }

  function setupCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(280, Math.floor(rect.width || 760));
    const height = Math.max(260, Math.floor(rect.height || 430));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const palette = getPalette();

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, height);

    return { ctx, width, height, dpr, palette };
  }

  function createViewport(rect, worldBounds) {
    const xMin = worldBounds.xMin;
    const xMax = worldBounds.xMax;
    const yMin = worldBounds.yMin;
    const yMax = worldBounds.yMax;
    const spanX = Math.max(1e-9, xMax - xMin);
    const spanY = Math.max(1e-9, yMax - yMin);

    return {
      rect,
      world: worldBounds,
      toScreen(wx, wy) {
        const sx = rect.x + ((wx - xMin) / spanX) * rect.w;
        const sy = rect.y + rect.h - ((wy - yMin) / spanY) * rect.h;
        return [sx, sy];
      },
      toWorld(sx, sy) {
        const wx = xMin + ((sx - rect.x) / Math.max(1, rect.w)) * spanX;
        const wy = yMin + ((rect.y + rect.h - sy) / Math.max(1, rect.h)) * spanY;
        return [wx, wy];
      },
      containsScreen(sx, sy) {
        return sx >= rect.x && sx <= rect.x + rect.w && sy >= rect.y && sy <= rect.y + rect.h;
      },
      clip(ctx, drawFn) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(rect.x, rect.y, rect.w, rect.h);
        ctx.clip();
        drawFn();
        ctx.restore();
      }
    };
  }

  function createSquareViewport(rect, halfExtent, centerX, centerY) {
    const cx = centerX || 0;
    const cy = centerY || 0;
    const aspect = rect.w / Math.max(1, rect.h);
    let hx = halfExtent;
    let hy = halfExtent;
    if (aspect >= 1) {
      hx = halfExtent * aspect;
    } else {
      hy = halfExtent / aspect;
    }
    return createViewport(rect, {
      xMin: cx - hx,
      xMax: cx + hx,
      yMin: cy - hy,
      yMax: cy + hy
    });
  }

  function splitDualSpace(ctx, width, height, palette, opts) {
    const cfg = opts || {};
    const pad = 10;
    const headerH = 28;
    const isStacked = width < 560;
    const ratio = cfg.ratio || 0.5;

    let leftOuter, rightOuter;
    if (isStacked) {
      const h1 = Math.floor((height - pad * 3) * 0.5);
      const h2 = height - pad * 3 - h1;
      leftOuter = { x: pad, y: pad, w: width - pad * 2, h: h1 };
      rightOuter = { x: pad, y: pad * 2 + h1, w: width - pad * 2, h: h2 };
    } else {
      const w1 = Math.floor((width - pad * 3) * ratio);
      const w2 = width - pad * 3 - w1;
      leftOuter = { x: pad, y: pad, w: w1, h: height - pad * 2 };
      rightOuter = { x: pad * 2 + w1, y: pad, w: w2, h: height - pad * 2 };
    }

    function drawPaneFrame(box, title, badgeColor) {
      ctx.save();
      ctx.fillStyle = palette.paneBg;
      ctx.strokeStyle = palette.paneBorder;
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(box.x, box.y, box.w, box.h, 8);
      } else {
        ctx.rect(box.x, box.y, box.w, box.h);
      }
      ctx.fill();
      ctx.stroke();

      // Header strip
      ctx.fillStyle = palette.faint;
      ctx.fillRect(box.x + 1, box.y + 1, box.w - 2, headerH);
      ctx.fillStyle = badgeColor || palette.cyan;
      ctx.beginPath();
      ctx.arc(box.x + 13, box.y + headerH / 2 + 0.5, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.text;
      ctx.font = '600 12px system-ui, -apple-system, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(title || '', box.x + 23, box.y + headerH / 2 + 0.5);
      ctx.restore();

      return {
        x: box.x + 6,
        y: box.y + headerH + 4,
        w: Math.max(40, box.w - 12),
        h: Math.max(40, box.h - headerH - 10)
      };
    }

    const leftInner = drawPaneFrame(leftOuter, cfg.leftTitle || '原空间', cfg.leftColor || palette.cyan);
    const rightInner = drawPaneFrame(rightOuter, cfg.rightTitle || '对偶空间', cfg.rightColor || palette.violet);

    return { leftRect: leftInner, rightRect: rightInner, isStacked };
  }

  function drawSinglePane(ctx, width, height, palette, title, badgeColor) {
    const pad = 10;
    const headerH = 28;
    const box = { x: pad, y: pad, w: width - pad * 2, h: height - pad * 2 };
    ctx.save();
    ctx.fillStyle = palette.paneBg;
    ctx.strokeStyle = palette.paneBorder;
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(box.x, box.y, box.w, box.h, 8);
    else ctx.rect(box.x, box.y, box.w, box.h);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.faint;
    ctx.fillRect(box.x + 1, box.y + 1, box.w - 2, headerH);
    ctx.fillStyle = badgeColor || palette.cyan;
    ctx.beginPath();
    ctx.arc(box.x + 13, box.y + headerH / 2 + 0.5, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(title || '', box.x + 23, box.y + headerH / 2 + 0.5);
    ctx.restore();

    return {
      x: box.x + 8,
      y: box.y + headerH + 6,
      w: Math.max(40, box.w - 16),
      h: Math.max(40, box.h - headerH - 14)
    };
  }

  function drawAxes(ctx, vp, palette, opts) {
    const cfg = opts || {};
    const stepX = cfg.stepX || 1;
    const stepY = cfg.stepY || 1;

    vp.clip(ctx, function () {
      ctx.lineWidth = 1;
      ctx.strokeStyle = palette.gridMinor;

      const startX = Math.ceil(vp.world.xMin / stepX) * stepX;
      for (let x = startX; x <= vp.world.xMax + 1e-9; x += stepX) {
        const p1 = vp.toScreen(x, vp.world.yMin);
        const p2 = vp.toScreen(x, vp.world.yMax);
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
      }

      const startY = Math.ceil(vp.world.yMin / stepY) * stepY;
      for (let y = startY; y <= vp.world.yMax + 1e-9; y += stepY) {
        const p1 = vp.toScreen(vp.world.xMin, y);
        const p2 = vp.toScreen(vp.world.xMax, y);
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
      }

      // Main axes x=0 and y=0
      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 1.3;
      if (vp.world.xMin <= 0 && vp.world.xMax >= 0) {
        const p1 = vp.toScreen(0, vp.world.yMin);
        const p2 = vp.toScreen(0, vp.world.yMax);
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
      }
      if (vp.world.yMin <= 0 && vp.world.yMax >= 0) {
        const p1 = vp.toScreen(vp.world.xMin, 0);
        const p2 = vp.toScreen(vp.world.xMax, 0);
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
      }

      // Axis labels
      ctx.fillStyle = palette.muted;
      ctx.font = '12px system-ui, -apple-system, sans-serif';
      if (cfg.xLabel) {
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(cfg.xLabel, vp.rect.x + vp.rect.w - 6, vp.rect.y + vp.rect.h - 4);
      }
      if (cfg.yLabel) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(cfg.yLabel, vp.rect.x + 6, vp.rect.y + 4);
      }
    });
  }

  function drawWarpedGrid(ctx, vp, transformFn, color, opts) {
    const cfg = opts || {};
    const extent = cfg.extent || 4;
    const step = cfg.step || 1;
    const samples = cfg.samples || 24;

    vp.clip(ctx, function () {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = cfg.lineWidth || 1;

      for (let g = -extent; g <= extent; g += step) {
        // Vertical grid line x = g
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const y = -extent + (2 * extent * i) / samples;
          const w = transformFn([g, y]);
          const s = vp.toScreen(w[0], w[1]);
          if (i === 0) ctx.moveTo(s[0], s[1]);
          else ctx.lineTo(s[0], s[1]);
        }
        ctx.stroke();

        // Horizontal grid line y = g
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const x = -extent + (2 * extent * i) / samples;
          const w = transformFn([x, g]);
          const s = vp.toScreen(w[0], w[1]);
          if (i === 0) ctx.moveTo(s[0], s[1]);
          else ctx.lineTo(s[0], s[1]);
        }
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  function drawUnitCircleMap(ctx, vp, transformFn, strokeColor, fillAlpha) {
    const n = 96;
    vp.clip(ctx, function () {
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const theta = (i / n) * Math.PI * 2;
        const p = transformFn([Math.cos(theta), Math.sin(theta)]);
        const s = vp.toScreen(p[0], p[1]);
        if (i === 0) ctx.moveTo(s[0], s[1]);
        else ctx.lineTo(s[0], s[1]);
      }
      ctx.closePath();
      if (fillAlpha) {
        ctx.fillStyle = withAlpha(strokeColor, fillAlpha);
        ctx.fill();
      }
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawArrow(ctx, vp, fromWorld, toWorld, color, label, opts) {
    const cfg = opts || {};
    const p0 = vp.toScreen(fromWorld[0], fromWorld[1]);
    const p1 = vp.toScreen(toWorld[0], toWorld[1]);
    const dx = p1[0] - p0[0];
    const dy = p1[1] - p0[1];
    const len = Math.hypot(dx, dy);
    if (len < 2) return;

    const headLen = Math.min(11, Math.max(6, len * 0.24));
    const angle = Math.atan2(dy, dx);

    vp.clip(ctx, function () {
      ctx.save();
      if (cfg.glow) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
      }
      if (cfg.dashed) ctx.setLineDash([5, 4]);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = cfg.width || 2.4;

      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(
        p1[0] - headLen * Math.cos(angle - Math.PI / 6),
        p1[1] - headLen * Math.sin(angle - Math.PI / 6)
      );
      ctx.lineTo(
        p1[0] - headLen * Math.cos(angle + Math.PI / 6),
        p1[1] - headLen * Math.sin(angle + Math.PI / 6)
      );
      ctx.closePath();
      ctx.fill();

      if (label) {
        ctx.shadowBlur = 0;
        ctx.font = '600 12px system-ui, -apple-system, sans-serif';
        const ox = Math.cos(angle) * 10 - Math.sin(angle) * 8;
        const oy = Math.sin(angle) * 10 + Math.cos(angle) * 8;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, p1[0] + ox, p1[1] + oy);
      }
      ctx.restore();
    });
  }

  function drawPolyline(ctx, vp, points, color, width, dashed, glow) {
    if (!points || points.length < 2) return;
    vp.clip(ctx, function () {
      ctx.save();
      if (glow) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 9;
      }
      if (dashed) ctx.setLineDash([6, 4]);
      ctx.strokeStyle = color;
      ctx.lineWidth = width || 2.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < points.length; i++) {
        const s = vp.toScreen(points[i][0], points[i][1]);
        if (i === 0) ctx.moveTo(s[0], s[1]);
        else ctx.lineTo(s[0], s[1]);
      }
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawFilledCurve(ctx, vp, points, baselineY, color, fillAlpha) {
    if (!points || points.length < 2) return;
    vp.clip(ctx, function () {
      ctx.save();
      ctx.beginPath();
      const firstS = vp.toScreen(points[0][0], baselineY);
      ctx.moveTo(firstS[0], firstS[1]);
      for (let i = 0; i < points.length; i++) {
        const s = vp.toScreen(points[i][0], points[i][1]);
        ctx.lineTo(s[0], s[1]);
      }
      const lastS = vp.toScreen(points[points.length - 1][0], baselineY);
      ctx.lineTo(lastS[0], lastS[1]);
      ctx.closePath();
      ctx.fillStyle = withAlpha(color, fillAlpha !== undefined ? fillAlpha : 0.18);
      ctx.fill();
      ctx.restore();
    });
  }

  /**
   * Real-time 2D Scalar Heatmap + Marching-Squares Iso-Contour Lines
   */
  function drawContourField(ctx, vp, scalarFn, palette, opts) {
    const cfg = opts || {};
    const nx = cfg.nx || 58;
    const ny = cfg.ny || 46;
    const nLevels = cfg.levels || 9;

    const vals = new Float64Array((nx + 1) * (ny + 1));
    let minV = Infinity;
    let maxV = -Infinity;

    for (let j = 0; j <= ny; j++) {
      const wy = K.lerp(vp.world.yMin, vp.world.yMax, j / ny);
      for (let i = 0; i <= nx; i++) {
        const wx = K.lerp(vp.world.xMin, vp.world.xMax, i / nx);
        const v = scalarFn(wx, wy);
        vals[j * (nx + 1) + i] = v;
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
      }
    }

    const span = Math.max(1e-6, maxV - minV);
    const cellW = vp.rect.w / nx;
    const cellH = vp.rect.h / ny;

    vp.clip(ctx, function () {
      // Soft heatmap background
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          const v = vals[j * (nx + 1) + i];
          const norm = K.clamp((v - minV) / span, 0, 1);
          const sx = vp.rect.x + i * cellW;
          const sy = vp.rect.y + vp.rect.h - (j + 1) * cellH;
          const r = Math.round(K.lerp(palette.isLight ? 238 : 15, palette.isLight ? 254 : 88, norm));
          const g = Math.round(K.lerp(palette.isLight ? 242 : 23, palette.isLight ? 215 : 52, norm));
          const b = Math.round(K.lerp(palette.isLight ? 255 : 48, palette.isLight ? 170 : 122, norm));
          ctx.fillStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + (palette.isLight ? 0.55 : 0.45) + ')';
          ctx.fillRect(sx, sy, cellW + 0.6, cellH + 0.6);
        }
      }

      // Marching squares iso-contours
      for (let lv = 1; lv <= nLevels; lv++) {
        const iso = minV + (span * lv) / (nLevels + 1);
        ctx.strokeStyle = palette.isLight
          ? 'rgba(51, 65, 85, 0.28)'
          : 'rgba(148, 163, 184, 0.26)';
        ctx.lineWidth = lv % 2 === 0 ? 1.3 : 0.85;
        ctx.beginPath();

        for (let j = 0; j < ny; j++) {
          const y0 = K.lerp(vp.world.yMin, vp.world.yMax, j / ny);
          const y1 = K.lerp(vp.world.yMin, vp.world.yMax, (j + 1) / ny);
          for (let i = 0; i < nx; i++) {
            const x0 = K.lerp(vp.world.xMin, vp.world.xMax, i / nx);
            const x1 = K.lerp(vp.world.xMin, vp.world.xMax, (i + 1) / nx);

            const v00 = vals[j * (nx + 1) + i];
            const v10 = vals[j * (nx + 1) + (i + 1)];
            const v11 = vals[(j + 1) * (nx + 1) + (i + 1)];
            const v01 = vals[(j + 1) * (nx + 1) + i];

            const pts = [];
            if ((v00 < iso) !== (v10 < iso)) {
              const t = (iso - v00) / (v10 - v00);
              pts.push([K.lerp(x0, x1, t), y0]);
            }
            if ((v10 < iso) !== (v11 < iso)) {
              const t = (iso - v10) / (v11 - v10);
              pts.push([x1, K.lerp(y0, y1, t)]);
            }
            if ((v11 < iso) !== (v01 < iso)) {
              const t = (iso - v01) / (v11 - v01);
              pts.push([K.lerp(x0, x1, t), y1]);
            }
            if ((v01 < iso) !== (v00 < iso)) {
              const t = (iso - v00) / (v01 - v00);
              pts.push([x0, K.lerp(y0, y1, t)]);
            }

            if (pts.length >= 2) {
              const sA = vp.toScreen(pts[0][0], pts[0][1]);
              const sB = vp.toScreen(pts[1][0], pts[1][1]);
              ctx.moveTo(sA[0], sA[1]);
              ctx.lineTo(sB[0], sB[1]);
            }
          }
        }
        ctx.stroke();
      }
    });
  }

  function drawDragHandle(ctx, vp, worldPos, color, label, isHovered, isDragging) {
    const s = vp.toScreen(worldPos[0], worldPos[1]);
    ctx.save();
    const outerR = isDragging ? 15 : isHovered ? 13 : 10;

    ctx.beginPath();
    ctx.arc(s[0], s[1], outerR, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(color, isDragging ? 0.35 : 0.22);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = color;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(s[0], s[1], 5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (label) {
      ctx.font = '600 12px system-ui, -apple-system, sans-serif';
      const w = ctx.measureText(label).width + 12;
      const bx = s[0] - w / 2;
      const by = s[1] - outerR - 22;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, w, 18, 4);
      else ctx.rect(bx, by, w, 18);
      ctx.fill();
      ctx.strokeStyle = withAlpha(color, 0.7);
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, s[0], by + 9);
    }
    ctx.restore();
  }

  function drawBadge(ctx, x, y, text, color, palette) {
    ctx.save();
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    const w = ctx.measureText(text).width + 16;
    ctx.fillStyle = palette.isLight ? 'rgba(255,255,255,0.9)' : 'rgba(15,23,42,0.85)';
    ctx.strokeStyle = withAlpha(color, 0.65);
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, 22, 6);
    else ctx.rect(x, y, w, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 8, y + 11);
    ctx.restore();
  }

  window.PRISM.Primitives = {
    getPalette,
    withAlpha,
    setupCanvas,
    createViewport,
    createSquareViewport,
    splitDualSpace,
    drawSinglePane,
    drawAxes,
    drawWarpedGrid,
    drawUnitCircleMap,
    drawArrow,
    drawPolyline,
    drawFilledCurve,
    drawContourField,
    drawDragHandle,
    drawBadge
  };
})();
