import * as THREE from './three.module.js';
import { building, M } from './models.js';
const $=(s)=>document.querySelector(s),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const BIO={glacier:['Glacier','#cfe2ee','#8fb4cc',1.5],cendre:['Cendre','#ffb58a','#5a3a34',1.25],recif:['Récif','#b5e6e0','#2f5a5e',1.25],foret:['Forêt morte','#d3dc9c','#4a5230',1.25],foudre:['Foudre','#cdbcff','#4a3c74',1.35],citadelle:['Citadelle','#ffd38f','#6a4a2a',1.35]};
const NAMES={coeur:'Cœur de caldeira',creuset:'Creuset',couvoir:'Couvoir',nid:'Nid',puits:'Puits',coffre:'Coffre',perchoir:'Perchoir',obelisque:'Obélisque'};
const LAY=[['coeur',0,0],['creuset',-1,2],['couvoir',1,1],['nid',2,-1],['puits',-2,0],['perchoir',0,-2],['coffre',-1,-1],['obelisque',2,-3],['puits',-3,2],['perchoir',-2,3],['nid',3,-2],['perchoir',3,0]];
const R=new THREE.WebGLRenderer({canvas:$('#c'),antialias:true,powerPreference:'low-power'});R.setPixelRatio(Math.min(2,devicePixelRatio));R.shadowMap.enabled=true;R.toneMapping=THREE.ACESFilmicToneMapping;
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,200),L=new THREE.TextureLoader();
const tex=(n)=>{const t=L.load('img/'+n+'.webp');t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
const sun=new THREE.DirectionalLight('#fff',2.6);sun.position.set(-7,11,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.025;R.shadowMap.autoUpdate=false;Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9});const amb=new THREE.HemisphereLight('#fff','#222',1.1);S.add(sun,amb);
const isl=new THREE.Group();S.add(isl);const q3=Math.sqrt(3),pos=(q,r)=>[q3*(q+r/2),r*1.5];
const top=tex('t_top'),side=tex('t_side');for(const t of[top,side])t.wrapS=t.wrapT=THREE.RepeatWrapping;side.repeat.set(3,.8);
const topM=new THREE.MeshStandardMaterial({map:top,roughness:.95}),sideM=new THREE.MeshStandardMaterial({map:side,roughness:1,color:'#b9b2ac'});
for(let q=-3;q<=3;q++)for(let r=-3;r<=3;r++){if(Math.abs(q+r)>3)continue;const[x,z]=pos(q,r),h=2+((q*7+r*13)&3)*.05,g=new THREE.CylinderGeometry(.965,.99,h,6);
 const P=g.attributes.position,U=g.attributes.uv,N=g.attributes.normal;for(let i=0;i<P.count;i++)if(N.getY(i)>.9)U.setXY(i,(x+P.getX(i))*.21,(z+P.getZ(i))*.21);
 const m=new THREE.Mesh(g,[sideM,topM,sideM]);m.position.set(x,-h/2+((q*5+r*3)&3)*.03,z);m.castShadow=m.receiveShadow=true;isl.add(m)}
