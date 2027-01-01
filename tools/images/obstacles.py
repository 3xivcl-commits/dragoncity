# Recadre les obstacles et les lieux rendus par bat.mjs (types obstacle et lieu) : python3 obstacles.py DOSSIER RACINE, écrit img/o_*.webp et img/l_*.webp et affiche leur cadrage (FIT, js/sprites.js)
import sys
from PIL import Image,ImageEnhance as E
D,R=sys.argv[1:3]
L=[('obstacle','o',k,*x,320) for k,x in enumerate(dict(ronce=.95,souche=.84,rocher=.88,geode=.94).items(),1)]+[('lieu','l',k,*x,520) for k,x in enumerate(dict(livre=1.25,drakkar=1.6,antre=1.5,chantier=1.5,tableau=1,coffret=1.1,etendard=1).items(),1)]
for t,p,k,n,z,w in L:
    i=Image.open(f'{D}/{t}{k}_0.png').convert('RGBA');b=i.getchannel('A').point(lambda a:255*(a>30)).getbbox();c=max(512-b[0],b[2]-512)+2;x0=512-c;W=2*c;y0,y1=b[1]-2,b[3]+2;H=y1-y0;g=w/W
    a=i.crop((x0,y0,x0+W,y1)).resize((w,round(H*g)),Image.LANCZOS);al=a.getchannel('A');a=E.Color(a.convert('RGB')).enhance(1.12);a.putalpha(al);a.save(f'{R}/img/{p}_{n}.webp',quality=82)
    print(f'{n}: [{W*2.6/1024*z:.3f}, {(y1-(512+.66*.7385*1024/2.6))/W:.3f}, {H/W:.3f}],',end=' ')
