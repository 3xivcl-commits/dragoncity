import numpy as np,scipy.ndimage as nd,os
from PIL import Image,ImageDraw,ImageFilter
from rembg import remove,new_session
S='/tmp/claude-0/s/004426156657/scratchpad/';ses=new_session('isnet-general-use')
op=lambda p:Image.open(S+p).convert('RGB').resize((1024,1024))
def poly(l,f,b=0):
    m=Image.new('L',(1024,1024));ImageDraw.Draw(m).polygon([(x*f,y*f) for x,y in l],fill=255);return m.filter(ImageFilter.GaussianBlur(b)) if b else m
cutA=lambda i:np.array(remove(i,session=ses).getchannel('A')).astype(float)/255
def fond(i,a):   # fond seul, lissé
    q=np.array(i).astype(float);w=(nd.binary_dilation(a>.05,iterations=10)==0)*1.
    s=50;d=nd.gaussian_filter(w,s)+1e-6;return np.stack([nd.gaussian_filter(q[...,c]*w,s)/d for c in range(3)],-1)
mix=lambda A,B,m:A*(1-m[...,None])+B*m[...,None]
sv=lambda q,k:Image.fromarray(np.clip(q,0,255).astype('uint8')).save(S+f'mont2/v_{k}_d.png')
os.makedirs(S+'mont2',exist_ok=True);F=1024/644;G=1024/720
# ventres
V={'SG':([(342,212),(385,212),(408,245),(417,285),(412,335),(403,375),(383,402),(352,433),(324,418),(318,380),(311,330),(313,280),(325,240)],(238,200,202)),
'OR':([(341,232),(406,232),(426,270),(411,320),(411,380),(393,430),(358,466),(326,470),(311,440),(301,380),(296,320),(283,270)],(112,110,116)),
'GR':([(345,222),(395,222),(416,275),(410,325),(397,370),(354,415),(326,426),(317,400),(312,330),(307,275),(318,245)],(150,156,164))}
Y,X=np.mgrid[:1024,:1024].astype(float)
for k,(l,c) in V.items():
    i=op(f'peints/v_{k}_d.png');P=np.array(l)*F;ys=P[:,1];m=np.array(poly(l,F,0))>0
    row=lambda f:np.array([f(np.where(r)[0]) if r.any() else np.nan for r in m])
    lo,hi=row(min),row(max);ok=~np.isnan(lo);yy=np.arange(1024);lo=nd.gaussian_filter1d(np.interp(yy,yy[ok],lo[ok]),12);hi=nd.gaussian_filter1d(np.interp(yy,yy[ok],hi[ok]),12)
    u=(X-((lo+hi)/2)[:,None])/np.maximum(((hi-lo)/2)[:,None],20)
    t=(Y-ys.min()+18*(u**2)*-1+8*u)/42;fr=t%1
    sh=(1.08-.3*np.clip(np.abs(u+.15),0,1.2)**2.2)*(1.05-.22*(Y-ys.min())/(ys.max()-ys.min()))
    sh*=.9+.16*np.sin(np.pi*np.clip(fr,0,1))**.6;sh*=1-.5*np.exp(-((np.minimum(fr,1-fr))/.055)**2)
    sv(mix(np.array(i).astype(float),sh[...,None]*np.array(c),np.array(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.GaussianBlur(2.5)))/255.),k)