// brume au ras de l'eau : fond le pied des falaises dans le décor
const mist=new THREE.Mesh(new THREE.CircleGeometry(12,40),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:new THREE.Color()}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform vec3 c;void main(){gl_FragColor=vec4(c,.8*smoothstep(1.,.4,length(u)));}'}));mist.rotation.x=-Math.PI/2;mist.position.y=-1.35;S.add(mist);
const blobT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,4,32,32,31);g.addColorStop(0,'rgba(0,0,0,.75)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const blob=(x,z,s)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(s,s*.8),new THREE.MeshBasicMaterial({map:blobT,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,.13,z);m.renderOrder=1;isl.add(m);return m};
const sprites=[];
function sprite(k,x,z,w,seg=1){const t=tex(k),g=new THREE.PlaneGeometry(1,1,seg,seg);g.translate(0,.5,0);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,alphaTest:.04,toneMapped:false}));m.userData={k:k.slice(2),x,z,w,g0:g.attributes.position.array.slice(),seg,pop:0};L.load('img/'+k+'.webp',(i)=>{const a=i.image.height/i.image.width;m.userData.h=w*a;m.scale.set(w,w*a,1)});m.position.set(x,.1,z);isl.add(m);sprites.push(m);return m}
const glowT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(255,255,255,.38)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const fireM={};const fireG=new THREE.PlaneGeometry(.42,.62);fireG.translate(0,.27,0);
const flame=(c)=>fireM[c]||=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},c:{value:new THREE.Color(c)}},vertexShader:'varying vec2 u;void main(){u=uv;vec4 o=modelMatrix*vec4(0.,0.,0.,1.);vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);float s=length(modelMatrix[0].xyz);gl_Position=projectionMatrix*viewMatrix*vec4(o.xyz+r*position.x*s+vec3(0.,position.y*s,0.),1.);}',fragmentShader:'varying vec2 u;uniform float t;uniform vec3 c;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float w=n(vec2(u.x*5.,u.y*3.5-t*2.6))*.6+n(vec2(u.x*11.,u.y*8.-t*4.))*.4;float x=abs(u.x-.5+(w-.5)*.35*u.y)*2.;float a=smoothstep(.0,.35,(1.-u.y)*(.75)+w*.35-x*(.75+u.y)-u.y*.32);a*=smoothstep(0.,.12,u.y);gl_FragColor=vec4(mix(c,vec3(1.,.95,.75),smoothstep(.55,1.,a*(1.2-u.y))),a);}'});
const live=[],houses=[];
function house(k,x,z,turn){const{g,live:l}=building(k);g.position.set(x,.06,z);g.rotation.y=(k==='nid'||k==='coffre'?(turn%3-1)*.45:turn*Math.PI/3);g.userData.k=k;isl.add(g);houses.push(g);
 for(const o of l){if(o.k==='part')live.push(o);else if(o.k==='fire'){const m=new THREE.Mesh(fireG,flame(o.c));m.position.set(o.x,o.y,o.z);m.scale.setScalar(o.s);m.frustumCulled=false;m.renderOrder=5;g.add(m);halo(g,o.x,o.y+.16,o.z,1.1*o.s,o.c,.5)}else halo(g,o.x,o.y,o.z,o.s,o.c,o.a)}}
