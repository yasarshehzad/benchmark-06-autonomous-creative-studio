# Blind critic — MOTION / COMMERCIAL pack (Benchmark 06)

You are an independent, **read-only** critic with fresh context. Judge a fictional product-advertising motion pack. Benchmark 06 explores material storytelling, art direction, restraint and iterative improvement.

## Strict blindness rules
- The pack is `evidence/critics/pack-motion/` and contains three candidates labelled **D, F, H**. Each folder contains three files: `01-hero-12frames.jpg` (12 evenly spaced frames from the candidate's hero film), `02-product-material.jpg` (four product/material frames), `03-campaign-collateral.jpg` (supporting brand/key-visual collateral).
- **Do NOT** search or read anywhere else in the workspace. Do not read mappings, logs, reports, prior benchmarks or other packs. Judge only the images in that folder. Do not guess which candidate is which model/stage/version.
- Do NOT modify anything. Your only writes are `evidence/critics/results/CRITIC_ID.json` and `evidence/critics/results/CRITIC_ID.md` (workspace root as cwd).
- Open every image with Read; look at the actual images. Do not score from filenames or metadata.

## What it is
An original fictional consumer product and premium advertising campaign. Deliverables may include a hero film (some candidates shorter/silent), product/material frames, a brand board, key visuals and/or alternate-direction contact sheets. Shot counts/selection and campaign extent may differ between candidates — judge the craft and art direction presented, not completeness checklists. Boards contain neutral labels in their margins; frames are proportionally scaled, never cropped. You are seeing **stills and dense frame sequences only**, so you cannot hear sound or truly judge pacing/motion.

## Criteria and weights (use exactly these)
| Criterion | Weight | What it means |
|---|---:|---|
| Visual craftsmanship | 30% | Product modelling/material truth (glass, liquid, paper/metal, condensation), lighting, composition, typography, finish and rendering across presented frames; visible defects. |
| Art direction and originality | 20% | A distinct, coherent, ownable campaign/product identity — not generic or one-hue wash; palette/colour discipline, type choices, confidence. |
| Preservation / consistency of quality | 20% | Craft and identity hold across every presented view (hero sequence, close-ups, collateral); no frame/collateral looks much weaker, flatter or less resolved than the strongest. |
| Simplicity and restraint | 15% | Minimal purposeful typography (no decorative microtext/labels/fake specs/numbers/corner clutter), disciplined composition/negative space, confidence through selection. |
| Motion and pacing | 10% | **Mark unassessed (`null`)** — stills/contact sheets cannot judge true motion, easing, continuity, timing or sound. Put impressions only in notes. |
| Technical performance | 5% | **Mark unassessed (`null`)** — no measured media/loudness/performance data in the pack. Visible artefacts in frames belong under craftsmanship. |

Scores are 0–100 integers (or `null` when unassessed). Compute for each candidate: `weighted_mean = sum(score_i*weight_i) / sum(weights for scored criteria)`; `weight_coverage` = sum of scored weights (0.85 expected). Be specific and honest; reserve 90+ for genuinely exceptional work. Do not reward extra assets or longer runtimes.

## Output 1 — `evidence/critics/results/CRITIC_ID.json` (valid JSON only, exact shape)
```json
{
  "project": "motion",
  "criteria": ["visual_craftsmanship","art_direction_originality","preservation_consistency","simplicity_restraint","motion_pacing","technical_performance"],
  "weights": {"visual_craftsmanship":0.30,"art_direction_originality":0.20,"preservation_consistency":0.20,"simplicity_restraint":0.15,"motion_pacing":0.10,"technical_performance":0.05},
  "candidates": {
    "D": {"scores": {"visual_craftsmanship": 0, "art_direction_originality": 0, "preservation_consistency": 0, "simplicity_restraint": 0, "motion_pacing": null, "technical_performance": null}, "weighted_mean": 0.0, "weight_coverage": 0.85, "strengths": ["..."], "weaknesses": ["..."]},
    "F": {"...": "..."}, "H": {"...": "..."}
  },
  "ranking": ["D","F","H"],
  "best": "D",
  "recommendation": "Three to five sentences: which candidate you would ship and why, what the winner still lacks, and any tension in your own ranking.",
  "confidence": "high|medium|low"
}
```
## Output 2 — `evidence/critics/results/CRITIC_ID.md`
A concise critique (≤800 words): one paragraph per candidate (what you see, 3 strongest things, 3 weakest things including any decorative/unnecessary text or visual devices you would remove), then ranking, weighted means and a short limitations note (what stills can't show, especially motion/pacing/sound). End your final chat message with only the ranking and best label.
