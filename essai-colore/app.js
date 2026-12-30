import * as THREE from './three.module.js';
const $=(s)=>document.querySelector(s),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const BIO={prairie:['Prairie','#ffffff','#2c7f86',1,'#9bd45c'],cendre:['Volcan','#ffd9bd','#a8481e',1,'#b9835a'],glacier:['Neige','#eef6ff','#6fa9cc',1.05,'#e9f5ff'],foudre:['Orage','#cfc0ff','#3a2a68',.9,'#8a90a8']};
const NAMES={coeur:'Cœur de caldeira',creuset:'Creuset',couvoir:'Couvoir',nid:'Nid',puits:'Puits',coffre:'Coffre',perchoir:'Perchoir',obelisque:'Obélisque'};
const LAY=[['coeur',0,0],['creuset',0,2],['couvoir',2,-2],['puits',-2,0],['coffre',-2,2],['obelisque',2,0],['perchoir',0,-2],['perchoir',-4,4],['perchoir',4,0]];
// Un nid par élément : [élément, case, nom, couleur du territoire]
const NIDS=[['B',2,1,'lave','#ff7a2a'],['M',-3,2,'eau','#35d6e6'],['S',-1,3,'forêt','#b6f04a'],['O',-2,-1,'foudre','#ffd83a'],['G',1,-3,'glace','#bdeaff'],['R',3,-2,'roche','#e0a860']];
for(const[n,,,nom]of NIDS){NAMES['nid'+n]='Nid de '+nom;NAMES['dr'+n]='Dragon de '+nom}
NAMES.nidM="Nid d'eau";NAMES.drM="Dragon d'eau";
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
const sprites=[],pit0=.74,horloge={value:0};
// Vie des bâtiments : une petite recette par type, appliquée à l'image (tissu, remous, lueur)
const lire='vec4 o=texture2D(map,p,-1.);',fin='diffuseColor*=o;',P0='vec2 p=vMapUv;float t=uT+uP;',lueur=(m,c,v)=>`o.rgb+=o.a*${c}*(${m})*(.5+.5*sin(t*${v}))*(.75+.25*sin(t*${v}*2.7+p.x*9.));`;
const ORANGE='smoothstep(.12,.5,o.r-o.b)*smoothstep(.3,.8,o.r)',CYAN='smoothstep(.08,.35,o.b-o.r)*smoothstep(.3,.6,o.g)',JAUNE='smoothstep(.2,.6,o.g-o.b)*smoothstep(.45,.8,o.r)';
const FX={
 coeur:P0+lire+lueur(ORANGE,'vec3(.55,.2,.02)','2.2')+fin,
 creuset:P0+'vec2 e=(p-vec2(.5,.8))/vec2(.29,.12);float m=1.-smoothstep(.6,1.,length(e));p+=m*.012*vec2(sin(e.y*7.+t*2.6),cos(e.x*8.-t*2.1));'+lire+lueur('m','vec3(.4,.05,.3)','2.')+fin,
 couvoir:P0+'float m=smoothstep(.55,.68,p.y);p.x+=m*sin(p.y*16.-t*2.8)*.009;p.y+=m*sin(p.x*11.-t*2.2)*.005;'+lire+'float g=smoothstep(.25,.1,abs(p.y-.38))*smoothstep(.4,.25,abs(p.x-.5));o.rgb*=1.+.28*g*(.5+.5*sin(t*1.7+p.x*8.));'+fin,
 puits:P0+lire+lueur(JAUNE,'vec3(.35,.25,.02)','1.8')+fin,
 coffre:P0+'p.y-=max(0.,p.y-.62)*.05*sin(t*1.8);'+lire+'float b=fract(t*.22)*3.-.7;o.rgb+=o.a*.4*smoothstep(.12,.0,abs(p.x+p.y*.6-b));'+fin,
 perchoir:P0+'float m=smoothstep(.17,.28,abs(p.x-.5))*smoothstep(.22,.34,p.y)*smoothstep(.62,.5,p.y);p.x+=m*sin(p.y*20.+t*3.)*.012;'+lire+fin,
 obelisque:P0+'p.y-=smoothstep(.8,.84,p.y)*(.012*sin(t*2.)-.006);'+lire+lueur(CYAN,'vec3(.1,.5,.5)','2.')+fin,
 nidB:P0+lire+lueur(ORANGE,'vec3(.5,.16,.0)','2.4')+fin,
 nidM:P0+'vec2 e=(p-vec2(.5,.51))/vec2(.19,.13);float m=1.-smoothstep(.75,1.,length(e));'+lire+'m*=smoothstep(.1,.3,o.b-o.r);float w=fract(length(e)*1.6-t*.35);o.rgb+=o.a*m*.35*smoothstep(.16,.0,abs(w-.5));'+fin,
 nidO:P0+lire+lueur(JAUNE,'vec3(.5,.35,.02)','7.')+fin,
 nidG:P0+lire+'float b=fract(t*.16)*3.-.7;o.rgb+=o.a*.3*smoothstep(.1,.0,abs(p.x+p.y*.5-b))*smoothstep(.05,.2,o.b-o.r);'+fin,
 nidS:P0+'p.x+=smoothstep(.5,.95,p.y)*sin(p.y*20.+t*1.6)*.004;'+lire+fin,
 nidR:P0+lire+lueur(ORANGE,'vec3(.3,.14,.0)','1.6')+fin,
};
function sprite(k,x,z,w,seg=1){const t=tex(k),g=new THREE.PlaneGeometry(1,1,seg,seg);g.translate(0,.5,0);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));m.material.onBeforeCompile=(h)=>{const f=m.userData.fx;if(f===undefined){h.fragmentShader=h.fragmentShader.replace('#include <map_fragment>','diffuseColor*=texture2D(map,vMapUv,-1.);');return}
 h.uniforms.uT=horloge;h.uniforms.uP={value:m.userData.ph};h.fragmentShader='uniform float uT,uP;\n'+h.fragmentShader.replace('#include <map_fragment>',FX[f])};m.material.customProgramCacheKey=()=>m.userData.fx||'simple';m.userData={k:k.slice(2),x,z,w,g0:g.attributes.position.array.slice(),seg,pop:0};L.load('img/'+k+'.webp',(i)=>{const a=i.image.height/i.image.width;m.userData.h=w*a;m.scale.set(w,w*a,1)});m.position.set(x,.1,z);isl.add(m);sprites.push(m);return m}
