// SPDX-License-Identifier: LicenseRef-MITNC-1.0

import {
  DOWNLINK_TYPES,
  ROLE_FOR_MSG,
  UPLINK_TYPES,
  tryDecodeFrame,
} from '../codec/index.js';
import { DownlinkQueue } from './downlink.js';
import { frameToFeature, toFeatureCollection, toNdjson } from './geojson.js';
import { ScaleVisitLog } from './scale-log.js';

export class FarmGateway {
  constructor({
    nodes = {},
    hmacKey,
    requireHmac = false,
    dedupTtlMs = 10 * 60 * 1000,
    scale = {},
  } = {}) {
    this.nodes = nodes;
    this.hmacKey = hmacKey;
    this.requireHmac = requireHmac;
    this.dedupTtlMs = dedupTtlMs;
    this.seen = new Map();
    this.records = [];
    this.features = [];
    this.byType = new Map();
    this.downlinks = new DownlinkQueue({ hmacKey });
    this.scaleLog = new ScaleVisitLog(scale);
    this.rejected = 0;
    this.duplicates = 0;
  }

  prune(now) {
    for (const [key, ts] of this.seen) {
      if (now - ts > this.dedupTtlMs) this.seen.delete(key);
    }
  }

  queueDownlink(nodeId, frame) {
    return this.downlinks.enqueue(nodeId, frame);
  }

  ingest(input, { arrivalTime = Date.now(), rssi = null } = {}) {
    this.prune(arrivalTime);
    const parsed = tryDecodeFrame(input, {
      hmacKey: this.hmacKey,
      requireHmac: this.requireHmac,
    });
    if (!parsed.ok) {
      this.rejected += 1;
      return { accepted: false, reason: 'malformed', error: parsed.error };
    }
    const frame = parsed.frame;

    if (DOWNLINK_TYPES.includes(frame.msgType)) {
      this.rejected += 1;
      return { accepted: false, reason: 'downlink_echo', frame };
    }
    if (!UPLINK_TYPES.includes(frame.msgType)) {
      this.rejected += 1;
      return { accepted: false, reason: 'unknown_route', frame };
    }

    const key = `${frame.nodeId}:${frame.seq}`;
    if (this.seen.has(key)) {
      this.duplicates += 1;
      return { accepted: false, reason: 'duplicate', duplicate: true, frame };
    }
    this.seen.set(key, arrivalTime);

    const channel = ROLE_FOR_MSG[frame.msgType];
    if (!this.byType.has(frame.msgType)) this.byType.set(frame.msgType, []);
    this.byType.get(frame.msgType).push(frame);

    const record = {
      arrivalTime,
      rssi,
      channel,
      ...frame,
      bytes: undefined,
    };
    this.records.push(record);

    const feature = frameToFeature(frame, { nodes: this.nodes, arrivalTime, rssi });
    this.features.push(feature);

    if (frame.msgType === 'SCALE_WEIGHT') {
      this.scaleLog.record(frame.payload, {
        nodeId: frame.nodeId,
        seq: frame.seq,
        arrivalTime,
      });
    }

    const downlink = this.downlinks.takeForUplink(frame.nodeId);
    return {
      accepted: true,
      frame,
      channel,
      feature,
      downlink,
    };
  }

  exportGeoJSON() {
    return toFeatureCollection(this.features);
  }

  exportNDJSON() {
    return toNdjson(
      this.records.map((row) => ({
        arrivalTime: row.arrivalTime,
        rssi: row.rssi,
        channel: row.channel,
        msgType: row.msgType,
        nodeId: row.nodeId,
        seq: row.seq,
        payload: row.payload,
      })),
    );
  }

  scaleSummary() {
    return this.scaleLog.summary();
  }

  scaleAlerts(options) {
    return this.scaleLog.alerts(options);
  }
}
