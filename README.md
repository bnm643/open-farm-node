# open-farm-node

A unified farm LoRa network for T-post sensors, water meters, walk-over
scales, stationary relays, and virtual-fence collars. Every uplink funnels
back to **one** Starlink or cellular gateway.

This repository is the enclosure, the versioned frame, a zero-dependency
Node.js codec and gateway, and the tests. It is not a certified radio, a
legal-for-trade scale, or a collar.

## Architecture

```mermaid
flowchart LR
  leaf["Sleeping leaves: sensors, meters, scales, collars"]
  relay["Solar T-post relay on a ridge"]
  gw["One farm gateway"]
  up["One Starlink or cellular uplink"]
  map["Farm map: GeoJSON / NDJSON"]

  leaf -->|"915 MHz LoRa"| gw
  leaf -->|"915 MHz LoRa"| relay
  relay -->|"forward once"| gw
  gw --> up --> map
```

```
  T-post sensor ----+
  water meter ------+--> optional ridge relay --> farm gateway --> Starlink / cellular
  walk-over scale --+
  livestock collar -+
```

Default radio: US 915 MHz ISM, SF7, 125 kHz, configurable. Leaves wake,
transmit, listen for a short downlink window, and sleep. Relays stay in
receive so collars do not have to.

## Node roles

| Role | Power | Job |
| --- | --- | --- |
| Sleeping leaf | 1× LiFePO4 18650/26650, small rigid ETFE panel | T-post sensor, water meter, walk-over scale, or collar |
| Stationary relay | 2× 26650 LiFePO4, larger rigid ETFE panel | Hear a hollow and forward each packet once |
| Farm gateway | Site power | Decode, dedupe, map export, downlink queue |

This repository handles radio, telemetry, scale, and gateway framing.
Fence enforcement lives on the collar in
[open-virtual-fence](https://github.com/bnm643/open-virtual-fence).
The shared tags are `COLLAR_POS`, `COLLAR_FENCE_ACK`, and `DOWNLINK_FENCE`.

## Sensor profiles

One enclosure, one radio, pluggable pigtails:

- `water_meter` — dial camera, pulse, 4–20 mA, or ultrasonic ditch level.
  Pairs with [open-irrigation-node](https://github.com/bnm643/open-irrigation-node).
- `soil` — capacitive moisture + DS18B20 ground temperature.
- `tank_level` — ultrasonic or submersible pressure.
- `pump_status` — split-core AC clamp or pressure switch.
- `fence_gate` — non-contact fence pulse detector + reed gate switch.
- `weather` — BME280/SHT4x, optional rain gauge and anemometer.
- `walk_over_scale` — four shear-beam load cells, HX711 or ADS1232, BLE
  collar scan and/or 134.2 kHz FDX-B RFID, at the water alley.

## Hardware

Parametric OpenSCAD lives in [`hardware/enclosure/`](hardware/enclosure/).
The body clamps to a studded steel T-post, the lid has a sloped face for a
rigid ETFE panel, the lid seam takes an O-ring, and sensor pigtails leave
through a bottom cable gland. Print notes are in
[`hardware/enclosure/PRINT.md`](hardware/enclosure/PRINT.md). Use ASA, or
PETG with UV protection. Never glass, never a flexing solar wrap.

Charge cutoff at or below 0 °C is mandatory in hardware (BQ25798 or an
NTC-gated LiFePO4 charger). See [`docs/bom.md`](docs/bom.md) and
[`docs/power.md`](docs/power.md).

A Starlink Mini averages about 25–40 W, or about 600–960 Wh/day if it
stays on. Size the gateway power system for that load.

For a site without Starlink power, a LILYGO T-SIM7080G-S3 + add-on SX1262
LoRa module is a low-power solar/LTE-M gateway alternative. The same board
also works as a standalone isolated node for a distant stock tank or
headgate miles outside farm LoRa range. See [`docs/bom.md`](docs/bom.md).

## Protocol

[`protocol/frame-spec.md`](protocol/frame-spec.md) defines magic `OF`,
version 1, CRC-16, optional truncated HMAC, and these tags:

`SENSOR`, `WATER_METER`, `COLLAR_POS`, `COLLAR_FENCE_ACK`, `RELAY_BEACON`,
`SCALE_WEIGHT`, `DOWNLINK_FENCE`, `DOWNLINK_CONFIG`.

Relays decrement hop limit and drop duplicates so two ridge boxes cannot
start a broadcast storm. The gateway deduplicates by `(nodeId, seq)`.

## Software

Zero-dependency Node.js ESM.

```bash
node --test
```

That runs the codec, malformed-packet, relay, gateway, GeoJSON, downlink,
and walk-over scale tests.

```bash
node software/codec/cli.js
node software/gateway/cli.js
```

The walk-over estimator is `software/codec/walk-over-scale.js`. Details
are in [`docs/walk-over-scale.md`](docs/walk-over-scale.md).

## Documents

| Read this | For |
| --- | --- |
| [Architecture](docs/architecture.md) | Roles, sibling pairing, collar boundary |
| [BOM](docs/bom.md) | Radios, power, pigtails, scale |
| [Power](docs/power.md) | Leaf, relay, cold charge, Starlink budget |
| [Walk-over scale](docs/walk-over-scale.md) | Alley deck, estimator, visit flags |
| [Frame spec](protocol/frame-spec.md) | Bytes, types, relay rules |
| [Print notes](hardware/enclosure/PRINT.md) | ASA/PETG, orientation, fit |
| [Firmware notes](firmware/README.md) | Leaf, relay, and scale loops |

## License

MIT + NO CLAUDE License (`MITNC-1.0`). Copyright (c) 2026 Contributors.
See [LICENSE](LICENSE) and [NOTICE](NOTICE).
