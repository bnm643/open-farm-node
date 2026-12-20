// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Dynamic walk-over weight estimator for a load-cell deck in a water alley.
// Input is a noisy time series. Output is a SCALE_WEIGHT frame object, or a
// rejection with a reason. This is a reference estimator, not a legal-for-trade
// scale.

import { DEFAULT_LEAF_HOP } from './constants.js';

const DEFAULTS = Object.freeze({
  tareKg: 0,
  thresholdKg: 25,
  countsPerKg: 1,
  unit: 'kg',
  minDurationMs: 700,
  maxDurationMs: 8000,
  minSamples: 8,
  trimFraction: 0.2,
  maxPeakCount: 1,
  peakProminenceKg: 18,
  multiAnimalKg: 0,
  rssiMin: -75,
  waterVisitDefault: true,
  hopLimit: DEFAULT_LEAF_HOP,
});

function toKg(sample, options) {
  const raw = sample.kg ?? sample.value ?? sample.raw;
  if (!Number.isFinite(raw)) throw new Error('each sample needs a finite kg, value, or raw reading');
  if (sample.kg != null || options.unit === 'kg') return raw;
  return (raw / options.countsPerKg) - options.tareKg;
}

function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function trimmedMedian(values, trimFraction = 0.2) {
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error('trimmedMedian needs a non-empty array');
  }
  const sorted = [...values].sort((a, b) => a - b);
  const trim = Math.floor(sorted.length * trimFraction);
  const kept = sorted.slice(trim, sorted.length - trim || sorted.length);
  return median(kept.length ? kept : sorted);
}

function countPeaks(series, prominence) {
  let peaks = 0;
  for (let i = 1; i < series.length - 1; i += 1) {
    const prev = series[i - 1];
    const cur = series[i];
    const next = series[i + 1];
    if (cur >= prev && cur > next && cur - Math.min(prev, next) >= prominence) {
      peaks += 1;
    }
  }
  return peaks;
}

function hasReloadValley(series, dropKg) {
  if (series.length < 5) return false;
  const baseline = trimmedMedian(series, 0.2);
  let dipped = false;
  for (const value of series) {
    if (!dipped && value <= baseline - dropKg) dipped = true;
    else if (dipped && value >= baseline - dropKg / 3) return true;
  }
  return false;
}

function findCrossings(samplesKg, times, threshold) {
  const crossings = [];
  let start = -1;
  for (let i = 0; i < samplesKg.length; i += 1) {
    const loaded = samplesKg[i] >= threshold;
    if (loaded && start < 0) start = i;
    if (!loaded && start >= 0) {
      crossings.push({ start, end: i - 1 });
      start = -1;
    }
  }
  const open = start >= 0;
  if (open) crossings.push({ start, end: samplesKg.length - 1, partial: true });
  return crossings.map((c) => ({
    ...c,
    t0: times[c.start],
    t1: times[c.end],
    durationMs: times[c.end] - times[c.start],
  }));
}

function strongestId(observations, t0, t1, rssiMin) {
  const inWindow = (observations ?? []).filter((obs) => {
    const t = obs.t ?? obs.time ?? obs.unix_ms;
    const rssi = obs.rssi ?? obs.rssiDbm;
    return Number.isFinite(t) && t >= t0 && t <= t1 && Number.isFinite(rssi) && rssi >= rssiMin;
  });
  if (inWindow.length === 0) return null;
  inWindow.sort((a, b) => (b.rssi ?? b.rssiDbm) - (a.rssi ?? a.rssiDbm));
  const best = inWindow[0];
  return {
    id_kind: best.id_kind ?? best.kind ?? (best.rfid ? 'rfid' : 'collar'),
    animalId: best.animalId ?? best.id ?? best.tag ?? best.collarId,
    rssi: best.rssi ?? best.rssiDbm,
  };
}

function confidenceFor({ sampleCount, spreadKg, weightKg, identified }) {
  let score = 40;
  if (sampleCount >= 12) score += 20;
  else if (sampleCount >= 8) score += 10;
  const rel = weightKg > 0 ? spreadKg / weightKg : 1;
  if (rel < 0.03) score += 25;
  else if (rel < 0.06) score += 15;
  else if (rel < 0.1) score += 5;
  if (identified) score += 15;
  return Math.max(0, Math.min(100, score));
}