// Largeur, puis hauteur du centre de l'emprise au sol dans l'image (en largeurs) : ce point tombe au centre de la case.
const FIT={coeur:[1.42,.3],creuset:[1.42,.29],couvoir:[1.22,.3],puits:[1.3,.3],coffre:[1.14,.27],perchoir:[1.12,.24],obelisque:[.74,.24]};
for(const[k,q,r]of LAY){const[x,z]=pos(q,r),[w,mid]=FIT[k],dz=mid*w*Math.sin(pit0);blob(x+.06,z+.05,w*1.35);const m=sprite('b_'+k,x,z+dz,w);m.position.y=-mid*w*Math.cos(pit0);Object.assign(m.userData,{hx:[x,z],fx:k,ph:q*1.7+r,ord:z})}
// ---------- Dragons : 5 vues peintes (d trois quarts, f face, p profil, q trois quarts dos, b dos), en miroir pour faire 8 directions ----------
const VUES={B:{d:[0.843,0.818],f:[0.85,0.823],p:[0.875,0.762],q:[0.858,0.755],b:[0.826,0.79]},M:{d:[0.837,0.846],f:[0.89,0.818],p:[0.893,0.729],q:[0.828,0.791],b:[0.846,0.788]},S:{d:[0.843,0.906],f:[0.905,0.866],p:[0.875,0.828],q:[0.822,0.822],b:[0.823,0.821]},O:{d:[0.921,0.869],f:[1.0,0.837],p:[0.926,0.869],q:[0.97,0.757],b:[0.96,0.781]},G:{d:[0.679,0.746],f:[0.841,0.743],p:[0.838,0.701],q:[0.794,0.703],b:[0.834,0.748]},R:{d:[0.818,0.785],f:[0.863,0.771],p:[0.845,0.765],q:[0.862,0.71],b:[0.839,0.77]}};
const TAILLE={B:1.32,M:1.27,S:1.25,O:1.32,G:1.29,R:1.36};
// secteurs de 45° : 0 = vers la droite, puis en tournant vers le joueur ; [vue, miroir]
const SECT=[['p',1],['d',1],['f',1],['d',-1],['p',-1],['q',-1],['b',1],['q',1]];
// ---------- Nids : deux couches (tout, puis le bord avant) pour que le dragon s'installe vraiment dedans ----------
const NW=2.02,dist6=(a,b)=>{const q=a[0]-b[0],r=a[1]-b[1];return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))},occ=new Set(LAY.map(([,q,r])=>q+','+r)),nids={};
const hexG=new THREE.CircleGeometry(.93,6);hexG.rotateZ(Math.PI/6);hexG.rotateX(-Math.PI/2);
for(const[n,q,r,,col]of NIDS){const[x,z]=pos(q,r),mid=.455;blob(x+.05,z+.05,2.1);
 for(const f of[0,1]){const m=sprite('n_'+n+f,x,z+mid*NW*Math.sin(pit0),NW);m.position.y=-mid*NW*Math.cos(pit0);Object.assign(m.userData,{k:'nid'+n,fx:'nid'+n,ph:q,ord:z+(f?.3:-.3)});if(!f)m.userData.hx=[x,z];(nids[n]||={s:[]}).s.push(m)}
 // territoire : cases libres à deux pas au plus, plus proches de ce nid que des autres
 const T=[];for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){if(Math.abs(a+b)>4||occ.has(a+','+b))continue;const d=dist6([a,b],[q,r]);if(d>2||!d)continue;if(NIDS.some(([m,c,e])=>m!==n&&(dist6([a,b],[c,e])<d||(dist6([a,b],[c,e])===d&&m<n))))continue;T.push([a,b])}
 const vus=T.filter(([a,b])=>!occ.has(a+','+(b+1))&&!occ.has((a-1)+','+(b+1)));
 const M=new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0,depthWrite:false}),G=new THREE.Group();for(const h of[[q,r],...T]){const o=new THREE.Mesh(hexG,M),[X,Z]=pos(...h);o.position.set(X,dist6(h,[0,0])>3?-.1:.02,Z);o.renderOrder=0;G.add(o)}G.visible=false;isl.add(G);
 Object.assign(nids[n],{hex:[q,r],cases:vus.length>2?vus:T,zone:G,zm:M,vu:0})}
