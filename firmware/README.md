# Firmware notes

This repository ships a reference codec and gateway, plus these notes.
It does not ship a flashable image.

## Leaf loop

1. Wake on the RTC interval, or on a scale / pulse interrupt.
2. Read the fitted sensor profile.
3. Increment `seq` in nonvolatile memory before transmit.
4. Send one uplink (`SENSOR`, `WATER_METER`, `SCALE_WEIGHT`, or collar
   types from the collar firmware).
5. Open the receive window. Apply a valid `DOWNLINK_CONFIG` or, on a
   collar, hand `DOWNLINK_FENCE` to the collar fence store.
6. Sleep.

A leaf never forwards another node's packet.

## Relay loop

Stay in receive. Run every heard frame through the same hop-limit and
dedup rules as `software/codec/relay.js`. Beacon on a slow interval.

## Scale loop

Sample the HX711 or ADS1232 faster than the walk. Keep a short ring
buffer. When a crossing completes, run the estimator, then transmit
`SCALE_WEIGHT`. Send a `SENSOR` health frame on the ordinary interval.

## Collar

Collar firmware and fence enforcement live in open-virtual-fence.
This network carries the telemetry and the versioned fence downlink.
