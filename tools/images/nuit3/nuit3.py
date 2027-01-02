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
 'M': 'sea serpent, turquoise scales, orange belly plates, pink and violet head fins, one long tail that comes around the front and ends on the left with a small fin',
 'L': 'golden scales, cream belly, two open golden wings, two arms, one long snake tail that comes around the front and ends on the left in a thin pointed tip',
 'MN': 'dark navy scales with glowing cyan spots, cyan belly, two open cyan wings, two arms, one long snake tail that comes around the front and ends on the left in a thin pointed tip',
 'ML': 'pearl white dragon with pastel rainbow scales, one single solid body, four small legs, big rainbow fins along one long curved tail',
 'MR': 'cracked brown mud skin, catfish whiskers, blue wings, light blue plated belly, thick tail that tapers to a pointed tip',
 'GN': 'dark blue scales, white mane, icy horns, dark wings with frosty edges, two slender front legs each with three clawed fingers spread like a hand lying flat on the ground plus one clawed thumb on the inner side, the two hands mirror each other, four paws flat on the ground' + AILES,
 'R': 'rocky brown scales, small orange wings' + AILES, 'SR': 'bark brown scales, green moss, green wings' + AILES,
 'GL': 'white scales, golden belly, ice horns, blue feather wings' + AILES, 'RL': 'white scales, crystals on the back, glowing golden wings' + AILES,}
F = "The same dragon character as in the picture, same head, same colors, in a new pose, three quarter view from the front, body turned toward the viewer. %s Detailed polished 3D game art, entire creature inside the frame with wide margin, plain flat %s background."
q = "It stands proudly on four strong legs, chest facing the viewer, head turned to the right. Two big symmetrical wings are wide open on the left and on the right side of the body, both completely visible. One tail curves out on the left. "
POSE = {
 'R': (q + 'Small orange wings, rocky brown scales, stones on the back.', 'light grey'), 'SR': (q + 'Green wings, brown bark scales, green moss.', 'light grey'),
 'GL': (q + 'Light blue feather wings, white scales, golden belly.', 'dark burgundy'), 'RL': (q + 'Glowing golden wings, white scales, crystals on the back.', 'dark blue')}
R = "3D game character render of a fantasy dragon, three quarter view facing right. %s Belly of wide horizontal reptile plates. Elegant dragon head with a long narrow snout. Detailed polished 3D game art, entire creature inside the frame with wide margin, plain flat %s background."
REFAIRE = {
 'B': [(R % ("A powerful fire dragon standing upright, deep crimson scales, two huge bright red wings spread wide on both sides, two strong arms with claws, two legs, dark grey belly, glowing lava cracks on the shoulders and thighs, one long tail ending in a flame. The head: two long black horns swept straight back, small fangs, sharp brow ridges, spikes along the jaw, a mane of fire running down the neck.", 'light grey'), None),
       ("The same crimson fire dragon as in the picture, same body, same pose, same red wings, same lava cracks and flame tail. Its head has two long black horns swept straight back, a long narrow snout, sharp brow ridges, small fangs, a mane of fire down the neck. Detailed polished 3D game art, plain flat light grey background.", 'B0')],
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
