// SPDX-License-Identifier: LicenseRef-MITNC-1.0

import {
  CRC_LEN,
  DEFAULT_LEAF_HOP,
  DOWNLINK_TYPES,
  FLAG,
  FLAG_MASK,
  HEADER_LEN,
  HMAC_LEN,
  MAGIC_0,
  MAGIC_1,
  MAX_HOP,
  MAX_PAYLOAD,
  MSG_BY_NAME,
  MSG_NAME,
  PROTOCOL_VERSION,
  ROLE_FOR_MSG,
} from './constants.js';
import { asUint8Array, toHex } from './bytes.js';
import { crc16Ccitt } from './crc.js';
import { hmacEqual, hmacTrunc8 } from './hmac.js';
import { decodePayload, encodePayload } from './payload.js';

export class FrameError extends Error {
  constructor(message) {
    super(message);
    this.name = 'FrameError';
  }
}

function msgCode(msgType) {
  if (typeof msgType === 'number') {
    if (!MSG_NAME[msgType]) throw new FrameError(`unknown message type ${msgType}`);
    return msgType;
  }
  if (typeof msgType === 'string' && MSG_BY_NAME[msgType] != null) {
    return MSG_BY_NAME[msgType];
  }
  throw new FrameError(`unknown message type ${msgType}`);
}

function flagsToByte(flags = {}) {
  if (typeof flags === 'number') {
    if ((flags & ~FLAG_MASK) !== 0) throw new FrameError('reserved flag bits must be 0');
    return flags;
  }
  let value = 0;
  if (flags.relayed) value |= FLAG.RELAYED;
  if (flags.hmac) value |= FLAG.HMAC;
  if (flags.downlink) value |= FLAG.DOWNLINK;
  if (flags.ackRequested) value |= FLAG.ACK_REQUESTED;
  return value;
}

function flagsFromByte(value) {
  return {
    relayed: Boolean(value & FLAG.RELAYED),
    hmac: Boolean(value & FLAG.HMAC),
    downlink: Boolean(value & FLAG.DOWNLINK),
    ackRequested: Boolean(value & FLAG.ACK_REQUESTED),
  };
}

function requireInt(name, value, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new FrameError(`${name} must be an integer in ${min}..${max}`);
  }
  return value;
}

export function encodeFrame(frame, { hmacKey } = {}) {
  const msgType = msgCode(frame.msgType);
  const msgName = MSG_NAME[msgType];
  const payload = encodePayload(msgType, frame.payload ?? {});
  if (payload.length > MAX_PAYLOAD) {
    throw new FrameError(`payload longer than ${MAX_PAYLOAD} bytes`);
  }

  const wantHmac = Boolean(hmacKey) || Boolean(frame.flags?.hmac);
  if (wantHmac && !hmacKey) {
    throw new FrameError('HMAC flag set but no hmacKey provided');
  }

  let flags = flagsToByte(frame.flags ?? {});
  if (DOWNLINK_TYPES.includes(msgName)) flags |= FLAG.DOWNLINK;
  if (wantHmac) flags |= FLAG.HMAC;
  else flags &= ~FLAG.HMAC;

  const hopLimit = requireInt('hopLimit', frame.hopLimit ?? DEFAULT_LEAF_HOP, 0, MAX_HOP);
  const nodeId = requireInt('nodeId', frame.nodeId, 0, 0xffffffff);
  const seq = requireInt('seq', frame.seq, 0, 0xffff);
  const version = requireInt('version', frame.version ?? PROTOCOL_VERSION, PROTOCOL_VERSION, PROTOCOL_VERSION);

  const header = new Uint8Array(HEADER_LEN);
  header[0] = MAGIC_0;
  header[1] = MAGIC_1;
  header[2] = version;
  header[3] = msgType;
  header[4] = flags;
  header[5] = hopLimit;
  header[6] = nodeId & 0xff;
  header[7] = (nodeId >>> 8) & 0xff;
  header[8] = (nodeId >>> 16) & 0xff;
  header[9] = (nodeId >>> 24) & 0xff;
  header[10] = seq & 0xff;
  header[11] = (seq >>> 8) & 0xff;
  header[12] = payload.length;

  const body = new Uint8Array(HEADER_LEN + payload.length);
  body.set(header, 0);
  body.set(payload, HEADER_LEN);
  const crc = crc16Ccitt(body);

  const total = body.length + CRC_LEN + (wantHmac ? HMAC_LEN : 0);
  const out = new Uint8Array(total);
  out.set(body, 0);
  out[body.length] = crc & 0xff;
  out[body.length + 1] = (crc >>> 8) & 0xff;

  if (wantHmac) {
    const mac = hmacTrunc8(hmacKey, out.subarray(0, body.length + CRC_LEN));
    out.set(mac, body.length + CRC_LEN);
  }
  return out;
}

