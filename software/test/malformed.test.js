// SPDX-License-Identifier: LicenseRef-MITNC-1.0

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_HMAC_KEY,
  encodeFrame,
  tryDecodeFrame,
} from '../codec/index.js';
import { samples } from './helpers.js';

function flip(bytes, index) {
  const copy = Uint8Array.from(bytes);
  copy[index] ^= 0xff;
  return copy;
}

describe('malformed packet rejection', () => {
  it('rejects empty and short buffers', () => {
    assert.equal(tryDecodeFrame(new Uint8Array()).ok, false);
    assert.equal(tryDecodeFrame(Uint8Array.of(0x4f, 0x46)).ok, false);
  });

  it('rejects bad magic', () => {
    const bytes = encodeFrame(samples.sensorSoil);
    bytes[0] = 0x00;
    const result = tryDecodeFrame(bytes);
    assert.equal(result.ok, false);
    assert.match(result.error, /magic/);
  });

  it('rejects unsupported version', () => {
    const bytes = encodeFrame(samples.sensorSoil);
    bytes[2] = 9;
    assert.equal(tryDecodeFrame(bytes).ok, false);
  });

  it('rejects unknown message type', () => {
    const bytes = encodeFrame(samples.sensorSoil);
    bytes[3] = 0x7f;
    assert.equal(tryDecodeFrame(bytes).ok, false);
  });

  it('rejects CRC mismatch', () => {
    const bytes = encodeFrame(samples.waterMeter);
    const broken = flip(bytes, 14);
    const result = tryDecodeFrame(broken);
    assert.equal(result.ok, false);
    assert.match(result.error, /CRC/);
  });

  it('rejects truncated payload', () => {
    const bytes = encodeFrame(samples.collarPos);
    const result = tryDecodeFrame(bytes.subarray(0, bytes.length - 3));
    assert.equal(result.ok, false);
  });

  it('rejects extra trailing bytes', () => {
    const bytes = encodeFrame(samples.relayBeacon);
    const extra = new Uint8Array(bytes.length + 1);
    extra.set(bytes);
    extra[bytes.length] = 0;
    assert.equal(tryDecodeFrame(extra).ok, false);
  });

  it('rejects HMAC mismatch and missing key', () => {
    const bytes = encodeFrame(samples.scaleWeight, { hmacKey: DEMO_HMAC_KEY });
    const bad = flip(bytes, bytes.length - 1);
    assert.equal(tryDecodeFrame(bad, { hmacKey: DEMO_HMAC_KEY }).ok, false);
    assert.equal(tryDecodeFrame(bytes).ok, false);
    assert.equal(tryDecodeFrame(encodeFrame(samples.scaleWeight), { requireHmac: true }).ok, false);
  });

  it('rejects hopLimit above the maximum', () => {
    const bytes = encodeFrame(samples.sensorSoil);
    bytes[5] = 9;
    assert.equal(tryDecodeFrame(bytes).ok, false);
  });

  it('rejects reserved flag bits', () => {
    const bytes = encodeFrame(samples.sensorSoil);
    bytes[4] |= 0x80;
    assert.equal(tryDecodeFrame(bytes).ok, false);
  });

  it('rejects an unknown sensor profile at encode time', () => {
    assert.throws(() =>
      encodeFrame({
        ...samples.sensorSoil,
        payload: { ...samples.sensorSoil.payload, profile: 'laser' },
      }),
    );
  });

  it('rejects collar coordinates out of range', () => {
    assert.throws(() =>
      encodeFrame({
        ...samples.collarPos,
        payload: { ...samples.collarPos.payload, lat_e7: 950000000 },
      }),
    );
  });
});
