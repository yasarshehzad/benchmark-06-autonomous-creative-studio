#!/usr/bin/env python3
"""Write FREEZE.json manifest for a stage directory. Usage: python3 scripts/freeze_stage.py <dir> <label> [--model TEXT]"""
import sys, os, json, hashlib, datetime
def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()
def main():
    d = os.path.abspath(sys.argv[1]); label = sys.argv[2]
    model = 'opencode-go/deepseek-v4.1-flash (DeepSeek V4.1 Flash 1214)'
    if '--model' in sys.argv: model = sys.argv[sys.argv.index('--model') + 1]
    if '--note' in sys.argv: note = sys.argv[sys.argv.index('--note') + 1]
    else: note = ''
    rows = []
    for root, dirs, files in os.walk(d):
        dirs[:] = sorted(x for x in dirs if x not in ('node_modules', '.git', 'dist-tmp'))
        for f in sorted(files):
            if f == 'FREEZE.json': continue
            p = os.path.join(root, f); rel = os.path.relpath(p, d)
            rows.append({'path': rel, 'bytes': os.path.getsize(p), 'sha256': sha(p)})
    man = {'stage': label, 'frozen_utc': datetime.datetime.utcnow().isoformat() + 'Z', 'directory': os.path.basename(d), 'producer_model': model, 'file_count': len(rows), 'total_bytes': sum(r['bytes'] for r in rows), 'note': note, 'tree_sha256': hashlib.sha256('\n'.join(r['path'] + ' ' + r['sha256'] for r in rows).encode()).hexdigest(), 'files': rows}
    json.dump(man, open(os.path.join(d, 'FREEZE.json'), 'w'), indent=2)
    print(json.dumps({k: man[k] for k in ('stage', 'frozen_utc', 'file_count', 'total_bytes', 'tree_sha256')}, indent=2))
if __name__ == '__main__': main()
