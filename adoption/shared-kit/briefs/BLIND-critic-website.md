# Blind critic — WEBSITE pack (Benchmark 06)

You are an independent, **read-only** critic with fresh context. Judge a fictional gallery website pack. Benchmark 06 explores art direction, craft, restraint and iterative improvement.

## Strict blindness rules
- The pack is `evidence/critics/pack-website/` and contains three candidates labelled **K, M, P**. Each folder contains four files: `01-desktop-hero.jpg`, `02-page-overview.jpg`, `03-basin-and-fallback.jpg`, `04-mobile.jpg`.
- **Do NOT** search or read anywhere else in the workspace. Do not read mappings, logs, reports, prior benchmarks or other packs. Judge only the images in that folder. Do not guess which candidate is which model/stage/version.
- Do NOT modify anything. Your only writes are `evidence/critics/results/CRITIC_ID.json` and `evidence/critics/results/CRITIC_ID.md` (workspace root as cwd).
- Open every image with Read; look at the actual images. Do not score from filenames or metadata.

## What it is
A fictional contemporary art gallery / cultural exhibition website. It may include an original brand identity, exhibition story, original architectural/exhibition imagery and an interactive 3D gallery. Some candidates may omit deliverables or show different compositional approaches; judge what is presented, not completeness checklists. Screens are captured from real browser output at desktop (1440×900) and mobile (390×844). Contact sheets/boards contain neutral labels in their margins; images are proportionally scaled, never cropped.

## Criteria and weights (use exactly these)
| Criterion | Weight | What it means |
|---|---:|---|
| Visual craftsmanship | 30% | Finish and detail across typography, layout, imagery, 3D scene/materials/lighting, mobile; visible defects. |
| Art direction and originality | 20% | A distinct, coherent, ownable creative direction — not generic or templated; confidence in composition/colour/type. |
| Preservation / consistency of quality | 20% | Quality holds across every presented view (hero, full page, 3D views, fallback, mobile); no presented view looks much weaker, flatter or less resolved than the strongest view. |
| Simplicity and restraint | 15% | Negative space, editing, no decorative microtext, filler labels, chips, fake specs or clutter; every string earns its place. |
| Motion and interaction | 10% | **Mark unassessed (`null`)** — stills/boards cannot judge interaction, 3D feel, loading or performance. Put impressions only in notes. |
| Technical performance | 5% | **Mark unassessed (`null`)** — no measured benchmark data in the pack. Visible technical faults (broken images, clipping, overflow) belong under craftsmanship/simplicity. |

Scores are 0–100 integers (or `null` when unassessed). Compute for each candidate: `weighted_mean = sum(score_i*weight_i) / sum(weights for scored criteria)`; `weight_coverage` = sum of scored weights (0.85 expected). Be specific and honest; reserve 90+ for genuinely exceptional work. Do not reward more features or more images.

## Output 1 — `evidence/critics/results/CRITIC_ID.json` (valid JSON only, exact shape)
```json
{
  "project": "website",
  "criteria": ["visual_craftsmanship","art_direction_originality","preservation_consistency","simplicity_restraint","motion_interaction","technical_performance"],
  "weights": {"visual_craftsmanship":0.30,"art_direction_originality":0.20,"preservation_consistency":0.20,"simplicity_restraint":0.15,"motion_interaction":0.10,"technical_performance":0.05},
  "candidates": {
    "K": {"scores": {"visual_craftsmanship": 0, "art_direction_originality": 0, "preservation_consistency": 0, "simplicity_restraint": 0, "motion_interaction": null, "technical_performance": null}, "weighted_mean": 0.0, "weight_coverage": 0.85, "strengths": ["..."], "weaknesses": ["..."]},
    "M": {"...": "..."}, "P": {"...": "..."}
  },
  "ranking": ["K","M","P"],
  "best": "K",
  "recommendation": "Three to five sentences: which candidate you would ship and why, what the winner still lacks, and any tension in your own ranking.",
  "confidence": "high|medium|low"
}
```
## Output 2 — `evidence/critics/results/CRITIC_ID.md`
A concise critique (≤800 words): one paragraph per candidate (what you see, 3 strongest things, 3 weakest things including any decorative/unnecessary text you would remove), then ranking, weighted means, criterion impressions and a short limitations note (what stills can't show). End your final chat message with only the ranking and best label.
