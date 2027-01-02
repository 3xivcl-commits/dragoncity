# Semi-serpents : remplace l'anneau fermé par une vraie queue en volume (départ du corps, tour devant, pointe visible)
# python3 serpents.py SORTIE ; lit src/M0 L0 MN0, réutilise les écailles peintes de chaque dragon
import os,sys
import numpy as np,scipy.ndimage as nd
from scipy.interpolate import PchipInterpolator,CubicSpline
from PIL import Image,ImageDraw,ImageFilter
I=os.path.dirname(os.path.abspath(__file__));O=sys.argv[1];os.makedirs(O,exist_ok=True)
Z=2;T=np.arcsin(.42);Y,X=np.mgrid[:1024,:1024].astype(float)
def poly(l,b=1.2):
    m=Image.new('L',(1024,1024));ImageDraw.Draw(m).polygon(l,fill=255);return np.array(m.filter(ImageFilter.GaussianBlur(b)))/255.
mix=lambda a,b,m:a*(1-m[...,None])+b*m[...,None]
# haut,bas : bords de l'ancien anneau (devant) ; torse : ce qu'on garde ; efface : zone repeinte ; chemin : (x, profondeur, hauteur, rayon)
D={
'M':dict(haut=[(280,768),(350,795),(400,805),(500,813),(600,810),(700,794),(740,778)],bas=[(280,906),(350,918),(400,924),(500,929),(600,927),(700,917),(740,907)],
 torse=[(468,530),(476,560),(472,620),(470,660),(462,700),(446,745),(425,790),(415,830),(610,830),(622,790),(641,740),(649,690),(651,620),(640,560),(618,530)],
 garde=[(130,495),(190,500),(226,540),(246,575),(255,602),(256,628),(250,652),(240,668),(226,674),(212,668),(200,650),(188,625),(165,590)],mains=[],
 efface=[(100,480),(300,480),(330,625),(480,625),(470,690),(640,690),(652,640),(1024,640),(1024,1024),(0,1024),(0,520)],
 centre=(535,772),chemin=[(0,10,0,98),(110,60,0,92),(220,35,0,86),(272,-70,0,80),(190,-180,0,74),(10,-225,0,67),(-170,-205,0,59),(-300,-110,0,49),(-335,20,4,37),(-306,100,50,29),(-300,110,92,23)]),
'L':dict(haut=[(330,780),(400,801),(500,809),(600,802),(660,784)],bas=[(330,867),(400,881),(500,887),(600,881),(660,866)],
 torse=[(430,585),(426,600),(414,645),(409,690),(412,735),(424,775),(445,815),(450,830),(552,830),(552,790),(553,735),(556,700),(555,640),(566,585)],garde=None,mains=[[(345,580),(415,600),(409,640),(417,682),(401,690),(400,723),(391,717),(372,702),(355,680)],[(590,540),(640,560),(675,650),(668,712),(640,712),(618,650)]],
 efface=[(0,640),(250,660),(345,690),(430,690),(430,660),(560,660),(620,700),(1000,700),(1024,1000),(0,1000)],
 centre=(500,772),cle=(70,45),chemin=[(0,10,0,54),(90,50,0,57),(165,25,0,60),(200,-50,0,59),(140,-130,0,56),(0,-165,0,51),(-140,-150,0,45),(-240,-80,0,36),(-285,30,0,26),(-340,100,8,15),(-400,85,45,7),(-425,50,85,2)]),
'MN':dict(haut=[(270,784),(350,801),(450,807),(550,807),(650,797),(690,784)],bas=[(270,870),(350,884),(450,891),(550,891),(650,882),(690,871)],
 torse=[(452,540),(446,560),(440,610),(415,650),(404,690),(402,730),(410,765),(425,800),(545,800),(546,740),(555,690),(570,620),(580,540)],garde=None,mains=[[(590,520),(640,560),(690,650),(685,700),(645,695),(630,640),(590,590)]],
 efface=[(100,705),(405,705),(470,660),(540,660),(561,672),(566,700),(1024,680),(1024,1024),(0,1024),(0,680)],
 centre=(485,735),cle=(150,110),chemin=[(0,10,0,60),(100,50,0,62),(180,25,0,64),(218,-55,0,63),(150,-140,0,59),(0,-180,0,54),(-150,-160,0,47),(-255,-85,0,38),(-295,30,0,28),(-235,120,6,18),(-290,190,20,9),(-345,175,50,2)]),
}
def faire(k):
    d=D[k]
    im=np.array(Image.open(f'{I}/src/{k}0.webp').convert('RGB').resize((1024,1024))).astype(float)
    ef=poly(d['efface'],2);ga=poly(d['garde'],1) if d['garde'] else 0*X;to=poly(d['torse'],1.1)
    # fond : dégradé doux pris sur les bords de l'image
    b=(np.minimum(np.minimum(X,1023-X),np.minimum(Y,1023-Y))<24)&((Y<330)|(Y>600));F=np.stack([0*X+1,X,Y,X*Y,X*X,Y*Y,X*X*Y,Y*Y*X],-1)/np.array([1,1e3,1e3,1e6,1e6,1e6,1e9,1e9])
    bg=np.stack([F@np.linalg.lstsq(F[b],im[b][:,c],rcond=None)[0] for c in range(3)],-1)
    rng=np.random.default_rng(3);bg+=rng.normal(0,.8,bg.shape[:2])[...,None]
    cle=nd.gaussian_filter(np.clip((np.abs(im-bg).sum(2)-d.get('cle',(38,30))[0])/d.get('cle',(38,30))[1],0,1),.6);ma=np.max([0*X]+[poly(q,1)*cle for q in d['mains']],0)
    # écailles dépliées : u le long (en rayons), v en travers
    h=np.array(d['haut'],float);bb=np.array(d['bas'],float);x0,x1=h[0,0],h[-1,0];R=np.median((bb[:,1]-h[:,1])/2);H=PchipInterpolator(*h.T);B=PchipInterpolator(*bb.T);Lt=(x1-x0)/R
    def tex(u,v):
        u=np.abs((u+Lt)%(2*Lt)-Lt);x=x0+u*R;t=H(x);b_=B(x);y=t+(b_-t)*(np.clip(v,-.9,.8)+1)/2
        return np.stack([nd.map_coordinates(im[...,c],[y,x],order=1) for c in range(3)],-1)
    P=np.array(d['chemin'],float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P[:,:3],axis=0),axis=1))];s=np.linspace(0,t[-1],3600)
    C=CubicSpline(t,P[:,:3])(s);r=np.maximum(PchipInterpolator(t,P[:,3])(s),.4);z=np.maximum(C[:,2],0)+r;C=np.c_[C[:,0],C[:,1],z]
    V=np.gradient(C,s,axis=0);V/=np.linalg.norm(V,axis=1)[:,None];N=np.cross(V,[0,0,1]);N/=np.linalg.norm(N,axis=1)[:,None];U=np.cross(N,V)
    u=np.r_[0,np.cumsum(np.diff(s)/np.maximum((r[1:]+r[:-1])/2,7))];u+=Lt/2-u[np.argmin(C[:,1])]
    th=np.linspace(-np.pi,np.pi,1500,endpoint=False);c_,s_=np.cos(th),np.sin(th)   # 0 = dessus
    n=U[:,None]*c_[None,:,None]+N[:,None]*s_[None,:,None];p=C[:,None]+n*r[:,None,None]
    vue=np.array([0,-np.cos(T),np.sin(T)]);f=(n@vue)>0
    sx=d['centre'][0]+p[...,0];sy=d['centre'][1]-p[...,2]*np.cos(T)-p[...,1]*np.sin(T);dep=p[...,1]*np.cos(T)-p[...,2]*np.sin(T)
    al=np.abs(th)[None]*np.ones_like(sx);v=-np.cos(np.minimum(al+T,np.pi))
    ix=np.round(sx[f]*Z).astype(int);iy=np.round(sy[f]*Z).astype(int);ok=(ix>=0)&(ix<1024*Z)&(iy>=0)&(iy<1024*Z);ix,iy=ix[ok],iy[ok];dd=dep[f][ok]
    o=np.argsort(-dd);W=1024*Z;idx=iy[o]*W+ix[o];g=lambda a:(lambda q:(q.__setitem__(idx,a[f][ok][o]),q.reshape(W,W))[1])(np.full(W*W,np.nan))
    gu=g(u[:,None]*np.ones_like(sx));gv=g(v);gy=g(p[...,1]);gx=g(n[...,0]);gz=g(p[...,2]);gr=g(r[:,None]*np.ones_like(sx));gn=g((n@vue))
    m=~np.isnan(gu);m2=nd.binary_closing(m,iterations=2);iz=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);fl=lambda a:a[iz[0],iz[1]]
    gu,gv,gy,gx,gz,gr,gn=map(fl,(gu,gv,gy,gx,gz,gr,gn));col=tex(gu,gv)
    tor=np.array(Image.fromarray((to*255).astype('uint8')).resize((W,W)))/255.
    li=(1-.16*gx)*(.72+.28*np.clip(gn*2.2,0,1))*(1-.3*np.exp(-(gz/22)**2))           # lumière à gauche, bords et dessous plus sombres
    pr=np.exp(-((np.hypot(gx*0+np.arange(W)[None]/Z-d['centre'][0],(gy)*1.)/(d.get('rt',P[:5,3].max())*1.9))**2)**2);li*=1-.45*pr*(gy>-d.get('rt',P[:5,3].max()))
    col*=li[...,None]
    dv=lambda a,m:nd.zoom(a,(1/Z,1/Z)+(1,)*(a.ndim-2),order=1) if 0 else a.reshape(1024,Z,1024,Z,-1).mean((1,3)).squeeze()
    A=dv(m2*1.,0);co=dv(col*m2[...,None],0)/np.maximum(A,1e-3)[...,None];dev=dv(((gy<-d.get('rt',P[:5,3].max())*.75)&m2)*1.,0)
    # ombre au sol
    e=np.zeros((1024,1024));q=Image.new('L',(1024,1024));dr=ImageDraw.Draw(q)
    for j in range(0,len(s),12):
        a,bq=d['centre'][0]+C[j,0],d['centre'][1]-C[j,1]*np.sin(T);w=r[j]*.95/(1+max(C[j,2]-r[j],0)/25);dr.ellipse([a-w-5,bq-w*.45-1,a+w-5,bq+w*.45+5],fill=255)
    q=np.array(q)/255.;om=1-(1-.42*nd.gaussian_filter(q,5))*(1-.3*nd.gaussian_filter(q,26))
    res=mix(im,bg,ef*(1-ga)*(1-ma));zo=np.maximum(ef,nd.gaussian_filter(ef,8))*(1-ga)*(1-to)*(1-ma);res=res*(1-om*zo)[...,None]
    res=mix(res,co,A*(1-dev));gb=np.clip(nd.gaussian_filter(ga*cle,5)*1.7-.7,0,1);bas=np.clip((Y-640)/30,0,1);res=mix(res,im*(.72+.28*gb)[...,None],ga*cle*(1-bas));res=mix(res,im,ma)
    ht=im*(1-.35*np.clip((Y-d['centre'][1]+40)/60,0,1))[...,None]
    res=mix(res,ht,to);res=mix(res,res*.55,nd.gaussian_filter(dev,7)*to*(1-dev));res=mix(res,co,dev)
    Image.fromarray(np.clip(res,0,255).astype('uint8')).save(f'{O}/{k}.png')
