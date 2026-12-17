"""Compose rendered stills into labelled pair frames / contact sheets (system python + PIL).
Run: python3 compose_sheets.py <raw_dir> <blender_dir> <evidence_dir>
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont

RAW, OUT, EVID = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(EVID, exist_ok=True)
BG = (14, 27, 36)

def font(sz):
    for p in ("/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/System/Library/Fonts/Supplemental/Arial.ttf", "/System/Library/Fonts/Helvetica.ttc"):
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, sz)
            except Exception:
                pass
    return ImageFont.load_default()

def load(n):
    return Image.open(os.path.join(RAW, n + ".png")).convert("RGB")

def sheet(name, tiles, tile_w=None, tile_h=420, title="", labels=None, cols=None):
    ims = [load(t) for t in tiles]
    if tile_w is None:
        tile_w = tile_h
    cols = cols or len(ims)
    rows = (len(ims) + cols - 1) // cols
    ims = [im.resize((tile_w, int(im.height * tile_w / im.width))) for im in ims]
    th = max(im.height for im in ims)
    pad, hdr = 8, 44
    W = cols * tile_w + (cols + 1) * pad
    H = hdr + rows * (th + 30 + pad) + pad
    canvas = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(canvas)
    d.text((pad + 4, 10), title, fill=(255, 225, 160), font=font(24))
    f = font(16)
    for i, im in enumerate(ims):
        r, c = divmod(i, cols)
        x = pad + c * (tile_w + pad)
        y = hdr + r * (th + 30 + pad)
        canvas.paste(im, (x, y))
        if labels:
            d.text((x + 4, y + th + 5), labels[i], fill=(210, 230, 235), font=f)
    out = os.path.join(OUT, name)
    canvas.save(out)
    return out

produced = []
# ---- main previews (front 3/4 + 3/4-behind) ----
for ch, title in (("wick", "Wick - front 3/4 (Idle frame 1)"), ("pell", "Old Pell - front 3/4 (Idle frame 1)")):
    load(ch + "_preview").save(os.path.join(OUT, ch + "_preview.png"))
    produced.append(os.path.join(OUT, ch + "_preview.png"))
    load(ch + "_behind").save(os.path.join(OUT, ch + "_preview_3q_behind.png"))
    produced.append(os.path.join(OUT, ch + "_preview_3q_behind.png"))

# ---- Wick blink pair ----
produced.append(sheet("wick_blink_pair.png", ["wick_blink_open", "wick_blink_closed"], tile_w=480,
                      title="Wick - Idle blink pair (eyelid.L / eyelid.R bones)", labels=["open: Idle frame 29", "closed: Idle frame 33 (pitch 1.72 rad)"], cols=2))
# ---- Wick pose / clip frames ----
produced.append(sheet("wick_clip_sheet.png", ["wick_walk_f09", "wick_walk_f25", "wick_interact_f15", "wick_lift_f05", "wick_lift_f15", "wick_lift_f27"],
                      tile_w=380, title="Wick - Walk (f09/f25), Interact (f15), LiftLantern (f05 / f15 peak / f27 plant)",
                      labels=["Walk f09: L contact, staff planted", "Walk f25: mid-swing, staff lifted 6.5 cm", "Interact f15: wave gesture",
                              "LiftLantern f05: anticipation", "LiftLantern f15: staff overhead (+0.6 m)", "LiftLantern f27: staff re-planted"], cols=3))
# ---- Pell beak-open pair ----
produced.append(sheet("pell_beak_pair.png", ["pell_talk_closed", "pell_beak_open"], tile_w=480,
                      title="Old Pell - Talk beak pair (jaw bone + lower mandible)", labels=["closed: Talk frame 17 (jaw 0.02 rad)", "open: Talk frame 9 (jaw 0.42 rad clack)"], cols=2))
produced.append(sheet("pell_point_sheet.png", ["pell_point_f06", "pell_point_f11", "pell_point_f15", "pell_point_f33"],
                      tile_w=360, title="Old Pell - Point clip (f06 raise, f11 thrust, f15 hold, f33 recover)",
                      labels=["Point f06: raise", "Point f11: thrust pole/lantern forward", "Point f15: hold", "Point f33: recover"], cols=4))
produced.append(sheet("pell_clip_sheet.png", ["pell_preview", "pell_behind", "pell_talk_closed", "pell_beak_open", "pell_point_f11", "pell_idle_f41"],
                      tile_w=340, title="Old Pell - Idle, Talk, Point stills", labels=["Idle f01 front", "Idle f01 3/4 behind", "Talk f17 (beak closed)", "Talk f09 (beak open)", "Point f11", "Idle blink closed f41"], cols=3))
for p in produced:
    print("wrote", p, os.path.getsize(p))
