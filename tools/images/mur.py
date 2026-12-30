# Assemble les remparts : une planche par niveau (trois orientations et un pilier). Usage : mur.py DOSSIER RACINE
import sys
from PIL import Image
D,R=sys.argv[1:3];C=360
for k in range(1,11):
    T=Image.new('RGBA',(2*C,2*C))
    for f in range(4):T.paste(Image.open(f'{D}/rempart{k}_{f}.png').convert('RGBA').resize((C,C),Image.LANCZOS),(f%2*C,f//2*C))
    T.save(f'{R}/img/r_{k}.webp',quality=82,method=6)
