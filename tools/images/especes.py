"""Peint les 36 dragons nés de mélanges et les six purs refaits, sans armure ni objet : une vue de face trois quarts, puis quatre autres angles tirés de la première.

  CF_ACCOUNT_ID=... python3 especes.py peindre DOSSIER [ESPECES] [VUES] [GRAINE]   reprend où il s'est arrêté, s'arrête au quota
  python-avec-rembg especes.py decouper DOSSIER [ESPECES]     découpe, écrit img/d_*.webp et js/vues.js (espèces complètes seulement)
  python3 especes.py planche DOSSIER                          planche de contrôle DOSSIER/planche_*.png
Le jeton d'API n'est jamais ici : le réseau de l'environnement l'ajoute aux requêtes.
"""
import base64, concurrent.futures as F, io, json, os, re, sys, time, urllib.error, urllib.request, uuid
from PIL import Image, ImageEnhance as E_
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
S = ("Stylized mobile strategy game art, chunky exaggerated proportions, thick rounded shapes, smooth hand-painted 3D render, bright saturated colors, soft even studio light, "
     "clean readable silhouette, polished casual game quality, original design. One single full body dragon character, a mighty predator beast with the torso of a dinosaur: strong neck, deep chest with horizontal belly scales, lean waist, powerful thighs, no human chest, no navel, big head and claws, expressive fierce confident face, "
     "two big wings spread wide and raised, one wing fully visible on the left of the head and the other wing fully visible on the right of the head, standing on its two legs, both arms held away from the body and clearly visible, feet at the bottom, a wild natural beast with only bare natural scales, skin, horns and claws, empty open claws, nothing worn and nothing held, chest facing the viewer and body turned only slightly to the right, head turned right, both wings the same size on both sides, centered with margin, flat uniform plain %s background, no light rays, no ground, no shadow, no text. "
     "Complete correct anatomy: exactly one head, two arms with clawed hands, two legs with clawed feet, two whole wings, and only one tail, which curls out behind the left leg toward the left edge, visible to its very tip; the space right of the right leg is empty. The entire body inside the frame with wide empty margin around it. ")