export function estimateWalkOverWeight(series, options = {}) {
  const opt = { ...DEFAULTS, ...options };
  if (!Array.isArray(series) || series.length < 3) {
    return { ok: false, reason: 'series_too_short' };
  }

  const times = series.map((s, i) => {
    if (Number.isFinite(s.t)) return s.t;
    if (Number.isFinite(s.time)) return s.time;
    if (Number.isFinite(s.unix_ms)) return s.unix_ms;
    return i * (opt.samplePeriodMs ?? 50);
  });
  const kg = series.map((s) => toKg(s, opt) - (s.kg != null || opt.unit === 'kg' ? opt.tareKg : 0));
  const threshold = opt.thresholdKg;
  const crossings = findCrossings(kg, times, threshold);

  if (crossings.length === 0) return { ok: false, reason: 'no_crossing' };
  if (crossings.length > 1) return { ok: false, reason: 'multi_animal', crossings: crossings.length };

  const crossing = crossings[0];
  if (crossing.partial) return { ok: false, reason: 'partial_crossing' };
  if (crossing.durationMs < opt.minDurationMs) return { ok: false, reason: 'partial_crossing' };
  if (crossing.durationMs > opt.maxDurationMs) return { ok: false, reason: 'multi_animal' };

  const slice = kg.slice(crossing.start, crossing.end + 1);
  if (slice.length < opt.minSamples) return { ok: false, reason: 'too_few_samples' };

  const peaks = countPeaks(slice, opt.peakProminenceKg);
  if (peaks > opt.maxPeakCount) return { ok: false, reason: 'multi_animal', peaks };

  const edge = Math.max(1, Math.floor(slice.length * opt.trimFraction));
  const stable = slice.slice(edge, slice.length - edge);
  const used = stable.length >= 3 ? stable : slice;
  if (hasReloadValley(used, opt.peakProminenceKg)) {
    return { ok: false, reason: 'multi_animal' };
  }
  const weightKg = trimmedMedian(used, opt.trimFraction);
  if (opt.multiAnimalKg > 0 && weightKg >= opt.multiAnimalKg) {
    return { ok: false, reason: 'multi_animal', weightKg };
  }

  const spreadKg = Math.max(...used) - Math.min(...used);
  const id = strongestId(options.observations ?? opt.observations, crossing.t0, crossing.t1, opt.rssiMin);
  const identified = Boolean(id?.animalId);
  const confidence = confidenceFor({
    sampleCount: used.length,
    spreadKg,
    weightKg,
    identified,
  });

  const unixTime = Number.isFinite(opt.unix_time)
    ? opt.unix_time
    : Math.floor((crossing.t1 > 1e12 ? crossing.t1 : Date.now()) / (crossing.t1 > 1e12 ? 1000 : 1));

  const payload = {
    id_kind: identified ? id.id_kind : 'unknown',
    animalId: identified ? id.animalId : '0000000000000000',
    weightTenthsKg: Math.round(weightKg * 10),
    weightKg: Math.round(weightKg * 10) / 10,
    confidence,
    sample_count: used.length,
    waterVisit: opt.waterVisit ?? opt.waterVisitDefault,
    unix_time: unixTime > 1e12 ? Math.floor(unixTime / 1000) : unixTime,
  };

  const frame = {
    msgType: 'SCALE_WEIGHT',
    nodeId: opt.nodeId ?? 0,
    seq: opt.seq ?? 0,
    hopLimit: opt.hopLimit,
    flags: { ackRequested: true },
    payload,
  };

  return {
    ok: true,
    weightKg: payload.weightKg,
    weightTenthsKg: payload.weightTenthsKg,
    confidence,
    sample_count: payload.sample_count,
    animalId: payload.animalId,
    id_kind: payload.id_kind,
    waterVisit: payload.waterVisit,
    crossing,
    frame,
  };
}

export function emitScaleWeightFrame(series, options = {}) {
  const estimate = estimateWalkOverWeight(series, options);
  if (!estimate.ok) return estimate;
  return estimate;
}
