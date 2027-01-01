"""Peint les 67 dragons, chacun avec sa morphologie (M_ et F_), sans armure ni objet : une vue de face trois quarts, puis quatre autres angles tirés de la première.

  CF_ACCOUNT_ID=... python3 especes.py peindre DOSSIER [ESPECES] [VUES séparées par des virgules] [GRAINE]   reprend où il s'est arrêté, s'arrête au quota
  CF_ACCOUNT_ID=... python3 especes.py retoucher SOURCE DOSSIER ESPECES [GRAINE] [DOSSIER DES TÊTES]   repart d'un ancien dessin sans le torse humain
  python-avec-rembg especes.py decouper DOSSIER [ESPECES]     découpe, écrit img/d_*.webp et js/vues.js (espèces complètes seulement)
  python3 especes.py planche DOSSIER                          planche de contrôle DOSSIER/planche_*.png
Le jeton d'API n'est jamais ici : le réseau de l'environnement l'ajoute aux requêtes.
"""
import base64, concurrent.futures as F, io, json, os, re, sys, time, urllib.error, urllib.request, uuid
from PIL import Image, ImageEnhance as E_
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
S = ("Stylized mobile strategy game art, exaggerated proportions, thick rounded shapes, smooth hand-painted 3D render, bright saturated colors, soft even studio light, "
     "clean readable silhouette, polished casual game quality, original design. One single full body dragon creature, fierce confident dragon face with a long reptile snout, "
     "a wild natural beast with only bare natural scales, skin, horns and claws, nothing worn and nothing held, animal reptile body, the throat, chest and belly are one smooth continuous surface of wide horizontal snake belly scales from neck to tail, flat narrow animal chest without pectoral muscles, without nipples, without abs, body turned only slightly to the right, head turned right, centered with margin, "
     "flat uniform plain %s background, no light rays, no ground, no shadow, no text. "
     "Complete correct anatomy: exactly one head, %s, only one tail visible to its very tip. The dragon is small in the picture, seen from far enough, occupying only the central two thirds: wing tips, horns, tail tip and feet all stay far away from the picture edges. ")