if __name__=='__main__':
    from multiprocessing import Pool
    with Pool(3) as p:p.map(faire,D)
    # Irisaile : le trou au milieu du corps est refermé avec ses propres écailles (fondu par équation de Poisson)
    from scipy.sparse import coo_matrix;from scipy.sparse.linalg import splu
    im=np.array(Image.open(f'{I}/src/ML0.webp').convert('RGB')).astype(float)
    q=[(a/4+330,b/4+330) for a,b in [(480,270),(620,270),(760,330),(900,385),(1030,410),(1075,520),(1050,620),(960,640),(860,650),(680,620),(580,540),(500,420)]]
    m=poly(q,0)>.5;sr=np.roll(im,(-56,24),(0,1));n=m.sum();num=-np.ones(m.shape,int);num[m]=np.arange(n);yy,xx=np.where(m);b=np.zeros((n,3));li,co=[np.arange(n)],[np.arange(n)];va=[np.full(n,4.)]
    for dy,dx in((0,1),(1,0),(0,-1),(-1,0)):
        j=num[yy+dy,xx+dx];k=j>=0;li.append(np.where(k)[0]);co.append(j[k]);va.append(-np.ones(k.sum()));b+=sr[yy,xx]-sr[yy+dy,xx+dx];b[~k]+=im[yy+dy,xx+dx][~k]
    im[m]=splu(coo_matrix((np.concatenate(va),(np.concatenate(li),np.concatenate(co)))).tocsc()).solve(b)
    Image.fromarray(np.clip(im,0,255).astype('uint8')).save(f'{O}/ML.png')
