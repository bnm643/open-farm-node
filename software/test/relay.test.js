// SPDX-License-Identifier: LicenseRef-MITNC-1.0

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { encodeFrame, RelayForwarder } from '../codec/index.js';
import { samples } from './helpers.js';

describe('relay hop-limit and deduplication', () => {
  it('forwards a leaf packet once and decrements hopLimit', () => {
    const relay = new RelayForwarder({ relayId: 4001 });
    const bytes = encodeFrame({ ...samples.sensorSoil, hopLimit: 2 });
    const first = relay.consider(bytes, 1000);
    assert.equal(first.action, 'forward');
    assert.equal(first.frame.hopLimit, 1);
    assert.equal(first.frame.flags.relayed, true);
    assert.equal(first.frame.nodeId, samples.sensorSoil.nodeId);
    assert.equal(first.frame.seq, samples.sensorSoil.seq);

    const second = relay.consider(bytes, 1100);
    assert.equal(second.action, 'drop');
    assert.equal(second.reason, 'duplicate');
  });

  it('drops a packet whose hopLimit is already 0', () => {
    const relay = new RelayForwarder({ relayId: 4001 });
    const bytes = encodeFrame({ ...samples.waterMeter, hopLimit: 0 });
    const result = relay.consider(bytes, 1000);
    assert.equal(result.action, 'drop');
    assert.equal(result.reason, 'hop_limit');
  });

  it('does not rebroadcast a copy already forwarded by another relay', () => {
    const relayA = new RelayForwarder({ relayId: 4001 });
    const relayB = new RelayForwarder({ relayId: 4002 });
    const origin = encodeFrame({ ...samples.collarPos, hopLimit: 2 });
    const hopped = relayA.consider(origin, 1000);
    assert.equal(hopped.action, 'forward');

    const heardAgain = relayA.consider(hopped.bytes, 1200);
    assert.equal(heardAgain.reason, 'duplicate');

    const other = relayB.consider(origin, 1000);
    assert.equal(other.action, 'forward');
    const storm = relayB.consider(hopped.bytes, 1300);
    assert.equal(storm.action, 'drop');
    assert.equal(storm.reason, 'duplicate');
  });

  it('drops its own beacon and invalid bytes', () => {
    const relay = new RelayForwarder({ relayId: 4001 });
    const own = encodeFrame(samples.relayBeacon);
    assert.equal(relay.consider(own, 1).reason, 'own_beacon');
    assert.equal(relay.consider(Uint8Array.of(1, 2, 3), 2).reason, 'invalid');
  });

  it('forwards SCALE_WEIGHT the same way as other leaf uplinks', () => {
    const relay = new RelayForwarder({ relayId: 4001 });
    const result = relay.consider(encodeFrame({ ...samples.scaleWeight, hopLimit: 2 }), 50);
    assert.equal(result.action, 'forward');
    assert.equal(result.frame.msgType, 'SCALE_WEIGHT');
    assert.equal(result.frame.hopLimit, 1);
  });
});