# Morphologies : (forme décrite au peintre, compte des membres). js/sprites.js anime chaque forme à sa façon.
M_ = {
 # debout : ni tyrannosaure (corps penché à l'horizontale, grosse tête) ni torse humain
 'bipede': ("Classic fantasy dragon standing upright on two short sturdy legs, pear-shaped smooth rounded reptile body like a standing baby crocodile, narrow sloping shoulders, long curved neck, small elegant head, two slim front legs held in front, not a dinosaur, not a tyrannosaurus", "two slim reptile arms with claws, two legs with clawed feet, two whole matching wings spread wide and raised, one on the left side and one on the right side of the picture, both with the same colors"),
 'naga': ("Serpent dragon with a long snake body coiled on the ground, neck and chest raised up, two slim reptile arms with claws just below the neck, two wings on the back", "one long continuous snake body with one tail tip, two slim arms with clawed hands, no legs, two whole matching wings spread wide and raised, one on the left side and one on the right side of the picture, both with the same colors"),
 'chauve': ("Wyvern whose arms ARE its wings, like a bat: each wing is an arm with a visible elbow and a clawed hand at the wrist, long fingers stretching the membrane, upright long neck, standing on two legs, not a dinosaur", "two legs with clawed feet, two whole wing-arms spread wide, one on the left side and one on the right side of the picture, each with a small clawed hand at the bend, no other arms"),
 'drake': ("Classic four-legged dragon standing on all four legs, horizontal body, long neck", "four legs with clawed feet all touching the ground, two whole wings on the back both fully visible, no arms"),
 'lourd': ("Classic four-legged dragon without wings standing on all four legs like a rhinoceros, low wide horizontal body", "four thick legs with clawed feet all touching the ground, no wings, no arms"),
 'wyverne': ("Wyvern built like a giant eagle or a pterosaur: it has only four limbs in total, two bird legs below and two huge wings growing directly from its shoulders in place of arms, smooth empty chest with nothing attached to it, wings raised and open, horizontal lean body balanced on two legs", "two legs with clawed feet, two whole matching wings spread wide and raised, one on the left side and one on the right side of the picture, both with the same colors, the chest is bare and armless, no arms, no hands, no front legs"),
 'serpent': ("Legless serpent dragon like a sea snake, long thick body coiled in one or two loops on the ground, neck raised up high in an S curve", "one long continuous snake body, no legs, no arms, no wings"),
 'ailserpent': ("Winged cobra dragon with a pure snake body, smooth limbless body coiled in one loop on the ground, neck raised up, two wings on the back just below the neck", "one long continuous snake body, two whole matching wings spread wide and raised, one on the left side and one on the right side of the picture, both with the same colors, no legs, no arms, no feet, no claws"),
 'long': ("Long sinuous eastern dragon floating in the air, very long thin body winding in a big S wave, four very small short legs, no wings", "four small clawed legs, no wings, one long continuous body"),
}
# espèce : (morphologie, description). Grandes ou petites ailes, queue courte ou très longue : chacun la sienne.
F_ = {
 'B': ('bipede', "Lava dragon: deep crimson scales, the same rows of narrow charcoal black belly scales going down from the throat to the tail, glowing yellow lava cracks on the neck and shoulders, true dragon head with a long sharp snout, fangs, spiky jaw and two straight black horns swept back, short flame crest, big red wings, long tail with a flame at the tip."),
 'M': ('serpent', "Water serpent dragon: turquoise scales, smooth orange belly, fan-shaped fin ears, coral pink horns, one navy blue sail fin along the back of the neck, tail tip ending in one wide turquoise fish fin, body clean and continuous."),
 'S': ('drake', "Forest dragon: green mossy scales, pale green belly, wooden antlers sprouting a few small white flowers, medium wings made of giant leaves, slender deer-like legs, very long vine-like tail with leaves."),
 'O': ('bipede', "Thunder dragon: small slim midnight blue body, pale blue belly, long curved neck, enormous wings with electric yellow membrane, white glowing eyes, two pale horns, long thin tail with a yellow lightning-shaped fin."),
 'G': ('drake', "Ice dragon: elegant horse-like body and slender horse-like legs with pale blue scales, true scaly dragon snout, thick white fur mane on neck and chest, crystal ice spikes along the back, medium pale blue wings, white horns, long pointed tail."),
 'R': ('drake', "Rock dragon: living hill of brown-grey rough stone skin, grey boulders grown along the back, amber eyes, heavy jaw, four thick legs like pillars, two very small orange-brown wings, short tail ending in a round stone club."),
 'BM': ('drake', "Geyser dragon: salamander-like low wide body with teal scales cracked with glowing orange lava, blowhole vents along the back, very small orange fin wings, long thick finned tail."),
 'BS': ('bipede', "Burning bramble serpent dragon: body made of dark bark and bramble wood with sharp thorns all along, glowing embers in the cracks, crest of flaming autumn leaves behind the head and along the back, whip tail tip."),
 'BO': ('bipede', "Lightning fire dragon: slim athletic scarlet and orange scaly body with yellow flame markings, smooth yellow belly, lightning-shaped golden horns, long swallow-like wings of blazing yellow and orange, long thin tail ending in a flame tuft."),
 'BG': ('bipede', "Dragon of two seasons: right half of the body crimson red with glowing lava cracks, left half pale ice blue with frost scales, white belly scales, black back spikes, one big wing of red flame and one big wing of pale blue ice, long tail."),
 'SR': ('drake', "Amber forest dragon: brown bark skin covered with bright green moss on the back, one smooth drop of orange amber embedded in the forehead, amber eyes, two short branch horns, wide green leaf-membrane wings, thick medium tail."),
 'BOR': ('bipede', "Meteor dragon: charcoal black cratered rock skin with glowing orange cracks, mane of violet and magenta flames running from the head down the neck, small orange membrane wings, big jaw, long heavy tail with a violet flame at the tip."),
 'BR': ('drake', "Obsidian dragon: bulky low body with thick glossy black volcanic glass scales and molten orange glow between them, square jaw, short horns, small thick black wings with orange membrane, short heavy spiked tail."),
 'MS': ('lourd', "Mangrove swamp dragon: giant frog-like newt, dark green mossy back with lily pads, smooth brown webbed feet, wide blue-green frog mouth, bulging eyes, long flat tadpole tail."),
 'MO': ('bipede', "Electric eel dragon: very long slender indigo and cyan eel body, rows of glowing yellow light spots, transparent violet fin along the whole back and two small violet fins behind the head, long whiskers."),
 'MG': ('lourd', "Iceberg walrus dragon: big round deep blue seal-like body, true dragon head with a scaly snout, two small matching white fangs pointing down, a row of ice spikes along the spine, wide whale fluke tail."),
 'MR': ('bipede', "River mud dragon: very wide flat crocodile and catfish body, cracked dry brown mud skin, smooth blue belly, round river pebbles grown along the back, broad flat beaver tail."),
 'SO': ('bipede', "Pollen dragon: lime green body covered with leaf-shaped scales, cream belly, enormous butterfly wings yellow with violet edges, two glowing flower antennae, soft yellow fur on the throat, tail ending in a glowing yellow bud."),
 'SG': ('bipede', "Frozen rose serpent dragon: long mint green thorny rose-stem body with pale pink frosted roses growing along the back, icy blue petal-shaped wings, rose bud at the tail tip."),
 'OG': ('drake', "Hail griffin dragon: white and violet feathered body, true dragon head with a feathered crown and a scaly toothed snout without beak, big snowy owl wings with electric purple tips, icicle crest, lion-like legs with claws, long tail with a fan of feathers."),
 'OR': ('bipede', "Bull dragon: massive dark grey stone-skinned buffalo body with huge shoulders, two giant curved bull horns glowing violet at the tips, small violet sparks along the spine, strong legs, long thin tufted tail."),
 'GR': ('bipede', "Quartz crystal dragon: grey stone-skinned lizard with an enormous sail of pink and pale blue quartz crystals growing on its back, crystal nose horn, long tail covered with crystals."),
 'BMS': ('lourd', "Hot spring dragon: round chubby tortoise-like dragon, turquoise and green round wet scales, orange mineral terraces grown as a natural dome on the back with a small steaming pool, ferns, tiny stubby tail."),
 'BMO': ('long', "Cyclone dragon: storm blue scales, swirling dark blue cloud mane and cloud tufts along the back, fiery orange belly, spiral horns, glowing lightning veins, curled wispy tail."),
 'BMG': ('drake', "Mist lion dragon: grey-blue muscular lion body, big fluffy white fog mane, glowing red eyes and ember claws, small translucent frosty wings, long tail ending in white smoke."),
 'BMR': ('lourd', "Sulfur vent dragon: enormous fat toad body, yellow crusty mineral skin with orange patches and teal mineral spots, small smoking vents along the spine, very wide mouth, short knobby tail."),
 'BSO': ('wyverne', "Will-o-the-wisp wyvern: small dark purple body with green belly, huge mischievous glowing orange mouth, big round moth wings with glowing eye patterns, ghostly orange flame mane, short tail ending in a ghost flame."),
 'BSG': ('drake', "Autumn dragon: fox-like body with rust red and orange leaf fur, long fox snout, small frost-edged red maple leaf wings, small wooden antlers with icicles, enormous bushy fox tail with a white tip."),
 'BSR': ('lourd', "Charcoal armadillo dragon: big domed back of black burnt bark bands with glowing red embers in the cracks, burnt branch horns with a few green sprouts, small head, segmented medium tail."),
 'BOG': ('long', "Aurora dragon: graceful deep midnight blue body, flowing mane and long back fins made of green pink and violet aurora light, ice antlers, star freckles, extremely long ribbon tail of aurora light."),
 'BGR': ('wyverne', "Tempered wyvern: smooth blue-grey slate scales with edges glowing hot orange, sharp swept-back horns, long pointed wings with membrane fading from orange to ice blue, pale frost on the back, long tail with a natural blade-shaped tip."),
 'MSO': ('ailserpent', "Monsoon feathered serpent dragon: emerald and blue scales, big wings like banana leaves with water drops, collar of small rain clouds behind the neck, small yellow whiskers, very long tail with peacock feathers."),
 'MSG': ('lourd', "Tundra mammoth dragon: shaggy mammoth body with brown and grey-green lichen fur, dragon head with a small trunk-like snout and big curved ivory tusks, snow patches, red berries, very short tufted tail."),
 'MSR': ('lourd', "Coral reef dragon: broad sea turtle body with turquoise skin, four big flippers, a colorful reef of pink, orange and purple branching corals and seaweed growing on its domed back, long neck, curled seahorse tail."),
 'MOG': ('wyverne', "Black ice wyvern: sharp angular dark blue body, clear ice shards on the scales, violet light glowing under the ice, long needle horns, jagged narrow wings like broken ice, very long thin needle tail."),
 'MOR': ('serpent', "Storm shark serpent dragon: thick dark grey rough-skinned body, shark head, glowing blue gills, violet glowing stripes, tall shark dorsal fin and two side fins, big crescent shark tail."),
 'MGR': ('bipede', "Glacier moraine dragon: giant sloth-like dragon with very long arms, rough grey stone skin veined with blue glacier ice, waterfall-like icy beard, boulders on the back, very small stone wings, short heavy tail."),
 'SOG': ('drake', "Equinox deer dragon: graceful stag body half spring green half winter white, big branching antlers one side with blossoms and one side with snow, one leaf wing and one frost feather wing, slender legs, short leafy tail."),
 'SOR': ('long', "Petrified lightning dragon: long body of sandy bark and twisted roots, branching lightning-shaped horns, yellow glowing cracks, green leaves along the spine, tail splitting in fine roots at the very end."),
 'SGR': ('drake', "Stone flower dragon: noble lion-like statue body of pale grey marble, carved stone flowers and mint green ivy along the back, medium wings like marble petals, calm face, tail ending in a stone lily."),
 'OGR': ('wyverne', "Stalactite bat wyvern: small round dark slate body with huge bat ears, gigantic bat wings with hanging pale blue stalactites, violet glowing eyes and crystals, very short tail."),
 'L': ('naga', "Dawn dragon of light: warm gold scales, ivory belly, big radiant solid pale gold feathered wings, small sun-ray crest behind the head, soft golden eyes, long tail with a plain pointed tip."),
 'N': ('chauve', "Shadow dragon: deep violet-black velvet skin fading to bright purple on the wing membranes, crescent-shaped horns, pale lavender glowing eyes, huge ragged cape-like wing-arms, one long thin pointed tail."),
 'BL': ('bipede', "Noon sun dragon: golden orange scales, big round crown of sun flames like a lion mane, large wings of golden light with flame-shaped edges, cream belly scales, tail ending in a small sun ball."),
 'BN': ('bipede', "Ash dragon: slender dark charcoal body with thin ember red lines between the scales, long elegant horns swept back, large smoky grey wings with glowing red edges, long thin tail, no floating debris."),
 'ML': ('long', "Rainbow dragon: pearl white body with iridescent pastel rainbow scales along the back, one continuous ribbon fin in rainbow colors from the neck to the tail, four short clawed legs all attached to the belly, very long ribbon tail."),
 'MN': ('naga', "Deep sea abyss dragon: ink blue-black scales, rows of glowing cyan dots along the body, a small glowing lure on the forehead, wings like translucent manta ray fins with cyan edges, eel tail fin, mouth closed."),
 'SL': ('bipede', "Spring bloom dragon: fresh green slender body, pale pink belly, wings like giant pink cherry blossom petals, crown of small pink blossoms between two thin wooden horns, tail ending in a pink flower bud."),
 'SN': ('bipede', "Venom dragon: dark green scales, wide cobra hood on both sides of the neck with glowing poison green marks, purple belly, large purple bat wings with green veins, thorns along the back, long tail with a stinger."),
 'OL': ('bipede', "Lightning flash dragon: bright white scales, electric yellow belly, large sharp golden yellow wings shaped like lightning bolts, two long zigzag golden horns, glowing blue eyes, long thin tail with a lightning fin."),
 'ON': ('bipede', "Void dragon: matte black scales, purple galaxy with tiny stars glowing on the wing membranes and on the belly scales, four curved violet horns, long pointed tail, no floating debris."),
 'GL': ('drake', "Ice halo dragon: snow white slender body, true dragon head with a scaly snout with pale gold and ice blue shimmer, two big matching frosty blue feather wings, two straight horns of clear ice with one thin halo ring of ice floating behind the head, long fluffy white tail."),
 'GN': ('drake', "Black blizzard wolf dragon: elegant dark slate blue body, thick snowy white fur mane on neck and shoulders, pale ice horns and claws, cold white eyes, large dark wings with frosted white edges, long furry tail."),
 'RL': ('drake', "Diamond dragon: noble white stone body, big clear faceted diamond crystals growing on the shoulders and along the spine, large wings with translucent crystal membranes, golden light between the scales, diamond-tipped tail."),
 'RN': ('bipede', "Earthquake dragon: massive dark brown rock body, glowing violet cracks along the neck and shoulders, two big curved stone horns, large front claws, medium wings like cracked dark stone with violet light inside, heavy tail with stone spikes."),
 'LN': ('bipede', "Eclipse dragon: black scales with a thin burning golden outline, large wings dark as night with a glowing golden corona rim, two long black horns with golden edges, one golden eye and one violet eye, long elegant tail."),
 'BLN': ('drake', "Solar corona dragon: black panther-like body, mane and wing edges of thin red and gold solar flames, dark wings, glowing orange eyes, long tail with a ring of fire at the tip."),
 'MLN': ('long', "Moon tide dragon: silver and deep blue body, crescent-shaped silver fins, white wave-like mane, glowing pale belly, extremely long flowing fin tail."),
 'SLN': ('ailserpent', "Twilight forest serpent dragon: dusk violet and dark green body, moonflowers glowing pale white along the back, moth-like wings in violet and gold, leafy tail tip."),
 'OLN': ('wyverne', "Meteor storm star wyvern: dark indigo body full of tiny golden stars, wings like a night sky with yellow lightning veins, comet-like long glowing tail."),
 'GLN': ('lourd', "Polar night dragon: big white and midnight blue polar bear and walrus body, starry dark blue back, small aurora glow on the spine, ice tusks, short tail."),
 'RLN': ('bipede', "Moonstone dragon: pale grey cratered moon rock skin, milky glowing opal stones on the back and shoulders, small stone wings, calm silver eyes, heavy round tail tip."),
 'BMSOGRLN': ('ailserpent', "Primordial cosmic dragon: colossal serpent body, one half luminous white gold and the other half deep black violet, meeting in a swirling pattern of tiny colored stars, four majestic wings, crown of natural horns, endless coiling tail."),
 'MSORLN': ('lourd', "Legendary world dragon: colossal ancient body like a living landscape, stone shoulders with moss and small waterfalls flowing along the flanks, violet lightning veins, deep night blue belly with golden light glowing between the scales, broad leaf-like wings, very long heavy tail."),
 'BSGRLN': ('long', "Legendary dragon of the seasons: very long elegant eastern body whose colors pass from spring green to summer gold, autumn red orange and winter ice white towards the tail, antler-like natural horns, mane of leaves and frost, four clawed legs."),
 'BMOGLN': ('ailserpent', "Legendary sky dragon: slender serpentine body in deep dawn blue fading to pink orange sunrise, cloud-like mane, scales sprinkled with tiny stars, small lightning glints, two immense feathered wings shaped like clouds, long ribbon tail."),
 'BMSOGR': ('drake', "Legendary first dragon: majestic ivory white body, six natural horns, scales shimmering from red to blue, green, violet, ice blue and amber, gigantic iridescent rainbow gradient wings, long flowing mane, extremely long majestic tail curling around."),
}
E = {d: M_[m][0] + '. ' + t for d, (m, t) in F_.items()}
MORPHO = {d: m for d, (m, _) in F_.items()}
V = {'f': "seen exactly from the front, facing the viewer, symmetrical, both eyes visible, chest visible, tail visible on the left side.",
 'p': "strict side profile view, the dragon faces the right edge of the image, only one eye visible, snout pointing right, tail pointing left.",
 'q': "rear three-quarter view seen from behind, the dragon goes away from the viewer toward the upper right, we see its back, the back of its head and its one tail in the foreground, face not visible.",
 'b': "seen exactly from behind, the dragon goes away from the viewer, we see only its back, the back of its head and horns, and the tail coming toward the viewer, no face, no belly."}