# Limonstre : queue et marque
i=op('peints/v_MR_d.png');a=cutA(i);q=np.array(i).astype(float);b=fond(i,a)
R=[(205,448,44),(170,458,38),(135,450,31),(103,428,21),(78,398,11),(58,362,2)];xs=np.linspace(0,1,80);R=np.array(R)*F
c=np.stack([np.interp(xs,np.linspace(0,1,len(R)),nd.gaussian_filter1d(R[:,j],.4)) for j in range(3)],1);keep=Image.new('L',(1024,1024));d=ImageDraw.Draw(keep)
for x,y,r in c:d.ellipse([x-r,y-r,x+r,y+r],fill=255)
keep=np.array(keep.filter(ImageFilter.GaussianBlur(1.5)))/255.;zone=np.array(poly([(20,340),(150,340),(190,395),(190,520),(20,520)],F,0))>0
q=np.where(zone[...,None],mix(b,q,keep*np.clip(a*1.5,0,1)),q)
m=np.exp(-(((X-523)**2+(Y-458)**2)/17**2)**2);q=mix(q,np.roll(q,-34,1),m);sv(q,'MR')
# deuxième aile : source, polygone, attache proche, attache lointaine, angle, taille
W={'R':('choix/17',[(30,85),(260,90),(285,92),(300,140),(368,300),(340,328),(200,312),(150,302),(50,215)],(358,312),(418,300),-48,.92),
'SR':('choix/11',[(25,75),(290,130),(310,180),(378,312),(345,337),(150,335),(70,280)],(365,320),(440,300),-44,.92),
'GL':('choix/n1',[(20,25),(290,120),(310,200),(388,330),(340,385),(240,370),(150,310),(20,165)],(375,340),(420,320),-42,.9),
'RL':('choix/7',[(5,130),(290,165),(300,240),(352,335),(320,350),(225,395),(140,385),(60,340),(5,150)],(350,345),(425,320),-42,.95),
'GN':('choix/11',[(30,110),(230,118),(292,120),(300,240),(352,300),(332,360),(160,375),(30,378)],(345,315),(420,300),-50,1.)}
for k,(p,l,p0,p1,ang,z) in W.items():
    i=Image.fromarray(np.pad(np.array(op(f'{p}/v_{k}_d.png')),((200,0),(100,100),(0,0)),'edge')).resize((1024,1024),Image.LANCZOS);r=1024/1224;tr=lambda e:((e[0]*G+100)*r/G,(e[1]*G+200)*r/G);l=[tr(e) for e in l];p0=tr(p0);p1=tr(p1);a=cutA(i);b=fond(i,a);q=np.array(i).astype(float)
    bord=nd.gaussian_filter(np.abs(q-b).sum(2),1);a=np.maximum(a,np.clip((bord-30)/25,0,1)*(Y<520))
    w=i.convert('RGBA');w.putalpha(Image.fromarray((a*np.array(poly(l,G,1.5))).astype('uint8')))
    o=Image.new('RGBA',(3072,3072));o.paste(w,(int(1536-p0[0]*G),int(1536-p0[1]*G)));o=o.rotate(ang,resample=Image.BICUBIC);o=o.resize((int(3072*z),)*2,Image.LANCZOS)
    L=Image.new('RGBA',(1024,1024));L.paste(o,(int(p1[0]*G-o.width/2),int(p1[1]*G-o.width/2)));L=np.array(L).astype(float)
    sv(mix(mix(b,L[...,:3]*.84,L[...,3]/255),q,a),k)
# Braisillon : cornes droites
i=op('peints/v_B_d.png');a=cutA(i);b=fond(i,a);q=np.array(i).astype(float)
z=np.array(poly([(312,75),(372,78),(398,108),(406,122),(392,140),(385,158),(372,172),(335,172),(312,140)],F,1.5))/255.
z2=np.array(poly([(440,90),(470,92),(480,120),(470,150),(452,128),(437,118)],F,1.5))/255.
q=mix(mix(q,b,z),b,z2)
n=op('peints2/v_B_d.png');h=n.convert('RGBA');g=np.array(n).astype(float);dark=np.clip((150-g.mean(2))/40,0,1)*(np.array(poly([(392,70),(408,72),(428,110),(452,170),(432,178),(412,160),(396,120)],F,1))/255.)
h.putalpha(Image.fromarray((dark*255).astype('uint8')))
def col(at,ang,z,q):
    o=Image.new('RGBA',(2048,2048));o.paste(h,(int(1024-440*F),int(1024-170*F)));o=o.rotate(ang,resample=Image.BICUBIC).resize((int(2048*z),)*2,Image.LANCZOS)
    L=Image.new('RGBA',(1024,1024));L.paste(o,(int(at[0]*F-o.width/2),int(at[1]*F-o.width/2)));L=np.array(L).astype(float);return mix(q,L[...,:3],L[...,3]/255)
q=col((447,122),28,.72,q);q=col((402,140),32,.95,q);sv(q,'B')
