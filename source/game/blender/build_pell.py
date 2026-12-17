"""FENLIGHT - Old Pell, the lantern heron ferryman (supporting character) - Stage B revision.
Run: blender -b --python projects/game/stage-b/blender/build_pell.py

Stage B changes implemented here:
  * neck rebuilt as ONE continuous lofted S-curve skinned smoothly across spine/neck1/neck2/head
    (no stacked beads / ball segments)
  * neck + face lightened to #ebe3cf for night contrast; plumage #3d5a8c
  * jaw bone + separate lower mandible so the beak opens on Talk / clacks on Point
  * eyelid bones with baked blinks every 3 s in Idle
  * lofted poncho with scalloped hem (no cones/tori rings), layered folded wings, stilt legs
  * new clip Point (37 frames @ 24 fps = 1.5 s): raises + thrusts the pole/lantern forward
Clips exported: Idle, Talk, Point.
Front faces -Y in Blender (= +Z in glTF / three.js). +X is the character's left.
"""
import bpy, math, sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from charlib import *
from math import radians as R, sin, cos, pi

HERE = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------------- materials (Stage B palette anchors) ----------------
M_PON    = make_mat("pell_poncho_slate", (0.239, 0.353, 0.549), rough=0.80)   # #3d5a8c plumage anchor
M_PON2   = make_mat("pell_poncho_deep",  (0.160, 0.250, 0.430), rough=0.82)
M_COAT   = make_mat("pell_coat_indigo",  (0.110, 0.180, 0.330), rough=0.78)
M_WINGD  = make_mat("pell_wing_dark",    (0.100, 0.165, 0.310), rough=0.76)
M_WINGL  = make_mat("pell_wing_light",   (0.450, 0.580, 0.780), rough=0.72)
M_CORAL  = make_mat("pell_sash_coral",   (0.941, 0.455, 0.341), rough=0.60)   # #f07457
M_STRAW  = make_mat("pell_hat_straw",    (0.800, 0.620, 0.310), rough=0.70)
M_STRAWD = make_mat("pell_hat_band",     (0.420, 0.290, 0.140), rough=0.68)
M_NECK   = make_mat("pell_neck_cream",   (0.922, 0.890, 0.812), rough=0.52)   # #ebe3cf
M_HEAD   = make_mat("pell_head_cream",   (0.945, 0.915, 0.840), rough=0.50)
M_LID    = make_mat("pell_eyelid",       (0.860, 0.790, 0.650), rough=0.55)
M_BEAK   = make_mat("pell_beak_ochre",   (0.960, 0.660, 0.220), rough=0.42)
M_BEAKD  = make_mat("pell_beak_deep",    (0.760, 0.430, 0.140), rough=0.45)
M_LEG    = make_mat("pell_leg_ochre",    (0.850, 0.650, 0.300), rough=0.55)
M_EYE    = make_mat("pell_eye_gold",     (1.000, 0.860, 0.400), rough=0.20, emis=(1.0, 0.72, 0.25), emis_strength=1.6)
M_PUPIL  = make_mat("pell_eye_pupil",    (0.020, 0.040, 0.060), rough=0.15)
M_SPARK  = make_mat("pell_eye_spark",    (1.000, 1.000, 1.000), rough=0.10, emis=(1.0, 0.97, 0.88), emis_strength=2.6)
M_GLOW   = make_mat("pell_lantern_mint", (0.550, 1.000, 0.820), rough=0.20, emis=(0.40, 0.95, 0.72), emis_strength=4.2)
M_BRASS  = make_mat("pell_brass",        (0.900, 0.660, 0.280), rough=0.30, metal=0.85)
M_IRON   = make_mat("pell_iron",         (0.070, 0.090, 0.110), rough=0.40, metal=0.80)
M_WOOD   = make_mat("pell_pole_wood",    (0.280, 0.180, 0.110), rough=0.80)
M_LEATH  = make_mat("pell_leather",      (0.380, 0.250, 0.150), rough=0.74)

# ---------------- key coordinates ----------------
EYE = (0.132, -0.365, 2.815)       # left eye centre
POLE_X, POLE_Y = -0.600, -0.120
LANT_X, LANT_Y, LANT_Z = -0.635, -0.380, 2.775
HAT_PIVOT = (0.0, -0.08, 2.96)

