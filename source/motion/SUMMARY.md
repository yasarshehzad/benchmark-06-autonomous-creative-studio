# ORLA Stage B — final evidence summary

## Finals

| File | Bytes | Duration | Video | Audio | LUFS-I | LRA | True peak dBTP |
|---|---|---|---|---|---|---|---|
| `out/orla-hero-typography-free-1080p.mp4` | 49,221,119 | 28.5 s | h264/High 1920x1080 24/1 fps yuvj420p frames=684 | aac 48000 Hz 2 ch 189.8 kbps dur=28.5 s | -16.5 | 20.0 | -1.5 |
| `out/orla-hero-branded-1080p.mp4` | 49,305,005 | 28.5 s | h264/High 1920x1080 24/1 fps yuvj420p frames=684 | aac 48000 Hz 2 ch 189.8 kbps dur=28.5 s | -16.5 | 20.0 | -1.5 |
| `out/orla-vertical-1080x1920.mp4` | 27,868,571 | 14.0 s | h264/High 1080x1920 24/1 fps yuvj420p frames=336 | aac 48000 Hz 2 ch 186.5 kbps dur=14.0 s | -16.5 | 10.6 | -2.1 |
| `out/orla-cutdown-6s-1080p.mp4` | 12,017,925 | 6.0 s | h264/High 1920x1080 24/1 fps yuvj420p frames=144 | aac 48000 Hz 2 ch 178.2 kbps dur=6.0 s | -16.7 | 6.9 | -1.9 |
| `out/web/orla-hero-typography-free-720p.mp4` | 12,747,941 | 28.5 s | h264/High 1280x720 24/1 fps yuvj420p frames=684 | aac 48000 Hz 2 ch 189.8 kbps dur=28.5 s | -16.5 | 20.0 | -1.5 |
| `out/web/orla-hero-branded-720p.mp4` | 12,915,375 | 28.5 s | h264/High 1280x720 24/1 fps yuvj420p frames=684 | aac 48000 Hz 2 ch 189.8 kbps dur=28.5 s | -16.5 | 20.0 | -1.5 |
| `out/web/orla-vertical-720x1280.mp4` | 6,863,761 | 14.0 s | h264/High 720x1280 24/1 fps yuvj420p frames=336 | aac 48000 Hz 2 ch 186.5 kbps dur=14.0 s | -16.5 | 10.6 | -2.1 |
| `out/web/orla-cutdown-6s-720p.mp4` | 3,024,049 | 6.0 s | h264/High 1280x720 24/1 fps yuvj420p frames=144 | aac 48000 Hz 2 ch 178.2 kbps dur=6.0 s | -16.7 | 6.9 | -1.9 |
| `sound/orla-hero-28_5s.wav` | 5,472,044 | 28.5 s | — | pcm_s16le 48000 Hz 2 ch 1536.0 kbps dur=28.5 s | -16.1 | 20.3 | -1.1 |
| `sound/orla-vertical-14s.wav` | 2,688,044 | 14.0 s | — | pcm_s16le 48000 Hz 2 ch 1536.0 kbps dur=14.0 s | -16.0 | 10.3 | -4.7 |
| `sound/orla-cutdown-6s.wav` | 1,152,044 | 6.0 s | — | pcm_s16le 48000 Hz 2 ch 1536.0 kbps dur=6.0 s | -16.2 | 7.3 | -2.1 |

## Text windows (detected vs copy.json)

- Hero free: 0 overlay text moments (label only).
- Hero branded: detected [[23.625, 25.833], [26.0, 28.5]] — declared [23.6, 25.8] tagline + [26.0, 28.5] ink end card.
- Vertical: detected [[10.542, 12.333], [12.75, 14.0]] — declared [10.4, 12.4] 'Bitter, beautifully.' + [12.6, 14.0] ORLA/APERITIVO lockup.
- Cutdown: detected [[4.417, 6.0]] — declared [4.4, 6.0] cream card.

