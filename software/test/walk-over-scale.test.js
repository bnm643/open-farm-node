// SPDX-License-Identifier: LicenseRef-MITNC-1.0

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeFrame,
  encodeFrame,
  estimateWalkOverWeight,
  trimmedMedian,
} from '../codec/index.js';
import { walkSeries } from './helpers.js';

describe('walk-over weight estimator', () => {
  it('computes a trimmed median that ignores the extremes', () => {
    assert.equal(trimmedMedian([1, 2, 3, 4, 100], 0.2), 3);
  });

  it('detects a clean crossing, estimates weight, and pairs the strongest ID', () => {
    const series = walkSeries({ weightKg: 452.3, noise: 0.8 });
    const tMid = series[12].t;
    const result = estimateWalkOverWeight(series, {
      nodeId: 1006,
      seq: 21,
      unix_time: 1735689600,
      observations: [
        { t: tMid, animalId: '0000000000000aaa', rssi: -82, id_kind: 'collar' },
        { t: tMid + 40, animalId: '0000000000000bb9', rssi: -61, id_kind: 'collar' },
        { t: tMid + 80, animalId: '0000000000000ccc', rssi: -90, id_kind: 'rfid' },
      ],
    });
    assert.equal(result.ok, true);
    assert.ok(Math.abs(result.weightKg - 452.3) < 1.5);
    assert.equal(result.animalId, '0000000000000bb9');
    assert.equal(result.id_kind, 'collar');
    assert.equal(result.waterVisit, true);
    assert.ok(result.confidence >= 70);
    assert.equal(result.frame.msgType, 'SCALE_WEIGHT');

    const decoded = decodeFrame(encodeFrame(result.frame));
    assert.equal(decoded.payload.animalId, '0000000000000bb9');
    assert.equal(decoded.nodeId, 1006);
    assert.equal(decoded.seq, 21);
    assert.ok(decoded.payload.sample_count >= 8);
  });

  it('rejects a partial crossing that never leaves the deck', () => {
    const series = walkSeries({ samples: 24 }).map((s, i, arr) =>
      i > arr.length - 5 ? { ...s, kg: 440 } : s,
    );
    const result = estimateWalkOverWeight(series);
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'partial_crossing');
  });

  it('rejects a short spike that is not a full walk-over', () => {
    const series = [];
    for (let i = 0; i < 20; i += 1) {
      series.push({ t: i * 40, kg: i === 8 || i === 9 ? 400 : 0.2 });
    }
    const result = estimateWalkOverWeight(series, { minDurationMs: 700 });
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'partial_crossing');
  });

  it('rejects two animals on the deck as a multi-animal event', () => {
    const series = [];
    for (let i = 0; i < 50; i += 1) {
      let kg = 0.3;
      if (i >= 4 && i <= 16) kg = 430;
      if (i >= 17 && i <= 20) kg = 40;
      if (i >= 21 && i <= 40) kg = 510;
      series.push({ t: 1_000_000 + i * 80, kg });
    }
    const result = estimateWalkOverWeight(series, { maxDurationMs: 8000 });
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'multi_animal');
  });

  it('still emits a SCALE_WEIGHT frame when no ID is in range', () => {
    const result = estimateWalkOverWeight(walkSeries(), {
      nodeId: 1006,
      seq: 3,
      unix_time: 1735689600,
      observations: [{ t: 0, animalId: '0000000000000bb9', rssi: -95, id_kind: 'collar' }],
      rssiMin: -75,
    });
    assert.equal(result.ok, true);
    assert.equal(result.id_kind, 'unknown');
    assert.equal(result.animalId, '0000000000000000');
  });
});
