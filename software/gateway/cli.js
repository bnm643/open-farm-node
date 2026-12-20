#!/usr/bin/env node
// SPDX-License-Identifier: LicenseRef-MITNC-1.0

import { DEMO_HMAC_KEY, encodeFrame } from '../codec/index.js';
import { FarmGateway } from './index.js';

const gw = new FarmGateway({
  hmacKey: DEMO_HMAC_KEY,
  nodes: {
    1001: { label: 'soil-a', lon: 0.001, lat: 0.001 },
  },
});

const bytes = encodeFrame(
  {
    msgType: 'SENSOR',
    nodeId: 1001,
    seq: 1,
    payload: {
      profile: 'soil',
      battery_mV: 3280,
      status: 0,
      moisture_pct: 27,
      ground_temp_c_x10: 84,
    },
  },
  { hmacKey: DEMO_HMAC_KEY },
);

console.log(JSON.stringify(gw.ingest(bytes), null, 2));
console.log(JSON.stringify(gw.exportGeoJSON(), null, 2));
