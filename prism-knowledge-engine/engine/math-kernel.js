/**
 * PRISM Deterministic Math, Physics & Complex Systems Kernel (v1.0)
 * Zero external dependencies. Runs identically on file:// and http://.
 * Guarantees mathematical fidelity so AI narratives never hallucinate curves.
 */
(function () {
  window.PRISM = window.PRISM || {};

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(t) {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  }

  function linspace(a, b, n) {
    if (n <= 1) return [a];
    const out = new Array(n);
    const step = (b - a) / (n - 1);
    for (let i = 0; i < n; i++) out[i] = a + i * step;
    return out;
  }

  function formatNum(v, digits) {
    if (!Number.isFinite(v)) return '—';
    const d = digits === undefined ? 2 : digits;
    const fixed = Number(v).toFixed(d);
    return fixed === '-0.00' || fixed === '-0.0' ? fixed.slice(1) : fixed;
  }

  // =========================================================================
  // 1. LINEAR ALGEBRA & GEOMETRIC TRANSFORMATIONS (Archetype A1)
  // =========================================================================
  const linalg = {
    matVec2(M, v) {
      return [
        M[0][0] * v[0] + M[0][1] * v[1],
        M[1][0] * v[0] + M[1][1] * v[1]
      ];
    },

    matMul2(A, B) {
      return [
        [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
        [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]
      ];
    },

    transpose2(M) {
      return [
        [M[0][0], M[1][0]],
        [M[0][1], M[1][1]]
      ];
    },

    rot2(theta) {
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      return [[c, -s], [s, c]];
    },

    lerpMat2(A, B, t) {
      return [
        [lerp(A[0][0], B[0][0], t), lerp(A[0][1], B[0][1], t)],
        [lerp(A[1][0], B[1][0], t), lerp(A[1][1], B[1][1], t)]
      ];
    },

    norm2(v) {
      return Math.hypot(v[0], v[1]);
    },

    normalize2(v) {
      const n = Math.hypot(v[0], v[1]);
      return n > 1e-10 ? [v[0] / n, v[1] / n] : [1, 0];
    },

    dot2(a, b) {
      return a[0] * b[0] + a[1] * b[1];
    },

    det2(M) {
      return M[0][0] * M[1][1] - M[0][1] * M[1][0];
    },

    trace2(M) {
      return M[0][0] + M[1][1];
    },

    eigen2(M) {
      const a = M[0][0], b = M[0][1], c = M[1][0], d = M[1][1];
      const tr = a + d;
      const det = a * d - b * c;
      const disc = tr * tr - 4 * det;

      if (disc < -1e-7) {
        return {
          hasReal: false,
          realPart: 0.5 * tr,
          imagPart: 0.5 * Math.sqrt(-disc),
          values: [],
          vectors: [],
          discriminant: disc
        };
      }

      const root = Math.sqrt(Math.max(0, disc));
      const l1 = 0.5 * (tr + root);
      const l2 = 0.5 * (tr - root);

      function eigenvectorFor(lambda, fallback) {
        if (Math.abs(b) + Math.abs(c) < 1e-8) {
          if (Math.abs(a - lambda) < 1e-6 && Math.abs(d - lambda) < 1e-6) {
            return fallback;
          }
          return Math.abs(a - lambda) <= Math.abs(d - lambda) ? [1, 0] : [0, 1];
        }
        const cand1 = [b, lambda - a];
        const cand2 = [lambda - d, c];
        const n1 = Math.hypot(cand1[0], cand1[1]);
        const n2 = Math.hypot(cand2[0], cand2[1]);
        const best = n1 >= n2 ? cand1 : cand2;
        return n1 < 1e-9 && n2 < 1e-9 ? fallback : linalg.normalize2(best);
      }

      const v1 = eigenvectorFor(l1, [1, 0]);
      const v2 = eigenvectorFor(l2, [0, 1]);

      return {
        hasReal: true,
        realPart: 0.5 * tr,
        imagPart: 0,
        values: [l1, l2],
        vectors: [v1, v2],
        discriminant: disc
      };
    },

    /**
     * Exact analytical 2x2 Singular Value Decomposition: M = U * diag(s1, s2) * V^T
     */
    svd2(M) {
      const a = M[0][0], b = M[0][1], c = M[1][0], d = M[1][1];
      const p = a * a + c * c;
      const q = b * b + d * d;
      const r = a * b + c * d;

      const phi = 0.5 * Math.atan2(2 * r, p - q);
      const cp = Math.cos(phi);
      const sp = Math.sin(phi);

      let v1 = [cp, sp];
      let v2 = [-sp, cp];

      let w1 = linalg.matVec2(M, v1);
      let w2 = linalg.matVec2(M, v2);
      let s1 = linalg.norm2(w1);
      let s2 = linalg.norm2(w2);

      if (s2 > s1) {
        const tmpS = s1; s1 = s2; s2 = tmpS;
        const tmpV = v1; v1 = v2; v2 = tmpV;
        const tmpW = w1; w1 = w2; w2 = tmpW;
      }

      const u1 = s1 > 1e-8 ? [w1[0] / s1, w1[1] / s1] : [1, 0];
      let u2;
      if (s2 > 1e-8) {
        u2 = [w2[0] / s2, w2[1] / s2];
      } else {
        const detV = v1[0] * v2[1] - v1[1] * v2[0];
        const sign = linalg.det2(M) * detV >= 0 ? 1 : -1;
        u2 = [-sign * u1[1], sign * u1[0]];
      }

      const U = [[u1[0], u2[0]], [u1[1], u2[1]]];
      const Sigma = [[s1, 0], [0, s2]];
      const V = [[v1[0], v2[0]], [v1[1], v2[1]]];
      const Vt = linalg.transpose2(V);

      return { U, Sigma, V, Vt, s1, s2, u1, u2, v1, v2 };
    },

    /**
     * Interpolates M = U * Sigma * V^T across 3 geometric stages (stage in [0, 3]):
     *   [0..1]: Identity -> V^T
     *   [1..2]: V^T -> Sigma * V^T
     *   [2..3]: Sigma * V^T -> U * Sigma * V^T
     */
    interpolateSVDStage(svd, stage) {
      const I = [[1, 0], [0, 1]];
      const s = clamp(stage, 0, 3);
      if (s <= 1) {
        return linalg.lerpMat2(I, svd.Vt, smoothstep(s));
      }
      const SVt = linalg.matMul2(svd.Sigma, svd.Vt);
      if (s <= 2) {
        return linalg.lerpMat2(svd.Vt, SVt, smoothstep(s - 1));
      }
      const USVt = linalg.matMul2(svd.U, SVt);
      return linalg.lerpMat2(SVt, USVt, smoothstep(s - 2));
    }
  };

  // =========================================================================
  // 2. ODE & PHASE-SPACE INTEGRATORS (Archetype A3)
  // =========================================================================
  const ode = {
    rk4Step(derivFn, t, state, dt, params) {
      const n = state.length;
      const k1 = derivFn(t, state, params);

      const s2 = new Array(n);
      for (let i = 0; i < n; i++) s2[i] = state[i] + 0.5 * dt * k1[i];
      const k2 = derivFn(t + 0.5 * dt, s2, params);

      const s3 = new Array(n);
      for (let i = 0; i < n; i++) s3[i] = state[i] + 0.5 * dt * k2[i];
      const k3 = derivFn(t + 0.5 * dt, s3, params);

      const s4 = new Array(n);
      for (let i = 0; i < n; i++) s4[i] = state[i] + dt * k3[i];
      const k4 = derivFn(t + dt, s4, params);

      const next = new Array(n);
      for (let i = 0; i < n; i++) {
        next[i] = state[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
        if (!Number.isFinite(next[i])) next[i] = 0;
        next[i] = clamp(next[i], -1e5, 1e5);
      }
      return next;
    },

    integrate(derivFn, t0, state0, dt, steps, params) {
      const out = new Array(steps + 1);
      let t = t0;
      let y = state0.slice();
      out[0] = { t, state: y.slice() };
      for (let i = 1; i <= steps; i++) {
        y = ode.rk4Step(derivFn, t, y, dt, params);
        t = t0 + i * dt;
        out[i] = { t, state: y };
      }
      return out;
    }
  };

  // =========================================================================
  // 3. PDE & CONTINUOUS FIELD SOLVERS (Archetype A2)
  // =========================================================================
  const pde = {
    createInitialProfile1D(n, domainLen, center, width, amp) {
      const u = new Float64Array(n);
      const dx = domainLen / n;
      for (let i = 0; i < n; i++) {
        const x = i * dx;
        const d1 = (x - center) / width;
        u[i] = amp * Math.exp(-0.5 * d1 * d1);
      }
      return u;
    },

    /**
     * 1D Periodic Advection-Diffusion-Reaction Solver with Term Mixer weights:
     *   du/dt = -wAdv * c * du/dx + wDiff * nu * d2u/dx2 + wSrc * S(x, u)
     */
    stepAdvectionDiffusion1D(u, domainLen, dt, cfg) {
      const n = u.length;
      const dx = domainLen / n;
      const wAdv = cfg.wAdv !== undefined ? cfg.wAdv : 1;
      const wDiff = cfg.wDiff !== undefined ? cfg.wDiff : 1;
      const wSrc = cfg.wSrc !== undefined ? cfg.wSrc : 0;

      const cEff = wAdv * (cfg.c || 0);
      const nuEff = Math.max(0, wDiff * (cfg.nu || 0));
      const srcAmp = cfg.sourceAmp !== undefined ? cfg.sourceAmp : 0.4;
      const srcPos = cfg.sourcePos !== undefined ? cfg.sourcePos : 0.25 * domainLen;
      const srcWidth = cfg.sourceWidth || 0.45;
      const sinkRate = cfg.sinkRate !== undefined ? cfg.sinkRate : 0.35;

      // Sub-stepping guard so high velocity/diffusivity never explodes numerically
      const advCourant = (Math.abs(cEff) * dt) / dx;
      const diffNumber = (2 * nuEff * dt) / (dx * dx);
      const subSteps = Math.max(1, Math.min(32, Math.ceil(Math.max(advCourant / 0.45, diffNumber / 0.4))));
      const subDt = dt / subSteps;

      let cur = Float64Array.from(u);
      let next = new Float64Array(n);

      for (let s = 0; s < subSteps; s++) {
        for (let i = 0; i < n; i++) {
          const im1 = (i - 1 + n) % n;
          const ip1 = (i + 1) % n;
          const ui = cur[i];

          // Upwind-biased Lax-Wendroff hybrid for low numerical dispersion
          let dudx;
          if (cEff >= 0) {
            dudx = (ui - cur[im1]) / dx;
          } else {
            dudx = (cur[ip1] - ui) / dx;
          }

          const d2udx2 = (cur[ip1] - 2 * ui + cur[im1]) / (dx * dx);

          const x = i * dx;
          // Periodic shortest distance to source location
          let dist = Math.abs(x - srcPos);
          if (dist > 0.5 * domainLen) dist = domainLen - dist;
          const injection = srcAmp * Math.exp(-0.5 * (dist / srcWidth) * (dist / srcWidth));
          const reaction = injection - sinkRate * ui;

          const dudt = -cEff * dudx + nuEff * d2udx2 + wSrc * reaction;
          next[i] = clamp(ui + subDt * dudt, -3.5, 3.5);
        }
        const tmp = cur;
        cur = next;
        next = tmp;
      }

      return cur;
    },

    computeFieldDiagnostics1D(u, domainLen, cEff, nuEff) {
      const n = u.length;
      const dx = domainLen / n;
      let mass = 0;
      let energy = 0;
      let peak = 0;
      for (let i = 0; i < n; i++) {
        const v = u[i];
        mass += v * dx;
        energy += v * v * dx;
        if (Math.abs(v) > peak) peak = Math.abs(v);
      }
      const peclet = nuEff > 1e-5 ? (Math.abs(cEff) * (domainLen * 0.2)) / nuEff : (Math.abs(cEff) > 1e-4 ? 999 : 0);
      return { mass, energy, peak, peclet };
    },

    diffOperators2D(fieldFn, x, y, h) {
      const eps = h || 1e-3;
      const f = fieldFn(x, y);
      const fxPlus = fieldFn(x + eps, y);
      const fxMinus = fieldFn(x - eps, y);
      const fyPlus = fieldFn(x, y + eps);
      const fyMinus = fieldFn(x, y - eps);

      const dFx_dx = (fxPlus[0] - fxMinus[0]) / (2 * eps);
      const dFy_dy = (fyPlus[1] - fyMinus[1]) / (2 * eps);
      const dFy_dx = (fxPlus[1] - fxMinus[1]) / (2 * eps);
      const dFx_dy = (fyPlus[0] - fyMinus[0]) / (2 * eps);

      return {
        fx: f[0],
        fy: f[1],
        mag: Math.hypot(f[0], f[1]),
        div: dFx_dx + dFy_dy,
        curl: dFy_dx - dFx_dy
      };
    }
  };

  // =========================================================================
  // 4. CONTROL & FREQUENCY DOMAIN (Archetype A3)
  // =========================================================================
  const control = {
    /**
     * Simulates 2nd-order system with poles s = sigma +/- j*omegaD
     * and optional term mixer weights on inertia, damping, stiffness:
     *   m_eff * y'' + c_eff * y' + k_eff * y = k_eff * u_step
     */
    secondOrderStep(sigma, omegaD, opts) {
      const cfg = opts || {};
      const tMax = cfg.tMax || 8.0;
      const steps = cfg.steps || 320;
      const dt = tMax / steps;

      const wDamp = cfg.wDamp !== undefined ? cfg.wDamp : 1.0;
      const wStiff = cfg.wStiff !== undefined ? cfg.wStiff : 1.0;
      const wInput = cfg.wInput !== undefined ? cfg.wInput : 1.0;

      const wnRaw = Math.max(0.15, Math.hypot(sigma, omegaD));
      const twoZetaWn = -2 * sigma * wDamp;
      const wnSq = wnRaw * wnRaw * Math.max(0.05, wStiff);
      const wn = Math.sqrt(wnSq);
      const zeta = twoZetaWn / (2 * wn);

      // If input is muted, simulate free release from initial displacement y(0)=1
      const y0 = wInput > 0.05 ? [0, 0] : [1, 0];
      const drive = wnSq * wInput;

      const traj = ode.integrate(
        function (_t, state) {
          const y = state[0];
          const v = state[1];
          const acc = drive - twoZetaWn * v - wnSq * y;
          return [v, acc];
        },
        0,
        y0,
        dt,
        steps
      );

      let maxY = -Infinity;
      let steadyTarget = wInput > 0.05 ? wInput : 0;
      for (let i = 0; i < traj.length; i++) {
        if (traj[i].state[0] > maxY) maxY = traj[i].state[0];
      }
      const overshootPct =
        wInput > 0.05 && twoZetaWn >= -1e-4
          ? Math.max(0, ((maxY - steadyTarget) / Math.max(1e-6, steadyTarget)) * 100)
          : 0;

      let regime = '欠阻尼收敛震荡';
      if (twoZetaWn < -1e-3) regime = '右半平面发散失稳';
      else if (Math.abs(twoZetaWn) <= 1e-3) regime = '无阻尼等幅简谐震荡';
      else if (Math.abs(zeta - 1) < 0.06) regime = '临界阻尼（最快无超调）';
      else if (zeta > 1) regime = '过阻尼迟缓收敛';

      return {
        trajectory: traj,
        wn,
        zeta,
        overshootPct,
        regime,
        stable: twoZetaWn >= -1e-4,
        diverging: twoZetaWn < -1e-4
      };
    }
  };

  // =========================================================================
  // 5. PROBABILITY & INFORMATION EPISTEMOLOGY (Archetype A4)
  // =========================================================================
  function binaryEntropy(p) {
    const q = clamp(p, 1e-12, 1 - 1e-12);
    return -(q * Math.log2(q) + (1 - q) * Math.log2(1 - q));
  }

  function binaryKL(p, q) {
    const pp = clamp(p, 1e-12, 1 - 1e-12);
    const qq = clamp(q, 1e-12, 1 - 1e-12);
    return pp * Math.log2(pp / qq) + (1 - pp) * Math.log2((1 - pp) / (1 - qq));
  }

  const prob = {
    binaryEntropy,
    binaryKL,

    bayes2D(prior, sensitivity, falsePositiveRate, opts) {
      const cfg = opts || {};
      const wPrior = cfg.wPrior !== undefined ? cfg.wPrior : 1;
      const wLike = cfg.wLike !== undefined ? cfg.wLike : 1;
      const wNoise = cfg.wNoise !== undefined ? cfg.wNoise : 1;

      // Mute prior -> uninformative 50/50 prior; Mute likelihood -> evidence provides no discrimination; Mute noise -> ideal zero false-positive sensor
      const effPrior = clamp(lerp(0.5, prior, wPrior), 0.001, 0.999);
      const effSens = clamp(lerp(0.5, sensitivity, wLike), 0.001, 0.999);
      const rawFpr = clamp(falsePositiveRate * wNoise, 0.0005, 0.999);
      const effFpr = clamp(lerp(0.5, rawFpr, wLike), 0.0005, 0.999);

      const tpArea = effPrior * effSens;
      const fnArea = effPrior * (1 - effSens);
      const fpArea = (1 - effPrior) * effFpr;
      const tnArea = (1 - effPrior) * (1 - effFpr);

      const pEvidence = tpArea + fpArea;
      const posterior = pEvidence > 1e-12 ? tpArea / pEvidence : effPrior;

      // Multi-round sequential tests (n independent positive tests)
      const rounds = Math.max(1, Math.round(cfg.rounds || 1));
      let seqPost = effPrior;
      const seqHistory = [seqPost];
      for (let r = 0; r < rounds; r++) {
        const num = seqPost * effSens;
        const den = num + (1 - seqPost) * effFpr;
        seqPost = den > 1e-12 ? num / den : seqPost;
        seqHistory.push(seqPost);
      }

      return {
        effPrior,
        effSens,
        effFpr,
        tpArea,
        fnArea,
        fpArea,
        tnArea,
        pEvidence,
        posterior,
        seqPost,
        seqHistory,
        priorEntropy: binaryEntropy(effPrior),
        postEntropy: binaryEntropy(seqPost),
        klBits: binaryKL(seqPost, effPrior),
        likelihoodRatio: effSens / Math.max(1e-6, effFpr)
      };
    }
  };

  // =========================================================================
  // 6. OPTIMIZATION, LAGRANGE & EQUILIBRIUM GEOMETRY (Archetype A5)
  // =========================================================================
  const opt = {
    grad2D(fn, x, y, eps) {
      const h = eps || 1e-4;
      const dfdx = (fn(x + h, y) - fn(x - h, y)) / (2 * h);
      const dfdy = (fn(x, y + h) - fn(x, y - h)) / (2 * h);
      return [dfdx, dfdy];
    },

    analyzeConstraintEquilibrium(fFn, gFn, x, y) {
      const val = fFn(x, y);
      const gradF = opt.grad2D(fFn, x, y);
      const gradG = opt.grad2D(gFn, x, y);

      const normG = Math.max(1e-9, linalg.norm2(gradG));
      const unitNormal = [gradG[0] / normG, gradG[1] / normG];
      const unitTangent = [-unitNormal[1], unitNormal[0]];

      const normalProj = linalg.dot2(gradF, unitNormal);
      const tangentForce = linalg.dot2(gradF, unitTangent);
      const lambdaEst = linalg.dot2(gradF, gradG) / (normG * normG);

      const normF = Math.max(1e-9, linalg.norm2(gradF));
      const cosAngle = clamp(Math.abs(normalProj) / normF, 0, 1);
      const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

      return {
        value: val,
        gradF,
        gradG,
        unitNormal,
        unitTangent,
        normalVec: [unitNormal[0] * normalProj, unitNormal[1] * normalProj],
        tangentVec: [unitTangent[0] * tangentForce, unitTangent[1] * tangentForce],
        tangentForce,
        lambdaEst,
        alignmentPct: cosAngle * 100,
        sinAngle
      };
    }
  };

  // =========================================================================
  // 7. COMPLEX SYSTEMS, FEEDBACK LOOPS & DELAY EMERGENCE (Archetype A6/A7/A8)
  // =========================================================================
  const systems = {
    /**
     * Universal Delayed Positive/Negative Feedback Stock-Flow Simulator.
     * Models macroeconomics, homeostasis, ecology, supply-chain bullwhip, autoscaling.
     */
    simulateDelayedFeedback(cfg) {
      const tMax = cfg.tMax || 40;
      const dt = cfg.dt || 0.1;
      const steps = Math.round(tMax / dt);

      const target = cfg.target !== undefined ? cfg.target : 100;
      const initStock = cfg.initStock !== undefined ? cfg.initStock : 72;
      const posGain = (cfg.wPos !== undefined ? cfg.wPos : 1) * (cfg.posGain || 0);
      const negGain = (cfg.wNeg !== undefined ? cfg.wNeg : 1) * (cfg.negGain || 0.45);
      const delayTau = (cfg.wDelay !== undefined ? cfg.wDelay : 1) * (cfg.delay || 0);
      const shockAmp = (cfg.wShock !== undefined ? cfg.wShock : 1) * (cfg.shockAmp || 0);
      const shockTime = cfg.shockTime !== undefined ? cfg.shockTime : 10;

      const delaySteps = Math.max(0, Math.round(delayTau / dt));
      const history = new Array(steps + 1);
      const shadowNoDelay = new Array(steps + 1);

      let s = initStock;
      let sShadow = initStock;

      for (let i = 0; i <= steps; i++) {
        const t = i * dt;
        const delayedIdx = Math.max(0, i - delaySteps);
        const perceivedS = i === 0 ? initStock : history[delayedIdx].stock;

        // Nonlinear soft saturation on self-reinforcing growth + delayed corrective feedback
        const dev = (s - target) / Math.max(1, target);
        const posFlow = posGain * target * Math.tanh(dev);
        const negFlow = -negGain * (perceivedS - target);
        const shockFlow = shockAmp * Math.exp(-0.5 * Math.pow((t - shockTime) / 0.8, 2));

        const netFlow = posFlow + negFlow + shockFlow;

        // Shadow trajectory without delay (tau = 0) for instant counterfactual comparison
        const dev0 = (sShadow - target) / Math.max(1, target);
        const netFlow0 = posGain * target * Math.tanh(dev0) - negGain * (sShadow - target) + shockFlow;

        history[i] = {
          t,
          stock: s,
          perceived: perceivedS,
          posFlow,
          negFlow,
          shockFlow,
          netFlow,
          noDelayStock: sShadow
        };

        s = clamp(s + dt * netFlow, 0, target * 3.2);
        sShadow = clamp(sShadow + dt * netFlow0, 0, target * 3.2);
      }

      // Compute oscillation amplitude & overshoot metrics
      let maxStock = -Infinity;
      let minAfterPeak = Infinity;
      let peakIdx = 0;
      for (let i = 0; i <= steps; i++) {
        if (history[i].stock > maxStock) {
          maxStock = history[i].stock;
          peakIdx = i;
        }
      }
      for (let i = peakIdx; i <= steps; i++) {
        if (history[i].stock < minAfterPeak) minAfterPeak = history[i].stock;
      }

      const lateWindowStart = Math.floor(steps * 0.7);
      let lateMax = -Infinity, lateMin = Infinity;
      for (let i = lateWindowStart; i <= steps; i++) {
        if (history[i].stock > lateMax) lateMax = history[i].stock;
        if (history[i].stock < lateMin) lateMin = history[i].stock;
      }
      const lateSwing = lateMax - lateMin;
      const overshoot = Math.max(0, maxStock - target);

      let regime = '平稳收敛稳态';
      if (lateSwing > target * 0.25) regime = '延迟自激持续震荡（极限环/周期律）';
      else if (overshoot > target * 0.12) regime = '矫枉过正阻尼震荡（牛鞭效应）';
      else if (Math.abs(history[steps].stock - target) > target * 0.2) regime = '正反馈失控偏离/新稳态锁定';

      return {
        series: history,
        target,
        overshoot,
        lateSwing,
        delayTau,
        loopProduct: negGain * delayTau,
        regime
      };
    }
  };

  window.PRISM.Kernel = {
    clamp,
    lerp,
    smoothstep,
    linspace,
    formatNum,
    linalg,
    ode,
    pde,
    control,
    prob,
    opt,
    systems
  };
})();