# en vol : mêmes angles, une pose par morphologie ; les vues s'appellent vd, vf, vp, vq, vb
VOL = {
 'bipede': "FLYING in the air: body stretched and tilted forward, both wings fully extended, arms and legs tucked back against the body, tail trailing behind.",
 'drake': "FLYING in the air: horizontal body, both wings fully extended, the four legs folded against the belly, tail trailing behind.",
 'lourd': "FLOATING high in the air as if swimming: horizontal body, the four legs hanging relaxed and spread, tail trailing behind, still no wings.",
 'wyverne': "FLYING in the air: horizontal lean body, both huge wings fully extended, the two legs tucked back, tail trailing behind.",
 'naga': "FLYING in the air: snake body uncoiled and stretched in a long S wave, both wings fully extended, two arms tucked against the chest, tail trailing behind.",
 'chauve': "FLYING in the air: horizontal lean body, both huge wing-arms fully extended, the two legs tucked back, tail trailing behind.",
 'serpent': "SWIMMING through the air: body uncoiled and stretched in a long S wave, head forward, tail trailing behind.",
 'ailserpent': "FLYING in the air: body uncoiled and stretched in a long S wave, both wings fully extended, head forward, tail trailing behind.",
 'long': "FLYING fast in the air: very long body stretched in a wide wave, head forward, short legs tucked back, tail trailing behind.",
}
V['d'] = "same three-quarter front view turned to the right as in the reference image."
VUES = 'd f p q b vd vf vp vq vb'.split()
# précisions par espèce quand la vue seule ne suffit pas (l'aile de feu est du côté droit du dragon)
VX = {('O', 'q'): "The long neck is raised: the back of the horned blue head is clearly visible above the back, between the two wings.",
 ('BG', 'f'): "The wing on the left of the image is red flame, the wing on the right of the image is pale blue ice."}
