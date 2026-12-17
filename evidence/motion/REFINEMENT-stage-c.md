# ORLA Aperitivo: Stage C refinement (Creative Director pass)

Scope: value-only edits to `stage-c/control/theme.json`, `copy.json` and `timeline.json`. No code, asset, evidence or duration changes. JSON structure, key order, array lengths and types are unchanged. Nothing has been re-rendered yet, so the effects below are expected, not measured.

Evidence reviewed: the Stage B hero 1 fps contact sheet, the vertical and 6 s sheets, previews 08 (hand-off 21.5), 09 (hand-off end 23.0), 07 (eclipse 17.4), 10 (packshot 24.4) and 11 (end card 27.2), and the vertical tagline safe-zone still.

## What I saw

- **Packshot tagline collision (the biggest visible flaw).** "The last light, poured." sits at x 8.5 %, y 20.5 %. In the 24.4 s preview, "poured." runs straight through the bottle's gold collar. The 4 % push-in makes the overlap worse by 25 s. For a premium film this can't ship.
- **The hand-off burns out instead of handing over.** At 21.5 s the sun is still directly behind the tumbler while `glow` is already climbing (1.42 by 21.3 s). The liquid washes to pale peach with a white bloom core, so it loses its three tonal steps. Glow and sun peak together, so the moment doesn't read as the light passing into the glass. The vertical packshot has the same problem in a stronger form: the floor and glass flood to cream.
- **The horizon is too thick and too warm.** At 17.4 s and 21.5 s the amber band is a wide yellow stripe. The dusk horizon colour `#3A2A2A` is brown, so the band and the floor sheen stay warm after sunset. This is the main driver of the measured overage in s6/s7 (0.44/0.41) and of 0.40 warm share at 22.5 s against the < 0.15 target.

## Edits (6)