// ---------- Dragons : chacun vit autour de son nid. Marche vers une case voisine, vol au-delà, sieste au nid ----------
const bas=(h)=>dist6(h,[0,0])>3?-.12:0;
const drakes=NIDS.map(([n],i)=>{const m=sprite('d_'+n+'d',0,0,1,22),u=m.userData,N=nids[n],h=N.cases[i%N.cases.length],[x,z]=pos(...h);u.h=0;
 Object.assign(u,{n,N,fly:i,k:'dr'+n,hex:h,x,z,y:bas(h),cap:Math.PI/4+(i%3)*Math.PI/4,vol:0,pas:0,ph:i,bat:i,wait:.6+i*.7,sec:-1,tx:{}});for(const v in VUES[n])u.tx[v]=tex('d_'+n+v);u.sh=blob(0,0,1);return m});
function partir(u){const N=u.N,auNid=u.hex===N.hex;let h;if(!auNid&&(u.rappel||Math.random()<.24))h=N.hex;else{const c=N.cases.filter(o=>o!==u.hex),v=c.filter(o=>dist6(o,u.hex)===1);h=(!auNid&&v.length&&Math.random()<.62)?v[Math.random()*v.length|0]:c[Math.random()*c.length|0]}
 u.rappel=0;if(!h)return void(u.wait=2);const[X,Z]=pos(...h);u.de=[u.x,u.z,u.y];u.vers=[X,Z,h===N.hex?.1:bas(h)];u.marche=dist6(h,u.hex)===1&&h!==N.hex&&!auNid;u.hex=h;u.p=0;u.len=Math.hypot(X-u.x,Z-u.z)}
// Articulations, en fraction de l'image, pour chaque vue : ailes [côté, début x, bas y, pivot x, pivot y], milieu des pattes, queue
const OS={d:{a:[[-1,-.03,.46,-.05,.6],[1,.3,.5,.24,.6]],c:.03,q:1},f:{a:[[-1,-.13,.47,-.1,.62],[1,.13,.47,.1,.62]],c:0,q:0},p:{a:[[-1,.06,.55,.08,.58]],c:-.02,q:1},q:{a:[[-1,-.08,.46,-.06,.6],[1,.17,.46,.14,.6]],c:.1,q:1},b:{a:[[-1,-.13,.45,-.1,.62],[1,.13,.45,.1,.62]],c:0,q:0}};
const lis=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const POIDS={};for(const v in OS){const o=OS[v],n=23*23,W=POIDS[v]={a:[],g:new Float32Array(n),d:new Float32Array(n),t:new Float32Array(n)};for(let i=0;i<n;i++){const X=(i%23)/22-.5,Y=1-(i/23|0)/22;
 o.a.forEach(([s,x0,y0],k)=>{(W.a[k]||=new Float32Array(n))[i]=lis(0,.13,s*(X-x0))*lis(y0-.09,y0+.05,Y)});
 const l=lis(.3,.1,Y)*lis(.34,.24,Math.abs(X-o.c)),c=lis(-.04,.04,X-o.c);W.g[i]=l*(1-c);W.d[i]=l*c;W.t[i]=o.q?lis(.2,.5,-X)*lis(.46,.34,Y):0}}
