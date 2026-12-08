#!/usr/bin/env python3
"""Cache busting: put a content hash on every link to css/style.css and js/main.js.

.htaccess tells browsers to keep CSS/JS for a year, so a changed file needs a new URL.
Run after editing CSS or JS:   python3 scripts/version-assets.py
"""
import hashlib, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSETS = ['css/style.css', 'js/main.js']

hashes = {a: hashlib.md5((ROOT / a).read_bytes()).hexdigest()[:8] for a in ASSETS}
changed = 0
for page in ROOT.rglob('*.html'):
    if any(part.startswith('.') for part in page.relative_to(ROOT).parts):
        continue
    s = page.read_text()
    new = s
    for asset, h in hashes.items():
        # ../../css/style.css, ./js/main.js?v=old  ->  same path with ?v=<hash>
        new = re.sub(r'((?:href|src)="(?:\.{1,2}/)*' + re.escape(asset) + r')(?:\?v=[0-9a-f]+)?"', r'\1?v=' + h + '"', new)
    if new != s:
        page.write_text(new)
        changed += 1
print('versions:', hashes, '| pages updated:', changed)
