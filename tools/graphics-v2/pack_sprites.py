"""Pack approved 1024px transparent source renders into 256px runtime WebP atlases.
Usage: python pack_sprites.py renders/rifle assets/v2/rifle
Requires Pillow with WebP support.
"""
import sys,pathlib,json
from PIL import Image
COUNTS={"idle":4,"walk":8,"run":8,"fire":6,"death":8}
DIRS=("N","NE","E","SE","S","SW","W","NW")
source,dest=map(pathlib.Path,sys.argv[1:3])
dest.mkdir(parents=True,exist_ok=True)
CELL=256
for direction in DIRS:
    atlas=Image.new("RGBA",(CELL*8,CELL*5))
    for row,(state,n) in enumerate(COUNTS.items()):
        for i in range(n):
            path=source/direction/state/f"{i:02d}.png"
            with Image.open(path) as raw:
                if raw.size!=(1024,1024) or "A" not in raw.getbands():
                    raise ValueError(f"Invalid source frame: {path}")
                im=raw.convert("RGBA")
                alpha=im.getchannel("A")
                b=alpha.getbbox()
                if not b or b[0]==0 or b[1]==0 or b[2]==1024 or b[3]==1024:
                    raise ValueError(f"Empty or clipped frame: {path}")
                if alpha.getextrema()[0]!=0:
                    raise ValueError(f"No transparent background: {path}")
                atlas.paste(im.resize((CELL,CELL),Image.Resampling.LANCZOS),(i*CELL,row*CELL))
    atlas.save(dest/f"{direction}.webp",format="WEBP",quality=88,method=6,lossless=False)
print(json.dumps({"cell":CELL,"anchor":330/512,"directions":DIRS,"frames":sum(COUNTS.values())*8},indent=2))
