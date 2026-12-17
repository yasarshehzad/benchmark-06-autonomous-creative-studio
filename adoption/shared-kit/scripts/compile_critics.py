#!/usr/bin/env python3
"""Compile blind critic JSON results into aggregate JSON + docs/reports/critics.md."""
import json, glob, os, statistics
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
RES=os.path.join(ROOT,'evidence/critics/results')
maps={}; maps['website']=json.load(open(os.path.join(ROOT,'evidence/critics/mapping-website-game.json')))['website']; maps['game']=json.load(open(os.path.join(ROOT,'evidence/critics/mapping-website-game.json')))['game']
if os.path.exists(os.path.join(ROOT,'evidence/critics/mapping-motion.json')): maps['motion']=json.load(open(os.path.join(ROOT,'evidence/critics/mapping-motion.json')))['motion']
prefix={'website':'CRITIC-WEB-C*.json','game':'CRITIC-GAME-C*.json','motion':'CRITIC-MOTION-C*.json'}
stages=['a','b','c']; crits={'website':['visual_craftsmanship','art_direction_originality','preservation_consistency','simplicity_restraint','motion_interaction','technical_performance'],'game':['visual_craftsmanship','art_direction_originality','preservation_consistency','simplicity_restraint','motion_interaction','technical_performance'],'motion':['visual_craftsmanship','art_direction_originality','preservation_consistency','simplicity_restraint','motion_pacing','technical_performance']}
agg={}; L=[]
L.append('# Blind critics — Benchmark 06\n')
L.append('*Fresh read-only same-model sessions (DeepSeek V4.1 Flash 1214), one pack only, neutral shuffled labels, no access to mappings/reports; 2 critics per project = 6 sessions. They are **not** independent human experts. Motion/pacing/interaction and technical performance were marked unassessed (`null`) because packs contained stills/contact sheets, so each weighted mean covers **85%** of nominal weight (craft 30, direction 20, consistency 20, restraint 15).*')
L.append('')
L.append('**Protocol.** Pack boards were built from actual stage captures (`scripts/build_blind_packs.py`, `scripts/build_motion_pack.py`); labels were shuffled per project and mappings kept outside the packs. Critics wrote JSON + MD to `evidence/critics/results/`. Motion pack includes different durations/scope (some candidates shorter/silent); critics judged presented craft only. No scores were re-sampled to chase a result.\n')
for proj in ['website','game','motion']:
    mapping=maps[proj]; inv={v:k for k,v in mapping.items()}
    files=sorted(glob.glob(os.path.join(RES,prefix[proj])))
    rows=[]
    L.append(f'## {proj.capitalize()}\n')
    L.append(f'**Label mapping (hidden from critics):** ' + ' · '.join(f'`{lab}` = Stage {inv[lab].upper()}' for lab in sorted(mapping.values())) + '\n')
    by_stage={s:[] for s in stages}
    for f in files:
        d=json.load(open(f)); cid=os.path.basename(f).replace('.json',''); L.append(f'### `{cid}`\n')
        L.append('| Candidate (hidden stage) | Craft | Direction | Consistency | Restraint | Weighted mean | Coverage | Rank |')
        L.append('|---|---:|---:|---:|---:|---:|---:|---:|')
        ranking=d.get('ranking',[]); sc=crits[proj]
        for idx,lab in enumerate(ranking):
            v=d['candidates'][lab]; s=v['scores']; st=inv[lab]
            L.append(f"| {lab} (Stage {st.upper()}) | {s[sc[0]]} | {s[sc[1]]} | {s[sc[2]]} | {s[sc[3]]} | **{v['weighted_mean']:.2f}** | {v.get('weight_coverage',0.85)} | {idx+1} |")
            by_stage[st].append({'critic':cid,'label':lab,'weighted_mean':v['weighted_mean'],'scores':s,'strengths':v.get('strengths',[]),'weaknesses':v.get('weaknesses',[])})
        L.append('')
        L.append(f"*Critic's ranking:* {' > '.join(f'{x} (Stage {inv[x].upper()})' for x in ranking)} · **best {d.get('best')} (Stage {inv.get(d.get('best','')) .upper()})** · confidence: {d.get('confidence')}.\n")
        rec=(d.get('recommendation') or '').replace('\n',' ')
        L.append(f"> {rec}\n")
    L.append(f'### {proj.capitalize()} aggregate\n')
    L.append('| Stage | Mean weighted | Per-critic means | Criteria means (craft / direction / consistency / restraint) | Spread (max−min) |')
    L.append('|---|---:|---|---|---:|')
    agg[proj]={}
    for st in stages:
        arr=by_stage[st]; means=[x['weighted_mean'] for x in arr]
        cm=[]
        for c in crits[proj][:4]:
            vals=[x['scores'].get(c) for x in arr if x['scores'].get(c) is not None]
            cm.append(round(statistics.mean(vals),1) if vals else None)
        spread=round(max(means)-min(means),2) if means else None
        agg[proj][st]={'mean':round(statistics.mean(means),2) if means else None,'per_critic':[{'critic':x['critic'],'label':x['label'],'score':x['weighted_mean']} for x in arr],'criteria_means':dict(zip(crits[proj][:4],cm)),'spread':spread,'ranking_positions':[int(x['label'] in []) for x in arr]}
        per = ', '.join("{} {:.2f}".format(pc['critic'].split('-')[-1], pc['score']) for pc in agg[proj][st]['per_critic'])
        cmstr = ' / '.join(str(v) for v in cm)
        L.append(f"| **Stage {st.upper()}** | **{agg[proj][st]['mean']:.2f}** | {per} | {cmstr} | {spread} |")
    L.append('')
    best=max(stages,key=lambda s:agg[proj][s]['mean'] or 0); L.append(f"**Aggregate winner: Stage {best.upper()} ({agg[proj][best]['mean']:.2f}).**\n")
json.dump(agg,open(os.path.join(ROOT,'evidence/critics/aggregate.json'),'w'),indent=2)
open(os.path.join(ROOT,'docs/reports/critics.md'),'w').write('\n'.join(L)+'\n')
print(json.dumps(agg,indent=2)[:2500])
