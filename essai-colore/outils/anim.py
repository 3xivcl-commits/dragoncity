import sys;SP='/tmp/claude-0/s/004426156657/scratchpad/';sys.path.insert(0,SP)
from dirs import edit,K
from k import B as BP
from cf import one
import concurrent.futures as F,os
from PIL import Image
N="Real dragon nest, wide low circular ring nest with a deep empty hollow in the middle, clearly built by a dragon, no eggs, no dragon, no house, no roof. "
NIDS={'B':"The ring is made of black volcanic rocks and charred logs with glowing orange lava cracks, embers and warm glowing ash in the hollow, a few big claws marks.",
'M':"The ring is made of pink and orange coral branches, blue shells and seaweed around a shallow turquoise water pool in the hollow, a few pearls.",
'S':"The ring is made of woven thick branches, roots, big green leaves and moss with small flowers, soft leaf bed in the hollow.",
'O':"The ring is made of dark blue rocks, copper spikes and black twisted branches with small yellow electric sparks, crackling yellow glow in the hollow.",
'G':"The ring is made of big pale blue ice crystals and snow blocks, soft white fur and snow bed in the hollow.",
'R':"The ring is made of massive brown boulders, big bones and amber gems, sand and gravel bed in the hollow."}
A={'u':"The dragon is now flying in the air: both wings fully raised high above its back at the top of the wing beat, legs tucked and hanging, tail stretched.",
'm':"The dragon is now flying in the air: both wings stretched wide horizontally at mid wing beat, legs tucked and hanging, tail stretched.",
'l':"The dragon is now flying in the air: both wings pushed fully down below its body at the bottom of the wing beat, wing tips pointing to the ground, legs tucked and hanging, tail stretched.",
'x':"The dragon is now walking: left leg far forward and right leg far back in a big stride, right arm forward, wings folded closed against its back.",
'y':"The dragon is now walking: right leg far forward and left leg far back in a big stride, left arm forward, wings folded closed against its back."}
P="The exact same dragon character as in the reference image, seen from the exact same camera angle and facing the exact same direction, same colors, same size, same art style, only the pose changes. %s Full body, centered with margin, plain flat empty %s background, no ground, no shadow, no text, one single dragon."
if __name__=='__main__':
    J=[]
    if sys.argv[1]=='nids':J=[('n',k) for k in (sys.argv[2] if len(sys.argv)>2 else NIDS)]
    else:J=[('a',d,v,a) for d in sys.argv[1] for v in sys.argv[2] for a in sys.argv[3]]
    sd=int(sys.argv[4]) if len(sys.argv)>4 else 5
    def go(j):
        if j[0]=='n':return one('n'+j[1],BP+N+NIDS[j[1]],sd,1024,1024,K+f'n_{j[1]}.png')[1]
        _,d,v,a=j;return edit(K+f'v_{d}{v}.png',P%(A[a],'dark burgundy red' if d=='G' else 'light grey'),K+f'a_{d}{v}{a}.png',sd,512,512)
    with F.ThreadPoolExecutor(6) as x:
        for j,r in zip(J,x.map(go,J)):
            if r!='ok':print(j,r)
