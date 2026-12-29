import * as THREE from './three.module.js';
const $=(s)=>document.querySelector(s),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const BIO={prairie:['Prairie','#ffffff','#2c7f86',1,'#9bd45c'],cendre:['Volcan','#ffd9bd','#a8481e',1,'#b9835a'],glacier:['Neige','#eef6ff','#6fa9cc',1.05,'#e9f5ff'],foudre:['Orage','#cfc0ff','#3a2a68',.9,'#8a90a8']};
const NAMES={coeur:'Cœur de caldeira',creuset:'Creuset',couvoir:'Couvoir',nid:'Nid',puits:'Puits',coffre:'Coffre',perchoir:'Perchoir',obelisque:'Obélisque'};
const LAY=[['coeur',0,0],['creuset',-1,2],['couvoir',2,0],['nid',2,-2],['puits',-2,0],['perchoir',0,-2],['coffre',-2,2],['obelisque',1,1],['puits',-3,1],['perchoir',-3,3],['nid',3,-2],['perchoir',3,-0],['obelisque',-1,-1]];
const R=new THREE.WebGLRenderer({canvas:$('#c'),antialias:true,powerPreference:'low-power'});R.setPixelRatio(Math.min(2,devicePixelRatio));R.shadowMap.enabled=true;R.toneMapping=THREE.NoToneMapping;R.shadowMap.autoUpdate=false;
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,200),L=new THREE.TextureLoader();
const tc={};const tex=(n)=>{const t=tc[n]||=L.load('img/'+n+'.webp');t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
const sun=new THREE.DirectionalLight('#fff',2.6);sun.position.set(-7,11,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9});const amb=new THREE.HemisphereLight('#fff','#222',1.1);S.add(sun,amb);
const isl=new THREE.Group();S.add(isl);const q3=Math.sqrt(3),pos=(q,r)=>[q3*(q+r/2),r*1.5];
const top=tex('t_herbe'),side=tex('t_terre');for(const t of[top,side])t.wrapS=t.wrapT=THREE.RepeatWrapping;side.repeat.set(4,1.1);
const top3=new THREE.MeshStandardMaterial({map:top,roughness:.95});const topM=new THREE.MeshStandardMaterial({map:top,roughness:.95}),top2=new THREE.MeshStandardMaterial({map:top,roughness:.95}),sideM=new THREE.MeshStandardMaterial({map:side,roughness:1});
for(let q=-4;q<=4;q++)for(let r=-4;r<=4;r++){if(Math.abs(q+r)>4)continue;const rim=Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))>3;const[x,z]=pos(q,r),h=1.5,g=new THREE.CylinderGeometry(rim?1.01:.985,rim?1.01:.985,h,6);
 const P=g.attributes.position,U=g.attributes.uv,N=g.attributes.normal;for(let i=0;i<P.count;i++)if(N.getY(i)>.9)U.setXY(i,(x+P.getX(i))*.21,(z+P.getZ(i))*.21);
 const m=new THREE.Mesh(g,[sideM,((q-r)%3+3)%3?((q-r)%3+3)%3>1?topM:top2:top3,sideM]);m.position.set(x,-h/2+(rim?-.12:0),z);m.castShadow=m.receiveShadow=true;isl.add(m)}
