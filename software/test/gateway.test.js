// SPDX-License-Identifier: LicenseRef-MITNC-1.0

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { encodeFrame } from '../codec/index.js';
import { FarmGateway } from '../gateway/index.js';
import { samples } from './helpers.js';

function gateway() {
  return new FarmGateway({
    nodes: {
      1001: { label: 'soil-a', lon: 0.001, lat: 0.002 },
      1006: { label: 'alley-scale', lon: 0.003, lat: 0.004 },
      2001: { label: 'meter-a', lon: 0.005, lat: 0.006 },
      4001: { label: 'ridge-relay', lon: 0.007, lat: 0.008 },
    },
  });
}

describe('gateway ingest, routing, downlink, and export', () => {
  it('routes each uplink type onto its own channel', () => {
    const gw = gateway();
    const types = [
      ['sensorSoil', 'sensor'],
      ['waterMeter', 'water_meter'],
      ['collarPos', 'collar_pos'],
      ['relayBeacon', 'relay_beacon'],
      ['scaleWeight', 'walk_over_scale'],
    ];
    for (const [name, channel] of types) {
      const result = gw.ingest(encodeFrame(samples[name]), { arrivalTime: 1000 + samples[name].seq });
      assert.equal(result.accepted, true, name);
      assert.equal(result.channel, channel);
      assert.equal(result.frame.msgType, samples[name].msgType);
    }
    assert.equal(gw.records.length, 5);
  });

  it('deduplicates relayed copies by (nodeId, seq)', () => {
    const gw = gateway();
    const origin = encodeFrame({ ...samples.waterMeter, hopLimit: 2 });
    const first = gw.ingest(origin, { arrivalTime: 10 });
    assert.equal(first.accepted, true);
    const relayed = encodeFrame({
      ...samples.waterMeter,
      hopLimit: 1,
      flags: { relayed: true },
    });
    const second = gw.ingest(relayed, { arrivalTime: 20 });
    assert.equal(second.accepted, false);
    assert.equal(second.reason, 'duplicate');
    assert.equal(gw.records.length, 1);
  });

  it('rejects malformed packets and downlink echoes', () => {
    const gw = gateway();
    assert.equal(gw.ingest(Uint8Array.of(9, 9, 9)).accepted, false);
    const echo = gw.ingest(encodeFrame(samples.downlinkConfig));
    assert.equal(echo.accepted, false);
    assert.equal(echo.reason, 'downlink_echo');
  });

  it('queues a downlink and releases it on the next uplink window', () => {
    const gw = gateway();
    gw.queueDownlink(1001, samples.downlinkConfig);
    gw.queueDownlink(3001, samples.downlinkFence);

    const soil = gw.ingest(encodeFrame(samples.sensorSoil), { arrivalTime: 50 });
    assert.equal(soil.downlink.frame.msgType, 'DOWNLINK_CONFIG');
    assert.equal(soil.downlink.frame.payload.wake_interval_s, 900);

    const collar = gw.ingest(encodeFrame(samples.collarPos), { arrivalTime: 60 });
    assert.equal(collar.downlink.frame.msgType, 'DOWNLINK_FENCE');
    assert.equal(collar.downlink.frame.payload.fence_version, 5);

    const again = gw.ingest(encodeFrame({ ...samples.sensorSoil, seq: 99 }), { arrivalTime: 70 });
    assert.equal(again.downlink, null);
  });

  it('exports GeoJSON and NDJSON for a farm map layer', () => {
    const gw = gateway();
    gw.ingest(encodeFrame(samples.sensorSoil), { arrivalTime: 1, rssi: -90 });
    gw.ingest(encodeFrame(samples.collarPos), { arrivalTime: 2, rssi: -101 });
    gw.ingest(encodeFrame(samples.scaleWeight), { arrivalTime: 3, rssi: -88 });

    const geo = gw.exportGeoJSON();
    assert.equal(geo.type, 'FeatureCollection');
    assert.equal(geo.features.length, 3);
    assert.deepEqual(geo.features[0].geometry.coordinates, [0.001, 0.002]);
    assert.deepEqual(geo.features[1].geometry.coordinates, [0.2, 0.1]);
    assert.equal(geo.features[2].properties.msgType, 'SCALE_WEIGHT');

    const ndjson = gw.exportNDJSON().trim().split('\n');
    assert.equal(ndjson.length, 3);
    const row = JSON.parse(ndjson[1]);
    assert.equal(row.msgType, 'COLLAR_POS');
  });
});

describe('gateway walk-over visit log', () => {
  it('tracks daily visit counts and flags a sharp weight drop', () => {
    const gw = new FarmGateway({ scale: { dropKg: 20, dropFraction: 0.05, expectedDailyVisits: 1 } });
    const day = 1735689600; // 2025-01-01 UTC
    gw.ingest(
      encodeFrame({
        ...samples.scaleWeight,
        seq: 1,
        payload: { ...samples.scaleWeight.payload, unix_time: day, weightTenthsKg: 4500 },
      }),
      { arrivalTime: day * 1000 },
    );
    gw.ingest(
      encodeFrame({
        ...samples.scaleWeight,
        seq: 2,
        payload: { ...samples.scaleWeight.payload, unix_time: day + 3600, weightTenthsKg: 4480 },
      }),
      { arrivalTime: (day + 3600) * 1000 },
    );
    gw.ingest(
      encodeFrame({
        ...samples.scaleWeight,
        seq: 3,
        payload: { ...samples.scaleWeight.payload, unix_time: day + 7200, weightTenthsKg: 4100 },
      }),
      { arrivalTime: (day + 7200) * 1000 },
    );

    const summary = gw.scaleSummary();
    assert.equal(summary.length, 1);
    assert.equal(summary[0].visitCount, 3);
    assert.equal(summary[0].days['2025-01-01'].visits, 3);
    assert.deepEqual(summary[0].days['2025-01-01'].weightsKg, [450, 448, 410]);

    const alerts = gw.scaleAlerts({ day: '2025-01-01' });
    assert.equal(alerts.some((a) => a.kind === 'sharp_weight_drop'), true);
    assert.equal(alerts.some((a) => a.kind === 'missed_water_visit'), false);
  });

  it('flags a missed water visit for a known animal', () => {
    const gw = new FarmGateway({ scale: { expectedDailyVisits: 1 } });
    const day = 1735689600;
    gw.ingest(
      encodeFrame({
        ...samples.scaleWeight,
        seq: 1,
        payload: {
          ...samples.scaleWeight.payload,
          unix_time: day,
          waterVisit: false,
        },
      }),
      { arrivalTime: day * 1000 },
    );
    const alerts = gw.scaleAlerts({
      day: '2025-01-01',
      knownAnimals: ['0000000000000bb9'],
    });
    assert.equal(alerts.some((a) => a.kind === 'missed_water_visit'), true);
  });
});
