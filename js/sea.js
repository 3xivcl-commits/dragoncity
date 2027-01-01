// Étendue animée autour de l'île (eau, lave, banquise, orage) et panorama d'horizon planté derrière elle.
import * as THREE from './three.module.js';
import { DECOR } from './themes.js';

const SEA = -.42, CZ = 57, RAD = 70.5; // niveau de l'eau, centre et rayon de l'horizon
/** Distance du centre de l'île au bord de l'eau, selon la direction. */
export const beachR = (a) => 10.7 * 9.7 / Math.hypot(9.7 * Math.cos(a), 10.7 * Math.sin(a)) + .2 * Math.sin(3 * a + 1) + .16 * Math.sin(5 * a + 2) + .1 * Math.sin(9 * a);
const C3 = (h) => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);

export function makeSea(scene) {
const g = scene;
// Distance à la rive puis motif de cellules, calculés une fois sur de petites images
const shore=(()=>{const n=192,D=new Uint8Array(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const X=(i+.5)/n*32-16,Z=(j+.5)/n*32-16,m=Math.hypot(X,Z)-beachR(Math.atan2(Z,X));D[(j*n+i)*4]=Math.max(0,Math.min(1,m/4))*255;D[(j*n+i)*4+3]=255}
 const t=new THREE.DataTexture(D,n,n);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t})();
// Plage : un anneau de sable en pente douce qui s'enfonce sous l'eau, plus sombre là où la vague le mouille
const sand=(()=>{const N=128,K=14,P=[],C=[],U=[],I=[];for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,R=beachR(a);for(let k=0;k<=K;k++){const r=5+(R+1-5)*k/K,d=R-r,x=Math.cos(a)*r,z=Math.sin(a)*r,w=Math.min(1,Math.max(0,d/.75));
  P.push(x,d>1.6?-.24+.025*Math.sin(x*1.9+z)*Math.sin(z*1.6):SEA+.18*Math.sign(d)*Math.pow(Math.abs(d)/1.6,.8),z);U.push(x*.16,z*.16);const q=.7+.3*w;C.push(q,q*(.97+.03*w),q*(.93+.07*w));if(i<N&&k<K){const o=i*(K+1)+k;I.push(o,o+K+1,o+1,o+1,o+K+1,o+K+2)}}}
 const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setAttribute('color',new THREE.Float32BufferAttribute(C,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));q.setIndex(I);q.computeVertexNormals();
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#f4f4f4';x.fillRect(0,0,256,256);let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;
 for(let i=0;i<9;i++){x.strokeStyle=i%2?'rgba(255,255,255,.5)':'rgba(150,120,90,.14)';x.lineWidth=3+r()*3;x.beginPath();for(let u=0;u<=256;u+=8)x.lineTo(u,14+i*28+Math.sin(u/256*Math.PI*2*(1+i%3)+i)*7);x.stroke()}for(let i=0;i<1500;i++){x.fillStyle=r()<.5?'rgba(130,95,60,.2)':'rgba(255,255,255,.7)';x.fillRect(r()*256,r()*256,1.6,1.6)}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.Mesh(q,new THREE.MeshStandardMaterial({map:t,vertexColors:true,roughness:1}));m.receiveShadow=true;g.add(m);return m})();
const cells=(()=>{const n=512,K=8,D=new Uint8Array(n*n*4),P=[];let a=77;const r=()=>(a=a*16807%2147483647)/2147483647;for(let i=0;i<K*K;i++)P.push([.12+r()*.76,.12+r()*.76,r()]);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const X=i/n*K,Y=j/n*K,I=X|0,J=Y|0;let A=9,B=9,id=0;for(let y=-1;y<2;y++)for(let x=-1;x<2;x++){const c=P[(J+y+K)%K*K+(I+x+K)%K],u=I+x+c[0]-X,v=J+y+c[1]-Y,d=u*u+v*v;if(d<A){B=A;A=d;id=c[2]}else if(d<B)B=d}A=Math.sqrt(A);B=Math.sqrt(B);const o=(j*n+i)*4;D[o]=Math.min(1,A)*255;D[o+1]=Math.min(1,B-A)*255;D[o+2]=id*255;D[o+3]=255}
 const t=new THREE.DataTexture(D,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t})();

