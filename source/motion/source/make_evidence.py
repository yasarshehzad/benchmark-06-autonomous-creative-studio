#!/usr/bin/env python3
"""ORLA Stage B — evidence builder (probes, motion, warm share, text windows, contact sheets, sync report).
Usage: python3 source/make_evidence.py   (run from projects/motion/stage-b; needs out/*.mp4 + sound/*.wav)"""
import glob, json, math, os, re, shutil, subprocess, sys, tempfile, wave, colorsys, array
from PIL import Image, ImageChops, ImageStat, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
STAGE = os.path.dirname(HERE)
ROOT = os.path.abspath(os.path.join(STAGE, '..', '..', '..'))
EV = os.path.join(STAGE, 'evidence')
for d in ['probes', 'contact-sheets', 'previews', 'safe-zones', 'key-visuals', 'frames']:
    os.makedirs(os.path.join(EV, d), exist_ok=True)
FFMPEG = '/opt/homebrew/bin/ffmpeg' if os.path.exists('/opt/homebrew/bin/ffmpeg') else 'ffmpeg'
FFPROBE = '/opt/homebrew/bin/ffprobe' if os.path.exists('/opt/homebrew/bin/ffprobe') else 'ffprobe'
FPS = 24

FINALS = {
    'hero_free': 'out/orla-hero-typography-free-1080p.mp4',
    'hero_branded': 'out/orla-hero-branded-1080p.mp4',
    'vertical': 'out/orla-vertical-1080x1920.mp4',
    'cutdown': 'out/orla-cutdown-6s-1080p.mp4',
    'hero_free_720': 'out/web/orla-hero-typography-free-720p.mp4',
    'hero_branded_720': 'out/web/orla-hero-branded-720p.mp4',
    'vertical_720': 'out/web/orla-vertical-720x1280.mp4',
    'cutdown_720': 'out/web/orla-cutdown-6s-720p.mp4',
}
TIMELINE = json.load(open(os.path.join(STAGE, 'control', 'timeline.json')))
THEME = json.load(open(os.path.join(STAGE, 'control', 'theme.json')))
COPY = json.load(open(os.path.join(STAGE, 'control', 'copy.json')))


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def decode_frames(mp4, tmpdir, w, h, fps=None, start=None, n=None):
    os.makedirs(tmpdir, exist_ok=True)
    for f in glob.glob(os.path.join(tmpdir, '*.jpg')):
        os.remove(f)
    vf = f'scale={w}:{h}'
    cmd = [FFMPEG, '-hide_banner', '-loglevel', 'error', '-y']
    if start is not None: cmd += ['-ss', f'{start:.3f}']
    cmd += ['-i', mp4]
    if n is not None: cmd += ['-frames:v', str(n)]
    cmd += ['-vf', vf, '-q:v', '2', os.path.join(tmpdir, 'f_%05d.jpg')]
    run(cmd)
    return sorted(glob.glob(os.path.join(tmpdir, 'f_*.jpg')))


# ------------------------------------------------------------------ 1. media probes + loudness
def probe_all():
    files = [os.path.join(STAGE, p) for p in FINALS.values() if os.path.exists(os.path.join(STAGE, p))]
    wavs = sorted(glob.glob(os.path.join(STAGE, 'sound', '*.wav')))
    out = os.path.join(EV, 'probes', 'media-probe.json')
    r = run(['python3', os.path.join(ROOT, 'scripts', 'media_probe.py')] + files + wavs + ['--json', out])
    rows = json.load(open(out))
    summary = []
    for row in rows:
        v = row.get('video') or {}
        a = row.get('audio') or {}
        l = row.get('loudness') or {}
        summary.append({
            'file': os.path.relpath(row['file'], STAGE), 'bytes': row['bytes'], 'duration_s': row['duration_s'],
            'video': f"{v.get('codec')}/{v.get('profile')} {v.get('width')}x{v.get('height')} {v.get('fps')} {v.get('pix_fmt')} frames={v.get('nb_frames')}" if v else None,
            'audio': f"{a.get('codec')} {a.get('sample_rate')}Hz {a.get('channels')}ch {a.get('bitrate_kbps')}kbps dur={a.get('duration_s')}" if a else None,
            'loudness': l if l else None,
        })
    json.dump(summary, open(os.path.join(EV, 'probes', 'summary.json'), 'w'), indent=2)
    return summary


