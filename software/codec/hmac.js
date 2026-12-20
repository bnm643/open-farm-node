// SPDX-License-Identifier: LicenseRef-MITNC-1.0

import { createHmac, timingSafeEqual } from 'node:crypto';
import { HMAC_LEN } from './constants.js';

export function hmacTrunc8(key, data) {
  if (key == null || key === '') {
    throw new Error('HMAC key is required');
  }
  const digest = createHmac('sha256', key).update(data).digest();
  return digest.subarray(0, HMAC_LEN);
}

export function hmacEqual(a, b) {
  if (!(a instanceof Uint8Array) || !(b instanceof Uint8Array)) return false;
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
