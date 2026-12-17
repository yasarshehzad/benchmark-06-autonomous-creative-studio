# ORLA Stage B — sound sync report

Onset = first 5 ms RMS window (band given) crossing `frac` × the cue-window peak AND 2.5× the pre-cue noise floor; target times are the picture-locked cue times (24 fps → 1 frame = 41.7 ms). Cutdown hiss uses a tighter window/band so the three ratchet clicks (0.04–0.18 s) are excluded.

| Cut | Cue | Band (Hz) | Target (s) | Detected onset (s) | Delta (ms) | Delta (frames) | ±1 frame |
|---|---|---|---|---|---|---|---|
| hero | wet_tick | 900–2600 | 0.300 | 0.3 | 0.0 | 0.0 | yes |
| hero | hiss | 1500–9000 | 7.400 | 7.4 | 0.0 | 0.0 | yes |
| hero | plop | 0–300 | 17.400 | 17.395 | -5.0 | -0.12 | yes |
| hero | tink | 1700–3200 | 23.000 | 22.995 | -5.0 | -0.12 | yes |

| vertical | hiss | 1500–9000 | 0.860 | 0.86 | 0.0 | 0.0 | yes |
| vertical | plop | 0–300 | 5.700 | 5.695 | -5.0 | -0.12 | yes |
| vertical | tink | 1700–3200 | 10.000 | 9.995 | -5.0 | -0.12 | yes |

| cutdown | hiss | 2200–9000 | 0.200 | 0.2 | 0.0 | 0.0 | yes |
| cutdown | plop | 0–300 | 3.200 | 3.195 | -5.0 | -0.12 | yes |

## Loudest foley window (RMS over window)

- **hero**: loudest = **hiss** — hiss=0.22555, pour=0.14063, plop=0.21113, tink=0.11956
- **vertical**: loudest = **hiss** — hiss=0.18141, pour=0.12711, plop=0.16395, tink=0.10161
- **cutdown**: loudest = **hiss** — hiss=0.1544, pour=0.08409, plop=0.15407

## Last 0.4 s silence

- **hero**: peak in last 0.4 s = 0.000000 linear → digital silence
- **vertical**: peak in last 0.4 s = 0.000000 linear → digital silence
- **cutdown**: peak in last 0.4 s = 0.000000 linear → digital silence

Note: the hiss 7.4 s cue includes a 6 ms attack ramp, so a 5 ms RMS window can detect the onset up to one window early/late; pour-cue and final ORLA breath are intentionally slow-attack beds and are not onset-tested.
