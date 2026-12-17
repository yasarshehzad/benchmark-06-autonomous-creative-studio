#!/usr/bin/env python3
"""ORLA Stage B — non-musical sound design (pure Python stdlib synthesis + ffmpeg loudness QC).
Renders 48 kHz / 16-bit stereo WAVs into projects/motion/stage-b/sound/:
  orla-hero-28_5s.wav, orla-vertical-14s.wav, orla-cutdown-6s.wav
No music, no melody: air/shore bed, wet tick, air swell, ratchet clicks, seal hiss, pour body with
rising resonance (300->900 Hz), fizz bed, slice plop, cap tink on stone, paper/air breath.
Mix target: -16 LUFS integrated (±1), <= -1 dBTP, last 0.4 s digital silence.
"""
import array, math, os, random, subprocess, sys, tempfile, wave, json

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
STAGE = os.path.dirname(HERE)
OUT = os.path.join(STAGE, 'sound')
os.makedirs(OUT, exist_ok=True)
FFMPEG = '/opt/homebrew/bin/ffmpeg' if os.path.exists('/opt/homebrew/bin/ffmpeg') else 'ffmpeg'


def zeros(n):
    return [0.0] * n


def add(dst, src, start=0, gain=1.0):
    n = len(dst)
    for i, v in enumerate(src):
        j = start + i
        if 0 <= j < n:
            dst[j] += v * gain


def add_pan(L, R, src, t_start, gain=1.0, pan=0.0):
    # pan -1 (L) .. +1 (R), constant-power
    gl = gain * math.cos((pan + 1) * math.pi / 4) * math.sqrt(2) * 0.7071
    gr = gain * math.sin((pan + 1) * math.pi / 4) * math.sqrt(2) * 0.7071
    s = int(round(t_start * SR))
    n = len(L)
    for i, v in enumerate(src):
        j = s + i
        if 0 <= j < n:
            L[j] += v * gl
            R[j] += v * gr


def lp1(x, fc):
    a = 1.0 - math.exp(-2.0 * math.pi * fc / SR)
    y = [0.0] * len(x)
    s = 0.0
    for i, v in enumerate(x):
        s += a * (v - s)
        y[i] = s
    return y


def hp1(x, fc):
    l = lp1(x, fc)
    return [x[i] - l[i] for i in range(len(x))]


def noise(n, rng):
    return [rng.uniform(-1.0, 1.0) for _ in range(n)]


def svf_bp(x, fc_list, q, mode='bp'):
    """Chamberlin state-variable filter with per-sample cutoff (Hz)."""
    low = 0.0
    band = 0.0
    out = [0.0] * len(x)
    damp = 1.0 / q
    fcl = fc_list if isinstance(fc_list, (list, tuple)) else None
    n = len(x)
    fconst = 2.0 * math.sin(math.pi * min(fc_list, SR / 6.5) / SR) if fcl is None else 0.0
    for i in range(n):
        f = fconst if fcl is None else 2.0 * math.sin(math.pi * min(fcl[i], SR / 6.5) / SR)
        high = x[i] - low - damp * band
        band += f * high
        low += f * band
        out[i] = band if mode == 'bp' else (low if mode == 'lp' else high)
    return out


def env_exp(n, tau):
    return [math.exp(-i / (tau * SR)) for i in range(n)]


def fade(x, fi, fo):
    n = len(x)
    ni, no = int(fi * SR), int(fo * SR)
    y = list(x)
    for i in range(min(ni, n)):
        y[i] *= math.sin(0.5 * math.pi * i / max(1, ni)) ** 2
    for i in range(min(no, n)):
        y[n - 1 - i] *= math.sin(0.5 * math.pi * i / max(1, no)) ** 2
    return y


