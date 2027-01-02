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

w=(np.abs(src-np.array([92,44,46])).sum(2)<26)*1.;w=nd.binary_erosion(w>0,iterations=3)*1.;k=nd.gaussian_filter(w,12)+1e-6
fd=np.stack([nd.gaussian_filter(src[...,c]*w,12)/k for c in range(3)],-1)
for l in ([(643,262),(668,262),(668,279),(660,284),(652,283),(644,280)],[(524,845),(546,845),(549,902),(524,902)]):
    m=P(l,1.)[...,None];q=q*(1-m)+fd*m
# patte avant proche = la patte droite, même contour, agrandie de Z
garde=q;q=src.copy();comble([(582,877),(593,877),(593,896),(583,895)]);base=q;q=garde
Y,X=np.mgrid[:1024,:1024].astype(float)
plein=nd.binary_opening((np.abs(src-fd).sum(2)>34)|(np.abs(src-np.array([92,44,46])).sum(2)>60),iterations=1)
ys=np.arange(690,862);G=[];D=[]
for y in ys:
    r=plein[y];x=590 if y>=765 else 640
    while r[x]:x+=1
    D.append(x-1);x=590
    while r[x]:x-=1
    G.append(x+1 if y>=765 else np.nan)
G=np.array(G,float);D=np.array(D,float);G[np.isnan(G)]=G[~np.isnan(G)][0]
print([(int(y),int(g),int(d)) for y,g,d in zip(ys[::12],G[::12],D[::12])])
Z=1.1;wx,wy=497,862;tx=lambda x:wx+(x-583)*Z;ty=lambda y:wy+(y-838)*Z
pied=P([(560,826),(608,826),(612,845),(621,860),(634,875),(645,877),(660,875),(675,884),(688,893),(700,916),(674,909),(660,901),(674,925),(655,919),(640,918),(625,921),(608,917),(597,909),(589,897),(583,884),(573,864),(562,868),(559,856),(563,848)],.7)
sx=583+(X-wx)/Z;sy=838+(Y-wy)/Z
ech=lambda sx,sy:np.stack([nd.map_coordinates(base[...,c],[sy,sx],order=1) for c in range(3)],-1)
F=ech(sx,sy)*np.array([1.3,1.3,1.27]);fa=nd.map_coordinates(pied,[sy,sx],order=1)*np.clip((Y-(wy-10))/18,0,1)
yy=np.r_[[618,640,664],ty(ys)];g=np.interp(Y[:,0],yy,np.r_[[484,473,462],tx(G)]);d=np.interp(Y[:,0],yy,np.r_[[556,560,563],tx(D)])
g=nd.gaussian_filter1d(g,4)[:,None];d=nd.gaussian_filter1d(d,4)[:,None];u=np.clip((X-(g+d)/2)/((d-g)/2),-1.3,1.3)
T=ech(405+u*36,655+(Y-620)*.62);T=T/np.maximum(nd.gaussian_filter(T,(14,14,0)),1)
t=np.clip((Y-640)/210,0,1)[...,None];om=(1.08-.52*np.abs(u+.15)**2.2)[...,None]
B=T*np.array([66,80,99])*(1-.2*t)*np.clip(om,.42,1.1)
ba=np.clip((1-np.abs(u))*((d-g)/2)/1.6,0,1)*np.clip((Y-622)/50,0,1)*np.clip((wy+14-Y)/20,0,1)
ba=np.where(np.abs(u)>=1,0,ba)
o=np.exp(-(((X-545)/80)**2+((Y-956)/9)**2));q=q*(1-.35*o*(q[...,0]>70))[...,None]
q=q*(1-ba[...,None])+B*ba[...,None];q=q*(1-fa[...,None])+F*fa[...,None]
z=np.s_[690:930,592:705];dr=nd.binary_erosion(plein,iterations=1)[z]&(fa[z]<.01)&(ba[z]<.01)
print('patte droite inchangée :',np.abs(q-src).max(2)[z][dr].max())
I=Image.fromarray(np.clip(q,0,255).astype('uint8'));I.save(N+'GN.webp',quality=95)
W=Image.new('RGB',(1700,850));W.paste(I.resize((850,850)),(0,0));W.paste(I.crop((300,500,750,950+0)).resize((850,850),3),(850,0));W.save(S+'o.png')
