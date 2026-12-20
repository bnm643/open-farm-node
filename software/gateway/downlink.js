// SPDX-License-Identifier: LicenseRef-MITNC-1.0

import { encodeFrame } from '../codec/codec.js';

export class DownlinkQueue {
  constructor({ hmacKey } = {}) {
    this.hmacKey = hmacKey;
    this.queues = new Map();
  }

  enqueue(nodeId, frame) {
    const id = Number(nodeId);
    if (!this.queues.has(id)) this.queues.set(id, []);
    this.queues.get(id).push(frame);
    return this.queues.get(id).length;
  }

  peek(nodeId) {
    const q = this.queues.get(Number(nodeId));
    return q && q.length ? q[0] : null;
  }

  dequeue(nodeId) {
    const id = Number(nodeId);
    const q = this.queues.get(id);
    if (!q || q.length === 0) return null;
    const frame = q.shift();
    if (q.length === 0) this.queues.delete(id);
    return frame;
  }

  takeForUplink(nodeId) {
    const frame = this.dequeue(nodeId);
    if (!frame) return null;
    const bytes = encodeFrame(frame, { hmacKey: this.hmacKey });
    return { frame, bytes };
  }

  size(nodeId) {
    if (nodeId == null) {
      let n = 0;
      for (const q of this.queues.values()) n += q.length;
      return n;
    }
    return this.queues.get(Number(nodeId))?.length ?? 0;
  }
}