# ---------------- armature ----------------
bones = [
    ("root",         (0, 0, 0.0),               (0, 0, 0.30),                 None),
    ("hips",         (0, 0, 0.95),              (0, 0, 1.20),                 "root"),
    ("spine",        (0, 0, 1.20),              (0, 0, 1.88),                 "hips"),
    ("neck1",        (0, 0.02, 1.88),           (0, 0.25, 2.34),              "spine"),
    ("neck2",        (0, 0.25, 2.34),           (0, 0.08, 2.66),              "neck1"),
    ("head",         (0, 0.08, 2.66),           (0, -0.16, 2.82),             "neck2"),
    ("jaw",          (0, -0.335, 2.755),        (0, -0.70, 2.665),            "head"),
    ("eyelid.L",     EYE,                       (EYE[0], EYE[1], EYE[2] + 0.2), "head"),
    ("eyelid.R",     (-EYE[0], EYE[1], EYE[2]), (-EYE[0], EYE[1], EYE[2] + 0.2), "head"),
    ("hat",          (0, -0.08, 2.94),          (0, -0.08, 3.24),             "head"),
    ("wing.L",       (0.30, 0.0, 1.84),         (0.54, 0.02, 1.20),           "spine"),
    ("wing.R",       (-0.30, 0.0, 1.84),        (-0.54, 0.02, 1.20),          "spine"),
    ("leg.L",        (0.17, 0.0, 1.00),         (0.17, 0.0, 0.08),            "hips"),
    ("leg.R",        (-0.17, 0.0, 1.00),        (-0.17, 0.0, 0.08),           "hips"),
    ("pole",         (POLE_X, POLE_Y, 1.45),    (POLE_X, POLE_Y, 2.05),       "wing.R"),
    ("pole_lantern", (LANT_X, LANT_Y, 3.06),    (LANT_X, LANT_Y, 2.68),       "pole"),
    ("sash",         (0.28, -0.435, 1.24),      (0.35, -0.50, 0.86),          "spine"),
]
arm = make_armature("Pell", bones)

# ---------------- legs & three-toed feet (stilt legs, static) ----------------
for sx, bone in ((0.17, "leg.L"), (-0.17, "leg.R")):
    uvsphere("thigh_feathers", (sx, 0.0, 0.84), (0.15, 0.155, 0.34), M_WINGD, bone, seg=16, rings=10)
    tube("shin", [(sx, 0.0, 0.88), (sx, 0.0, 0.50), (sx, -0.005, 0.085)],
         [(0.040, 0.040), (0.034, 0.034), (0.036, 0.036)], [M_LEG], seg=10, cap=True,
         weights=lambda co, r, t, th, bone=bone: {bone: 1.0}, up_ref=(0, 1, 0))
    uvsphere("knee", (sx, -0.012, 0.80), (0.062, 0.066, 0.070), M_LEG, bone, seg=12, rings=8)
    uvsphere("ankle", (sx, 0.0, 0.088), (0.058, 0.060, 0.062), M_LEG, bone, seg=12, rings=8)
    for ctrl in ([(sx, -0.02, 0.048), (sx, -0.17, 0.038), (sx, -0.31, 0.024)],
                 [(sx, -0.02, 0.048), (sx - 0.075, -0.14, 0.038), (sx - 0.145, -0.255, 0.024)],
                 [(sx, -0.02, 0.048), (sx + 0.075, -0.14, 0.038), (sx + 0.145, -0.255, 0.024)],
                 [(sx, 0.03, 0.048), (sx, 0.10, 0.036), (sx, 0.185, 0.024)]):
        pts = catmull(ctrl, sub=3)
        n = len(pts)
        a = [0.048 - 0.028 * (k / (n - 1)) for k in range(n)]
        b = [0.042 - 0.024 * (k / (n - 1)) for k in range(n)]
        tube("toe", pts, list(zip(a, b)), [M_LEG], seg=8, cap=True,
             weights=lambda co, r, t, th, bone=bone: {bone: 1.0}, up_ref=(0, 0, 1))

# ---------------- torso, lofted poncho with scalloped hem + feather tips ----------------
uvsphere("torso", (0, 0.0, 1.52), (0.38, 0.33, 0.50), M_COAT, "spine", seg=24, rings=14)
poncho_rows = [
    (0.900, 0.640, 0.570, 0.0, 0.0),
    (0.945, 0.635, 0.566, 0.0, 0.0),
    (1.100, 0.600, 0.535, 0.0, 0.0),
    (1.350, 0.535, 0.480, 0.0, 0.0),
    (1.600, 0.455, 0.410, 0.0, 0.0),
    (1.800, 0.375, 0.340, 0.0, 0.0),
    (1.920, 0.315, 0.290, 0.0, 0.0),
]
PON_WOB = [0.042, 0.028, 0.010, 0.0, 0.0, 0.0, 0.0]
loft_z("poncho", poncho_rows, [M_PON, M_PON2], row_mat=[1, 0, 0, 0, 0, 0], seg=28, cap_bottom=True, cap_top=True,
       weights=lambda co, r, th: {"spine": 1.0}, wobble=lambda r, th: PON_WOB[r] * cos(9 * th))
