import sys;sys.path.insert(0,'/tmp/claude-0/s/004426156657/scratchpad')
from cf import one,D
import concurrent.futures as F
from PIL import Image
W=D+'w/'
B="High quality 3D render of a single dark fantasy strategy game building, isometric view from above at 35 degrees, compact hexagonal stone base, realistic weathered materials, warm key light from upper left, crisp details, serious mood. Entire object centered with margin. Plain empty light grey background, no ground, no text. "
b={'coeur':"A volcano-forge heart: ring of tall jagged basalt columns around a huge glowing molten core crystal, lava channels in the stone base, iron bands.",
'creuset':"An alchemical fusion crucible: huge black iron cauldron held by dragon-claw legs, swirling glowing violet liquid, two stone braziers, one with orange fire and one with blue fire.",
'couvoir':"A dragon hatchery: open iron and bone dome cage over a stone nest filled with embers and three large scaly dragon eggs, orange, green and violet.",
'nid':"A dragon lair: rocky cave den with a dark entrance, giant curved rib bones arched over it, two glowing eyes inside the darkness.",
'puits':"A crystal mine well: wooden and iron derrick tower over a stone shaft with big amber glowing crystals growing out of the shaft.",
'coffre':"A squat round stone treasure vault tower with a bronze domed roof, heavy iron door slightly glowing with golden light.",
'perchoir':"A tall round stone watchtower with a flat crenellated perch platform on top, iron spikes, a burning beacon and hanging chains.",
'obelisque':"A tall cracked black obelisk with glowing teal runes, a floating teal crystal above it, small standing stones around."}
S="Dark fantasy matte painting environment, wide cinematic landscape game background, distant horizon in the upper third, large calm empty open water surface filling the lower two thirds, atmospheric fog, realistic, no characters, no buildings in foreground, no text. "
s={'cendre':"Volcanic crater coast at dusk, erupting volcanoes far away, cracked glowing lava lake, falling ash.",
'recif':"Drowned reef in teal rain, broken shipwreck silhouettes and basalt pillars on the horizon, dark sea.",
'foret':"Dead forest swamp, twisted bare trees on the horizon, sickly green mist, still black water.",
'foudre':"Purple thunderstorm plain, lightning strikes, ancient iron masts and cairns on the horizon, dark reflecting flood water.",
'glacier':"Arctic glacier, towering pale ice cliffs and jagged peaks, icy blue water with small floes, snowfall.",
'citadelle':"Ruined colossal ancient citadel skyline at golden dusk, broken towers, golden haze, dark amber water."}
d={'BR':"High quality 3D game character render, dark fantasy dragon, sculpted ZBrush detail, muscular quadruped dragon with broken obsidian armor plates and glowing lava cracks, massive wings raised, roaring, dynamic three-quarter view facing right, full body, plain light grey background, no shadow, no text.",
'MG':"High quality 3D game character render, dark fantasy ice sea dragon, sculpted ZBrush detail, powerful body with ice-floe armor and frozen sail wings raised, two tusks, roaring, dynamic three-quarter view facing right, full body, plain light grey background, no shadow, no text."}
jobs=[('b_'+k,B+t,1024,1024) for k,t in b.items()]+[('s_'+k,S+t,1344,768) for k,t in s.items()]+[('d_'+k,t,1024,1024) for k,t in d.items()]
if __name__=='__main__':
    with F.ThreadPoolExecutor(4) as x:
        for r in x.map(lambda j:one(j[0],j[1],5,j[2],j[3],W+j[0]+'.png'),jobs):
            if r[1]!='ok':print(*r)
    T=Image.new('RGB',(1600,1300))
    for i,j in enumerate(jobs[:8]):T.paste(Image.open(W+j[0]+'.png').convert('RGB').resize((400,400)),(i%4*400,i//4*400))
    for i,j in enumerate(jobs[8:14]):T.paste(Image.open(W+j[0]+'.png').convert('RGB').resize((400,229)),(i%4*400,800+i//4*250))
    for i,j in enumerate(jobs[14:]):T.paste(Image.open(W+j[0]+'.png').convert('RGB').resize((250,250)),(800+i*250,1050))
    T.save(W+'t.png')
