// Le défi du renne, deuxième course : le ciel. Le décor seulement ; les règles sont dans course.js.
import * as THREE from "three";
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Le parcours : [pièce, x, ce qu'on monte, vide à sauter, échelle, épreuve]. La distance se calcule toute seule d'après la taille des pièces.
// Épreuves : r rebond · b glisse de droite à gauche · m monte et descend · t tourne et l'emporte · f fond sous ses pieds · a aiguilles à sauter (vitesses)
const GRANDE = 2.15;
const CHEMIN = [
  // la mer de nuages : on apprend
  ["nuage_a", 0, 0, 0, 1.5], ["etoile", 1.2, 0.7, 2.3, 1.12], ["nuage_b", -1.2, -0.2, 2.3, 1.15, { r: 1 }], ["horloge", 0.8, 3.4, 2.5, 1.15, { t: 0.45 }], ["croissant", 0, 0.3, 2.5, 1.15, { b: 2.4 }],
  ["flocon", -1.2, 0.7, 2.5, 1.2], ["nuage_a", 0.8, 0.4, 2.6, 1.2], ["traineau", 0, 0.5, 2.7, 1.25, { b: 2.8 }], ["etoile", -1, 0.8, 2.4, 1.12, { m: 1 }], ["nuage_b", 1.2, -0.1, 2.4, 1.15, { r: 1 }], ["etoile", -0.8, 3.4, 2.5, 1.12],
  ["flocon", 1, 0.6, 2.4, 1.2, { f: 1 }], ["nuage_a", 0, 0.5, 2.5, 1.35],
  // l'horlogerie : tout tourne
  ["horloge", -1.3, 0.6, 2.4, 1.15, { t: 0.75 }], ["horloge", 1.4, 0.8, 2.4, 1.1, { t: -0.75 }], ["flocon", 0, 0.5, 2.4, 1.2, { f: 1 }], ["horloge", 0, 0.5, 2.5, GRANDE, { a: [0.95] }],
  ["croissant", 0, 0.6, 2.5, 1.15, { b: 2.9 }], ["etoile", 1.8, 0.8, 2.3, 1], ["etoile", -1.8, 0.9, 2.3, 1, { m: 1 }], ["nuage_b", 0, 0, 2.4, 1.15, { r: 1 }], ["horloge", 1.2, 3.4, 2.4, 1.1, { t: 0.9 }],
  ["nuage_b", -1, -0.1, 2.4, 1.15, { r: 1 }], ["nuage_a", 0.4, 3.4, 2.4, 1.35], ["traineau", 0, 0.6, 2.7, 1.25, { b: 3.2 }], ["flocon", -1.4, 0.7, 2.4, 1.2, { f: 1 }], ["flocon", 1.4, 0.7, 2.4, 1.2, { f: 1 }],
  ["horloge", 0, 0.5, 2.5, GRANDE, { a: [-0.85, -0.85] }],
  // l'aurore : tout à la fois
  ["nuage_b", 1, 0, 2.4, 1.15, { r: 1 }], ["croissant", 0, 3.2, 2.4, 1.15, { b: 2.8, m: 0.3 }], ["etoile", 1.5, 0.8, 2.3, 1.05, { m: 1.2 }], ["etoile", -1.5, 0.8, 2.3, 1.05, { m: 1.2 }], ["flocon", 0, 0.6, 2.4, 1.25, { f: 1, b: 1.4 }], ["nuage_a", -0.6, 0.5, 2.5, 1.35],
  ["nuage_b", 0.8, 0, 2.4, 1.15, { r: 1 }], ["nuage_b", -0.8, 3.1, 2.3, 1.15, { r: 1 }], ["horloge", 0.8, 3.3, 2.4, 1.15, { t: -1 }], ["traineau", 0, 0.6, 2.6, 1.25, { b: 3.2 }], ["flocon", -1.3, 0.7, 2.4, 1.2, { f: 1 }], ["croissant", 0, 0.6, 2.4, 1.15, { b: 3 }],
  ["flocon", 1.3, 0.7, 2.4, 1.2, { f: 1 }], ["horloge", 0, 0.5, 2.5, GRANDE, { a: [1.1, 1.1] }], ["etoile", -1.4, 0.8, 2.3, 1, { m: 1.2 }], ["nuage_b", 0.4, 0, 2.4, 1.2, { r: 1 }], ["lune", 0, 3.3, 2.5, 1],
];
// demi-largeur, demi-profondeur, dessous, forme ronde ?
export const TAILLE_CIEL = { nuage_a: [2.35, 2.15, -2.4, 1], nuage_b: [1.95, 1.8, -2, 1], etoile: [2.05, 2.05, -0.8, 1], horloge: [2.45, 2.45, -0.5, 1], croissant: [1.8, 1.2, -1.4, 0], flocon: [2.0, 2.0, -0.4, 1], traineau: [1.95, 1.4, -2, 0], lune: [10.1, 10.1, -2, 1] };
let z = 0, y = 0, avant = 0;
// rend [pièce, x, hauteur, z, échelle, épreuve]
export const PARCOURS_CIEL = CHEMIN.map(([pièce, x, dy, vide, k, épreuve], i) => { const b = TAILLE_CIEL[pièce][1] * k; if (i) z -= avant + vide + b; y += dy; avant = b; return [pièce, x, +y.toFixed(2), +z.toFixed(2), k, épreuve || {}]; });

const BRUIT = `float h1(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
  float fb(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*n2(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.1; a*=.5; } return s; }
  float fb3(vec2 p){ float s=0., a=.5; for(int i=0;i<3;i++){ s+=a*n2(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s; }`;

export function voûteCéleste() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { t: { value: 0 }, av: { value: 0 }, lune: { value: V(0, 0.2, -1) }, filante: { value: new THREE.Vector4(0, 0.5, -1, 9) } },
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 d; uniform float t, av; uniform vec3 lune; uniform vec4 filante; ${BRUIT}
      void main(){
        vec3 q = normalize(d); float y = q.y, an = atan(q.x, -q.z);
        vec3 c = mix(vec3(.34,.24,.56), vec3(.10,.09,.34), smoothstep(-.05,.28,y)); c = mix(c, vec3(.022,.028,.13), smoothstep(.2,.85,y));
        c += vec3(.60,.30,.42) * exp(-abs(y+.01)*13.) * .42;                                                    // une dernière lueur rose à l'horizon
        vec3 ax = normalize(vec3(.62,.66,-.42)); float b = dot(q, ax), mw = exp(-b*b*17.); vec2 pm = vec2(dot(q, normalize(vec3(-.5,.75,.4)))*4.2, b*6.);   // la Voie lactée et ses nuages sombres
        float g = fb(pm*1.4+3.); c += mw * (vec3(.20,.17,.42)*(.35+g*1.1) + vec3(.55,.30,.52)*smoothstep(.45,.85,fb(pm*2.3+11.))*.38) * (1.-.72*smoothstep(.44,.66,fb(pm*2.+31.)*exp(-b*b*70.)*1.3)) * smoothstep(-.02,.25,y);
        for (int k=0;k<3;k++){ float e = 70. + 75.*float(k); vec3 g3 = q*e, i = floor(g3), f = fract(g3)-.5; float r = h1(i+float(k)*9.), sc = step(.952-mw*.05,r); vec3 o = (vec3(h1(i+3.),h1(i+5.),h1(i+8.))-.5)*.55; float l = length(f-o);
          vec3 co = mix(vec3(1.,.80,.62), vec3(.68,.82,1.), h1(i+17.)); c += sc*smoothstep(-.03,.12,y)*co*(smoothstep(.13,.0,l)*(.55+.45*sin(t*(1.+h1(i+2.)*3.)+r*90.)) + exp(-l*l*42.)*.16); }
        for (int k=0;k<3;k++){ float f = float(k); float ond = (fb3(vec2(an*2.4+t*.018+f*3.1, f*5.))-.5); float hh = y - (.17+.13*f) - ond*(.34-.05*f); float ray = .42+.58*n2(vec2(an*(54.-f*12.)+ond*16.+t*.22, f*7.));   // trois rideaux d'aurore l'un devant l'autre
          float v = smoothstep(-.01,.11,hh)*exp(-hh*(8.5-f*1.4))*ray*smoothstep(.12,.6,fb3(vec2(an*1.5-t*.01, 20.+f*4.))+.2); c += v*mix(mix(vec3(.08,.92,.62),vec3(.10,.62,.95),f*.5), vec3(.72,.24,.92), clamp(hh*(3.6-f*.6),0.,1.))*(.62-.12*f)*(.65+.75*av); }
        float ml = acos(clamp(dot(q,lune),-1.,1.)); c += vec3(1.,.86,.62)*(exp(-ml*4.5)*.24 + exp(-ml*12.)*.12);
        float ci = fb(vec2(an*2.2+t*.004, y*8.+4.)); c = mix(c, vec3(.52,.42,.70)+vec3(.45,.34,.18)*exp(-ml*3.2), smoothstep(.50,.80,ci)*smoothstep(.40,.03,y)*.5);
        vec3 F = normalize(filante.xyz), dir = normalize(cross(F, vec3(.25,1.,.1))); vec3 pq = q - F; float u = dot(pq, dir), w = length(pq - dir*u), tf = filante.w; if (tf < 1.) c += vec3(1.,.95,.85)*smoothstep(.0035,.0,w)*smoothstep(-.34,0.,u-tf*.7+.0)*step(u,tf*.7)*(1.-tf)*1.6;
        c += (h2(gl_FragCoord.xy)-.5)/160.;                                                                                                              // un grain infime : pas de bandes dans le dégradé
        gl_FragColor = vec4(c,1.);
      }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(560, 48, 32), m); o.renderOrder = 6; o.frustumCulled = false; return o;
}