# tattered feather droplets hanging from the scalloped hem
for i in range(9):
    ang = 2 * pi * (i + 0.5) / 9.0
    dx, dy = cos(ang), sin(ang)
    z_top = 0.955 + 0.03 * cos(9 * ang)
    ctrl = [(dx * 0.615, dy * 0.548 + 0.0, z_top),
            (dx * 0.625, dy * 0.556, z_top - 0.10),
            (dx * 0.630, dy * 0.560, z_top - 0.20)]
    pts = catmull(ctrl, sub=2)
    n = len(pts)
    a = [0.082 - 0.062 * (k / (n - 1)) ** 2.0 for k in range(n)]
    b = [0.036 - 0.026 * (k / (n - 1)) ** 2.0 for k in range(n)]
    mat = (M_WINGL if i % 3 == 0 else (M_PON2 if i % 3 == 1 else M_WINGD))
    tube("hem_feather", pts, list(zip(a, b)), [mat], seg=8, cap=True,
         weights=lambda co, r, t, th: {"spine": 1.0}, up_ref=(dx, dy, 0))
# shoulder mantle with coral edge
loft_z("mantle", [
    (1.775, 0.405, 0.365, 0.0, 0.0),
    (1.805, 0.432, 0.388, 0.0, 0.0),
    (1.860, 0.420, 0.376, 0.0, 0.0),
    (1.920, 0.360, 0.322, 0.0, 0.0),
    (1.965, 0.270, 0.245, 0.0, 0.0),
    (1.992, 0.200, 0.185, 0.0, 0.0),
], [M_PON2, M_CORAL], row_mat=[1, 0, 0, 0, 0], seg=26, cap_bottom=True, cap_top=True,
    weights=lambda co, r, th: {"spine": 1.0})
# coral sash band + knot + hanging tail (sash bone) with straw tip
loft_z("sash_belt", [
    (1.215, 0.592, 0.528, 0.0, 0.0),
    (1.235, 0.603, 0.538, 0.0, 0.0),
    (1.285, 0.589, 0.526, 0.0, 0.0),
    (1.305, 0.578, 0.516, 0.0, 0.0),
], [M_CORAL], seg=28, cap_bottom=False, cap_top=False, weights=lambda co, r, th: {"spine": 1.0})
uvsphere("sash_knot", (0.28, -0.435, 1.250), (0.105, 0.085, 0.090), M_CORAL, "spine", seg=14, rings=8)
tail_pts = catmull([(0.28, -0.435, 1.240), (0.31, -0.475, 1.120), (0.335, -0.495, 0.990), (0.35, -0.500, 0.870)], sub=3)
tn = len(tail_pts)
ta = [0.062 + 0.028 * sin(pi * k / (tn - 1)) for k in range(tn)]
tb = [0.032] * tn
tube("sash_tail", tail_pts, list(zip(ta, tb)), [M_CORAL], seg=10, cap=True,
     weights=lambda co, r, t, th: {"sash": 1.0}, up_ref=(0, 1, 0))
tube("sash_tail_tip", [(0.35, -0.500, 0.885), (0.358, -0.500, 0.820), (0.365, -0.498, 0.765)],
     [(0.072, 0.034), (0.062, 0.030), (0.022, 0.014)], [M_STRAW], seg=10, cap=True,
     weights=lambda co, r, t, th: {"sash": 1.0}, up_ref=(0, 1, 0))
# leather satchel on his left hip with a glowing mint clasp
uvsphere("satchel", (0.60, -0.06, 1.08), (0.15, 0.13, 0.19), M_LEATH, "spine", rot=(0, R(-10), 0), seg=16, rings=10)
uvsphere("satchel_flap", (0.612, -0.145, 1.13), (0.135, 0.062, 0.11), M_STRAWD, "spine", rot=(0, R(-10), 0), seg=14, rings=8)
uvsphere("satchel_glow", (0.618, -0.202, 1.07), (0.046, 0.036, 0.056), M_GLOW, "spine", seg=12, rings=8)
# brass ring charm + mint pearl on the chest
torus("chest_charm", (0.0, -0.412, 1.620), 0.075, 0.022, M_BRASS, "spine", rot=(R(78), 0, 0), major=18, minor=6)
uvsphere("charm_pearl", (0.0, -0.438, 1.620), (0.042, 0.036, 0.042), M_GLOW, "spine", seg=12, rings=8)

# ---------------- folded layered wings ----------------
for sx, bone in ((1, "wing.L"), (-1, "wing.R")):
    uvsphere("wing_main", (sx * 0.45, 0.04, 1.46), (0.115, 0.30, 0.54), M_WINGD, bone,
             rot=(0.10, -sx * 0.16, sx * 0.12), seg=20, rings=12)
    for i in range(5):
        t = i / 4.0
        fy = 0.11 + 0.085 * t
        fz = 1.80 - 0.62 * t
        fx = sx * (0.475 + 0.04 * sin(t * pi))
        m = M_WINGL if i in (0, 2, 4) else M_WINGD
        uvsphere("wing_feather", (fx, fy, fz), (0.062, 0.125, 0.24 - 0.02 * i), m, bone,
                 rot=(0.15, -sx * (0.20 + 0.10 * i), sx * 0.10), seg=12, rings=8)
    uvsphere("wing_shoulder", (sx * 0.36, 0.02, 1.82), (0.15, 0.16, 0.20), M_WINGD, bone,
             rot=(0, -sx * 0.5, 0), seg=16, rings=10)
