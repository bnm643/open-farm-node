# Frame specification

Version 1 (`ofn.frame.v1`) is the shared radio document for T-post sensors,
water meters, walk-over scales, stationary relays, livestock collars, and
the single farm gateway. Multi-byte integers are little-endian.

A gateway routes on the message-type tag. A water reading is never stored
as a collar position, and a collar position is never stored as a weight.

Sibling projects keep their own native documents:

- [open-irrigation-node](https://github.com/bnm643/open-irrigation-node)
  signs a meter reading in its own 112-byte packet. This network carries
  the same raw quantities (`WATER_METER`) so one gateway can log both.
- [open-virtual-fence](https://github.com/bnm643/open-virtual-fence)
  keeps fence enforcement on the collar. This network carries
  `COLLAR_POS`, `COLLAR_FENCE_ACK`, and `DOWNLINK_FENCE`.

## Radio defaults

US 902–928 MHz ISM, one private channel, spreading factor 7, 125 kHz
bandwidth, unless a site survey says otherwise. Pick a frequency that is
legal where the farm sits and write it on the gateway. This document is
not a radio grant.

Leaf nodes wake, transmit one uplink, open a short receive window for a
queued downlink, and sleep. Stationary solar relays stay in receive and
forward. Collars do not relay for each other.

## Byte layout

| Offset | Length | Field |
| --- | --- | --- |
| 0 | 2 | Magic `O` `F` (`4F 46`) |
| 2 | 1 | Version `1` |
| 3 | 1 | Message type |
| 4 | 1 | Flags |
| 5 | 1 | Hop limit, `0..3` |
| 6 | 4 | Origin node id, `uint32` |
| 10 | 2 | Sequence, `uint16` |
| 12 | 1 | Payload length |
| 13 | N | Payload |
| 13+N | 2 | CRC-16/CCITT-FALSE over bytes `0 .. 12+N` |
| optional | 8 | Truncated HMAC-SHA256 when flag bit 1 is set |

CRC-16/CCITT-FALSE uses polynomial `0x1021`, init `0xFFFF`, no reflection,
xorout `0x0000`. The HMAC covers the header, payload, and CRC, then keeps
the first 8 bytes of HMAC-SHA256. Field deployments provision a unique key
per farm. The key named in the tests is a demo key.

### Flags

| Bit | Name | Meaning when set |
| --- | --- | --- |
| 0 | `RELAYED` | A stationary relay forwarded this copy |
| 1 | `HMAC` | 8-byte HMAC follows the CRC |
| 2 | `DOWNLINK` | Gateway-to-leaf message |
| 3 | `ACK_REQUESTED` | Leaf wants a downlink in the RX window |

Reserved bits must be 0.

### Message types

| Code | Name | Role |
| --- | --- | --- |
| `0x01` | `SENSOR` | T-post sensor profile |
| `0x02` | `WATER_METER` | Dial, pulse, 4–20 mA, or ditch level |
| `0x03` | `COLLAR_POS` | Collar GNSS fix |
| `0x04` | `COLLAR_FENCE_ACK` | Collar accepted or refused a fence hash |
| `0x05` | `RELAY_BEACON` | Stationary relay health |
| `0x06` | `SCALE_WEIGHT` | Walk-over weight at the water alley |
| `0x10` | `DOWNLINK_FENCE` | Versioned fence hash and corner chunk |
| `0x11` | `DOWNLINK_CONFIG` | Wake interval and radio settings |

## Payloads

### `SENSOR`

`profile:u8`, `battery_mV:u16`, `status:u8`, then:

| Profile | Code | Fields |
| --- | --- | --- |
| `soil` | 1 | `moisture_pct:u8`, `ground_temp_c_x10:i16` |
| `tank_level` | 2 | `level_mm:u16`, `method:u8` (`1` ultrasonic, `2` pressure) |
| `pump_status` | 3 | `current_mA:u16`, `pressure_ok:u8`, `running:u8` |
| `fence_gate` | 4 | `pulse_ok:u8`, `gate_open:u8`, `pulse_count:u16` |
| `weather` | 5 | `temp_c_x10:i16`, `rh_x10:u16`, `pressure_hPa_x10:u16`, `rain_tips:u16`, `wind_dm_s:u16` |
| `walk_over_scale` | 6 | `deck_kg_x10:u16`, `adc:u8` (`1` HX711, `2` ADS1232), `ble_scanner:u8`, `rfid_reader:u8` |

A `SENSOR` `walk_over_scale` report is deck health. The animal weight itself
travels as `SCALE_WEIGHT`.

### `WATER_METER`

Aligned with open-irrigation-node source and unit codes so a shared gateway
can log both formats.

`source:u8`, `unit:u8`, `value:i32`, `battery_mV:u16`, `status:u16`

Sources: `0` camera totalizer, `1` pulse totalizer, `2` 4–20 mA, `3` level
head. Units: `0` US gallons, `1` cubic feet, `2` milli-acre-feet, `3`
milli-cfs, `4` millimeters, `5` pulses, `6` microamperes. Prefer raw
pulses, microamperes, and millimeters on the wire.

### `COLLAR_POS`

`lat_e7:i32`, `lon_e7:i32`, `alt_m:i16`, `hdop_x10:u8`, `battery_pct:u8`,
`fence_hash:8`, `zone:u8`, `fence_version:u16`

Zones: `0` inside, `1` warning, `2` outside, `3` no fix.

### `COLLAR_FENCE_ACK`

`fence_version:u32`, `fence_hash:8`, `accepted:u8`

### `RELAY_BEACON`

`battery_mV:u16`, `uptime_s:u32`, `forwarded_count:u16`, `rssi_floor:i8`,
`hop_capacity:u8`

### `SCALE_WEIGHT`

| Field | Type | Meaning |
| --- | --- | --- |
| `id_kind` | `u8` | `0` unknown, `1` collar node id, `2` 134.2 kHz FDX-B RFID |
| `animalId` | 8 bytes | Collar id in the low bytes, or the RFID tag, hex |
| `weightTenthsKg` | `u16` | Live weight in 0.1 kg |
| `confidence` | `u8` | `0..100` estimator confidence |
| `sample_count` | `u16` | Samples kept after trim |
| `waterVisit` | `u8` | `1` if the crossing is a trough visit |
| `unix_time` | `u32` | Seconds since 1970-01-01 UTC, or `0` if unset |

The frame header still carries `nodeId` (the T-post scale box) and `seq`.

### `DOWNLINK_FENCE`

`target_node:u32`, `fence_version:u32`, `fence_hash:8`, `chunk_index:u8`,
`chunk_count:u8`, `corner_count:u8`, then up to 4 corners of
`lat_e7:i32` + `lon_e7:i32`.

The collar keeps the last valid ring until the new hash matches.
Fence enforcement lives on the collar. This frame only carries the
versioned downlink.

### `DOWNLINK_CONFIG`

`target_node:u32`, `wake_interval_s:u16`, `spreading_factor:u8`,
`tx_power_dbm:i8`, `flags:u8`, `rx_window_ms:u16`

## Relay rules

A stationary T-post relay:

1. Drops a frame that fails CRC, HMAC, or length checks.
2. Remembers `(origin nodeId, seq, msgType)` for a few minutes.
3. Drops a second copy of that key, including a copy already marked
   `RELAYED`.
4. Drops a frame whose hop limit is 0.
5. Otherwise decrements hop limit, sets `RELAYED`, recomputes CRC (and
   HMAC if a key is loaded), and transmits once.

The gateway deduplicates accepted uplinks by `(nodeId, seq)`. The first
copy wins. Later copies, direct or relayed, are duplicates.

Default leaf hop limit is 2. Default relay beacon hop limit is 1. Hop
limit never exceeds 3.

## JSON

JSON is a display of the same fields. The codec round-trips JSON and the
binary frame. Key order in JSON does not matter. The binary layout is
canonical.
