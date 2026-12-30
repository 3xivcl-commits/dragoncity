import sys;sys.path.insert(0,'/tmp/claude-0/s/004426156657/scratchpad')
from cf import one
import concurrent.futures as F
from PIL import Image
K='/tmp/claude-0/s/004426156657/scratchpad/art/k/'
Q="Stylized mobile strategy game background art, chunky rounded shapes, smooth hand-painted 3D render, saturated colors. Very wide horizontal panorama seen straight from the front at eye level: a continuous distant shoreline running perfectly horizontal from the left edge to the right edge, at one quarter of the image height from the bottom, flat calm surface below it, a plain smooth cloudless sky above. Everything far away and small. No characters, no buildings, no frame, no text. "
J={'prairie':"Shoreline with a thin sand beach, round pine forest, green hills, snowy blue mountains behind, turquoise water, light blue sky.",'cendre':"Continuous shoreline of rounded dark basalt rocks all along from left edge to right edge, big dark red and brown volcanoes with glowing lava streams right behind filling the middle, some charred round trees, glowing orange lava surface below, plain peach orange sky.",'glacier':"Shoreline of white snow banks and ice cliffs, snowy pine trees, big white and blue mountains behind, icy blue water, pale blue sky.",'foudre':"Shoreline of jagged violet rocks with glowing purple crystals, dark purple pointed mountains behind, dark indigo water, plain dark violet sky."}
def g(k):return one(k,Q+J[k],33,1536,640,K+'h_'+k+'.png')
with F.ThreadPoolExecutor(4) as x:
    for r in x.map(g,sys.argv[1:] or J):print(*r)
T=Image.new('RGB',(1536,1280))
for i,k in enumerate(J):T.paste(Image.open(K+'h_'+k+'.png').convert('RGB').resize((768,320)),(i%2*768,i//2*320))
T.crop((0,0,1536,640)).save(K+'z.png')
