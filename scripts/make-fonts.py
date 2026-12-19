"""Subset the free DejaVu Sans fallback (Bitstream Vera license) to the glyphs Fruit X uses, as WOFF2."""
import os
from fontTools import subset
from fontTools.ttLib import TTFont

SRC = 'node_modules/dejavu-fonts-ttf/ttf'
OUT = 'public/fonts'
os.makedirs(OUT, exist_ok=True)
UNICODES = (
    list(range(0x20, 0x7F)) + list(range(0xA0, 0x180)) + list(range(0x2000, 0x2070)) +
    list(range(0x2190, 0x2200)) + list(range(0x2300, 0x2400)) + list(range(0x25A0, 0x2600)) +
    list(range(0x2600, 0x2700)) + list(range(0x2700, 0x27C0)) + [0x20AC, 0x2122, 0x2116, 0x221E, 0x2212, 0x2248, 0x2260, 0x2264, 0x2265]
)
for name in ['DejaVuSans', 'DejaVuSans-Bold', 'DejaVuSansMono', 'DejaVuSansMono-Bold']:
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = ['*']
    font = TTFont(f'{SRC}/{name}.ttf')
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=UNICODES)
    sub.subset(font)
    path = f'{OUT}/{name}.woff2'
    font.flavor = 'woff2'
    font.save(path)
    print(path, os.path.getsize(path))
cmap = TTFont(f'{SRC}/DejaVuSans.ttf').getBestCmap()
for ch in '⌘⌥⇧⌃⎋⌫⏏▸✓◆•…⌦↩⇥':
    print(ch, ord(ch) in cmap)
