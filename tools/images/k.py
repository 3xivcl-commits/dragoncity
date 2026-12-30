import sys;sys.path.insert(0,'/tmp/claude-0/s/004426156657/scratchpad')
from cf import one
import concurrent.futures as F
from PIL import Image
K='/tmp/claude-0/s/004426156657/scratchpad/art/k/'
Q="Stylized mobile strategy game art, chunky exaggerated proportions, thick rounded shapes, smooth hand-painted 3D render, bright saturated colors, soft warm sunlight from upper left, clean readable silhouette, polished casual game quality, original design. "
B=Q+"One single building, isometric view from above, centered with margin, plain empty light grey background, no ground, no text. "
D=Q+"One single full body dragon character, chunky heroic proportions, big head and claws, expressive fierce confident face, wings spread, three-quarter view facing right, centered with margin, plain empty light grey background, no shadow, no text. "
S=Q+"Wide landscape background seen from high above, calm open water filling the lower two thirds, horizon in the upper quarter, no characters, no buildings, no text. "
J={'b_coeur':(B,"Volcano forge fortress: a small round volcano wrapped in thick golden-trimmed stone walls with four chunky horn-shaped towers, a big glowing orange crystal heart in the crater."),
'b_creuset':(B,"Alchemy cauldron: huge round purple-black pot with golden rim on chunky dragon feet, bubbling bright magenta potion, stone hexagonal platform, small colored flasks."),
'b_couvoir':(B,"Dragon hatchery: giant straw and wooden-log nest with three big spotted eggs, orange, green and blue, under a red tent canopy held by curved horns."),
'b_nid':(B,"Dragon house: rounded cave hut of big smooth rocks with a blue scale-shingled roof shaped like a dragon back with spikes, round dark doorway, wooden beams."),
'b_puits':(B,"Crystal mine: small wooden mine lift with a big wheel, a cart full of glowing yellow gems, big yellow crystals coming out of the rock."),
'b_coffre':(B,"Treasure vault: squat fat round stone vault with golden bands and a giant golden dome lid slightly open, overflowing with shiny gems."),
'b_perchoir':(B,"Dragon watchtower: thick round stone tower with wide wooden platform on top, chunky red banners, big spikes and a large golden perch ring, empty platform."),
'b_obelisque':(B,"Magic obelisk: chunky blue stone monolith with glowing cyan runes and a floating cyan crystal on top, golden base."),
'd_B':(D,"Lava dragon standing on four legs like a big cat, deep crimson and charcoal black scales, glowing yellow lava cracks along the neck and shoulders, thick black ram horns curled around the head, short smoking ember crest, black belly plates, tail ending in a black rock mace."),
'd_M':(D,"Water dragon: turquoise sea dragon, big fin ears, thick solid opaque dark navy blue leathery wings, coral horns, orange coral belly plates, splashing fish tail."),
'd_S':(D,"Forest dragon: green mossy dragon, wings made of giant leaves, wooden antlers with small flowers, bark armor."),
'd_O':(D,"Thunder wyvern with long curved neck and two legs, midnight blue feathers and copper armor plates, huge feathered wings with bright electric yellow tips, long whiskers, crackling round copper rings on the tail, white glowing eyes."),
'd_G':(D,"Ice dragon: pale blue and white furry dragon, crystal ice spikes on the back, icy wings, frosty breath."),
'd_R':(D,"Rock dragon: massive brown-grey stone golem dragon, boulder shoulders, amber gems embedded, tiny thick wings, heavy jaw."),
's_prairie':(S,"Sunny turquoise lake surrounded by green rolling hills, pine forests and snowy mountains."),
's_cendre':(S,"Orange lava lake surrounded by dark red volcanoes and warm sunset sky."),
's_glacier':(S,"Icy blue lake with floating ice, snowy mountains, pine trees covered with snow, bright sky."),
's_foudre':(S,"Purple night lake with stylized lightning storm clouds and strange violet cliffs."),
't_herbe':("","Seamless tileable game texture of stylized hand-painted short green grass, straight top-down view, soft bright green tones, small clumps, very low contrast, no objects, no text."),
't_terre':("","Seamless tileable stylized hand-painted texture of a brown earth and rock cliff, chunky rounded stones, front view, no text."),
'p_pin':(Q+"One single object, isometric view, centered with margin, plain empty light grey background, no ground, no text. ","A chunky rounded pine tree, bright green."),
'p_roc':(Q+"One single object, isometric view, centered with margin, plain empty light grey background, no ground, no text. ","A cluster of chunky smooth grey rocks with small grass tufts.")}
if __name__=='__main__':
    with F.ThreadPoolExecutor(4) as x:
        for r in x.map(lambda k:one(k,J[k][0]+J[k][1],6,*((1344,768) if k[0]=='s' else (512,512) if k[0]=='t' else (1024,1024)),K+k+'.png'),sys.argv[1:] or J):
            if r[1]!='ok':print(*r)
    T=Image.new('RGB',(1500,1000))
    for i,k in enumerate(J):
        a=Image.open(K+k+'.png').convert('RGB');a.thumbnail((250,250));T.paste(a,(i%6*250,i//6*250))
    T.save(K+'t.png')