# ------------------------------------------------------------------ 2. motion curves
def motion_curve(mp4, tmpdir, w=320, h=180):
    files = decode_frames(mp4, tmpdir, w, h)
    prev = None; deltas = []
    for f in files:
        im = Image.open(f).convert('L')
        if prev is not None:
            deltas.append(round(ImageStat.Stat(ImageChops.difference(im, prev)).mean[0], 3))
        prev = im
    return deltas


def motion_stats(deltas, fps=FPS):
    n = len(deltas)
    sec = {}
    for i, d in enumerate(deltas):
        s = int((i + 1) / fps)
        sec.setdefault(s, []).append(d)
    per_sec = [round(sum(v) / len(v), 3) for k, v in sorted(sec.items())]
    mean = sum(deltas) / max(1, n)
    mx = max(deltas) if deltas else 0
    mi = deltas.index(mx) if deltas else 0
    def win(a, b):
        arr = deltas[max(0, int(round(a * fps)) - 1): min(n, int(round(b * fps)) - 1)]
        return round(sum(arr) / max(1, len(arr)), 3)
    # cut detection: local maxima >= 18 that stand out from neighbours
    peaks = []
    for i in range(1, n - 1):
        if deltas[i] >= 16 and deltas[i] >= 2.2 * max(1.0, sorted(deltas[max(0, i - 6):i + 7])[3]):
            peaks.append({'t': round((i + 1) / fps, 3), 'delta': deltas[i]})
    return {'frames': n, 'mean': round(mean, 3), 'peak': mx, 'peak_t': round((mi + 1) / fps, 3), 'per_second_means': per_sec, 'window_mean': {'19.5-23.0': win(19.5, 23.0), '0.0-2.5': win(0.0, 2.5), '8.5-13.5': win(8.5, 13.5), '23.0-26.0': win(23.0, 26.0) if n > 26 * fps else None}, 'cut_candidates': peaks}


# ------------------------------------------------------------------ 3. colour analysis
def warm_metrics(im):
    """Warm-pixel share: HSV hue in [0,48] deg (or >=345) with S>0.25 and V>0.12. Returns share + brightest saturated pixel hue/pos."""
    im = im.convert('RGB')
    w, h = im.size
    px = im.load()
    step = 2
    tot = 0; warm = 0
    best_v = -1.0; best = None
    for y in range(0, h, step):
        for x in range(0, w, step):
            r, g, b = px[x, y]
            tot += 1
            if r + g + b < 40: continue
            hh, ss, vv = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
            hue = hh * 360.0
            if ss > 0.25 and vv > 0.12 and (hue <= 48 or hue >= 345):
                warm += 1
            if ss > 0.45 and vv > 0.25 and vv * ss > best_v:
                best_v = vv * ss; best = {'x': round(x / w, 3), 'y': round(y / h, 3), 'hue_deg': round(hue, 1), 'sat': round(ss, 2), 'val': round(vv, 2)}
    return round(warm / max(1, tot), 4), best


def warm_per_shot(mp4, tmpdir, shots, w=240, h=135):
    files = decode_frames(mp4, tmpdir, w, h)
    rows = []
    for s in shots:
        vals = []
        for i, f in enumerate(files):
            t = i / FPS
            if s['in'] <= t < s['out']:
                if (i % 6) != 0 and not (s['in'] <= t < s['in'] + 0.5): continue
                share, best = warm_metrics(Image.open(f))
                vals.append(share)
        rows.append({'shot': s['id'], 'in': s['in'], 'out': s['out'], 'samples': len(vals), 'warm_share_mean': round(sum(vals) / max(1, len(vals)), 4), 'warm_share_max': round(max(vals) if vals else 0, 4)})
    # frame at 22.5 s
    i225 = int(round(22.5 * FPS))
    share225, best225 = warm_metrics(Image.open(files[i225])) if i225 < len(files) else (None, None)
    return rows, {'t': 22.5, 'warm_share': share225, 'brightest_saturated_pixel': best225}