| # | File · key path | Old → new | Why | Expected visible effect |
|---|---|---|---|---|
| 1 | `copy.json` · `hero.lines[0].pos16x9.x` / `.y` (`align` stays `left`, size unchanged) | x `0.085` → `0.6`; y `0.205` → `0.19` | Moves the line off the bottle neck into the empty upper-right sky above the glowing glass. The line about light being poured now sits next to the glass that holds it, and it balances the bottle mass on the left. Left alignment is kept so the change depends on no new renderer behaviour. | The text spans about x 1150–1760 px, baseline about 205 px. It clears the slice top (about 300 px) and the bottle collar (x ≤ 770) through the whole push-in. The line becomes clean and legible over flat ink sky. |
| 2 | `theme.json` · `sky.stops[2].at`, `sky.stops[3].at`, `sky.amberBandWidth` | `0.0065` → `0.0045`; `0.028` → `0.022`; `0.045` → `0.032` | Shrinks the amber band back to the hairline the direction asked for ("a thin amber band only at the horizon"). | A thinner, crisper horizon line. There is less yellow stripe behind the eclipse and the hand-off, and the warm share drops in every wide shot (s2, s4, s6, s7, s8). |
| 3 | `theme.json` · `sky.duskHorizonColor`, `sky.sunIntensity` | `#3A2A2A` → `#2A2634`; `1.15` → `1.08` | The post-sunset horizon was brown-warm, which kept the band and floor reflection warm after the sun had gone. A cool violet-ink horizon makes blue hour actually blue. A 6 % lower sun intensity slightly reduces the amber key and floor sheen without dimming the backlit silhouettes (only modestly lowered). | From 21.5 s on, the horizon and stone read as ink-blue, and the liquid becomes the only warm mass. This is aimed at s7, at 22.5 s, and at the packshot and free-master hold. |
| 4 | `theme.json` · `liquid.glowCurve[4]` (t/v), `liquid.glowCurve[5].v` | `{21.3, 1.42}` → `{21.6, 1.22}`; at 23.0 `1.95` → `1.9` | Staggers the hand-off. While the sun is still behind the glass (19.5–21.6), glow rises only gently, so the liquid keeps core, edge and transmitted tones. Once the sun drops below the horizon (21.6–23.0), the glow takes over at a steeper rate. The peak is trimmed slightly because bloom is also lower. | A visible handover: the sun leaves, then the glass lights up. The liquid stays red-amber with depth at 21.5 s instead of washing to peach. The packshot glow (1.9 → 1.75) is almost unchanged. |
| 5 | `theme.json` · `bloom.threshold`, `bloom.strength`, `bloom.radius` | `1.1` → `1.2`; `0.15` → `0.13`; `0.42` → `0.38` | The bloom core on the tumbler is what blows out the liquid at 21.5 s and floods the vertical packshot. A higher threshold limits bloom to true speculars and the hottest glow, and a tighter radius keeps it off the stone. All values stay within the direction's limits (threshold ≥ 1.1, strength ≤ 0.18). | Less white haze around the glass, a smaller and cleaner glow halo, and less warm wash on the floor. The vertical packshot (10–14 s) should benefit most, and the label stays cream. |
| 6 | `timeline.json` · `cut6.sundip.dusk` | `0.85` → `0.92` | In the 6 s cut, the sun dip is the beat that justifies the single colour flip onto the cream card. At 3.58 s the sky still reads lilac with a thick yellow band. Taking it to the same depth as the hero (the report's stated 0.92) makes the 0.8 s beat land. | A deeper ink sky by 4.4 s, so the hard cut to cream reads as a deliberate flip. |

Text budgets are unchanged: free master 0, branded hero 2 (23.6–25.8 and 26.0–28.5), vertical 2, 6 s cut 1. Durations are unchanged (28.5 / 14.0 / 6.0 s).

## Deliberately left alone

- **The tagline stays over the packshot and does not move onto the card.** The glowing glass in blue hour is the proof of the line. On the ink card it would be a third element beside ORLA, the mark and APERITIVO, and it would crowd the best frame in the film. Its timing (23.6–25.8) is also kept: it arrives after the 23.0 cut and tink, and leaves about 0.2 s of clean packshot before the card.
- **End card timing and size (26.0–28.5, wordSize 0.34, wordY 0.575).** The 27.2 s card is the strongest frame in the package. The blank-ink first frames at 26.0 s are the mark's outExpo entrance. Shortening the packshot to give the card more time would cost the line its read time.
- **Shot 5 warm share (0.64).** The macro is filled with liquid by design. Making it cooler would mean thinning or desaturating the product itself, which weakens the most material-led shot. I accept the overage as content, not grade.
- **Shot 3 cap macro (0.45).** The warmth comes from the gold knurl and the sun rim on it, which is the product's finish. It's left as is.
- **Hero mean motion (1.68/1.77 < 2.0).** Fixing it means adding camera energy to the hand-off or packshot, which goes against the film's idea and the < 1.5 hand-off rule. That is a direction-level trade-off I won't make with control values.
- **Vertical copy positions and the 6 s card copy.** Both sit cleanly inside the safe band. The slow fade of "Bitter, beautifully." on the 6 s card isn't exposed in the controls, so it is noted for the producer, not changed.
- **Exposure, grain and vignette.** They're fine as they are, and leaving them keeps the before/after comparison attributable to the six edits.

## Risks to check on re-render

- Edit 1: confirm the line clears the slice top at 25.8 s (end of push-in). If it touches, use y 0.17.
- Edits 2–3: if the hairline disappears entirely at 23–28.5 s, restore `amberBandWidth` to 0.036.
- Edits 4–5: if the packshot glass reads too dim at 24.4 s, raise `glowCurve[6].v` (28.5 s) from 1.75 to 1.85 rather than bringing the bloom back.

## Summary

The Stage B build is close. The three things holding it back are a tagline that collides with the bottle, a hand-off where sun and glow peak together and wash out the liquid, and a horizon band that is too wide and too warm. This pass moves the line into clean sky beside the glowing glass. It reshapes the glow curve so the liquid only takes over once the sun has gone, and tightens bloom so the liquid keeps its tonal depth. It narrows and cools the horizon so blue hour reads ink-blue with the glass as the only warm mass. Together these should bring s6/s7 and the 22.5 s frame noticeably closer to the warm-share target. Shot 5 and the cap macro will still read warm because of product content, which I accept. The 6 s cut gets a deeper sun dip so its single colour flip lands.