# ----------------------------------------------------------------------------------------------
# Bed: evening air + distant low-passed shore wash (bright) and its closed low-pass (dark) twin
# ----------------------------------------------------------------------------------------------
def make_bed(dur, seed):
    n = int(dur * SR)
    rng = random.Random(seed)
    L = zeros(n); R = zeros(n); Ld = zeros(n); Rd = zeros(n)
    for ch, (dst, dstd) in enumerate(((L, Ld), (R, Rd))):
        r = random.Random(seed + 17 * ch)
        w = noise(n, r)
        air = lp1(w, 520.0)
        wash_src = svf_bp(noise(n, r), 430.0, 0.9, 'bp')
        # slow distant shore swell (0.09 Hz) + air slow drift
        for i in range(n):
            t = i / SR
            swell = 0.45 + 0.55 * (0.5 - 0.5 * math.cos(2 * math.pi * 0.085 * t + ch * 0.7)) ** 1.6
            drift = 0.82 + 0.18 * math.sin(2 * math.pi * 0.12 * t + 1.3 + ch)
            dst[i] = 0.62 * air[i] * drift + 0.55 * wash_src[i] * swell
        dstd[:] = lp1(dst, 110.0)
    # gentle fade in/out 0.5 s (caller adds final shaping)
    return fade(L, 0.5, 0.9), fade(R, 0.5, 0.9), fade(Ld, 0.5, 0.9), fade(Rd, 0.5, 0.9)


# ----------------------------------------------------------------------------------------------
# Foley cues (mono)
# ----------------------------------------------------------------------------------------------
def wet_tick(seed=3):
    r = random.Random(seed)
    n = int(0.16 * SR)
    y = zeros(n)
    ph = 0.0
    for i in range(n):
        t = i / SR
        f = 900.0 + 700.0 * math.exp(-t / 0.012)
        ph += 2 * math.pi * f / SR
        y[i] = 0.75 * math.sin(ph) * math.exp(-t / 0.026) + 0.25 * math.sin(2.3 * ph) * math.exp(-t / 0.012)
    click = lp1(hp1(noise(n, r), 2400.0), 7000.0)
    for i in range(n):
        y[i] += 0.9 * click[i] * math.exp(-i / (0.004 * SR))
    return y


def air_swell(dur, seed=11, fc=230.0):
    r = random.Random(seed)
    n = int(dur * SR)
    x = svf_bp(noise(n, r), fc, 0.75, 'bp')
    for i in range(n):
        u = i / n
        x[i] *= math.sin(math.pi * u) ** 2.2
    return lp1(x, 900.0)


def ratchet_click(seed=5, bright=1.0):
    r = random.Random(seed)
    n = int(0.09 * SR)
    y = zeros(n)
    burst = lp1(hp1(noise(n, r), 1700.0), 6500.0)
    for i in range(n):
        t = i / SR
        y[i] = 0.9 * burst[i] * math.exp(-t / 0.006)
        y[i] += 0.45 * math.sin(2 * math.pi * 2380.0 * t) * math.exp(-t / 0.020) * bright
        y[i] += 0.30 * math.sin(2 * math.pi * 3910.0 * t + 0.4) * math.exp(-t / 0.013) * bright
        y[i] += 0.28 * math.sin(2 * math.pi * 190.0 * t) * math.exp(-t / 0.016)
    return y


def seal_hiss(dur=0.5, seed=21):
    r = random.Random(seed)
    n = int(dur * SR)
    w = noise(n, r)
    x = lp1(hp1(w, 2700.0), 11500.0)
    y = zeros(n)
    # crackle modulation from sparse smoothed grains
    cr = zeros(n)
    for _ in range(int(dur * 420)):
        j = r.randrange(n)
        cr[j] += r.uniform(0.3, 1.0) * r.choice((-1, 1))
    cr = lp1(cr, 900.0)
    peak = max(1e-6, max(abs(v) for v in cr))
    for i in range(n):
        t = i / SR
        att = min(1.0, t / 0.006)
        dec = math.exp(-t / 0.17) * 0.55 + 0.45 * math.exp(-t / 0.42)
        y[i] = x[i] * att * dec * (1.0 + 0.55 * cr[i] / peak) + 0.28 * math.sin(2 * math.pi * 5200.0 * t) * att * math.exp(-t / 0.05)
    return fade(y, 0.004, 0.06)


