import sys;sys.path.insert(0,'/tmp/claude-0/s/004426156657/scratchpad')
from cf import one
import concurrent.futures as F
from PIL import Image
W='/tmp/claude-0/s/004426156657/scratchpad/art/w/';O='/tmp/claude-0/s/004426156657/scratchpad/three/www/img/'
T="Seamless tileable material texture filling the whole image, straight frontal view, flat even lighting, no shadows, no objects, no text, realistic PBR albedo. "
J={'m_stone':"Rough weathered grey granite surface, fine pits, faint lichen stains, no joints, no bricks.",'m_rock':"Dark basalt volcanic rock surface, craggy, charcoal grey with subtle brown.",'m_iron':"Forged dark iron plate, hammered, rust in the scratches.",'m_wood':"Old dark oak wood planks grain, vertical fibres, worn.",'m_bronze':"Aged bronze metal with green verdigris patina.",'m_bone':"Old yellowed bone surface with fine cracks.",'m_scale':"Overlapping dragon egg scales, neutral light grey, glossy.",'m_lava':"Black crust with bright glowing orange lava cracks network.",'m_swirl':"Top view of a glowing violet magical liquid spiral vortex centered, bright pink-violet highlights."}
def g(k):
    r=one(k,T+J[k],12,512,512,W+k+'.png')
    if r[1]=='ok':
        a=Image.open(W+k+'.png').convert('RGB').resize((512,512))
        if k!='m_swirl': # raccord sans couture : fondu croisé des bords
            b=Image.new('RGB',(512,512));b.paste(a,(-256,-256));b.paste(a,(256,-256));b.paste(a,(-256,256));b.paste(a,(256,256))
            m=Image.new('L',(512,512));m.putdata([int(255*min(1,max(0,(min(x,511-x,y,511-y)-20)/90))) for y in range(512) for x in range(512)]);a=Image.composite(a,b,m)
        a.save(O+k+'.webp',quality=80)
    return r
with F.ThreadPoolExecutor(4) as x:
    for r in x.map(g,J):print(*r)
S=Image.new('RGB',(1350,300))
for i,k in enumerate(J):S.paste(Image.open(O+k+'.webp').resize((150,150)),(i*150,0))
S.crop((0,0,1350,150)).save(W+'mt.png')
