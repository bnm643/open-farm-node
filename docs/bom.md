# Bill of materials overview

Prices move. Treat this as a parts list, not a quote. Buy the radio band
that is legal where the farm sits.

## T-post sensor node

| Part | Why |
| --- | --- |
| Heltec WiFi LoRa 32 V3 or Heltec Wireless Tracker V2 | Bench / easy build. ESP32-S3 + SX1262. USB-C. Minimal soldering. |
| STM32WLE5 (RAK3172) or nRF52840 + SX1262 | Field v1 low-power path. |
| 1× 18650 or 26650 LiFePO4 | Sensor role. Match the holder to the cell you buy. |
| BQ25798, or a LiFePO4 charger with a fitted NTC | **Mandatory hardware charge cutoff at or below 0 °C.** A firmware-only cutoff is not enough. Do not bypass the thermistor. |
| Rigid ETFE-laminated monocrystalline panel | Sloped lid. Never glass. Never a flexing wrap. |
| M12 cable gland, 2.0 mm silicone cord, M3 inserts | Weather seal and downward pigtail exit. |
| ASA or PETG filament | See [print notes](../hardware/enclosure/PRINT.md). |

Onboard Heltec chargers are built around a 3.7 V lithium profile. Treat
them as unverified for LiFePO4. Use a LiFePO4 charger set to the cell's
charge voltage, with the cold-charge cutoff in hardware.

## Sensor pigtails

| Profile | Typical front end |
| --- | --- |
| `water_meter` | Dial camera, pulse contact, 4–20 mA loop, or ultrasonic ditch level. Pairs with open-irrigation-node. |
| `soil` | Capacitive moisture probe + DS18B20 ground-temp probe. |
| `tank_level` | Ultrasonic or submersible pressure transducer. |
| `pump_status` | Split-core AC current clamp and/or pressure switch. |
| `fence_gate` | Non-contact electric-fence pulse detector + magnetic reed gate switch. |
| `weather` | BME280 or SHT4x, optional tipping-bucket rain gauge and anemometer. |
| `walk_over_scale` | 4× shear-beam load cells in a Wheatstone bridge, HX711 or ADS1232 24-bit ADC, short-range BLE scanner and/or 134.2 kHz FDX-B LF RFID reader. |

Keep mains pump wiring in a separate enclosure from the T-post box. The
current clamp is the part that belongs on the pump lead.

## Stationary relay

Same radio family as the sensor node, plus:

- 2× 26650 LiFePO4
- Larger rigid ETFE panel
- The `role = "relay"` enclosure
- Hardware cold-charge cutoff, same rule as the sensor node

## Gateway and backhaul

| Part | Why |
| --- | --- |
| Outdoor 8-channel LoRa gateway, or Heltec / RAK bridge | Hears the farm channel. |
| Starlink Mini, or a cellular modem that sleeps between posts | One uplink for the whole farm. |
| Gateway power budget | A Starlink Mini averages about 25–40 W. Left on all day that is about 600–960 Wh/day. Size AC or off-grid solar for that load. A node-sized panel will not run it. |

A cellular modem that stays attached all day spends more energy than the
leaf nodes. Power it down between posts when the log can wait.

### Sleeping LTE-M cellular gateway

Low-power alternative to a Starlink terminal for a site that can wait
between posts.

| Part | Why |
| --- | --- |
| LILYGO T-SIM7080G-S3 | ESP32-S3 + SIM7080G LTE-M / NB-IoT modem + GNSS on one board. Sleeps between posts. |
| Add-on SX1262 915 MHz LoRa module | The T-SIM7080G-S3 has no onboard LoRa radio. Wire an SPI breakout (Waveshare Core1262-868M, Ebyte E22-900M22S, or a similar SX1262 SPI module) + 915 MHz SMA antenna to the ESP32-S3 so it can hear the farm channel. |
| Single IoT SIM (1NCE, Soracom, Hologram, or similar) | One SIM backhauls all sleeping LoRa leaf nodes on the property. No per-sensor SIM fees. |

Winter power: the board's built-in 18650 holder/charger is standard 4.2 V
Li-ion with no low-temperature cutoff. For sub-freezing outdoor installs,
bypass it and feed the board from an external LiFePO4 pack with a
cold-charge cutoff charger that suspends charge at or below 0 °C (for
example a BQ25798 with the NTC connected) and a rigid ETFE solar panel.

The same board + SX1262 also works as a standalone isolated node for a
distant stock tank or headgate that sits miles outside farm LoRa range.

## Walk-over deck

Four shear-beam cells under a low-profile platform in the water alley,
summed into one HX711 or ADS1232. Mount the T-post box beside the chute,
not under hoof traffic. Identify the animal with the collar BLE beacon
(RSSI threshold at the deck) and/or an FDX-B reader at the chute entry.
See [walk-over scale](walk-over-scale.md).