const sea=new THREE.Mesh(new THREE.CircleGeometry(RAD+1,128),new THREE.ShaderMaterial({uniforms:{t:{value:0},mode:{value:0},s:{value:shore},v:{value:cells},deep:{value:C3('#1ba7b5')},shal:{value:C3('#fff')},line:{value:C3('#fff')},far:{value:C3('#fff')}},
vertexShader:'varying vec2 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}',
fragmentShader:`varying vec2 w;uniform float t,mode;uniform sampler2D s,v;uniform vec3 deep,shal,line,far;
vec3 cell(vec2 p,float k){return texture2D(v,(p+vec2(t*.12,t*.07)*k)/8.).rgb;}
void main(){vec2 q=(w+16.)/32.;float d=(q.x<0.||q.y<0.||q.x>1.||q.y>1.)?4.:texture2D(s,q).r*4.;
 vec2 e=(w+vec2(-.45,.3)+16.)/32.;float sh=(e.x<0.||e.y<0.||e.x>1.||e.y>1.)?4.:texture2D(s,e).r*4.;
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
 c*=1.-.1*(1.-smoothstep(0.,.35,sh));
 float n=.06*sin(w.x*5.+t)+.06*sin(w.y*6.-t*1.2),f=1.-smoothstep(.10,.16,d+n);
 float r2=fract(t*.16),o=r2*1.1+.15;f=max(f,(1.-smoothstep(.02,.07,abs(d+n-o)))*(1.-r2)*.7);
 c=mix(c,line,f*(mode>.5&&mode<1.5?.8:.9));c=mix(c,far,fa*.9);gl_FragColor=vec4(c,1.);}`}));
sea.rotation.x=-Math.PI/2;sea.position.set(0,SEA,CZ);g.add(sea);
// Panorama courbe, planté derrière l'eau : il appartient au monde, il ne suit pas l'écran
const PH=7.6,arc=1.5,wall=new THREE.Mesh(new THREE.CylinderGeometry(RAD,RAD,PH,72,1,true,Math.PI-arc/2,arc),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,uniforms:{m:{value:null},v0:{value:.3},sky:{value:C3('#fff')},rep:{value:RAD*arc/PH},tint:{value:C3('#fff')}},
vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec2 u;uniform sampler2D m;uniform float v0,rep;uniform vec3 sky,tint;void main(){float H=1.-v0;vec2 p=vec2((u.x-.5)*rep*H/2.4+.27,v0+u.y*H);vec4 c=texture2D(m,p);c.rgb*=tint;
 c.rgb=mix(c.rgb,sky,smoothstep(.62,.93,u.y));gl_FragColor=vec4(c.rgb,smoothstep(0.,.045,u.y));}`}));
wall.position.set(0,SEA+PH/2,CZ);wall.renderOrder=0;g.add(wall);

const maps = {}, skies = {};
return {
  time(t) { sea.material.uniforms.t.value = t; },
  theme(k) {
    const D = DECOR[k], u = sea.material.uniforms, v = wall.material.uniforms;
    sand.material.color.set(D.sand); u.mode.value = D.mode; u.deep.value.copy(C3(D.deep)); u.shal.value.copy(C3(D.shal)); u.line.value.copy(C3(D.foam)); u.far.value.copy(C3(D.far));
    const m = maps[D.pano] ||= new THREE.TextureLoader().load(`img/h_${D.pano}.webp`); m.wrapS = THREE.MirroredRepeatWrapping; v.m.value = m; v.v0.value = D.line; v.sky.value.copy(C3(D.low)); v.tint.value.copy(C3(D.tint));
    scene.background = skies[k] ||= (() => {
      const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), s = x.createLinearGradient(0, 0, 0, 256);
      s.addColorStop(0, D.high); s.addColorStop(.3, D.low); s.addColorStop(1, D.low); x.fillStyle = s; x.fillRect(0, 0, 4, 256);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
  },
};
}
