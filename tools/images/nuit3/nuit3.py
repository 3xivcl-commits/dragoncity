# CF_ACCOUNT_ID=... python3 nuit3.py DOSSIER [lot ...] : peint les corrections demandées (saute ce qui existe déjà)
# Rosegel, Aimantaure, Quartzile (src/SG OR GR), Thermidrac, Voltanguille : dessin de base, rien à peindre
# lots : retouche, pose, refaire (ordre de priorité), puis apex IMAGE_DE_BRAISILLON_CHOISIE
import os, sys, importlib.util
from concurrent.futures import ThreadPoolExecutor
ICI = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('e', ICI + '/../especes.py'); e = importlib.util.module_from_spec(sp); sp.loader.exec_module(e)
G = (7, 11, 17)
K = "Retouch this picture lightly. Keep everything exactly as it is: the same dragon, same pose, same head, same bright colors, %s. Blend all parts smoothly with natural shading. Detailed polished 3D game art. Plain flat background of the same color."
AILES = '; it stands on four legs, and two open wings grow from its back, one on each side'
RETOUCHE = {
 'MR': 'cracked brown mud skin, catfish whiskers, blue wings, light blue plated belly, thick tail that tapers to a pointed tip',
 'R': 'rocky brown scales, small orange wings' + AILES, 'SR': 'bark brown scales, green moss, green wings' + AILES,
 'GL': 'white scales, golden belly, ice horns, blue feather wings' + AILES, 'RL': 'white scales, crystals on the back, glowing golden wings' + AILES,}
F = "The same dragon character as in the picture, same head, same colors, in a new pose, three quarter view from the front, body turned toward the viewer. %s Detailed polished 3D game art, entire creature inside the frame with wide margin, plain flat %s background."
q = "It stands proudly on four strong legs, chest facing the viewer, head turned to the right. Two big symmetrical wings are wide open on the left and on the right side of the body, both completely visible. One tail curves out on the left. "
s = "Its long body stands upright at the front, then lies on the ground in one simple open S curve going to the left, getting thinner and thinner until one pointed tail tip, completely visible. "
POSE = {
 'M': (s + 'Turquoise scales, orange belly plates, pink and violet fins on the head, a fan shaped fin at the tail tip.', 'light grey'),
 'L': (s + 'Golden scales, cream belly, two wide open golden wings, two arms with claws.', 'dark blue'),
 'MN': (s + 'Dark navy scales with glowing cyan spots, cyan belly, two wide open cyan wings, two arms with claws.', 'light grey'),
 'R': (q + 'Small orange wings, rocky brown scales, stones on the back.', 'light grey'), 'SR': (q + 'Green wings, brown bark scales, green moss.', 'light grey'),
 'GL': (q + 'Light blue feather wings, white scales, golden belly.', 'dark burgundy'), 'RL': (q + 'Glowing golden wings, white scales, crystals on the back.', 'dark blue')}