for i in range(3):
    uvsphere("pole_grip", (POLE_X - 0.005, POLE_Y - 0.01, 1.47 - i * 0.075), (0.082, 0.076, 0.052),
             M_WINGD, "wing.R", rot=(R(10), 0, 0), seg=12, rings=8)

# ---------------- ONE continuous S-curved neck skinned across spine/neck1/neck2/head ----------------
NECK_CTRL = [
    (0.00, 0.020, 1.840, 0.165),
    (0.00, 0.055, 1.950, 0.125),
    (0.00, 0.130, 2.080, 0.095),
    (0.00, 0.220, 2.220, 0.078),
    (0.00, 0.270, 2.360, 0.074),
    (0.00, 0.255, 2.480, 0.078),
    (0.00, 0.190, 2.570, 0.086),
    (0.00, 0.090, 2.655, 0.102),
    (0.00, -0.020, 2.725, 0.130),
    (0.00, -0.140, 2.775, 0.150),
]
npts = catmull(NECK_CTRL, sub=3)
NECK_STOPS = [(0.00, "spine"), (0.26, "neck1"), (0.56, "neck2"), (0.88, "head")]
tube("neck_s_curve", [(p[0], p[1], p[2]) for p in npts], [(p[3], p[3]) for p in npts], [M_NECK],
     seg=12, cap=True, up_ref=(1, 0, 0),
     weights=lambda co, r, t, th: blend_stops(t, NECK_STOPS))

# ---------------- head, eyes with lids, brow tufts, crest, cheek tufts ----------------
uvsphere("head", (0, -0.20, 2.79), (0.185, 0.225, 0.165), M_HEAD, "head", seg=26, rings=16)
for sx in (1, -1):
    ex, ey, ez = sx * EYE[0], EYE[1], EYE[2]
    uvsphere("eye", (ex, ey, ez), (0.066, 0.072, 0.078), M_EYE, "head", seg=18, rings=12)
    uvsphere("pupil", (ex + sx * 0.008, ey - 0.057, ez - 0.003), (0.032, 0.026, 0.042), M_PUPIL, "head", seg=14, rings=8)
    uvsphere("eye_spark", (ex + sx * 0.008 - 0.012, ey - 0.079, ez + 0.018), (0.012, 0.008, 0.014), M_SPARK, "head", seg=8, rings=6)
    lid_bone = "eyelid.L" if sx > 0 else "eyelid.R"
    dome("eyelid" + lid_bone, (ex, ey, ez), (0.076, 0.084, 0.092), M_LID, lid_bone, rings=5, seg=14)
    uvsphere("brow_tuft", (sx * 0.135, -0.335, 2.895), (0.085, 0.105, 0.036), M_WINGD, "head",
             rot=(0.18, 0, sx * 0.30), seg=14, rings=8)
    uvsphere("cheek_tuft", (sx * 0.135, -0.105, 2.705), (0.050, 0.100, 0.065), M_WINGL, "head",
             rot=(-0.25, 0, -sx * 0.45), seg=12, rings=8)
# swept-back crest feathers behind the crown
uvsphere("crest_a", (0.0, -0.045, 2.905), (0.050, 0.200, 0.062), M_WINGL, "head", rot=(R(-28), 0, 0), seg=14, rings=8)
uvsphere("crest_b", (0.065, -0.055, 2.885), (0.044, 0.175, 0.056), M_WINGD, "head", rot=(R(-32), 0, R(-14)), seg=12, rings=8)
uvsphere("crest_c", (-0.065, -0.055, 2.885), (0.044, 0.175, 0.056), M_WINGD, "head", rot=(R(-32), 0, R(14)), seg=12, rings=8)

# ---------------- dagger beak: upper mandible on head, lower mandible on jaw ----------------
upper_pts = catmull([(0.0, -0.355, 2.795), (0.0, -0.520, 2.775), (0.0, -0.740, 2.735),
                     (0.0, -0.950, 2.685), (0.0, -1.085, 2.642)], sub=3)
un = len(upper_pts)
def _lerp_list(vals, n):
    out = []
    for k in range(n):
        x = k / (n - 1) * (len(vals) - 1)
        i = min(int(x), len(vals) - 2)
        f = x - i
        out.append(vals[i] + (vals[i + 1] - vals[i]) * f)
    return out
ua = _lerp_list([0.105, 0.092, 0.072, 0.048, 0.026, 0.008], un)
ub = _lerp_list([0.086, 0.076, 0.056, 0.036, 0.018, 0.006], un)
tube("beak_upper", upper_pts, list(zip(ua, ub)), [M_BEAK], seg=10, cap=True,
     weights=lambda co, r, t, th: {"head": 1.0}, up_ref=(0, 0, 1))
