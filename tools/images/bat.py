# Recadre les rendus de bat.mjs, écrit img/b_*.webp et js/allures.js
import json,sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageEnhance as E
D,R=sys.argv[1],sys.argv[2]
ECH=dict(coeur=.79,creuset=.74,couvoir=.76,puits=.8,coffre=.8,perchoir=.78,obelisque=.88,nid=.81)
def un(a):
    t,z=a
    n=3 if t=='puits' else 5 if t=='coffre' else 1;I={(k,f):Image.open(f'{D}/{t}{k}_{f}.png').convert('RGBA') for k in range(1,11) for f in range(n)};P=json.load(open(f'{D}/{t}.json'))
    B={q:i.getchannel('A').point(lambda a:255*(a>30)).getbbox() for q,i in I.items()};c=max(max(512-b[0],b[2]-512) for b in B.values())+2;y0=max(0,min(b[1] for b in B.values())-2);y1=max(b[3] for b in B.values())+2;W=2*c;H=y1-y0;x0=512-c
    if y0==0:print('trop haut',t)
    g=min(1,600/max(W,H))
    for (k,f),i in I.items():
        a=i.crop((x0,y0,x0+W,y1)).resize((round(W*g),round(H*g)),Image.LANCZOS);al=a.getchannel('A');a=E.Color(a.convert('RGB')).enhance(1.12);a.putalpha(al);a.save(f'{R}/img/b_{t}{k}{f"_{f}" if n>1 else ""}.webp',quality=80)
    sol=512+.66*.7385*1024/2.6
    return t,dict(fit=[round(W*2.6/1024*z,3),round((y1-sol)/W,3),round(H/W,3)],top=[round((y1-B[(k,n-1)][1])/H,3) for k in range(1,11)],pts=[{m:[[round((x-x0)/W,3),round((y1-y)/H,3)] for x,y in l] for m,l in p.items()} for p in P])
with ProcessPoolExecutor(4) as x: out=dict(x.map(un,ECH.items()))
open(f'{R}/js/allures.js','w').write('// Écrit par tools/images/bat.py : cadrage des bâtiments, hauteur et points d\'animation de chacune des dix niveaux.\nexport const ALLURES = '+json.dumps(out,separators=(',',':'))+';\n')
print({t:o['fit'] for t,o in out.items()})
