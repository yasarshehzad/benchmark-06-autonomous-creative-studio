"""FENLIGHT - Wick, the little fen lamplighter (player character) - Stage B revision.
Run: blender -b --python projects/game/stage-b/blender/build_wick.py

Stage B changes implemented here:
  * one tapered lofted raincoat (hem -> neck) + flared capelet shell (no stacked rings/tori)
  * hat brim narrowed to ~1.25x head width and tilted back 8 deg
  * leaf ears pulled out through/past the brim
  * smooth blended skin weights on hips/spine, spine/arm shoulders, leg/foot, scarf tails
  * eyelid bones (eyelid.L / eyelid.R) with baked blinks every 3 s in Idle
  * foot bones + analytically planted Walk (2.4 cm hip bob, 6 deg lean, waddle, staff taps)
  * new clip LiftLantern (30 frames @ 24 fps = 1.21 s)
Clips exported: Idle, Walk, Interact, LiftLantern.
Front of character faces -Y in Blender (= +Z in glTF / three.js). +X is the character's left.
"""
import bpy, math, sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from charlib import *
from math import radians as R, sin, cos, pi

HERE = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------------- materials (Stage B palette anchors) ----------------
M_COAT   = make_mat("wick_coat_coral", (1.000, 0.455, 0.341), rough=0.60)   # #ff7457
M_COATD  = make_mat("wick_coat_deep",  (0.800, 0.310, 0.225), rough=0.64)
M_HAT    = make_mat("wick_hat_gold",   (0.941, 0.647, 0.282), rough=0.56)   # #f0a548
M_HATT   = make_mat("wick_hat_trim",   (0.620, 0.360, 0.125), rough=0.60)
M_SCARF  = make_mat("wick_scarf_teal", (0.184, 0.639, 0.604), rough=0.64)   # #2fa39a
M_SCARFD = make_mat("wick_scarf_deep", (0.105, 0.440, 0.430), rough=0.66)
M_SKIN   = make_mat("wick_skin",       (0.970, 0.840, 0.660), rough=0.50)
M_MUZZLE = make_mat("wick_muzzle",     (1.000, 0.900, 0.760), rough=0.50)
M_BLUSH  = make_mat("wick_blush",      (0.960, 0.500, 0.380), rough=0.60)
M_NOSE   = make_mat("wick_nose",       (0.480, 0.220, 0.150), rough=0.34)
M_BROW   = make_mat("wick_brow",       (0.700, 0.420, 0.220), rough=0.60)
M_SCLERA = make_mat("wick_eye_white",  (1.000, 0.970, 0.900), rough=0.15)
M_IRIS   = make_mat("wick_eye_iris",   (0.130, 0.360, 0.400), rough=0.07)
M_PUPIL  = make_mat("wick_eye_pupil",  (0.015, 0.045, 0.060), rough=0.05)
M_SPARK  = make_mat("wick_eye_spark",  (1.000, 1.000, 1.000), rough=0.10, emis=(1.0, 0.97, 0.88), emis_strength=2.6)
M_LID    = make_mat("wick_eyelid",     (0.930, 0.780, 0.580), rough=0.55)
M_BOOT   = make_mat("wick_boot_navy",  (0.070, 0.150, 0.220), rough=0.45)
M_SOLE   = make_mat("wick_boot_sole",  (0.040, 0.070, 0.100), rough=0.60)
M_BRASS  = make_mat("wick_brass",      (0.920, 0.660, 0.260), rough=0.30, metal=0.85)
M_WOOD   = make_mat("wick_staff_wood", (0.280, 0.170, 0.100), rough=0.78)
M_IRON   = make_mat("wick_iron",       (0.070, 0.090, 0.110), rough=0.40, metal=0.80)
M_GLASS  = make_mat("wick_lantern_glass", (1.000, 0.680, 0.300), rough=0.20, emis=(1.0, 0.56, 0.20), emis_strength=5.0)
M_POM    = make_mat("wick_hat_pom",    (1.000, 0.800, 0.420), rough=0.30, emis=(1.0, 0.62, 0.22), emis_strength=2.8)

# ---------------- key coordinates ----------------
EYE = (0.165, -0.335, 1.175)       # left eye centre (x mirrored for right)
STAFF_X, STAFF_Y = -0.655, -0.065  # staff shaft axis
GRIP_Z = 0.60                      # staff bone head height; tip is 0.60 m below it
HAT_PIVOT = (0.0, 0.0, 1.47)
HAT_TILT = R(-8.0)

# ---------------- armature ----------------
bones = [
    ("root",     (0, 0, 0.0),                 (0, 0, 0.22),               None),
    ("hips",     (0, 0, 0.44),                (0, 0, 0.58),               "root"),
    ("spine",    (0, 0, 0.58),                (0, 0, 0.90),               "hips"),
    ("head",     (0, 0, 0.90),                (0, 0, 1.40),               "spine"),
    ("hat",      (0, 0, 1.44),                (0.06, 0.12, 2.00),         "head"),
    ("arm.L",    (0.30, -0.01, 0.865),        (0.55, -0.03, 0.64),        "spine"),
    ("arm.R",    (-0.30, -0.01, 0.865),       (-0.555, -0.045, 0.64),     "spine"),
    ("leg.L",    (0.17, 0, 0.44),             (0.17, 0, 0.16),            "hips"),
    ("leg.R",    (-0.17, 0, 0.44),            (-0.17, 0, 0.16),           "hips"),
    ("foot.L",   (0.17, 0, 0.16),             (0.17, -0.24, 0.06),        "leg.L"),
    ("foot.R",   (-0.17, 0, 0.16),            (-0.17, -0.24, 0.06),       "leg.R"),
    ("scarf1",   (0.10, 0.31, 0.875),         (0.155, 0.56, 0.79),        "spine"),
    ("scarf2",   (0.155, 0.56, 0.79),         (0.22, 0.84, 0.715),        "scarf1"),
    ("staff",    (STAFF_X, STAFF_Y, GRIP_Z),  (STAFF_X, STAFF_Y, 1.25),   "arm.R"),
    ("lantern",  (-0.728, -0.245, 1.80),      (-0.728, -0.245, 1.42),     "staff"),
    ("eyelid.L", EYE,                         (EYE[0], EYE[1], EYE[2] + 0.2), "head"),
    ("eyelid.R", (-EYE[0], EYE[1], EYE[2]),   (-EYE[0], EYE[1], EYE[2] + 0.2), "head"),
]
arm = make_armature("Wick", bones)

