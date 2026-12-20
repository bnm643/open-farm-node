// SPDX-License-Identifier: LicenseRef-MITNC-1.0

export const samples = {
  sensorSoil: {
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
  },
  sensorTank: {
    msgType: 'SENSOR',
    nodeId: 1002,
    seq: 2,
    payload: {
      profile: 'tank_level',
      battery_mV: 3301,
      status: 0,
      level_mm: 1420,
      method: 'ultrasonic',
    },
  },
  sensorPump: {
    msgType: 'SENSOR',
    nodeId: 1003,
    seq: 3,
    payload: {
      profile: 'pump_status',
      battery_mV: 3290,
      status: 0,
      current_mA: 18400,
      pressure_ok: true,
      running: true,
    },
  },
  sensorFence: {
    msgType: 'SENSOR',
    nodeId: 1004,
    seq: 4,
    payload: {
      profile: 'fence_gate',
      battery_mV: 3275,
      status: 0,
      pulse_ok: true,
      gate_open: false,
      pulse_count: 18,
    },
  },
  sensorWeather: {
    msgType: 'SENSOR',
    nodeId: 1005,
    seq: 5,
    payload: {
      profile: 'weather',
      battery_mV: 3310,
      status: 0,
      temp_c_x10: 215,
      rh_x10: 410,
      pressure_hPa_x10: 10132,
      rain_tips: 3,
      wind_dm_s: 42,
    },
  },
  sensorScaleDeck: {
    msgType: 'SENSOR',
    nodeId: 1006,
    seq: 6,
    payload: {
      profile: 'walk_over_scale',
      battery_mV: 3260,
      status: 0,
      deck_kg_x10: 0,
      adc: 1,
      ble_scanner: true,
      rfid_reader: true,
    },
  },
  waterMeter: {
    msgType: 'WATER_METER',
    nodeId: 2001,
    seq: 7,
    payload: {
      source: 'pulse_totalizer',
      unit: 'pulses',
      value: 48211,
      battery_mV: 3310,
      status: 0,
    },
  },
  collarPos: {
    msgType: 'COLLAR_POS',
    nodeId: 3001,
    seq: 8,
    payload: {
      lat_e7: 1000000,
      lon_e7: 2000000,
      alt_m: 12,
      hdop_x10: 9,
      battery_pct: 81,
      fence_hash: 'aabbccddeeff0011',
      zone: 'inside',
      fence_version: 4,
    },
  },
  collarAck: {
    msgType: 'COLLAR_FENCE_ACK',
    nodeId: 3001,
    seq: 9,
    payload: {
      fence_version: 4,
      fence_hash: 'aabbccddeeff0011',
      accepted: true,
    },
  },
  relayBeacon: {
    msgType: 'RELAY_BEACON',
    nodeId: 4001,
    seq: 10,
    hopLimit: 1,
    payload: {
      battery_mV: 3340,
      uptime_s: 86400,
      forwarded_count: 12,
      rssi_floor: -118,
      hop_capacity: 1,
    },
  },
  scaleWeight: {
    msgType: 'SCALE_WEIGHT',
    nodeId: 1006,
    seq: 11,
    payload: {
      id_kind: 'collar',
      animalId: '0000000000000bb9',
      weightTenthsKg: 4523,
      confidence: 88,
      sample_count: 24,
      waterVisit: true,
      unix_time: 1735689600,
    },
  },
  downlinkFence: {
    msgType: 'DOWNLINK_FENCE',
    nodeId: 1,
    seq: 12,
    hopLimit: 2,
    payload: {
      target_node: 3001,
      fence_version: 5,
      fence_hash: '1122334455667788',
      chunk_index: 0,
      chunk_count: 1,
      corners: [
        { lat_e7: 1000000, lon_e7: 2000000 },
        { lat_e7: 1001000, lon_e7: 2000000 },
        { lat_e7: 1001000, lon_e7: 2001000 },
      ],
    },
  },
  downlinkConfig: {
    msgType: 'DOWNLINK_CONFIG',
    nodeId: 1,
    seq: 13,
    payload: {
      target_node: 1001,
      wake_interval_s: 900,
      spreading_factor: 7,
      tx_power_dbm: 14,
      flags: 0,
      rx_window_ms: 800,
    },
  },
};

export function walkSeries({
  weightKg = 452.3,
  samples = 30,
  periodMs = 80,
  noise = 1.2,
  startMs = 1_735_689_600_000,
} = {}) {
  const series = [];
  for (let i = 0; i < samples; i += 1) {
    const t = startMs + i * periodMs;
    let kg = 0.4;
    if (i >= 4 && i <= samples - 5) {
      const wobble = Math.sin(i * 0.7) * noise;
      kg = weightKg + wobble;
    } else if (i === 3 || i === samples - 4) {
      kg = weightKg * 0.45;
    }
    series.push({ t, kg });
  }
  return series;
}