SANS = 'The body is one pure snake tube from neck to tail tip: absolutely no legs, no feet, no thighs, no hips, no arms.'
POSE = 'The pose also changes: the dragon is now '
P = ("The exact same dragon creature as in the reference image: same colors, same scales, same horns, same body shape, same proportions, same art style, still a wild bare beast with a smooth belly of horizontal snake scales, no pectoral muscles, no nipples. The camera angle changes: %s "
     "Full body, centered with margin, flat uniform plain %s background, no ground, no shadow, no text, one single dragon. "
     "Complete correct anatomy: exactly one head, %s, only one tail visible to its very tip, the entire body inside the frame with wide empty margin around it. ")
# Trois âges : bébé (niveaux 1 à 3) et apex (9 et plus), peints de zéro avec la même description d'espèce : tirés de la vue adulte, ils en gardaient le corps.
AGES = {
 'bebe': ("Adorable kawaii newborn BABY dragon hatchling, chibi proportions: huge round head bigger than the body, enormous round shiny sparkling eyes, chubby cheeks, short rounded snout with a small happy smile, tiny chubby round potato body, very short stubby limbs, tiny little wings, tiny soft horn buds, short chubby tail, sitting playful innocent pose, exactly one tail on the left side, soft simple details, no fangs, no big claws. It is the baby of this species: ", 'cute happy baby face, '),
 'apex': ("Ultimate APEX form of a dragon, an awe-inspiring legendary boss creature, far more stylish, majestic and dangerous than a normal dragon: sleek lean predator beast body, low stalking pose with a horizontal back, head lowered forward to the right, sharp narrow glowing eyes, long elegant swept-back horns, long sharp claws and fangs, gigantic dramatic wings, long whipping tail, jagged spiked silhouette, deep dark rich colors, the same narrow belly scales from throat to tail, with intense glowing accents, its element erupting spectacularly along the spine, wings and tail. It is the ultimate evolution of this species: ", 'fierce elegant dragon face with a long reptile snout, '),
}
fond = lambda d: 'deep slate blue' if 'L' in d and not set('GN') & set(d) else 'light grey' if 'G' not in d or d == 'BMSOGR' else 'dark green' if 'B' in d else 'dark burgundy red'
class Quota(Exception): pass

