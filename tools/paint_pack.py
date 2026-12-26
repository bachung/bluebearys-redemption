"""Turns what paint.mjs painted into the two pictures the game loads.   usage: paint_pack.py DIR paint_tiles paint"""
import sys,os
from PIL import Image
d,n,o=sys.argv[1:4];A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets')
a=Image.open(f'{d}/{n}0.png').convert('RGB');b=Image.open(f'{d}/{n}1.png').convert('RGB')
a.save(f'{A}/{o}.webp',quality=86,method=6);b.resize((b.width//2,b.height//2),Image.LANCZOS).save(f'{A}/{o}_m.webp',quality=82,method=6)
for f in(f'{o}.webp',f'{o}_m.webp'):print(f,os.path.getsize(f'{A}/{f}')//1024,'KB')
