// SPDX-License-Identifier: LicenseRef-MITNC-1.0

import {
  ANIMAL_ID_KIND,
  ANIMAL_ID_KIND_NAME,
  COLLAR_ZONE,
  COLLAR_ZONE_NAME,
  MSG,
  SENSOR_PROFILE,
  SENSOR_PROFILE_NAME,
  TANK_METHOD,
  TANK_METHOD_NAME,
  WATER_SOURCE,
  WATER_SOURCE_NAME,
  WATER_UNIT,
  WATER_UNIT_NAME,
} from './constants.js';
import { ByteReader, ByteWriter, hashToBytes, toHex } from './bytes.js';

function requireInt(name, value, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be an integer in ${min}..${max}`);
  }
  return value;
}

function requireBoolByte(name, value) {
  if (value === true || value === 1) return 1;
  if (value === false || value === 0) return 0;
  throw new Error(`${name} must be 0/1 or boolean`);
}

function profileCode(profile) {
  if (typeof profile === 'number') {
    if (!SENSOR_PROFILE_NAME[profile]) throw new Error(`unknown sensor profile ${profile}`);
    return profile;
  }
  if (typeof profile === 'string' && SENSOR_PROFILE[profile] != null) {
    return SENSOR_PROFILE[profile];
  }
  throw new Error(`unknown sensor profile ${profile}`);
}

function waterSourceCode(source) {
  if (typeof source === 'number') {
    if (WATER_SOURCE_NAME[source] == null) throw new Error(`unknown water source ${source}`);
    return source;
  }
  if (typeof source === 'string' && WATER_SOURCE[source] != null) return WATER_SOURCE[source];
  throw new Error(`unknown water source ${source}`);
}

function waterUnitCode(unit) {
  if (typeof unit === 'number') {
    if (WATER_UNIT_NAME[unit] == null) throw new Error(`unknown water unit ${unit}`);
    return unit;
  }
  if (typeof unit === 'string' && WATER_UNIT[unit] != null) return WATER_UNIT[unit];
  throw new Error(`unknown water unit ${unit}`);
}

function tankMethodCode(method) {
  if (typeof method === 'number') {
    if (!TANK_METHOD_NAME[method]) throw new Error(`unknown tank method ${method}`);
    return method;
  }
  if (typeof method === 'string' && TANK_METHOD[method] != null) return TANK_METHOD[method];
  throw new Error(`unknown tank method ${method}`);
}

function zoneCode(zone) {
  if (typeof zone === 'number') {
    if (COLLAR_ZONE_NAME[zone] == null) throw new Error(`unknown collar zone ${zone}`);
    return zone;
  }
  if (typeof zone === 'string' && COLLAR_ZONE[zone] != null) return COLLAR_ZONE[zone];
  throw new Error(`unknown collar zone ${zone}`);
}

export function encodePayload(msgType, payload) {
  if (payload == null || typeof payload !== 'object') {
    throw new Error('payload object is required');
  }
  const w = new ByteWriter();
  switch (msgType) {
    case MSG.SENSOR:
      encodeSensor(w, payload);
      break;
    case MSG.WATER_METER:
      encodeWaterMeter(w, payload);
      break;
    case MSG.COLLAR_POS:
      encodeCollarPos(w, payload);
      break;
    case MSG.COLLAR_FENCE_ACK:
      encodeCollarFenceAck(w, payload);
      break;
    case MSG.RELAY_BEACON:
      encodeRelayBeacon(w, payload);
      break;
    case MSG.SCALE_WEIGHT:
      encodeScaleWeight(w, payload);
      break;
    case MSG.DOWNLINK_FENCE:
      encodeDownlinkFence(w, payload);
      break;
    case MSG.DOWNLINK_CONFIG:
      encodeDownlinkConfig(w, payload);
      break;
    default:
      throw new Error(`unknown message type ${msgType}`);
  }
  return w.toUint8Array();
}

export function decodePayload(msgType, bytes) {
  const r = new ByteReader(bytes);
  let payload;
  switch (msgType) {
    case MSG.SENSOR:
      payload = decodeSensor(r);
      break;
    case MSG.WATER_METER:
      payload = decodeWaterMeter(r);
      break;
    case MSG.COLLAR_POS:
      payload = decodeCollarPos(r);
      break;
    case MSG.COLLAR_FENCE_ACK:
      payload = decodeCollarFenceAck(r);
      break;
    case MSG.RELAY_BEACON:
      payload = decodeRelayBeacon(r);
      break;
    case MSG.SCALE_WEIGHT:
      payload = decodeScaleWeight(r);
      break;
    case MSG.DOWNLINK_FENCE:
      payload = decodeDownlinkFence(r);
      break;
    case MSG.DOWNLINK_CONFIG:
      payload = decodeDownlinkConfig(r);
      break;
    default:
      throw new Error(`unknown message type ${msgType}`);
  }
  r.expectEnd();
  return payload;
}

function encodeSensor(w, p) {
  const profile = profileCode(p.profile);
  w.u8(profile);
  w.u16(requireInt('battery_mV', p.battery_mV ?? 0, 0, 65535));
  w.u8(requireInt('status', p.status ?? 0, 0, 255));
  switch (profile) {
    case SENSOR_PROFILE.soil:
      w.u8(requireInt('moisture_pct', p.moisture_pct, 0, 100));
      w.i16(requireInt('ground_temp_c_x10', p.ground_temp_c_x10, -400, 850));
      break;
    case SENSOR_PROFILE.tank_level:
      w.u16(requireInt('level_mm', p.level_mm, 0, 65535));
      w.u8(tankMethodCode(p.method));
      break;
    case SENSOR_PROFILE.pump_status:
      w.u16(requireInt('current_mA', p.current_mA, 0, 65535));
      w.u8(requireBoolByte('pressure_ok', p.pressure_ok));
      w.u8(requireBoolByte('running', p.running));
      break;
    case SENSOR_PROFILE.fence_gate:
      w.u8(requireBoolByte('pulse_ok', p.pulse_ok));
      w.u8(requireBoolByte('gate_open', p.gate_open));
      w.u16(requireInt('pulse_count', p.pulse_count ?? 0, 0, 65535));
      break;
    case SENSOR_PROFILE.weather:
      w.i16(requireInt('temp_c_x10', p.temp_c_x10, -400, 850));
      w.u16(requireInt('rh_x10', p.rh_x10, 0, 1000));
      w.u16(requireInt('pressure_hPa_x10', p.pressure_hPa_x10, 3000, 11000));
      w.u16(requireInt('rain_tips', p.rain_tips ?? 0, 0, 65535));
      w.u16(requireInt('wind_dm_s', p.wind_dm_s ?? 0, 0, 65535));
      break;
    case SENSOR_PROFILE.walk_over_scale:
      w.u16(requireInt('deck_kg_x10', p.deck_kg_x10 ?? 0, 0, 65535));
      w.u8(requireInt('adc', p.adc ?? 1, 1, 2));
      w.u8(requireBoolByte('ble_scanner', p.ble_scanner ?? true));
      w.u8(requireBoolByte('rfid_reader', p.rfid_reader ?? false));
      break;
    default:
      throw new Error(`unknown sensor profile ${profile}`);
  }
}

function decodeSensor(r) {
  const profile = r.u8();
  const name = SENSOR_PROFILE_NAME[profile];
  if (!name) throw new Error(`unknown sensor profile ${profile}`);
  const payload = {
    profile: name,
    battery_mV: r.u16(),
    status: r.u8(),
  };
  switch (profile) {
    case SENSOR_PROFILE.soil:
      payload.moisture_pct = r.u8();
      payload.ground_temp_c_x10 = r.i16();
      if (payload.moisture_pct > 100) throw new Error('moisture_pct out of range');
      break;
    case SENSOR_PROFILE.tank_level:
      payload.level_mm = r.u16();
      payload.method = TANK_METHOD_NAME[r.u8()];
      if (!payload.method) throw new Error('unknown tank method');
      break;
    case SENSOR_PROFILE.pump_status:
      payload.current_mA = r.u16();
      payload.pressure_ok = r.u8() === 1;
      payload.running = r.u8() === 1;
      break;
    case SENSOR_PROFILE.fence_gate:
      payload.pulse_ok = r.u8() === 1;
      payload.gate_open = r.u8() === 1;
      payload.pulse_count = r.u16();
      break;
    case SENSOR_PROFILE.weather:
      payload.temp_c_x10 = r.i16();
      payload.rh_x10 = r.u16();
      payload.pressure_hPa_x10 = r.u16();
      payload.rain_tips = r.u16();
      payload.wind_dm_s = r.u16();
      break;
    case SENSOR_PROFILE.walk_over_scale:
      payload.deck_kg_x10 = r.u16();
      payload.adc = r.u8();
      payload.ble_scanner = r.u8() === 1;
      payload.rfid_reader = r.u8() === 1;
      if (payload.adc !== 1 && payload.adc !== 2) throw new Error('unknown scale adc');
      break;
    default:
      throw new Error(`unknown sensor profile ${profile}`);
  }
  return payload;
}

function encodeWaterMeter(w, p) {
  w.u8(waterSourceCode(p.source));
  w.u8(waterUnitCode(p.unit));
  w.i32(requireInt('value', p.value, -2147483648, 2147483647));
  w.u16(requireInt('battery_mV', p.battery_mV ?? 0, 0, 65535));
  w.u16(requireInt('status', p.status ?? 0, 0, 65535));
}

function decodeWaterMeter(r) {
  const source = r.u8();
  const unit = r.u8();
  if (WATER_SOURCE_NAME[source] == null) throw new Error(`unknown water source ${source}`);
  if (WATER_UNIT_NAME[unit] == null) throw new Error(`unknown water unit ${unit}`);
  const status = r; // keep sequential reads explicit
  const payload = {
    source: WATER_SOURCE_NAME[source],
    unit: WATER_UNIT_NAME[unit],
    value: r.i32(),
    battery_mV: r.u16(),
    status: status.u16(),
  };
  if (payload.status > 2) throw new Error(`unknown water meter status ${payload.status}`);
  return payload;
}

function encodeCollarPos(w, p) {
  w.i32(requireInt('lat_e7', p.lat_e7, -900000000, 900000000));
  w.i32(requireInt('lon_e7', p.lon_e7, -1800000000, 1800000000));
  w.i16(requireInt('alt_m', p.alt_m ?? 0, -500, 9000));
  w.u8(requireInt('hdop_x10', p.hdop_x10 ?? 0, 0, 255));
  w.u8(requireInt('battery_pct', p.battery_pct ?? 0, 0, 100));
  w.bytes(hashToBytes(p.fence_hash ?? '0000000000000000'));
  w.u8(zoneCode(p.zone ?? 'no_fix'));
  w.u16(requireInt('fence_version', p.fence_version ?? 0, 0, 65535));
}

function decodeCollarPos(r) {
  const payload = {
    lat_e7: r.i32(),
    lon_e7: r.i32(),
    alt_m: r.i16(),
    hdop_x10: r.u8(),
    battery_pct: r.u8(),
    fence_hash: toHex(r.take(8)),
    zone: COLLAR_ZONE_NAME[r.u8()],
    fence_version: r.u16(),
  };
  if (payload.lat_e7 < -900000000 || payload.lat_e7 > 900000000) {
    throw new Error('lat_e7 out of range');
  }
  if (payload.lon_e7 < -1800000000 || payload.lon_e7 > 1800000000) {
    throw new Error('lon_e7 out of range');
  }
  if (payload.battery_pct > 100) throw new Error('battery_pct out of range');
  if (!payload.zone) throw new Error('unknown collar zone');
  return payload;
}

function encodeCollarFenceAck(w, p) {
  w.u32(requireInt('fence_version', p.fence_version, 0, 0xffffffff));
  w.bytes(hashToBytes(p.fence_hash));
  w.u8(requireBoolByte('accepted', p.accepted));
}

function decodeCollarFenceAck(r) {
  return {
    fence_version: r.u32(),
    fence_hash: toHex(r.take(8)),
    accepted: r.u8() === 1,
  };
}

function encodeRelayBeacon(w, p) {
  w.u16(requireInt('battery_mV', p.battery_mV ?? 0, 0, 65535));
  w.u32(requireInt('uptime_s', p.uptime_s ?? 0, 0, 0xffffffff));
  w.u16(requireInt('forwarded_count', p.forwarded_count ?? 0, 0, 65535));
  w.i8(requireInt('rssi_floor', p.rssi_floor ?? -120, -128, 0));
  w.u8(requireInt('hop_capacity', p.hop_capacity ?? 1, 0, 3));
}

function decodeRelayBeacon(r) {
  const payload = {
    battery_mV: r.u16(),
    uptime_s: r.u32(),
    forwarded_count: r.u16(),
    rssi_floor: r.i8(),
    hop_capacity: r.u8(),
  };
  if (payload.hop_capacity > 3) throw new Error('hop_capacity out of range');
  return payload;
}

function animalIdKindCode(kind) {
  if (typeof kind === 'number') {
    if (ANIMAL_ID_KIND_NAME[kind] == null) throw new Error(`unknown animal id kind ${kind}`);
    return kind;
  }
  if (typeof kind === 'string' && ANIMAL_ID_KIND[kind] != null) return ANIMAL_ID_KIND[kind];
  throw new Error(`unknown animal id kind ${kind}`);
}

function encodeScaleWeight(w, p) {
  const kind = animalIdKindCode(p.id_kind ?? (p.animalId ? 'collar' : 'unknown'));
  w.u8(kind);
  w.bytes(hashToBytes(normalizeAnimalId(p.animalId ?? p.animal_id ?? '0000000000000000')));
  const tenths = p.weightTenthsKg ?? p.weight_tenths_kg;
  if (tenths == null && p.weightKg != null) {
    w.u16(requireInt('weightTenthsKg', Math.round(Number(p.weightKg) * 10), 0, 65535));
  } else {
    w.u16(requireInt('weightTenthsKg', tenths, 0, 65535));
  }
  w.u8(requireInt('confidence', p.confidence, 0, 100));
  w.u16(requireInt('sample_count', p.sample_count ?? p.sampleCount, 1, 65535));
  w.u8(requireBoolByte('waterVisit', p.waterVisit ?? p.water_visit ?? false));
  w.u32(requireInt('unix_time', p.unix_time ?? p.timestamp ?? 0, 0, 0xffffffff));
}

function decodeScaleWeight(r) {
  const kind = r.u8();
  const idKind = ANIMAL_ID_KIND_NAME[kind];
  if (!idKind) throw new Error(`unknown animal id kind ${kind}`);
  const animalId = toHex(r.take(8));
  const weightTenthsKg = r.u16();
  const payload = {
    id_kind: idKind,
    animalId,
    weightTenthsKg,
    weightKg: weightTenthsKg / 10,
    confidence: r.u8(),
    sample_count: r.u16(),
    waterVisit: r.u8() === 1,
    unix_time: r.u32(),
  };
  if (payload.confidence > 100) throw new Error('confidence out of range');
  return payload;
}

function normalizeAnimalId(value) {
  if (typeof value === 'number') {
    if (!Number.isInteger(value) || value < 0 || value > 0xffffffff) {
      throw new Error('numeric animalId must be a uint32');
    }
    return value.toString(16).padStart(16, '0');
  }
  if (typeof value === 'string') {
    const hex = value.replace(/^0x/i, '').replace(/\s+/g, '');
    if (/^[0-9a-fA-F]+$/.test(hex) && hex.length <= 16) {
      return hex.padStart(16, '0');
    }
  }
  return value;
}

function encodeDownlinkFence(w, p) {
  w.u32(requireInt('target_node', p.target_node, 0, 0xffffffff));
  w.u32(requireInt('fence_version', p.fence_version, 0, 0xffffffff));
  w.bytes(hashToBytes(p.fence_hash));
  w.u8(requireInt('chunk_index', p.chunk_index ?? 0, 0, 255));
  w.u8(requireInt('chunk_count', p.chunk_count ?? 1, 1, 255));
  const corners = p.corners ?? [];
  if (!Array.isArray(corners) || corners.length > 4) {
    throw new Error('corners must be an array of at most 4 points');
  }
  w.u8(corners.length);
  for (const corner of corners) {
    w.i32(requireInt('lat_e7', corner.lat_e7, -900000000, 900000000));
    w.i32(requireInt('lon_e7', corner.lon_e7, -1800000000, 1800000000));
  }
}

function decodeDownlinkFence(r) {
  const payload = {
    target_node: r.u32(),
    fence_version: r.u32(),
    fence_hash: toHex(r.take(8)),
    chunk_index: r.u8(),
    chunk_count: r.u8(),
    corners: [],
  };
  if (payload.chunk_count < 1) throw new Error('chunk_count must be at least 1');
  const n = r.u8();
  if (n > 4) throw new Error('too many corners in chunk');
  for (let i = 0; i < n; i += 1) {
    payload.corners.push({ lat_e7: r.i32(), lon_e7: r.i32() });
  }
  return payload;
}

function encodeDownlinkConfig(w, p) {
  w.u32(requireInt('target_node', p.target_node, 0, 0xffffffff));
  w.u16(requireInt('wake_interval_s', p.wake_interval_s, 1, 65535));
  w.u8(requireInt('spreading_factor', p.spreading_factor ?? 7, 7, 12));
  w.i8(requireInt('tx_power_dbm', p.tx_power_dbm ?? 14, -9, 22));
  w.u8(requireInt('flags', p.flags ?? 0, 0, 255));
  w.u16(requireInt('rx_window_ms', p.rx_window_ms ?? 800, 50, 5000));
}

function decodeDownlinkConfig(r) {
  const payload = {
    target_node: r.u32(),
    wake_interval_s: r.u16(),
    spreading_factor: r.u8(),
    tx_power_dbm: r.i8(),
    flags: r.u8(),
    rx_window_ms: r.u16(),
  };
  if (payload.wake_interval_s < 1) throw new Error('wake_interval_s must be at least 1');
  if (payload.spreading_factor < 7 || payload.spreading_factor > 12) {
    throw new Error('spreading_factor out of range');
  }
  return payload;
}