E = {
 'B': "Lava dragon: deep crimson and charcoal black scales, glowing yellow lava cracks along the neck and shoulders, thick black ram horns curled around the head, short glowing ember crest, dark smooth belly, big red wings, long tail with a small flame at the tip.",
 'S': "Forest dragon: green mossy scales, wings made of giant leaves, wooden antlers sprouting a few small white flowers directly from the wood, pale green smooth belly, vine-like tail with leaves.",
 'O': "Thunder dragon: long curved neck, midnight blue scales and feathers, pale blue smooth belly, huge feathered wings with bright electric yellow tips, long whiskers, white glowing eyes, thin tail with a yellow lightning-shaped fin.",
 'M': "Water dragon: turquoise scales, big fin ears, dark navy blue wings, coral pink horns, smooth orange belly, fish tail fin.",
 'R': "Rock dragon: massive brown-grey rough stone skin, boulder-like shoulders, amber eyes, short thick brown wings with orange membrane, heavy jaw, thick rocky tail.",
 'G': "Ice dragon: pale blue scales, fluffy white fur collar, white smooth belly, crystal ice spikes on the back, blue wings, white horns, long pointed blue tail.",
 'BM': "Geyser dragon: teal scales cracked with glowing orange lava, blowhole vents on the back, orange-brown fin wings, long finned tail.",
 'BS': "Burning bramble dragon: whole body made of dark bark and bramble wood with sharp thorns, glowing embers in the cracks, flaming autumn-leaf wings, thorns on the head, thorny whip tail.",
 'BO': "Lightning fire dragon: slim athletic yellow-orange and scarlet scaly body, zigzag lightning-shaped horns, blazing yellow feathered wings, long thin tail ending in a flame tuft.",
 'BG': "Half fire half ice dragon: left side crimson with lava cracks, right side pale blue ice with frost crystals, one wing of flame membrane and one wing of clear ice, two different horns.",
 'BR': "Obsidian dragon: bulky body with thick glossy black volcanic glass scales and molten orange glow between them, square jaw, short thick black wings with orange membrane, heavy tail with short black spikes.",
 'MS': "Mangrove swamp dragon: smooth brown lower legs and hands, dark green mossy back and shoulders, blue-green frog-like wide mouth, lily pads on the back, webbed leaf wings, tadpole tail.",
 'MO': "Electric eel dragon: long slender neck, sleek indigo and cyan skin, rows of glowing yellow light spots, transparent violet fin wings, whiskers, long eel tail.",
 'MG': "Iceberg walrus dragon: big round deep blue body, two matching white walrus tusks pointing straight down from the upper lip, a row of small ice spikes along the spine, thick flipper-shaped icy wings, bare thick blue neck, fluke tail.",
 'MR': "River mud dragon: wide squat catfish dragon, cracked dry mud skin over a smooth blue belly, long barbels, round river pebbles on shoulders, short broad brown wings with blue membrane, flat beaver tail.",
 'SO': "Pollen dragon: lizard-like body fully covered with lime green leaf-shaped scales, pale yellow scaly belly, long reptile snout, big butterfly-like yellow and violet petal wings, flower antennae glowing, yellow pollen fluff around the neck, tail ending in a glowing bud.",
 'SG': "Frozen rose dragon: elegant mint green dragon covered in pale pink frosted roses, icy blue petal wings, crystal thorns, long tail like a rose stem.",
 'SR': "Amber beetle dragon: heavy brown bark skin and mossy stone hide, a glowing amber resin heart showing through the chest skin, stag beetle horns, big green leaf wings, tree trunk tail.",
 'OG': "Hail griffin dragon: white and violet feathered dragon with a beak, big snowy owl wings with electric purple tips, icicle crest, fan of feathers tail.",
 'OR': "Bull dragon: massive dark grey stone-skinned dragon with two giant curved bull horns glowing violet at the tips, small violet sparks along the spine, thick dark slate wings with violet membrane, strong tufted tail.",
 'GR': "Quartz crystal dragon: grey stone-skinned dragon with big pink and pale blue quartz crystals growing along back and shoulders, translucent crystal wings, crystal horn, crystal cluster tail.",
 'BMS': "Hot spring dragon: turquoise and green dragon fully covered with round wet scales, broad scaly cream belly, orange mineral crust growing along the spine, wet shiny teal back with light steam, small ferns growing on the neck, small leaf wings with orange membrane, stubby tail.",
 'BMO': "Cyclone dragon: storm dragon with swirling dark blue cloud mane, fiery orange belly, huge dark blue wings with lightning-shaped veins, spiral horns, curled wispy tail.",
 'BMG': "Mist lion dragon: grey-blue feline dragon with a big fluffy white fog mane, glowing red eyes and ember claws, translucent frosty wings, wispy smoke tail.",
 'BMR': "Sulfur vent dragon: yellow crusty mineral skin with orange patches and small teal mineral spots, small smoking vents along the spine, bare smooth yellow shoulders, wide toad face, thick cracked stone wings with yellow membrane, knobby tail.",
 'BSO': "Will-o-the-wisp dragon: small dark purple and moss green dragon with a wide mischievous glowing orange mouth, moth wings with glowing eye patterns, ghostly glowing orange mane, ghost flame tail.",
 'BSG': "Autumn dragon: fox-like dragon with rust red and orange leaf fur, frost-edged red maple leaf wings, small wooden antlers with icicles, bushy fox tail.",
 'BSR': "Charcoal armadillo dragon: rounded back of black burnt bark hide with glowing red embers in the cracks, burnt branch horns, few green sprouts, wings like charred leaves with orange edges, segmented natural tail.",
 'BOG': "Aurora dragon: graceful deep midnight blue swan-neck dragon, wings and mane made of flowing green pink and violet aurora light, ice antlers, star freckles, long ribbon tail.",
 'BOR': "Meteor dragon: huge muscular dark rocky dragon with cratered skin and glowing orange cracks, flaming violet and orange comet crest, jagged dark wings with orange membrane, tail tip glowing like an ember.",
 'BGR': "Tempered dragon: smooth blue-grey slate scales with edges glowing hot orange, pale frost on the shoulders, sharp swept-back natural horns, long pointed wings with orange to ice blue membrane, soft steam, ridged tail.",
 'MSO': "Monsoon dragon: long-necked emerald and blue peacock dragon, heavy rain cloud on the shoulders, wide banana leaf wings with water drops, small yellow lightning whiskers, peacock tail.",
 'MSG': "Tundra mammoth dragon: shaggy brown and grey-green lichen fur, curved ivory tusks, small trunk-like snout, snow patches, small red berries, furry wings, short tufted tail.",
 'MSR': "Coral reef dragon: broad turquoise dragon carrying a colorful reef of pink, orange and purple branching corals and green seaweed growing on the back, ray fish wings, big crab-like claws, seahorse tail.",
 'MOG': "Black ice dragon: sharp angular dark blue dragon with clear glossy ice growing on its scales, violet light glowing under the ice, long needle horns, shard-edged icy wings, long thin tail.",
 'MOR': "Storm shark dragon: dark grey shark-headed dragon with rough stone-like skin, blue glowing gills, violet glowing stripes, fin-shaped wings, tall dorsal fin, shark tail.",
 'MGR': "Glacier moraine dragon: giant sloth-like dragon with rough grey stone skin veined with blue glacier ice, bare smooth forearms and hands, waterfall-like icy beard, boulders on the back, wide flat stone wings with icy membrane, heavy plow tail.",
 'SOG': "Equinox deer dragon: half spring green half winter white fur and scales, big branching antlers, one side with blossoms the other with snow, wings half leaves half frost feathers, soft violet glow, leafy tail.",
 'SOR': "Petrified lightning dragon: tall reptile body fully covered with rough sandy bark scales, long scaly snout, scaly belly, branching lightning-shaped horns, wide wings with branch bones and green leaves, yellow glowing cracks, root tail.",
 'SGR': "Stone flower dragon: pale grey marble dragon with carved stone flowers and mint green ivy, wings like marble petals, calm noble face, pale blue frost, tail ending in a stone lily.",
 'OGR': "Stalactite bat dragon: huge-eared cave bat dragon, dark slate body with hanging pale blue stalactites on arms and wings, violet glowing eyes and crystals, spiked tail.",
 'BMSOGR': "Legendary first dragon: majestic ivory white dragon, six natural horns, scales shimmering from red to blue, green, violet, ice blue and amber along the body, enormous iridescent rainbow gradient wings, long flowing mane, long majestic tail.",
}
V = {'f': "seen exactly from the front, facing the viewer, symmetrical, both eyes visible, chest and belly visible, tail curling out on the left side.",
 'p': "strict side profile view, the dragon is walking toward the right edge of the image, only one eye visible, snout pointing right, tail pointing left, both arms and both legs visible one in front of the other.",
 'q': "rear three-quarter view seen from behind, the dragon walks away from the viewer toward the upper right, we see its back, the back of its head, the back of the wings and its one tail in the foreground, one arm visible on each side of the body, face not visible.",
 'b': "seen exactly from behind, the dragon walks away from the viewer, we see only its back, the back of its head and horns, the back of both wings, and the tail coming toward the viewer, one arm visible on each side of the body, no face, no belly."}