// La mer de nuages : un vrai relief qui ondule, éclairé par la lune, avec des trouées où brillent les villages.
export function merDeNuages() {
  const g = new THREE.PlaneGeometry(520, 520, 200, 200); g.rotateX(-Math.PI / 2);
  { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 260, z = p.getZ(i) / 260; p.setX(i, x * (0.18 + 0.82 * Math.abs(x)) * 420); p.setZ(i, z * (0.18 + 0.82 * Math.abs(z)) * 420); } }   // des mailles fines près d'elle, larges au loin
  const m = new THREE.ShaderMaterial({ fog: false, toneMapped: false, uniforms: { t: { value: 0 }, lune: { value: V(0, 0.2, -1) } },
    vertexShader: `uniform float t; varying vec3 m; varying float hau; ${BRUIT}
      float haut(vec2 p){ float a = fb3(p*.030+t*.006), b = 1.-abs(n2(p*.105+t*.010)*2.-1.), c = 1.-abs(n2(p*.27-t*.012)*2.-1.); return a*13. + b*b*3.4*smoothstep(.25,.6,a) + c*c*1.1; }
      void main(){ vec3 p = (modelMatrix*vec4(position,1.)).xyz; hau = haut(p.xz); p.y += hau; m = p; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float t; uniform vec3 lune; varying vec3 m; varying float hau; ${BRUIT}
      float fin(vec2 p){ float b = 1.-abs(n2(p*.27-t*.012)*2.-1.), c = 1.-abs(n2(p*.72+t*.02)*2.-1.), d = 1.-abs(n2(p*1.9)*2.-1.); return b*b*1.3 + c*c*.55 + d*d*.17; }
      void main(){
        float dist = length(m-cameraPosition), net = 1.-smoothstep(40.,170.,dist); vec3 N = normalize(cross(dFdx(m),dFdy(m))); if (N.y<0.) N=-N;
        vec2 e = vec2(.35,0.); float f0 = fin(m.xz); N = normalize(N + vec3(f0-fin(m.xz+e.xy), 0., f0-fin(m.xz+e.yx))*1.5*net);
        vec3 L = normalize(vec3(lune.x, max(.22,lune.y), lune.z)); float di = clamp(dot(N,L)*.62+.38,0.,1.), cr = smoothstep(4.,11.5,hau+f0);
        vec3 c = mix(vec3(.105,.095,.31), vec3(.50,.47,.80), di*(.35+.65*cr)); c += vec3(1.,.78,.52)*pow(clamp(dot(N,L),0.,1.),3.)*.40*cr;                    // la crête dorée par la lune
        c += vec3(.10,.55,.52)*clamp(-N.x,0.,1.)*.32 + vec3(.62,.24,.46)*clamp(N.x,0.,1.)*.26;                                                         // l'aurore d'un côté, le rose de l'autre
        float trou = smoothstep(4.6,3.1,hau+f0*.35)*net; if (trou>.0){ vec2 v = m.xz*.55; vec2 i = floor(v); float r = h2(i), l = length(fract(v)-.5-(vec2(h2(i+3.),h2(i+7.))-.5)*.6); vec3 bas = vec3(.035,.05,.16)+vec3(.05,.07,.13)*n2(m.xz*.4); bas += step(.70,r)*vec3(1.,.62,.24)*(smoothstep(.16,.03,l)+.32*exp(-l*l*16.))*(.85+.15*sin(t*2.+r*60.)); c = mix(c, bas, trou*.92); }
        vec3 dv = normalize(m-cameraPosition); float br = 1.-exp(-dist*.0072); vec3 loin = mix(vec3(.40,.28,.56), vec3(.86,.62,.60), exp(-acos(clamp(dot(normalize(vec3(dv.x,0.,dv.z)),normalize(vec3(lune.x,0.,lune.z))),-1.,1.))*1.6)*.75); c = mix(c, loin, br);
        gl_FragColor = vec4(c,1.);
      }` });
  const o = new THREE.Mesh(g, m); o.renderOrder = 5; o.frustumCulled = false; return o;
}

