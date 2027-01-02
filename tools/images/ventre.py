import numpy as np,scipy.ndimage as nd
from PIL import Image,ImageDraw,ImageFilter
SP='/tmp/claude-0/s/004426156657/scratchpad/'
B=Image.open(SP+'peints/v_B_d.png').convert('RGB');a=np.array(B).astype(float)
p=Image.new('L',B.size);ImageDraw.Draw(p).polygon([(600,425),(690,425),(725,500),(735,590),(700,690),(600,770),(530,755),(545,600),(560,480)],fill=255)
mx,mn=a.max(2),a.min(2);m=(np.array(p)>0)&((mx-mn)/(mx+1)<.24)&(mx<125)
m=nd.binary_opening(m,iterations=3);l,n=nd.label(m);m=l==1+np.argmax(nd.sum(m,l,range(1,n+1)));m=nd.binary_fill_holes(nd.binary_closing(m,iterations=14))
ys,xs=np.where(m);bb=(xs.min(),ys.min(),xs.max()+1,ys.max()+1);print(bb)
L=a.mean(2)[bb[1]:bb[3],bb[0]:bb[2]];M=m[bb[1]:bb[3],bb[0]:bb[2]];L=L/np.median(L[M])
# espèce : boîte du torse (sur 400), teinte
Z={'BS':((187,142,266,292),(196,160,118)),'BG':((180,138,258,290),(214,218,216)),'MO':((212,145,270,282),(140,212,205)),'MR':((183,142,272,302),(172,212,222)),'SG':((186,142,262,290),(232,196,200)),'OR':((166,128,262,292),(128,128,134)),'GR':((180,128,264,272),(158,164,170)),'BO':((188,138,264,290),(238,202,104)),'SO':((192,158,266,292),(226,212,160))}
import os;os.makedirs(SP+'mont',exist_ok=True)
for k,(b,c) in Z.items():
    b=[int(v*2.56) for v in b];w,h=b[2]-b[0],b[3]-b[1]
    g=np.clip(L**.62,.35,1.3)[...,None]*np.array(c);t=Image.fromarray(np.clip(g,0,255).astype('uint8')).resize((w,h),Image.LANCZOS);q=Image.fromarray((M*255).astype('uint8')).resize((w,h)).filter(ImageFilter.GaussianBlur(2))
    I=Image.open(SP+f'peints/v_{k}_d.png').convert('RGB').resize((1024,1024));I.paste(t,(b[0],b[1]),q);I.save(SP+f'mont/v_{k}_d.png')
