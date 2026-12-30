import * as THREE from './three.module.js';
const $=(s)=>document.querySelector(s),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const BIO={prairie:['Prairie','#ffffff','#2c7f86',1,'#9bd45c'],cendre:['Volcan','#ffd9bd','#a8481e',1,'#b9835a'],glacier:['Neige','#eef6ff','#6fa9cc',1.05,'#e9f5ff'],foudre:['Orage','#cfc0ff','#3a2a68',.9,'#8a90a8']};
const NAMES={coeur:'Cœur de caldeira',creuset:'Creuset',couvoir:'Couvoir',nid:'Nid',puits:'Puits',coffre:'Coffre',perchoir:'Perchoir',obelisque:'Obélisque'};
const LAY=[['coeur',0,0],['creuset',-1,2],['couvoir',2,0],['nid',2,-2],['puits',-2,0],['perchoir',0,-2],['coffre',-2,2],['obelisque',1,1],['puits',-3,1],['perchoir',-3,3],['nid',3,-2],['perchoir',3,-0],['obelisque',-1,-1]];
const R=new THREE.WebGLRenderer({canvas:$('#c'),antialias:true,powerPreference:'low-power'});R.setPixelRatio(Math.min(3,devicePixelRatio));R.shadowMap.enabled=true;R.toneMapping=THREE.NoToneMapping;R.shadowMap.autoUpdate=false;
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.1,200),L=new THREE.TextureLoader();
const tc={};const tex=(n)=>{const t=tc[n]||=L.load('img/'+n+'.webp');t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
const sun=new THREE.DirectionalLight('#fff',2.6);sun.position.set(-7,11,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9});const amb=new THREE.HemisphereLight('#fff','#222',1.1);S.add(sun,amb);
const isl=new THREE.Group();S.add(isl);const q3=Math.sqrt(3),pos=(q,r)=>[q3*(q+r/2),r*1.5];
const top=tex('t_herbe'),side=tex('t_terre');for(const t of[top,side])t.wrapS=t.wrapT=THREE.RepeatWrapping;side.repeat.set(4,1.1);
const top3=new THREE.MeshStandardMaterial({map:top,roughness:.95});const topM=new THREE.MeshStandardMaterial({map:top,roughness:.95}),top2=new THREE.MeshStandardMaterial({map:top,roughness:.95}),sideM=new THREE.MeshStandardMaterial({map:side,roughness:1});
for(let q=-4;q<=4;q++)for(let r=-4;r<=4;r++){if(Math.abs(q+r)>4)continue;const rim=Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))>3;const[x,z]=pos(q,r),h=1.5,g=new THREE.CylinderGeometry(rim?1.01:.985,rim?1.01:.985,h,6);
 const P=g.attributes.position,U=g.attributes.uv,N=g.attributes.normal;for(let i=0;i<P.count;i++)if(N.getY(i)>.9)U.setXY(i,(x+P.getX(i))*.21,(z+P.getZ(i))*.21);
 const m=new THREE.Mesh(g,[sideM,((q-r)%3+3)%3?((q-r)%3+3)%3>1?topM:top2:top3,sideM]);m.position.set(x,-h/2+(rim?-.12:0),z);m.castShadow=m.receiveShadow=true;isl.add(m)}
const sol=new THREE.Mesh(new THREE.CircleGeometry(6.93,6),new THREE.MeshBasicMaterial({color:'#2b2a22'}));sol.rotation.x=-Math.PI/2;sol.position.y=-.16;isl.add(sol);
// ---------- L'étendue autour de l'île et l'horizon ----------
const SEA=-.42,CZ=57,RAD=70.5; // niveau de l'eau, centre et rayon de l'horizon
// Distance à la rive, calculée une fois pour toutes sur une petite image
const shore=(()=>{const n=192,D=new Uint8Array(n*n*4),C=[];for(let q=-4;q<=4;q++)for(let r=-4;r<=4;r++)if(Math.abs(q+r)<=4)C.push(pos(q,r));
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const X=(i+.5)/n*24-12,Z=(j+.5)/n*24-12;let m=9;for(const[a,b]of C){const u=Math.abs(X-a),v=Math.abs(Z-b);if(u+v>m+4)continue;const e=Math.max(u-.875,u*.5+v*.866-.875);if(e<m)m=e}D[(j*n+i)*4]=Math.max(0,Math.min(1,m/4))*255;D[(j*n+i)*4+3]=255}
 const t=new THREE.DataTexture(D,n,n);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t})();
