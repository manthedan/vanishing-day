"""The leaf pieces from i to j on one sheet, for a look: $PY sheet.py 0 46"""
import json, sys, os
from PIL import Image, ImageDraw
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..",".."); s=json.load(open(f"{R}/web/worlds/jungle/scene.json")); L=s["leaves"]; im=Image.open(f"{R}/web/worlds/jungle/leaves.webp").convert("RGBA")
W=1900; out=Image.new("RGBA",(W,1500),(120,60,120,255)); y=4;x0=4;rowh=0; d=ImageDraw.Draw(out)
for i,c in list(enumerate(L["cells"]))[int(sys.argv[1]):int(sys.argv[2])]:
    x,yy,w,h=c[:4]; c=im.crop((int(x),int(yy),int(x+w),int(yy+h)))
    if x0+c.width>W: x0=4;y+=rowh+4;rowh=0
    if y+c.height>1490: break
    out.alpha_composite(c,(x0,y)); d.text((x0,y),str(i),fill="white"); x0+=c.width+5; rowh=max(rowh,c.height)
out.convert("RGB").save(f"{R}/paintings/jungle/look/cells.png")