## Motion (mean |Δluma| per frame, 320×180)

| Cut | Mean | Peak (t) | 19.5–23.0 mean | per-second means |
|---|---|---|---|---|
| hero_free | 1.676 | 78.648 (2.5 s) | 0.598 | [2.512, 2.928, 4.117, 1.249, 2.607, 0.639, 2.742, 3.484, 3.793, 0.452, 0.552, 0.646, 0.491, 3.666, 2.346, 2.698, 4.296, 1.793, 0.582, 0.507, 0.668, 0.595, 0.523, 1.892, 0.449, 0.472, 0.467, 0.429, 0.387] |
| hero_branded | 1.772 | 78.648 (2.5 s) | 0.597 | [2.512, 2.928, 4.117, 1.249, 2.607, 0.639, 2.742, 3.484, 3.793, 0.452, 0.552, 0.646, 0.491, 3.666, 2.346, 2.698, 4.296, 1.793, 0.582, 0.507, 0.668, 0.595, 0.521, 1.964, 0.468, 0.534, 3.093, 0.395, 0.399] |
| vertical | 2.0 | 61.811 (1.5 s) | 0.0 | [2.137, 9.52, 0.599, 0.738, 0.738, 7.533, 0.743, 0.698, 0.78, 0.684, 1.88, 0.371, 1.079, 0.506] |
| cutdown | 3.523 | 140.383 (4.417 s) | 0.0 | [6.637, 0.722, 2.568, 1.843, 9.044, 0.454] |

Note: hero mean motion is below the director's 2.0–3.5 target (measured 1.676 / 1.772); the hand-off window is well below 1.5 (0.598) and the 2.50 s cut is the strongest peak (78.6).

## Warm-pixel share per shot (approximate method — see warm-share.json)

| Shot | Warm share mean | Warm share max | Strict (S>0.5) max |
|---|---|---|---|
| s1_flutes | 0.1913 | 0.262 | 0.0873 |
| s2_reveal | 0.2496 | 0.3053 | 0.073 |
| s3_cap | 0.4094 | 0.4436 | 0.1479 |
| s4_pour | 0.2126 | 0.2334 | 0.0897 |
| s5_inside | 0.6327 | 0.6479 | 0.3953 |
| s6_eclipse | 0.3867 | 0.4281 | 0.2492 |
| s7_handoff | 0.3983 | 0.4005 | 0.2298 |
| s8_packshot | 0.3367 | 0.3397 | 0.1261 |

- Frame 22.5 s: warm share 0.3926 (strict 0.2166); brightest saturated pixel at {'x': 0.554, 'y': 0.593, 'hue_deg': 28.6, 'sat': 0.79, 'val': 0.96}. Director target (<15% at 22.5 s) is NOT met by this measurement in the hand-off (warm horizon hairline + floor reflection + glowing liquid); the liquid is the brightest saturated region at 22.5 s.

## Safe zones

- `evidence/final/safe-zones/vertical-tagline_11.4-safe-zones.jpg` and `vertical-orla_13.5-safe-zones.jpg` overlay the forbidden top 14% / bottom 20% bands and the y = 300 / 1400 px type band. Clean twins saved alongside.

## Key visuals

| File | Size |
|---|---|
| `key-visuals/orla-kv-bluehour-16x9-3000x1688.png` | 3000×1688 |
| `key-visuals/orla-kv-bluehour-4x5-2400x3000.png` | 2400×3000 |
| `key-visuals/orla-kv-eclipse-2x3-2000x3000.png` | 2000×3000 |
| `key-visuals/orla-kv-flutes-4x5-2400x3000.png` | 2400×3000 |

- Eclipse slice-over-disc alignment: offset 0.496% of frame width (limit 2%) — [3.3, -9.4] px.

## Sound sync

See `sync-report.md`. Loudest foley window is the seal hiss in all three cuts; last 0.4 s is digital silence.