def appel(champs, ref=None):
    url = f"https://api.cloudflare.com/client/v4/accounts/{os.environ['CF_ACCOUNT_ID']}/ai/run/@cf/black-forest-labs/flux-2-klein-4b"
    B = uuid.uuid4().hex; body = b''
    for k, v in champs.items(): body += f'--{B}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    for i, r_ in enumerate(ref if isinstance(ref, list) else [ref] if ref else []):
        b = io.BytesIO(); Image.open(r_).convert('RGB').resize((512, 512), Image.LANCZOS).save(b, 'PNG')
        body += f'--{B}\r\nContent-Disposition: form-data; name="input_image_{i}"; filename="a{i}.png"\r\nContent-Type: image/png\r\n\r\n'.encode() + b.getvalue() + b'\r\n'
    body += f'--{B}--\r\n'.encode(); err = ''
    for i in range(3):
        try:
            r = json.load(urllib.request.urlopen(urllib.request.Request(url, body, {'Content-Type': 'multipart/form-data; boundary=' + B}), timeout=90))
            return base64.b64decode(r['result']['image'])
        except urllib.error.HTTPError as e:
            err = f'{e.code} {e.read().decode()[:300]}'
            if '4006' in err or 'neurons' in err: raise Quota(err)
        except Exception as e: err = repr(e)[:200]
        time.sleep(2 + 3 * i)
    raise RuntimeError(err)

