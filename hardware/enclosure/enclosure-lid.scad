// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Gasketed lid with a sloped top face for a rigid ETFE monocrystalline panel.
// High edge faces the T-post. Low edge sheds water away from the post.

include <params.scad>

module enclosure_lid() {
    ox = outer_x();
    oy = outer_y();
    panel = panel_size();
    base = 5.0;
    rise = tan(solar_tilt) * oy;

    difference() {
        polyhedron(
            points = [
                [0, 0, 0],
                [ox, 0, 0],
                [ox, oy, 0],
                [0, oy, 0],
                [0, 0, base],
                [ox, 0, base],
                [ox, oy, base + rise],
                [0, oy, base + rise]
            ],
            faces = [
                [0, 1, 2, 3],
                [4, 7, 6, 5],
                [0, 4, 5, 1],
                [1, 5, 6, 2],
                [2, 6, 7, 3],
                [3, 7, 4, 0]
            ]
        );
        // shallow panel recess whose floor follows the sloped face
        hull() {
            for (c = [
                [(ox - panel[0]) / 2, (oy - panel[1]) / 2],
                [(ox + panel[0]) / 2, (oy - panel[1]) / 2],
                [(ox - panel[0]) / 2, (oy + panel[1]) / 2],
                [(ox + panel[0]) / 2, (oy + panel[1]) / 2]
            ]) {
                translate([c[0], c[1], base + tan(solar_tilt) * c[1] - panel_recess])
                    cube([0.2, 0.2, panel_recess + 8]);
            }
        }
        for (p = [
            [wall + 5.5, wall + 5.5],
            [ox - wall - 5.5, wall + 5.5],
            [wall + 5.5, oy - wall - 5.5],
            [ox - wall - 5.5, oy - wall - 5.5]
        ]) {
            translate([p[0], p[1], -0.2])
                cylinder(h = base + rise + 2, d = screw_d);
        }
        translate([ox / 2, oy * 0.28, -0.2])
            cylinder(h = base + 3, d = 4.2);
    }
}

enclosure_lid();