R = "3D game character render of a fantasy dragon, three quarter view facing right. %s Belly of wide horizontal reptile plates. Elegant dragon head with a long narrow snout. Detailed polished 3D game art, entire creature inside the frame with wide margin, plain flat %s background."
REFAIRE = {
 'B': [(R % ("A powerful fire dragon standing upright, deep crimson scales, two huge bright red wings spread wide on both sides, two strong arms with claws, two legs, dark grey belly, glowing lava cracks on the shoulders and thighs, one long tail ending in a flame. The head: two long black horns swept straight back, small fangs, sharp brow ridges, spikes along the jaw, a mane of fire running down the neck.", 'light grey'), None),
       ("The same crimson fire dragon as in the picture, same body, same pose, same red wings, same lava cracks and flame tail. Its head has two long black horns swept straight back, a long narrow snout, sharp brow ridges, small fangs, a mane of fire down the neck. Detailed polished 3D game art, plain flat light grey background.", 'B0')],
 'GN': [(R % ("An elegant blizzard night dragon, dark midnight blue scales, thick snow white mane around the neck, two long pale ice horns, two huge dark wings with frosty white edges spread wide on both sides, two arms with claws, two legs, one long tail with a white furry tip, glowing white eyes.", 'dark burgundy'), None),
        (F % (q + 'Dark wings with frosty white edges, thick white mane, dark blue scales, ice horns, all four paws flat on the ground.', 'dark burgundy'), 'GN0')],
 'ML': [("Keep this same pearl white dragon with rainbow pastel scales, long antler-like horns, pink ears, and the big rainbow fins along the tail. Its long ribbon body floats in one clean continuous S curve, same thickness, solid all along, from the neck to one thin tail tip. Four small clawed legs: two at the front under the chest, two at the back. Detailed polished 3D game art, plain flat dark blue background.", 'ML0')],
 'N': [(R % ("A black and purple bat dragon, sleek night predator. Its two arms are its two huge wings, as in a bat: each wing ends at the wrist with a clawed hand resting on the ground, and the violet membrane stretches from the long fingers to the flank. It crouches on two back legs and its two wing hands, four limbs in total. Glowing white eyes, long curved horns, torn membrane edges, thin whip tail.", 'light grey'), None),
       ("The same dark purple dragon as in the picture with a fiercer head: longer horns, glowing white eyes, row of spikes on the neck, black scales with violet glow, torn bat wings wide open, a clawed hand at each wing wrist, two back legs, long whip tail. Detailed polished 3D game art, plain flat light grey background.", 'N0')],
 'BL': [(R % ("A majestic sun dragon, slender and athletic, golden orange scales with glowing edges, a crown of long flame spikes around the head like sun rays, two huge wings made of golden sunlight with flame edges spread wide on both sides, two arms with claws at its sides, two powerful legs, one long tail ending in a burning flame. Fierce noble look.", 'dark blue'), None),
        ("The same sun dragon as in the picture, older, fiercer and more slender, longer neck, flame mane like sun rays, bigger blazing wings wide open, sharp scales with glowing edges, long tail ending in a flame. Detailed polished 3D game art, plain flat dark blue background.", 'BL0')]}
APEX = "Transform this dragon into its final ancient form, same species, same elegant long narrow dragon head, far more impressive: gigantic wings twice as large with glowing torn edges, almost black obsidian scales split by wide rivers of bright lava, very long horns swept back, burning spikes along the neck and back, blazing mane of fire, white hot eyes, longer claws, huge flame at the tail tip. Entire dragon inside the frame with wide margin. Detailed polished 3D game art, plain flat light grey background."
src = lambda k: f'{ICI}/src/{k}.webp'
def lot(n, x=None):
    if n == 'retouche': return [(f'retouche{i+1}', k, g, K % t, [src(k)]) for i, g in enumerate(G) for k, t in RETOUCHE.items()]
    if n == 'pose': return [(f'pose{i+1}', k, g, F % t, [src(k + '0')]) for i, g in enumerate(G) for k, t in POSE.items()]
    if n == 'refaire': return [(f'refaire{"ab"[j]}{i+1}', k, g, c, [src(r)] if r else None) for i, g in enumerate(G) for k, v in REFAIRE.items() for j, (c, r) in enumerate(v)]
    return [(f'apex{i+1}', 'B', g, APEX, [x]) for i, g in enumerate(G)]
if __name__ == '__main__':
    D, *a = sys.argv[1:]; stop = []
    T = lot('apex', a[1]) if a[:1] == ['apex'] else [t for n in a or ['retouche', 'pose', 'refaire'] for t in lot(n)]
    def un(t):
        d, k, g, c, r = t; o = f'{D}/{d}/v_{k}_d.png'; os.makedirs(os.path.dirname(o), exist_ok=True)
        if stop or os.path.exists(o): return
        try: open(o, 'wb').write(b) if (b := e.appel(dict(prompt=c, width=1024, height=1024, seed=g), r)) else None
        except e.Quota: stop.append(1)
        except Exception as x: print(d, k, repr(x)[:150])
    with ThreadPoolExecutor(8) as p: list(p.map(un, T))
    print(sum(os.path.exists(f'{D}/{t[0]}/v_{t[1]}_d.png') for t in T), 'images sur', len(T), '(réserve vide)' if stop else '')
