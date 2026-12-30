"""Peint les 36 dragons nés de mélanges : une vue de face trois quarts, puis quatre autres angles tirés de la première.

  CF_ACCOUNT_ID=... python3 especes.py peindre DOSSIER [ESPECES] [VUES] [GRAINE]   reprend où il s'est arrêté, s'arrête au quota
  python-avec-rembg especes.py decouper DOSSIER [ESPECES]     découpe, écrit img/d_*.webp et js/vues.js (espèces complètes seulement)
  python3 especes.py planche DOSSIER                          planche de contrôle DOSSIER/planche_*.png
Le jeton d'API n'est jamais ici : le réseau de l'environnement l'ajoute aux requêtes.
"""
import base64, concurrent.futures as F, io, json, os, re, sys, time, urllib.error, urllib.request, uuid
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
S = ("Stylized mobile strategy game art, chunky exaggerated proportions, thick rounded shapes, smooth hand-painted 3D render, bright saturated colors, soft warm sunlight from upper left, "
     "clean readable silhouette, polished casual game quality, original design. One single full body dragon character, chunky heroic proportions, big head and claws, expressive fierce confident face, "
     "two wings spread wide and raised, standing on its legs, feet at the bottom, three-quarter view facing right, centered with margin, plain empty %s background, no ground, no shadow, no text. ")