# ------------------------------------------------------------------ 4. text windows
def text_windows_hero(tmpdir_free, tmpdir_branded, w=480, h=270):
    a = decode_frames(os.path.join(STAGE, FINALS['hero_free']), tmpdir_free, w, h)
    b = decode_frames(os.path.join(STAGE, FINALS['hero_branded']), tmpdir_branded, w, h)
    n = min(len(a), len(b))
    diffs = []
    for i in range(n):
        A = Image.open(a[i]).convert('RGB'); B = Image.open(b[i]).convert('RGB')
        d = ImageStat.Stat(ImageChops.difference(A, B)).mean
        diffs.append(round(sum(d) / 3.0, 3))
    thr = 0.6
    on = [i for i, d in enumerate(diffs) if d > thr]
    # group into windows
    wins = []
    for i in on:
        if wins and i - wins[-1][1] <= 1: wins[-1][1] = i
        else: wins.append([i, i])
    # closing 1-frame gaps
    merged = []
    for a0, b0 in wins:
        if merged and a0 - merged[-1][1] <= 2: merged[-1][1] = b0
        else: merged.append([a0, b0])
    # the picture differs after 26.0 (end card vs held packshot) — report contiguous differing ranges
    return {'method': 'mean abs RGB diff between typography-free and branded 1080p masters, 480x270, threshold 0.6/255', 'threshold': thr, 'frames_differing': len(on), 'windows_t': [[round(a / FPS, 3), round((b + 1) / FPS, 3)] for a, b in merged], 'per_frame_diff_head': diffs[:5], 'max_diff': max(diffs) if diffs else 0}


def text_windows_bright(mp4, tmpdir, y0, y1, x0, x1, thr_lum=185, min_count=40):
    """Detect bright cream text in the band y0..y1 (fractions) by counting bright low-saturation pixels."""
    files = decode_frames(mp4, tmpdir, 270, 480)
    counts = []
    for f in files:
        im = Image.open(f).convert('RGB'); W, H = im.size; px = im.load()
        c = 0
        for y in range(int(y0 * H), int(y1 * H), 2):
            for x in range(int(x0 * W), int(x1 * W), 2):
                r, g, b = px[x, y]
                if r > 200 and g > 185 and b > 150 and (r - b) > 8:
                    c += 1
        counts.append(c)
    on = [i for i, c in enumerate(counts) if c >= min_count]
    wins = []
    for i in on:
        if wins and i - wins[-1][1] <= 2: wins[-1][1] = i
        else: wins.append([i, i])
    return [[round(a / FPS, 3), round((b + 1) / FPS, 3)] for a, b in wins], counts


def cutdown_card_window(mp4, tmpdir):
    files = decode_frames(mp4, tmpdir, 160, 90)
    on = []
    for i, f in enumerate(files):
        im = Image.open(f).convert('RGB')
        st = ImageStat.Stat(im)
        mean = sum(st.mean) / 3.0
        if mean > 150: on.append(i)   # cream card is far brighter than any dusk frame
    wins = []
    for i in on:
        if wins and i - wins[-1][1] <= 1: wins[-1][1] = i
        else: wins.append([i, i])
    return [[round(a / FPS, 3), round((b + 1) / FPS, 3)] for a, b in wins]


