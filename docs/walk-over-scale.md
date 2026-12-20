# Walk-over weighing at the water alley

Animals grazing inside a virtual or physical pasture walk through a narrow
alley to reach the trough. A low-profile load-cell platform sits in that
alley. A standard T-post node beside the chute reads the deck, identifies
the animal, and sends one `SCALE_WEIGHT` uplink.

The reported weight is a farm telemetry record. It is not a legal-for-trade
scale reading.

## Hardware profile `walk_over_scale`

- Four shear-beam load cells, one at each corner, wired as a Wheatstone
  bridge.
- HX711 or ADS1232 24-bit ADC on the T-post node.
- Short-range BLE scanner that hears the collar's low-power beacon and
  applies an RSSI threshold at the deck.
- Optional 134.2 kHz FDX-B LF RFID reader for an ear tag.
- Same enclosure, radio, LiFePO4 pack, and 0 °C charge cutoff as every
  other T-post node.

Keep the deck low enough that animals accept the alley. Keep the cable
out of the hoof path. Recalibrate with a known mass after the deck is
bolted down; the estimator in software assumes the node already reports
kilograms or a known counts-per-kg scale.

A `SENSOR` frame with profile `walk_over_scale` reports deck health
(tare-ish live load, which ADC, whether BLE and RFID are fitted). The
animal weight travels as `SCALE_WEIGHT`.

## Estimator

`software/codec/walk-over-scale.js` takes a noisy time series:

1. Convert samples to kilograms and subtract tare.
2. Detect entry and exit where load crosses the threshold.
3. Reject a partial crossing (too short, or still loaded at the end of
   the series).
4. Reject a multi-animal event (two crossings, two peaks, or a reload
   valley while the deck stays occupied).
5. Trim the entry and exit ramps and take a trimmed median of the stable
   middle.
6. Pair the weight with the strongest in-range collar or tag ID.
7. Emit a `SCALE_WEIGHT` frame with confidence, sample count, water-visit
   flag, and timestamp.

## Gateway log

The gateway keeps a per-animal visit log: daily visit count, water-visit
count, and the weight series. It flags:

- `missed_water_visit` when a known animal has fewer trough visits that
  day than expected.
- `sharp_weight_drop` when the latest weight falls sharply against the
  recent median.

Those flags mark records for a site check. They are log events, not a
diagnosis.

## Collar boundary

The scale node reports weight and identity. Fence enforcement lives on
the collar.