def peindre(D, ids, vues, graine):
    os.makedirs(D, exist_ok=True); arret = []
    def un(j):
        d, v = j; f = f'{D}/v_{d}_{v}.png'
        if arret or os.path.exists(f): return
        try:
            if v == 'd': img = appel(dict(prompt=E[d] + ' ' + S % (fond(d), M_[MORPHO[d]][1]), width=1024, height=1024, seed=graine))
            elif os.path.exists(f'{D}/v_{d}_d.png'): img = appel(dict(prompt=P % (V[v[-1]] + (' ' + POSE + VOL[MORPHO[d]] if v[0] == 'v' else ' Same standing pose.') + ' ' + VX.get((d, v[-1]), SANS if 'serpent' in MORPHO[d] else 'The tail is one continuous piece attached to the body.') + ' Keep the exact same colors as the reference.', fond(d), M_[MORPHO[d]][1].replace(' all touching the ground', '') if v[0] == 'v' else M_[MORPHO[d]][1]), width=512, height=512, seed=graine), f'{D}/v_{d}_d.png')
            else: return
            open(f, 'wb').write(img)
        except Quota as e: arret.append(str(e))
        except Exception as e: print(d, v, e)
    for lot in ([(d, 'd') for d in ids if 'd' in vues], [(d, v) for d in ids for v in vues if v != 'd']):
        with F.ThreadPoolExecutor(6) as x: list(x.map(un, lot))
    print('quota épuisé :' if arret else 'terminé', *arret[:1]); print(sum(os.path.exists(f'{D}/v_{d}_{v}.png') for d in ids for v in VUES), 'images sur', len(ids) * 10)

# L'utilisateur préfère l'ancien dessin de ces espèces : on part de lui en remplaçant seulement le torse humain. OG : le nouveau corps avec la tête de l'ancien.
TETE = ' The head is replaced by the head of the dragon in the second image: same snout, same horns, same crest, same eyes, well attached to the neck. Everything below the neck comes from the first image.'
GARDE = {'B': 'Big red wings, lava cracks and flame at the tail tip stay.' + TETE, 'BS': '', 'BG': '', 'MO': '', 'MR': '', 'SG': '', 'OR': '', 'GR': '', 'BO': 'The body is slimmer, the wings are longer, blazing orange and yellow.', 'SO': 'The wings are bigger butterfly wings, bright yellow with wide violet edges.',
 'OG': 'The head is a noble griffin head with white feathers, a short curved orange eagle beak, fierce golden eyes and an ice crystal crest.' + TETE}
