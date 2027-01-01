# Recadre les obstacles rendus par bat.mjs : python3 obstacles.py DOSSIER RACINE, écrit img/o_*.webp et affiche leur cadrage (FIT, js/sprites.js)
import sys
from PIL import Image,ImageEnhance as E
D,R=sys.argv[1:3]
for k,(n,z) in enumerate(dict(ronce=.95,souche=.84,rocher=.88,geode=.94).items(),1):
    i=Image.open(f'{D}/obstacle{k}_0.png').convert('RGBA');b=i.getchannel('A').point(lambda a:255*(a>30)).getbbox();c=max(512-b[0],b[2]-512)+2;x0=512-c;W=2*c;y0,y1=b[1]-2,b[3]+2;H=y1-y0;g=320/W
    a=i.crop((x0,y0,x0+W,y1)).resize((320,round(H*g)),Image.LANCZOS);al=a.getchannel('A');a=E.Color(a.convert('RGB')).enhance(1.12);a.putalpha(al);a.save(f'{R}/img/o_{n}.webp',quality=82)
    print(f'{n}: [{W*2.6/1024*z:.3f}, {(y1-(512+.66*.7385*1024/2.6))/W:.3f}, {H/W:.3f}],',end=' ')
