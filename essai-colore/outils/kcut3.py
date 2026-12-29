from rembg import remove,new_session
from PIL import Image,ImageOps,ImageFilter
import sys,glob,os,numpy as np,scipy.ndimage as nd
K='/tmp/claude-0/s/004426156657/scratchpad/art/k/';O='/tmp/claude-0/s/004426156657/scratchpad/three/kw/img/'
s=new_session('isnet-general-use')
for f in sorted([K+x+'.png' for x in sys.argv[1:]]):
    k=os.path.basename(f)[:-4];a=remove(Image.open(f).convert('RGB'),session=s)
    A=np.array(a.getchannel('A')).astype(float);A=np.clip((A-90)/130,0,1)*255;
    R=np.array(Image.open(f).convert('RGB')).astype(float);H,Wd=A.shape;yy,xx=np.mgrid[-1:1:H*1j,-1:1:Wd*1j]
    out=~nd.binary_dilation(A>20,iterations=12);F=np.stack([np.ones_like(xx),xx,yy,xx*yy,xx**2,yy**2,xx**3,yy**3],-1);bg=np.stack([F@np.linalg.lstsq(F[out][::7],R[...,c][out][::7],rcond=None)[0] for c in range(3)],-1)
    d=np.abs(R-bg).max(-1);solid=A>140;pad=np.pad(solid,60);reg=nd.binary_fill_holes(nd.binary_closing(pad,nd.generate_binary_structure(2,1),iterations=34))[60:-60,60:-60];core=nd.binary_erosion(reg,iterations=5)
    hole=core&~solid&(d>16);hole=nd.binary_opening(hole,iterations=2);hole=nd.binary_closing(hole|solid,iterations=5)&core;low=core.copy();ys=np.where(solid.any(1))[0];cut={'b_puits':.6,'b_creuset':.5,'b_coeur':.35,'b_perchoir':.5}.get(k,2);low[:int(ys[0]+(ys[-1]-ys[0])*cut)]=False;hole|=low;hh=nd.binary_fill_holes(A>90)&(A<=140);lb,n=nd.label(hh);sz=np.bincount(lb.ravel());hole=hh&(sz[lb]<900);A=np.where(hole,255,A);
    C=np.array(a.convert('RGBA'))[...,:3];w=nd.binary_dilation(hole,iterations=2)|(C.max(-1)==0);C[w]=R[w].astype('uint8');a=Image.fromarray(C);a.putalpha(Image.fromarray(A.astype('uint8')))
    a=a.crop(a.getchannel('A').point(lambda v:255 if v>60 else 0).getbbox());a.thumbnail((560,560));a.save(O+k+'.webp',quality=86);print(k,a.size,end=' ')
for f in glob.glob(K+'s_*.png'):Image.open(f).convert('RGB').save(O+os.path.basename(f)[:-4]+'.webp',quality=84)
fs=sorted(glob.glob(O+'[bdp]_*.webp'));T=Image.new('RGB',(1600,400),'#6fae4e')
for i,f in enumerate(fs):
    a=Image.open(f);a.thumbnail((190,190));T.paste(a,(i%8*200+5,i//8*200+5),a)
T.save(K+'c.png')