function vole(m,dt,t){const u=m.userData;
 if(!u.vers){u.wait-=dt*(u.rappel?9:1);if(u.wait<=0&&!calm)partir(u)}
 if(u.vers){const but=Math.atan2(u.vers[1]-u.de[1],u.vers[0]-u.de[0]),e=Math.atan2(Math.sin(but-u.cap),Math.cos(but-u.cap));u.cap+=Math.max(-dt*4,Math.min(dt*4,e));
  if(Math.abs(e)<.5||u.p>0){u.p=Math.min(1,u.p+dt*(u.marche?.62:1.55)/u.len);const s=u.marche?u.p:u.p*u.p*(3-2*u.p);u.x=u.de[0]+(u.vers[0]-u.de[0])*s;u.z=u.de[1]+(u.vers[1]-u.de[1])*s;u.y=u.de[2]+(u.vers[2]-u.de[2])*s+(u.marche?0:lis(0,.3,u.p)*lis(1,.7,u.p)*1.05)}
  if(u.p>=1){u.vers=null;u.y=u.hex===u.N.hex?.1:bas(u.hex);const nid=u.hex===u.N.hex;u.wait=nid?5+Math.random()*5:1.5+Math.random()*3.5;if(nid)u.repos=Math.PI*(.25+.25*(Math.random()*3|0))}}
 else if(u.hex===u.N.hex&&u.repos){const e=Math.atan2(Math.sin(u.repos-u.cap),Math.cos(u.repos-u.cap));u.cap+=Math.max(-dt*3,Math.min(dt*3,e))}
 const enVol=u.vers&&!u.marche&&u.p<.93?1:0,enMarche=u.vers&&u.marche?1:0;u.vol+=(enVol-u.vol)*Math.min(1,dt*6);u.pas+=(enMarche-u.pas)*Math.min(1,dt*8);
 u.bat+=dt*(5.5+3*lis(.4,0,u.p||0)*u.vol)*(.25+.75*u.vol);u.ph+=dt*7.4*u.pas;
 const a=((u.cap/(Math.PI/4))%8+8)%8;let dif=Math.abs(a-u.sec);dif=Math.min(dif,8-dif);if(u.sec<0||dif>.62){u.sec=Math.round(a)%8;const[v,f]=SECT[u.sec];u.v=v;u.f=f;m.material.map=u.tx[v]}
 u.pop=Math.max(0,u.pop-dt*2.4);const sq=Math.sin(u.pop*Math.PI*3)*u.pop*.1;
 const[w,h]=VUES[u.n][u.v],S=TAILLE[u.n],o=OS[u.v],W=POIDS[u.v];m.scale.set(w*S*u.f*(1-sq),h*S*(1+sq),1);m.material.side=THREE.DoubleSide;
 // battement : descente rapide et ailes tendues, remontée plus lente et ailes repliées
 const c=u.bat+.45*Math.sin(u.bat),leve=Math.sin(c),mont=Math.max(0,Math.cos(c)),sol=1-u.vol,souffle=Math.sin(t*2+u.fly*1.3);
 const ang=u.vol*(-.18+.62*leve)-sol*(.42+.03*souffle)+u.pas*.05*Math.sin(u.ph*2),lon=1-u.vol*(.2*mont)-sol*.24;
 const gx=Math.sin(u.ph),lat=o.q?.12:.03,lg=Math.max(0,Math.cos(u.ph))*.12*u.pas,ld=Math.max(0,-Math.cos(u.ph))*.12*u.pas;
 const pen=(o.q?-.13:0)*u.vol+u.pas*.06*gx,cp=Math.cos(pen),sp=Math.sin(pen),dy=u.pas*.045*Math.abs(gx),P=m.geometry.attributes.position,q=Math.sin(t*2.3+u.fly)*(.5+.5*sol)+u.pas*gx*.8;
 for(let i=0;i<P.count;i++){let X=u.g0[i*3],Y=u.g0[i*3+1];
  const g=W.g[i],d=W.d[i],tq=W.t[i];
  let x=X*w,y=Y*h;
  if(Y<.32)y+=(.32-Y)*h*.34*u.vol*(1-tq);
  x+=(g*gx-d*gx)*lat*u.pas*w;y+=g*lg+d*ld+tq*q*.06;x+=(g+d)*-.03*u.vol*(o.q?1:0);
  y*=1+(1-lis(.0,.5,Math.abs(Y-.5)))*.0+.014*souffle*sol*lis(.1,.6,Y);
  for(let k=0;k<o.a.length;k++){const f=W.a[k][i];if(!f)continue;const[s,,,px,py]=o.a[k],A=ang*s*f,ca=Math.cos(A),sa=Math.sin(A),L=1+(lon-1)*f,rx=(x-px*w)*L,ry=(y-py*h)*(1+(L-1)*.5);x=px*w+rx*ca-ry*sa;y=py*h+rx*sa+ry*ca}
  const ry=y-.4*h;P.setXY(i,(x*cp-ry*sp)/w,(x*sp+ry*cp+.4*h)/h)}
 P.needsUpdate=true;
 m.position.set(u.x,u.y+dy-u.vol*leve*.06,u.z+.22);u.ord=u.z+.02+Math.max(0,u.y-.12)*3;
 const hs=Math.max(0,u.y);u.sh.position.set(u.x+.04,.14,u.z+.05);u.sh.scale.setScalar(1.05-hs*.25);u.sh.material.opacity=u.hex===u.N.hex&&!u.vers?.25:1-hs*.4}
