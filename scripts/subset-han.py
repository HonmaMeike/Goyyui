"""Regenerate the checked-in last-resort Chinese glyphs with fontTools 4.61.1.

Input: fonts-noto-cjk on Debian 13, Noto Sans CJK SC 2.004 (OFL 1.1).
Ordinary offline builds only read the resulting WOFF.
"""
from pathlib import Path
import hashlib
import subprocess
import sys
from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1] if len(sys.argv) > 1 else
              '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc')
digest = hashlib.sha256(source.read_bytes()).hexdigest()
if digest != "b76b0433203017ca80401b2ee0dd69350349871c4b19d504c34dbdd80541690a":
    sys.exit("Expected NotoSansCJK-Regular.ttc from Debian fonts-noto-cjk 20240730+repack1-1")
face = TTFont(source, fontNumber=2, recalcTimestamp=False)
assert face["name"].getDebugName(1) == 'Noto Sans CJK SC'
text = subprocess.check_output(["node", "scripts/han.mjs"], cwd=root).decode()
missing = set(map(ord, text)) - set(face.getBestCmap())
if missing:
    sys.exit("Unmapped characters " + repr(''.join(map(chr, sorted(missing)))))
opts = subset.Options()
opts.hinting = False
opts.name_IDs = [0, 5, 7, 8, 9, 11, 12, 13, 14]
opts.name_languages = ['*']
opts.layout_features = []
opts.drop_tables += ['BASE', 'vhea', 'vmtx', 'VORG', 'DSIG']
builder = subset.Subsetter(options=opts)
builder.populate(text=text)
builder.subset(face)
family = 'Rail Han'
ps_name = 'RailHan-Regular'
for i, value in {1: family, 2: "Regular", 3: ps_name + "-" + digest[:8],
                 4: family + " Regular", 6: ps_name}.items():
    face["name"].setName(value, i, 3, 1, 0x409)
cff = face["CFF "].cff
cff.fontNames = [ps_name]
top = cff.topDictIndex[0]
top.FamilyName = family
top.FullName = family + " Regular"
for i, fd in enumerate(top.FDArray):
    fd.FontName = ps_name + "-" + str(i)
assert set(face.getBestCmap()) >= set(map(ord, text))
face.flavor = "woff"
target = root / 'assets/rail-han.woff'
face.save(target)
verify = TTFont(target)
assert set(verify.getBestCmap()) >= set(map(ord, text))
print(len(text), 'covered characters,', target.stat().st_size, 'bytes', hashlib.sha256(target.read_bytes()).hexdigest())
