// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Weatherproof body: electronics well, O-ring groove, bottom cable gland,
// and a rear saddle that indexes on T-post studs.

include <params.scad>

module screw_boss(h) {
    difference() {
        cylinder(h = h, d = insert_d + 4.4);
        translate([0, 0, h - 8])
            cylinder(h = 9, d = insert_d);
    }
}

module tpost_saddle() {
    face = tpost_face + 2 * clamp_clearance;
    saddle_t = 8;
    saddle_h = min(outer_z() - 4, 38);
    ear = 12;
    span = face + 2 * ear;
    bolt_d = 5.4;

    translate([outer_x() / 2 - span / 2, outer_y() - 0.2, 6])
        difference() {
            cube([span, saddle_t, saddle_h]);
            // stud pockets index the box on the post face
            translate([span / 2, saddle_t + 0.2, saddle_h / 2 - stud_pitch / 4])
                rotate([90, 0, 0])
                    cylinder(h = stud_proud + 1.6, d = stud_d + 1.2);
            translate([span / 2, saddle_t + 0.2, saddle_h / 2 + stud_pitch / 4])
                rotate([90, 0, 0])
                    cylinder(h = stud_proud + 1.6, d = stud_d + 1.2);
            translate([ear / 2, -0.2, saddle_h / 2])
                rotate([-90, 0, 0])
                    cylinder(h = saddle_t + 1, d = bolt_d);
            translate([span - ear / 2, -0.2, saddle_h / 2])
                rotate([-90, 0, 0])
                    cylinder(h = saddle_t + 1, d = bolt_d);
        }
}

module enclosure_body() {
    ox = outer_x();
    oy = outer_y();
    oz = outer_z();
    ix = inner_size()[0];
    iy = inner_size()[1];
    iz = inner_size()[2];

    difference() {
        union() {
            cube([ox, oy, oz]);
            tpost_saddle();
            translate([ox / 2, wall + 8, -gland_boss_h + 0.2])
                cylinder(h = gland_boss_h, d = gland_d + 6);
        }
        translate([wall, wall, wall])
            cube([ix, iy, iz + 1]);
        // O-ring groove around the lid seam
        translate([1.1, 1.1, oz - oring_groove_d])
            difference() {
                cube([ox - 2.2, oy - 2.2, oring_groove_d + 0.2]);
                translate([oring_groove_w, oring_groove_w, -0.1])
                    cube([ox - 2.2 - 2 * oring_groove_w, oy - 2.2 - 2 * oring_groove_w, oring_groove_d + 0.4]);
            }
        translate([ox / 2, wall + 8, -gland_boss_h - 0.2])
            cylinder(h = wall + gland_boss_h + 1.2, d = gland_d);
        for (p = [
            [wall + 5.5, wall + 5.5],
            [ox - wall - 5.5, wall + 5.5],
            [wall + 5.5, oy - wall - 5.5],
            [ox - wall - 5.5, oy - wall - 5.5]
        ]) {
            translate([p[0], p[1], oz - 12])
                cylinder(h = 13, d = screw_d);
        }
    }

    for (p = [
        [wall + 5.5, wall + 5.5],
        [ox - wall - 5.5, wall + 5.5],
        [wall + 5.5, oy - wall - 5.5],
        [ox - wall - 5.5, oy - wall - 5.5]
    ]) {
        translate([p[0], p[1], wall - 0.2])
            screw_boss(oz - wall - 1.2);
    }
}

enclosure_body();