# précisions par espèce quand la vue seule ne suffit pas (l'aile de feu est du côté droit du dragon)
VX = {('BG', 'f'): "The character is smaller in the frame with a very wide margin. The wing on the left of the image is red flame, the wing on the right of the image is pale blue ice. The tail tip is bare, no fire.", ('BG', 'p'): "The near wing is the red flame wing with lava cracks. Exactly two legs. The tail tip is bare, no fire.",
 ('BG', 'q'): "No loose flames, smaller in the frame. The wing on the right of the image is the red flame wing, the wing on the left of the image is the pale blue ice wing.", ('BG', 'b'): "The wing on the right of the image is the red flame wing, the wing on the left of the image is the pale blue ice wing.",
 ('OR', 'q'): "The single tail sweeps to the lower left of the image and ends in a violet tuft; the lower right of the image is empty.", ('SO', 'q'): "The single tail sweeps to the left of the image with the glowing yellow bud attached at its tip; the lower right of the image is empty. Exactly two feet in total.",
 ('SO', 'b'): "The single tail curves to the right of the image with the glowing yellow bud attached at its tip.", ('GR', 'p'): "The character is smaller in the frame with a very wide margin, walking pose with one near leg in front and one far leg behind, nothing between or behind them, two feet only.", ('MS', 'q'): "Bare green scaly lower back, no belt, no skirt, no leaves around the waist.",
 ('BMG', 'b'): "The single tail sweeps to the right of the image in one smooth curve and ends in white smoke. No horns, only dark pointed ears.", ('BMR', 'b'): "No smoke. A row of brown spikes runs from the top of the orange spotted head along the whole spine. The single tail sweeps to the right in one smooth curve.", ('BMR', 'p'): "The character is smaller in the frame with a very wide margin, the whole tail is far from the edge.",
 ('MSO', 'b'): "Exactly one tail, sweeping to the right of the image, ending in peacock feathers.", ('MG', 'f'): "The character is smaller in the frame with a very wide margin around the wings.", ('MG', 'b'): "The character is smaller in the frame with a very wide margin around the wings. One single tail.",
 ('S', 'b'): "The tail is one continuous piece attached to the body, ending in a leafy vine tip.", ('O', 'q'): "The yellow lightning-shaped fin is attached to the end of the tail.", ('M', 'b'): "The tail curves to the right of the image and ends in a pale blue fish fin."}