GP = ("Edit this picture. Keep the same dragon: same colors, same wings, same horns, same tail, same standing pose, same art style. %s "
      "Its torso is redesigned as an animal reptile belly: smooth pear-shaped rounded body, narrow sloping shoulders, one single column of wide horizontal snake belly scales running without interruption from the throat to the tail. "
      "No pectoral muscles, no nipples, no abs, no navel, no human chest, slim reptile arms without biceps. Nothing worn, nothing held. "
      "Complete correct anatomy: exactly one head, %s, one tail visible to its very tip. Entire dragon inside the frame with wide margin, flat uniform plain %s background, no shadow, no text.")

def retoucher(SRC, D, ids, graine=7, TET=None):
    """Vue d tirée d'un dessin choisi : SRC/v_ESPECE_d.png devient D/v_ESPECE_d.png. TET : dossier du dessin qui prête sa tête (B, OG)."""
    def un(d):
        f = f'{D}/v_{d}_d.png'
        if os.path.exists(f): return
        try: open(f + '.t', 'wb').write(appel(dict(prompt=GP % (GARDE[d], M_[MORPHO[d]][1], fond(d)), width=1024, height=1024, seed=graine), [f'{SRC}/v_{d}_d.png'] + ([f'{TET}/v_{d}_d.png'] if TET else []))); os.replace(f + '.t', f)
        except Exception as e: print(d, e)
    os.makedirs(D, exist_ok=True)
    with F.ThreadPoolExecutor(6) as x: list(x.map(un, ids))

def ages(D, ids, graine=7):
    """Vue d en bébé et en apex : DOSSIER/v_ESPECE_bebe.png et v_ESPECE_apex.png."""
    for d in ids:
        for k, t in AGES.items():
            f = f'{D}/v_{d}_{k}.png'
            if os.path.exists(f): continue
            try: open(f, 'wb').write(appel(dict(prompt=t[0] + E[d] + ' ' + S.replace('fierce confident dragon face with a long reptile snout, ', t[1]) % (fond(d), M_[MORPHO[d]][1]), width=1024, height=1024, seed=graine)))
            except Quota as e: return print('quota épuisé', e)

