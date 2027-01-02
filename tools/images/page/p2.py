import json,re
H=re.search(r"H='''(.*?)'''",open('p.py').read(),re.S).group(1)
def r(a,b):
    global H;assert a in H,a;H=H.replace(a,b)
r('ancien ou nouveau ?','les dragons de la nuit');r('Ancien ou nouveau ?','Les dragons de cette nuit')
H=re.sub(r"<p>Touche le dessin.*?</p>","<p>Touche le dessin pour le garder, ou « À refaire » s'il ne te plaît pas. Quand il y a deux versions, touche ta préférée. Dans « Description », écris ce que tu veux changer. Quand tu as fini, copie tes choix et colle-les dans notre discussion.</p>",H)
H=re.sub(r'<h2>Les 21.*?</main>','<h2>Deux versions : laquelle ?</h2><div class="g" id="a"></div><h2>Une seule version</h2><div class="g" id="b"></div></main>',H,flags=re.S)
r("'choix'","'choix2'");r("'notes'","'notes2'")
H=re.sub(r"\$\{x\.o\?`<button class=\"i\" data-v=\"ancien\">.*?Je garde'\}</button></div>","${x.i.map((s,j)=>`<button class=\"i\" data-v=\"${x.i.length>1?'AB'[j]:'garde'}\">${im(s,x.n+(x.i.length>1?', version '+'AB'[j]:''))}${x.i.length>1?'Version '+'AB'[j]:'Je garde'}</button>`).join('')}</div>",H)
r("x.o?'':' u'","x.i.length>1?'':' u'");r("x.o?'a':'b'","x.i.length>1?'a':'b'")
r("[['nouveau','Nouveau'],['ancien','Ancien'],","[['garde','Je garde'],['A','Version A'],['B','Version B'],");r("garde la tête de l'ancien","corps plus sombre")
H=H.replace('\\\\','\\')
open('index.html','w').write(H.replace('__D__',json.dumps(json.load(open('d2.json')),ensure_ascii=False)))
