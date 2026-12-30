from PIL import Image,ImageEnhance as E
D='/tmp/claude-0/s/004426156657/scratchpad/art/k/';I={(k,f):Image.open(D+f'J{k}{f}.png').convert('RGBA') for k in range(1,5) for f in range(5)}
B=[i.getchannel('A').point(lambda q:255*(q>30)).getbbox() for i in I.values()];b=(min(x[0] for x in B),min(x[1] for x in B),max(x[2] for x in B),max(x[3] for x in B));c=max(512-b[0],b[2]-512);b=(512-c,b[1],512+c,b[3]);print(b)
T=Image.new('RGB',(1500,1300),'#7fb858')
for (k,f),i in I.items():
    a=i.crop(b);a=a.resize((round(560*a.width/a.height),560),Image.LANCZOS);al=a.getchannel('A');a=E.Color(a.convert('RGB')).enhance(1.12);a.putalpha(al);a.save(D+f'b_coffre{k}{f}.webp',quality=82);q=a.resize((round(a.width*.57),319));T.paste(q,(f*300,(k-1)*325),q)
print(a.size);T.save(D+'z.png')
