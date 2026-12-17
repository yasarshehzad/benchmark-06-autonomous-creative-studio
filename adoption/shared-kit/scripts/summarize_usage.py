#!/usr/bin/env python3
"""Summarise DeepSeek OpenCode JSONL logs + Opus Claude Code JSON results into one auditable ledger."""
import json, glob, os, datetime
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
rows = []
totals = {'deepseek': {'agents':0,'steps':0,'input':0,'output':0,'reasoning':0,'cache_read':0,'cache_write':0,'reported_cost':0.0},
          'opus': {'agents':0,'input':0,'output':0,'cache_create':0,'cache_read':0,'cost_usd_list':0.0,'api_ms':0,'turns':0}}
for p in sorted(glob.glob(os.path.join(ROOT,'logs/agents/*.meta.json'))):
    meta = json.load(open(p)); aid = meta['id']
    if meta.get('runner') == 'claude-cli':
        t = meta.get('usage_tokens') or {}
        tot = totals['opus']; tot['agents'] += 1
        tot['input'] += t.get('input') or 0; tot['output'] += t.get('output') or 0
        tot['cache_create'] += t.get('cache_create') or 0; tot['cache_read'] += t.get('cache_read') or 0
        tot['cost_usd_list'] += float(meta.get('total_cost_usd_list') or 0)
        tot['api_ms'] += int(meta.get('duration_api_ms') or 0); tot['turns'] += int(meta.get('num_turns') or 0)
        rows.append({'id':aid,'title':meta.get('title'),'runner':'claude-cli','role':meta.get('role'),'model':meta.get('canonical_model') or 'opus',
                     'session_id':meta.get('session_id'),'exit_code':meta.get('exit_code'),'started':meta.get('started'),'ended':meta.get('ended'),
                     'turns':meta.get('num_turns'),'duration_ms':meta.get('duration_ms'),'duration_api_ms':meta.get('duration_api_ms'),
                     'input_tokens':t.get('input'),'output_tokens':t.get('output'),'cache_read':t.get('cache_read'),'cache_create':t.get('cache_create'),
                     'reported_cost_usd_list':meta.get('total_cost_usd_list'),'billing':'existing Claude Code subscription (list cost shown; not incremental)'})
        continue
    log = os.path.join(ROOT,'logs/agents',aid+'.jsonl')
    sess = meta.get('session_id'); steps=inp=out=rea=cr=cw=0; cost=0.0
    if os.path.exists(log):
        for line in open(log, errors='replace'):
            try: ev = json.loads(line)
            except Exception: continue
            if ev.get('sessionID') and not sess: sess = ev['sessionID']
            part = ev.get('part') or {}
            if ev.get('type') == 'step_finish':
                steps += 1; tok = part.get('tokens') or {}
                inp += tok.get('input',0); out += tok.get('output',0); rea += tok.get('reasoning',0)
                cr += (tok.get('cache') or {}).get('read',0); cw += (tok.get('cache') or {}).get('write',0)
                cost += float(part.get('cost') or 0)
    tot = totals['deepseek']; tot['agents'] += 1; tot['steps'] += steps; tot['input'] += inp; tot['output'] += out
    tot['reasoning'] += rea; tot['cache_read'] += cr; tot['cache_write'] += cw; tot['reported_cost'] += cost
    rows.append({'id':aid,'title':meta.get('title'),'runner':'opencode-cli','role':meta.get('role') or 'specialist/producer/critic','model':meta.get('model') or 'opencode-go/deepseek-v4.1-flash',
                 'session_id':sess,'exit_code':meta.get('exit_code'),'started':meta.get('started'),'ended':meta.get('ended'),
                 'steps':steps,'input_tokens':inp,'output_tokens':out,'reasoning_tokens':rea,'cache_read':cr,'cache_write':cw,'reported_cost_usd':round(cost,6),
                 'billing':'OpenCode Go subscription (per-step cost reported as $0; subscription fee not incremental)'})
totals['deepseek']['reported_cost'] = round(totals['deepseek']['reported_cost'],6)
totals['opus']['cost_usd_list'] = round(totals['opus']['cost_usd_list'],4)
outj = {'generated_utc': datetime.datetime.utcnow().isoformat()+'Z',
        'primary_model':'opencode-go/deepseek-v4.1-flash',
        'premium_model_verified':'claude-opus-5-5 (resolved by Claude Code from --model opus; firstParty; authorised team subscription)',
        'note':'DeepSeek runs through the existing OpenCode Go subscription (per-step cost reported $0; fees are not incremental). Opus runs through the existing Claude Code subscription session (list cost and tokens reported for transparency; no API key or incremental API spend). No paid assets, cloud render or new subscriptions were purchased.',
        'totals':totals,'agents':rows}
os.makedirs(os.path.join(ROOT,'logs/usage'),exist_ok=True)
json.dump(outj, open(os.path.join(ROOT,'logs/usage/agent-usage.json'),'w'), indent=2)
print(json.dumps({'agents':len(rows),'totals':outj['totals']}, indent=2))
for r in rows:
    if r['runner']=='claude-cli':
        print(f"{r['id']:26s} OPUS {str(r['session_id'] or '-')[:12]:12s} exit={r['exit_code']} turns={r['turns']} in={r['input_tokens']} out={r['output_tokens']} list=${r['reported_cost_usd_list']}")
    else:
        print(f"{r['id']:26s} DS   {str(r['session_id'] or '-')[:12]:12s} exit={r['exit_code']} steps={r.get('steps',0):2d} in={r['input_tokens']} out={r['output_tokens']} cost=${r.get('reported_cost_usd',0):.4f}")
