import numpy as np,scipy.ndimage as nd
from PIL import Image,ImageDraw
S='/tmp/claude-0/s/004426156657/scratchpad/';N='/home/user/dragoncity/tools/images/nuit3/src/'
q=np.array(Image.open(S+'mont2/v_GN_d.png')).astype(float);src=q.copy()
def P(l,b=1.2):
    m=Image.new('L',(4096,4096));ImageDraw.Draw(m).polygon([(x*4,y*4) for x,y in l],fill=255);m=np.array(m.resize((1024,1024),Image.LANCZOS))/255.;return nd.gaussian_filter(m,b) if b else m
def comble(l):
    m=P(l,0)>.1;ys,xs=np.where(m);s=np.s_[ys.min()-4:ys.max()+5,xs.min()-4:xs.max()+5];c=q[s].copy();k=m[s];g=c.copy();g[k]=c[~k].mean(0)
    for _ in range(1500):
        h=nd.uniform_filter(g,(3,3,0) if 0 else (3,3,1));g=np.where(k[...,None],h,c)
    q[s]=g
# ancienne main, griffe perdue, trait noir
comble([(480,764),(500,758),(500,806),(484,800)]);comble([(497,790),(535,786),(530,806),(496,807)])
comble([(557,846),(566,850),(575,864),(562,872),(556,868)]);comble([(582,877),(593,877),(593,896),(583,895)])
for l,c in (([(548,843),(560,840),(568,864),(582,884),(586,902),(570,902),(548,874)],(545,880)),([(643,262),(668,262),(668,279),(660,284),(652,283),(644,280)],(655,255))):
    m=P(l,1.)[...,None];q=q*(1-m)+src[c[1]-4:c[1]+4,c[0]-4:c[0]+4].reshape(-1,3).mean(0)*m
# patte arrière proche : masque serré
pied=P([(340,812),(392,812),(388,835),(388,855),(394,876),(404,893),(425,894),(440,928),(436,931),(420,925),(417,940),(408,937),(396,930),(372,930),(368,942),(355,938),(341,934),(333,920),(335,900),(338,880),(339,850)],.8)
Y,X=np.mgrid[:1024,:1024].astype(float)
# sortie (x,y) -> source ; tibia étiré, pied déplacé, léger rétrécissement en haut
y0,y1,y2=735,884,962
sy=np.where(Y<y1,812+(Y-y0)*(870-812)/(y1-y0),870+(Y-y1)*1.)
cx=np.interp(Y,[y0,y1],[513,520]);w=np.interp(Y,[y0,800,y1],[.86,.98,1.04]);sx=365+(X-cx)/w
L=np.stack([nd.map_coordinates(src[...,c],[sy,sx],order=1) for c in range(3)],-1);a=nd.map_coordinates(pied,[sy,sx],order=1)*((Y>=y0))
a*=np.clip((Y-y0)/38,0,1)
L*=np.interp(Y,[735,790,884],[1.12,1.05,1.0])[...,None]
# ombre portée douce sous la patte
o=np.exp(-(((X-535)/75)**2+((Y-958)/9)**2));q*=(1-.35*o*(q[...,0]>70))[...,None]
q=q*(1-a[...,None])+L*a[...,None]
I=Image.fromarray(np.clip(q,0,255).astype('uint8'));I.save(N+'GN.webp',quality=95)
W=Image.new('RGB',(1700,850));W.paste(I.resize((850,850)),(0,0));W.paste(I.crop((300,500,750,950+0)).resize((850,850),3),(850,0));W.save(S+'o.png')