E = {
 'BM': "Geyser dragon: teal scales cracked with glowing orange lava, tall blowhole vents on the back puffing white steam, copper fin wings, long finned tail.",
 'BS': "Burning bramble dragon: body of dark twisted thorny vines with glowing embers inside, flaming autumn-leaf wings, crown of thorns, thorny whip tail.",
 'BO': "Lightning fire dragon: slim athletic golden and scarlet body, zigzag lightning-shaped horns, blazing yellow feathered wings, tail ending in a glowing glass spike.",
 'BG': "Half fire half ice dragon: left side crimson with lava cracks, right side pale blue ice with frost crystals, one wing of flame membrane and one wing of clear ice, two different horns.",
 'BR': "Obsidian knight dragon: bulky glossy black volcanic glass armor plates with molten orange seams, square jaw, short thick black wings with orange membrane, spiked club tail.",
 'MS': "Mangrove swamp dragon: brown root-woven legs, dark green mossy back, blue-green frog-like wide mouth, lily pads and hanging roots, webbed leaf wings, tadpole tail.",
 'MO': "Electric eel dragon: long slender neck, sleek indigo and cyan skin, rows of glowing yellow light spots, transparent violet fin wings, whiskers, long eel tail.",
 'MG': "Iceberg walrus dragon: big round deep blue body, huge white tusks, slabs of ice floe on the back, thick flipper-shaped icy wings, fluffy white collar, fluke tail.",
 'MR': "River mud dragon: wide squat catfish dragon, brown clay plates over smooth blue belly, long barbels, round river pebbles on shoulders, short broad brown wings with blue membrane, flat beaver tail.",
 'SO': "Pollen dragon: slender lime green body, big butterfly-like yellow and violet petal wings, flower antennae glowing, golden pollen fluff around the neck, tail ending in a glowing bud.",
 'SG': "Frozen rose dragon: elegant mint green dragon covered in pale pink frosted roses, icy blue petal wings, crystal thorns, long tail like a rose stem.",
 'SR': "Amber beetle dragon: heavy brown bark and stone body with a huge glowing amber gem in the chest, stag beetle horns, green leaf and wood shield wings, tree trunk tail.",
 'OG': "Hail griffin dragon: white and violet feathered dragon with a beak, big snowy owl wings with electric purple tips, icicle crest, fan of feathers tail.",
 'OR': "Magnet bull dragon: massive dark iron and stone dragon, two giant red and blue magnet horns, floating metal shards around shoulders, violet sparks, thick iron plate wings, chain-like tail.",
 'GR': "Quartz crystal dragon: grey stone body bursting with big pink and pale blue quartz crystals along back and shoulders, wings made of crystal blades, unicorn crystal horn, crystal cluster tail.",
 'BMS': "Hot spring dragon: chubby happy turtle-like dragon with a round turquoise steaming pool on its shell, orange mineral terraces, ferns growing, small leaf wings with orange membrane, stubby tail.",
 'BMO': "Cyclone dragon: storm dragon with swirling dark blue cloud mane, fiery orange belly, huge wings of storm cloud with lightning veins, spiral horns, tornado-shaped tail.",
 'BMG': "Mist lion dragon: grey-blue feline dragon with a big fluffy white fog mane, glowing red eyes and ember claws, translucent frosty wings, wispy smoke tail.",
 'BMR': "Sulfur vent dragon: yellow and orange crusty mineral skin, chimney vents on the shoulders, teal acid pools, wide toad face, thick cracked stone wings with yellow membrane, knobby tail.",
 'BSO': "Will-o-the-wisp dragon: small-bodied dark purple and moss green dragon with a jack-o-lantern-like glowing orange grin, moth wings with glowing eye patterns, lantern lure on the forehead, ghost flame tail.",
 'BSG': "Autumn dragon: fox-like dragon with rust red and gold leaf fur, frost-edged red maple leaf wings, small wooden antlers with icicles, bushy fox tail.",
 'BSR': "Charcoal armadillo dragon: heavy black charcoal shell with glowing red wood embers, burnt log horns, few green sprouts, wings like charred leaves with orange edges, segmented tail.",
 'BOG': "Aurora dragon: graceful deep midnight blue swan-neck dragon, wings and mane made of flowing green pink and violet aurora light, ice antlers, star freckles, long ribbon tail.",
 'BOR': "Meteor dragon: huge muscular dark rocky dragon with cratered skin and glowing orange cracks, flaming violet and orange comet crest, jagged rock wings, tail ending in a burning meteor ball.",
 'BGR': "Steel sword dragon: polished blue steel armor with rivets, hot glowing orange edges, blade-shaped wings, sword horn on the nose, steam rising, segmented steel tail with a blade.",
 'MSO': "Monsoon dragon: long-necked emerald and blue peacock dragon, heavy rain cloud on the shoulders, wide banana leaf wings with water drops, small yellow lightning whiskers, peacock tail.",
 'MSG': "Tundra mammoth dragon: shaggy brown and grey-green lichen fur, curved ivory tusks, small trunk-like snout, snow patches, small red berries, furry wings, short tufted tail.",
 'MSR': "Coral reef dragon: broad turquoise dragon carrying a colorful reef of pink, orange and purple corals, barnacles and green seaweed on the back, ray fish wings, big crab-like claws, seahorse tail.",
 'MOG': "Black ice dragon: sharp angular dark blue dragon under clear glossy ice armor, violet lightning trapped inside, long needle horns, shard-edged wings, scythe tail.",
 'MOR': "Black metal shark dragon: gunmetal grey shark-headed dragon with copper coils around arms and tail, blue glowing gills, violet arcs, metal fin wings, dorsal fin.",
 'MGR': "Glacier moraine dragon: giant sloth-like dragon, layered grey rock and blue glacier ice, waterfall-like icy beard, boulders on the back, wide flat stone wings with icy membrane, heavy plow tail.",
 'SOG': "Equinox deer dragon: half spring green half winter white, big branching antlers, one side with blossoms the other with snow, sun and moon golden ornaments, wings half leaves half frost feathers, violet glow.",
 'SOR': "Petrified lightning dragon: tall thin body of sandy fulgurite rock and roots, branching lightning-shaped horns and wings frames with green leaves, yellow glowing cracks, root tail.",
 'SGR': "Stone flower dragon: pale grey marble dragon with carved stone flowers and mint green ivy, wings like marble petals, calm noble face, blue frost gems, tail ending in a stone lily.",
 'OGR': "Stalactite bat dragon: huge-eared cave bat dragon, dark slate body with hanging pale blue stalactites on arms and wings, violet glowing eyes and crystals, spiked tail.",
 'BMSOGR': "Legendary first dragon: majestic golden ivory dragon king, six glowing gems on the chest in red, blue, green, violet, ice blue and amber, grand crown of six horns, enormous iridescent rainbow gradient wings, flowing mane, long majestic tail.",
}
V = {'f': "seen exactly from the front, facing the viewer, symmetrical, both eyes visible, chest and belly visible, tail hidden behind.",
 'p': "strict side profile view, the dragon is walking toward the right edge of the image, only one eye visible, snout pointing right, tail pointing left.",
 'q': "rear three-quarter view seen from behind, the dragon walks away from the viewer toward the upper right, we see its back, the back of its head, the back of the wings and its tail in the foreground, face not visible.",
 'b': "seen exactly from behind, the dragon walks away from the viewer, we see only its back, the back of its head and horns, the back of both wings, and the tail coming toward the viewer, no face, no belly."}
P = ("The exact same dragon character as in the reference image: same colors, same scales, same horns, same wings, same proportions, same accessories, same art style. Only the camera angle changes: %s "
     "Full body, wings spread, centered with margin, plain empty %s background, no ground, no shadow, no text, one single dragon.")
fond = lambda d: 'light grey' if 'G' not in d or d == 'BMSOGR' else 'dark green' if 'B' in d else 'dark burgundy red'
class Quota(Exception): pass