// ---------- Particules : tout est calculé par la carte graphique ----------
const RATIO={coeur:503/560,creuset:511/560,couvoir:560/473,puits:560/475,coffre:560/450,perchoir:560/466,obelisque:560/278};
const lieu=(x,z,w,mid,ra,u,v)=>{const s=(v*ra-mid)*w;return[x+(u-.5)*w,s*Math.cos(pit0)+.02,z-s*Math.sin(pit0)]};
const lot=[[],[]]; // 0 : lumineux, 1 : opaque (fumée, feuilles, neige)
const sem=(b,n,p,f)=>{for(let i=0;i<n;i++){const o={type:0,haut:.6,ecart:.1,vie:2.5,taille:.08,col:'#fff',...f(i)},c=new THREE.Color(o.col);lot[b].push([[p[0]+(Math.random()-.5)*2*o.ecart,p[1],p[2]+(Math.random()-.5)*2*o.ecart*.7],[o.type,o.haut,o.vie,o.taille],[c.r,c.g,c.b,Math.random()]])}};
const un=(a)=>a[Math.random()*a.length|0];
for(const[k,q,r]of LAY){const[x,z]=pos(q,r),[w,mid]=FIT[k],p=(u,v)=>lieu(x,z,w,mid,RATIO[k],u,v);
 if(k==='coeur'){sem(0,16,p(.5,.62),()=>({haut:1.1,ecart:.2,vie:2.2,taille:.07,col:un(['#ff8a2a','#ffd04a','#ff5a1a'])}));sem(0,3,p(.5,.6),()=>({type:6,vie:1.4,haut:.1,ecart:.05,taille:.9,col:'#ff6a1a'}));sem(1,7,p(.5,.72),()=>({type:2,haut:1.5,ecart:.1,vie:4.5,taille:.5,col:'#6a5a60'}))}
 if(k==='creuset'){sem(0,14,p(.5,.8),()=>({type:5,haut:.62,ecart:.28,vie:2.4,taille:.12,col:un(['#ff7ae6','#ffb0f4','#d060ff'])}));sem(1,6,p(.5,.84),()=>({type:2,haut:1,ecart:.18,vie:3.6,taille:.42,col:'#e88ae0'}))}
 if(k==='couvoir')for(const[a,b]of[[.33,.47],[.52,.35],[.7,.45]])sem(0,2,p(a,b),()=>({type:1,ecart:.07,vie:2.6,taille:.22,col:'#fff2c0'}));
 if(k==='puits'){for(const[a,b]of[[.33,.52],[.86,.45],[.55,.17],[.14,.42]])sem(0,2,p(a,b),()=>({type:1,ecart:.08,vie:2.2,taille:.26,col:'#fff0a0'}));sem(0,6,p(.35,.55),()=>({haut:.5,ecart:.18,vie:2.6,taille:.05,col:'#ffd84a'}))}
 if(k==='coffre'){for(const a of[.25,.38,.5,.62])sem(0,2,p(a,.66),()=>({type:1,ecart:.05,vie:2,taille:.3,col:un(['#ffffff','#ffd0ff','#c0f0ff'])}));sem(0,8,p(.45,.68),()=>({haut:.55,ecart:.25,vie:2.8,taille:.045,col:'#ffe27a'}))}
 if(k==='obelisque'){sem(0,14,p(.5,.12),()=>({type:3,haut:1.25,ecart:.02,vie:3.4,taille:.07,col:un(['#6af6ff','#b8ffff'])}));sem(0,2,p(.5,.92),()=>({type:6,vie:2.6,haut:0,ecart:0,taille:.75,col:'#22c8d8'}))}
 if(k==='perchoir')sem(0,2,p(.73,.72),()=>({type:1,ecart:.04,vie:3,taille:.24,col:'#ffe9a0'}))}