def decouper(D, ids):
    import numpy as np, scipy.ndimage as nd
    from rembg import remove, new_session
    s = None; out = os.path.join(ROOT, 'js', 'vues.js'); M = json.loads(re.search(r'= (\{.*\});', open(out).read()).group(1))
    for n in ids:
        if not all(os.path.exists(f'{D}/v_{n}_{v}.png') for v in VUES[:5]): print('incomplet', n); continue
        vus = VUES if all(os.path.exists(f'{D}/v_{n}_{v}.png') for v in VUES) else VUES[:5]  # le vol n'est ajouté que complet
        M[n] = {'m': MORPHO[n]}; I = {}
        for v in vus:
            im = Image.open(f'{D}/v_{n}_{v}.png').convert('RGB'); T = im.width; R = np.array(im); C = R.copy(); g = f'{D}/a_{n}_{v}.png'
            if not os.path.exists(g) or os.path.getmtime(g) < os.path.getmtime(f'{D}/v_{n}_{v}.png'): remove(im, session=s or (s := new_session('isnet-general-use'))).getchannel('A').save(g)
            a = np.array(Image.open(g)).astype(float)
            # fond uni estimé par une surface lisse, puis écart de couleur : récupère les ailes que la découpe a mangées et rouvre les jours oubliés
            yy, xx = np.mgrid[0:T, 0:T] / T * 2 - 1; B_ = np.stack([np.ones((T, T)), xx, yy, xx * yy, xx ** 2, yy ** 2, xx ** 3, yy ** 3, xx * xx * yy, xx * yy * yy], -1); F_ = R.astype(float); ok = ~nd.binary_dilation(a > 20, iterations=T // 60)
            for _ in range(5):
                ii = np.argwhere(ok)[::max(1, T // 128)]; co = np.linalg.lstsq(B_[ii[:, 0], ii[:, 1]], F_[ii[:, 0], ii[:, 1]], rcond=None)[0]; fo = B_ @ co; df = np.abs(F_ - fo).max(-1); ok = ok & (df < 14)
            dd = F_ - fo; chroma = np.abs(dd - dd.mean(-1, keepdims=True)).max(-1) * 1.6; sol = np.clip((yy - .3) / .15, 0, 1); K = nd.gaussian_filter(df * (1 - sol) + chroma * sol, T / 1024); K = np.clip((K - 15) / 22, 0, 1) * 255
            lb, c = nd.label((K > 90) | (a > 140)); gros = np.bincount(lb.ravel()); gros[0] = 0; K[lb != gros.argmax()] = 0; a = np.maximum(a, K)
            vu = nd.uniform_filter(df, 5) < 7; lb, c = nd.label(vu & (a > 20)); gros = np.bincount(lb.ravel()); jour = nd.binary_dilation((lb > 0) & (gros[lb] > 260 * (T / 1024) ** 2), iterations=1); jour &= not ('L' in n and R[:8].mean() > 150); a[jour] = 0  # ailes blanches sur fond clair : ne rien rouvrir
            if fo.mean() < 90:  # fond sombre : l'ombre au sol est la couleur du fond, en plus foncé
                kf = (F_ * fo).sum(-1) / (fo * fo).sum(-1); ombre = (kf > .2) & (kf < .97) & (np.abs(F_ - kf[..., None] * fo).max(-1) < 9) & (yy > .3); a[nd.binary_dilation(nd.binary_opening(ombre, iterations=1), iterations=1)] = 0
            A = np.clip((a - 90) / 130, 0, 1) * 255; hh = nd.binary_fill_holes(A > 90) & (A <= 140); lb, c = nd.label(hh); sz = np.bincount(lb.ravel()); hole = hh & ~jour & (sz[lb] < 900 * (T / 1024) ** 2); A = np.where(hole, 255, A)
            lb, c = nd.label(A > 40); sz = np.bincount(lb.ravel()); sz[0] = 0; A[sz[lb] < sz.max() * .004] = 0
            # l'intérieur du dragon reste plein dès que sa couleur n'est pas celle du fond
            fd = np.median(np.concatenate([R[:8].reshape(-1, 3), R[-8:].reshape(-1, 3), R[:, :8].reshape(-1, 3), R[:, -8:].reshape(-1, 3)]), 0); ecart = nd.uniform_filter(np.abs(R.astype(float) - fd).max(-1), 5)
            dedans = nd.binary_erosion(nd.binary_fill_holes(nd.binary_closing(np.pad(A > 90, 20), iterations=max(2, T // 170))), iterations=max(2, T // 340))[20:-20, 20:-20]; plein = dedans & ~jour & (A < 250) & (ecart > 34); hole |= plein; A = np.where(plein, 255, A)
            if max(q.max() for q in (A[:2], A[-2:], A[:, :2], A[:, -2:])) > 60: print('coupé au bord :', n, v)
            # bords : la couleur du fond est retirée des pixels à demi couverts
            al = np.clip(A / 255, .15, 1)[..., None]; C = np.where((A[..., None] < 250) & (A[..., None] > 0), np.clip((F_ - fo * (1 - al)) / al, 0, 255), R).astype('uint8')
            i = Image.fromarray(C); i.putalpha(Image.fromarray(A.astype('uint8'))); i = i.crop(i.getchannel('A').point(lambda q: 255 if q > 60 else 0).getbbox()); w, h = i.size; k = .56 if T == 1024 else 1
            I[v] = i.resize((round(w * k), round(h * k)), Image.LANCZOS); M[n][v] = [round(w / T, 3), round(h / T, 3)]
        # même lumière sur les cinq vues, puis couleurs vives comme le reste du jeu
        X = {v: np.array(i).astype(float) for v, i in I.items()}; L = {v: x[..., :3].mean(-1)[x[..., 3] > 200].mean() for v, x in X.items()}; t = min(165, np.mean(list(L.values())) * 1.12)
        for v, x in X.items():
            x[..., :3] = 255 * (x[..., :3] / 255) ** (np.log(t / 255) / np.log(L[v] / 255)); i = Image.fromarray(x.clip(0, 255).astype('uint8')); al = i.getchannel('A')
            i = E_.Brightness(E_.Contrast(E_.Color(i.convert('RGB')).enhance(1.45)).enhance(1.12)).enhance(1.1); i.putalpha(al); i.save(os.path.join(ROOT, 'img', f'd_{n}{v}.webp'), quality=84)
    open(out, 'w').write('// Écrit par tools/images/especes.py : largeur et hauteur de chaque vue des dragons peints (d trois quarts, f face, p profil, q trois quarts dos, b dos).\nexport const VUES = ' + json.dumps(M) + ';\n')
    print(len(M), 'espèces peintes')

def planche(D):
    ids = list(E)
    for n in range(0, len(ids), 9):
        T = Image.new('RGB', (3000, 9 * 300))
        for y, d in enumerate(ids[n:n + 9]):
            for x, v in enumerate(VUES):
                f = f'{D}/v_{d}_{v}.png'
                if os.path.exists(f): T.paste(Image.open(f).convert('RGB').resize((300, 300)), (x * 300, y * 300))
        T.save(f'{D}/planche_{n // 9}.png')

if __name__ == '__main__':
    a = sys.argv; ids = a[3].split(',') if len(a) > 3 and a[3] != '-' and a[1] != 'retoucher' else list(E)
    if a[1] == 'peindre': peindre(a[2], ids, a[4].split(',') if len(a) > 4 else VUES, int(a[5]) if len(a) > 5 else 6)
    elif a[1] == 'decouper': decouper(a[2], ids)
    elif a[1] == 'retoucher': retoucher(a[2], a[3], a[4].split(','), int(a[5]) if len(a) > 5 else 7, a[6] if len(a) > 6 else None)
    elif a[1] == 'ages': ages(a[2], ids, int(a[4]) if len(a) > 4 else 7)
    else: planche(a[2])
