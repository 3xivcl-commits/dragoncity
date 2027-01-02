import json
import re
D=json.load(open('d.json'))
T=dict((a,b) for a,b in re.findall(r"^  \w+: sp\('([^']+)'.*?'((?:[^'\\]|\\.)*)'\)?,?$",open('/home/user/dragoncity/js/data.js').read(),re.M))
for x in D:x['t']=T.get(x['n'],'').replace("\\'","'")
print(D[0]['t'],'|',sum(1 for x in D if not x['t']))
H='''<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mélandrake : ancien ou nouveau ?</title><style>
:root{color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#e6d9ba;color:#4a2d18;font:16px/1.45 system-ui,sans-serif;padding:20px 12px 150px}
main{max-width:1180px;margin:auto}h1{font-size:26px;margin:0 0 4px}h2{font-size:19px;margin:28px 0 10px}p{margin:0 0 12px;max-width:65ch}
.g{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr))}.c{background:#f8f0dd;border-radius:14px;padding:12px}
.c h3{margin:0 0 8px;font-size:18px;text-align:center}.d{display:grid;grid-template-columns:1fr 1fr;gap:8px}.d.u{grid-template-columns:1fr}
button{font:600 15px system-ui,sans-serif;color:inherit;border:3px solid transparent;border-radius:10px;background:#eee1c3;cursor:pointer;min-height:44px;padding:6px 8px;width:100%}
.i{display:flex;flex-direction:column;align-items:center;gap:6px}.i img{width:100%;height:150px;object-fit:contain}.r{margin-top:8px}
button[aria-pressed=true]{border-color:#2f7d32;background:#dcebc8}.r[aria-pressed=true]{border-color:#b3401f;background:#f5d3c4}button:focus-visible{outline:3px solid #1d5fa8;outline-offset:2px}
label{display:block;margin-top:10px;font-weight:600;font-size:15px}label textarea{display:block;width:100%;min-height:68px;margin-top:4px;padding:8px;border:1px solid #a98d68;border-radius:10px;background:#fffaf0;color:inherit;font:16px/1.4 system-ui,sans-serif;resize:vertical}.h{text-align:center;font-size:15px;margin:0 auto 10px}
footer{position:fixed;inset:auto 0 0;background:#4a2d18;color:#fff;padding:12px;display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap}
footer button{width:auto;background:#ffc53d;color:#4a2d18;padding:6px 18px}#t{width:100%;max-width:1180px;height:90px;font:14px system-ui}
</style></head><body><main><h1>Ancien ou nouveau ?</h1><p>Touche le dessin que tu préfères. Si aucun ne te plaît, touche « À refaire ». Dans « Description », écris ce que tu veux garder, changer ou ajouter. Quand tu as fini, copie tes choix et colle-les dans notre discussion.</p>
<h2>Les 21 dragons repeints</h2><div class="g" id="a"></div><h2>Les 15 tout nouveaux dessins</h2><p>Ceux-là n'avaient pas encore de dessin à eux.</p><div class="g" id="b"></div></main>
<footer><span id="n" aria-live="polite"></span><button id="k">Copier mes choix</button><textarea id="t" hidden readonly aria-label="Tes choix"></textarea></footer><script>
const D=__D__,$=i=>document.getElementById(i);let C={},N={};const save=()=>{try{localStorage.setItem('choix',JSON.stringify(C));localStorage.setItem('notes',JSON.stringify(N))}catch(e){}};try{C=JSON.parse(localStorage.getItem('choix'))||{};N=JSON.parse(localStorage.getItem('notes'))||{}}catch(e){}
const im=(s,a)=>`<img src="${s}" alt="${a}">`;
for(const x of D){const e=document.createElement('article');e.className='c';e.innerHTML=`<h3>${x.n}</h3>${x.t?`<p class="h">${x.t}</p>`:''}<div class="d${x.o?'':' u'}">${x.o?`<button class="i" data-v="ancien">${im(x.o,x.n+', ancien dessin')}Ancien</button>`:''}<button class="i" data-v="nouveau">${im(x.w,x.n+', nouveau dessin')}${x.o?'Nouveau':'Je garde'}</button></div><button class="r" data-v="refaire">À refaire</button><label>Description<textarea maxlength="400" placeholder="Ex. : ailes plus grandes, garde la tête de l'ancien"></textarea></label>`;const z=e.querySelector('textarea');z.value=N[x.n]||'';z.oninput=()=>{N[x.n]=z.value;save();maj()};
e.onclick=v=>{const b=v.target.closest('button');if(!b)return;C[x.n]===b.dataset.v?delete C[x.n]:C[x.n]=b.dataset.v;save();maj()};x.e=e;$(x.o?'a':'b').append(e)}
const note=n=>(N[n]||'').trim().replace(/\\s+/g,' ');const txt=()=>[['nouveau','Nouveau'],['ancien','Ancien'],['refaire','À refaire']].map(([v,t])=>[t,D.filter(x=>C[x.n]===v).map(x=>x.n)]).concat([['Pas choisi',D.filter(x=>!C[x.n]).map(x=>x.n)]]).filter(x=>x[1].length).map(([t,l])=>t+' : '+l.join(', ')).concat(D.some(x=>note(x.n))?['','Descriptions :',...D.filter(x=>note(x.n)).map(x=>x.n+' : '+note(x.n))]:[]).join('\\n');
function maj(){for(const x of D)for(const b of x.e.querySelectorAll('button'))b.setAttribute('aria-pressed',C[x.n]===b.dataset.v);$('n').textContent=D.filter(x=>C[x.n]).length+' choix sur '+D.length;$('t').value=txt()}
$('k').onclick=async()=>{let ok=0;try{await navigator.clipboard.writeText(txt());ok=1}catch(e){}if(!ok){$('t').hidden=false;$('t').select();try{ok=document.execCommand('copy')}catch(e){}}$('k').textContent=ok?'Copié':'Copie le texte ci-dessous';setTimeout(()=>$('k').textContent='Copier mes choix',2500)};maj()
</script></body></html>'''
open('index.html','w').write(H.replace('__D__',json.dumps(D,ensure_ascii=False)))
