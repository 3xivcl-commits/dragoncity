import sys,json
from rembg import remove,new_session
from PIL import Image
import numpy as np,scipy.ndimage as nd
SP='/tmp/claude-0/s/004426156657/scratchpad/';K=SP+'art/k/';O=SP+'three/kw/img/'
VS=sys.argv[3] if len(sys.argv)>3 else 'dfpqb';s=new_session('isnet-general-use');M={}
for n in sys.argv[2]:
    for v in VS:
        im=Image.open(K+f'v_{n}{v}'+'.png').convert('RGB');a=np.array(remove(im,session=s).getchannel('A')).astype(float)
        A=np.clip((a-90)/130,0,1)*255;R=np.array(im)
        # ombre au sol : gris neutre, dans le bas, à retirer
        hh=nd.binary_fill_holes(A>90)&(A<=140);lb,c=nd.label(hh);sz=np.bincount(lb.ravel());hole=hh&(sz[lb]<900);A=np.where(hole,255,A)
        lb,c=nd.label(A>40);sz=np.bincount(lb.ravel());sz[0]=0;A[(sz[lb]<sz.max()*.004)]=0
        C=np.array(remove(im,session=s).convert('RGBA'))[...,:3];C[hole|(C.max(-1)==0)]=R[hole|(C.max(-1)==0)]
        i=Image.fromarray(C);i.putalpha(Image.fromarray(A.astype('uint8')));b=i.getchannel('A').point(lambda v:255 if v>60 else 0).getbbox();i=i.crop(b);w,h=i.size
        i=i.resize((round(w*.56),round(h*.56)),Image.LANCZOS);i.save(O+f'd_{n}{v}.webp',quality=84);M[n+v]=[round(w/1024,3),round(h/1024,3)]
json.dump(M,open(K+f'm{sys.argv[1]}.json','w'))