def pour_body(dur, fc0=300.0, fc1=900.0, seed=31):
    r = random.Random(seed)
    n = int(dur * SR)
    w = noise(n, r)
    fc = [fc0 * (fc1 / fc0) ** (i / n) for i in range(n)]
    bp1 = svf_bp(w, fc, 4.2, 'bp')
    bp2 = svf_bp(noise(n, r), [f * 1.62 for f in fc], 2.4, 'bp')
    lp = svf_bp(noise(n, r), [f * 0.5 for f in fc], 0.7, 'lp')
    y = zeros(n)
    for i in range(n):
        t = i / SR
        gurg = 0.72 + 0.28 * math.sin(2 * math.pi * 7.1 * t + 0.5 * math.sin(2 * math.pi * 1.3 * t))
        y[i] = 0.85 * bp1[i] * gurg + 0.34 * bp2[i] * (0.6 + 0.4 * math.sin(2 * math.pi * 11.0 * t)) + 0.22 * lp[i]
    # trailing bubbles popping in the glass
    for k in range(int(dur * 5.5)):
        t0 = r.uniform(0.15, dur - 0.1)
        f0 = r.uniform(260, 620)
        d = 0.055
        nb = int(d * SR)
        s = int(t0 * SR)
        ph = 0.0
        g = r.uniform(0.25, 0.6)
        for i in range(nb):
            if s + i >= n: break
            tt = i / SR
            f = f0 * (1.0 + 1.6 * tt / d)
            ph += 2 * math.pi * f / SR
            y[s + i] += g * math.sin(ph) * math.sin(math.pi * tt / d) ** 1.5
    return fade(y, 0.22, 0.34)


def fizz_bed(dur, seed=41, density=190.0, thin_from=None, thin_to=None, thin_amt=0.22):
    r = random.Random(seed)
    n = int(dur * SR)
    w = noise(n, r)
    hiss = lp1(hp1(w, 3800.0), 11000.0)
    # crackle grains: random spike train smoothed to tiny pops
    spikes = zeros(n)
    for _ in range(int(dur * density)):
        j = r.randrange(n)
        spikes[j] += r.uniform(0.2, 1.0) * r.choice((-1, 1))
    grains = lp1(hp1(spikes, 1200.0), 9000.0)
    pk = max(1e-6, max(abs(v) for v in grains))
    y = zeros(n)
    for i in range(n):
        t = i / SR
        th = 1.0
        if thin_from is not None:
            if t > thin_from:
                u = min(1.0, (t - thin_from) / max(1e-3, thin_to - thin_from))
                th = 1.0 - (1.0 - thin_amt) * u
        y[i] = th * (0.42 * hiss[i] + 1.9 * grains[i] / pk * (0.75 + 0.25 * math.sin(2 * math.pi * 2.7 * t)))
    return fade(y, 0.35, 0.6)


def plop(seed=51):
    r = random.Random(seed)
    n = int(0.42 * SR)
    y = zeros(n)
    ph = 0.0
    for i in range(n):
        t = i / SR
        f = 78.0 + 150.0 * math.exp(-t / 0.035)
        ph += 2 * math.pi * f / SR
        y[i] = 1.0 * math.sin(ph) * math.exp(-t / 0.085) * min(1.0, t / 0.003)
        y[i] += 0.55 * math.sin(2 * math.pi * 440.0 * t) * math.exp(-t / 0.022)
    spl = svf_bp(noise(n, r), 1500.0, 0.9, 'bp')
    for i in range(n):
        t = i / SR
        y[i] += 1.6 * spl[i] * math.exp(-t / 0.055) * min(1.0, t / 0.004)
    return y