for(const[n,q,r]of NIDS){const[x,z]=pos(q,r),p=[x,.12,z],e=.42;
 if(n==='B'){sem(0,14,p,()=>({haut:.95,ecart:e,vie:2.4,taille:.06,col:un(['#ff8a2a','#ffc84a'])}));sem(1,3,p,()=>({type:2,haut:1,ecart:.3,vie:4,taille:.38,col:'#5a4a50'}))}
 if(n==='M')sem(0,12,p,()=>({type:5,haut:.6,ecart:e,vie:2.6,taille:.1,col:'#a8f6ff'}));
 if(n==='S'){sem(1,7,[x,1,z],()=>({type:4,haut:1,ecart:.75,vie:4.6,taille:.1,col:un(['#8fd848','#c6ee62','#ff9ac0'])}));sem(0,8,p,()=>({haut:.8,ecart:.7,vie:3.8,taille:.045,col:'#f4ff9a'}))}
 if(n==='O')sem(0,10,[x,.25,z],()=>({type:7,ecart:.75,vie:1.5,taille:.5,col:un(['#fff27a','#ffd23a','#c8d4ff'])}));
 if(n==='G'){sem(1,14,[x,1.1,z],()=>({type:4,haut:1.1,ecart:.75,vie:3.8,taille:.06,col:'#ffffff'}));sem(0,5,[x,.35,z],()=>({type:1,ecart:.8,vie:2.4,taille:.24,col:'#e0f8ff'}))}
 if(n==='R'){sem(1,4,p,()=>({type:2,haut:.35,ecart:.5,vie:4,taille:.34,col:'#d8bc90'}));sem(0,4,[x,.25,z],()=>({type:1,ecart:.7,vie:2.6,taille:.22,col:'#ffcf6a'}))}}
const ptU={uT:horloge,px:{value:1}};
lot.forEach((l,b)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(l.flatMap(e=>e[0]),3));g.setAttribute('a',new THREE.Float32BufferAttribute(l.flatMap(e=>e[1]),4));g.setAttribute('c',new THREE.Float32BufferAttribute(l.flatMap(e=>e[2]),4));
 const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:b?THREE.NormalBlending:THREE.AdditiveBlending,uniforms:ptU,
 vertexShader:`attribute vec4 a,c;uniform float uT,px;varying vec3 k;varying float T,A,F;void main(){float s=c.a,n=uT/a.z+s*17.,f=fract(n),id=floor(n)+s*91.;T=a.x;F=f;k=c.rgb;vec3 p=position;float z=a.w;A=sin(3.1416*f);
 float r1=fract(sin(id*12.98)*4375.8)-.5,r2=fract(sin(id*78.23)*4375.8)-.5;
 if(T<.5){p.y+=a.y*f;p.x+=sin(f*6.+s*40.)*.09+r1*.14;z*=1.-.5*f;}
 else if(T<1.5){A=pow(max(0.,sin(3.1416*f)),6.);z*=.6+.4*A;}
 else if(T<2.5){p.y+=a.y*f;p.x+=f*.28+sin(f*4.+s*20.)*.07;z*=.45+f;A=smoothstep(0.,.2,f)*(1.-f)*.42;}
 else if(T<3.5){float w=f*9.+s*6.283;p+=vec3(cos(w)*.36*(1.-.5*f),a.y*f,sin(w)*.36*(1.-.5*f));}
 else if(T<4.5){p.y-=a.y*f;p.x+=sin(f*7.+s*40.)*.14;p.z+=r2*.2;}
 else if(T<5.5){p.y+=a.y*f*f;p.x+=sin(f*9.+s*30.)*.04+r1*.16;z*=f<.9?.5+.5*f:1.5;A=f<.9?min(1.,f*6.):(1.-f)*8.;}
 else if(T<6.5){A=.32+.16*sin(uT*3.+s*9.);}
 else{p.x+=r1*.9;p.z+=r2*.7;A=step(.82,fract(f*3.+r1))*step(.3,f);}
 vec4 v=viewMatrix*modelMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=max(1.5,z*px/-v.z);}`,
 fragmentShader:`varying vec3 k;varying float T,A,F;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),m;vec3 c=k;
 if(T>.5&&T<1.5){m=max(0.,1.-r)*(.12/(abs(q.x)+.05)*.4*max(0.,1.-abs(q.y))+.12/(abs(q.y)+.05)*.4*max(0.,1.-abs(q.x)));m=min(m,1.);}
 else if(T>1.5&&T<2.5)m=smoothstep(1.,.1,r);
 else if(T>3.5&&T<4.5){m=smoothstep(1.,.75,length(q*vec2(1.,1.+.8*abs(sin(F*14.)))));}
 else if(T>4.5&&T<5.5){m=smoothstep(1.,.85,r)*(.25+.75*smoothstep(.55,.9,r))+smoothstep(.3,.1,length(q-vec2(-.35,-.4)));}
 else if(T>6.5){float x=q.x+.28*sin(q.y*9.+F*40.)*(1.-abs(q.y))+.12*sin(q.y*23.);m=smoothstep(.12,.02,abs(x))*step(abs(q.y),.95)+.25*max(0.,1.-r);}
 else if(T>5.5){m=max(0.,1.-r);m*=m;}
 else m=smoothstep(1.,.2,r);
 float o=m*A;if(o<.01)discard;gl_FragColor=vec4(c,o);}`}));m.frustumCulled=false;m.renderOrder=b?40:41;S.add(m)});
