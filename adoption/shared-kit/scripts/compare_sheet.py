#!/usr/bin/env python3
"""Build a matched comparison sheet / contact sheet with native-aspect letterboxing.
Usage: python3 scripts/compare_sheet.py <out.jpg> --cols 2 --cell 960x540 --title "..." --label "A" --img path.jpg [--label "B" --img path2.jpg ...]
       python3 scripts/compare_sheet.py <out.jpg> --strip --cell 480x270 --title "..." --img f1.jpg --img f2.jpg ...
Images are scaled proportionally and never cropped. Labels live only in the sheet margins/header row.
"""
import sys, os, argparse
from PIL import Image, ImageDraw, ImageFont

def font(sz, bold=False):
    for p in ['/System/Library/Fonts/Supplemental/Arial Bold.ttf' if bold else '/System/Library/Fonts/Supplemental/Arial.ttf', '/System/Library/Fonts/Helvetica.ttc']:
        try: return ImageFont.truetype(p, sz)
        except Exception: pass
    return ImageFont.load_default()

def fit(img, cw, ch, bg=(18, 18, 18)):
    im = img.convert('RGB')
    s = min(cw / im.width, ch / im.height)
    nw, nh = max(1, round(im.width * s)), max(1, round(im.height * s))
    im = im.resize((nw, nh), Image.LANCZOS)
    cell = Image.new('RGB', (cw, ch), bg)
    cell.paste(im, ((cw - nw) // 2, (ch - nh) // 2))
    return cell

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('out'); ap.add_argument('--img', action='append', default=[]); ap.add_argument('--label', action='append', default=[]); ap.add_argument('--note', action='append', default=[])
    ap.add_argument('--cols', type=int, default=2); ap.add_argument('--cell', default='960x540'); ap.add_argument('--title', default=''); ap.add_argument('--strip', action='store_true'); ap.add_argument('--bg', default='#f2efe9'); ap.add_argument('--fg', default='#141414'); ap.add_argument('--pad', type=int, default=22); ap.add_argument('--web', action='store_true')
    a = ap.parse_args()
    cw, ch = [int(x) for x in a.cell.lower().split('x')]
    imgs = a.img; labels = a.label + [''] * len(imgs); notes = a.note + [''] * len(imgs)
    cols = len(imgs) if a.strip else min(a.cols, max(1, len(imgs)))
    rows = (len(imgs) + cols - 1) // cols
    bg = tuple(int(a.bg.lstrip('#')[i:i+2], 16) for i in (0, 2, 4)); fg = tuple(int(a.fg.lstrip('#')[i:i+2], 16) for i in (0, 2, 4))
    pad = a.pad; head = 54 if a.title else 0; lab_h = 34 if any(labels) else 0
    W = cols * cw + (cols + 1) * pad; H = head + rows * (ch + lab_h + pad) + pad
    sheet = Image.new('RGB', (W, H), bg); d = ImageDraw.Draw(sheet)
    if a.title:
        d.text((pad, 14), a.title, fill=fg, font=font(26, True))
    for i, p in enumerate(imgs):
        r, c = divmod(i, cols); x = pad + c * (cw + pad); y = head + pad + r * (ch + lab_h + pad)
        im = Image.open(p); sheet.paste(fit(im, cw, ch), (x, y))
        if labels[i]:
            d.text((x, y + ch + 7), labels[i], fill=fg, font=font(18, True))
        if notes[i]:
            f = font(15); tw = d.textlength(notes[i], font=f); d.text((x + cw - tw, y + ch + 9), notes[i], fill=(90, 90, 90), font=f)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    sheet.save(a.out, quality=92, optimize=True)
    print('sheet', a.out, sheet.size)

if __name__ == '__main__': main()
