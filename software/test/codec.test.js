// SPDX-License-Identifier: LicenseRef-MITNC-1.0

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_HMAC_KEY,
  decodeFrame,
  decodeToJson,
  encodeFrame,
  encodeJson,
  frameToJson,
} from '../codec/index.js';
import { samples } from './helpers.js';

const ALL = [
  'sensorSoil',
  'sensorTank',
  'sensorPump',
  'sensorFence',
  'sensorWeather',
  'sensorScaleDeck',
  'waterMeter',
  'collarPos',
  'collarAck',
  'relayBeacon',
  'scaleWeight',
  'downlinkFence',
  'downlinkConfig',
];

describe('codec round trip', () => {
  for (const name of ALL) {
    it(`encodes and decodes ${name}`, () => {
      const src = samples[name];
      const bytes = encodeFrame(src);
      const decoded = decodeFrame(bytes);
      assert.equal(decoded.msgType, src.msgType);
      assert.equal(decoded.nodeId, src.nodeId);
      assert.equal(decoded.seq, src.seq);
      if (src.msgType === 'SCALE_WEIGHT') {
        assert.equal(decoded.payload.weightTenthsKg, 4523);
        assert.equal(decoded.payload.weightKg, 452.3);
        assert.equal(decoded.payload.animalId, '0000000000000bb9');
        assert.equal(decoded.payload.waterVisit, true);
        assert.equal(decoded.payload.confidence, 88);
        assert.equal(decoded.payload.sample_count, 24);
      } else if (src.msgType === 'SENSOR') {
        assert.equal(decoded.payload.profile, src.payload.profile);
      } else if (src.msgType === 'WATER_METER') {
        assert.equal(decoded.payload.value, 48211);
        assert.equal(decoded.payload.source, 'pulse_totalizer');
      } else if (src.msgType === 'COLLAR_POS') {
        assert.equal(decoded.payload.lat_e7, 1000000);
        assert.equal(decoded.payload.zone, 'inside');
      } else if (src.msgType === 'DOWNLINK_FENCE') {
        assert.equal(decoded.flags.downlink, true);
        assert.equal(decoded.payload.corners.length, 3);
      } else if (src.msgType === 'DOWNLINK_CONFIG') {
        assert.equal(decoded.payload.wake_interval_s, 900);
      }
    });
  }

  it('round-trips JSON for every role the gateway routes', () => {
    for (const name of ['sensorSoil', 'waterMeter', 'collarPos', 'relayBeacon', 'scaleWeight', 'downlinkFence']) {
      const bytes = encodeJson(samples[name]);
      const json = decodeToJson(bytes);
      assert.equal(json.msgType, samples[name].msgType);
      const again = encodeJson(json);
      assert.deepEqual(Buffer.from(again), Buffer.from(bytes));
    }
  });

  it('seals and verifies HMAC', () => {
    const bytes = encodeFrame(samples.waterMeter, { hmacKey: DEMO_HMAC_KEY });
    const decoded = decodeFrame(bytes, { hmacKey: DEMO_HMAC_KEY, requireHmac: true });
    assert.equal(decoded.flags.hmac, true);
    assert.equal(decoded.hmac.length, 16);
  });

  it('frameToJson keeps message type names', () => {
    const decoded = decodeFrame(encodeFrame(samples.collarAck));
    const json = frameToJson(decoded);
    assert.equal(json.msgType, 'COLLAR_FENCE_ACK');
    assert.equal(json.role, 'collar_pos');
  });
});
