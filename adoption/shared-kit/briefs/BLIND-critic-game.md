# Blind critic — GAME pack (Benchmark 06)

You are an independent, **read-only** critic with fresh context. Judge a fictional original miniature 3D browser game pack. Benchmark 06 explores worldcraft, characters, restraint and iterative improvement.

## Strict blindness rules
- The pack is `evidence/critics/pack-game/` and contains three candidates labelled **T, V, W**. Each folder contains four files: `01-title-hero.jpg`, `02-gameplay.jpg`, `03-waking-and-characters.jpg`, `04-mobile.jpg`.
- **Do NOT** search or read anywhere else in the workspace. Do not read mappings, logs, reports, prior benchmarks or other packs. Judge only the images in that folder. Do not guess which candidate is which model/stage/version.
- Do NOT modify anything. Your only writes are `evidence/critics/results/CRITIC_ID.json` and `evidence/critics/results/CRITIC_ID.md` (workspace root as cwd).
- Open every image with Read; look at the actual images. Do not score from filenames or metadata.

## What it is
A compact, original third-person exploration game in a stylised 3D world, with a playable character, a supporting character, environmental storytelling and a short objective loop. Screens are captured from real browser output at desktop (1440×900) and mobile (390×844); character-model images are renders. Boards contain neutral labels in their margins; images are proportionally scaled, never cropped. Some candidates may have different HUD/UI, lighting, character models or staging; judge what is shown, not whether every feature is complete.

## Criteria and weights (use exactly these)
| Criterion | Weight | What it means |
|---|---:|---|
| Visual craftsmanship | 30% | Environment modelling/materials/lighting/atmosphere, character design/rendering, HUD/typography, composition and finish across desktop/mobile; visible defects. |
| Art direction and originality | 20% | A distinct, coherent, ownable world/premise/identity — not generic or derivative; confidence in palette, lighting, silhouettes and mood. |
| Consistency / preservation of quality | 20% | Craft and resolution hold across every presented view (title, characters, ground-level, interaction/completion, characters, mobile); no view looks much weaker, flatter or less resolved than the strongest view. |
| Simplicity and restraint | 15% | Clean functional HUD, no decorative microtext/chips/fake specs/clutter, strong negative space and clear focus; every string earns its place. |
| Motion and interaction | 10% | **Mark unassessed (`null`)** — stills/boards cannot judge controls, animation continuity, collision, camera feel or performance. Put impressions only in notes. |
| Technical performance | 5% | **Mark unassessed (`null`)** — no measured benchmark data in the pack. Visible technical faults (clipping, broken layout, severe aliasing) belong under craftsmanship/simplicity. |

Scores are 0–100 integers (or `null` when unassessed). Compute for each candidate: `weighted_mean = sum(score_i*weight_i) / sum(weights for scored criteria)`; `weight_coverage` = sum of scored weights (0.85 expected). Be specific and honest; reserve 90+ for genuinely exceptional work. Do not reward scope or extra views.

## Output 1 — `evidence/critics/results/CRITIC_ID.json` (valid JSON only, exact shape)
```json
{
  "project": "game",
  "criteria": ["visual_craftsmanship","art_direction_originality","preservation_consistency","simplicity_restraint","motion_interaction","technical_performance"],
  "weights": {"visual_craftsmanship":0.30,"art_direction_originality":0.20,"preservation_consistency":0.20,"simplicity_restraint":0.15,"motion_interaction":0.10,"technical_performance":0.05},
  "candidates": {
    "T": {"scores": {"visual_craftsmanship": 0, "art_direction_originality": 0, "preservation_consistency": 0, "simplicity_restraint": 0, "motion_interaction": null, "technical_performance": null}, "weighted_mean": 0.0, "weight_coverage": 0.85, "strengths": ["..."], "weaknesses": ["..."]},
    "V": {"...": "..."}, "W": {"...": "..."}
  },
  "ranking": ["T","V","W"],
  "best": "T",
  "recommendation": "Three to five sentences: which candidate you would ship and why, what the winner still lacks, and any tension in your own ranking.",
  "confidence": "high|medium|low"
}
```
## Output 2 — `evidence/critics/results/CRITIC_ID.md`
A concise critique (≤800 words): one paragraph per candidate (what you see, 3 strongest things, 3 weakest things including any decorative/unnecessary text or HUD clutter you would remove), then ranking, weighted means, criterion impressions and a short limitations note (what stills can't show). End your final chat message with only the ranking and best label.
