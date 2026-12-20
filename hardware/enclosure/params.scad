// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Shared parameters for the T-post node enclosure.
// Measure the post you will clamp. Defaults match a common 1.33 lb/ft
// studded steel T-post: about 1.25 in across the T, studs on 2 in centers.

/* [Role] */
// "sensor" holds one LiFePO4 18650/26650 and a Heltec-class board.
// "relay" holds 2x 26650 LiFePO4 and a larger rigid ETFE panel.
role = "sensor"; // ["sensor", "relay"]

/* [T-post] */
tpost_face = 32.0;       // width of the T face, mm
tpost_depth = 32.0;      // front-to-back of the T, mm
tpost_web = 4.2;         // web thickness, mm
stud_d = 7.8;            // stud diameter, mm
stud_proud = 5.0;        // how far a stud stands off the face, mm
stud_pitch = 50.8;       // stud spacing, mm (2 in)
clamp_clearance = 0.7;   // print clearance around the post, mm

/* [Box] */
wall = 2.8;
sensor_inner = [96, 62, 44];
relay_inner = [128, 78, 58];
lid_lip = 3.2;
screw_d = 3.4;           // M3 clearance
insert_d = 4.2;          // heat-set insert pocket

/* [Seal and cable] */
oring_cord = 2.0;        // 2.0 mm cord stock
oring_groove_w = 2.6;
oring_groove_d = 1.5;
gland_d = 12.6;          // M12 / PG7 cable gland bore
gland_boss_h = 6.0;

/* [Solar lid] */
solar_tilt = 22;         // degrees, sloped toward midday sun
sensor_panel = [72, 42, 3.2];
relay_panel = [104, 56, 3.5];
panel_recess = 1.2;

/* [Print] */
$fn = 48;

function inner_size() = role == "relay" ? relay_inner : sensor_inner;
function panel_size() = role == "relay" ? relay_panel : sensor_panel;
function outer_x() = inner_size()[0] + 2 * wall;
function outer_y() = inner_size()[1] + 2 * wall;
function outer_z() = inner_size()[2] + wall;