# ------------------------------------------------------------------ 5. contact sheets & previews
def labeled_sheet(frames, cols, out, tw, th, labels, title, margin=26):
    rows = (len(frames) + cols - 1) // cols
    head = 46
    S = Image.new('RGB', (cols * tw, head + rows * (th + margin)), (12, 19, 34))
    d = ImageDraw.Draw(S)
    font = None
    for fp in ['/System/Library/Fonts/Helvetica.ttc', '/System/Library/Fonts/Supplemental/Arial.ttf']:
        if os.path.exists(fp):
            try: font = ImageFont.truetype(fp, 16); fs = ImageFont.truetype(fp, 22); break
            except Exception: pass
    d.text((16, 11), title, fill=(242, 229, 207), font=fs or font)
    for k, (f, lab) in enumerate(zip(frames, labels)):
        im = Image.open(f).convert('RGB').resize((tw, th), Image.LANCZOS)
        x = (k % cols) * tw; y = head + (k // cols) * (th + margin)
        S.paste(im, (x, y + margin))
        d.text((x + 8, y + 4), lab, fill=(242, 229, 207), font=font)
    S.save(out, quality=90)
    return out


def make_sheets():
    tmp = tempfile.mkdtemp(prefix='orla_sheets_')
    sheets = {}
    # hero: 1 frame per second from 1080p branded (28 frames @ 1 fps starting at 0.0)
    files = decode_frames(os.path.join(STAGE, FINALS['hero_branded']), tmp, 480, 270)
    idxs = list(range(0, len(files), 24))
    labeled_sheet([files[i] for i in idxs], 5, os.path.join(EV, 'contact-sheets', 'hero-branded-1fps-contact-sheet.jpg'), 384, 216,
                  [f"{i / FPS:.2f}s" for i in idxs], 'ORLA — The Last Light · hero branded master · 1 frame/s (1920×1080 · 24 fps)')
    # hero free: 10 evenly spaced
    filesf = decode_frames(os.path.join(STAGE, FINALS['hero_free']), tmp, 480, 270)
    idxs = [int(round(i * (len(filesf) - 1) / 11)) for i in range(12)]
    labeled_sheet([filesf[i] for i in idxs], 4, os.path.join(EV, 'contact-sheets', 'hero-typography-free-12frames.jpg'), 384, 216,
                  [f"{i / FPS:.2f}s" for i in idxs], 'ORLA — The Last Light · hero typography-free master · 12 evenly spaced frames (0 text)')
    # vertical: 8 evenly spaced
    fv = decode_frames(os.path.join(STAGE, FINALS['vertical']), tmp, 216, 384)
    idxs = [int(round(i * (len(fv) - 1) / 7)) for i in range(8)]
    labeled_sheet([fv[i] for i in idxs], 8, os.path.join(EV, 'contact-sheets', 'vertical-8frames-contact-sheet.jpg'), 216, 384,
                  [f"{i / FPS:.2f}s" for i in idxs], 'ORLA — vertical 9:16 (1080×1920) · 8 evenly spaced frames')
    # cutdown: 6 evenly spaced
    fc = decode_frames(os.path.join(STAGE, FINALS['cutdown']), tmp, 480, 270)
    idxs = [int(round(i * (len(fc) - 1) / 5)) for i in range(6)]
    labeled_sheet([fc[i] for i in idxs], 3, os.path.join(EV, 'contact-sheets', 'cutdown-6s-contact-sheet.jpg'), 480, 270,
                  [f"{i / FPS:.2f}s" for i in idxs], 'ORLA — 6 s cutdown (1920×1080) · 6 evenly spaced frames')
    # preview stills at key beats from 1080p branded (full-res frames)
    hi = tempfile.mkdtemp(prefix='orla_prev_')
    beats = [('01_flutes_macro_0.8', 0.8), ('02_arc_reveal_5.2', 5.2), ('03_cap_top_inlay_7.2', 7.2), ('04_cap_lift_vapour_7.95', 7.95),
             ('05_pour_10.5', 10.5), ('06_inside_glass_15.2', 15.2), ('07_slice_eclipse_17.4', 17.4), ('08_handoff_21.5', 21.5),
             ('09_handoff_end_23.0', 23.0), ('10_packshot_24.4', 24.4), ('11_endcard_27.2', 27.2)]
    for name, t in beats:
        f = decode_frames(os.path.join(STAGE, FINALS['hero_branded']), hi, 1920, 1080, start=t, n=1)[0]
        Image.open(f).convert('RGB').save(os.path.join(EV, 'previews', f'hero-{name}.jpg'), quality=92)
    # vertical text-moment frames + safe zone overlays
    safe_beats = [('tagline_11.4', 11.4), ('orla_13.5', 13.5)]
    for name, t in safe_beats:
        f = decode_frames(os.path.join(STAGE, FINALS['vertical']), hi, 1080, 1920, start=t, n=1)[0]
        im = Image.open(f).convert('RGB')
        im.save(os.path.join(EV, 'safe-zones', f'vertical-{name}-clean.jpg'), quality=92)
        ov = im.copy(); d = ImageDraw.Draw(ov, 'RGBA')
        W, H = ov.size
        top = int(0.14 * H); bot = int(0.80 * H)
        d.rectangle([0, 0, W, top], fill=(255, 60, 60, 95)); d.rectangle([0, bot, W, H], fill=(255, 60, 60, 95))
        d.line([(0, top), (W, top)], fill=(255, 80, 80, 230), width=4)
        d.line([(0, bot), (W, bot)], fill=(255, 80, 80, 230), width=4)
        d.line([(0, 300), (W, 300)], fill=(120, 255, 160, 220), width=3); d.line([(0, 1400), (W, 1400)], fill=(120, 255, 160, 220), width=3)
        lab = 'RED = forbidden top 14% / bottom 20% · GREEN = allowed type band y 300–1400 px'
        d.rectangle([0, 0, W, 54], fill=(10, 16, 30, 225)); d.text((24, 16), lab, fill=(242, 229, 207))
        ov.save(os.path.join(EV, 'safe-zones', f'vertical-{name}-safe-zones.jpg'), quality=90)
    # vertical 8 preview frames
    for name, t in [('v1_cap_hook_0.5', 0.5), ('v2_pour_3.2', 3.2), ('v3_eclipse_6.4', 6.4), ('v4_handoff_8.8', 8.8), ('v5_tagline_11.4', 11.4), ('v5_orla_13.5', 13.5)]:
        f = decode_frames(os.path.join(STAGE, FINALS['vertical']), hi, 540, 960, start=t, n=1)[0]
        Image.open(f).convert('RGB').save(os.path.join(EV, 'previews', f'vertical-{name}.jpg'), quality=92)
    # cutdown previews
    for name, t in [('c1_cap_release_0.5', 0.5), ('c2_pour_1.5', 1.5), ('c3_eclipse_3.35', 3.35), ('c4_glow_4.25', 4.25), ('c5_cream_card_5.2', 5.2)]:
        f = decode_frames(os.path.join(STAGE, FINALS['cutdown']), hi, 1920, 1080, start=t, n=1)[0]
        Image.open(f).convert('RGB').save(os.path.join(EV, 'previews', f'cutdown-{name}.jpg'), quality=92)
    shutil.rmtree(tmp, ignore_errors=True); shutil.rmtree(hi, ignore_errors=True)
    return sheets


# ------------------------------------------------------------------ 6. audio sync report
def read_wav(path):
    w = wave.open(path, 'rb')
    n = w.getnframes(); sr = w.getframerate(); ch = w.getnchannels()
    a = array.array('h'); a.frombytes(w.readframes(n)); w.close()
    L = [a[i] / 32768.0 for i in range(0, len(a), ch)]
    R = [a[i + 1] / 32768.0 for i in range(0, len(a), ch)] if ch >= 2 else L
    return L, R, sr


def band_env(L, R, sr, band):
    x = [(L[i] + R[i]) * 0.5 for i in range(len(L))]
    lo, hi = band
    # simple band emphasis: first difference for highs, moving average for lows
    if lo >= 1500:
        y = [x[i] - x[i - 1] for i in range(1, len(x))]
    elif hi <= 400:
        k = max(1, int(sr / (hi * 2)))
        y = []; acc = 0.0
        for i, v in enumerate(x):
            acc += v
            if i >= k: acc -= x[i - k]
            y.append(acc / k)
    else:
        k = max(1, int(sr / (hi * 2)))
        hp = [x[i] - (sum(x[max(0, i - k):i + 1]) / min(i + 1, k + 1)) for i in range(len(x))]
        y = []; acc = 0.0
        for i, v in enumerate(hp):
            acc += v
            if i >= k2: acc -= hp[i - k2]
            y.append(acc / k2)
    win = int(0.005 * sr)  # 5 ms RMS windows
    env = []
    for i in range(0, len(y) - win, win):
        s = 0.0
        for v in y[i:i + win]: s += v * v
        env.append(math.sqrt(s / win))
    return env, win / sr


def onset(L, R, sr, target, search=(-0.30, 0.35), band=(1500, 9000), frac=0.22):
    env, dt = band_env(L, R, sr, band)
    i0 = max(0, int((target + search[0]) / dt)); i1 = min(len(env), int((target + search[1]) / dt))
    seg = env[i0:i1]
    pk = max(seg) if seg else 0
    thr = pk * frac
    # noise floor before target-0.15
    floor = sum(env[max(0, i0):max(1, i0 + int(0.1 / dt))]) / max(1, int(0.1 / dt))
    onset_i = None
    for k in range(int(0.10 / dt), len(seg)):
        if seg[k] > max(thr, floor * 2.5):
            onset_i = i0 + k; break
    if onset_i is None: return {'target_s': target, 'detected_s': None, 'delta_ms': None}
    t = onset_i * dt
    return {'target_s': target, 'detected_s': round(t, 4), 'delta_ms': round((t - target) * 1000, 1), 'delta_frames_24fps': round((t - target) * FPS, 2), 'peak_env_in_window': round(pk, 5), 'noise_floor': round(floor, 6)}


def sync_report():
    result = {}
    specs = {
        'hero': ('sound/orla-hero-28_5s.wav', [('hiss', 7.4, (1500, 9000)), ('plop', 17.4, (0, 300)), ('tink', 23.0, (1700, 3200))]),
        'vertical': ('sound/orla-vertical-14s.wav', [('hiss', 0.86, (1500, 9000)), ('plop', 5.7, (0, 300)), ('tink', 10.0, (1700, 3200))]),
        'cutdown': ('sound/orla-cutdown-6s.wav', [('hiss', 0.20, (1500, 9000)), ('plop', 3.2, (0, 300))]),
    }
    for cut, (rel, cues) in specs.items():
        L, R, sr = read_wav(os.path.join(STAGE, rel))
        rows = []
        for name, target, band in cues:
            r = onset(L, R, sr, target, band=band)
            r['cue'] = name; r['band_hz'] = band
            rows.append(r)
        # loudest foley: compare peak RMS in cue windows (hiss, clicks, pour, plop, tink)
        def rms_win(a, b):
            i0, i1 = int(a * sr), min(len(L), int(b * sr))
            s = 0.0
            for i in range(i0, i1): s += (L[i] ** 2 + R[i] ** 2) * 0.5
            return round(math.sqrt(s / max(1, i1 - i0)), 5)
        wins = {'hiss': (7.4, 7.9) if cut == 'hero' else ((0.86, 1.36) if cut == 'vertical' else (0.20, 0.70)), 'pour': (8.72, 13.42) if cut == 'hero' else ((1.74, 4.86) if cut == 'vertical' else (0.94, 2.54))}
        wins['plop'] = (cues[1][1] - 0.01, cues[1][1] + 0.25)
        if cut != 'cutdown': wins['tink'] = (cues[-1][1], cues[-1][1] + 0.4)
        lv = {k: rms_win(a, b) for k, (a, b) in wins.items()}
        # silence check: last 0.4 s peak
        tail = max(max(abs(v) for v in L[-int(0.4 * sr):]), max(abs(v) for v in R[-int(0.4 * sr):]))
        # zero-crossing tonal check: spectral flatness proxy not required; report fraction of energy in narrow low band
        result[cut] = {'wav': rel, 'cues': rows, 'rms_windows': lv, 'loudest_window': max(lv, key=lv.get), 'tail_0.4s_peak': round(tail, 6), 'tail_silent': tail < 1e-4}
    json.dump(result, open(os.path.join(EV, 'sync-report.json'), 'w'), indent=2)
    md = ['# ORLA Stage B — sound sync report', '',
          'Onset = first 5 ms RMS window (band-limited per cue) crossing 22% of the cue-window peak and 2.5× the pre-cue floor; compared with the cue target time used in the picture timeline (24 fps → 1 frame = 41.7 ms).', '',
          '| Cut | Cue | Band (Hz) | Target (s) | Detected onset (s) | Delta (ms) | Delta (frames) | In sync (±1 frame) |', '|---|---|---|---|---|---|---|---|']
    for cut, r in result.items():
        for c in r['cues']:
            ok = c['delta_frames_24fps'] is not None and abs(c['delta_frames_24fps']) <= 1.0
            md.append(f"| {cut} | {c['cue']} | {c['band_hz'][0]}–{c['band_hz'][1]} | {c['target_s']:.3f} | {c['detected_s']} | {c['delta_ms']} | {c['delta_frames_24fps']} | {'yes' if ok else 'NO'} |")
    md += ['', '**Loudest foley window (RMS over window):** ' + '; '.join(f"{cut}: {r['loudest_window']} {r['rms_windows']}" for cut, r in result.items()), '',
           '**Tail silence (last 0.4 s peak, linear):** ' + '; '.join(f"{cut}: {r['tail_0.4s_peak']:.6f} ({'silent' if r['tail_silent'] else 'NOT silent'})" for cut, r in result.items()), '']
    open(os.path.join(EV, 'sync-report.md'), 'w').write('\n'.join(md))
    return result


# ------------------------------------------------------------------ 7. key visual previews + eclipse alignment
def kv_previews():
    kv = os.path.join(STAGE, 'key-visuals')
    out = []
    for f in sorted(glob.glob(os.path.join(kv, '*.png'))):
        im = Image.open(f)
        name = os.path.splitext(os.path.basename(f))[0]
        tw = 900
        th = int(round(tw * im.height / im.width))
        im.convert('RGB').resize((tw, th), Image.LANCZOS).save(os.path.join(EV, 'key-visuals', name + '-preview.jpg'), quality=90)
        out.append({'file': name + '.png', 'size': list(im.size), 'bytes': os.path.getsize(f)})
    # Eclipse alignment: measure tangerine ring centroid vs slice centroid (rind pixels) in the 2:3 poster
    ec = os.path.join(kv, 'orla-kv-eclipse-2x3-2000x3000.png')
    align = {'method': 'PIL pixel classification on the final 2000×3000 render'}
    if os.path.exists(ec):
        im = Image.open(ec).convert('RGB'); W, H = im.size; px = im.load()
        sxr = syr = n_r = 0.0   # slice rind/edge pixels: deep orange rind (#F26A1B-ish) & dark rind outline
        stx = sty = n_t = 0.0   # tangerine ring pixels
        rind = 0; slice_px = 0
        for y in range(0, H, 3):
            for x in range(0, W, 3):
                r, g, b = px[x, y]
                # tangerine #FF5A1F = (255,90,31)
                if abs(r - 255) < 14 and abs(g - 90) < 22 and abs(b - 31) < 22:
                    stx += x; sty += y; n_t += 1
                # rind #F26A1B-ish darker orange (242,106,27) .. also pith/rind boundary; detect rind face pixels (r 225-250, g 85-135, b 10-60)
                if 205 <= r <= 252 and 70 <= g <= 135 and b <= 70 and (r - g) > 100:
                    sxr += x; syr += y; n_r += 1
        if n_t > 0 and n_r > 0:
            tx, ty = stx / n_t, sty / n_t; rx, ry = sxr / n_r, syr / n_r
            dx, dy = rx - tx, ry - ty
            dist = math.hypot(dx, dy)
            align.update({'tangerine_ring_centroid_px': [round(tx, 1), round(ty, 1)], 'slice_rind_centroid_px': [round(rx, 1), round(ry, 1)],
                          'offset_px': [round(dx, 1), round(dy, 1)], 'offset_frame_width_pct': round(100.0 * dist / W, 3), 'within_2pct': (100.0 * dist / W) <= 2.0,
                          'counts': {'tangerine_px': int(n_t), 'slice_rind_px': int(n_r)}})
    json.dump(align, open(os.path.join(EV, 'probes', 'kv-eclipse-alignment.json'), 'w'), indent=2)
    return out, align


def main():
    summary = probe_all()
    print('[evidence] probes:', len(summary))
    tmp = tempfile.mkdtemp(prefix='orla_ev_')
    probes = {}
    # motion
    motion = {}
    for key in ['hero_free', 'hero_branded', 'vertical', 'cutdown', 'hero_free_720', 'hero_branded_720', 'vertical_720', 'cutdown_720']:
        p = os.path.join(STAGE, FINALS[key])
        if not os.path.exists(p): continue
        d = motion_curve(p, os.path.join(tmp, 'm_' + key))
        st = motion_stats(d)
        motion[key] = st
        json.dump({'cut': key, 'fps': FPS, 'delta_luma_per_frame': d, 'stats': st}, open(os.path.join(EV, 'probes', f'motion-{key}.json'), 'w'))
        print('[evidence] motion', key, st['mean'], st['peak'], st['peak_t'], st['window_mean'])
    probes['motion'] = {k: {kk: vv for kk, vv in v.items()} for k, v in motion.items()}
    # warm share per shot (hero branded)
    hero_shots = TIMELINE['hero']['shots']
    hero_vis = [s for s in hero_shots if s['id'] != 's9_endcard']
    rows, f225 = warm_per_shot(os.path.join(STAGE, FINALS['hero_branded']), os.path.join(tmp, 'warm'), hero_vis)
    probes['warm_share_per_shot'] = rows
    probes['frame_22_5s'] = f225
    print('[evidence] warm', [(r['shot'], r['warm_share_max']) for r in rows], f225)
    # vertical & cutdown warm per beat
    vrows, _ = warm_per_shot(os.path.join(STAGE, FINALS['vertical']), os.path.join(tmp, 'warmv'), TIMELINE['vertical']['beats'])
    crows, _ = warm_per_shot(os.path.join(STAGE, FINALS['cutdown']), os.path.join(tmp, 'warmc'), TIMELINE['cut6']['beats'])
    probes['warm_share_vertical'] = vrows
    probes['warm_share_cutdown'] = crows
    # text windows
    tw = text_windows_hero(os.path.join(tmp, 'tw_a'), os.path.join(tmp, 'tw_b'))
    probes['text_windows_hero'] = tw
    vw, vcounts = text_windows_bright(os.path.join(STAGE, FINALS['vertical']), os.path.join(tmp, 'tw_v'), 0.14, 0.47, 0.05, 0.95, 200, 60)
    probes['text_windows_vertical'] = {'method': 'bright cream pixels (>200,>185,>150) in y 14%–47% band, ≥60 sampled px', 'declared_copy_windows': [[10.4, 12.4], [12.6, 14.0]], 'detected_windows_t': vw}
    cw = cutdown_card_window(os.path.join(STAGE, FINALS['cutdown']), os.path.join(tmp, 'tw_c'))
    probes['text_windows_cutdown'] = {'method': 'frames with mean RGB > 150 (cream card)', 'declared_copy_windows': [[4.4, 6.0]], 'detected_windows_t': cw}
    print('[evidence] text windows hero', tw['windows_t'], 'vertical', vw, 'cutdown', cw)
    # fade-in check: luma of first frames of hero
    first = decode_frames(os.path.join(STAGE, FINALS['hero_free']), os.path.join(tmp, 'first'), 160, 90, n=8)
    probes['first_frames_mean_luma'] = [round(ImageStat.Stat(Image.open(f).convert('L')).mean[0], 1) for f in first]
    json.dump(probes, open(os.path.join(EV, 'probes', 'behaviour-probes.json'), 'w'), indent=2)
    # sheets & previews
    make_sheets()
    print('[evidence] sheets+previews done')
    sync = sync_report()
    print('[evidence] sync', {k: [(c['cue'], c['delta_ms'], c['delta_frames_24fps']) for c in r['cues']] for k, r in sync.items()})
    kvs, align = kv_previews()
    print('[evidence] kv', kvs, align)
    shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    main()
