import sys;from PIL import Image,ImageDraw
S=sys.argv[2]+'/';a=sys.argv[3:];c=3;z=660;W=Image.new('RGB',(c*z,-(-len(a)//c)*z));d=ImageDraw.Draw(W)
for i,x in enumerate(a):
    k,f=x.split(':');W.paste(Image.open(S+f'{f}/v_{k}_d.png').convert('RGB').resize((z,z)),(i%c*z,i//c*z));d.text((i%c*z+8,i//c*z+8),x,fill='red')
W.save(sys.argv[1])
