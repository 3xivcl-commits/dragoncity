import sys,io,base64,json,urllib.request,uuid,time,concurrent.futures as F
SP='/tmp/claude-0/s/004426156657/scratchpad/';sys.path.insert(0,SP)
import cf
from PIL import Image
K=SP+'art/k/'
def edit(ref,prompt,out,seed=5,w=1024,h=1024):
    a=Image.open(ref).convert('RGB').resize((512,512),Image.LANCZOS);b=io.BytesIO();a.save(b,'PNG')
    B=uuid.uuid4().hex;body=b''
    for k,v in dict(prompt=prompt,width=w,height=h,seed=seed).items():body+=f'--{B}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    body+=f'--{B}\r\nContent-Disposition: form-data; name="input_image_0"; filename="a.png"\r\nContent-Type: image/png\r\n\r\n'.encode()+b.getvalue()+f'\r\n--{B}--\r\n'.encode()
    for i in range(3):
        try:
            r=json.load(urllib.request.urlopen(urllib.request.Request(cf.U,body,{'Content-Type':'multipart/form-data; boundary='+B}),timeout=80))
            open(out,'wb').write(base64.b64decode(r['result']['image']));return 'ok'
        except urllib.error.HTTPError as e:er=str(e.code)+e.read().decode()[:200]
        except Exception as e:er=repr(e)[:200]
        time.sleep(2)
    return er
P="The exact same dragon character as in the reference image: same colors, same scales, same horns, same wings, same proportions, same accessories, same art style. Only the camera angle changes: %s Full body, wings spread, centered with margin, hovering in the air with no ground at all, plain flat solid dark burgundy red background, no shadow, no breath cloud, thick opaque wings, no text, one single dragon."
V={'d':"front three-quarter view, body turned toward the right, face and chest visible, neutral even studio lighting without sun rays, slightly deeper colors.",
'f':"seen exactly from the front, facing the viewer, symmetrical, both eyes visible, chest and belly visible, tail hidden behind.",
'p':"strict side profile view, the dragon is walking toward the right edge of the image, only one eye visible, snout pointing right, tail pointing left.",
'q':"rear three-quarter view seen from behind, the dragon walks away from the viewer toward the upper right, we see its back, the back of its head, the back of the wings and its tail in the foreground, face not visible.",
'b':"seen exactly from behind, the dragon walks away from the viewer, we see only its back, the back of its head and horns, the back of both wings, and the tail coming toward the viewer, no face, no belly."}
if __name__=='__main__':
    D=sys.argv[1].split(',');vs=sys.argv[2] if len(sys.argv)>2 else 'fpqb';sd=int(sys.argv[3]) if len(sys.argv)>3 else 5
    J=[(d,v) for d in D for v in vs]
    with F.ThreadPoolExecutor(5) as x:
        for j,r in zip(J,x.map(lambda j:edit(K+f'd_{j[0]}.png',P%V[j[1]],K+f'v_{j[0]}{j[1]}.png',sd),J)):
            if r!='ok':print(j,r)
    import os
    T=Image.new('RGB',(1500,300*len(D)))
    for y,d in enumerate(D):
        for i,f in enumerate([f'v_{d}{v}' for v in 'dfpqb']):
            if os.path.exists(K+f+'.png'):T.paste(Image.open(K+f+'.png').convert('RGB').resize((300,300)),(i*300,y*300))
    T.save(K+'zb.png')
