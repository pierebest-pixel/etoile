// Le musée de nous deux : un hall de marbre sous une verrière, la nuit. Les tableaux des cadeaux y sont accrochés ; chacun s'ouvre sur une salle de souvenirs.
import * as THREE from "three";
export const monde = new THREE.Scene();
const D = "musee/", V = (x, y, z) => new THREE.Vector3(x, y, z);
const NICHES = [[-2.5, -6.2, 0.86], [2.5, -6.2, -0.86], [-2.5, -12.4, 0.86], [2.5, -12.4, -0.86]], TOILES = ["tableau.jpg", "tableau2.jpg", "grinch/tableau3.jpg", "lutin/tableau4a.jpg"], ENCRES = ["b", "c", "d"].map((k) => `lutin/tableau4${k}.jpg`), LC = 1.86, HC = 2.8, ZC = 0.86;
export const ENTRÉE = [0, 1.6], LUI = [-1.15, -2.6], SORTIE = 3.1;
export const temps = { value: 0 }; const toiles = []; let encres = [], encre = 0; let promesse = null, lumières = [], ombres = [], poussière = null;
const chargeur = new THREE.TextureLoader();
export const image = async (f, couleur = true) => { const t = await chargeur.loadAsync(f); if (couleur) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

export async function forme(nom) {                       // positions sur 16 bits, puis une image de lumière (uv) ou une couleur par point
  const r = await fetch(D + nom + ".bin"); if (!r.ok) throw new Error(nom); const t = await r.arrayBuffer(), [n, m, peint] = new Uint32Array(t, 0, 3), [x, y, z, e] = new Float32Array(t, 12, 4), g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Uint16Array(t, 28, n * 4), 4, true));
  if (peint) g.setAttribute("color", new THREE.BufferAttribute(new Uint8Array(t, 28 + n * 8, n * 4), 4, true)); else g.setAttribute("uv", new THREE.BufferAttribute(new Uint16Array(t, 28 + n * 8, n * 2), 2, true));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(t, 28 + n * 12, m), 1)); g.userData = { o: [x, y, z], e }; return g;
}
export const poser = (g, mat) => { const o = new THREE.Mesh(g, mat); o.position.set(...g.userData.o); o.scale.setScalar(g.userData.e); o.updateMatrix(); return o; };
// les couleurs cuites sont déjà celles de l'écran : on les montre telles quelles
export const peinture = (vert, frag, plus = {}, u = {}) => new THREE.ShaderMaterial({ uniforms: { t: temps, ...u }, vertexShader: vert, fragmentShader: frag, toneMapped: false, ...plus });

const UV = "varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }";
// une surface dont la lumière est déjà dans l'image, et les petits objets dont l'or scintille quand elle bouge
export const lumièreCuite = (carte) => { carte.flipY = true; return peinture(UV, "varying vec2 u; uniform sampler2D m; void main(){ gl_FragColor=vec4(texture2D(m,u).rgb,1.); }", { side: THREE.DoubleSide }, { m: { value: carte } }); };
export const orVivant = () => peinture("attribute vec3 color; varying vec3 c, p; void main(){ c=color; p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", `varying vec3 c, p; uniform float t; void main(){ vec3 n=normalize(cross(dFdx(p),dFdy(p))), v=normalize(cameraPosition-p); float or=smoothstep(.10,.40,c.r-c.b), s=pow(max(0.,dot(reflect(-v,n),normalize(vec3(.2,.9,.35)))),26.); float s2=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.5,.35,.8)))),18.); gl_FragColor=vec4(c*(1.+or*(.10-.22*abs(n.x)))+or*(s*vec3(.55,.42,.22)+s2*vec3(.16,.13,.10)),1.); }`, { side: THREE.DoubleSide });
// une toile peinte qui se ride comme de l'eau quand elle approche
export const toile = (carte, l = LC, h = HC, u = { m: { value: carte }, eau: { value: 0 }, doigt: { value: new THREE.Vector2(0.5, 0.45) } }) => ({ u, o: new THREE.Mesh(new THREE.PlaneGeometry(l, h), peinture(UV, `varying vec2 u; uniform sampler2D m; uniform float t, eau; uniform vec2 doigt; void main(){ vec2 a=vec2(1.,1.505), q=(u-doigt)*a; float r=length(q); float o=(sin(r*42.-t*5.)*exp(-r*2.6)*.6+sin(u.y*31.+t*2.1+sin(u.x*17.+t))*.3)*eau; vec2 d=normalize(q+1e-4)*o*.011; float bord=smoothstep(0.,.05,min(min(u.x,1.-u.x),min(u.y,1.-u.y))); vec3 c=texture2D(m,clamp(u+d*bord,0.,1.)).rgb; c=c*(.90+.10*eau)+max(0.,o)*vec3(.16,.26,.36)*bord+eau*(1.-smoothstep(0.,.10,min(min(u.x,1.-u.x),min(u.y,1.-u.y))))*vec3(.10,.22,.32); gl_FragColor=vec4(c,1.); }`, {}, u)) });
export const éclat = (couleur, taille, base) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), peinture("varying vec2 u; void main(){ u=position.xy*2.; vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.); v.xy+=position.xy*length(modelMatrix[0].xyz); gl_Position=projectionMatrix*v; }", `varying vec2 u; uniform vec3 c; uniform float t, k; void main(){ float r=length(u); if(r>1.) discard; vec2 q=abs(u); float b=pow(1.-r,2.); float s=${base}; gl_FragColor=vec4(c*k*(.050/(r+.05)*b*s+s*(exp(-q.x*40.)*pow(1.-q.y,4.)+exp(-q.y*40.)*pow(1.-q.x,4.))*.4+(1.-s)*b*b*.5)+s*exp(-r*r*380.),0.); }`, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }, { c: { value: couleur }, k: { value: 1 } })); o.scale.setScalar(taille); o.renderOrder = 6; return o; };
export const CIEL_OUTILS = `varying vec3 d; uniform float t;
  float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float b(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*b(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s; }`;