lower_pts = catmull([(0.0, -0.360, 2.738), (0.0, -0.520, 2.716), (0.0, -0.720, 2.676),
                     (0.0, -0.840, 2.650), (0.0, -0.925, 2.636)], sub=3)
ln = len(lower_pts)
la = _lerp_list([0.088, 0.074, 0.054, 0.032, 0.010], ln)
lb = _lerp_list([0.040, 0.036, 0.027, 0.016, 0.006], ln)
tube("beak_lower", lower_pts, list(zip(la, lb)), [M_BEAKD], seg=10, cap=True,
     weights=lambda co, r, t, th: {"jaw": 1.0}, up_ref=(0, 0, 1))
uvsphere("beak_cere", (0.0, -0.372, 2.802), (0.108, 0.062, 0.070), M_BEAKD, "head", seg=14, rings=8)

# ---------------- wide straw ferryman hat with coral band + feather ----------------
hat_objs = []
hat_c = (0.0, -0.08)
hat_objs.append(loft_z("hat_brim", [
    (2.972, 0.255, 0.245, 0.0, hat_c[1]),
    (2.958, 0.400, 0.385, 0.0, hat_c[1]),
    (2.948, 0.486, 0.466, 0.0, hat_c[1]),
    (2.958, 0.498, 0.478, 0.0, hat_c[1]),
    (2.978, 0.468, 0.448, 0.0, hat_c[1]),
    (2.995, 0.360, 0.345, 0.0, hat_c[1]),
    (3.005, 0.250, 0.240, 0.0, hat_c[1]),
], [M_STRAW, M_STRAWD], row_mat=[0, 0, 1, 1, 0, 0], seg=28, weights=lambda co, r, th: {"hat": 1.0}))
hat_objs.append(uvsphere("hat_crown", (0.0, -0.075, 3.060), (0.30, 0.30, 0.21), M_PON, "hat", seg=24, rings=12))
hat_objs.append(loft_z("hat_band", [
    (2.975, 0.305, 0.305, 0.0, -0.075),
    (2.995, 0.318, 0.318, 0.0, -0.075),
    (3.035, 0.307, 0.307, 0.0, -0.075),
    (3.050, 0.292, 0.292, 0.0, -0.075),
], [M_CORAL], seg=24, cap_bottom=False, cap_top=False, weights=lambda co, r, th: {"hat": 1.0}))
hat_objs.append(uvsphere("hat_pearl", (0.0, -0.392, 3.005), (0.060, 0.036, 0.060), M_BRASS, "hat", seg=12, rings=8))
fpts = catmull([(0.255, -0.045, 3.085), (0.345, -0.030, 3.230), (0.430, -0.015, 3.380)], sub=3)
hat_objs.append(tube("hat_feather", fpts, [(_lerp_list([0.045, 0.070, 0.032], len(fpts))[k], 0.022) for k in range(len(fpts))],
                     [M_WINGL], seg=8, cap=True, weights=lambda co, r, t, th: {"hat": 1.0}, up_ref=(0, 1, 0)))
hat_objs.append(tube("hat_feather_tip", [(0.415, -0.018, 3.360), (0.465, -0.008, 3.430), (0.500, 0.0, 3.480)],
                     [(0.052, 0.022), (0.048, 0.020), (0.016, 0.008)], [M_CORAL], seg=8, cap=True,
                     weights=lambda co, r, t, th: {"hat": 1.0}, up_ref=(0, 1, 0)))
bpy.context.view_layer.update()   # make sure every hat object's matrix_world is current before tilting
for o in hat_objs:
    rotate_about(o, HAT_PIVOT, 'X', R(6.5))
    rotate_about(o, HAT_PIVOT, 'Y', R(4.0))

# ---------------- ferry pole with crook + hanging mint lantern ----------------
pole_ctrl = [(POLE_X, POLE_Y, 0.055), (POLE_X, POLE_Y, 0.60), (POLE_X, POLE_Y, 1.45),
             (POLE_X, POLE_Y, 2.45), (POLE_X, POLE_Y, 2.96), (POLE_X - 0.004, POLE_Y - 0.02, 3.05),
             (POLE_X - 0.012, POLE_Y - 0.06, 3.125), (POLE_X - 0.025, POLE_Y - 0.135, 3.175),
             (POLE_X - 0.034, POLE_Y - 0.215, 3.182), (LANT_X, LANT_Y, 3.145)]
ppts = catmull(pole_ctrl, sub=2)
pn = len(ppts)
pr = [0.045 - 0.013 * min(1.0, k / (pn * 0.55)) for k in range(pn)]
tube("pole_shaft", ppts, [(r, r) for r in pr], [M_WOOD], seg=10, cap=True,
     weights=lambda co, r, t, th: {"pole": 1.0}, up_ref=(0, 1, 0))
