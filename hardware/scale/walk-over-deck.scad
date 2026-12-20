// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Low-profile walk-over deck for a water alley. Four corner pockets take
// shear-beam load cells. This is a mechanical starter, not a certified scale.

/* [Deck] */
deck_l = 900;     // along the alley, mm
deck_w = 420;     // across the alley, mm
deck_t = 8;       // top plate thickness, mm
skirt = 18;       // side skirt, mm
cell_l = 80;
cell_w = 30;
cell_h = 22;
cell_inset = 28;
ramp = 70;        // entry/exit ramp length, mm
$fn = 32;

module cell_pocket() {
    translate([-cell_l / 2, -cell_w / 2, -0.2])
        cube([cell_l, cell_w, cell_h]);
}

module walk_over_deck() {
    difference() {
        union() {
            cube([deck_l, deck_w, deck_t + skirt]);
            // shallow ramps so a hoof is less likely to catch
            hull() {
                translate([-ramp, 0, 0]) cube([0.2, deck_w, 2]);
                cube([0.2, deck_w, deck_t + skirt]);
            }
            hull() {
                translate([deck_l, 0, 0]) cube([0.2, deck_w, deck_t + skirt]);
                translate([deck_l + ramp, 0, 0]) cube([0.2, deck_w, 2]);
            }
        }
        // underside cavity
        translate([6, 6, -0.2])
            cube([deck_l - 12, deck_w - 12, skirt]);
        // four load-cell pockets
        for (p = [
            [cell_inset, cell_inset],
            [deck_l - cell_inset, cell_inset],
            [cell_inset, deck_w - cell_inset],
            [deck_l - cell_inset, deck_w - cell_inset]
        ]) {
            translate([p[0], p[1], 0]) cell_pocket();
        }
        // cable exit toward the T-post box
        translate([deck_l / 2, -1, 4])
            cube([16, 10, 8]);
    }
}

walk_over_deck();