const cells=(()=>{const n=512,K=8,D=new Uint8Array(n*n*4),P=[];let a=77;const r=()=>(a=a*16807%2147483647)/2147483647;for(let i=0;i<K*K;i++)P.push([.12+r()*.76,.12+r()*.76,r()]);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const X=i/n*K,Y=j/n*K,I=X|0,J=Y|0;let A=9,B=9,id=0;for(let y=-1;y<2;y++)for(let x=-1;x<2;x++){const c=P[(J+y+K)%K*K+(I+x+K)%K],u=I+x+c[0]-X,v=J+y+c[1]-Y,d=u*u+v*v;if(d<A){B=A;A=d;id=c[2]}else if(d<B)B=d}A=Math.sqrt(A);B=Math.sqrt(B);const o=(j*n+i)*4;D[o]=Math.min(1,A)*255;D[o+1]=Math.min(1,B-A)*255;D[o+2]=id*255;D[o+3]=255}
 const t=new THREE.DataTexture(D,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t})();
const C3=(h)=>new THREE.Color().setStyle(h,THREE.LinearSRGBColorSpace);
const sea=new THREE.Mesh(new THREE.CircleGeometry(RAD+1,128),new THREE.ShaderMaterial({uniforms:{t:{value:0},mode:{value:0},s:{value:shore},v:{value:cells},deep:{value:C3('#1ba7b5')},shal:{value:C3('#fff')},line:{value:C3('#fff')},far:{value:C3('#fff')}},
vertexShader:'varying vec2 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}',
fragmentShader:`varying vec2 w;uniform float t,mode;uniform sampler2D s,v;uniform vec3 deep,shal,line,far;
vec3 cell(vec2 p,float k){return texture2D(v,(p+vec2(t*.12,t*.07)*k)/8.).rgb;}
void main(){vec2 q=(w+12.)/24.;float d=(q.x<0.||q.y<0.||q.x>1.||q.y>1.)?4.:texture2D(s,q).r*4.;
 vec2 e=(w+vec2(-.45,.3)+12.)/24.;float sh=(e.x<0.||e.y<0.||e.x>1.||e.y>1.)?4.:texture2D(s,e).r*4.;
 float R=length(w-vec2(0.,57.)),fa=smoothstep(61.,70.,R);
 vec2 W=w+.16*sin(w.yx*1.7+t*.9)+.07*sin(w.yx*4.1-t*1.3);vec3 c;
 vec3 A=cell(W*.85,.6);
 if(mode<.5||mode>2.5){ // eau
  c=mix(shal,deep,smoothstep(0.,2.6,d));vec3 B=cell(W.yx*.42+7.,-.8);
  c=mix(c,line,(1.-smoothstep(.02,.075,A.y))*.3*(1.-fa));c=mix(c,line,(1.-smoothstep(.02,.05,B.y))*.16*(1.-fa));
  if(mode>2.5)c+=line*.5*pow(max(0.,sin(A.z*40.+t*1.3)),24.)*(1.-smoothstep(.0,.16,A.x));
 }else if(mode<1.5){ // lave : plaques sombres qui dérivent
  vec3 B=cell(W*.5+3.,.22);float pl=smoothstep(.1,.24,B.y)*step(.42,B.z)*smoothstep(.5,1.1,d);
  c=mix(shal,deep,smoothstep(0.,2.2,d)*.8+.2*sin(W.x*.8+t*.4)*sin(W.y*.7));c=mix(c,line,(1.-smoothstep(.03,.14,A.y))*.55);c=mix(c,vec3(.30,.13,.12)+.06*A.x,pl*.92);
 }else{ // glace : banquise qui flotte
  c=mix(shal,deep,smoothstep(0.,2.6,d));c=mix(c,line,(1.-smoothstep(.02,.07,A.y))*.22*(1.-fa));
  vec3 B=cell(w*.36+5.,.12),B2=cell(w*.36+vec2(5.,4.93),.12);float g=step(.52,B.z)*smoothstep(1.,1.5,d),g2=step(.52,B2.z)*smoothstep(1.,1.5,d);
  c=mix(c,vec3(.50,.72,.86),g2*smoothstep(.13,.16,B2.y));c=mix(c,vec3(.95,.98,1.),g*smoothstep(.13,.16,B.y));
 }
 c*=1.-.28*(1.-smoothstep(0.,.35,sh));
 float n=.06*sin(w.x*5.+t)+.06*sin(w.y*6.-t*1.2),f=1.-smoothstep(.10,.16,d+n);
 float r2=fract(t*.16),o=r2*1.1+.15;f=max(f,(1.-smoothstep(.02,.07,abs(d+n-o)))*(1.-r2)*.7);
 c=mix(c,line,f*(mode>.5&&mode<1.5?.8:.9));c=mix(c,far,fa*.9);gl_FragColor=vec4(c,1.);}`}));