const CIEL = CIEL_OUTILS + `
  void main(){ vec3 r=normalize(d); vec2 q=r.xz/(abs(r.y)+.35); vec3 c=mix(vec3(.045,.10,.24),vec3(.012,.022,.085),smoothstep(0.,.8,r.y));
    c+=vec3(.05,.05,.13)*smoothstep(.42,.8,fbm(q*1.6+4.));
    for(int k=0;k<3;k++){ float e=20.+float(k)*17.; vec2 g=q*e, i=floor(g), f=fract(g)-.5; float h=h2(i+float(k)*17.); vec2 o=(vec2(h2(i+3.),h2(i+9.))-.5)*.6; float l=length(f-o); c+=mix(vec3(.75,.85,1.),vec3(1.,.9,.75),h2(i+5.))*step(.80,h)*(.6+.4*sin(t*(1.+h*3.)+h*80.))*(smoothstep(.12,0.,l)+.25*smoothstep(.32,0.,l)); }
    for(int k=0;k<2;k++){ float z=float(k), x=q.y*(1.5+z*.5)+z*4., m=q.x*1.1+.55*sin(x*1.1+t*.10+z*2.)+(fbm(vec2(x*.8,t*.05))-.5)*1.4+z*.9-.4; float o=smoothstep(-.05,.04,m)*exp(-max(m,0.)*3.2)*(.45+.55*fbm(vec2(x*8.,t*.18))); c+=mix(vec3(.07,.72,.52),vec3(.40,.22,.80),clamp(m*1.6,0.,1.))*o*.75; }
    gl_FragColor=vec4(c,1.); }`;

