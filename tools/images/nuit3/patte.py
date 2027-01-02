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
w=(np.abs(src-np.array([92,44,46])).sum(2)<26)*1.;w=nd.binary_erosion(w>0,iterations=3)*1.;k=nd.gaussian_filter(w,12)+1e-6
fd=np.stack([nd.gaussian_filter(src[...,c]*w,12)/k for c in range(3)],-1)
for l in ([(546,838),(560,838),(568,864),(582,884),(586,904),(570,904),(546,880)],[(643,262),(668,262),(668,279),(660,284),(652,283),(644,280)],[(524,845),(546,845),(549,902),(524,902)]):
    m=P(l,1.)[...,None];q=q*(1-m)+fd*m
# patte avant proche : pied et forme de l'autre patte avant, peau de la cuisse
base=q.copy();Y,X=np.mgrid[:1024,:1024].astype(float)
pied=P([(558,832),(608,832),(612,845),(621,860),(634,875),(645,877),(660,875),(675,884),(688,893),(700,916),(674,909),(660,901),(674,925),(655,919),(640,918),(625,921),(608,917),(597,909),(589,897),(583,884),(574,868),(566,852)],.7)
z=1.12;wx,wy=498,858                                # poignet à l'arrivée ; source (583,838)
sx=583+(X-wx)/z;sy=838+(Y-wy)/z
ech=lambda sx,sy:np.stack([nd.map_coordinates(base[...,c],[sy,sx],order=1) for c in range(3)],-1)
F=ech(sx,sy)*np.array([1.3,1.3,1.27]);fa=nd.map_coordinates(pied,[sy,sx],order=1)*np.clip((Y-(wy-6))/16,0,1)
# avant-bras : bords gauche et droit
yy=[676,700,735,770,800,830,858,880];g=np.interp(Y[:,0],yy,[460,463,463,464,466,470,471,474]);d=np.interp(Y[:,0],yy,[527,535,545,548,542,531,526,528])
g=nd.gaussian_filter1d(g,9)[:,None];d=nd.gaussian_filter1d(d,9)[:,None];u=np.clip((X-(g+d)/2)/((d-g)/2),-1.3,1.3)
T=ech(408+u*34,672+(Y-690)*.62);T=T/np.maximum(nd.gaussian_filter(T,(14,14,0)),1)
t=np.clip((Y-690)/170,0,1)[...,None];om=(1.06-.5*np.abs(u+.12)**2.4)[...,None]
B=T*np.array([66,80,99])*(1-.2*t)*np.clip(om,.45,1.1)
ba=np.clip((1-np.abs(u))*((d-g)/2)/1.6,0,1)*np.clip((Y-690)/45,0,1)*np.clip((wy+16-Y)/18,0,1)
o=np.exp(-(((X-545)/80)**2+((Y-953)/9)**2));q*=(1-.35*o*(q[...,0]>70))[...,None]
q=q*(1-ba[...,None])+B*ba[...,None];q=q*(1-fa[...,None])+F*fa[...,None]
I=Image.fromarray(np.clip(q,0,255).astype('uint8'));I.save(N+'GN.webp',quality=95)
W=Image.new('RGB',(1700,850));W.paste(I.resize((850,850)),(0,0));W.paste(I.crop((300,500,750,950+0)).resize((850,850),3),(850,0));W.save(S+'o.png')
