# Print notes

Print the body, lid, and jaw in **ASA** when the box will live in full sun.
ASA holds UV better than PETG. **PETG** is acceptable for a first fit if you
paint or coat the finished parts and keep the solar face clean. Do not use
PLA outdoors.

## Suggested settings

| Setting | Value |
| --- | --- |
| Layer height | 0.20 mm |
| Perimeters | 4 |
| Infill | 35% gyroid or cubic |
| Nozzle | 0.4 mm |
| ASA bed / nozzle | follow the filament sheet; enclose the printer if you can |
| PETG bed / nozzle | follow the filament sheet |

Dry the filament. Wet ASA and PETG print porous walls, and a porous wall
will not keep weather out.

## Orientation

- **Body:** floor on the bed, lid opening up. The gland boss needs a brim
  or a small support under the boss.
- **Lid:** print with the sloped solar face up. Support the underside of
  the slope if the slicer shows a long bridge. Chase the panel recess after
  printing so a rigid ETFE panel sits flush.
- **Jaw:** print flat on the broad face so the bolt holes are vertical.

Fit M3 heat-set inserts in the lid bosses. Close the lid onto a 2.0 mm
silicone cord in the body groove. Install an M12 cable gland in the bottom
hole and aim the gland down so water drips off the pigtail.

## Fit the post

Measure the T-post face, web, and studs. Change `tpost_face`, `tpost_web`,
`stud_d`, and `stud_pitch` in `params.scad`. Print the jaw alone first and
confirm it seats on two studs before you print the body.

Set `role = "relay"` for the larger relay box and the larger panel recess.

## Hardware that is not printed

- Rigid ETFE-laminated monocrystalline panel. Do not use glass. Do not wrap
  a flexible panel around the lid.
- Stainless M5 bolts and nyloc nuts for the clamp.
- Stainless M3 screws for the lid.
- 2.0 mm silicone cord, cut and glued into a loop.
- UV-stable cable ties as a backup lash, not as the only clamp.
