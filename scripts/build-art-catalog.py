"""Generate the release contact sheet and SHA-256 list from exact live roster.
Run from project root after Pillow is available. Requires Node.js to read data.
"""
import hashlib
import json
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path.cwd()
roster = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
  'import {OFFICERS} from "./data.js"; console.log(JSON.stringify(Object.values(OFFICERS).map(x=>[x.id,x.name])))']))
assert len(roster) >= 48 and len({k for k,n in roster}) == len({n for k,n in roster}) == len(roster)
seen = set()
paths = ['assets/cover.webp'] + [f'assets/portraits/{k}.webp' for k,n in roster]
for name in paths:
    with Image.open(root/name) as img:
        img.load()
        assert img.format == 'WEBP' and img.width >= 512 and img.height >= 768, name
    h = hashlib.sha256((root/name).read_bytes()).hexdigest()
    assert h not in seen, name
    seen.add(h)
assert {p.stem for p in (root/'assets/portraits').glob('*.webp')} == {k for k,n in roster}
cols, card_w, card_h, pad = 8, 120, 184, 12
rows = (len(roster)+cols-1)//cols
sheet = Image.new('RGB',(cols*card_w+(cols+1)*pad,rows*card_h+(rows+1)*pad+30),'#132726')
fontfile = '/System/Library/Fonts/Supplemental/Songti.ttc'
font = ImageFont.truetype(fontfile,15,index=2)
heading = ImageFont.truetype(fontfile,22,index=2)
draw = ImageDraw.Draw(sheet)
draw.text((pad,pad//2),f'戰國 梅一刀｜{len(roster)} 位武將原創肖像',font=heading,fill='#e3c38d')
for i,(key,name) in enumerate(roster):
    x = (i%cols)*(card_w+pad)+pad
    y = (i//cols)*(card_h+pad)+pad+30
    with Image.open(root/f'assets/portraits/{key}.webp') as img:
        img.thumbnail((card_w,156),Image.Resampling.LANCZOS)
        sheet.paste(img,(x+(card_w-img.width)//2,y))
    draw.text((x+card_w//2,y+170),name,font=font,anchor='mm',fill='#eadac0')
sheet.save(root/'docs/art-contact.webp',quality=87,method=6)
(root/'docs/art-manifest.sha256').write_text(''.join(hashlib.sha256((root/p).read_bytes()).hexdigest()+'  '+p+'\n' for p in paths))
print(f'{len(roster)} unique portraits plus cover, all decoded and hashed.')