// La lune entière, derrière la place : elle la voit grossir depuis le début. Son relief (des centaines de cratères) est peint d'avance dans l'image.
export function grosseLune(R, map) {
  const m = new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false }), g = new THREE.Group(), o = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 72, -0.262, Math.PI + 0.524), m), roc = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 32, -0.262, Math.PI + 0.524, Math.PI / 2, Math.PI / 2), m);
  { const u = roc.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) * 0.5); }
  o.renderOrder = 4; o.position.set(0, -31.6, -44);
  roc.position.set(0, -2.4, 0); roc.scale.set(11.6 / R, 9 / R, 11.6 / R);          // le rocher qui porte la place, accroché à la lune
  const dos = roc.clone(); dos.rotation.y = Math.PI; g.add(o, roc, dos); return g;
}
export function auréole(texture, taille) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: new THREE.Color(1, 0.82, 0.55), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); o.scale.setScalar(taille); return o; }

// Des nuages en plans successifs : proches ils filent, lointains ils bougent à peine. Le relief vient d'images de vrais nuages 3D.
export function bancs(images, alea, L, H) {       // L : longueur du parcours, H : hauteur de l'arrivée
  const g = new THREE.Group(), m = images.map((map) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: true })), plan = new THREE.PlaneGeometry(1, 0.5);
  for (let k = 0; k < Math.round(L * 0.45); k++) { const s = k % 2 ? 1 : -1, p = alea(), x = s * (13 + p * 62), z = 14 - alea() * (L + 60), t = 13 + p * 26 + alea() * 8, y = -7 + (-z / L) * H + (alea() - 0.42) * (10 + p * 22), o = new THREE.Mesh(plan, m[k % m.length]); o.position.set(x, y, z); o.scale.set(t * (alea() < 0.5 ? -1 : 1), t, 1); o.userData.x = x; o.userData.v = 0.10 + alea() * 0.22; g.add(o); }
  return g;
}

