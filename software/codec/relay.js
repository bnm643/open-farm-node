// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Stationary T-post relay: forward each origin packet once, decrement hop
// limit, and refuse a second copy so two ridge relays cannot start a storm.

import { decodeFrame, reencodeRelayed, tryDecodeFrame } from './codec.js';

export class RelayForwarder {
  constructor({
    relayId,
    hmacKey,
    seenTtlMs = 5 * 60 * 1000,
    maxSeen = 512,
  } = {}) {
    if (!Number.isInteger(relayId)) throw new Error('relayId is required');
    this.relayId = relayId;
    this.hmacKey = hmacKey;
    this.seenTtlMs = seenTtlMs;
    this.maxSeen = maxSeen;
    this.seen = new Map();
    this.forwardedCount = 0;
    this.droppedDuplicate = 0;
    this.droppedHop = 0;
    this.droppedInvalid = 0;
  }

  prune(now) {
    for (const [key, ts] of this.seen) {
      if (now - ts > this.seenTtlMs) this.seen.delete(key);
    }
    if (this.seen.size > this.maxSeen) {
      const extra = this.seen.size - this.maxSeen;
      const keys = this.seen.keys();
      for (let i = 0; i < extra; i += 1) {
        const next = keys.next();
        if (next.done) break;
        this.seen.delete(next.value);
      }
    }
  }

  keyFor(frame) {
    return `${frame.nodeId}:${frame.seq}:${frame.msgType}`;
  }

  consider(input, now = Date.now()) {
    this.prune(now);
    const parsed = tryDecodeFrame(input, { hmacKey: this.hmacKey });
    if (!parsed.ok) {
      this.droppedInvalid += 1;
      return { action: 'drop', reason: 'invalid', error: parsed.error };
    }
    const frame = parsed.frame;

    if (frame.nodeId === this.relayId && frame.msgType === 'RELAY_BEACON') {
      return { action: 'drop', reason: 'own_beacon', frame };
    }

    const key = this.keyFor(frame);
    if (this.seen.has(key)) {
      this.droppedDuplicate += 1;
      return { action: 'drop', reason: 'duplicate', frame };
    }
    this.seen.set(key, now);

    if (frame.hopLimit <= 0) {
      this.droppedHop += 1;
      return { action: 'drop', reason: 'hop_limit', frame };
    }

    const bytes = reencodeRelayed(frame, { hmacKey: this.hmacKey });
    this.forwardedCount += 1;
    return {
      action: 'forward',
      frame: decodeFrame(bytes, { hmacKey: this.hmacKey }),
      bytes,
    };
  }
}