// Fanions des tours
const fanT=(()=>{const c=document.createElement('canvas');c.width=128;c.height=160;const x=c.getContext('2d');x.fillStyle='#6b4526';x.fillRect(6,4,9,156);x.fillStyle='#ffcf4a';x.beginPath();x.arc(10.5,8,8,0,7);x.fill();const g=x.createLinearGradient(0,18,0,86);g.addColorStop(0,'#f0483c');g.addColorStop(1,'#b41f2a');x.fillStyle=g;x.beginPath();x.moveTo(15,18);x.lineTo(122,24);x.lineTo(94,51);x.lineTo(122,80);x.lineTo(15,86);x.fill();x.strokeStyle='#ffcf4a';x.lineWidth=6;x.stroke();x.fillStyle='#ffe08a';x.beginPath();x.arc(52,51,11,0,7);x.fill();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})(),fans=[];
for(const[k,q,r]of LAY)if(k==='perchoir'){const[x,z]=pos(q,r),[w,mid]=FIT[k],p=lieu(x,z,w,mid,RATIO[k],.42,.84),g=new THREE.PlaneGeometry(.52,.65,10,1);g.translate(.2,.32,0);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:fanT,transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide}));m.position.set(...p);m.userData={g0:g.attributes.position.array.slice(),p:q*2+r};m.renderOrder=10+z+.05;isl.add(m);fans.push(m)}
function vivre(t,dt){horloge.value=t;ptU.px.value=R.domElement.height/(2*Math.tan(cam.fov*Math.PI/360));
 for(const m of fans){m.quaternion.copy(cam.quaternion);const P=m.geometry.attributes.position,g=m.userData.g0;for(let i=0;i<P.count;i++){const X=g[i*3],k=Math.max(0,X+.01);P.setXY(i,X-k*.08*(1+Math.sin(t*4+m.userData.p)),g[i*3+1]+Math.sin(X*11-t*6+m.userData.p)*k*.16-k*.06)}P.needsUpdate=true}
 for(const n in nids){const N=nids[n];if(N.vu>0){N.vu=Math.max(0,N.vu-dt);N.zone.visible=N.vu>0;N.zm.opacity=Math.min(1,N.vu)*(.34+.1*Math.sin(t*5))}}}
