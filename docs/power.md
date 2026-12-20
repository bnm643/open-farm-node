# Power

Size three loads separately: a sleeping leaf, a listening relay, and the
gateway uplink.

## Leaf node

A T-post sensor, water meter, walk-over scale, or collar wakes, samples,
transmits, opens a short receive window, and sleeps. One LiFePO4 18650 or
26650 is the sensor-role starting point. Measure sleep current on the
finished box. An OLED or a regulator left awake will erase a paper budget.

Walk-over scales spend extra energy on the ADC and the BLE or RFID window
while an animal is in the alley. Keep that window short. Sleep between
crossings.

## Relay

A relay that stays in LoRa receive spends milliamps for as long as it
listens. Give it 2× 26650 LiFePO4 and a larger rigid ETFE panel. Put it
where it can hear the hollow and the gateway. Do not ask a collar to do
this job.

## Cold charge

LiFePO4 must not charge at or below 0 °C. Fit a cell thermistor and a
charger that suspends charge in hardware, for example a BQ25798 with the
NTC actually connected, or an NTC-gated LiFePO4 charger. Discharge may
continue below 0 °C within the cell rating, with less capacity.

## Solar

Use a rigid monocrystalline panel under an ETFE laminate. Do not use
glass. Do not wrap a flexible panel around the box or a collar strap.
Aim the sloped lid toward midday sun and keep the face clear of shade.

## Starlink Mini

The Mini specification lists average consumption of 25–40 W. Left on all
day, that is 600 Wh at the low end and 960 Wh at the high end. Those
figures are multiplications of the published average, not a measurement
from this repository. A 100 W panel and four full-sun hours is about
400 Wh before losses, which does not cover an always-on Mini. Size AC or
a real off-grid array for the gateway site. Prefer a terminal that is
already powered for other reasons when that is true.

## Sleeping LTE-M gateway

A LILYGO T-SIM7080G-S3 with an add-on SX1262 LoRa module is the low-power
solar/LTE-M alternative to Starlink. It sleeps between posts, so a
node-sized solar setup is realistic where a Starlink Mini is not.
Measure the sleep and attach current on the finished unit.

The board's built-in 18650 holder/charger is standard 4.2 V Li-ion with
no low-temperature cutoff. For sub-freezing outdoor installs, bypass it
and feed an external LiFePO4 pack through a cold-charge cutoff charger
(for example a BQ25798) from a rigid ETFE panel.

## Gateway radio

An outdoor 8-channel gateway is a continuous load of its own, often on
the order of 10 W class, separate from the Starlink budget. Add the two
when you size the site.
