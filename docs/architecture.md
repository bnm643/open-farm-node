# Architecture

One farm, one LoRa channel, one gateway. T-post sensors, water meters,
walk-over scales, and livestock collars sleep. Optional solar relays sit
on ridges and stay awake. The gateway backhauls through one Starlink
terminal or a sleeping cellular modem.

A concrete low-power solar/LTE-M gateway is a LILYGO T-SIM7080G-S3
(ESP32-S3 + SIM7080G LTE-M / NB-IoT + GNSS) with an add-on SX1262 LoRa
module, since the board has no onboard LoRa. The same board also works as
a standalone isolated node for a distant stock tank or headgate miles
outside farm LoRa range. See [BOM](bom.md#sleeping-lte-m-cellular-gateway).

```mermaid
flowchart TB
  subgraph leaves ["Sleeping leaf nodes"]
    sensor["T-post sensor profiles"]
    meter["Water meter"]
    scale["Walk-over scale at the trough alley"]
    collar["Livestock collar"]
  end

  relay["Stationary solar T-post relay"]
  gw["Single farm gateway"]
  star["Starlink Mini or cellular uplink"]
  map["GeoJSON / NDJSON map layer"]

  sensor -->|"SENSOR / SCALE_WEIGHT"| gw
  meter -->|"WATER_METER"| gw
  collar -->|"COLLAR_POS"| gw
  sensor --> relay
  meter --> relay
  scale --> relay
  collar --> relay
  relay -->|"forward once"| gw
  gw --> star --> map
  gw -->|"DOWNLINK_FENCE / DOWNLINK_CONFIG"| collar
  gw -->|"DOWNLINK_CONFIG"| sensor
```

## Node roles

**Sleeping leaf.** Wake, sample, transmit, listen briefly, sleep. A leaf
does not forward another node's packet. That rule covers T-post sensors,
water meters, walk-over scales, and collars.

**Stationary solar relay.** A larger rigid ETFE panel and 2× 26650 LiFePO4
so the radio can stay in receive. Place it on a ridge or a high fence post
that can hear both a hollow and the gateway. It forwards each origin
packet once and drops duplicates. Collars stay asleep; the relay spends
the receive current.

**Single farm gateway.** An outdoor 8-channel LoRaWAN/LoRa gateway, or a
Heltec / RAK bridge on a bench. It decodes frames, routes by message type,
deduplicates `(nodeId, seq)`, writes GeoJSON, and queues downlinks for the
next leaf uplink window.

## Pairing with sibling projects

Water meters pair with
[open-irrigation-node](https://github.com/bnm643/open-irrigation-node).
That project owns dial cameras, pulse and 4–20 mA reads, and ditch-level
flow math. This project carries those raw quantities as `WATER_METER` and
can share the same gateway.

Collars pair with
[open-virtual-fence](https://github.com/bnm643/open-virtual-fence).
That project owns the polygon editor and fence enforcement on the collar.
This project carries position, fence acks, and versioned fence downlinks.

A walk-over scale can identify an animal by the collar's BLE beacon or by
a 134.2 kHz FDX-B ear tag. The weight is a farm telemetry record. It is
not a legal-for-trade weight.

## Collar boundary

`open-farm-node` handles radio, telemetry, scale, and gateway framing.
Fence enforcement lives on the collar (`open-virtual-fence`).