export function decodeFrame(input, { hmacKey, requireHmac = false } = {}) {
  const bytes = asUint8Array(input);
  if (bytes.length < HEADER_LEN + CRC_LEN) {
    throw new FrameError('frame too short');
  }
  if (bytes[0] !== MAGIC_0 || bytes[1] !== MAGIC_1) {
    throw new FrameError('bad magic');
  }
  if (bytes[2] !== PROTOCOL_VERSION) {
    throw new FrameError(`unsupported version ${bytes[2]}`);
  }
  const msgType = bytes[3];
  const msgName = MSG_NAME[msgType];
  if (!msgName) throw new FrameError(`unknown message type ${msgType}`);

  const flagsByte = bytes[4];
  if ((flagsByte & ~FLAG_MASK) !== 0) {
    throw new FrameError('reserved flag bits must be 0');
  }
  const flags = flagsFromByte(flagsByte);
  const hopLimit = bytes[5];
  if (hopLimit > MAX_HOP) throw new FrameError(`hopLimit ${hopLimit} exceeds ${MAX_HOP}`);

  const nodeId = (bytes[6] | (bytes[7] << 8) | (bytes[8] << 16) | (bytes[9] << 24)) >>> 0;
  const seq = bytes[10] | (bytes[11] << 8);
  const payloadLen = bytes[12];
  if (payloadLen > MAX_PAYLOAD) throw new FrameError('payload length exceeds maximum');

  const hmacPresent = flags.hmac;
  if (requireHmac && !hmacPresent) throw new FrameError('HMAC required');
  const expected = HEADER_LEN + payloadLen + CRC_LEN + (hmacPresent ? HMAC_LEN : 0);
  if (bytes.length !== expected) {
    throw new FrameError(`length mismatch: got ${bytes.length}, expected ${expected}`);
  }

  const bodyEnd = HEADER_LEN + payloadLen;
  const crcGot = bytes[bodyEnd] | (bytes[bodyEnd + 1] << 8);
  const crcWant = crc16Ccitt(bytes.subarray(0, bodyEnd));
  if (crcGot !== crcWant) throw new FrameError('CRC mismatch');

  if (hmacPresent) {
    if (!hmacKey) throw new FrameError('HMAC present but no hmacKey provided');
    const macGot = bytes.subarray(bodyEnd + CRC_LEN, bodyEnd + CRC_LEN + HMAC_LEN);
    const macWant = hmacTrunc8(hmacKey, bytes.subarray(0, bodyEnd + CRC_LEN));
    if (!hmacEqual(macGot, macWant)) throw new FrameError('HMAC mismatch');
  }

  if (DOWNLINK_TYPES.includes(msgName) && !flags.downlink) {
    throw new FrameError('downlink message missing DOWNLINK flag');
  }
  if (!DOWNLINK_TYPES.includes(msgName) && flags.downlink) {
    throw new FrameError('uplink message must not set DOWNLINK flag');
  }

  let payload;
  try {
    payload = decodePayload(msgType, bytes.subarray(HEADER_LEN, bodyEnd));
  } catch (err) {
    throw new FrameError(err.message);
  }

  return {
    version: bytes[2],
    msgType: msgName,
    msgCode: msgType,
    role: ROLE_FOR_MSG[msgName],
    flags,
    hopLimit,
    nodeId,
    seq,
    payload,
    crc: crcGot,
    hmac: hmacPresent ? toHex(bytes.subarray(bodyEnd + CRC_LEN)) : null,
    bytes,
  };
}

export function tryDecodeFrame(input, options) {
  try {
    return { ok: true, frame: decodeFrame(input, options) };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export function frameToJson(frame) {
  return {
    version: frame.version ?? PROTOCOL_VERSION,
    msgType: typeof frame.msgType === 'number' ? MSG_NAME[frame.msgType] : frame.msgType,
    role: frame.role ?? ROLE_FOR_MSG[typeof frame.msgType === 'number' ? MSG_NAME[frame.msgType] : frame.msgType],
    flags: typeof frame.flags === 'number' ? flagsFromByte(frame.flags) : { ...frame.flags },
    hopLimit: frame.hopLimit,
    nodeId: frame.nodeId,
    seq: frame.seq,
    payload: frame.payload,
  };
}

export function jsonToFrame(obj) {
  if (obj == null || typeof obj !== 'object') throw new FrameError('JSON frame must be an object');
  const msgType = typeof obj.msgType === 'string' ? obj.msgType : MSG_NAME[obj.msgType];
  if (!msgType) throw new FrameError('JSON frame missing msgType');
  return {
    version: obj.version ?? PROTOCOL_VERSION,
    msgType,
    flags: obj.flags ?? {},
    hopLimit: obj.hopLimit ?? DEFAULT_LEAF_HOP,
    nodeId: obj.nodeId,
    seq: obj.seq,
    payload: obj.payload ?? {},
  };
}

export function encodeJson(obj, options) {
  return encodeFrame(jsonToFrame(obj), options);
}

export function decodeToJson(input, options) {
  return frameToJson(decodeFrame(input, options));
}

export function reencodeRelayed(frame, { hmacKey } = {}) {
  if (frame.hopLimit <= 0) throw new FrameError('cannot relay a frame with hopLimit 0');
  return encodeFrame(
    {
      version: frame.version,
      msgType: frame.msgType,
      flags: { ...frame.flags, relayed: true, hmac: Boolean(hmacKey) || Boolean(frame.flags?.hmac) },
      hopLimit: frame.hopLimit - 1,
      nodeId: frame.nodeId,
      seq: frame.seq,
      payload: frame.payload,
    },
    { hmacKey },
  );
}