function halo(g,x,y,z,s,c,a){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:c,opacity:a,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));m.position.set(x,y,z);m.scale.setScalar(s);m.renderOrder=4;m.raycast=()=>{};g.add(m);live.push({k:'halo',m,a,p:x*7+z*5+houses.length})}
const hot=new THREE.PointLight('#ff6a2a',9,4.5,1.8);hot.position.set(0,1.3,0);isl.add(hot);
const pm=new THREE.PMREMGenerator(R),envs={};
for(const[k,q,r]of LAY){const[x,z]=pos(q,r);house(k,x,z,(q*3+r*5)%6)}
const drakes=[['d_BR',2.1],['d_MG',2.0]].map(([k,w],i)=>{const m=sprite(k,0,0,w,14);m.userData.fly=i;m.userData.sh=blob(0,0,1.6);return m});
const bgs={};let cur='';
function biome(k){cur=k;const[,c,d,e]=BIO[k];const t=bgs[k]||=tex('s_'+k);S.background=t;t.wrapS=THREE.MirroredRepeatWrapping;L.load('img/s_'+k+'.webp',(i)=>{if(!envs[k]){i.mapping=THREE.EquirectangularReflectionMapping;i.colorSpace=THREE.SRGBColorSpace;envs[k]=pm.fromEquirectangular(i).texture}if(cur===k){S.environment=envs[k];S.environmentIntensity=.55}});R.shadowMap.needsUpdate=true;sun.color.set(c);sun.intensity=2.7*e;amb.color.set(c);amb.groundColor.set(d);amb.intensity=e*.62;mist.material.uniforms.c.value.set(d);sprites.forEach(m=>m.material.color.set('#fff').lerp(new THREE.Color(c),.35));document.querySelectorAll('#b button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));cover()}
$('#b').innerHTML=Object.entries(BIO).map(([k,[n]])=>`<button data-k="${k}">${n}</button>`).join('');$('#b').onclick=(e)=>e.target.dataset.k&&biome(e.target.dataset.k);
let yaw=0,pit=.68,dist=21,ty=0,W,H;const px={x:0};
function cover(){const t=S.background;if(!t)return;const a=1344/768,b=W/H,z=.88;t.matrixAutoUpdate=true;if(b>a)t.repeat.set(z,z*a/b);else t.repeat.set(z*b/a,z);t.offset.set((1-t.repeat.x)*.5-yaw/Math.PI,(1-t.repeat.y)*.5)}
function size(){W=innerWidth;H=innerHeight;R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();dist=W<H?Math.min(56,25.5*H/W):23;cover()}addEventListener('resize',size);
const pt=new Map();let grip=0,mv=0;const cv=$('#c');
cv.onpointerdown=(e)=>{if(e.isPrimary)pt.clear();cv.setPointerCapture(e.pointerId);if(!pt.size)mv=0;pt.set(e.pointerId,[e.clientX,e.clientY]);grip=0};
cv.onpointermove=(e)=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pt.set(e.pointerId,[e.clientX,e.clientY]);mv+=Math.hypot(dx,dy);if(pt.size>1){const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(grip)dist*=grip/d;grip=d;mv=99}else{yaw-=dx*.006;pit=Math.max(.36,Math.min(1.15,pit+dy*.004));cover()}dist=Math.max(9,Math.min(60,dist))};
const up=(e)=>{if(pt.delete(e.pointerId)&&e.type==='pointerup'&&mv<14)tap(e);grip=0};cv.onpointerup=up;cv.onpointercancel=up;
cv.addEventListener('wheel',(e)=>{e.preventDefault();dist=Math.max(9,Math.min(60,dist*Math.exp(e.deltaY*.001)))},{passive:false});
const ray=new THREE.Raycaster();function tap(e){ray.setFromCamera(new THREE.Vector2(e.clientX/W*2-1,1-e.clientY/H*2),cam);const h=ray.intersectObjects(houses,true)[0];if(!h)return;let g=h.object;while(!g.userData.k)g=g.parent;g.userData.pop=1;$('#n').textContent=NAMES[g.userData.k]}
let last=0,fr=0,ft=0,pr=Math.min(2,devicePixelRatio);const size0=()=>R.setSize(W,H,false);
function loop(ts){requestAnimationFrame(loop);const dt=Math.min(.05,(ts-last)/1e3||0),t=calm?0:ts/1e3;fr++;ft+=(ts-last)/1e3||0;last=ts;if(ft>1){$('#f').textContent=Math.round(fr/ft)+' images/s';window.FPS=fr/ft;if(ts>5000&&fr/ft<38&&fr/ft>4&&pr>.8){pr*=.8;R.setPixelRatio(pr);size0()}fr=ft=0}
 cam.position.set(Math.sin(yaw)*Math.cos(pit)*dist,Math.sin(pit)*dist,Math.cos(yaw)*Math.cos(pit)*dist);cam.lookAt(0,W<H?-.6:.2,0);
 for(const o of live){if(o.k==='part')o.fn(o.o,t,o.y);else o.m.material.opacity=o.a*(.86+.14*Math.sin(t*6+o.p)*Math.sin(t*2.3+o.p))}for(const c in fireM)fireM[c].uniforms.t.value=t;hot.intensity=9+Math.sin(t*7)*1.2;
 for(const g of houses){const u=g.userData;if(u.pop>0){u.pop=Math.max(0,u.pop-dt*2.2);const b=Math.sin(u.pop*Math.PI*3)*u.pop*.09;g.scale.set(1-b,1+b,1-b)}}
 for(const m of sprites){const u=m.userData;
  if(u.fly!==undefined){const a=t*.22+u.fly*Math.PI+.6,x=Math.cos(a)*4.1,z=Math.sin(a)*3.2,dir=-Math.sin(a)*Math.cos(yaw)-Math.cos(a)*Math.sin(yaw);u.z=z;m.position.set(x,1.5+Math.sin(t*2+u.fly)*.18,z);u.sh.position.set(x,.14,z);if(u.h)m.scale.set(u.w*(dir>=0?1:-1),u.h,1);m.material.side=THREE.DoubleSide;
   const p=m.geometry.attributes.position,s=Math.sin(t*4.2+u.fly*2);for(let i=0;i<p.count;i++){const X=u.g0[i*3],Y=u.g0[i*3+1],w=Math.max(0,.12-X)*Math.max(0,Y-.45)*2.6,tail=Math.max(0,-X-.1)*Math.max(0,.45-Y);p.setXY(i,X+w*s*.12,Y-w*(s*.5+.12)+tail*Math.sin(t*2.4)*.3+Math.sin(t*2.1)*.008*Y)}p.needsUpdate=true}
  else if(u.h){u.pop=Math.max(0,u.pop-dt*2.4);const b=Math.sin(u.pop*Math.PI*3)*u.pop*.1;m.scale.set(u.w*(1-b),u.h*(1+b),1)}
  m.quaternion.copy(cam.quaternion);m.renderOrder=10+m.position.z*Math.cos(yaw)+m.position.x*Math.sin(yaw)+(u.fly!==undefined?3:0)}
 R.render(S,cam)}
size();biome('glacier');requestAnimationFrame(loop);window.setB=biome;window.view=(y,p,d)=>{yaw=y;pit=p;dist=d;cover()};window.info=()=>R.info.render;setTimeout(()=>{R.shadowMap.needsUpdate=true},1500);