loft_z("pole_blade", [(0.000, 0.020, 0.014, POLE_X, POLE_Y), (0.030, 0.074, 0.036, POLE_X, POLE_Y),
                      (0.120, 0.080, 0.040, POLE_X, POLE_Y), (0.260, 0.050, 0.050, POLE_X, POLE_Y)],
       [M_STRAWD], seg=12, cap_bottom=True, cap_top=True, weights=lambda co, r, th: {"pole": 1.0})
uvsphere("pole_crook_knob", (LANT_X, LANT_Y, 3.135), (0.055, 0.055, 0.055), M_BRASS, "pole", seg=12, rings=8)
for bz in (1.385, 1.520):
    tube("pole_binding", [(POLE_X, POLE_Y, bz - 0.03), (POLE_X, POLE_Y, bz + 0.03)],
         [(0.058, 0.058), (0.058, 0.058)], [M_CORAL], seg=12, cap=True,
         weights=lambda co, r, t, th: {"pole": 1.0}, up_ref=(0, 1, 0))
cyl("plamp_chain", (LANT_X, LANT_Y, 3.045), 0.012, 0.17, M_IRON, "pole_lantern", verts=8)
torus("plamp_ring", (LANT_X, LANT_Y, 2.940), 0.036, 0.014, M_BRASS, "pole_lantern", rot=(R(90), 0, 0), major=14, minor=6)
cone("plamp_cap", (LANT_X, LANT_Y, 2.885), 0.130, 0.050, 0.105, M_IRON, "pole_lantern", verts=16)
uvsphere("plamp_glass", (LANT_X, LANT_Y, LANT_Z), (0.105, 0.105, 0.130), M_GLOW, "pole_lantern", seg=18, rings=12)
torus("plamp_rib_a", (LANT_X, LANT_Y, LANT_Z), 0.108, 0.012, M_IRON, "pole_lantern", rot=(R(90), 0, 0), major=16, minor=6)
torus("plamp_rib_b", (LANT_X, LANT_Y, LANT_Z), 0.108, 0.012, M_IRON, "pole_lantern", rot=(0, R(90), 0), major=16, minor=6)
cone("plamp_base", (LANT_X, LANT_Y, LANT_Z - 0.150), 0.070, 0.120, 0.075, M_IRON, "pole_lantern", verts=16)

# ---------------- join & bind ----------------
body = join_parts("Pell_Body", arm)
TRIS = tri_count(body)
multi = sum(1 for v in body.data.vertices if sum(1 for g in v.groups if g.weight > 0.02) > 1)
print("Pell tris:", TRIS, "bones:", len(arm.data.bones), "verts:", len(body.data.vertices),
      "blended verts:", multi, "materials:", len(body.data.materials))
DOM = dominant_groups(body)
LANT_IDX = DOM["pole_lantern"]
JAW_IDX = DOM["jaw"]
POLE_IDX = DOM["pole"]
NECK_IDX = DOM["neck1"] + DOM["neck2"]

# ============================================================================= ANIMATIONS
def set_blink(arm, frame, p, sz):
    key_w(arm, "eyelid.L", frame, pitch=p, scale=(1.0, 1.0, sz))
    key_w(arm, "eyelid.R", frame, pitch=p, scale=(1.0, 1.0, sz))

def add_blink(arm, F):
    for df, p, sz in ((-2, 0.0, 1.0), (-1, 0.50, 1.05), (0, 1.72, 1.12), (1, 1.72, 1.12), (2, 0.50, 1.05), (3, 0.0, 1.0)):
        set_blink(arm, F + df, p, sz)

def key_pole_point(arm, f, p, pump):
    """wing.R raise + pole world pitch toward the target (forward, -Y)."""
    wing_pitch = -0.55 * p - 0.06 * p * pump
    wing_roll = 0.08 * p
    key_w(arm, "wing.R", f, pitch=wing_pitch, roll=wing_roll, yaw=-0.06 * p)
    world_pitch = 0.50 * p + 0.07 * p * pump      # top of the pole tilts forward toward the light
    key_w(arm, "pole", f, pitch=world_pitch - wing_pitch, roll=-wing_roll, yaw=0.06 * p)

# --------------------------------------------------------------------------- IDLE (145 frames = 6.0 s loop)
act = start_action(arm, "Idle")
for k in range(13):
    f = 1 + 12 * k
    ph = 2 * pi * (f - 1) / 144.0
    key_w(arm, "hips", f, pitch=0.0, roll=0.020 * sin(ph), yaw=0.025 * sin(ph), loc=(0.0, 0.0, 0.0))
    key_w(arm, "spine", f, pitch=0.035 + 0.030 * sin(ph), roll=0.020 * sin(ph + 0.7), yaw=0.040 * sin(ph + 0.3))
    key_w(arm, "neck1", f, pitch=0.050 * sin(ph + 0.5), yaw=0.050 * sin(ph + 0.2))
    key_w(arm, "neck2", f, pitch=-0.040 + 0.060 * sin(ph + 1.0), roll=0.050 * sin(ph + 0.3), yaw=0.080 * sin(ph + 0.7))
    key_w(arm, "head", f, pitch=0.050 * sin(ph + 1.4), roll=0.045 * sin(ph + 0.6), yaw=0.140 * sin(ph + 0.5))
    key_w(arm, "hat", f, pitch=0.035 * sin(ph + 1.6), roll=0.030 * sin(ph + 0.8))
    key_w(arm, "jaw", f, pitch=0.0)
    key_w(arm, "wing.L", f, pitch=0.050 * sin(ph), roll=0.060 * sin(ph + 0.4))
    key_w(arm, "wing.R", f, pitch=0.015 * sin(ph))
    key_w(arm, "pole", f, pitch=-0.015 * sin(ph), roll=-0.010 * sin(ph + 0.4))
    key_w(arm, "pole_lantern", f, pitch=0.13 * sin(ph + 0.4), roll=0.10 * sin(ph + 1.2))
    key_w(arm, "sash", f, pitch=0.10 * sin(ph + 0.6), yaw=0.16 * sin(ph + 1.0))
