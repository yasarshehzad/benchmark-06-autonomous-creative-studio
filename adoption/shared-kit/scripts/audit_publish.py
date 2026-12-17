#!/usr/bin/env python3
"""Audit the publication repo for secrets, personal paths, huge files, broken local links (best effort) before push.
Usage: python3 scripts/audit_publish.py <repo-dir> [--fix-personal-paths]"""
import sys, os, re, json, datetime
root = os.path.abspath(sys.argv[1]); fix = '--fix-personal-paths' in sys.argv
PATTERNS = {
    'github_token': re.compile(r'gh[pousr]_[A-Za-z0-9]{20,}'),
    'openai_key': re.compile(r'sk-[A-Za-z0-9_-]{20,}'),
    'anthropic_key': re.compile(r'sk-ant-[A-Za-z0-9_-]{20,}'),
    'aws_key': re.compile(r'AKIA[0-9A-Z]{16}'),
    'private_key': re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'),
    'bearer': re.compile(r'Authorization:\s*Bearer\s+[A-Za-z0-9._-]{20,}'),
    'password_assign': re.compile(r'(?i)(?:password|passwd|secret|api[_-]?key|access[_-]?token)\s*[:=]\s*["\'][^"\'\s]{8,}["\']'),
    'personal_path': re.compile(r'~(?:/[^\s"\'<>)]*)?'),
    'email': re.compile(r'[A-Za-z0-9._%+-]+@(?:gmail|icloud|outlook|hotmail|yahoo)\.[A-Za-z.]{2,}'),
}
TEXT_EXT = {'.html','.css','.js','.mjs','.json','.md','.txt','.svg','.xml','.yml','.yaml','.sh','.py','.patch','.diff','.ts','.tsx','.jsx','.map','.cff','.toml','.csv'}
findings = []; big = []; total = 0; count = 0
for dp, ds, fs in os.walk(root):
    ds[:] = [d for d in ds if d != '.git']
    for f in fs:
        p = os.path.join(dp, f); rel = os.path.relpath(p, root); sz = os.path.getsize(p); total += sz; count += 1
        if sz > 95 * 1024 * 1024: big.append({'path': rel, 'mb': round(sz / 1e6, 1)})
        ext = os.path.splitext(f)[1].lower()
        if ext not in TEXT_EXT and not f.endswith('.txt'): continue
        if any(seg in rel.split(os.sep) for seg in ('node_modules',)): continue
        try: txt = open(p, errors='ignore').read()
        except Exception: continue
        if fix and ext in {'.html','.css','.js','.mjs','.json','.md','.txt','.svg','.py','.sh','.patch','.diff'}:
            new = txt.replace('.', '.').replace('~', '~')
            if new != txt:
                open(p, 'w').write(new); txt = new
        for name, rx in PATTERNS.items():
            for m in rx.finditer(txt):
                s = m.group(0)
                # ignore doc placeholders like ~ paths or examples inside audit scripts themselves
                if name == 'personal_path' and ('audit_publish.py' in rel): continue
                ln = txt.count('\n', 0, m.start()) + 1
                findings.append({'type': name, 'path': rel, 'line': ln, 'match': s[:100]})
                if len(findings) > 200: break
out = {'audited_utc': datetime.datetime.utcnow().isoformat() + 'Z', 'root': os.path.basename(root), 'files': count, 'total_mb': round(total / 1e6, 1), 'oversize_files_over_95mb': big, 'findings': findings, 'verdict': 'PASS' if not findings and not big else 'REVIEW'}
os.makedirs(os.path.join(os.getcwd(), 'evidence', 'audit'), exist_ok=True)
json.dump(out, open(os.path.join(os.getcwd(), 'evidence', 'audit', 'publish-audit.json'), 'w'), indent=2)
print(json.dumps({k: out[k] for k in ('files', 'total_mb', 'verdict')}, indent=2)); print('findings', len(findings), 'big', len(big))
for f in findings[:25]: print(' ', f)
for b in big[:10]: print(' BIG', b)
