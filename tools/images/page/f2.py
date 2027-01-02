import re,io,base64,json,os,numpy as np,scipy.ndimage as nd
from PIL import Image,ImageDraw,ImageFont
from rembg import remove,new_session
SP='/tmp/claude-0/s/004426156657/scratchpad/';R='/home/user/dragoncity/'
S='B:m2 BS:m2 BG:m2 MO:m1 MR:m2 SG:m1 OR:m2 GR:m1 OG:m1 BO:m2,z1 SO:m2,z2 M:17,7 R:17,11 O:17,7 LN:7,17 BN:17,23 L:7 SR:11 ML:17 GL:n1 N:m1 BL:23 MN:n1 SL:23 SN:17 OL:7 ON:7 GN:11 RL:7 RN:7 B9:x1'
T=dict((a,(b,c)) for a,b,c in re.findall(r"^  (\w+): sp\('([^']+)'.*?'((?:[^'\\]|\\.)*)'\)?,?$",open(R+'js/data.js').read(),re.M))
s=new_session('isnet-general-use');os.makedirs(R+'tools/images/encours',exist_ok=True)
def cut(k,f):
    i=Image.open(SP+f'choix/{f}/v_{k}_d.png').convert('RGB');a=np.array(remove(i,session=s).getchannel('A'))
    if k in('OL','O','MR','SL','L','BL','RL'):
        q=np.array(i).astype(float);bg=np.median(np.concatenate([q[:25].reshape(-1,3),q[:300,:12].reshape(-1,3)]),0)
        d=nd.gaussian_filter(np.sqrt(((q-bg)**2).sum(2)),.8);u=np.clip((d-16)*12,0,255);h=q.shape[0];u[int(h*.56):]=0
        u=u*nd.binary_opening(u>60,iterations=2);a=np.maximum(a,u)
    l,n=nd.label(a>40);z=nd.sum(a>40,l,range(1,n+1));g=l==1+np.argmax(z)
    if k not in('B','BO'):a=a*nd.binary_dilation(g,iterations=3)
    i.putalpha(Image.fromarray(a.astype('uint8')));return i
def b64(i):
    b=io.BytesIO();i.save(b,'WEBP',quality=84);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
D=[];P=[]
for e in S.split():
    k,v=e.split(':');apex=k=='B9';k=k[0] if apex else k;n,t=T[k];n=n.replace("\\'","'");v=v.split(',')
    if apex:n+=' (apex)';t='Sa forme finale, aux niveaux 9 et 10. Un essai pour valider le style des apex.'
    I=[]
    for j,f in enumerate(v):
        i=cut(k,f);nm=f"{k}{'_apex' if apex else ''}{'_'+'AB'[j] if len(v)>1 else ''}";i.save(R+f'tools/images/encours/{nm}.webp',quality=92)
        i=i.crop(i.getchannel('A').point(lambda q:255 if q>40 else 0).getbbox());i.thumbnail((400,400));I.append(i)
    D.append(dict(k=e,n=n,t=t.replace("\\'","'"),i=[b64(i) for i in I]));P+=[(n+(' '+'AB'[j] if len(I)>1 else ''),i) for j,i in enumerate(I)]
json.dump(D,open('d2.json','w'),ensure_ascii=False)
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24);c=5;W=Image.new('RGB',(c*400,-(-len(P)//c)*410),(236,226,203));g=ImageDraw.Draw(W)
for q,(n,i) in enumerate(P):
    x,y=q%c*400,q//c*410;g.rounded_rectangle([x+6,y+6,x+394,y+404],18,fill=(247,239,221));i=i.copy();i.thumbnail((370,335));W.paste(i,(x+200-i.width//2,y+350-i.height),i);g.text((x+200,y+378),n,font=F,fill=(80,50,30),anchor='mm')
W.save(SP+'nuit2.png');print(len(D),len(P))