# blinks at frames 41 (1.67 s) and 113 (4.67 s) -> every 3.0 s including across the loop wrap
for F in (41, 113):
    add_blink(arm, F)
set_blink(arm, 1, 0.0, 1.0)
set_blink(arm, 145, 0.0, 1.0)
print("Idle frames 1-145, blinks at 41 and 113")
push_action(arm, act, "Idle")

# --------------------------------------------------------------------------- TALK (49 frames = 2.0 s: beak clacks + nods + free-wing gestures)
act = start_action(arm, "Talk")
TF = [1, 5, 9, 13, 17, 21, 25, 29, 33, 37, 41, 45, 49]
L_arr   = [0.0, 0.50, 0.90, 1.00, 0.85, 1.00, 0.88, 1.00, 0.85, 0.72, 0.45, 0.20, 0.0]
J_arr   = [0.02, 0.15, 0.95, 0.30, 0.05, 0.90, 0.22, 1.00, 0.30, 0.85, 0.18, 0.05, 0.02]
G_arr   = [0.0, 0.45, 0.85, 0.50, 0.20, 0.80, 0.45, 0.90, 0.50, 0.40, 0.20, 0.08, 0.0]
for i, f in enumerate(TF):
    L = L_arr[i]
    nod = sin(i * 1.9) * L
    key_w(arm, "hips", f, pitch=0.0, yaw=0.05 * L, loc=(0.0, 0.0, 0.0))
    key_w(arm, "spine", f, pitch=0.030 + 0.150 * L, roll=0.03 * L * sin(i * 2.0), yaw=-0.07 * L)
    key_w(arm, "neck1", f, pitch=0.200 * L, yaw=0.05 * L)
    key_w(arm, "neck2", f, pitch=0.140 * L + 0.100 * nod, roll=0.04 * L * sin(i * 2.2), yaw=0.06 * L)
    key_w(arm, "head", f, pitch=0.100 * L + 0.140 * nod, roll=0.06 * L * sin(i * 2.1), yaw=0.10 * L * sin(i * 2.1))
    key_w(arm, "hat", f, pitch=-0.070 * L, roll=0.04 * L * sin(i * 1.9))
    key_w(arm, "jaw", f, pitch=0.44 * J_arr[i])          # beak opens (lower mandible swings down)
    key_w(arm, "wing.L", f, pitch=0.18 * L, roll=-0.10 * L, yaw=0.55 * L * (0.55 + 0.45 * sin(i * 1.6)))
    key_w(arm, "wing.R", f, pitch=0.020 * L)
    key_w(arm, "pole", f, pitch=-0.020 * L + 0.015 * L * sin(i * 1.3))
    key_w(arm, "pole_lantern", f, pitch=0.12 * L * sin(i * 1.8), roll=0.08 * L * sin(i * 1.3))
    key_w(arm, "sash", f, pitch=0.08 * L, yaw=0.12 * L)
    set_blink(arm, f, 0.0, 1.0)
add_blink(arm, 23)
add_blink(arm, 41)
print("Talk frames 1-49, jaw peak 0.44 rad")
push_action(arm, act, "Talk")

