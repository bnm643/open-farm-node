// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Rear jaw that captures a studded T-post against the enclosure saddle.
// The T recess is a pocket with a back wall. Use stainless M5 bolts.

include <params.scad>

jaw_h = 32;
jaw_t = 16;
ear = 12;
bolt_d = 5.4;
back_wall = 3.2;

module tpost_jaw() {
    face = tpost_face + 2 * clamp_clearance;
    span = face + 2 * ear;
    pocket_h = 18;
    face_pocket = tpost_web + clamp_clearance;
    stem_pocket = min(tpost_depth * 0.45, jaw_t - back_wall);

    difference() {
        cube([span, jaw_t, jaw_h]);
        translate([ear, -0.1, (jaw_h - pocket_h) / 2])
            cube([face, face_pocket + 0.1, pocket_h]);
        translate([
            span / 2 - (tpost_web / 2 + clamp_clearance),
            -0.1,
            (jaw_h - pocket_h) / 2
        ])
            cube([tpost_web + 2 * clamp_clearance, stem_pocket + 0.1, pocket_h]);
        translate([span / 2, face_pocket, jaw_h / 2])
            rotate([-90, 0, 0])
                cylinder(h = stud_proud + 1.2, d = stud_d + 1.2);
        translate([ear / 2, -0.2, jaw_h / 2])
            rotate([-90, 0, 0])
                cylinder(h = jaw_t + 1, d = bolt_d);
        translate([span - ear / 2, -0.2, jaw_h / 2])
            rotate([-90, 0, 0])
                cylinder(h = jaw_t + 1, d = bolt_d);
    }
}

tpost_jaw();