def tink(seed=61):
    r = random.Random(seed)
    n = int(0.55 * SR)
    y = zeros(n)
    parts = [(2136.0, 0.085, 0.55), (3620.0, 0.060, 0.38), (5135.0, 0.040, 0.26), (7420.0, 0.022, 0.16)]
    for i in range(n):
        t = i / SR
        v = 0.0
        for f, tau, a in parts:
            v += a * math.sin(2 * math.pi * f * t + f * 0.0003) * math.exp(-t / tau)
        v += 0.55 * math.sin(2 * math.pi * 172.0 * t) * math.exp(-t / 0.035)   # stone thud
        y[i] = v * min(1.0, t / 0.0015)
    ck = lp1(hp1(noise(n, r), 2500.0), 8000.0)
    for i in range(n):
        y[i] += 0.9 * ck[i] * math.exp(-i / (0.0025 * SR))
    return y


def breath(dur=0.95, seed=71):
    r = random.Random(seed)
    n = int(dur * SR)
    air = svf_bp(noise(n, r), 620.0, 0.8, 'bp')
    paper = lp1(hp1(noise(n, r), 2200.0), 7000.0)
    y = zeros(n)
    for i in range(n):
        t = i / SR
        u = t / dur
        e = (math.sin(math.pi * min(1.0, u * 1.25)) ** 1.6) * math.exp(-t / 0.42)
        y[i] = 0.8 * air[i] * e + 0.32 * paper[i] * e * (0.6 + 0.4 * math.sin(2 * math.pi * 9.0 * t))
    return fade(y, 0.02, 0.12)


# ----------------------------------------------------------------------------------------------
# Timeline assembly
# ----------------------------------------------------------------------------------------------
def build(spec):
    dur = spec['duration']
    n = int(dur * SR)
    L = zeros(n); R = zeros(n)
    rng = random.Random(spec.get('seed', 1))
    # bed: bright + dark twin, dark crossfade window [dk0, dk1], overall fade-out [fo0, fo1]
    bed_dur = spec['bed_dur']
    bL, bR, dL, dR = make_bed(bed_dur, spec.get('seed', 1) * 7 + 3)
    dk0, dk1 = spec['dusk']
    fo0, fo1 = spec['bed_fade']
    bed_gain = spec.get('bed_gain', 0.085)
    nb = len(bL)
    for i in range(min(n, nb)):
        t = i / SR
        dk = 0.0 if t < dk0 else (1.0 if t > dk1 else (t - dk0) / (dk1 - dk0))
        fo = 0.0 if t < fo0 else min(1.0, (t - fo0) / max(1e-3, fo1 - fo0))
        g = bed_gain * (1.0 - fo) * (1.0 + 0.25 * dk)
        L[i] += (bL[i] * (1 - dk) * 0.85 + dL[i] * dk * 1.5) * g
        R[i] += (bR[i] * (1 - dk) * 0.85 + dR[i] * dk * 1.5) * g
    # wet tick
    for (t, g) in spec.get('ticks', []):
        add_pan(L, R, wet_tick(3 + int(t * 10)), t, g, pan=-0.12)
    # air swells
    for (t, d, g) in spec.get('swells', []):
        add_pan(L, R, air_swell(d, 11 + int(t * 7)), t, g, pan=0.0)
    # ratchet clicks
    for k, t in enumerate(spec.get('clicks', [])):
        add_pan(L, R, ratchet_click(5 + k, 1.0 + 0.08 * k), t, 0.42 + 0.05 * k, pan=0.16)
    # seal hiss (loudest foley)
    for (t, g) in spec.get('hiss', []):
        add_pan(L, R, seal_hiss(0.5, 21), t, g, pan=0.08)
    # pour body with rising resonance
    for (t0, t1, g) in spec.get('pour', []):
        add_pan(L, R, pour_body(t1 - t0, 300.0, 900.0, 31), t0, g, pan=0.05)
    # fizz bed
    for (t0, t1, th0, th1, g) in spec.get('fizz', []):
        add_pan(L, R, fizz_bed(t1 - t0, 41, 190.0, th0 - t0 if th0 else None, th1 - t0 if th1 else None, 0.2), t0, g, pan=0.0)
    # plop
    for (t, g) in spec.get('plop', []):
        add_pan(L, R, plop(51), t - 0.004, g, pan=0.06)
    # tink
    for (t, g) in spec.get('tink', []):
        add_pan(L, R, tink(61), t - 0.002, g, pan=-0.22)
    # breath
    for (t, g) in spec.get('breath', []):
        add_pan(L, R, breath(0.95, 71), t, g, pan=0.0)
    # digital silence in the last 0.4 s (hard requirement)
    sil = int(0.4 * SR)
    for i in range(n - sil, n):
        L[i] = 0.0; R[i] = 0.0
    # short safety fade 40 ms into silence
    for i in range(int(0.04 * SR)):
        j = n - sil - 1 - i
        if j >= 0:
            k = i / (0.04 * SR)
            L[j] *= k; R[j] *= k
    return L, R