let cur="";
function biome(k){cur=k;const[,c,d,e,tp]=BIO[k];topM.color.set(tp);top2.color.set(tp).multiplyScalar(.93);top3.color.set(tp).multiplyScalar(.86);world(k);sun.color.set(c);sun.intensity=2.1*e;amb.color.set(c);amb.groundColor.set(d);amb.intensity=1.35*e;R.shadowMap.needsUpdate=true;sprites.forEach(m=>m.material.color.set('#fff').lerp(new THREE.Color(c),.6));document.querySelectorAll('#b button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));}
$('#b').innerHTML=Object.entries(BIO).map(([k,[n]])=>`<button data-k="${k}">${n}</button>`).join('');$('#b').onclick=(e)=>e.target.dataset.k&&biome(e.target.dataset.k);
const tg={x:0,z:0};let yaw=0,pit=pit0,dist=21,far=24,ty=0,W,H;const px={x:0};
function size(){const w0=W;W=innerWidth;H=innerHeight;R.setSize(W,H,false);cam.aspect=W/H;cam.setViewOffset(W,H,0,-H*(W<H?.035:.075),W,H);if(W!==w0){far=dist=W<H?Math.min(34,11.8*H/W):19.5;far*=1.12}}addEventListener('resize',size);
const pt=new Map();let grip=0,mv=0;const cv=$('#c');
cv.onpointerdown=(e)=>{if(e.isPrimary)pt.clear();cv.setPointerCapture(e.pointerId);if(!pt.size)mv=0;pt.set(e.pointerId,[e.clientX,e.clientY]);grip=0};
cv.onpointermove=(e)=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pt.set(e.pointerId,[e.clientX,e.clientY]);mv+=Math.hypot(dx,dy);if(pt.size>1){const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(grip)dist*=grip/d;grip=d;mv=99}else{const f=dist*.73/H;tg.x=Math.max(-6,Math.min(6,tg.x-dx*f));tg.z=Math.max(-4,Math.min(5,tg.z-dy*f*1.3))}dist=Math.max(7,Math.min(far,dist))};
const up=(e)=>{if(pt.delete(e.pointerId)&&e.type==='pointerup'&&mv<14)tap(e);grip=0};cv.onpointerup=up;cv.onpointercancel=up;
cv.addEventListener('wheel',(e)=>{e.preventDefault();dist=Math.max(7,Math.min(far,dist*Math.exp(e.deltaY*.001)))},{passive:false});
const ray=new THREE.Raycaster();function tap(e){ray.setFromCamera(new THREE.Vector2(e.clientX/W*2-1,1-e.clientY/H*2),cam);const h=ray.intersectObjects(sprites.filter(s=>NAMES[s.userData.k])).sort((a,b)=>b.object.renderOrder-a.object.renderOrder)[0];if(!h)return;h.object.userData.pop=1;$('#n').textContent=NAMES[h.object.userData.k];const n=h.object.userData.k.match(/^(?:nid|dr)(.)$/);if(n){for(const k in nids)nids[k].vu=k===n[1]?3:0;const d=drakes.find(o=>o.userData.n===n[1]).userData;if(d.hex!==d.N.hex){d.rappel=1;d.wait=Math.min(d.wait,.3)}$('#n').textContent=NAMES['nid'+n[1]]+(d.hex===d.N.hex?' : il est chez lui':' : il rentre !')}}
let last=0,fr=0,ft=0,pr=Math.min(3,devicePixelRatio); // jamais sous 2 points par pixel : en dessous, l'image devient floue

function loop(ts){requestAnimationFrame(loop);const dt=Math.min(.05,(ts-last)/1e3||0),t=calm?0:ts/1e3;fr++;ft+=(ts-last)/1e3||0;last=ts;if(ft>1){$('#f').textContent=Math.round(fr/ft)+' images/s';window.FPS=fr/ft;if(ts>5000&&fr/ft<38&&fr/ft>4&&pr>2){pr=Math.max(2,pr-.5);R.setPixelRatio(pr);R.setSize(W,H,false)}fr=ft=0}
 cam.position.set(tg.x,Math.sin(pit)*dist,tg.z+Math.cos(pit)*dist);cam.lookAt(tg.x,0,tg.z);
 sea.material.uniforms.t.value=t;vivre(t,dt);
 for(const m of sprites){const u=m.userData;
  if(u.fly!==undefined)vole(m,dt,t);
  else if(u.h){u.pop=Math.max(0,u.pop-dt*2.4);const b=Math.sin(u.pop*Math.PI*3)*u.pop*.1;m.scale.set(u.w*(1-b),u.h*(1+b),1)}
  m.quaternion.copy(cam.quaternion);m.renderOrder=10+u.ord}
 R.render(S,cam)}
size();biome('prairie');requestAnimationFrame(loop);window.setB=biome;window.dr=drakes;window.nids=nids;window.isl=isl;window.vole=vole;window.dist6=dist6;window.lim=(x,z,d)=>{tg.x=x;tg.z=z;dist=d||far};window.fit=async()=>{cam.updateMatrixWorld();const P=(v)=>{v.project(cam);return[(v.x+1)*W/2,(1-v.y)*H/2]},o=[];for(const m of sprites){const u=m.userData;if(!u.hx)continue;m.updateMatrixWorld();const i=m.material.map.image,c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const D=g.getImageData(0,0,c.width,c.height).data,h=[];for(let a=0;a<6;a++)h.push(P(new THREE.Vector3(u.hx[0]+.985*Math.sin(a*Math.PI/3),0,u.hx[1]+.985*Math.cos(a*Math.PI/3))));let out=0,n=0,bx=[1e9,-1e9,1e9,-1e9];for(let y=0;y<c.height;y+=4)for(let x=0;x<c.width;x+=4){if(D[(y*c.width+x)*4+3]<60)continue;n++;const q=P(m.localToWorld(new THREE.Vector3(x/c.width-.5,1-y/c.height,0)));bx=[Math.min(bx[0],q[0]),Math.max(bx[1],q[0]),Math.min(bx[2],q[1]),Math.max(bx[3],q[1])];let s=0;for(let a=0;a<6;a++){const A=h[a],B=h[(a+1)%6];s+=Math.sign((B[0]-A[0])*(q[1]-A[1])-(B[1]-A[1])*(q[0]-A[0]))}if(Math.abs(s)<6)out++}o.push(u.k+' '+(100*out/n).toFixed(1)+'% ('+((bx[0]+bx[1])/2-(h[1][0]+h[4][0])/2).toFixed(0)+','+((bx[2]+bx[3])/2-(h[0][1]+h[3][1])/2).toFixed(0)+'px)')}return o.join(', ')};window.st=()=>[tg.x,tg.z,dist].map(v=>v.toFixed(1)).join(' ');