sea.rotation.x=-Math.PI/2;sea.position.set(0,SEA,CZ);S.add(sea);
// Panorama courbe, planté derrière l'eau : il appartient au monde, il ne suit pas l'écran
const PH=7.6,arc=1.5,wall=new THREE.Mesh(new THREE.CylinderGeometry(RAD,RAD,PH,72,1,true,Math.PI-arc/2,arc),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,uniforms:{m:{value:null},v0:{value:.3},sky:{value:C3('#fff')},rep:{value:RAD*arc/PH}},
vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec2 u;uniform sampler2D m;uniform float v0,rep;uniform vec3 sky;void main(){float H=1.-v0;vec2 p=vec2((u.x-.5)*rep*H/2.4+.27,v0+u.y*H);vec4 c=texture2D(m,p);
 c.rgb=mix(c.rgb,sky,smoothstep(.62,.93,u.y));gl_FragColor=vec4(c.rgb,smoothstep(0.,.045,u.y));}`}));
wall.position.set(0,SEA+PH/2,CZ);wall.renderOrder=0;S.add(wall);
// mode, profond, rive, écume, lointain, ciel (bas), ciel (haut), ligne d'eau dans l'image
const WORLD={prairie:[0,'#1fb0bd','#7fe6d6','#ffffff','#3ccdcf','#99e0f8','#4fb4e8',.27],cendre:[1,'#f0641a','#ffb03a','#ffe27a','#f58a4a','#f9ba8e','#e0705a',.115],glacier:[2,'#4b9fd0','#a9e2f4','#ffffff','#86bbdd','#afd4e3','#6aa9dc',.24],foudre:[3,'#2a2170','#5a45b8','#b9a2ff','#1c1748','#2a1a43','#120b26',.3]};
const skies={};function world(k){const[mode,deep,shal,line,far,lo,hi,v0]=WORLD[k],u=sea.material.uniforms,v=wall.material.uniforms;u.mode.value=mode;for(const[a,b]of[['deep',deep],['shal',shal],['line',line],['far',far]])u[a].value.copy(C3(b));
 const m=tc['h_'+k]||=L.load('img/h_'+k+'.webp');m.wrapS=THREE.MirroredRepeatWrapping;v.m.value=m;v.v0.value=v0;v.sky.value.copy(C3(lo));
 S.background=skies[k]||=(()=>{const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,hi);g.addColorStop(.3,lo);g.addColorStop(1,lo);x.fillStyle=g;x.fillRect(0,0,4,256);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})()}

const blobT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,4,32,32,31);g.addColorStop(0,'rgba(0,0,0,.75)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const blob=(x,z,s)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(s,s*.8),new THREE.MeshBasicMaterial({map:blobT,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,.13,z);m.renderOrder=1;isl.add(m);return m};
const sprites=[],pit0=.74;
function sprite(k,x,z,w,seg=1){const t=tex(k),g=new THREE.PlaneGeometry(1,1,seg,seg);g.translate(0,.5,0);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));m.material.onBeforeCompile=(h)=>{h.fragmentShader=h.fragmentShader.replace('#include <map_fragment>','diffuseColor*=texture2D(map,vMapUv,-1.);')};m.userData={k:k.slice(2),x,z,w,g0:g.attributes.position.array.slice(),seg,pop:0};L.load('img/'+k+'.webp',(i)=>{const a=i.image.height/i.image.width;m.userData.h=w*a;m.scale.set(w,w*a,1)});m.position.set(x,.1,z);isl.add(m);sprites.push(m);return m}
// Largeur, puis hauteur du centre de l'emprise au sol dans l'image (en largeurs) : ce point tombe au centre de la case.
const FIT={coeur:[1.42,.3],creuset:[1.42,.29],couvoir:[1.22,.3],nid:[1.4,.28],puits:[1.3,.3],coffre:[1.14,.27],perchoir:[1.12,.24],obelisque:[.74,.24]};
for(const[k,q,r]of LAY){const[x,z]=pos(q,r),[w,mid]=FIT[k],dz=mid*w*Math.sin(pit0);blob(x+.06,z+.05,w*1.35);const m=sprite('b_'+k,x,z+dz,w);m.position.y=-mid*w*Math.cos(pit0);m.userData.hx=[x,z]}
// ---------- Dragons : 5 vues peintes (d trois quarts, f face, p profil, q trois quarts dos, b dos), en miroir pour faire 8 directions ----------
const VUES={B:{d:[0.843,0.818],f:[0.85,0.823],p:[0.875,0.762],q:[0.858,0.755],b:[0.826,0.79]},M:{d:[0.837,0.846],f:[0.89,0.818],p:[0.893,0.729],q:[0.828,0.791],b:[0.846,0.788]},S:{d:[0.843,0.906],f:[0.905,0.866],p:[0.875,0.828],q:[0.822,0.822],b:[0.823,0.821]},O:{d:[0.921,0.869],f:[1.0,0.837],p:[0.926,0.869],q:[0.97,0.757],b:[0.96,0.781]},G:{d:[0.679,0.746],f:[0.841,0.743],p:[0.838,0.701],q:[0.794,0.703],b:[0.834,0.748]},R:{d:[0.818,0.785],f:[0.863,0.771],p:[0.845,0.765],q:[0.862,0.71],b:[0.839,0.77]}};
const TAILLE={B:1.32,M:1.27,S:1.25,O:1.32,G:1.29,R:1.36};
// secteurs de 45° : 0 = vers la droite, puis en tournant vers le joueur ; [vue, miroir]
const SECT=[['p',1],['d',1],['f',1],['d',-1],['p',-1],['q',-1],['b',1],['q',1]];
const occ=new Set(LAY.map(([,q,r])=>q+','+r)),libres=[];
for(let q=-4;q<=4;q++)for(let r=-4;r<=4;r++){if(Math.abs(q+r)>4||occ.has(q+','+r)||occ.has(q+','+(r+1))||occ.has((q-1)+','+(r+1)))continue;libres.push([q,r])} // jamais caché derrière un bâtiment
const pris=new Set(),choisir=(d)=>{const c=libres.filter(h=>!pris.has(h+'')&&(!d.hex||Math.hypot(pos(...h)[0]-d.x,pos(...h)[1]-d.z)>2.4));return c[Math.random()*c.length|0]};
const drakes=Object.keys(VUES).map((n,i)=>{const m=sprite('d_'+n+'d',0,0,1,14),u=m.userData,h=choisir({});pris.add(h+'');const[x,z]=pos(...h);u.h=0;
 Object.assign(u,{n,fly:i,hex:h,x,z,y:0,cap:Math.PI/4+(i%3)*Math.PI/4,vol:0,wait:.6+i*1.1,sec:-1,tx:{}});for(const v in VUES[n])u.tx[v]=tex('d_'+n+v);u.sh=blob(0,0,1);return m});
function vole(m,dt,t){const u=m.userData;
 if(u.wait>0){u.wait-=dt;if(u.wait<=0&&!calm){const h=choisir(u);if(h){pris.delete(u.hex+'');pris.add(h+'');const[X,Z]=pos(...h);u.de=[u.x,u.z];u.vers=[X,Z];u.hex=h;u.k=0;u.len=Math.hypot(X-u.x,Z-u.z)}else u.wait=1}}
 let but=u.cap;
 if(u.vers){but=Math.atan2(u.vers[1]-u.de[1],u.vers[0]-u.de[0]);let e=Math.atan2(Math.sin(but-u.cap),Math.cos(but-u.cap));u.cap+=Math.max(-dt*3.4,Math.min(dt*3.4,e));
  if(Math.abs(e)<.5||u.k>0){u.k=Math.min(1,u.k+dt*1.5/u.len);const s=u.k*u.k*(3-2*u.k);u.x=u.de[0]+(u.vers[0]-u.de[0])*s;u.z=u.de[1]+(u.vers[1]-u.de[1])*s;u.y=Math.min(1,Math.min(u.k,1-u.k)*5)*1.15}
  if(u.k>=1){u.vers=null;u.y=0;u.wait=2.5+Math.random()*5}}
 u.vol+=((u.vers?1:0)-u.vol)*Math.min(1,dt*5);
 // changement de vue avec une petite marge, pour ne pas hésiter entre deux
 const a=((u.cap/(Math.PI/4))%8+8)%8;let dif=Math.abs(a-u.sec);dif=Math.min(dif,8-dif);if(u.sec<0||dif>.62){u.sec=Math.round(a)%8;const[v,f]=SECT[u.sec];u.v=v;u.f=f;m.material.map=u.tx[v]}
 const[w,h]=VUES[u.n][u.v],S=TAILLE[u.n];m.scale.set(w*S*u.f,h*S,1);m.material.side=THREE.DoubleSide;
 m.position.set(u.x,.02+u.y+Math.sin(t*3+u.fly)*.05*u.vol,u.z+.22);u.sh.position.set(u.x+.04,.14,u.z+.05);u.sh.scale.setScalar(1.05-u.y*.25);u.sh.material.opacity=1-u.y*.4;
 const p=m.geometry.attributes.position,b=Math.sin(t*(3+u.vol*5)+u.fly*2)*(.1+.9*u.vol),dos=u.v==='f'||u.v==='b'||u.v==='q',res=Math.sin(t*2.1+u.fly)*.012;
 for(let i=0;i<p.count;i++){const X=u.g0[i*3],Y=u.g0[i*3+1],c=dos?Math.max(0,Math.abs(X)-.13):Math.max(0,.1-X),k=c*Math.max(0,Y-.42)*2.4;p.setXY(i,X-Math.sign(dos?X:-1)*k*Math.abs(b)*.16,Y+k*b*.42+res*Y)}p.needsUpdate=true}
let cur='';
function biome(k){cur=k;const[,c,d,e,tp]=BIO[k];topM.color.set(tp);top2.color.set(tp).multiplyScalar(.93);top3.color.set(tp).multiplyScalar(.86);world(k);sun.color.set(c);sun.intensity=2.1*e;amb.color.set(c);amb.groundColor.set(d);amb.intensity=1.35*e;R.shadowMap.needsUpdate=true;sprites.forEach(m=>m.material.color.set('#fff').lerp(new THREE.Color(c),.6));document.querySelectorAll('#b button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));}
$('#b').innerHTML=Object.entries(BIO).map(([k,[n]])=>`<button data-k="${k}">${n}</button>`).join('');$('#b').onclick=(e)=>e.target.dataset.k&&biome(e.target.dataset.k);
const tg={x:0,z:0};let yaw=0,pit=pit0,dist=21,far=24,ty=0,W,H;const px={x:0};
function size(){const w0=W;W=innerWidth;H=innerHeight;R.setSize(W,H,false);cam.aspect=W/H;cam.setViewOffset(W,H,0,-H*(W<H?.035:.075),W,H);if(W!==w0){far=dist=W<H?Math.min(34,11.8*H/W):19.5;far*=1.12}}addEventListener('resize',size);
const pt=new Map();let grip=0,mv=0;const cv=$('#c');
cv.onpointerdown=(e)=>{if(e.isPrimary)pt.clear();cv.setPointerCapture(e.pointerId);if(!pt.size)mv=0;pt.set(e.pointerId,[e.clientX,e.clientY]);grip=0};
cv.onpointermove=(e)=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pt.set(e.pointerId,[e.clientX,e.clientY]);mv+=Math.hypot(dx,dy);if(pt.size>1){const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(grip)dist*=grip/d;grip=d;mv=99}else{const f=dist*.73/H;tg.x=Math.max(-6,Math.min(6,tg.x-dx*f));tg.z=Math.max(-4,Math.min(5,tg.z-dy*f*1.3))}dist=Math.max(7,Math.min(far,dist))};
const up=(e)=>{if(pt.delete(e.pointerId)&&e.type==='pointerup'&&mv<14)tap(e);grip=0};cv.onpointerup=up;cv.onpointercancel=up;
cv.addEventListener('wheel',(e)=>{e.preventDefault();dist=Math.max(7,Math.min(far,dist*Math.exp(e.deltaY*.001)))},{passive:false});
const ray=new THREE.Raycaster();function tap(e){ray.setFromCamera(new THREE.Vector2(e.clientX/W*2-1,1-e.clientY/H*2),cam);const h=ray.intersectObjects(sprites.filter(s=>NAMES[s.userData.k])).sort((a,b)=>b.object.renderOrder-a.object.renderOrder)[0];if(!h)return;h.object.userData.pop=1;$('#n').textContent=NAMES[h.object.userData.k]}
let last=0,fr=0,ft=0,pr=Math.min(3,devicePixelRatio); // jamais sous 2 points par pixel : en dessous, l'image devient floue

function loop(ts){requestAnimationFrame(loop);const dt=Math.min(.05,(ts-last)/1e3||0),t=calm?0:ts/1e3;fr++;ft+=(ts-last)/1e3||0;last=ts;if(ft>1){$('#f').textContent=Math.round(fr/ft)+' images/s';window.FPS=fr/ft;if(ts>5000&&fr/ft<38&&fr/ft>4&&pr>2){pr=Math.max(2,pr-.5);R.setPixelRatio(pr);R.setSize(W,H,false)}fr=ft=0}
 cam.position.set(tg.x,Math.sin(pit)*dist,tg.z+Math.cos(pit)*dist);cam.lookAt(tg.x,0,tg.z);
 sea.material.uniforms.t.value=t;
 for(const m of sprites){const u=m.userData;
  if(u.fly!==undefined)vole(m,dt,t);
  else if(u.h){u.pop=Math.max(0,u.pop-dt*2.4);const b=Math.sin(u.pop*Math.PI*3)*u.pop*.1;m.scale.set(u.w*(1-b),u.h*(1+b),1)}
  m.quaternion.copy(cam.quaternion);m.renderOrder=10+m.position.z*Math.cos(yaw)+m.position.x*Math.sin(yaw)+(u.fly!==undefined?u.y*3-.2:0)}
 R.render(S,cam)}
size();biome('prairie');requestAnimationFrame(loop);window.setB=biome;window.dr=drakes;window.lim=(x,z)=>{tg.x=x;tg.z=z;dist=far};window.fit=async()=>{cam.updateMatrixWorld();const P=(v)=>{v.project(cam);return[(v.x+1)*W/2,(1-v.y)*H/2]},o=[];for(const m of sprites){const u=m.userData;if(!u.hx)continue;m.updateMatrixWorld();const i=m.material.map.image,c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const D=g.getImageData(0,0,c.width,c.height).data,h=[];for(let a=0;a<6;a++)h.push(P(new THREE.Vector3(u.hx[0]+.985*Math.sin(a*Math.PI/3),0,u.hx[1]+.985*Math.cos(a*Math.PI/3))));let out=0,n=0,bx=[1e9,-1e9,1e9,-1e9];for(let y=0;y<c.height;y+=4)for(let x=0;x<c.width;x+=4){if(D[(y*c.width+x)*4+3]<60)continue;n++;const q=P(m.localToWorld(new THREE.Vector3(x/c.width-.5,1-y/c.height,0)));bx=[Math.min(bx[0],q[0]),Math.max(bx[1],q[0]),Math.min(bx[2],q[1]),Math.max(bx[3],q[1])];let s=0;for(let a=0;a<6;a++){const A=h[a],B=h[(a+1)%6];s+=Math.sign((B[0]-A[0])*(q[1]-A[1])-(B[1]-A[1])*(q[0]-A[0]))}if(Math.abs(s)<6)out++}o.push(u.k+' '+(100*out/n).toFixed(1)+'% ('+((bx[0]+bx[1])/2-(h[1][0]+h[4][0])/2).toFixed(0)+','+((bx[2]+bx[3])/2-(h[0][1]+h[3][1])/2).toFixed(0)+'px)')}return o.join(', ')};window.st=()=>[tg.x,tg.z,dist].map(v=>v.toFixed(1)).join(' ');
