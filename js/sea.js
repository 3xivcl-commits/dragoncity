// Étendue animée autour de l'île (eau, lave, banquise, orage) et panorama d'horizon planté derrière elle.
import * as THREE from './three.module.js';
import { DECOR } from './themes.js';

const SEA = -.42, CZ = 57, RAD = 70.5; // niveau de l'eau, centre et rayon de l'horizon
const at = (q, r) => [Math.sqrt(3) * (q + r / 2), r * 1.5];
const C3 = (h) => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);

export function makeSea(scene) {
const g = scene;
// Distance à la rive puis motif de cellules, calculés une fois sur de petites images
const shore=(()=>{const n=192,D=new Uint8Array(n*n*4),C=[];for(let q=-4;q<=4;q++)for(let r=-4;r<=4;r++)if(Math.abs(q+r)<=4)C.push(at(q,r));
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const X=(i+.5)/n*24-12,Z=(j+.5)/n*24-12;let m=9;for(const[a,b]of C){const u=Math.abs(X-a),v=Math.abs(Z-b);if(u+v>m+4)continue;const e=Math.max(u-.875,u*.5+v*.866-.875);if(e<m)m=e}D[(j*n+i)*4]=Math.max(0,Math.min(1,m/4))*255;D[(j*n+i)*4+3]=255}
 const t=new THREE.DataTexture(D,n,n);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t})();
const cells=(()=>{const n=512,K=8,D=new Uint8Array(n*n*4),P=[];let a=77;const r=()=>(a=a*16807%2147483647)/2147483647;for(let i=0;i<K*K;i++)P.push([.12+r()*.76,.12+r()*.76,r()]);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const X=i/n*K,Y=j/n*K,I=X|0,J=Y|0;let A=9,B=9,id=0;for(let y=-1;y<2;y++)for(let x=-1;x<2;x++){const c=P[(J+y+K)%K*K+(I+x+K)%K],u=I+x+c[0]-X,v=J+y+c[1]-Y,d=u*u+v*v;if(d<A){B=A;A=d;id=c[2]}else if(d<B)B=d}A=Math.sqrt(A);B=Math.sqrt(B);const o=(j*n+i)*4;D[o]=Math.min(1,A)*255;D[o+1]=Math.min(1,B-A)*255;D[o+2]=id*255;D[o+3]=255}
 const t=new THREE.DataTexture(D,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t})();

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
    u.mode.value = D.mode; u.deep.value.copy(C3(D.deep)); u.shal.value.copy(C3(D.shal)); u.line.value.copy(C3(D.foam)); u.far.value.copy(C3(D.far));
    const m = maps[D.pano] ||= new THREE.TextureLoader().load(`img/h_${D.pano}.webp`); m.wrapS = THREE.MirroredRepeatWrapping; v.m.value = m; v.v0.value = D.line; v.sky.value.copy(C3(D.low)); v.tint.value.copy(C3(D.tint));
    scene.background = skies[k] ||= (() => {
      const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), s = x.createLinearGradient(0, 0, 0, 256);
      s.addColorStop(0, D.high); s.addColorStop(.3, D.low); s.addColorStop(1, D.low); x.fillStyle = s; x.fillRect(0, 0, 4, 256);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
  },
};
}
