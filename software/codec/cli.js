#!/usr/bin/env node
// SPDX-License-Identifier: LicenseRef-MITNC-1.0

import { DEMO_HMAC_KEY, encodeFrame, decodeToJson, toHex } from './index.js';

const demo = {
  msgType: 'SENSOR',
  nodeId: 1001,
  seq: 1,
  hopLimit: 2,
  payload: {
    profile: 'soil',
    battery_mV: 3280,
    status: 0,
    moisture_pct: 27,
    ground_temp_c_x10: 84,
  },
};

const bytes = encodeFrame(demo, { hmacKey: DEMO_HMAC_KEY });
console.log(toHex(bytes));
console.log(JSON.stringify(decodeToJson(bytes, { hmacKey: DEMO_HMAC_KEY }), null, 2));
