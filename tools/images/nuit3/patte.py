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
for l in ([(643,262),(668,262),(668,279),(660,284),(652,283),(644,280)],):
    m=P(l,1.)[...,None];q=q*(1-m)+fd*m
# pattes avant fines, trois griffes : un même pied et une même forme pour les deux
garde=q;q=src.copy();comble([(582,877),(593,877),(593,896),(583,895)]);base=q;q=garde
Y,X=np.mgrid[:1024,:1024].astype(float)
ech=lambda t,sx,sy:np.stack([nd.map_coordinates(t[...,c],[sy,sx],order=1) for c in range(t.shape[2])],-1)
# main : paume, puis trois doigts en éventail (fond, milieu, devant) et l'ergot derrière
pa=P([(560,826),(608,826),(612,845),(621,860),(634,872),(645,882),(645,900),(632,913),(612,915),(598,909),(589,897),(583,884),(573,864),(566,850)],.8)
ta=P([(609,902),(613,891),(622,883),(634,879),(648,883),(657,892),(663,901),(674,925),(656,919),(640,919),(624,921),(614,915)],.8)
er=P([(642,901),(649,896),(660,901),(674,925),(656,919),(642,918)],.6)
def pose(c,m,p0,p1,ang,zx,zy=None,ky=1):   # tourne autour de p0 (source), pose en p1
    zy=zy or zx;t=np.radians(ang);x=X-p1[0];y=(Y-p1[1])/ky;u=(x*np.cos(t)+y*np.sin(t))/zx+p0[0];v=(-x*np.sin(t)+y*np.cos(t))/zy+p0[1]
    return ech(c,u,v),nd.map_coordinates(m,[v,u],order=1)
def sur(q,A,C,m,o=.5):                # pose avec une ombre de contact
    h=np.clip(nd.gaussian_filter(m,4.5)*1.3,0,1)*(1-m)*A;q=q*(1-o*h)[...,None];return q*(1-m[...,None])+C*m[...,None],np.maximum(A,m)
def main(pouce,fond,milieu,devant):   # du plus loin au plus près ; chaque doigt : (attache, angle, longueur, largeur, écrasement)
    q=base.copy();A=np.zeros_like(pa);d=lambda c:pose(base,ta,(622,899),*c)
    q,A=sur(q,A,*d(pouce),o=0);q,A=sur(q,A,*d(fond));q,A=sur(q,A,base,pa,.3);q,A=sur(q,A,*d(milieu));q,A=sur(q,A,*d(devant));return np.dstack([q,A*255])
MAIN_FOND=main(((595,895),30,-.76,.8,.95),((636,893),-24,.94,.88),((628,904),-7,1.02,.86),((601,905),36,1.,1.12,.56))
MAIN_DEVANT=main(((629,873),-30,.73,.77,.95),((632,901),-10,.92,.86),((619,908),8,.96,.86),((595,906),48,1.,1.12,.56))
def patte(q,pied,pts,wr,z,ton,haut,fondu,voile=None):
    # pts : (y, centre, largeur) ; wr : poignet (x,y) ; z : taille du pied
    global Lm
    sx=583+(X-wr[0])/z;sy=838+(Y-wr[1])/z;F=ech(pied,sx,sy);fa=F[...,3]/255*np.clip((Y-(wr[1]-10))/18,0,1)
    pts=np.array(pts,float);li=lambda j:nd.gaussian_filter1d(np.interp(Y[:,0],pts[:,0],pts[:,j]),7)[:,None]
    c,w=li(1),li(2)/2;u=np.clip((X-c)/w,-1.3,1.3)
    T=ech(base,406+u*27,655+(Y-pts[0,0])*.55);T=T/np.maximum(nd.gaussian_filter(T,(14,14,0)),1)
    t=np.clip((Y-pts[0,0])/(wr[1]-pts[0,0]),0,1)[...,None];omb=np.clip(1.08-.52*np.abs(u+.15)**2.2,.42,1.1)[...,None]
    B=T*np.array([66,80,99])*(1-.2*t)*omb
    ba=np.clip((1-np.abs(u))*w/1.6,0,1)*np.clip((Y-haut)/fondu,0,1)*np.clip((wr[1]+14-Y)/20,0,1)
    F=F[...,:3]*np.array([1.3,1.3,1.27]);v=1 if voile is None else voile(Y)[...,None]
    if voile is not None:ba=ba*libre;fa=fa*np.where(Y>770,1,libre)
    sol=wr[1]+72*z;ct=np.clip(nd.gaussian_filter(np.roll(fa,5,0),4)*1.25,0,1)*np.clip((Y-sol+48)/30,0,1)*(1-fa)
    q=q*(1-.62*ct)[...,None]
    q=q*(1-ba[...,None])+B*ton*v*ba[...,None];return q*(1-fa[...,None])+F*ton*v*fa[...,None]
ombre=lambda q,x,y,r:q*(1-.35*np.exp(-(((X-x)/r)**2+((Y-y)/8)**2))*(q[...,0]>70))[...,None]
# patte droite : effacer l'ancienne (sombre, sous le ventre), dessiner la fine derrière le ventre
som=nd.gaussian_filter(src.mean(2),.8)<88
zone=P([(541,758),(563,758),(580,751),(600,738),(620,720),(640,696),(646,684),(665,684),(712,880),(712,934),(541,934)],0)>.5
loin=(np.abs(src-fd).sum(2)>20)|plein if 'plein' in globals() else (np.abs(src-np.array([92,44,46])).sum(2)>30)
vieux=zone&((Y>766)|nd.binary_dilation(som,iterations=2)|(X>645));vieux=nd.binary_dilation(vieux,iterations=2)&((Y>766)|(X>645)|(som|((np.abs(src-np.array([92,44,46])).sum(2)<70))))
m=nd.gaussian_filter(vieux*1.,.8)[...,None];bg=np.array([91,44,46.]);f2=np.where((np.abs(fd-bg).sum(2)<14)[...,None],fd,bg);q=q*(1-m)+f2*m
libre=nd.gaussian_filter(vieux*1.,.7);libre=np.clip(libre*1.3,0,1)
for l,f in (([(512,838),(548,838),(600,905),(600,925),(512,915)],3.),([(528,762),(556,758),(556,815),(528,815)],1.)):
    m=P(l,f)[...,None];q=q*(1-m)+f2*m
q=ombre(q,640,922,70)
q=patte(q,MAIN_FOND,[(684,611,58),(735,614,58),(775,613,53),(805,610,46),(838,604,40),(860,604,40)],(604,836),.9,.8,660,10,lambda y:np.clip(.22+.78*(y-715)/130,.22,1))
q=ombre(q,535,942,72)
q=patte(q,MAIN_DEVANT,[(636,508,80),(664,499,72),(700,500,64),(745,508,63),(775,509,62),(805,501,53),(832,491,48),(860,489,51),(880,489,51)],(485,858),.94,1,626,46)
I=Image.fromarray(np.clip(q,0,255).astype('uint8'));I.save(N+'GN.webp',quality=95)
W=Image.new('RGB',(1700,850));W.paste(I.resize((850,850)),(0,0));W.paste(I.crop((400,560,800,960)).resize((850,850),3),(850,0));W.save(S+'o.png')