def appel(champs, ref=None):
    url = f"https://api.cloudflare.com/client/v4/accounts/{os.environ['CF_ACCOUNT_ID']}/ai/run/@cf/black-forest-labs/flux-2-klein-4b"
    B = uuid.uuid4().hex; body = b''
    for k, v in champs.items(): body += f'--{B}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    if ref:
        b = io.BytesIO(); Image.open(ref).convert('RGB').resize((512, 512), Image.LANCZOS).save(b, 'PNG')
        body += f'--{B}\r\nContent-Disposition: form-data; name="input_image_0"; filename="a.png"\r\nContent-Type: image/png\r\n\r\n'.encode() + b.getvalue() + b'\r\n'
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
            if v == 'd': img = appel(dict(prompt=S % fond(d) + E[d], width=1024, height=1024, seed=graine))
            elif os.path.exists(f'{D}/v_{d}_d.png'): img = appel(dict(prompt=P % (V[v], fond(d)), width=512, height=512, seed=graine), f'{D}/v_{d}_d.png')
            else: return
            open(f, 'wb').write(img)
        except Quota as e: arret.append(str(e))
        except Exception as e: print(d, v, e)
    for lot in ([(d, 'd') for d in ids if 'd' in vues], [(d, v) for d in ids for v in vues if v != 'd']):
        with F.ThreadPoolExecutor(6) as x: list(x.map(un, lot))
    print('quota épuisé :' if arret else 'terminé', *arret[:1]); print(sum(os.path.exists(f'{D}/v_{d}_{v}.png') for d in ids for v in 'dfpqb'), 'images sur', len(ids) * 5)

def decouper(D, ids):
    import numpy as np, scipy.ndimage as nd
    from rembg import remove, new_session
    s = new_session('isnet-general-use'); out = os.path.join(ROOT, 'js', 'vues.js'); M = json.loads(re.search(r'= (\{.*\});', open(out).read()).group(1))
    for n in ids:
        if not all(os.path.exists(f'{D}/v_{n}_{v}.png') for v in 'dfpqb'): print('incomplet', n); continue
        M[n] = {}
        for v in 'dfpqb':
            im = Image.open(f'{D}/v_{n}_{v}.png').convert('RGB'); T = im.width; cut = np.array(remove(im, session=s).convert('RGBA')); a = cut[..., 3].astype(float); R = np.array(im); C = cut[..., :3].copy()
            A = np.clip((a - 90) / 130, 0, 1) * 255; hh = nd.binary_fill_holes(A > 90) & (A <= 140); lb, c = nd.label(hh); sz = np.bincount(lb.ravel()); hole = hh & (sz[lb] < 900 * (T / 1024) ** 2); A = np.where(hole, 255, A)
            lb, c = nd.label(A > 40); sz = np.bincount(lb.ravel()); sz[0] = 0; A[sz[lb] < sz.max() * .004] = 0
            vide = hole | (C.max(-1) == 0); C[vide] = R[vide]
            i = Image.fromarray(C); i.putalpha(Image.fromarray(A.astype('uint8'))); i = i.crop(i.getchannel('A').point(lambda q: 255 if q > 60 else 0).getbbox()); w, h = i.size; k = .56 if T == 1024 else 1
            i.resize((round(w * k), round(h * k)), Image.LANCZOS).save(os.path.join(ROOT, 'img', f'd_{n}{v}.webp'), quality=82); M[n][v] = [round(w / T, 3), round(h / T, 3)]
    open(out, 'w').write('// Écrit par tools/images/especes.py : largeur et hauteur de chaque vue des dragons peints (d trois quarts, f face, p profil, q trois quarts dos, b dos).\nexport const VUES = ' + json.dumps(M) + ';\n')
    print(len(M), 'espèces peintes')

def planche(D):
    ids = list(E)
    for n in range(0, len(ids), 9):
        T = Image.new('RGB', (1500, 9 * 300))
        for y, d in enumerate(ids[n:n + 9]):
            for x, v in enumerate('dfpqb'):
                f = f'{D}/v_{d}_{v}.png'
                if os.path.exists(f): T.paste(Image.open(f).convert('RGB').resize((300, 300)), (x * 300, y * 300))
        T.save(f'{D}/planche_{n // 9}.png')

if __name__ == '__main__':
    a = sys.argv; ids = a[3].split(',') if len(a) > 3 and a[3] != '-' else list(E)
    if a[1] == 'peindre': peindre(a[2], ids, a[4] if len(a) > 4 else 'dfpqb', int(a[5]) if len(a) > 5 else 6)
    elif a[1] == 'decouper': decouper(a[2], ids)
    else: planche(a[2])