// Le sol de la lune : de petits cratères et des cailloux éclairés de biais, calculés au pixel près pour rester nets de tout près.
export function solLunaire(mat, y, x0, z0) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = "varying vec3 vM; varying vec3 vL;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n vM = (modelMatrix * vec4(transformed, 1.)).xyz;");
    s.fragmentShader = "varying vec3 vM;\n" + BRUIT + `float bosse(vec2 p, float e, float seuil){ vec2 q=p*e, i=floor(q); float h=0.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ vec2 g=i+vec2(x,y); float r=h2(g+e); if(r<seuil) continue; float ra=.18+.30*(r-seuil)/(1.-seuil); float d=length(q-g-.5-(vec2(h2(g+3.1),h2(g+7.7))-.5)*.6)/ra; h+=((d<1.?(d*d-1.)*.8:0.)+.42*exp(-(d-1.)*(d-1.)*22.))*ra/e; } return h; }
      float relL(vec2 p){ return bosse(p,.55,.45)*1.2+bosse(p+5.,1.5,.5)+bosse(p+9.,4.2,.55)+(fb3(p*1.6)-.5)*.10+(n2(p*22.)-.5)*.006; }\n` + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      vec3 gN = normalize(cross(dFdx(vM), dFdy(vM))); float plat = smoothstep(.80,.95,abs(gN.y)) * smoothstep(.30,.45,min(diffuseColor.r,diffuseColor.b)) * smoothstep(.30,.12,diffuseColor.r-diffuseColor.b);
      if (plat > .01) { float e=.02, h0=relL(vM.xz); vec2 gr=vec2(relL(vM.xz+vec2(e,0.))-h0, relL(vM.xz+vec2(0.,e))-h0)/e; float lu=clamp(.80+dot(gr,normalize(vec2(-.8,.6)))*.34,.55,1.16); vec3 te=mix(vec3(.66,.58,.76),vec3(1.0,.94,.83),smoothstep(.45,1.15,lu)); diffuseColor.rgb=mix(diffuseColor.rgb, diffuseColor.rgb*te*lu, plat); }
      if (vM.y < ${(y - 0.12).toFixed(2)}) { vec2 q=vec2(atan(vM.x-(${x0.toFixed(2)}), vM.z-(${z0.toFixed(2)}))*10.5, vM.y); float e=.03, h0=relL(q); vec2 gr=vec2(relL(q+vec2(e,0.))-h0, relL(q+vec2(0.,e))-h0)/e; float lu=clamp(.80+dot(gr,normalize(vec2(-.6,-.8)))*.15,.5,1.06); diffuseColor.rgb=mix(vec3(.52,.42,.62),vec3(1.,.93,.80),smoothstep(.5,1.15,lu))*lu*(.78+.30*fb3(q*.5)); }`);
    s.vertexShader = s.vertexShader.replace(" varying vec3 vL;", "");
  };
}