export function rondElle(rayon, force) { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, `rgba(4,8,26,${force})`); g.addColorStop(0.5, `rgba(4,8,26,${force * 0.55})`); g.addColorStop(1, "rgba(4,8,26,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const o = new THREE.Mesh(new THREE.PlaneGeometry(rayon * 2, rayon * 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); o.rotation.x = -Math.PI / 2; o.renderOrder = 3; return o; }
export const préparer = (renderer) => (promesse ||= construire(renderer).catch((e) => { promesse = null; throw e; }));
async function construire(renderer) {
  const [gs, gm, gd, is, im, ...it] = await Promise.all([forme("hall_sol"), forme("hall_murs"), forme("hall_details"), image(D + "hall_sol.webp", false), image(D + "hall_murs.webp", false), ...TOILES.map((f) => f && image(f, false))]);
  const murs = lumièreCuite(im), détails = orVivant();
  // le marbre est poli : la salle entière s'y reflète
  const miroir = new THREE.Group(); miroir.scale.y = -1; miroir.position.y = -0.004; miroir.add(poser(gm, murs), poser(gd, détails));
  const sol = poser(gs, peinture("varying vec2 u; varying vec3 p; void main(){ u=uv; vec4 q=modelMatrix*vec4(position,1.); p=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }", "varying vec2 u; varying vec3 p; uniform sampler2D m; void main(){ vec3 c=texture2D(m,u).rgb; float f=pow(1.-abs(normalize(cameraPosition-p).y),3.); float clair=dot(c,vec3(.33)); gl_FragColor=vec4(c,clamp(.86-.50*f-.12*(1.-clair),.25,1.)); }", { transparent: true }, { m: { value: is } })); sol.renderOrder = 2;
  const nuit = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 20), peinture("varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", CIEL, { side: THREE.BackSide, depthWrite: false })); nuit.renderOrder = -10; nuit.position.z = -8;
  monde.add(nuit, nuit.clone(), miroir, poser(gm, murs), poser(gd, détails), sol); monde.children[1].scale.y = -1;
  // les toiles : de l'eau peinte, qui se ride quand elle approche
  it.forEach((map, k) => {
    if (!map) return toiles.push(null); const [x, z, a] = NICHES[k];
    const { u } = toile(map); const faire = (parent) => { const { o } = toile(map, LC, HC, u); o.position.set(x + Math.sin(a) * 0.065, ZC + HC / 2, z + Math.cos(a) * 0.065); o.rotation.y = a; parent.add(o); };
    faire(monde); faire(miroir); toiles.push(u);
  });
  Promise.all(ENCRES.map((f) => image(f, false))).then((l) => { encres = [it[3], ...l]; }).catch(() => {});      // Pimprelin bouge, et cligne de l'œil
  // les deux lumières, qui tournent dans la sphère d'or au fond du musée
  const or = V(1, 0.66, 0.27), bleu = V(0.27, 0.74, 1);
  lumières = [éclat(or, 1.25, "1."), éclat(bleu, 1.25, "1.")]; monde.add(...lumières);
  for (const z of [-3.4, -9.5, -14.6]) { const o = éclat(V(1, 0.68, 0.36), 4.2, "0."); o.material.uniforms.k.value = 0.42; o.position.set(0, 5.75, z); monde.add(o); lumières.push(o); }
  for (const [x, z, a] of NICHES) { const o = éclat(V(1, 0.74, 0.45), 2.4, "0."); o.material.uniforms.k.value = 0.30; o.position.set(x + Math.sin(a) * 0.8, 3.95, z + Math.cos(a) * 0.8); monde.add(o); }
  // une poussière dorée flotte sous les lustres
  const n = 260, p = new Float32Array(n * 3).map((_, i) => (i % 3 === 0 ? (Math.random() - 0.5) * 8.4 : i % 3 === 1 ? Math.random() * 6.5 : 4 - Math.random() * 21)), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  poussière = new THREE.Points(g, peinture("uniform float t; varying float a; void main(){ vec3 p=position; float k=fract(sin(p.x*91.+p.z*37.)*437.); p+=vec3(sin(t*.21+k*30.),sin(t*.17+k*50.),cos(t*.19+k*40.))*.35; vec4 v=viewMatrix*vec4(p,1.); a=(.35+.65*sin(t*(.6+k)+k*60.))*smoothstep(.6,2.,-v.z); gl_Position=projectionMatrix*v; gl_PointSize=min(14.,(18.+22.*k)/-v.z); }", "varying float a; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; gl_FragColor=vec4(vec3(1.,.80,.48)*pow(1.-r,2.)*max(0.,a)*.75,0.); }", { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); poussière.frustumCulled = false; poussière.renderOrder = 5; monde.add(poussière);
  // de quoi éclairer les personnages comme la salle
  monde.add(new THREE.HemisphereLight(0xcfdcff, 0x59483c, 1.25)); const s = new THREE.DirectionalLight(0xffd9a6, 2.0); s.position.set(1.5, 7, 4); monde.add(s); const f = new THREE.DirectionalLight(0x86b4ff, 1.1); f.position.set(-4, 5, -6); monde.add(f);
  ombres = [rondElle(0.55, 0.62), rondElle(0.55, 0.62)]; monde.add(...ombres);
  try { await renderer.compileAsync(monde, new THREE.PerspectiveCamera(55, 0.5, 0.1, 200)); } catch { /* à la première image */ }
}
export const OBSTACLES = [...NICHES.map(([x, z]) => ({ x, z, r: 1.7 })), { x: 0, z: -11.95, r: 0.85 }, { x: 0, z: -7.05, r: 0.85 }];
export function entrer(elle, lui, depuis = 0) { if (depuis) { const [x, z, a] = NICHES[depuis - 1]; elle.position.set(x + Math.sin(a) * 2, 0, z + Math.cos(a) * 2); elle.rotation.y = a; } }
export function limiter(p) { p.x = Math.max(-4.2, Math.min(4.2, p.x)); p.z = Math.max(-16.3, Math.min(4.2, p.z)); }
let serre = 1;                                    // la caméra se rapproche quand une niche passerait entre elle et l'héroïne
export const RLUI = 0.7, SEUILS = NICHES;
// ce qu'elle peut faire là où elle se tient
export function action(P, lui) {
  const n = devant(P); if (n) return { type: "tableau", n, libellé: "Entrer dans le tableau" };
  if (P.z > SORTIE) return { type: "sortir", libellé: "Sortir" };
  return Math.hypot(P.x - lui.position.x, P.z - lui.position.z) < 2.2 ? { type: "parler", n: 4, libellé: "Lui parler" } : null;
}
// une salle qu'elle quitte rend sa mémoire au téléphone ; tout revient à la visite suivante
export function alléger(scène) { scène.traverse((o) => { if (o.isSkinnedMesh || !o.isMesh || !o.material.uniforms) return; o.geometry.dispose(); for (const u of Object.values(o.material.uniforms)) if (u.value?.isTexture) u.value.dispose(); }); }
export function cadrer(camera, P, lui, parle, dt) { const c = camera.position; let k = 1;
  for (const [x, z, a] of NICHES) {
    const nx = Math.sin(a), nz = Math.cos(a), d0 = (P.x - x) * nx + (P.z - z) * nz, d1 = (c.x - x) * nx + (c.z - z) * nz;
    for (const plan of [-0.95, 0.75]) { if ((d0 - plan) * (d1 - plan) >= 0) continue; const s = (plan - d0) / (d1 - d0), X = P.x + (c.x - P.x) * s - x, Z = P.z + (c.z - P.z) * s - z; if (Math.abs(X * nz - Z * nx) < (plan < 0 ? 3 : 2.15)) k = Math.min(k, s - (plan < 0 ? 0.14 : 0.05)); }
  }
  for (const m of [-7.15, -13.35]) for (const b of [m - 0.5, m + 0.5]) { if ((P.z - b) * (c.z - b) >= 0 || (P.z < m) !== (b < m)) continue; const s = (b - P.z) / (c.z - P.z); if (Math.abs(P.x + (c.x - P.x) * s) > 2) k = Math.min(k, s - 0.05); }      // les murs qui relient les niches à la salle
  k = Math.max(0.32, k); serre += (k - serre) * Math.min(1, dt * (k < serre ? 14 : 3)); c.x = P.x + (c.x - P.x) * serre; c.z = P.z + (c.z - P.z) * serre;
  lui.visible = parle || Math.hypot(c.x - lui.position.x, c.z - lui.position.z) > 3.1;       // il ne bouche jamais la vue d'un tableau
 c.x = Math.max(-4.3, Math.min(4.3, c.x)); c.z = Math.max(-17.4, Math.min(4.85, c.z)); c.y = Math.min(7.5, c.y);
}
// le tableau devant lequel elle se tient : 0 si aucun, sinon son numéro
export function devant(P) { let b = 0, d = 2.75; NICHES.forEach(([x, z, a], k) => { const X = P.x - x, Z = P.z - z, l = Math.hypot(X, Z); if (l < d && (X * Math.sin(a) + Z * Math.cos(a)) / l > 0.45) { d = l; b = k + 1; } }); return b; }
export function animer(t, dt, elle, lui) {
  temps.value = t; const n = devant(elle.position), k4 = t % 6.5 > 5.8 ? 3 : Math.floor(t * 5) % 3; if (encres.length && k4 !== encre) { encre = k4; toiles[3].m.value = encres[k4]; }
  toiles.forEach((u, k) => { if (u) u.eau.value += ((n === k + 1 ? 1 : 0.05) - u.eau.value) * Math.min(1, dt * 2.6); });
  const a = t * 0.55; [0, Math.PI].forEach((d, k) => lumières[k]?.position.set(Math.cos(a + d) * 0.36, 2.45 + Math.sin(a * 1.7 + d) * 0.17, -18.2 + Math.sin(a + d) * 0.36));
  for (let k = 2; k < 5; k++) lumières[k].material.uniforms.k.value = 0.42 + 0.02 * Math.sin(t * 7 + k * 3) * Math.sin(t * 4.3 + k);
  [elle, lui].forEach((p, k) => { ombres[k].position.set(p.position.x, 0.015, p.position.z); ombres[k].material.opacity = Math.max(0.15, 1 - p.position.y * 0.6); });
}
