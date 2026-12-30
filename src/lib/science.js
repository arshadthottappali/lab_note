// Deterministic Scientific File Parser, SHA-256 Raw Checksum, & 6-Model Physical Curve-Fitting Engine

function fmt(v) {
  if (!Number.isFinite(v)) return '0';
  const a = Math.abs(v);
  if (a === 0) return '0';
  if (a >= 1000 || a < 0.005) return v.toExponential(3);
  if (a >= 10) return v.toFixed(2);
  return v.toFixed(4);
}

export function parseRawMeasurementText(filename, rawText) {
  const text = String(rawText || '');
  const pts = [];
  let xLabel = 'X', yLabel = 'Signal', foundHeader = false;
  const extractedTags = [];

  const hintSource = `${filename || ''} ${text.slice(0, 500)}`;
  const tempM = hintSource.match(/\b(\d{2,4}\s*(?:°C|degC|K))\b/i);
  if (tempM) extractedTags.push(tempM[1].replace(/degC/i, '°C').trim());
  const waveM = hintSource.match(/\b(\d{3,4}\s*nm)\b/i);
  if (waveM) extractedTags.push(waveM[1]);
  const rpmM = hintSource.match(/\b(\d{3,5}\s*rpm)\b/i);
  if (rpmM) extractedTags.push(rpmM[1]);

  text.split(/\r?\n/).forEach(rawLine => {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('%') || line.startsWith('//') || line.startsWith(';')) return;
    const cols = line.includes(',')
      ? line.split(',')
      : line.includes(';')
        ? line.split(';')
        : line.includes('\t')
          ? line.split('\t')
          : line.split(/\s+/);
    if (cols.length < 2) return;
    const x = Number(cols[0].replace(/^["']|["']$/g, '').trim());
    const y = Number(cols[1].replace(/^["']|["']$/g, '').trim());
    if (Number.isFinite(x) && Number.isFinite(y)) {
      pts.push([x, y]);
    } else if (!foundHeader && pts.length === 0) {
      const c0 = cols[0].replace(/^["']|["']$/g, '').trim();
      const c1 = cols[1].replace(/^["']|["']$/g, '').trim();
      if (c0 && c1 && /[a-zA-Z]/.test(c0 + c1)) {
        xLabel = c0.slice(0, 26);
        yLabel = c1.slice(0, 26);
        foundHeader = true;
      }
    }
  });

  return { pts, xLabel, yLabel, extractedTags };
}

export function linearLeastSquares(xs, ys) {
  const n = xs.length;
  if (!n) return { m: 0, b: 0, r2: 0, rmse: 0, preds: [] };
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) {
    sx += xs[i];
    sy += ys[i];
    sxx += xs[i] * xs[i];
    sxy += xs[i] * ys[i];
  }
  const denom = n * sxx - sx * sx;
  const m = Math.abs(denom) > 1e-18 ? (n * sxy - sx * sy) / denom : 0;
  const b = (sy - m * sx) / n;
  const mean = sy / n;
  let ssRes = 0, ssTot = 0;
  const preds = xs.map((x, i) => {
    const p = m * x + b;
    ssRes += (ys[i] - p) ** 2;
    ssTot += (ys[i] - mean) ** 2;
    return p;
  });
  const r2 = ssTot > 1e-24 ? Math.max(0, Math.min(1, 1 - ssRes / ssTot)) : 1;
  const rmse = Math.sqrt(ssRes / n);
  return { m, b, r2, rmse, preds };
}

function r2Score(actual, predicted) {
  const n = actual.length;
  if (!n) return 0;
  const mean = actual.reduce((a, b) => a + b, 0) / n;
  let ssRes = 0, ssTot = 0;
  for (let i = 0; i < n; i++) {
    ssRes += (actual[i] - predicted[i]) ** 2;
    ssTot += (actual[i] - mean) ** 2;
  }
  return ssTot > 1e-24 ? Math.max(0, Math.min(1, 1 - ssRes / ssTot)) : 1;
}

// Fit y = A * exp(-x / tau) + y0 via baseline scan + log-linearization refinement (TA / PL lifetimes)
function fitExponentialDecay(pts) {
  const xs = pts.map(p => p[0]);
  const ys = pts.map(p => p[1]);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const span = Math.max(Math.abs(maxY - minY), 1e-18);

  let best = { r2: -1, A: 1, tau: 1, y0: 0, preds: ys.slice() };
  for (let step = 0; step <= 24; step++) {
    const y0 = minY - span * (0.002 + step * 0.015);
    const validIdx = [];
    const tx = [], ty = [];
    for (let i = 0; i < xs.length; i++) {
      const shifted = ys[i] - y0;
      if (shifted > 1e-24) {
        validIdx.push(i);
        tx.push(xs[i]);
        ty.push(Math.log(shifted));
      }
    }
    if (tx.length < 2) continue;
    const reg = linearLeastSquares(tx, ty);
    if (reg.m >= -1e-12) continue; // not a decay
    const tau = -1 / reg.m;
    const A = Math.exp(reg.b);
    const preds = xs.map(x => A * Math.exp(-x / tau) + y0);
    const score = r2Score(ys, preds);
    if (score > best.r2) {
      best = { r2: score, A, tau, y0, preds };
    }
  }
  if (best.r2 < 0) {
    const lin = linearLeastSquares(xs, ys);
    return { r2: 0, A: 0, tau: 1, y0: lin.b, preds: lin.preds, valid: false };
  }
  return { ...best, valid: true };
}

// Fit Gaussian Peak y = A * exp(-(x - x0)^2 / (2 * sigma^2)) + y0 (UV-Vis, PL, XRD FWHM)
function fitGaussianPeak(pts) {
  const xs = pts.map(p => p[0]);
  const ys = pts.map(p => p[1]);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const xSpan = Math.max(maxX - minX, 1e-9);
  let peakIdx = 0;
  for (let i = 1; i < ys.length; i++) {
    if (ys[i] > ys[peakIdx]) peakIdx = i;
  }
  const y0 = minY;
  const amp0 = Math.max(maxY - y0, 1e-18);
  const x0Init = xs[peakIdx];

  let best = { r2: -1, A: amp0, x0: x0Init, sigma: xSpan / 4, y0, preds: ys.slice() };
  for (let cStep = -4; cStep <= 4; cStep++) {
    const x0 = x0Init + (cStep * xSpan) / 40;
    for (let sStep = 1; sStep <= 20; sStep++) {
      const sigma = (xSpan * sStep) / 36;
      // Solve optimal A & y0 linearly for fixed (x0, sigma)
      const basis = xs.map(x => Math.exp(-((x - x0) ** 2) / (2 * sigma * sigma)));
      const reg = linearLeastSquares(basis, ys);
      if (reg.m <= 0) continue;
      const score = reg.r2;
      if (score > best.r2) {
        best = { r2: score, A: reg.m, x0, sigma, y0: reg.b, preds: reg.preds };
      }
    }
  }
  if (best.r2 < 0) {
    const lin = linearLeastSquares(xs, ys);
    return { r2: 0, A: 0, x0: x0Init, sigma: 1, fwhm: 2.355, y0: lin.b, preds: lin.preds, valid: false };
  }
  return { ...best, fwhm: 2.35482 * best.sigma, valid: true };
}

export function evaluateCurveFits(pts = [], meta = null, requestedModel = 'pf') {
  if (!Array.isArray(pts) || pts.length < 2) {
    return { activeModel: requestedModel, candidates: [], plot: null };
  }

  const rawX = (meta && meta.xLabel) || 'X';
  const rawY = (meta && meta.yLabel) || 'Signal';
  const xsRaw = pts.map(p => Number(p[0]));
  const ysRaw = pts.map(p => Number(p[1]));

  // 1. Linear: y = m*x + b
  const lin = linearLeastSquares(xsRaw, ysRaw);

  // 2. Poole-Frenkel Trap Conduction: ln(|y|/|x|) vs sqrt(|x|)
  const pfXs = xsRaw.map(x => Math.sqrt(Math.max(Math.abs(x), 1e-12)));
  const pfYs = ysRaw.map((y, i) => Math.log(Math.max(Math.abs(y) / Math.max(Math.abs(xsRaw[i]), 1e-9), 1e-32)));
  const pf = linearLeastSquares(pfXs, pfYs);

  // 3. Power-Law / SCLC: log10|y| = n * log10|x| + c
  const pwXs = xsRaw.map(x => Math.log10(Math.max(Math.abs(x), 1e-12)));
  const pwYs = ysRaw.map(y => Math.log10(Math.max(Math.abs(y), 1e-32)));
  const pw = linearLeastSquares(pwXs, pwYs);

  // 4. Semi-Log / Arrhenius: ln|y| = m*x + b
  const slYs = ysRaw.map(y => Math.log(Math.max(Math.abs(y), 1e-32)));
  const sl = linearLeastSquares(xsRaw, slYs);

  // 5. Exponential Decay (TA / PL Lifetime tau)
  const expFit = fitExponentialDecay(pts);

  // 6. Gaussian Peak (UV-Vis / PL / XRD FWHM)
  const gaussFit = fitGaussianPeak(pts);

  const models = {
    pf: {
      key: 'pf',
      name: 'Trap Conduction (Poole–Frenkel)',
      r2: pf.r2,
      xs: pfXs,
      ys: pfYs,
      preds: pf.preds,
      xName: `√|${rawX}|`,
      yName: `ln(|${rawY}|/|${rawX}|)`,
      summary: `β_PF slope = ${fmt(pf.m)} · R² = ${(pf.r2 * 100).toFixed(1)}%`,
      equation: `ln(|Y|/|X|) = ${pf.m.toFixed(4)}·√|X| + (${pf.b.toFixed(4)})  [R² = ${pf.r2.toFixed(5)}]`
    },
    exp: {
      key: 'exp',
      name: 'Exponential Decay (τ Lifetime)',
      r2: expFit.valid ? expFit.r2 : 0,
      xs: xsRaw,
      ys: ysRaw,
      preds: expFit.preds,
      xName: rawX,
      yName: rawY,
      summary: expFit.valid
        ? `τ = ${fmt(expFit.tau)} · A = ${fmt(expFit.A)} · ${(expFit.r2 * 100).toFixed(1)}% fit`
        : `Non-decaying curve · ${(lin.r2 * 100).toFixed(1)}%`,
      equation: expFit.valid
        ? `Y = ${fmt(expFit.A)}·exp(-X / ${fmt(expFit.tau)}) + (${fmt(expFit.y0)})  [τ = ${fmt(expFit.tau)}, R² = ${expFit.r2.toFixed(5)}]`
        : `Monotonic decay not detected; fallback linear R² = ${lin.r2.toFixed(4)}`
    },
    gauss: {
      key: 'gauss',
      name: 'Gaussian Peak (Center & FWHM)',
      r2: gaussFit.valid ? gaussFit.r2 : 0,
      xs: xsRaw,
      ys: ysRaw,
      preds: gaussFit.preds,
      xName: rawX,
      yName: rawY,
      summary: gaussFit.valid
        ? `Peak @ ${fmt(gaussFit.x0)} · FWHM = ${fmt(gaussFit.fwhm)} · ${(gaussFit.r2 * 100).toFixed(1)}%`
        : `No interior peak · ${(lin.r2 * 100).toFixed(1)}%`,
      equation: gaussFit.valid
        ? `Y = ${fmt(gaussFit.A)}·exp(-(X - ${fmt(gaussFit.x0)})² / (2·${fmt(gaussFit.sigma)}²)) + ${fmt(gaussFit.y0)}  [FWHM = ${fmt(gaussFit.fwhm)}, R² = ${gaussFit.r2.toFixed(5)}]`
        : `Single Gaussian peak not detected`
    },
    power: {
      key: 'power',
      name: 'Power-Law / SCLC (Y ∝ Xⁿ)',
      r2: pw.r2,
      xs: pwXs,
      ys: pwYs,
      preds: pw.preds,
      xName: `log₁₀|${rawX}|`,
      yName: `log₁₀|${rawY}|`,
      summary: `Exponent n = ${pw.m.toFixed(2)} · ${(pw.r2 * 100).toFixed(1)}% fit`,
      equation: `log₁₀|Y| = ${pw.m.toFixed(4)}·log₁₀|X| + (${pw.b.toFixed(4)})  [n = ${pw.m.toFixed(3)}, R² = ${pw.r2.toFixed(5)}]`
    },
    semilog: {
      key: 'semilog',
      name: 'Semi-Log / Arrhenius (ln|Y| vs X)',
      r2: sl.r2,
      xs: xsRaw,
      ys: slYs,
      preds: sl.preds,
      xName: rawX,
      yName: `ln|${rawY}|`,
      summary: `Slope = ${fmt(sl.m)} · ${(sl.r2 * 100).toFixed(1)}% fit`,
      equation: `ln|Y| = ${sl.m.toFixed(4)}·X + (${sl.b.toFixed(4)})  [R² = ${sl.r2.toFixed(5)}]`
    },
    linear: {
      key: 'linear',
      name: 'Linear Fit (Y = mX + b)',
      r2: lin.r2,
      xs: xsRaw,
      ys: ysRaw,
      preds: lin.preds,
      xName: rawX,
      yName: rawY,
      summary: `Slope = ${fmt(lin.m)} · ${(lin.r2 * 100).toFixed(1)}% fit`,
      equation: `Y = ${fmt(lin.m)}·X + (${fmt(lin.b)})  [R² = ${lin.r2.toFixed(5)}]`
    }
  };

  const candidates = Object.values(models)
    .map(m => ({ key: m.key, name: m.name, r2: m.r2, summary: m.summary, equation: m.equation }))
    .sort((a, b) => b.r2 - a.r2);

  const active = models[requestedModel] || models[candidates[0].key] || models.linear;
  return {
    activeModel: active.key,
    bestModel: candidates[0],
    runnerUp: candidates[1] || candidates[0],
    candidates,
    plot: active
  };
}

// Quantitative Research Data Analysis Engine: residuals, sign-run curvature, outlier z-score, & sibling-run comparison
export function analyzeResearchDataset(activeNote, projectNotes = [], existingFitEval = null) {
  const pts = Array.isArray(activeNote?.pts) ? activeNote.pts : [];
  const defaultMeta =
    activeNote?.customMeta ||
    (activeNote?.kind === 'lcr' ? { xLabel: 'Freq (kHz)', yLabel: 'C (pF)' } : { xLabel: 'Bias (V)', yLabel: 'Current (A)' });

  const fit =
    existingFitEval || (pts.length >= 2 ? evaluateCurveFits(pts, defaultMeta, activeNote?.fitType || 'pf') : null);

  // Compare all runs with >=2 points in the same project folder
  const siblingRuns = (projectNotes || [])
    .filter(n => Array.isArray(n.pts) && n.pts.length >= 2)
    .map(n => {
      const mMeta =
        n.customMeta ||
        (n.kind === 'lcr' ? { xLabel: 'Freq (kHz)', yLabel: 'C (pF)' } : { xLabel: 'Bias (V)', yLabel: 'Current (A)' });
      const nf = evaluateCurveFits(n.pts, mMeta, n.fitType || 'pf');
      return {
        id: n.id,
        isCurrent: n.id === activeNote?.id,
        title: (n.title || n.file || 'Untitled run').trim(),
        failed: Boolean(n.failed),
        points: n.pts.length,
        bestModel: nf?.bestModel?.name || 'Linear',
        activeSummary: nf?.plot?.summary || '',
        r2Pct: ((nf?.plot?.r2 || 0) * 100).toFixed(2)
      };
    });

  if (!fit?.plot || pts.length < 2) {
    return {
      hasCurve: false,
      siblingRuns,
      reportLines: [
        siblingRuns.length > 0
          ? `This note has no numeric curve attached yet, while ${siblingRuns.length} other run(s) in "${activeNote?.topic || 'this folder'}" contain fitted curves.`
          : 'No raw curve attached to this note yet — drop a .csv / .txt / .xy file (or type /csv or /example) to run residual & 6-model physics diagnostics.'
      ]
    };
  }

  const { xs, ys, preds, name, summary, equation } = fit.plot;
  const n = ys.length;
  const residuals = ys.map((y, i) => y - preds[i]);
  const rmse = Math.sqrt(residuals.reduce((acc, r) => acc + r * r, 0) / Math.max(n, 1));

  // Outlier z-score in transformed plot space
  let maxIdx = 0;
  for (let i = 1; i < n; i++) {
    if (Math.abs(residuals[i]) > Math.abs(residuals[maxIdx])) maxIdx = i;
  }
  const maxZ = rmse > 1e-18 ? Math.abs(residuals[maxIdx]) / rmse : 0;
  const rawOutlierPt = pts[maxIdx] || [xs[maxIdx], ys[maxIdx]];

  // Wald–Wolfowitz sign-run check for systematic unmodeled curvature (e.g. bi-exponential tail or series resistance)
  let signChanges = 0;
  let prevSign = 0;
  for (const r of residuals) {
    const s = Math.abs(r) < rmse * 0.05 ? 0 : r > 0 ? 1 : -1;
    if (s !== 0 && prevSign !== 0 && s !== prevSign) signChanges++;
    if (s !== 0) prevSign = s;
  }
  const systematicCurvature = n >= 6 && signChanges <= Math.max(1, Math.floor(n * 0.22));

  // Model discrimination margin ΔR²
  const deltaR2Pct = ((fit.bestModel.r2 - fit.runnerUp.r2) * 100);
  const discriminationVerdict =
    deltaR2Pct >= 2.0
      ? `Decisive separation (+${deltaR2Pct.toFixed(2)}% R² over runner-up ${fit.runnerUp.name})`
      : `Close competition (ΔR² = ${deltaR2Pct.toFixed(2)}% vs ${fit.runnerUp.name}) — extend dynamic range to separate mechanisms unambiguously`;

  const xRaw = pts.map(p => Number(p[0]));
  const yRaw = pts.map(p => Number(p[1]));
  const xMin = Math.min(...xRaw);
  const xMax = Math.max(...xRaw);
  const yRatio =
    Math.min(...yRaw.map(v => Math.abs(v)).filter(v => v > 0)) > 0
      ? Math.max(...yRaw.map(v => Math.abs(v))) / Math.min(...yRaw.map(v => Math.abs(v)).filter(v => v > 0))
      : 1;

  const residualVerdict = systematicCurvature
    ? `Systematic residual clustering detected (${signChanges} sign crossings across ${n} pts) — suggests a secondary physical regime (e.g. bi-exponential long-lived trap tail or contact/series resistance at high bias).`
    : `Residuals alternate cleanly (${signChanges} sign crossings across ${n} pts, RMSE = ${fmt(rmse)}) — consistent with random measurement noise rather than an unmodeled regime.`;

  const outlierVerdict =
    maxZ >= 2.15
      ? `Potential outlier at (${fmt(rawOutlierPt[0])}, ${fmt(rawOutlierPt[1])}) with |z| = ${maxZ.toFixed(2)}σ — verify baseline subtraction or probe contact on that point.`
      : `No severe single-point outliers (max deviation |z| = ${maxZ.toFixed(2)}σ at X = ${fmt(rawOutlierPt[0])}).`;

  return {
    hasCurve: true,
    nPoints: n,
    xSpanLabel: `${fmt(xMin)} → ${fmt(xMax)}`,
    dynamicRangeDecades: Math.log10(Math.max(yRatio, 1)).toFixed(2),
    activeModelName: name,
    activeSummary: summary,
    equation,
    bestModel: fit.bestModel,
    runnerUp: fit.runnerUp,
    deltaR2Pct,
    discriminationVerdict,
    residualVerdict,
    outlierVerdict,
    systematicCurvature,
    siblingRuns
  };
}
