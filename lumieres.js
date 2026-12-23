// « Deux lumières » : deux lumières se cherchent dans une forêt la nuit, se croisent sans se voir, se répondent, se trouvent.
// Elles deviennent une étoile, qui va se poser à la place exacte de celle du film, et le film s'ouvre autour d'elle.
import * as THREE from "three";
import { audio } from "./salle.js";
const FILM = "deux-lumieres.mp4?v=3", RENCONTRE = 21, OUVERTURE = 24, ÉTOILE_DU_FILM = 0.159;       // à quelle hauteur du film se trouve l'étoile, au premier plan
const V = (x, y, z) => new THREE.Vector3(x, y, z), $ = (n) => document.getElementById(n);
const borne = (x) => Math.max(0, Math.min(1, x)), doux = (a, b, x) => { const k = borne((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const essai = { fige: null, t: 0 };

// ---------- les chemins : [seconde, x, y, z] ----------
const DORÉE = [[0, -2.6, 1.0, 9], [3, -2.2, 1.7, 10.6], [5.5, -0.6, 1.2, 7.8], [8, 1.5, 1.8, 7.4], [10, 2.9, 1.2, 1], [12, 3.3, 1.6, -13.6], [14.6, 3.4, 1.5, -14.6]];
const BLEUE = [[3.2, 2.7, 1.0, 5], [5.5, 2.5, 2.0, 9.4], [8, 0.8, 1.5, 11.9], [10, -2.2, 1.4, 5], [12, -2.8, 1.6, -7.4], [14.6, -2.9, 1.4, -8]];
const CAMÉRA = [[0, 0, 1.75, 20.5], [5, 0.3, 1.65, 19], [8, 0.2, 1.7, 18.4], [10.5, -1.5, 1.75, 12.6], [12.5, -0.5, 1.7, 7.4], [15, 0, 1.6, 5.6], [18, 0, 1.6, 2.6], [21, 0, 1.5, 0.9], [24, 0, 1.5, 0.6]];
const REGARD = [[0, -0.5, 3.6, 8], [5, 0.2, 3.0, 8], [8, 0.5, 2.7, 8], [10.5, 0, 2.9, -4], [12.5, 0.2, 2.9, -10], [15, 0, 2.7, -10], [18, 0, 2.8, -10], [21, 0, 4.1, -10], [24, 0, 4.6, -10]];
function suivre(cl, t, o) {
  let i = 0; while (i < cl.length - 2 && t > cl[i + 1][0]) i++;
  const p1 = cl[i], p2 = cl[i + 1], p0 = cl[i - 1] || p1, p3 = cl[i + 2] || p2, d = p2[0] - p1[0], k = borne((t - p1[0]) / d), k2 = k * k, k3 = k2 * k;
  const c = (n) => { const m1 = p1 === p0 ? 0 : (p2[n] - p0[n]) / (p2[0] - p0[0]) * d, m2 = p3 === p2 ? 0 : (p3[n] - p1[n]) / (p3[0] - p1[0]) * d; return (2 * k3 - 3 * k2 + 1) * p1[n] + (k3 - 2 * k2 + k) * m1 + (3 * k2 - 2 * k3) * p2[n] + (k3 - k2) * m2; };
  return o.set(c(1), c(2), c(3));
}
const LIEU = V(0, 4.7, -10);                      // là où elles se trouvent, au-dessus du lac
function ronde(t, sens, o) {                      // elles tournent l'une autour de l'autre, de plus en plus près, en montant
  const s = borne((t - 17.4) / (RENCONTRE - 17.4)), a = 2 * Math.PI * (0.7 * s + 1.9 * s * s) + (sens > 0 ? 0 : Math.PI), r = 2.5 * Math.pow(1 - s, 0.85);
  return o.set(LIEU.x + Math.cos(a) * r, 1.4 + (LIEU.y - 1.4) * Math.pow(s, 1.7), LIEU.z + Math.sin(a) * r * 0.85);
}
const tmpA = V(0, 0, 0), tmpB = V(0, 0, 0);
function chemin(cl, sens, t, o) {
  if (t < 14.8) suivre(cl, t, o);
  else if (t < 17.4) {                            // elles se sont vues : elles s'élancent
    const k = (t - 14.8) / 2.6, e = k * k * (2 - k * 1.0), a = cl.at(-1); ronde(17.4, sens, tmpB); const u = 1 - e;
    ronde(17.52, sens, tmpA).sub(tmpB).multiplyScalar(-6).add(tmpB);             // la dernière courbe entre droit dans la ronde
    o.set(u * u * a[1] + 2 * u * e * tmpA.x + e * e * tmpB.x, u * u * a[2] + 2 * u * e * 0.7 + e * e * tmpB.y, u * u * a[3] + 2 * u * e * tmpA.z + e * e * tmpB.z);
  } else ronde(t, sens, o);
  const vie = 1 - doux(17, 20, t); o.y += Math.sin(t * 2.3 + sens) * 0.09 * vie; o.x += Math.sin(t * 1.7 + sens * 2) * 0.07 * vie; return o;
}
const coup = (t, à, d = 0.55) => (t < à ? 0 : Math.exp(-(t - à) / d) * Math.min(1, (t - à) * 14));
const forceA = (t) => doux(0.4, 1.8, t) * (1 - 0.5 * doux(9.8, 11.6, t) + 0.6 * doux(13.6, 15.4, t)) + 1.5 * coup(t, 12) + 2 * coup(t, 12.4, 0.8) + 0.8 * doux(18, 21, t);
const forceB = (t) => doux(3.4, 4.6, t) * (1 - 0.5 * doux(9.8, 11.6, t) + 0.6 * doux(13.6, 15.4, t)) + 1.5 * coup(t, 13.5) + 2 * coup(t, 13.9, 0.8) + 0.8 * doux(18, 21, t);

// ---------- ce que les shaders partagent ----------
const U = { t: { value: 0 }, uA: { value: V(0, 0, 0) }, uB: { value: V(0, 0, 0) }, cA: { value: V(0, 0, 0) }, cB: { value: V(0, 0, 0) }, voir: { value: 0 }, joie: { value: 0 }, onde: { value: -1 }, dpr: { value: 2 } };
const TÊTE = `uniform float t, voir, joie, onde; uniform vec3 uA, uB, cA, cB;
float h1(float n){ return fract(sin(n)*43758.5453); }
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float bruit(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*bruit(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s; }
vec3 lampe(vec3 p, vec3 n, float dos){ vec3 a=uA-p, b=uB-p; float da=dot(a,a), db=dot(b,b);
  return cA*(max(0.,dot(n,a/sqrt(da+.01)))*(1.-dos)+dos)*2.6/(1.+da*.42)+cB*(max(0.,dot(n,b/sqrt(db+.01)))*(1.-dos)+dos)*2.6/(1.+db*.42); }
vec3 brume(vec3 c, float d){ return mix(c, vec3(.030,.062,.150)+joie*vec3(.03,.06,.11), 1.-exp(-d*.017)); }
`;
const mat = (vertexShader, fragmentShader, plus = {}, u = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...u }, vertexShader: TÊTE + vertexShader, fragmentShader: TÊTE + fragmentShader, ...plus });
const LUMINEUX = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

function hacher(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function relief(x, z) {                           // le même sol pour la neige et pour le pied des arbres ; le lac est plat
  const q = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (hacher(i, j) * (1 - a) + hacher(i + 1, j) * a) * (1 - b) + (hacher(i, j + 1) * (1 - a) + hacher(i + 1, j + 1) * a) * b; };
  const l = lac(x, z); return l < 1 ? -0.02 : Math.min(1, (l - 1) * 3.2) * (0.10 + 0.72 * q(x * 0.42, z * 0.42) + 0.30 * q(x * 1.3, z * 1.3)) * (1 + Math.max(0, l - 1.6) * 0.35);
}
const lac = (x, z) => Math.hypot(x / (6.6 + 0.7 * Math.sin(z * 0.7)), (z + 10) / (11 + 0.8 * Math.sin(x * 0.9)));

async function construire() {
  const S = new THREE.Scene(), charge = new THREE.TextureLoader();
  const arbres = await Promise.all(["course/arbre_0.webp", "course/arbre_1.webp"].map((f) => charge.loadAsync(f)));
  // le ciel : montagnes, aurore, voie lactée ; le même, renversé, se voit dans la glace
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 24), mat("varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", `varying vec3 d;
    float crete(float a, float g, float h, float b){ return b+h*(fbm(vec2(a*g,g))+.35*abs(bruit(vec2(a*g*3.1,g+9.))-.5)+.12*bruit(vec2(a*g*11.,3.))); }
    void main(){ vec3 r=normalize(d); float y=abs(r.y), a=atan(r.x,-r.z); vec3 c=mix(vec3(.040,.085,.190), vec3(.008,.014,.055), smoothstep(0.,.62,y));
      vec2 q=vec2(a*2.6,y*2.6); float v=fbm(q*1.3+vec2(q.y*1.2,0.)); c+=vec3(.045,.05,.11)*smoothstep(.42,.8,v)*smoothstep(.1,.5,y);
      for(int k=0;k<3;k++){ float e=38.+float(k)*34.; vec2 g=vec2(a,y)*e, i=floor(g), f=fract(g)-.5; float h=h2(i+float(k)*17.); vec2 o=(vec2(h1(h*91.),h1(h*37.))-.5)*.6; float l=length(f-o);
        float s=step(.80,h)*(.55+.45*sin(t*(1.+h*3.)+h*80.)); c+=mix(vec3(.75,.85,1.),vec3(1.,.9,.75),h1(h*7.))*s*(smoothstep(.10,.0,l)+.25*smoothstep(.3,0.,l))*(1.1-float(k)*.28)*smoothstep(.03,.25,y); }
      for(int k=0;k<2;k++){ float z=float(k), x=a*(2.1+z*.9)+z*4.+.35*sin(t*.11+z); float pied=.30+z*.13+.16*(fbm(vec2(x*.9,t*.045+z*5.))-.5)*2.; float u=(y-pied)/(.30+.2*joie); float rideau=.45+.55*fbm(vec2(x*9.+fbm(vec2(x*2.,t*.09))*3.,t*.16)); float o=smoothstep(-.06,.05,u)*exp(-max(u,0.)*3.6)*rideau;
        c+=mix(vec3(.06,.62,.46),vec3(.36,.20,.72),clamp(u*1.5,0.,1.))*o*(.34+1.0*joie)*(.55+.45*sin(x*1.3+t*.1)); }
      float m1=crete(a,8.,.06,.0);
      if(y<m1+.012*abs(fract(a*70.)-.5)*2.) c=vec3(.012,.026,.062)*(1.+joie);
      c+=vec3(.035,.07,.14)*exp(-y*16.);
      if(r.y<0.) c*=.8;
      gl_FragColor=vec4(c*voir,1.); }`, { side: THREE.BackSide, depthWrite: false }));
  ciel.renderOrder = -10; ciel.frustumCulled = false; S.add(ciel);

  // les montagnes : un vrai massif, avec ses arêtes, ses couloirs de neige et ses rochers
  const bruitJS = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, a = f * f * f * (f * (f * 6 - 15) + 10), b = g * g * g * (g * (g * 6 - 15) + 10); return (hacher(i, j) * (1 - a) + hacher(i + 1, j) * a) * (1 - b) + (hacher(i, j + 1) * (1 - a) + hacher(i + 1, j + 1) * a) * b; };
  const massif = (x, z) => { let h = 0, a = 1, w = 1, X = x * 0.030 + 5.3 + 0.35 * bruitJS(x * 0.05, z * 0.05), Z = z * 0.030 + 2.1; for (let k = 0; k < 7; k++) { let n = 1 - Math.abs(2 * bruitJS(X, Z) - 1); n *= n * w; w = Math.min(1, n * 1.7); h += n * a; a *= 0.5; const X2 = 1.62 * X - 1.18 * Z + 1.7; Z = 1.18 * X + 1.62 * Z + 9.2; X = X2; } return h; };
  const gm = new THREE.PlaneGeometry(210, 74, 420, 150); gm.rotateX(-Math.PI / 2); gm.translate(0, 0, -99); const pm = gm.attributes.position;
  for (let i = 0; i < pm.count; i++) { const x = pm.getX(i), z = pm.getZ(i), fond = borne((-62 - z) / 34); pm.setY(i, -1 + fond * (7 + 25 * massif(x, z)) * (0.72 + 0.28 * Math.min(1, Math.abs(x + 4) / 34))); }
  gm.computeVertexNormals();
  for (const sens of [-1, 1]) { const o = new THREE.Mesh(gm, mat("uniform float sens; varying vec3 vP, vN; void main(){ vP=position; vN=normal; vec3 p=position; p.y*=sens; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }", `varying vec3 vP, vN; uniform float sens; void main(){ vec3 n=normalize(vN); float g=fbm(vP.xz*.9+vP.y*.5), g2=fbm(vec2(vP.x*.35+vP.z*.2,vP.y*1.6)); n=normalize(n+vec3(g-.5,0.,g2-.5)*.7);
      float neige=smoothstep(.36,.60,n.y+(g2-.5)*.45+vP.y*.004); vec3 lune=normalize(vec3(-.62,.52,.58)); float l=max(0.,dot(n,lune)), ciel=.5+.5*n.y;
      vec3 roc=vec3(.075,.095,.17)*(.5+.9*g2), c=mix(roc,vec3(.52,.64,.95),neige)*(l*.62+ciel*.13); c+=neige*joie*vec3(.10,.42,.42)*ciel; c=mix(c,vec3(.050,.095,.205)+joie*vec3(.03,.10,.12),clamp(exp(-vP.y*.085)*.85+.16,0.,1.)); gl_FragColor=vec4(c*voir*(sens<0.?.7:1.),1.); }`, { side: THREE.DoubleSide }, { sens: { value: sens } })); o.frustumCulled = false; o.renderOrder = sens < 0 ? -8 : -7; S.add(o); }

  // la forêt
  let graine = 11; const al = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; }, bois = [[1.25, 9.7, 4.6], [-3.4, 7.6, 6.4], [3.9, 6.8, 6.8], [-4.4, 12.2, 7.4], [4.1, 12.6, 7], [-2.9, 15.6, 3], [3.0, 16.6, 3.2], [-1.75, 14.2, 1.5], [1.9, 14.9, 1.2], [-2.7, 13.5, 2.3], [1.35, 13.4, 0.8], [-1.3, 12.6, 0.7], [2.6, 10.9, 1.9], [-2.0, 3.4, 1.7], [2.7, 3.0, 2.2], [1.9, 2.0, 1.1], [-3.0, 1.6, 2.6]];
  const passe = V(0, 0, 0);
  for (let n = 0; n < 2600 && bois.length < 190; n++) {
    const loin = al() < 0.45, x = (al() - 0.5) * (loin ? 74 : 30), z = loin ? -20 - al() * 34 : -26 + al() * 44, h = 4.6 + al() * 4.6 + (loin ? 2 : 0), l = h * 0.31;
    if (lac(x, z) < 1.16 + (z > -10 ? 0.12 : 0)) continue;
    if (z > -4) { let k = 0; while (k < 15 && suivre(CAMÉRA, k, passe).z > z) k += 0.5; if (Math.abs(x - passe.x) < l + 1.6 + Math.max(0, z - 11) * 0.12) continue; }
    if (bois.some((b) => Math.hypot(b[0] - x, b[1] - z) < (loin ? 1.5 : 2.1))) continue;
    if (Math.abs(x) > 4 + (21.5 - z) * 0.52) continue;                       // hors de l'écran, inutile
    bois.push([x, z, h]);
  }
  const tranche = (sens) => arbres.forEach((map, n) => {
    const liste = bois.filter((_, i) => i % 2 === n), g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1, 1, sens < 0 ? 14 : 1); p.translate(0, 0.5, 0);
    g.index = p.index; g.attributes.position = p.attributes.position; g.attributes.uv = p.attributes.uv;
    g.setAttribute("pied", new THREE.InstancedBufferAttribute(new Float32Array(liste.flatMap(([x, z, h]) => [x, relief(x, z) - 0.18, z, h])), 4)); g.instanceCount = liste.length;
    const o = new THREE.Mesh(g, mat(`attribute vec4 pied; varying vec2 u; varying vec3 vP, vF, vD; uniform float sens; void main(){ u=uv; vec3 f=cameraPosition-pied.xyz; f.y=0.; f=normalize(f); vec3 dr=vec3(f.z,0.,-f.x); if(h1(pied.x*7.)>.5) u.x=1.-u.x;
        vec3 p=pied.xyz+dr*position.x*pied.w*.625+vec3(0,position.y*pied.w,0); vP=p; vF=f; vD=dr*(position.x*2.); p.y*=sens; if(sens<0.) p.x+=sin(p.y*5.+t*1.1+p.z)*.035*min(1.,-p.y); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      `uniform sampler2D map; varying vec2 u; varying vec3 vP, vF, vD; uniform float sens; void main(){ vec4 m=texture2D(map,u); float a=(m.a-.45)/max(fwidth(m.a),.001)+.5; if(m.a<.25) discard; vec3 b=m.a>.01?m.rgb:vec3(0.);
        float c=length(vD); vec3 n=normalize(vD+vF*sqrt(max(.05,1.-c*c*.8))+vec3(0,.25,0)); float neige=smoothstep(.25,.7,dot(b,vec3(.33)));
        vec3 l=b*(vec3(.16,.23,.48)+joie*vec3(.42,.62,.95)*.55)+(b*1.25+neige*.12)*lampe(vP,n,.13); l=brume(l,distance(vP,cameraPosition)); gl_FragColor=vec4(l*voir*(sens<0.?.62:1.),clamp(a,0.,1.)); }`, { alphaToCoverage: true, side: THREE.DoubleSide }, { map: { value: map }, sens: { value: sens } }));
    o.frustumCulled = false; o.renderOrder = sens < 0 ? -5 : 2; S.add(o);
  });
  tranche(-1); tranche(1);

  // la neige, et la glace du lac, où tout se reflète
  const sol = new THREE.PlaneGeometry(96, 96, 230, 230); sol.rotateX(-Math.PI / 2); sol.translate(0, 0, -18);
  const ps = sol.attributes.position, lc = new Float32Array(ps.count); for (let i = 0; i < ps.count; i++) { ps.setY(i, relief(ps.getX(i), ps.getZ(i))); lc[i] = lac(ps.getX(i), ps.getZ(i)); }
  sol.computeVertexNormals(); sol.setAttribute("lac", new THREE.BufferAttribute(lc, 1));
  const terre = new THREE.Mesh(sol, mat("attribute float lac; varying vec3 vP, vN; varying float vL; void main(){ vP=position; vN=normal; vL=lac; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", `varying vec3 vP, vN; varying float vL;
    vec2 fente(vec2 p){ vec2 i=floor(p), f=fract(p); float a=9., b=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 o=vec2(h2(i+g),h2(i+g+41.3)); float d=length(g+o-f); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return vec2(a,b-a); }
    void main(){ vec2 p=vP.xz; float d=distance(vP,cameraPosition); float e=.02; vec3 n=normalize(vN);
      float g=fbm(p*2.1), gx=fbm(p*2.1+vec2(.12,0.))-g, gz=fbm(p*2.1+vec2(0.,.12))-g; float ri=sin(p.y*5.2+p.x*1.6+fbm(p*.9)*9.)*.5+.5; float vent=smoothstep(.35,.7,fbm(p*.45+9.)); vec3 ns=normalize(n+vec3(-gx,0.,-gz)*2.2*exp(-d*.03)+(vec3(bruit(p*23.),0.,bruit(p*23.+9.))-vec3(.5,0.,.5))*.34*exp(-d*.16)+vec3(.10,0.,.34)*(ri-.5)*vent*exp(-d*.05));
      vec3 blanc=vec3(.80,.88,1.)*(.86+.24*g); float gr=70.*exp2(floor(max(0.,2.6-log2(max(d,.6))))); vec2 cg=p*gr; float grain=h2(floor(cg)); float eclat=step(.982,grain)*smoothstep(.5,.15,length(fract(cg)-.5))*pow(.5+.5*sin(grain*900.+t*2.+dot(vP-cameraPosition,vec3(3.,1.,2.))),6.)*exp(-d*.12);
      vec3 l=lampe(vP,ns,.10), c=blanc*(vec3(.085,.135,.30)*(.25+.75*ns.y+.75*ns.x-.35*ns.z)*(1.-.18*vent*ri)+joie*vec3(.26,.38,.60)+l*.85)+eclat*(vec3(.35,.45,.7)+l*3.);
      float bord=vL+(fbm(p*1.7)-.5)*.16, glace=1.-smoothstep(.93,1.0,bord);
      vec2 f=fente(p*.42+fbm(p*.8)*.9), f2=fente(p*1.25+7.); float fissure=smoothstep(.035,.0,f.y)*.8+smoothstep(.03,0.,f2.y)*.25; float givre=smoothstep(.52,.78,fbm(p*.55+2.))*.75;
      vec3 li=lampe(vP,vec3(0,1,0),.25); vec3 gl=mix(vec3(.018,.045,.10),vec3(.10,.17,.30),givre*.6)+fissure*vec3(.10,.17,.27)+(.07+fissure*.55+givre*.38)*li+joie*vec3(.03,.07,.12);
      float ang=1.-abs(normalize(cameraPosition-vP).y); float ag=clamp(.30-.20*ang*ang+fissure*.32+givre*.38,0.,1.);
      if(onde>0.){ float r=distance(p,vec2(0.,-10.)), R=17.*(1.-exp(-onde*1.15)); float a=exp(-pow((r-R)*1.5,2.))*exp(-onde*1.1)+.5*exp(-pow((r-R*.72)*2.2,2.))*exp(-onde*1.3); gl+=a*vec3(.65,.85,1.2); c+=a*vec3(.5,.62,.85); ag=clamp(ag+a,0.,1.); }
      c+=smoothstep(.10,.0,abs(bord-1.02))*vec3(.05,.08,.13);
      c=mix(c,gl,glace); float al=mix(1.,ag,glace); c=brume(c,d*(1.-glace*.6)); gl_FragColor=vec4(c*voir,al); }`, { transparent: true }));
  terre.renderOrder = 1; terre.frustumCulled = false; S.add(terre);

  // les lumières elles-mêmes : un cœur, un halo, de fines branches
  const carré = new THREE.PlaneGeometry(1, 1), lueurs = [];
  const lueur = (genre, taille, devant, sens = 1) => { const u = { pos: { value: V(0, 0, 0) }, teinte: { value: V(0, 0, 0) }, taille: { value: taille }, tour: { value: 0 }, sens: { value: sens }, seule: { value: 0 } };
    const o = new THREE.Mesh(carré, mat("varying vec2 u; uniform vec3 pos; uniform float taille, sens; void main(){ u=position.xy*2.; vec3 p=pos; p.y*=sens; vec4 v=viewMatrix*vec4(p,1.); v.xy+=position.xy*taille; v.z+=.25; gl_Position=projectionMatrix*v; }",
      `varying vec2 u; uniform vec3 teinte; uniform float tour, seule, sens; void main(){ float r=length(u); if(r>1.) discard; float bord=pow(1.-r,2.); float c=cos(tour), s=sin(tour); vec2 q=mat2(c,-s,s,c)*u; vec3 o;
        ${genre === "halo" ? "o=teinte*(bord*bord*.55);" : genre === "etoile" ? `vec2 k=abs(q), w=abs(mat2(.7071,-.7071,.7071,.7071)*q); float b=exp(-k.x*70.)*pow(max(0.,1.-k.y),3.)+exp(-k.y*70.)*pow(max(0.,1.-k.x),3.); float b2=exp(-w.x*80.)*pow(max(0.,1.-w.y*1.9),3.)+exp(-w.y*80.)*pow(max(0.,1.-w.x*1.9),3.); o=teinte*(b*1.5+b2*.7+bord*bord*.10+.020/(r+.02)*bord)+vec3(1.)*(exp(-r*r*900.)*1.6+b*.35);`
        : "vec2 k=abs(q); float b=exp(-k.x*34.)*pow(max(0.,1.-k.y),3.)+exp(-k.y*34.)*pow(max(0.,1.-k.x),3.); o=teinte*(.055/(r+.045)*bord+b*.55)+vec3(1.)*exp(-r*r*420.)*min(1.4,dot(teinte,vec3(.5)));"}
        if(sens<0.) o*=.5; gl_FragColor=vec4(o*mix(voir,1.,seule),0.); }`, { ...LUMINEUX, depthTest: !devant }, u)); o.renderOrder = sens < 0 ? -2 : 6; o.frustumCulled = false; S.add(o); const l = { o, u }; lueurs.push(l); return l; };
  const A = [lueur("coeur", 2.4, false), lueur("halo", 7, true), lueur("coeur", 2.4, false, -1)], B = [lueur("coeur", 2.4, false), lueur("halo", 7, true), lueur("coeur", 2.4, false, -1)];
  const étoile = [lueur("etoile", 9, true), lueur("halo", 22, true), lueur("etoile", 9, false, -1)];
  // les traînées : la lumière laisse son chemin derrière elle
  const NT = 420, grain = (n, taille, vert, ordre = 5) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const k = new Float32Array(n * 4); for (let i = 0; i < k.length; i++) k[i] = al(); g.setAttribute("k", new THREE.BufferAttribute(k, 4)); const c = new THREE.BufferAttribute(new Float32Array(n * 3), 3); g.setAttribute("c", c);
    const faire = (sens) => { const o = new THREE.Points(g, mat(`attribute vec4 k; attribute vec3 c; varying vec3 vC; uniform float sens, dpr; void main(){ vec3 p=position; vC=c; float ta=${taille}; ${vert} p.y*=sens; if(sens<0.) vC*=.5; vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(ta*dpr*420./-v.z,1.,64.); }`, "varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float a=pow(1.-r,2.); gl_FragColor=vec4(vC*a*voir,0.); }", LUMINEUX, { sens: { value: sens }, dpr: U.dpr })); o.frustumCulled = false; o.renderOrder = sens < 0 ? -2 : ordre; S.add(o); return o; }; faire(-1); return { g, o: faire(1), k }; };
  const traînées = [grain(NT, "mix(.20,.05,k.w)", ""), grain(NT, "mix(.20,.05,k.w)", "")];
  // la neige qui tombe, et la gerbe quand elles se trouvent
  grain(620, "mix(.035,.085,k.w)", "vec3 b=vec3(22.,13.,26.), o=cameraPosition+vec3(0.,1.5,-11.); p=k.xyz*b; p.y-=t*(.35+k.w*.5); p.x+=sin(t*.5+k.z*40.)*.5; p=mod(p-o,b)-b*.5+o; if(p.y<.0) ta=0.; vC=vec3(.30,.38,.56)*(.5+k.w)*(1.+joie*1.4)+lampe(p,vec3(0.),1.)*.9;", 4);
  const gerbe = grain(900, "mix(.05,.17,k.w*k.w)", `float x=max(0.,onde); float an=k.x*6.2832, h=k.y*2.-1.; vec3 dir=vec3(cos(an)*sqrt(1.-h*h),h,sin(an)*sqrt(1.-h*h)); p=vec3(0.,4.7,-10.)+dir*(1.-exp(-x*(1.2+k.z*1.6)))*(2.+k.w*6.); p.y-=x*x*.22*(.4+k.z); p.x+=sin(x*2.+k.z*30.)*.2; if(p.y<.05) p.y=.05; vC=mix(vec3(1.,.72,.34),vec3(.42,.82,1.),step(.5,k.z))*step(.0001,onde)*exp(-x*.75)*(.55+.45*sin(t*9.+k.x*60.))*1.6;`, 5);
  const p = V(0, 0, 0), CA = V(1, 0.66, 0.27), CB = V(0.27, 0.74, 1), CE = V(0.62, 0.84, 1);
  function traîner(tr, cl, sens, t, naissance, couleur, force) {
    const P = tr.g.attributes.position, C = tr.g.attributes.c, k = tr.k, tête = Math.min(t, RENCONTRE);
    for (let i = 0; i < NT; i++) {
      const fil = i < 250, âge = fil ? i / 250 * 1.5 : k[i * 4] * 2.8, à = tête - âge, mort = t - tête; if (à < naissance) { C.setXYZ(i, 0, 0, 0); continue; }
      chemin(cl, sens, à, p); const s = fil ? âge * 0.05 : 0.10 + âge * 0.34;
      P.setXYZ(i, p.x + (k[i * 4 + 1] - 0.5) * s * 2, Math.max(0.05, p.y + (k[i * 4 + 2] - 0.5) * s * 2 - (fil ? 0 : âge * 0.16)), p.z + (k[i * 4 + 3] - 0.5) * s * 2);
      const e = (fil ? 0.34 * Math.pow(1 - âge / 1.5, 1.6) : 0.9 * Math.pow(1 - âge / 2.8, 1.4) * (0.5 + 0.5 * Math.sin(t * 11 + i))) * Math.min(1.5, 0.35 + force) * Math.exp(-mort * 3); C.setXYZ(i, couleur.x * e, couleur.y * e, couleur.z * e);
    }
    P.needsUpdate = C.needsUpdate = true;
  }
  const cam = new THREE.PerspectiveCamera(58, 1, 0.1, 400), but = V(0, 0, 0), place = V(0, 0, 0);
  return { S, cam, poser(t, large, haut) {
    cam.aspect = large / haut; cam.fov = large > haut ? 48 : 58; cam.updateProjectionMatrix(); suivre(CAMÉRA, t, cam.position); suivre(REGARD, t, but); cam.position.y += Math.sin(t * 0.8) * 0.03; cam.lookAt(but); cam.updateMatrixWorld();
    const unies = t >= RENCONTRE, x = Math.max(0, t - RENCONTRE); U.t.value = t; U.onde.value = unies ? x : -1;
    U.voir.value = doux(0, 1.8, t) * (1 - doux(22.6, 23.9, t)); U.joie.value = unies ? Math.min(1, x * 9) * (0.55 + 0.75 * Math.exp(-x * 1.8)) : 0.10 * doux(18, 21, t);
    const fa = unies ? 0 : forceA(t), fb = unies ? 0 : forceB(t), va = 0.94 + 0.06 * Math.sin(t * 9) * Math.sin(t * 5.3), vb = 0.94 + 0.06 * Math.sin(t * 8 + 2) * Math.sin(t * 6.1);
    chemin(DORÉE, 1, Math.min(t, RENCONTRE), U.uA.value); chemin(BLEUE, -1, Math.min(t, RENCONTRE), U.uB.value);
    U.cA.value.copy(unies ? CE : CA).multiplyScalar(unies ? 3 : fa * va * 1.15); U.cB.value.copy(unies ? CE : CB).multiplyScalar(unies ? 3 : fb * vb * 1.15);
    for (const [L, P, C, f, s] of [[A, U.uA.value, CA, fa * va, 1], [B, U.uB.value, CB, fb * vb, -1]]) L.forEach((l, i) => { l.u.pos.value.copy(P); l.u.teinte.value.copy(C).multiplyScalar(f * (i === 1 ? 0.5 : 1)); l.u.taille.value = i === 1 ? 6 + f * 1.5 : 1.7 + f * 0.55; l.u.tour.value = Math.sin(t * 0.7 + s) * 0.2; });
    // l'étoile née de la rencontre va se poser là où sera celle du film
    const l = Math.min(large, haut * 9 / 16), h = l * 16 / 9, y = (haut - h) / 2 + h * ÉTOILE_DU_FILM; place.set(0, 1 - 2 * y / haut, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(cam.position.distanceTo(LIEU)).add(cam.position);
    const va2 = doux(22, 23.8, t), D = cam.position.distanceTo(LIEU), px = D * 2 * Math.tan(cam.fov * Math.PI / 360) / haut, éclat = unies ? Math.min(1, x * 12) : 0;
    p.lerpVectors(LIEU, place, va2); étoile.forEach((l2, i) => { l2.u.seule.value = i === 0 ? 1 : 0; l2.u.pos.value.copy(p); l2.u.tour.value = 0; const naît = 1 + 1.7 * Math.exp(-x * 2.6);
      l2.u.taille.value = i === 1 ? 20 * naît : THREE.MathUtils.lerp(8.5 * naît, l * 0.17 * px, va2) * (1 + 0.03 * Math.sin(t * 5)); l2.u.teinte.value.copy(CE).multiplyScalar(éclat * (i === 1 ? 0.55 * naît : 1.1 + 0.6 * Math.exp(-x * 2))); });
    traîner(traînées[0], DORÉE, 1, t, 0.6, CA, fa); traîner(traînées[1], BLEUE, -1, t, 3.5, CB, fb);
    ciel.visible = U.voir.value > 0.002; S.children.forEach((o) => { if (o !== étoile[0].o) o.visible = ciel.visible; }); étoile[0].o.visible = unies; étoile[1].o.visible = étoile[2].o.visible = unies && ciel.visible; gerbe.o.visible = unies && ciel.visible;
  } };
}

// ---------- le déroulé ----------
let monde = null, partition = null;
const prendreSon = async () => { try { return (partition ||= await audio().decodeAudioData(await (await fetch("lumieres.mp3")).arrayBuffer())); } catch { return null; } };
// À appeler pendant le toucher : l'iPhone ne laissera le film démarrer seul, avec le son, que s'il a été réveillé par un doigt.
export function lancer({ textes, avecSon, copie, fin }) {
  const vu = localStorage.getItem("clairiere:film") === "1", el = (n, c, parent, texte = "") => { const e = document.createElement(n); if (c) e.className = c; e.textContent = texte; parent.append(e); return e; };
  const C = $("lumieres"); C.replaceChildren(); C.hidden = false; C.className = "";
  const fond = el("canvas", "fond", C), v = el("video", "", C), toile = el("canvas", "toile", C), mot = el("p", "mot", C), barre = el("div", "barre", C), jauge = el("i", "", barre), choix = el("div", "choix", C), fermer = el("button", "fermer", C, "✕"), passer = el("button", "passer", C, textes.passer);
  fermer.setAttribute("aria-label", "Fermer"); passer.hidden = !vu; choix.hidden = true; barre.hidden = true;
  let url = null; v.playsInline = true; v.setAttribute("playsinline", ""); v.disablePictureInPicture = true; v.preload = "auto"; v.muted = !avecSon; v.src = FILM; v.play().catch(() => {}); v.pause();
  copie().then((b) => { if (b && C.isConnected && phase === "intro" && !demandé) { url = URL.createObjectURL(b); v.src = url; v.load(); } }).catch(() => {});       // gardé sur le téléphone : aucune attente, même sans réseau
  let phase = "intro", t = 0, avant = 0, source = null, t0 = 0, vif = true, demandé = false, rendu = null, volume = null, lents = 0, densité = Math.min(devicePixelRatio || 1, 2), dernierFond = 0, attente = 0;
  try { audio().resume?.(); } catch { /* sans son */ }
  const taille = () => { if (!rendu) return; rendu.setPixelRatio(densité); rendu.setSize(C.clientWidth, C.clientHeight, false); U.dpr.value = densité * C.clientHeight / 844; };
  const couper = (d = 0.5) => { if (!source) return; const a = audio(), m = a.currentTime; volume.gain.setValueAtTime(volume.gain.value, m); volume.gain.linearRampToValueAtTime(0, m + d); source.stop(m + d + 0.05); source = null; };
  const éteindre = () => { if (rendu) { rendu.dispose(); rendu.forceContextLoss(); rendu = null; monde = null; } toile.remove(); };
  const quitter = () => { if (!vif) return; vif = false; couper(); v.pause(); removeEventListener("resize", taille); document.removeEventListener("visibilitychange", cache); C.classList.add("part"); setTimeout(() => { éteindre(); v.removeAttribute("src"); v.load(); if (url) URL.revokeObjectURL(url); C.hidden = true; C.replaceChildren(); }, 450); fin(); };
  const bouton = (texte, f, discret) => { const b = el("button", discret ? "discret" : "", choix, texte); b.onclick = (e) => { e.stopPropagation(); f(); }; return b; };
  const proposer = (...b) => { choix.replaceChildren(); b.forEach((x) => bouton(...x)); choix.hidden = false; fermer.hidden = false; };
  const échec = () => { attente ||= 1; mot.textContent = textes.réseau; mot.classList.add("la"); proposer([textes.sortir, quitter]); };
  const jouer = () => { demandé = true; return v.play().catch((e) => { if (vif && e.name === "NotAllowedError") proposer([textes.lancer, () => { choix.hidden = true; jouer(); }]); else if (vif && v.error) échec(); }); };
  const cache = () => { if (document.hidden) { if (phase === "film" && !v.paused) { v.pause(); arrêt(); } } else avant = 0; };
  const arrêt = () => { barre.hidden = false; proposer([textes.reprendre, reprendre], [textes.sortir, quitter, true]); };
  const reprendre = () => { choix.hidden = true; barre.hidden = true; fermer.hidden = true; jouer(); };
  v.onplaying = () => { if (phase !== "intro") return; phase = "film"; C.classList.add("film"); fermer.hidden = passer.hidden = true; mot.classList.remove("la"); localStorage.setItem("clairiere:film", "1"); setTimeout(() => { if (vif) éteindre(); }, 2600); };
  v.onended = () => { phase = "fin"; barre.hidden = true; proposer([textes.revoir, () => { phase = "film"; v.currentTime = 0; reprendre(); }], [textes.sortir, quitter, true]); };
  v.onerror = () => { if (vif && demandé && phase === "intro") échec(); };
  C.onclick = () => { if (phase === "film") { if (v.paused) reprendre(); else { v.pause(); arrêt(); } } };
  fermer.onclick = (e) => { e.stopPropagation(); quitter(); };
  passer.onclick = (e) => { e.stopPropagation(); if (t < 22.4) { couper(0.7); t = 22.4; passer.hidden = true; } };
  addEventListener("resize", taille); document.addEventListener("visibilitychange", cache);
  (async () => {
    const délai = new Promise((r) => setTimeout(() => r(null), 5000)), son = avecSon ? Promise.race([prendreSon(), délai]) : null;
    try {
      rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true, powerPreference: "high-performance" }); rendu.setClearColor(0, 0); rendu.toneMapping = THREE.NoToneMapping; rendu.outputColorSpace = THREE.LinearSRGBColorSpace; taille();
      monde = await construire(); monde.poser(0, C.clientWidth, C.clientHeight); await rendu.compileAsync(monde.S, monde.cam);
    } catch (e) { console.warn(e); monde = null; t = OUVERTURE; }                  // sans la forêt, le film s'ouvre quand même
    const s = await son; if (!vif) return;
    if (s && monde && t === 0) { const a = audio(); volume = a.createGain(); volume.connect(a.destination); source = a.createBufferSource(); source.buffer = s; source.connect(volume); t0 = a.currentTime + 0.08; source.start(t0); }
    requestAnimationFrame(image);
  })();
  function image(m) {
    if (!vif) return; requestAnimationFrame(image); const brut = avant ? (m - avant) / 1000 : 0; avant = m;
    if (phase === "film" || phase === "fin") {
      if (v.duration) jauge.style.width = v.currentTime / v.duration * 100 + "%";
      if (!v.paused && m - dernierFond > 100) { dernierFond = m; fond.width = 27; fond.height = 48; fond.getContext("2d").drawImage(v, 0, 0, 27, 48); }       // autour du film, ses propres couleurs, floues
    }
    if (!rendu || !monde) { if (phase === "intro" && !demandé) jouer(); return; }
    t += Math.min(brut, 0.1);
    if (source && audio().state === "running") { const r = audio().currentTime - t0; if (Math.abs(r - t) > 0.12) t = Math.max(0, r); }                   // l'image suit la musique
    if (essai.fige !== null) t = essai.fige; essai.t = t;
    if (brut > 0.028 && brut < 0.2 && t > 1 && ++lents > 50 && densité > 1) { lents = 0; densité = Math.max(1, densité - 0.5); taille(); }
    const k = textes.mots.find(([a, b]) => t >= a && t < b); if (phase === "intro" && !attente) { if (k) mot.textContent = k[2]; mot.classList.toggle("la", !!k); }
    if (t >= OUVERTURE - 0.25 && !demandé && essai.fige === null) { attente = m; jouer(); }
    if (attente && phase === "intro" && m - attente > 5000 && choix.hidden) { mot.textContent = textes.attente; mot.classList.add("la"); fermer.hidden = false; }
    monde.poser(t < OUVERTURE ? t : OUVERTURE + (t - OUVERTURE) % 1000, C.clientWidth, C.clientHeight); rendu.render(monde.S, monde.cam);
  }
}