P = ("The exact same dragon character as in the reference image: same colors, same scales, same horns, same wings, same proportions, same art style, still a wild bare beast with empty claws. Only the camera angle changes: %s "
     "Full body, wings spread, centered with margin, plain empty %s background, no ground, no shadow, no text, one single dragon. "
     "Complete correct anatomy: exactly one head, two arms with clawed hands, two legs with clawed feet, two whole wings and one single tail visible to its very tip, the entire body inside the frame with wide empty margin around it. ")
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
            if v == 'd': img = appel(dict(prompt=E[d] + ' ' + S % fond(d), width=1024, height=1024, seed=graine))
            elif os.path.exists(f'{D}/v_{d}_d.png'): img = appel(dict(prompt=P % (V[v] + ' ' + VX.get((d, v), 'The tail is one continuous piece attached to the body.'), fond(d)), width=512, height=512, seed=graine), f'{D}/v_{d}_d.png')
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
    s = None; out = os.path.join(ROOT, 'js', 'vues.js'); M = json.loads(re.search(r'= (\{.*\});', open(out).read()).group(1))
    for n in ids:
        if not all(os.path.exists(f'{D}/v_{n}_{v}.png') for v in 'dfpqb'): print('incomplet', n); continue
        M[n] = {}; I = {}
        for v in 'dfpqb':
            im = Image.open(f'{D}/v_{n}_{v}.png').convert('RGB'); T = im.width; R = np.array(im); C = R.copy(); g = f'{D}/a_{n}_{v}.png'
            if not os.path.exists(g) or os.path.getmtime(g) < os.path.getmtime(f'{D}/v_{n}_{v}.png'): remove(im, session=s or (s := new_session('isnet-general-use'))).getchannel('A').save(g)
            a = np.array(Image.open(g)).astype(float)
            # fond uni estimé par une surface lisse, puis écart de couleur : récupère les ailes que la découpe a mangées et rouvre les jours oubliés
            yy, xx = np.mgrid[0:T, 0:T] / T * 2 - 1; B_ = np.stack([np.ones((T, T)), xx, yy, xx * yy, xx ** 2, yy ** 2, xx ** 3, yy ** 3, xx * xx * yy, xx * yy * yy], -1); F_ = R.astype(float); ok = ~nd.binary_dilation(a > 20, iterations=T // 60)
            for _ in range(5):
                ii = np.argwhere(ok)[::max(1, T // 128)]; co = np.linalg.lstsq(B_[ii[:, 0], ii[:, 1]], F_[ii[:, 0], ii[:, 1]], rcond=None)[0]; fo = B_ @ co; df = np.abs(F_ - fo).max(-1); ok = ok & (df < 14)
            dd = F_ - fo; chroma = np.abs(dd - dd.mean(-1, keepdims=True)).max(-1) * 1.6; sol = np.clip((yy - .3) / .15, 0, 1); K = nd.gaussian_filter(df * (1 - sol) + chroma * sol, T / 1024); K = np.clip((K - 15) / 22, 0, 1) * 255
            lb, c = nd.label((K > 90) | (a > 140)); gros = np.bincount(lb.ravel()); gros[0] = 0; K[lb != gros.argmax()] = 0; a = np.maximum(a, K)
            vu = nd.uniform_filter(df, 5) < 7; lb, c = nd.label(vu & (a > 20)); gros = np.bincount(lb.ravel()); jour = nd.binary_dilation((lb > 0) & (gros[lb] > 260 * (T / 1024) ** 2), iterations=1); a[jour] = 0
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