def write_wav(path, L, R, gain=1.0):
    n = len(L)
    data = array.array('h', [0] * (2 * n))
    for i in range(n):
        l = max(-1.0, min(1.0, L[i] * gain)); r = max(-1.0, min(1.0, R[i] * gain))
        data[2 * i] = int(round(l * 32767.0)); data[2 * i + 1] = int(round(r * 32767.0))
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(data.tobytes())


def measure(path):
    p = subprocess.run([FFMPEG, '-hide_banner', '-nostats', '-i', path, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
    tail = p.stderr[-4000:]
    import re
    I = re.findall(r'I:\s*(-?[\d.]+) LUFS', tail)
    TP = re.findall(r'Peak:\s*(-?[\d.]+) dBFS', tail)
    return float(I[-1]) if I else None, float(TP[-1]) if TP else None


def soft_limit(v, ceiling, knee=None):
    if knee is None: knee = ceiling * 0.55
    a = abs(v)
    if a <= knee:
        return v
    s = 1.0 if v >= 0 else -1.0
    return s * (knee + (ceiling - knee) * math.tanh((a - knee) / (ceiling - knee)))


def write_limited(path, L, R, gain, ceiling):
    n = len(L)
    data = array.array('h', [0] * (2 * n))
    for i in range(n):
        l = soft_limit(L[i] * gain, ceiling); r = soft_limit(R[i] * gain, ceiling)
        data[2 * i] = int(round(max(-1.0, min(1.0, l)) * 32767.0)); data[2 * i + 1] = int(round(max(-1.0, min(1.0, r)) * 32767.0))
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(data.tobytes())


def master(name, L, R, target=-16.0):
    raw = os.path.join(OUT, name.replace('.wav', '.raw.wav'))
    final = os.path.join(OUT, name)
    write_wav(raw, L, R, 1.0)
    I, TP = measure(raw)
    try: os.remove(raw)
    except OSError: pass
    gain = 10 ** ((target - I) / 20.0)
    ceiling = 0.82
    I2 = TP2 = None
    passes = 0
    for it in range(9):
        passes += 1
        write_limited(final, L, R, gain, ceiling)
        I2, TP2 = measure(final)
        if TP2 is None or I2 is None: break
        if TP2 <= -1.05 and abs(I2 - target) <= 0.2: break
        if TP2 > -1.05:
            ceiling *= 10 ** (-(TP2 + 1.22) / 20.0)
        if I2 < target - 0.2:
            gain *= 10 ** ((target - I2) / 20.0) * 0.985
        elif I2 > target + 0.2:
            gain *= 10 ** ((target - I2) / 20.0)
    # AAC round-trip guard: measure the 192 kbps AAC encode (what gets muxed) and lower the limiter ceiling / re-target
    # until the AAC true peak is <= -1.05 dBTP and integrated loudness stays within -16 +/- 0.8 LU.
    tmp_m4a = os.path.join(OUT, name.replace('.wav', '.aaccheck.m4a'))
    aac_info = None
    for k in range(7):
        subprocess.run([FFMPEG, '-y', '-hide_banner', '-loglevel', 'error', '-i', final, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', tmp_m4a], capture_output=True)
        Ia, TPa = measure(tmp_m4a)
        aac_info = {'integrated_lufs': Ia, 'true_peak_dbfs': TPa}
        if TPa is None or Ia is None: break
        if TPa <= -1.05 and abs(Ia - target) <= 0.85: break
        if TPa > -1.05:
            ceiling *= 10 ** (-(TPa + 1.22) / 20.0)
        if Ia < target - 0.85 and TPa <= -1.05:
            gain *= 10 ** ((target + 0.1 - Ia) / 20.0)
        write_limited(final, L, R, gain, ceiling)
        I2, TP2 = measure(final)
        passes += 1
    try: os.remove(tmp_m4a)
    except OSError: pass
    return {'file': name, 'integrated_lufs': I2, 'true_peak_dbfs': TP2, 'aac_integrated_lufs': aac_info['integrated_lufs'], 'aac_true_peak_dbfs': aac_info['true_peak_dbfs'], 'gain': round(gain, 4), 'ceiling': round(ceiling, 4), 'passes': passes}


SPECS = {
    'orla-hero-28_5s.wav': dict(
        duration=28.5, bed_dur=28.15, bed_fade=(26.9, 28.1), dusk=(19.5, 23.0), seed=1,
        ticks=[(0.30, 0.26)], swells=[(2.5, 1.7, 0.30)],
        clicks=[6.20, 6.40, 6.60, 6.80, 7.00],
        hiss=[(7.40, 0.98)],
        pour=[(8.72, 13.42, 0.50)],
        fizz=[(13.50, 24.3, 19.5, 23.3, 0.17)],
        plop=[(17.40, 0.62)], tink=[(23.00, 0.42)], breath=[(26.00, 0.20)],
    ),
    'orla-vertical-14s.wav': dict(
        duration=14.0, bed_dur=13.65, bed_fade=(12.7, 13.6), dusk=(7.0, 10.0), seed=2,
        ticks=[(0.06, 0.16)], swells=[(1.50, 0.9, 0.20)],
        clicks=[0.12, 0.36, 0.60],
        hiss=[(0.86, 0.98)],
        pour=[(1.74, 4.86, 0.50)],
        fizz=[(2.10, 10.8, 7.0, 10.0, 0.17)],
        plop=[(5.70, 0.62)], tink=[(10.00, 0.42)], breath=[(12.60, 0.22)],
    ),
    'orla-cutdown-6s.wav': dict(
        duration=6.0, bed_dur=5.65, bed_fade=(5.0, 5.6), dusk=(3.6, 4.4), seed=3,
        ticks=[], swells=[],
        clicks=[0.04, 0.11, 0.18],
        hiss=[(0.20, 0.98)],
        pour=[(0.94, 2.54, 0.52)],
        fizz=[(1.10, 4.65, 3.6, 4.4, 0.17)],
        plop=[(3.20, 0.62)], tink=[], breath=[(4.42, 0.24)],
    ),
}

if __name__ == '__main__':
    report = []
    which = sys.argv[1:] or list(SPECS.keys())
    for name in which:
        spec = SPECS[name]
        print('[sound] synthesising', name, '...', flush=True)
        L, R = build(spec)
        info = master(name, L, R)
        info['duration_s'] = spec['duration']
        print('[sound]', json.dumps(info), flush=True)
        report.append(info)
    with open(os.path.join(OUT, 'sound-mix-report.json'), 'w') as f:
        json.dump(report, f, indent=2)
