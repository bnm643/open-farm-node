// SPDX-License-Identifier: LicenseRef-MITNC-1.0

export const MAGIC_0 = 0x4f; // 'O'
export const MAGIC_1 = 0x46; // 'F'
export const PROTOCOL_VERSION = 1;
export const HEADER_LEN = 13;
export const CRC_LEN = 2;
export const HMAC_LEN = 8;
export const MAX_PAYLOAD = 220;
export const MAX_HOP = 3;
export const DEFAULT_LEAF_HOP = 2;
export const DEFAULT_RELAY_HOP = 1;
export const BROADCAST_NODE_ID = 0xffffffff;

export const MSG = Object.freeze({
  SENSOR: 0x01,
  WATER_METER: 0x02,
  COLLAR_POS: 0x03,
  COLLAR_FENCE_ACK: 0x04,
  RELAY_BEACON: 0x05,
  SCALE_WEIGHT: 0x06,
  DOWNLINK_FENCE: 0x10,
  DOWNLINK_CONFIG: 0x11,
});

export const MSG_NAME = Object.freeze({
  [MSG.SENSOR]: 'SENSOR',
  [MSG.WATER_METER]: 'WATER_METER',
  [MSG.COLLAR_POS]: 'COLLAR_POS',
  [MSG.COLLAR_FENCE_ACK]: 'COLLAR_FENCE_ACK',
  [MSG.RELAY_BEACON]: 'RELAY_BEACON',
  [MSG.SCALE_WEIGHT]: 'SCALE_WEIGHT',
  [MSG.DOWNLINK_FENCE]: 'DOWNLINK_FENCE',
  [MSG.DOWNLINK_CONFIG]: 'DOWNLINK_CONFIG',
});

export const MSG_BY_NAME = Object.freeze(
  Object.fromEntries(Object.entries(MSG_NAME).map(([code, name]) => [name, Number(code)])),
);

export const FLAG = Object.freeze({
  RELAYED: 1 << 0,
  HMAC: 1 << 1,
  DOWNLINK: 1 << 2,
  ACK_REQUESTED: 1 << 3,
});

export const FLAG_MASK = FLAG.RELAYED | FLAG.HMAC | FLAG.DOWNLINK | FLAG.ACK_REQUESTED;

export const SENSOR_PROFILE = Object.freeze({
  soil: 1,
  tank_level: 2,
  pump_status: 3,
  fence_gate: 4,
  weather: 5,
  walk_over_scale: 6,
});

export const SENSOR_PROFILE_NAME = Object.freeze({
  1: 'soil',
  2: 'tank_level',
  3: 'pump_status',
  4: 'fence_gate',
  5: 'weather',
  6: 'walk_over_scale',
});

export const WATER_SOURCE = Object.freeze({
  camera_totalizer: 0,
  pulse_totalizer: 1,
  current_4_20: 2,
  level_head: 3,
});

export const WATER_SOURCE_NAME = Object.freeze({
  0: 'camera_totalizer',
  1: 'pulse_totalizer',
  2: 'current_4_20',
  3: 'level_head',
});

export const WATER_UNIT = Object.freeze({
  us_gallons: 0,
  cubic_feet: 1,
  milli_acre_feet: 2,
  milli_cfs: 3,
  millimeters: 4,
  pulses: 5,
  microamperes: 6,
});

export const WATER_UNIT_NAME = Object.freeze({
  0: 'us_gallons',
  1: 'cubic_feet',
  2: 'milli_acre_feet',
  3: 'milli_cfs',
  4: 'millimeters',
  5: 'pulses',
  6: 'microamperes',
});

export const TANK_METHOD = Object.freeze({
  ultrasonic: 1,
  pressure: 2,
});

export const TANK_METHOD_NAME = Object.freeze({
  1: 'ultrasonic',
  2: 'pressure',
});

export const COLLAR_ZONE = Object.freeze({
  inside: 0,
  warning: 1,
  outside: 2,
  no_fix: 3,
});

export const COLLAR_ZONE_NAME = Object.freeze({
  0: 'inside',
  1: 'warning',
  2: 'outside',
  3: 'no_fix',
});

export const ROLE_FOR_MSG = Object.freeze({
  SENSOR: 'sensor',
  WATER_METER: 'water_meter',
  COLLAR_POS: 'collar_pos',
  COLLAR_FENCE_ACK: 'collar_pos',
  RELAY_BEACON: 'relay_beacon',
  SCALE_WEIGHT: 'walk_over_scale',
  DOWNLINK_FENCE: 'downlink_fence',
  DOWNLINK_CONFIG: 'downlink_config',
});

export const UPLINK_TYPES = Object.freeze([
  'SENSOR',
  'WATER_METER',
  'COLLAR_POS',
  'COLLAR_FENCE_ACK',
  'RELAY_BEACON',
  'SCALE_WEIGHT',
]);

export const ANIMAL_ID_KIND = Object.freeze({
  unknown: 0,
  collar: 1,
  rfid: 2,
});

export const ANIMAL_ID_KIND_NAME = Object.freeze({
  0: 'unknown',
  1: 'collar',
  2: 'rfid',
});

export const DOWNLINK_TYPES = Object.freeze(['DOWNLINK_FENCE', 'DOWNLINK_CONFIG']);

export const DEMO_HMAC_KEY = 'open-farm-node-demo-hmac-key';