// brume au ras de l'eau : fond le pied des falaises dans le décor
const mist=new THREE.Mesh(new THREE.CircleGeometry(12,40),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:new THREE.Color()}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform vec3 c;void main(){gl_FragColor=vec4(c,.8*smoothstep(1.,.4,length(u)));}'}));mist.rotation.x=-Math.PI/2;mist.position.y=-1.15;S.add(mist);
const blobT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,4,32,32,31);g.addColorStop(0,'rgba(0,0,0,.75)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const blob=(x,z,s)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(s,s*.8),new THREE.MeshBasicMaterial({map:blobT,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,.13,z);m.renderOrder=1;isl.add(m);return m};
const sprites=[];
function sprite(k,x,z,w,seg=1){const t=tex(k),g=new THREE.PlaneGeometry(1,1,seg,seg);g.translate(0,.5,0);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));m.userData={k:k.slice(2),x,z,w,g0:g.attributes.position.array.slice(),seg,pop:0};L.load('img/'+k+'.webp',(i)=>{const a=i.image.height/i.image.width;m.userData.h=w*a;m.scale.set(w,w*a,1)});m.position.set(x,.1,z);isl.add(m);sprites.push(m);return m}
for(const[k,q,r]of LAY){const[x,z]=pos(q,r);blob(x+.12,z+.1,2.3);sprite('b_'+k,x,z+.6,k==='coeur'?2.35:k==='obelisque'?.92:k==='perchoir'?1.55:k==='coffre'?1.5:k==='puits'?1.6:1.8)}
let sd=5;const rr=()=>(sd=sd*16807%2147483647)/2147483647;for(let q=-4;q<=4;q++)for(let r=-4;r<=4;r++){const m=Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));if(m!==4||(r>2&&q<1)||r>3)continue;const[x,z]=pos(q,r);for(let i=0;i<2;i++){const X=x+(rr()-.5)*1.1,Z=z+(rr()-.5)*.9,c=rr()<.24;blob(X,Z-.12,c?1:.95);sprite(c?'p_roc':'p_pin',X,Z,c?.85:.62+rr()*.3)}}
const drakes=[['d_B',1.5],['d_M',1.45],['d_S',1.35],['d_O',1.55],['d_G',1.5],['d_R',1.6]].map(([k,w],i)=>{const m=sprite(k,0,0,w,14);m.userData.fly=i;m.userData.sh=blob(0,0,1.6);return m});
const bgs={};let cur='';
function biome(k){cur=k;const[,c,d,e,tp]=BIO[k];topM.color.set(tp);top2.color.set(tp).multiplyScalar(.93);top3.color.set(tp).multiplyScalar(.86);const t=bgs[k]||=tex('s_'+k);S.background=t;sun.color.set(c);sun.intensity=2.1*e;amb.color.set(c);amb.groundColor.set(d);amb.intensity=1.35*e;R.shadowMap.needsUpdate=true;mist.material.uniforms.c.value.set(d);sprites.forEach(m=>m.material.color.set('#fff').lerp(new THREE.Color(c),.6));document.querySelectorAll('#b button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));cover()}
$('#b').innerHTML=Object.entries(BIO).map(([k,[n]])=>`<button data-k="${k}">${n}</button>`).join('');$('#b').onclick=(e)=>e.target.dataset.k&&biome(e.target.dataset.k);
const tg={x:0,z:0};let yaw=0,pit=.74,dist=21,ty=0,W,H;const px={x:0};
function cover(){const t=S.background;if(!t)return;const a=1344/768,b=W/H,z=.88;t.matrixAutoUpdate=true;if(b>a)t.repeat.set(z,z*a/b);else t.repeat.set(z*b/a,z);t.offset.set((1-t.repeat.x)*(.5+tg.x*.05),(1-t.repeat.y)*.5)}
function size(){const w0=W;W=innerWidth;H=innerHeight;R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();if(W!==w0)dist=W<H?Math.min(44,17.5*H/W):23.5;cover()}addEventListener('resize',size);
const pt=new Map();let grip=0,mv=0;const cv=$('#c');
cv.onpointerdown=(e)=>{if(e.isPrimary)pt.clear();cv.setPointerCapture(e.pointerId);if(!pt.size)mv=0;pt.set(e.pointerId,[e.clientX,e.clientY]);grip=0};
cv.onpointermove=(e)=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pt.set(e.pointerId,[e.clientX,e.clientY]);mv+=Math.hypot(dx,dy);if(pt.size>1){const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(grip)dist*=grip/d;grip=d;mv=99}else{const f=dist*.54/H;tg.x=Math.max(-6,Math.min(6,tg.x-dx*f));tg.z=Math.max(-5,Math.min(5,tg.z-dy*f*1.3));cover()}dist=Math.max(9,Math.min(60,dist))};
const up=(e)=>{if(pt.delete(e.pointerId)&&e.type==='pointerup'&&mv<14)tap(e);grip=0};cv.onpointerup=up;cv.onpointercancel=up;
cv.addEventListener('wheel',(e)=>{e.preventDefault();dist=Math.max(9,Math.min(60,dist*Math.exp(e.deltaY*.001)))},{passive:false});
const ray=new THREE.Raycaster();function tap(e){ray.setFromCamera(new THREE.Vector2(e.clientX/W*2-1,1-e.clientY/H*2),cam);const h=ray.intersectObjects(sprites.filter(s=>NAMES[s.userData.k])).sort((a,b)=>b.object.renderOrder-a.object.renderOrder)[0];if(!h)return;h.object.userData.pop=1;$('#n').textContent=NAMES[h.object.userData.k]}
let last=0,fr=0,ft=0;
function loop(ts){requestAnimationFrame(loop);const dt=Math.min(.05,(ts-last)/1e3||0),t=calm?0:ts/1e3;fr++;ft+=(ts-last)/1e3||0;last=ts;if(ft>1){$('#f').textContent=Math.round(fr/ft)+' images/s';window.FPS=fr/ft;fr=ft=0}
 cam.position.set(tg.x,Math.sin(pit)*dist,tg.z+Math.cos(pit)*dist);cam.lookAt(tg.x,0,tg.z);
 for(const m of sprites){const u=m.userData;
  if(u.fly!==undefined){const a=t*.13+u.fly*Math.PI/3+.6,x=Math.cos(a)*(3.1+u.fly%2*1.9),z=Math.sin(a)*(2.5+u.fly%2*1.3),dir=-Math.sin(a)*Math.cos(yaw)-Math.cos(a)*Math.sin(yaw);u.z=z;m.position.set(x,.95+u.fly%3*.35+Math.sin(t*2+u.fly)*.18,z);u.sh.position.set(x,.14,z);if(u.h)m.scale.set(u.w*(dir>=0?1:-1),u.h,1);m.material.side=THREE.DoubleSide;
   const p=m.geometry.attributes.position,s=Math.sin(t*4.2+u.fly*2);for(let i=0;i<p.count;i++){const X=u.g0[i*3],Y=u.g0[i*3+1],w=Math.max(0,.12-X)*Math.max(0,Y-.45)*2.6,tail=Math.max(0,-X-.1)*Math.max(0,.45-Y);p.setXY(i,X+w*s*.12,Y-w*(s*.5+.12)+tail*Math.sin(t*2.4)*.3+Math.sin(t*2.1)*.008*Y)}p.needsUpdate=true}
  else if(u.h){u.pop=Math.max(0,u.pop-dt*2.4);const b=Math.sin(u.pop*Math.PI*3)*u.pop*.1;m.scale.set(u.w*(1-b),u.h*(1+b),1)}
  m.quaternion.copy(cam.quaternion);m.renderOrder=10+m.position.z*Math.cos(yaw)+m.position.x*Math.sin(yaw)+(u.fly!==undefined?3:0)}
 R.render(S,cam)}
size();biome('prairie');requestAnimationFrame(loop);window.setB=biome;window.st=()=>[tg.x,tg.z,dist].map(v=>v.toFixed(1)).join(' ');
