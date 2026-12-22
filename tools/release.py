#!/usr/bin/env python3
"""Před každým zveřejněním: označí soubory verzí podle obsahu, aby prohlížeč nemíchal staré a nové.

Přepíše ?v=… v index.html a VERSION v sw.js. S --check jen ověří, že je vše aktuální.
"""
import hashlib, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
index, sw = ROOT/'index.html', ROOT/'sw.js'
LINK = re.compile(r'(src|href)="((?:js|css|vendor)/[^"?]+)(?:\?v=\w+)?"')
VER = re.compile(r"const VERSION = '\w*';")

html, worker = index.read_text(encoding='utf8'), sw.read_text(encoding='utf8')
listed = re.findall(r"'((?:js|css|vendor|sounds|fonts|icons)/[^']+)'", worker)
missing = [f for _, f in LINK.findall(html) if f not in listed] + [f for f in listed if not (ROOT/f).is_file()]
if missing: sys.exit('Nesedí seznam FILES v sw.js: ' + ', '.join(missing))

h = hashlib.sha256()
for part in [LINK.sub(r'\1="\2"', html).encode(), VER.sub('', worker).encode()] + [(ROOT/f).read_bytes() for f in sorted(listed)]: h.update(part)
v = h.hexdigest()[:10]
new_html = LINK.sub(rf'\1="\2?v={v}"', html)
new_sw, n = VER.subn(f"const VERSION = '{v}';", worker)
if n != 1: sys.exit('V sw.js chybí VERSION')
if '--check' in sys.argv:
    sys.exit(0 if (new_html, new_sw) == (html, worker) else 'Neaktuální verze, spusť tools/release.py')
index.write_text(new_html, encoding='utf8'); sw.write_text(new_sw, encoding='utf8'); print('verze', v)