# ---------------- coat weights: smooth hips <-> spine gradient ----------------
def coat_w(co, r=None, th=None):
    t = smoothstep(0.40, 0.80, co.z)
    return {"hips": 1.0 - t, "spine": t}

# ---------------- ONE tapered raincoat (hem -> neck) ----------------
coat_rows = [
    (0.335, 0.395, 0.335, 0.0, 0.000),
    (0.365, 0.405, 0.342, 0.0, 0.000),
    (0.420, 0.398, 0.336, 0.0, -0.004),
    (0.500, 0.368, 0.315, 0.0, -0.008),
    (0.560, 0.348, 0.302, 0.0, -0.008),
    (0.640, 0.336, 0.296, 0.0, -0.006),
    (0.740, 0.322, 0.286, 0.0, -0.004),
    (0.840, 0.298, 0.268, 0.0, 0.000),
    (0.905, 0.262, 0.240, 0.0, 0.000),
    (0.955, 0.215, 0.200, 0.0, 0.000),
    (0.985, 0.155, 0.150, 0.0, 0.000),
]
loft_z("coat", coat_rows, [M_COAT, M_COATD], row_mat=[1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
       seg=28, cap_bottom=True, cap_top=True, weights=coat_w)

# ---------------- flared capelet shell over the shoulders ----------------
cape_rows = [
    (0.742, 0.492, 0.436, 0.0, 0.000),
    (0.775, 0.474, 0.420, 0.0, 0.000),
    (0.828, 0.432, 0.386, 0.0, 0.000),
    (0.882, 0.372, 0.337, 0.0, 0.000),
    (0.925, 0.305, 0.282, 0.0, 0.000),
    (0.955, 0.245, 0.230, 0.0, 0.000),
]
CAPE_WOB = [0.014, 0.008, 0.002, 0.0, 0.0, 0.0]
loft_z("capelet", cape_rows, [M_COATD, M_HAT], row_mat=[1, 0, 0, 0, 0],
       seg=28, cap_bottom=True, cap_top=True, weights=coat_w,
       wobble=lambda r, th: CAPE_WOB[r] * sin(3 * th + 1.2))

# ---------------- belt band + brass buckle + buttons + placket ----------------
belt_rows = [
    (0.525, 0.362, 0.312, 0.0, -0.008),
    (0.545, 0.372, 0.320, 0.0, -0.008),
    (0.585, 0.366, 0.315, 0.0, -0.008),
    (0.605, 0.355, 0.307, 0.0, -0.008),
]
loft_z("belt", belt_rows, [M_HATT], row_mat=[0, 0, 0], seg=28, cap_bottom=False, cap_top=False, weights=coat_w)
o = box("buckle", (0.0, -0.345, 0.565), (0.145, 0.055, 0.125), M_BRASS, None, bevel=0.022)
bake(o); set_weights(o, lambda co, i: coat_w(co))
o = box("buckle_pin", (0.0, -0.376, 0.565), (0.05, 0.02, 0.055), M_HATT, None, bevel=0.01)
bake(o); set_weights(o, lambda co, i: coat_w(co))

placket_pts = [(0, -0.343, 0.400), (0, -0.331, 0.500), (0, -0.316, 0.600),
               (0, -0.305, 0.700), (0, -0.293, 0.800), (0, -0.276, 0.870), (0, -0.252, 0.915)]
tube("placket", placket_pts, [(0.05, 0.02), (0.05, 0.02), (0.05, 0.018), (0.048, 0.018),
                              (0.046, 0.016), (0.042, 0.015), (0.034, 0.014)],
     [M_COATD], seg=8, cap=True, weights=lambda co, r, t, th: coat_w(co), up_ref=(0, 1, 0))
for bz, by in ((0.47, -0.360), (0.63, -0.338), (0.79, -0.318)):
    o = uvsphere("button", (0.0, by, bz), (0.044, 0.030, 0.044), M_BRASS, None, seg=12, rings=8)
    bake(o); set_weights(o, lambda co, i: coat_w(co))

# ---------------- scarf collar roll, knot, striped trailing tails ----------------
scarf_rows = [
    (0.862, 0.305, 0.282, 0.0, 0.000),
    (0.888, 0.362, 0.332, 0.0, 0.000),
    (0.925, 0.398, 0.362, 0.0, 0.000),
    (0.962, 0.392, 0.356, 0.0, 0.004),
    (0.995, 0.352, 0.326, 0.0, 0.008),
    (1.015, 0.300, 0.280, 0.0, 0.010),
]
loft_z("scarf_wrap", scarf_rows, [M_SCARF], seg=28, cap_bottom=True, cap_top=True,
       weights=lambda co, r, th: {"spine": 1.0})
uvsphere("scarf_knot", (0.09, 0.305, 0.876), (0.105, 0.095, 0.100), M_SCARFD, "scarf1", seg=14, rings=10)

def tail_weights(co, r, t, th):
    return blend2("scarf1", "scarf2", smoothstep(0.28, 0.70, t))

def _radii(vals, n):
    src = [i / (len(vals) - 1) for i in range(len(vals))]
    out = []
    for k in range(n):
        x = k / (n - 1)
        for a, b, va, vb in zip(src, src[1:], vals, vals[1:]):
            if a <= x <= b:
                f = (x - a) / (b - a) if b > a else 0.0
                out.append(va + (vb - va) * f)
                break
    return out

def tail(name, ctrl, a_vals, b_vals, mat, sub=2, tip_ctrl=None, tip_a=None, tip_b=None, tip_mat=M_HAT):
    pts = catmull(ctrl, sub=sub)
    n = len(pts)
    a = _radii(a_vals, n); b = _radii(b_vals, n)
    tube(name, pts, list(zip(a, b)), [mat], seg=10, cap=True, weights=tail_weights, up_ref=(0, 0, 1))
    if tip_ctrl:
        tpts = catmull(tip_ctrl, sub=2)
        tn = len(tpts)
        ta = _radii(tip_a, tn); tb = _radii(tip_b, tn)
        tube(name + "_tip", tpts, list(zip(ta, tb)), [tip_mat], seg=10, cap=True,
             weights=lambda co, r, t, th: {"scarf2": 1.0}, up_ref=(0, 0, 1))

tail("scarf_tail1",
     [(0.10, 0.33, 0.870), (0.125, 0.44, 0.845), (0.155, 0.56, 0.790), (0.185, 0.68, 0.745), (0.20, 0.77, 0.725)],
     [0.060, 0.095, 0.105, 0.100, 0.088], [0.028, 0.034, 0.034, 0.032, 0.028], M_SCARF,
     tip_ctrl=[(0.195, 0.75, 0.728), (0.22, 0.83, 0.712), (0.235, 0.885, 0.705)],
     tip_a=[0.080, 0.062, 0.022], tip_b=[0.030, 0.026, 0.014])
tail("scarf_tail2",
     [(0.055, 0.32, 0.858), (0.07, 0.43, 0.815), (0.085, 0.54, 0.755), (0.10, 0.63, 0.700), (0.11, 0.69, 0.675)],
     [0.055, 0.075, 0.072, 0.062, 0.050], [0.026, 0.030, 0.030, 0.028, 0.024], M_SCARFD,
     tip_ctrl=[(0.105, 0.675, 0.685), (0.118, 0.735, 0.662), (0.125, 0.78, 0.652)],
     tip_a=[0.050, 0.038, 0.016], tip_b=[0.024, 0.020, 0.010])

# ---------------- arms: blended shoulder sleeves, cuffs, hands ----------------
def arm_side(sx, bone, wrist, hand_c):
    sh = Vector((sx * 0.30, -0.01, 0.865))
    wr = Vector(wrist)
    mid = sh.lerp(wr, 0.5) + Vector((0, -0.005, 0.008))
    pts = catmull([tuple(sh), tuple(mid), tuple(wr)], sub=4)
    n = len(pts)
    radii = [(0.128 - 0.028 * (k / (n - 1)), 0.128 - 0.028 * (k / (n - 1))) for k in range(n)]
    def aw(co, r, t, th):
        return blend2("spine", bone, smoothstep(0.05, 0.52, t))
    tube("sleeve" + bone, pts, radii, [M_COAT], seg=14, cap=True, weights=aw, up_ref=(0, 1, 0))
    # cuff band around the wrist
    d = (wr - sh).normalized()
    cpts = [tuple(wr - d * 0.055), tuple(wr - d * 0.02), tuple(wr + d * 0.022)]
    tube("cuff" + bone, cpts, [(0.114, 0.114), (0.120, 0.120), (0.112, 0.112)], [M_HATT], seg=14,
         cap=True, weights=lambda co, r, t, th: {bone: 1.0}, up_ref=(0, 1, 0))
    uvsphere("hand" + bone, hand_c, (0.104, 0.100, 0.104), M_SKIN, bone, seg=18, rings=12)

arm_side(1, "arm.L", (0.55, -0.03, 0.64), (0.615, -0.04, 0.585))
arm_side(-1, "arm.R", (-0.555, -0.045, 0.64), (-0.632, -0.055, 0.585))

# ---------------- legs, flat-soled boots (foot bones keep soles planted) ----------------
for sx, leg, foot in ((0.17, "leg.L", "foot.L"), (-0.17, "leg.R", "foot.R")):
    lpts = catmull([(sx, 0.0, 0.46), (sx, 0.0, 0.30), (sx, 0.0, 0.12)], sub=2)
    n = len(lpts)
    lrad = [(0.122 - 0.022 * (k / (n - 1)), 0.122 - 0.022 * (k / (n - 1))) for k in range(n)]
    tube("leg" + leg, lpts, lrad, [M_BOOT], seg=14, cap=True,
         weights=lambda co, r, t, th, leg=leg, foot=foot: blend2(leg, foot, 1.0 - smoothstep(0.13, 0.27, co.z)),
         up_ref=(0, 1, 0))
    loft_z("bootcuff" + leg, [(0.300, 0.126, 0.126, sx, 0.0), (0.330, 0.138, 0.138, sx, 0.0), (0.352, 0.128, 0.128, sx, 0.0)],
           [M_COATD], seg=14, cap_bottom=False, cap_top=False, weights=lambda co, r, th, leg=leg: {leg: 1.0})
    # boot upper (rounded) + flat sole loft + coral toe cap -> all on the foot bone
    uvsphere("boot" + foot, (sx, -0.055, 0.118), (0.145, 0.212, 0.105), M_BOOT, foot, seg=18, rings=10)
    loft_z("sole" + foot, [(0.000, 0.128, 0.188, sx, -0.060), (0.022, 0.155, 0.225, sx, -0.060), (0.060, 0.147, 0.212, sx, -0.060)],
           [M_SOLE], seg=18, cap_bottom=True, cap_top=True, weights=lambda co, r, th, foot=foot: {foot: 1.0})
    uvsphere("toecap" + foot, (sx, -0.238, 0.098), (0.106, 0.086, 0.072), M_COATD, foot, seg=16, rings=8)

# ---------------- staff + hanging lantern ----------------
shaft_ctrl = [(STAFF_X, STAFF_Y, 0.02), (STAFF_X, STAFF_Y, 0.40), (STAFF_X, STAFF_Y, 0.90),
              (STAFF_X, STAFF_Y, 1.35), (STAFF_X, STAFF_Y, 1.64), (-0.657, -0.075, 1.72),
              (-0.664, -0.105, 1.785), (-0.682, -0.155, 1.825), (-0.708, -0.205, 1.832), (-0.728, -0.245, 1.805)]
shaft_pts = catmull(shaft_ctrl, sub=2)
sn = len(shaft_pts)
shaft_r = [0.034 - 0.007 * min(1.0, k / (sn * 0.55)) for k in range(sn)]
tube("staff_shaft", shaft_pts, [(r, r) for r in shaft_r], [M_WOOD], seg=10, cap=True,
     weights=lambda co, r, t, th: {"staff": 1.0}, up_ref=(0, 1, 0))
loft_z("staff_ferrule", [(0.000, 0.024, 0.024, STAFF_X, STAFF_Y), (0.012, 0.044, 0.044, STAFF_X, STAFF_Y),
                         (0.060, 0.047, 0.047, STAFF_X, STAFF_Y), (0.115, 0.037, 0.037, STAFF_X, STAFF_Y)],
       [M_BRASS], seg=12, cap_bottom=True, cap_top=True, weights=lambda co, r, th: {"staff": 1.0})
tube("staff_grip", [(STAFF_X, STAFF_Y, 0.50), (STAFF_X, STAFF_Y, 0.58), (STAFF_X, STAFF_Y, 0.665)],
     [(0.043, 0.043), (0.045, 0.045), (0.043, 0.043)], [M_SCARF], seg=10, cap=True,
     weights=lambda co, r, t, th: {"staff": 1.0}, up_ref=(0, 1, 0))
uvsphere("staff_knob", (-0.728, -0.245, 1.80), (0.052, 0.052, 0.052), M_BRASS, "staff", seg=12, rings=8)

LX, LY = -0.728, -0.245
cyl("lant_chain", (LX, LY, 1.715), 0.012, 0.17, M_IRON, "lantern", verts=8)
torus("lant_ring", (LX, LY, 1.615), 0.036, 0.014, M_BRASS, "lantern", rot=(R(90), 0, 0), major=14, minor=6)
cone("lant_cap", (LX, LY, 1.555), 0.125, 0.045, 0.105, M_IRON, "lantern", verts=16)
uvsphere("lant_glass", (LX, LY, 1.445), (0.102, 0.102, 0.125), M_GLASS, "lantern", seg=18, rings=12)
torus("lant_rib_a", (LX, LY, 1.445), 0.105, 0.012, M_IRON, "lantern", rot=(R(90), 0, 0), major=16, minor=6)
torus("lant_rib_b", (LX, LY, 1.445), 0.105, 0.012, M_IRON, "lantern", rot=(0, R(90), 0), major=16, minor=6)
cone("lant_base", (LX, LY, 1.305), 0.070, 0.115, 0.075, M_IRON, "lantern", verts=16)

# ---------------- head, muzzle, cheeks, big glossy eyes with lids ----------------
uvsphere("head_main", (0, -0.02, 1.13), (0.41, 0.37, 0.355), M_SKIN, "head", seg=32, rings=20)
uvsphere("muzzle", (0, -0.30, 1.065), (0.195, 0.135, 0.130), M_MUZZLE, "head", seg=22, rings=12)
uvsphere("nose", (0, -0.432, 1.105), (0.056, 0.046, 0.042), M_NOSE, "head", seg=14, rings=8)
smile_pts = [(-0.078, -0.404, 1.036), (-0.042, -0.424, 1.017), (0.0, -0.430, 1.010),
             (0.042, -0.424, 1.017), (0.078, -0.404, 1.036)]
tube("smile", smile_pts, [(0.013, 0.010), (0.013, 0.010), (0.013, 0.010), (0.013, 0.010), (0.013, 0.010)],
     [M_NOSE], seg=6, cap=True, weights=lambda co, r, t, th: {"head": 1.0}, up_ref=(0, 0, 1))

for sx in (1, -1):
    ex, ey, ez = sx * EYE[0], EYE[1], EYE[2]
    uvsphere("cheek", (sx * 0.268, -0.276, 1.035), (0.092, 0.050, 0.068), M_BLUSH, "head",
             rot=(0, 0, sx * 0.55), seg=14, rings=8)
    # eyeball + iris + pupil + two catchlights
    uvsphere("eye_white", (ex, ey, ez), (0.118, 0.078, 0.138), M_SCLERA, "head", rot=(0, 0, sx * 0.18), seg=24, rings=14)
    uvsphere("eye_iris", (ex + sx * 0.012, ey - 0.060, ez - 0.004), (0.084, 0.032, 0.102), M_IRIS, "head",
             rot=(0, 0, sx * 0.18), seg=18, rings=10)
    uvsphere("eye_pupil", (ex + sx * 0.014, ey - 0.070, ez - 0.004), (0.056, 0.026, 0.070), M_PUPIL, "head", seg=16, rings=8)
    uvsphere("eye_spark1", (ex + sx * 0.014 - 0.028, ey - 0.090, ez + 0.036), (0.030, 0.016, 0.034), M_SPARK, "head", seg=10, rings=6)
    uvsphere("eye_spark2", (ex + sx * 0.014 + 0.030, ey - 0.088, ez - 0.040), (0.014, 0.010, 0.016), M_SPARK, "head", seg=8, rings=6)
    # eyelid dome (bone head sits at the eye centre; closes by pitching +1.72 rad about X)
    lid_bone = "eyelid.L" if sx > 0 else "eyelid.R"
    dome("eyelid" + lid_bone, (ex, ey, ez), (0.130, 0.090, 0.150), M_LID, lid_bone, rings=6, seg=16)
    # expressive brow
    uvsphere("brow", (sx * 0.17, -0.333, 1.328), (0.105, 0.028, 0.027), M_BROW, "head", rot=(0, -sx * 0.20, sx * 0.26), seg=12, rings=6)

# ---------------- leaf ears pulled out past the brim ----------------
for sx in (1, -1):
    ctrl = [(sx * 0.33, 0.000, 1.135), (sx * 0.46, 0.010, 1.195), (sx * 0.60, 0.025, 1.270),
            (sx * 0.74, 0.045, 1.350), (sx * 0.86, 0.065, 1.425), (sx * 0.93, 0.080, 1.475)]
    pts = catmull(ctrl, sub=2)
    n = len(pts)
    a = _radii([0.070, 0.125, 0.142, 0.130, 0.090, 0.020], n)
    b = _radii([0.040, 0.058, 0.060, 0.052, 0.038, 0.012], n)
    tube("ear", pts, list(zip(a, b)), [M_SKIN], seg=12, cap=True,
         weights=lambda co, r, t, th: {"head": 1.0}, up_ref=(0, 1, 0))
    # inner ear (blush) slightly forward on the ear face
    ipts = [(x, y - 0.038 - 0.02 * k / (n - 1), z + 0.004) for k, (x, y, z) in enumerate(pts[2:-1])]
    ia = _radii([0.085, 0.095, 0.080, 0.055, 0.030], len(ipts))
    ib = [0.022] * len(ipts)
    tube("ear_inner", ipts, list(zip(ia, ib)), [M_BLUSH], seg=10, cap=True,
         weights=lambda co, r, t, th: {"head": 1.0}, up_ref=(0, 1, 0))

# ---------------- drooping lantern-bud hat (narrow brim, tilted back 8 deg) ----------------
hat_objs = []
hat_objs.append(loft_z("hat_brim", [
    (1.418, 0.285, 0.275, 0.0, 0.0),
    (1.403, 0.440, 0.425, 0.0, 0.0),
    (1.392, 0.512, 0.492, 0.0, 0.0),
    (1.402, 0.524, 0.504, 0.0, 0.0),
    (1.424, 0.495, 0.476, 0.0, 0.0),
    (1.446, 0.395, 0.380, 0.0, 0.0),
    (1.462, 0.275, 0.265, 0.0, 0.0),
    (1.470, 0.160, 0.155, 0.0, 0.0),
], [M_HAT, M_HATT], row_mat=[0, 0, 1, 1, 0, 0, 0], seg=32, weights=lambda co, r, th: {"hat": 1.0}))

hat_objs.append(loft_z("hat_crown", [
    (1.458, 0.330, 0.320, 0.000, 0.000),
    (1.500, 0.322, 0.312, 0.000, 0.004),
    (1.600, 0.280, 0.275, 0.004, 0.018),
    (1.720, 0.225, 0.222, 0.012, 0.045),
    (1.840, 0.165, 0.165, 0.026, 0.080),
    (1.940, 0.115, 0.115, 0.048, 0.125),
    (2.020, 0.082, 0.082, 0.082, 0.180),
    (2.070, 0.065, 0.065, 0.125, 0.235),
    (2.085, 0.050, 0.050, 0.155, 0.262),
], [M_HAT], seg=26, weights=lambda co, r, th: {"hat": 1.0}))

hat_objs.append(loft_z("hat_band", [
    (1.468, 0.336, 0.326, 0.0, 0.000),
    (1.488, 0.342, 0.332, 0.0, 0.002),
    (1.535, 0.326, 0.318, 0.0, 0.008),
    (1.555, 0.312, 0.305, 0.0, 0.010),
], [M_SCARF], seg=26, cap_bottom=False, cap_top=False, weights=lambda co, r, th: {"hat": 1.0}))

hat_objs.append(uvsphere("hat_gem", (0.0, -0.332, 1.520), (0.072, 0.042, 0.072), M_BRASS, "hat", seg=14, rings=8))
hat_objs.append(uvsphere("hat_pom", (0.185, 0.295, 2.080), (0.095, 0.095, 0.095), M_POM, "hat", seg=16, rings=10))
hat_objs.append(torus("hat_pom_ring", (0.135, 0.235, 2.048), 0.072, 0.022, M_BRASS, "hat",
                      rot=(R(58), R(24), 0), major=14, minor=6))
for k, (ctrl, mat) in enumerate([
    ([(0.255, 0.220, 1.500), (0.300, 0.290, 1.420), (0.330, 0.345, 1.325)], M_SCARF),
    ([(0.195, 0.270, 1.490), (0.225, 0.350, 1.405), (0.245, 0.405, 1.305)], M_SCARFD),
]):
    pts = catmull(ctrl, sub=2)
    n = len(pts)
    a = _radii([0.032, 0.042, 0.034, 0.018], n)
    b = _radii([0.028, 0.034, 0.028, 0.014], n)
    hat_objs.append(tube("tassel%d" % k, pts, list(zip(a, b)), [mat], seg=8, cap=True,
                         weights=lambda co, r, t, th: {"hat": 1.0}, up_ref=(1, 0, 0)))

bpy.context.view_layer.update()   # make sure every hat object's matrix_world is current before tilting
for o in hat_objs:
    rotate_about(o, HAT_PIVOT, 'X', HAT_TILT)

# ---------------- join & bind ----------------
body = join_parts("Wick_Body", arm)
TRIS = tri_count(body)
multi = sum(1 for v in body.data.vertices if sum(1 for g in v.groups if g.weight > 0.02) > 1)
print("Wick tris:", TRIS, "bones:", len(arm.data.bones), "verts:", len(body.data.vertices),
      "blended verts:", multi, "materials:", len(body.data.materials))

# ---------------- ground / shape reference groups ----------------
DOM = dominant_groups(body)
STAFF_IDX = DOM["staff"]
LANT_IDX = DOM["lantern"]
FOOT_L_IDX = DOM["foot.L"]
FOOT_R_IDX = DOM["foot.R"]

# ============================================================================= ANIMATIONS
def set_blink(arm, frame, lid_L, lid_R):
    """lid_* = (pitch, local_scale_z); 0.0 = open."""
    for bone, (p, sz) in (("eyelid.L", lid_L), ("eyelid.R", lid_R)):
        key_w(arm, bone, frame, pitch=p, scale=(1.0, 1.0, sz))

def add_blink(arm, F, both=True):
    """Bake a 5-frame blink (open -> closed -> open) centred on frame F."""
    for df, p, sz in ((-2, 0.0, 1.0), (-1, 0.50, 1.14), (0, 1.72, 1.70), (1, 1.72, 1.70), (2, 0.50, 1.14), (3, 0.0, 1.0)):
        set_blink(arm, F + df, (p, sz), (p, sz))

def set_staff_world_pitch(arm, frame, arm_pitch):
    """Used when the staff is airborne: cancel the arm pitch and add the desired world pitch."""
    pass

def solve_staff(arm, body, frame, arm_pitch, target_z=0.0, world_bias=0.0):
    """Iteratively key the `staff` bone pitch so the ferrule bottom sits at world z = target_z
    (target_z = 0 -> planted on the ground plane).  Returns the solved world pitch."""
    bpy.context.scene.frame_set(frame)
    bpy.context.view_layer.update()
    grip = arm.pose.bones["staff"].head
    phi = math.acos(max(-1.0, min(1.0, (grip.z - target_z) / 0.60)))
    for _ in range(6):
        key_w(arm, "staff", frame, pitch=phi - arm_pitch)
        bpy.context.scene.frame_set(frame)
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        ev = body.evaluated_get(dg)
        me = ev.to_mesh()
        mz = min((body.matrix_world @ me.vertices[i].co).z for i in STAFF_IDX)
        ev.to_mesh_clear()
        err = mz - target_z
        if abs(err) < 0.0008:
            break
        # the ferrule cannot reach lower than (grip.z - 0.60): keep the staff vertical there instead of diverging
        if err > 0.0 and phi < 0.035:
            phi = 0.0
            break
        phi = max(0.0, phi - err / (0.60 * max(0.30, sin(phi))))
    key_w(arm, "staff", frame, pitch=phi - arm_pitch)
    return phi

def key_staff_air(arm, frame, arm_pitch, world_pitch):
    key_w(arm, "staff", frame, pitch=world_pitch - arm_pitch)

def plant_arm_and_staff(arm, body, frame, arm_pitch, target_tip=0.0, roll=0.0):
    """Keep the staff grip at rest height (0.60 m) while the torso breathes/bobs:
    the right arm absorbs the torso's vertical delta via a small arm.R translation, then the
    staff pitch is solved so the ferrule sits exactly at z = target_tip (0 = planted on ground)."""
    key_w(arm, "arm.R", frame, pitch=arm_pitch, roll=roll, loc=(0.0, 0.0, 0.0))   # clean zero-loc key
    bpy.context.scene.frame_set(frame)
    bpy.context.view_layer.update()
    gz = arm.pose.bones["staff"].head.z
    dz = (GRIP_Z - gz)
    key_w(arm, "arm.R", frame, pitch=arm_pitch, roll=roll, loc=(0.0, 0.0, dz))
    bpy.context.scene.frame_set(frame)
    bpy.context.view_layer.update()
    return solve_staff(arm, body, frame, arm_pitch, target_tip)

# --------------------------------------------------------------------------- IDLE (145 frames = 6.0 s loop)
act = start_action(arm, "Idle")
IDLE_N = 144
for k in range(13):
    f = 1 + 12 * k
    ph = 2 * pi * (f - 1) / IDLE_N
    aR = 0.018 * sin(ph + 0.9)
    # feet stay planted: the breathing heave lives on the spine, the right arm absorbs it to hold the staff
    key_w(arm, "hips", f, pitch=0.0, roll=0.012 * sin(ph), yaw=0.015 * sin(ph + 0.5), loc=(0.0, 0.0, 0.0))
    key_w(arm, "spine", f, pitch=0.022 + 0.022 * sin(ph), roll=0.016 * sin(ph + 0.7), yaw=0.022 * sin(ph + 0.4),
          loc=(0.0, 0.0, 0.008 * sin(ph)))
    key_w(arm, "head", f, pitch=0.035 * sin(ph + 0.9), roll=0.080 * sin(ph + 0.35),
          yaw=0.10 * sin(ph + 1.3) + 0.03 * sin(2 * ph))
    key_w(arm, "hat", f, pitch=0.050 * sin(ph + 1.5), roll=0.060 * sin(ph + 1.0), yaw=0.025 * sin(ph + 0.4))
    key_w(arm, "arm.L", f, pitch=0.07 * sin(ph + 0.6), roll=-0.04 - 0.025 * sin(ph + 0.2))
    key_w(arm, "leg.L", f); key_w(arm, "leg.R", f)
    key_w(arm, "foot.L", f); key_w(arm, "foot.R", f)
    key_w(arm, "scarf1", f, pitch=0.035 + 0.11 * sin(ph + 0.2), yaw=0.17 * sin(ph + 1.1))
    key_w(arm, "scarf2", f, pitch=0.15 * sin(ph - 0.25), yaw=0.27 * sin(ph + 0.7))
    key_w(arm, "lantern", f, pitch=0.11 * sin(ph + 0.5), roll=0.075 * sin(ph + 1.4))
    plant_arm_and_staff(arm, body, f, aR)
# blinks at frames 33 (1.33 s) and 105 (4.33 s) -> every 3.0 s, including across the loop wrap
for F in (33, 105):
    add_blink(arm, F)
set_blink(arm, 1, (0.0, 1.0), (0.0, 1.0))
set_blink(arm, 145, (0.0, 1.0), (0.0, 1.0))
print("Idle frames 1-145, blinks at 33 and 105")
push_action(arm, act, "Idle")

# --------------------------------------------------------------------------- WALK (33 frames = 1.33 s loop, 2 steps)
act = start_action(arm, "Walk")
A = 0.36            # leg stride amplitude (rad, ~20.6 deg)
LEG_L = 0.28        # pivot (hip z=0.44) to ankle (z=0.16) length
ROLL_A = 0.072      # waddle roll amplitude (rad, ~4.1 deg each side)
WALK_KEYS = [1, 5, 9, 13, 17, 21, 25, 29, 33]
for f in WALK_KEYS:
    ph = 2 * pi * (f - 1) / 32.0
    s, c = sin(ph), cos(ph)
    s2, c2 = sin(2 * ph), cos(2 * ph)
    legL = -A * s
    legR = A * s
    swL = max(0.0, c) ** 1.4      # left leg swings forward while c > 0
    swR = max(0.0, -c) ** 1.4
    hip_roll = -ROLL_A * c        # pelvis rolls toward the stance leg
    # planted-foot solve: stride drop (lowest at double support) + waddle roll lift of the stance hip
    hips_dz = -LEG_L * (1.0 - cos(A * abs(s))) + 0.17 * sin(ROLL_A * abs(c))   # total bob ~2.9 cm
    key_w(arm, "hips", f, pitch=0.0, roll=hip_roll, yaw=-0.11 * s, loc=(0.0, 0.0, hips_dz))
    key_w(arm, "spine", f, pitch=0.105 + 0.020 * c2, roll=0.085 * c, yaw=0.17 * s)   # ~6 deg lean into motion
    key_w(arm, "head", f, pitch=-0.075 + 0.020 * c2, roll=-0.045 * c, yaw=0.055 * s)
    key_w(arm, "hat", f, pitch=0.055 * cos(2 * ph + 0.5) + 0.015, roll=0.065 * cos(ph + 0.35), yaw=0.030 * s)
    key_w(arm, "leg.L", f, pitch=legL)
    key_w(arm, "leg.R", f, pitch=legR)
    # feet counter-rotate the pelvis roll so the soles stay flat; swing foot lifts and points its toe
    key_w(arm, "foot.L", f, pitch=-legL + 0.11 * swL, roll=-hip_roll, loc=(0.0, 0.0, 0.075 * swL))
    key_w(arm, "foot.R", f, pitch=-legR + 0.11 * swR, roll=-hip_roll, loc=(0.0, 0.0, 0.075 * swR))
    key_w(arm, "arm.L", f, pitch=0.050 + 0.46 * s, roll=-0.07 - 0.03 * c)
    aR = -0.05 - 0.07 * s
    key_w(arm, "scarf1", f, pitch=0.30 + 0.14 * sin(2 * ph - 0.5), yaw=0.10 * s)
    key_w(arm, "scarf2", f, pitch=0.24 + 0.20 * sin(2 * ph - 1.1), yaw=0.16 * sin(ph - 0.4))
    key_w(arm, "lantern", f, pitch=0.10 + 0.20 * sin(2 * ph - 1.2) + 0.07 * s, roll=0.10 * sin(ph - 0.6))
    set_blink(arm, f, (0.0, 1.0), (0.0, 1.0))
    # staff: planted on the ground while s >= 0 (every second step), lifted 6.5 cm and swung during the other half
    lift = 0.0 if s >= 0 else 0.065 * (max(0.0, -s) ** 1.2)
    plant_arm_and_staff(arm, body, f, aR, target_tip=lift, roll=-0.02)
print("Walk frames 1-33")
push_action(arm, act, "Walk")

# --------------------------------------------------------------------------- INTERACT (37 frames = 1.5 s one-shot: cheerful wave)
act = start_action(arm, "Interact")
IF   = [1, 7, 11, 15, 19, 23, 27, 31, 37]
r_ar = [0.0, 0.55, 1.0, 1.0, 1.0, 1.0, 1.0, 0.45, 0.0]          # arm raised amount
wv   = [0.0, 0.0, 0.42, -0.38, 0.42, -0.38, 0.34, 0.0, 0.0]       # wave yaw
hop  = [0.0, -0.020, -0.004, -0.016, -0.002, -0.016, -0.006, -0.020, 0.0]
for i, f in enumerate(IF):
    r = r_ar[i]
    wob = sin(2 * pi * i / 8.0)
    key_w(arm, "hips", f, pitch=0.0, roll=0.03 * r * wob, yaw=0.05 * r, loc=(0.0, 0.0, 0.0))
    key_w(arm, "spine", f, pitch=0.03 * r + 0.02 * r * wob, roll=0.055 * r, yaw=-0.11 * r,
          loc=(0.0, 0.0, hop[i] * r))
    key_w(arm, "head", f, pitch=-0.10 * r + 0.02 * r * wob, roll=0.11 * r, yaw=0.07 * r)
    key_w(arm, "hat", f, pitch=0.07 * r, roll=-0.05 * r, yaw=0.03 * r * wob)
    key_w(arm, "arm.L", f, pitch=-2.30 * r, roll=(-0.30 + 0.12 * wob) * r, yaw=wv[i])
    aR = 0.03 * r
    key_w(arm, "leg.L", f); key_w(arm, "leg.R", f)
    key_w(arm, "foot.L", f, pitch=0.0); key_w(arm, "foot.R", f, pitch=0.0)
    key_w(arm, "scarf1", f, pitch=0.16 * r + 0.06 * wob, yaw=0.14 * r)
    key_w(arm, "scarf2", f, pitch=0.14 * r + 0.10 * wob, yaw=0.20 * r)
    key_w(arm, "lantern", f, pitch=0.14 * sin(2 * pi * i / 8.0 + 0.4) * r, roll=0.07 * cos(2 * pi * i / 8.0) * r)
    set_blink(arm, f, (0.0, 1.0), (0.0, 1.0))
    plant_arm_and_staff(arm, body, f, aR)
# a happy blink mid-gesture
add_blink(arm, 21)
print("Interact frames 1-37")
push_action(arm, act, "Interact")

# --------------------------------------------------------------------------- LIFT LANTERN (30 frames = 1.21 s one-shot)
act = start_action(arm, "LiftLantern")
LF = [1, 5, 10, 15, 19, 23, 27, 30]
# per-key pose table
LL = {
    #      hip_dz  spine_p  armR    armL_p  armL_r  head_p  hat_p  scarf_p  lantern_p  staff_mode
    1:  (0.000,  0.000,   0.000,  0.000,  0.000,  0.000,  0.000,  0.000,  0.00, "plant"),
    5:  (-0.030, 0.060,   0.120,  0.120,  0.050,  0.060,  0.040,  -0.05,  0.10, "plant"),
    10: (0.020, -0.030,  -1.550, -0.150, -0.420, -0.100, -0.070, 0.28,  -0.20, "air:-0.05"),
    15: (0.035, -0.090,  -2.580, -0.180, -0.620, -0.170, -0.110, 0.40,  -0.30, "air:-0.14"),
    19: (0.030, -0.070,  -2.520, -0.160, -0.580, -0.150, -0.060, 0.30,  0.16, "air:-0.10"),
    23: (0.010, -0.020,  -1.350, -0.100, -0.360, -0.080, 0.030,  0.14,  0.26, "plant"),
    27: (-0.014, 0.030,  -0.180,  0.060, -0.060, 0.070,  0.070,  -0.08, 0.16, "plant"),
    30: (0.000,  0.000,   0.000,  0.000,  0.000,  0.000,  0.050,  0.050, 0.00, "plant"),
}
for f in LF:
    dz, sp, aR, aLp, aLr, hp, hatp, scp, lp, smode = LL[f]
    key_w(arm, "hips", f, pitch=0.0, loc=(0.0, 0.0, 0.0))
    # heave lives on the spine so both feet stay planted on the ground plane
    key_w(arm, "spine", f, pitch=sp + 0.022, loc=(0.0, 0.0, dz))
    key_w(arm, "head", f, pitch=hp, roll=-0.04 * (aLr))
    key_w(arm, "hat", f, pitch=hatp, roll=0.03)
    key_w(arm, "arm.L", f, pitch=aLp, roll=aLr)
    key_w(arm, "scarf1", f, pitch=scp, yaw=0.04)
    key_w(arm, "scarf2", f, pitch=scp * 0.9 + 0.04, yaw=0.06)
    key_w(arm, "lantern", f, pitch=lp, roll=0.05 * sin(f))
    key_w(arm, "leg.L", f); key_w(arm, "leg.R", f)
    key_w(arm, "foot.L", f, pitch=0.0); key_w(arm, "foot.R", f, pitch=0.0)
    set_blink(arm, f, (0.0, 1.0), (0.0, 1.0))
    if smode == "plant" and abs(aR) < 0.5:
        plant_arm_and_staff(arm, body, f, aR)
    elif smode == "plant":
        key_w(arm, "arm.R", f, pitch=aR)
        solve_staff(arm, body, f, aR, 0.0)
    else:
        key_w(arm, "arm.R", f, pitch=aR)
        key_staff_air(arm, f, aR, float(smode.split(":")[1]))
# excited blink at the peak
for df, p, sz in ((-2, 0.0, 1.0), (-1, 0.45, 1.12), (0, 1.45, 1.55), (1, 0.45, 1.12), (2, 0.0, 1.0)):
    set_blink(arm, 15 + df, (p, sz), (p, sz))
print("LiftLantern frames 1-30")
push_action(arm, act, "LiftLantern")

# ============================================================================= QA MEASUREMENTS (pre-export)
RES = {"wick": {"triangles": TRIS, "bones": [b.name for b in arm.data.bones], "verts": len(body.data.vertices),
                "blended_verts": multi, "materials": [m.name for m in body.data.materials], "clips": {}}}
acts = {a.name: a for a in bpy.data.actions}
def measure_clip(name, frames, groups=None):
    groups = groups or {"foot.L": FOOT_L_IDX, "foot.R": FOOT_R_IDX, "staff": STAFF_IDX, "lantern": LANT_IDX}
    arm.animation_data.use_nla = False
    arm.animation_data.action = acts[name]
    out = {}
    for f in frames:
        gm = eval_group_minmax_z(arm, body, f, groups)
        bpy.context.scene.frame_set(f)
        bpy.context.view_layer.update()
        lant = eval_bone_world(arm, f, "lantern")
        out[f] = {"ground_minz": {g: round(v[0], 4) for g, v in gm.items()},
                  "lantern_bone_z": round(lant.z, 4),
                  "lid_L_pitch": round(arm.pose.bones["eyelid.L"].rotation_euler.x, 3)}
    arm.animation_data.action = None
    arm.animation_data.use_nla = True
    reset_pose(arm)
    return out

RES["wick"]["clips"]["Idle"] = {"frames": [1, 145], "duration_s": 6.0, "measure": measure_clip("Idle", [1, 13, 25, 33, 37, 49, 61, 73, 85, 97, 105, 109, 121, 133, 145])}
RES["wick"]["clips"]["Walk"] = {"frames": [1, 33], "duration_s": 32 / 24.0, "measure": measure_clip("Walk", WALK_KEYS)}
RES["wick"]["clips"]["Interact"] = {"frames": [1, 37], "duration_s": 1.5, "measure": measure_clip("Interact", IF)}
RES["wick"]["clips"]["LiftLantern"] = {"frames": [1, 30], "duration_s": 29 / 24.0, "measure": measure_clip("LiftLantern", LF + [13, 15])}

print("\n--- Wick QA ---")
w = RES["wick"]["clips"]["Walk"]["measure"]
for f in WALK_KEYS:
    print("Walk f%02d  footL %+.4f  footR %+.4f  staff %+.4f  lanternZ %.3f" % (
        f, w[f]["ground_minz"]["foot.L"], w[f]["ground_minz"]["foot.R"], w[f]["ground_minz"]["staff"], w[f]["lantern_bone_z"]))
l = RES["wick"]["clips"]["LiftLantern"]["measure"]
def lant_c(f, tb):
    gm = eval_group_minmax_z(arm, body, f, {"lantern": LANT_IDX})["lantern"]
    return 0.5 * (gm[0] + gm[1])
arm.animation_data.use_nla = False
arm.animation_data.action = acts["LiftLantern"]
for f in LF:
    lc = lant_c(f, body)
    l[f]["lantern_glass_center_z"] = round(lc, 4)
    print("Lift f%02d  lanternGlassZ %.3f  staffMinZ %+.4f  footL %+.4f" % (f, lc, l[f]["ground_minz"]["staff"], l[f]["ground_minz"]["foot.L"]))
arm.animation_data.action = None
arm.animation_data.use_nla = True
reset_pose(arm)
i = RES["wick"]["clips"]["Idle"]["measure"]
print("Idle blink f33-37:", [(f, i[f]["lid_L_pitch"], i[f]["lantern_bone_z"], i[f]["ground_minz"]["staff"]) for f in (33, 37)])

# reset and export
reset_pose(arm)
bpy.context.scene.frame_set(1)
out = os.path.join(HERE, "wick.glb")
export_glb(out)
with open(os.path.join(HERE, "wick_build_qa.json"), "w") as fh:
    json.dump(RES, fh, indent=1)
print("Exported", out, "size", os.path.getsize(out))