# --------------------------------------------------------------------------- POINT (37 frames = 1.5 s one-shot)
act = start_action(arm, "Point")
PF  = [1, 6, 11, 15, 19, 23, 28, 33, 37]
P_arr = [0.0, 0.55, 1.00, 1.00, 0.97, 1.00, 0.94, 0.45, 0.0]
P_pump = [0.0, -0.2, 0.9, -0.6, 0.5, -0.4, 0.2, 0.0, 0.0]
P_jaw = [0.05, 0.10, 0.85, 0.20, 0.60, 0.15, 0.25, 0.10, 0.03]
P_lan = [0.00, 0.16, -0.26, 0.18, -0.16, 0.14, -0.10, 0.06, 0.00]
for i, f in enumerate(PF):
    p = P_arr[i]
    pump = P_pump[i]
    key_w(arm, "hips", f, pitch=0.0, yaw=-0.06 * p, loc=(0.0, 0.0, 0.0))
    key_w(arm, "spine", f, pitch=0.045 + 0.085 * p + 0.02 * p * pump, roll=-0.045 * p, yaw=-0.15 * p)
    key_w(arm, "neck1", f, pitch=0.090 * p, yaw=-0.05 * p)
    key_w(arm, "neck2", f, pitch=0.050 * p, yaw=-0.05 * p)
    key_w(arm, "head", f, pitch=-0.020 * p, roll=0.03 * p, yaw=-0.085 * p)
    key_w(arm, "hat", f, pitch=-0.060 * p, roll=0.04 * p)
    key_w(arm, "jaw", f, pitch=0.40 * P_jaw[i])
    key_w(arm, "wing.L", f, pitch=-0.32 * p, roll=-0.48 * p - 0.10 * p * pump, yaw=0.18 * p)
    key_pole_point(arm, f, p, pump)
    key_w(arm, "pole_lantern", f, pitch=P_lan[i], roll=0.05 * p * pump)
    key_w(arm, "sash", f, pitch=0.14 * p + 0.04 * p * pump, yaw=0.10 * p)
    set_blink(arm, f, 0.0, 1.0)
for df, p, sz in ((-2, 0.0, 1.0), (-1, 0.5, 1.05), (0, 1.72, 1.12), (1, 1.72, 1.12), (2, 0.5, 1.05), (3, 0.0, 1.0)):
    set_blink(arm, 19 + df, p, sz)
print("Point frames 1-37")
push_action(arm, act, "Point")

# ============================================================================= QA MEASUREMENTS (pre-export)
RES = {"pell": {"triangles": TRIS, "bones": [b.name for b in arm.data.bones], "verts": len(body.data.vertices),
                "blended_verts": multi, "materials": [m.name for m in body.data.materials], "clips": {}}}
acts = {a.name: a for a in bpy.data.actions}

def measure_clip(name, frames):
    arm.animation_data.use_nla = False
    arm.animation_data.action = acts[name]
    out = {}
    for f in frames:
        gm = eval_group_minmax_z(arm, body, f, {"pole": POLE_IDX, "pole_lantern": LANT_IDX, "jaw": JAW_IDX, "leg.L": DOM["leg.L"], "leg.R": DOM["leg.R"]})
        bpy.context.scene.frame_set(f)
        bpy.context.view_layer.update()
        lant = eval_bone_world(arm, f, "pole_lantern")
        jaw = eval_bone_world(arm, f, "jaw", tail=True)
        out[f] = {"minz": {g: round(v[0], 4) for g, v in gm.items()},
                  "lantern_maxz_minz": [round(gm["pole_lantern"][1], 4), round(gm["pole_lantern"][0], 4)],
                  "lantern_head": [round(lant.x, 3), round(lant.y, 3), round(lant.z, 3)],
                  "jaw_tail": [round(jaw.y, 3), round(jaw.z, 3)],
                  "jaw_pitch": round(arm.pose.bones["jaw"].rotation_euler.x, 3),
                  "lid_L_pitch": round(arm.pose.bones["eyelid.L"].rotation_euler.x, 3)}
    arm.animation_data.action = None
    arm.animation_data.use_nla = True
    reset_pose(arm)
    return out

RES["pell"]["clips"]["Idle"] = {"frames": [1, 145], "duration_s": 6.0, "measure": measure_clip("Idle", [1, 13, 25, 37, 41, 45, 61, 85, 113, 117, 133, 145])}
RES["pell"]["clips"]["Talk"] = {"frames": [1, 49], "duration_s": 2.0, "measure": measure_clip("Talk", TF)}
RES["pell"]["clips"]["Point"] = {"frames": [1, 37], "duration_s": 1.5, "measure": measure_clip("Point", PF)}

print("\n--- Pell QA ---")
for nm, fr in (("Talk", TF), ("Point", PF)):
    m = RES["pell"]["clips"][nm]["measure"]
    for f in fr:
        print("%s f%02d lantern(x,y,z)=%s zrange=%s jawPitch=%.2f lid=%.2f" % (
            nm, f, m[f]["lantern_head"], m[f]["lantern_maxz_minz"], m[f]["jaw_pitch"], m[f]["lid_L_pitch"]))
i = RES["pell"]["clips"]["Idle"]["measure"]
print("Idle f1 legs minz:", i[1]["minz"]["leg.L"], i[1]["minz"]["leg.R"], " eyelid f41/45:", i[41]["lid_L_pitch"], i[45]["lid_L_pitch"], " lantern zrange f1:", i[1]["lantern_maxz_minz"])

reset_pose(arm)
bpy.context.scene.frame_set(1)
out = os.path.join(HERE, "pell.glb")
export_glb(out)
with open(os.path.join(HERE, "pell_build_qa.json"), "w") as fh:
    json.dump(RES, fh, indent=1)
print("Exported", out, "size", os.path.getsize(out))
