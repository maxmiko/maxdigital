#!/usr/bin/env python3
"""Keep the shared parts of all pages in one place. Run after editing partials/, css/ or js/:

    python3 scripts/build.py          update the pages
    python3 scripts/build.py --check  only report pages that are out of date (exit code 1)

1. Copies partials/<name>.html into every page between <!-- @name --> and <!-- /@name -->
   (like header.php and footer.php in a WordPress theme, only assembled before publishing).
2. Marks the current page in the menu with aria-current="page".
3. Puts a content hash on css/style.css and js/main.js: .htaccess lets browsers keep them for a year,
   so a changed file needs a new URL.
"""
import hashlib, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PARTIALS = {p.stem: p.read_text().strip() for p in (ROOT / 'partials').glob('*.html')}
HASHES = {a: hashlib.md5((ROOT / a).read_bytes()).hexdigest()[:8] for a in ('css/style.css', 'js/main.js')}


def build(text, url):
    for name, body in PARTIALS.items():
        if name == 'header':
            body = re.sub(r'<a href="' + re.escape(url) + r'"(?! class)', r'\g<0> aria-current="page"', body)
        start, end = f'<!-- @{name} -->', f'<!-- /@{name} -->'
        text = re.sub(re.escape(start) + '.*?' + re.escape(end), lambda m: f'{start}\n{body}\n{end}', text, flags=re.S)
    for asset, h in HASHES.items():
        text = re.sub(r'((?:href|src)="/' + re.escape(asset) + r')(?:\?v=[0-9a-f]+)?"', rf'\1?v={h}"', text)
    return text


stale = []
for page in sorted(ROOT.rglob('*.html')):
    rel = page.relative_to(ROOT)
    if rel.parts[0].startswith('.') or rel.parts[0] in ('partials', 'docs', 'node_modules'):
        continue
    old = page.read_text()
    new = build(old, '/' + str(rel).removesuffix('index.html'))
    if new != old:
        stale.append(str(rel))
        if '--check' not in sys.argv:
            page.write_text(new)
print(f'{len(stale)} page(s) ' + ('out of date' if '--check' in sys.argv else 'updated'), *stale, sep='\n  ')
sys.exit(bool(stale) if '--check' in sys.argv else 0)
