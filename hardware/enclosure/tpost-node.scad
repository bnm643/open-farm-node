// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Assembly preview of the T-post node: body, sloped solar lid, rear jaw,
// and a ghost of a studded T-post. Export each part from its own file.

include <params.scad>
use <enclosure-body.scad>
use <enclosure-lid.scad>
use <tpost-clamp.scad>

show_post = true;
explode = 10;

face = tpost_face + 2 * clamp_clearance;
span = face + 24;

module tpost_ghost() {
    color("Silver", 0.55) {
        translate([-tpost_face / 2, outer_y() + 8.6, -8])
            cube([tpost_face, tpost_web, outer_z() + 36]);
        translate([-tpost_web / 2, outer_y() + 8.6, -8])
            cube([tpost_web, tpost_depth, outer_z() + 36]);
        for (z = [14, 14 + stud_pitch / 2]) {
            translate([0, outer_y() + 8.6, z])
                rotate([-90, 0, 0])
                    cylinder(h = stud_proud, d = stud_d);
        }
    }
}

color("DimGray")
    translate([-outer_x() / 2, 0, 0])
        enclosure_body();

color("SlateGray")
    translate([-outer_x() / 2, 0, outer_z() + explode])
        enclosure_lid();

color("Gray")
    translate([-span / 2, outer_y() + 8.6 + tpost_depth + explode, 10])
        tpost_jaw();

if (show_post) tpost_ghost();
