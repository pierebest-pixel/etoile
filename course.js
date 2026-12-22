// Le défi du renne, première course : le village du tableau. Elle saute de toit en cadeau, il garde toujours une longueur d'avance.
import * as THREE from "three";
import { GLTFLoader } from "./lib/loaders/GLTFLoader.js";
import { pelage, brins, éclat, finesse } from "./pelage.js";
import { sauteuse, GRAVITÉ, ÉLAN } from "./saut.js";
import { audio } from "./salle.js";

const $ = (id) => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z), D = "course/";
export const monde = new THREE.Scene();
const NUIT = new THREE.Color(0x24386f);
monde.background = NUIT; monde.fog = new THREE.Fog(NUIT, 38, 150);

// Le parcours : [pièce, x, hauteur, z, échelle, quart de tour, amplitude s'il bouge]. Le dessus de chaque pièce est à la hauteur donnée.
const PARCOURS = [
  ["chalet", 0, 0, 0, 1.15, 0], ["cadeau_rouge", 1, 0.3, -8.4, 1.35, 0], ["souche", -1.5, 0.8, -15.4, 1.3, 0], ["cadeau_vert", 1.2, 1.6, -22.4, 1.35, 1],
  ["chalet", -1, 1.3, -31.4, 1.15, 1], ["pont", 0, 1.3, -41.2, 1.2, 0], ["cadeau_bleu", 1.8, 2.2, -50.6, 1.35, 0], ["traineau", 0, 2.3, -57, 1.2, 0, 2.8],
  ["chalet", -1.6, 2.5, -65, 1.15, 0], ["souche", 1.4, 3.3, -73.8, 1.3, 2], ["cadeau_rouge", -1.3, 4, -81, 1.35, 1], ["traineau", 0, 4.1, -87.4, 1.2, 0, 3.2],
  ["chalet", 0, 4.4, -95.4, 1.15, 0], ["place", 0, 4.4, -112.6, 1, 0],
];
const TAILLE = { chalet: [3.35, 3.15, -5.55], cadeau: [1.72, 1.72, -2.6], souche: [1.7, 1.7, -3.3], pont: [1.12, 3.45, -0.6], traineau: [1.95, 1.4, -2], place: [10.2, 10.2, -1.3] };
const plateformes = PARCOURS.map(([pièce, x, y, z, k, quart, bouge], i) => {
  let [a, b, bas] = TAILLE[pièce.split("_")[0]];
  if (quart % 2) [a, b] = [b, a];
  return { i, pièce, base: V(x, y, z), p: V(x, y, z), avant: V(x, y, z), k, quart, bouge: bouge || 0, a: a * k, b: b * k, bas: y + bas * k, rond: pièce === "souche" || pièce === "place", g: new THREE.Group() };
});
const FIN = plateformes.length - 1, place = plateformes[FIN];
const alea = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const bruit = (x, z) => Math.sin(x * 0.31 + 1.3 * Math.sin(z * 0.17)) * Math.cos(z * 0.23 + Math.sin(x * 0.13)) + 0.45 * Math.sin(x * 0.83 + z * 0.61) * Math.cos(z * 0.77 - x * 0.29);
const lisse = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
function sol(x, z) {                              // la vallée de neige : chaque pièce est posée sur sa butte, les côtés remontent en collines
  let h = -8.2 + 4.4 * lisse(-z / 100) + bruit(x, z) * 0.55 + 9 * lisse((Math.abs(x) - 13) / 34) + 5 * lisse((-z - 122) / 40) + 3 * lisse((z - 12) / 30);
  for (const p of plateformes) {
    if (p.bouge) continue;
    if (p.pièce === "pont") { for (const s of [-1, 1]) { const d = Math.hypot(x - p.base.x, z - p.base.z - s * p.b); h = h + (p.bas - 0.05 - h) * (1 - lisse((d - 1.4) / 2.2)); } continue; }
    const d = p.rond ? Math.hypot(x - p.base.x, z - p.base.z) - p.a : Math.hypot(Math.max(0, Math.abs(x - p.base.x) - p.a), Math.max(0, Math.abs(z - p.base.z) - p.b));
    const visé = p.bas + 0.12;
    h = visé > h ? h + (visé - h) * (1 - lisse((d + 0.9) / 3.4)) : h + (visé - h) * (1 - lisse(d / 5));
  }
  return h;
}

// ---------- les textures et les pièces ----------
const chargeur = new THREE.TextureLoader();
const texture = async (f) => { const t = await chargeur.loadAsync(D + f); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const tampon = async (f) => (await fetch(D + f)).arrayBuffer();
const BRUIT = `float hz(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float nz(vec2 p){ p += 400.; vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hz(i),hz(i+vec2(1,0)),f.x),mix(hz(i+vec2(0,1)),hz(i+vec2(1,1)),f.x),f.y); }
  float rides(vec2 w){ return nz(w*vec2(.9,2.6))*.55 + nz(w*vec2(2.9,6.5))*.3 + nz(w*7.)*.15; }
  float givre(vec3 m){ vec2 w = m.xz + vec2(nz(m.xz*.5), nz(m.xz*.5+9.))*2.; float d = length(m-cameraPosition); return .97 + (rides(w)-rides(w+vec2(.05,.13)))*1.7*(1.-smoothstep(20.,60.,d)) + (nz(m.xz*.35)-.5)*.16 + (nz(m.xz*17.)-.5)*.09*(1.-smoothstep(8.,24.,d)); }
  vec3 paillettes(vec3 m){ vec2 g=floor(m.xz*30.); return step(.9955,hz(g+400.))*vec3(.4,.45,.5)*(1.-smoothstep(10.,26.,length(m-cameraPosition))); }
`;
async function pièce(nom) {                       // formes compactes (positions sur 16 bits), lumière de nuit déjà peinte dans l'image
  const [t, map] = await Promise.all([tampon((nom.startsWith("cadeau") ? "cadeau_rouge" : nom) + ".bin"), texture(nom + ".webp")]);
  const [n, m] = new Uint32Array(t, 0, 2), [x, y, z, e] = new Float32Array(t, 8, 4), g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Uint16Array(t, 24, n * 4), 4, true));
  g.setAttribute("uv", new THREE.BufferAttribute(new Uint16Array(t, 24 + n * 8, n * 2), 2, true));
  g.setIndex(new THREE.BufferAttribute(new (n < 65536 ? Uint16Array : Uint32Array)(t, 24 + n * 12, m), 1));
  const mat = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  mat.onBeforeCompile = (s) => {                  // la neige des toits : vaguelettes, grain et paillettes, là où l'image est blanche
    s.vertexShader = "varying vec3 vM;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n vM = (modelMatrix * vec4(transformed, 1.)).xyz;");
    s.fragmentShader = "varying vec3 vM;\n" + BRUIT + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      float blanc = smoothstep(.34, .62, min(diffuseColor.r, diffuseColor.g)) * smoothstep(-.02, .1, diffuseColor.b - diffuseColor.r);
      diffuseColor.rgb *= mix(vec3(1.), vec3(.70, .78, .95) * givre(vM), blanc); diffuseColor.rgb += blanc * paillettes(vM);`);
  };
  return () => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.scale.setScalar(e); const c = new THREE.Group(); c.add(o); return c; };
}
function toileDouce(l, h, dessin) { const c = document.createElement("canvas"); c.width = l; c.height = h; dessin(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const halo = (r, v, b, dur = 0) => toileDouce(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, `rgba(${r},${v},${b},1)`); g.addColorStop(0.25 + dur, `rgba(${r},${v},${b},${0.45 + dur})`); g.addColorStop(1, `rgba(${r},${v},${b},0)`); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });

function ciel() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { t: { value: 0 } },
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 d; uniform float t;
      float h(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(vec3(i,1.)),h(vec3(i+vec2(1,0),1.)),f.x), mix(h(vec3(i+vec2(0,1),1.)),h(vec3(i+vec2(1,1),1.)),f.x), f.y); }
      float fb(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
      void main(){
        vec3 q = normalize(d); float y = q.y, an = atan(q.x, -q.z);
        vec3 c = mix(vec3(.30,.42,.74), vec3(.055,.09,.27), smoothstep(-.02,.55,y));
        for (int k=0;k<3;k++){ float e = 90. + 70.*float(k); vec3 g = q*e, i = floor(g), f = fract(g)-.5; float r = h(i+float(k)*9.); vec3 o = (vec3(h(i+3.),h(i+5.),h(i+8.))-.5)*.6;
          float s = smoothstep(.16*(r-.93)*14.,0.,length(f-o))*step(.955,r); c += s*vec3(.95,.93,.85)*(.65+.35*sin(t*(1.+r*3.)+r*90.)); }
        float rub = fb(vec2(an*3.+t*.02, 2.)), hh = y-.20-.12*rub; float vo = smoothstep(0.,.03,hh)*exp(-hh*9.)*(.45+.55*n(vec2(an*46.+t*.25,3.)));
        c += vo*mix(vec3(.12,.75,.55),vec3(.45,.25,.85),clamp(hh*4.,0.,1.))*.75;
        vec3 L = normalize(vec3(.20,.27,-1.)); float ml = acos(clamp(dot(q,L),-1.,1.)); vec2 mp = vec2(dot(q-L,vec3(1,0,0)), dot(q-L,vec3(0,1,0)))*18.;
        c += vec3(.95,.86,.6)*(exp(-ml*8.)*.42 + exp(-ml*26.)*.5);
        float cr = fb(mp*1.7+4.), dq = smoothstep(.092,.0885,ml); c = mix(c, vec3(1.,.955,.80)*(.80+.34*smoothstep(.3,.68,cr)) - .09*smoothstep(.62,.7,n(mp*3.2)), dq);
        float nu = fb(vec2(an*2.4+t*.006, y*9.)); c = mix(c, vec3(.42,.52,.80), smoothstep(.52,.82,nu)*smoothstep(.42,.08,y)*.55);
        for (int k=0;k<3;k++){ float f = float(k), cret = .10-.035*f + (fb(vec2(an*(3.+f*1.6)+f*13.,1.))-.5)*(.17-.035*f);   // trois rangs de montagnes enneigées
          float bord = cret-y; if (bord > 0.) { float nz = fb(vec2(an*(38.+f*12.)+y*30., y*70.+f*5.)); float nei = smoothstep(.40,.54,nz + .16*exp(-bord*30.)); vec3 roc = mix(vec3(.16,.23,.47),vec3(.10,.15,.36),f/2.), ng = mix(vec3(.46,.58,.88),vec3(.36,.48,.80),f/2.); c = mix(mix(roc,ng,nei), vec3(.30,.41,.72), smoothstep(.0,.22,bord)*.75); } }
        gl_FragColor = vec4(c,1.);
      }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), m); o.renderOrder = -10; o.frustumCulled = false;
  return o;
}
function vallée() {
  const L = 130, P = 210, nx = 150, nz = 240, g = new THREE.PlaneGeometry(L, P, nx, nz); g.rotateX(-Math.PI / 2); g.translate(0, 0, -62);
  const p = g.attributes.position, c = new Float32Array(p.count * 3), lune = V(0.3, 0.75, -0.6).normalize(), n = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) p.setY(i, sol(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(g.attributes.normal, i);
    const e = 0.42 + 0.5 * Math.max(0, n.dot(lune)); let r = 0.50 * e, v = 0.63 * e, b = 0.98 * e;
    for (const q of plateformes) {                // la lumière chaude des fenêtres sur la neige, et l'ombre au pied des pièces
      if (q.bouge || q.pièce === "pont") continue;
      const d = Math.hypot(Math.max(0, Math.abs(p.getX(i) - q.base.x) - q.a), Math.max(0, Math.abs(p.getZ(i) - q.base.z) - q.b)), f = Math.exp(-d * 0.42) * (q.pièce === "chalet" ? 0.75 : 0.22) * (d > 0.05 ? 1 : 0.4);
      r += f * 0.75; v += f * 0.40; b += f * 0.10;
    }
    c[i * 3] = r; c[i * 3 + 1] = v; c[i * 3 + 2] = b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  const grain = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  grain.onBeforeCompile = (s) => {                // des vaguelettes de vent et des paillettes de givre, calculées sur place
    s.vertexShader = "varying vec3 vM;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vM = position;");
    s.fragmentShader = "varying vec3 vM;\n" + BRUIT + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb = diffuseColor.rgb * givre(vM) + paillettes(vM);");
  };
  return new THREE.Mesh(g, grain);
}
let panneaux = [];                                // sapins et maisons lointaines : des images qui se tournent vers elle
function rangée(map, liste, l, h) {
  const g = new THREE.PlaneGeometry(l, h); g.translate(0, h / 2, 0);
  const o = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false }), liste.length);
  o.frustumCulled = false; panneaux.push({ o, liste }); return o;
}
const T1 = new THREE.Matrix4(), T2 = new THREE.Quaternion(), T3 = V(0, 0, 0), HAUT = V(0, 1, 0);
function tournerPanneaux(c) {
  for (const { o, liste } of panneaux) { liste.forEach((a, i) => o.setMatrixAt(i, T1.compose(T3.set(a.x, a.y, a.z), T2.setFromAxisAngle(HAUT, Math.atan2(c.x - a.x, c.z - a.z)), a.s))); o.instanceMatrix.needsUpdate = true; }
}

// ---------- le renne ----------
export const renne = new THREE.Group();
let mixeur, clips = {}, courante = null, cou = null, tête = null, tempsClip = 0;
function anime(nom, { fois = false, vite = 1, fondu = 0.18 } = {}) {
  const a = clips[nom]; if (!a) return;
  a.timeScale = vite;
  if (a === courante && !fois) return;
  a.reset(); a.setLoop(fois ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = true;
  a.fadeIn(fondu).play(); if (courante && courante !== a) courante.fadeOut(fondu);
  courante = a;
}
async function chargerRenne(renderer) {
  const [g, corps, oreilleL, oreilleR, bc, bl, br] = await Promise.all([new GLTFLoader().loadAsync(D + "renne.glb"), texture("corps.webp"), texture("oreilleL.webp"), texture("oreilleR.webp"), tampon("poils_Corps.bin"), tampon("poils_OreilleL.bin"), tampon("poils_OreilleR.bin")]);
  const ev = new THREE.Scene(); ev.background = new THREE.Color(0x6f7fb0);
  for (const [x, y, z, l, h, r, v, b] of [[2, 5, 3, 3, 3, 5, 5.4, 7], [-5, 1, 2, 1.5, 3, 5, 2.6, 1], [0, -5, 0, 12, 12, 0.5, 0.6, 0.9]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(r, v, b), side: THREE.DoubleSide })); q.position.set(x, y, z); q.lookAt(0, 0, 0); ev.add(q); }
  const env = new THREE.PMREMGenerator(renderer).fromScene(ev, 0.03).texture, peaux = [];
  g.scene.traverse((o) => {
    if (/^neck$/i.test(o.name)) cou = o; if (/^head$/i.test(o.name)) tête = o;
    if (!o.isMesh) return;
    o.frustumCulled = false;
    if (o.geometry.attributes._fur) { peaux.push(o); return; }
    for (const m of [].concat(o.material)) {
      m.metalness = /Cloch|Or\b|Laiton/i.test(m.name) ? 0.9 : Math.min(m.metalness, 0.3);
      m.envMap = env; m.envMapIntensity = /Bouche|Lang|Dent/i.test(o.name + m.name) ? 0.2 : /Bois/.test(o.name) ? 0 : /Oeil/.test(o.name) ? 0.3 : 0.7;
      if (/Oeil/.test(o.name)) { m.color.setScalar(0.66); m.roughness = 0.12; }
      if (/Bois/.test(o.name)) { m.color.setRGB(0.95, 0.72, 0.36); m.roughness = 0.9; }
    }
  });
  pelage(g.scene, { corps, oreilleL, oreilleR }, 5);
  for (const o of peaux) brins(o, o.name.includes("Corps") ? bc : /L/.test(o.name.replace("Oreille", "")) ? bl : br);
  g.scene.scale.setScalar(1.22); renne.add(g.scene);
  mixeur = new THREE.AnimationMixer(g.scene);
  for (const c of g.animations) clips[c.name] = mixeur.clipAction(c);
  anime("Attente");
}

// ---------- le chargement : il commence dès qu'elle entre dans la salle de Noël ----------
let promesse = null, prêt = false, lumières = null, ombreElle, ombreRenne, neige, voûte, poudre, vide = null, moule = {};
export const estPrêt = () => prêt;
export const toileVide = () => vide;
export function préparer(renderer) { return (promesse ||= charger(renderer).then(() => { prêt = true; }).catch((e) => { promesse = null; throw e; })); }
async function charger(renderer) {
  const noms = ["chalet", "cadeau_rouge", "cadeau_vert", "cadeau_bleu", "souche", "pont", "traineau", "canne", "lanterne", "bonhomme", "place"];
  const [pièces, a0, a1, af] = await Promise.all([Promise.all(noms.map(pièce)), ...["arbre_0.webp", "arbre_1.webp", "arbre_fete.webp"].map(async (f) => { const t = await chargeur.loadAsync(D + f); t.colorSpace = THREE.SRGBColorSpace; return t; }), chargerRenne(renderer), chargeur.loadAsync(D + "tableau_vide.jpg").then((t) => { t.colorSpace = THREE.SRGBColorSpace; vide = t; })]);
  noms.forEach((n, i) => { moule[n] = pièces[i]; });
  monde.add(voûte = ciel(), vallée());
  const pose = (nom, x, y, z, k, tour = 0) => { const o = moule[nom](); o.position.set(x, y, z); o.scale.setScalar(k); o.rotation.y = tour; monde.add(o); return o; };
  for (const p of plateformes) { const o = moule[p.pièce](); o.scale.setScalar(p.k); o.rotation.y = p.quart * Math.PI / 2; p.g.add(o); p.g.position.copy(p.p); monde.add(p.g); }
  // de quoi habiller le chemin : bonshommes de neige, cannes, lampadaires et cadeaux au pied des maisons
  for (const [nom, x, z, k, tour] of [["canne", -4.6, 1.5, 1.9, 0.4], ["canne", 5.4, -14, 2.1, -0.5], ["canne", -5.6, -24, 2.2, 0.6], ["canne", 6, -46, 2.2, -0.3], ["canne", -6, -72, 2.2, 0.4], ["canne", 5.8, -89, 2, -0.4],
    ["lanterne", 5.2, -4.6, 2.1, -0.4], ["lanterne", -5.6, -10, 2.2, 0.5], ["lanterne", 4.6, -36.5, 2, -0.5], ["lanterne", -4.8, -46, 2.1, 0.5], ["lanterne", 6, -60, 2.1, -0.3], ["lanterne", -5.4, -84, 2.1, 0.3],
    ["bonhomme", 5.6, -20, 1.9, -0.9], ["bonhomme", -6.6, -37, 2.2, 0.9], ["bonhomme", 6.4, -71, 2.1, -0.8], ["cadeau_bleu", -5.8, -17, 0.7, 0.5], ["cadeau_vert", 6.6, -28, 0.8, 0.3], ["cadeau_rouge", -6.2, -53, 0.8, -0.4], ["cadeau_vert", 6.6, -80, 0.75, 0.8]])
    pose(nom, x, sol(x, z) + (nom.startsWith("cadeau") ? 2.55 * k : 0), z, k, tour);
  pose("chalet", -15, sol(-15, -20) + 6, -20, 1.15, 0.9); pose("chalet", 15.5, sol(15.5, -43) + 6, -43, 1.15, -0.8); pose("chalet", -15.5, sol(-15.5, -78) + 6, -78, 1.15, 0.8);
  // la photo d'un chalet, prise maintenant, fait les maisons du lointain
  const cible = new THREE.WebGLRenderTarget(512, 512, { samples: 4, colorSpace: THREE.SRGBColorSpace }), studio = new THREE.Scene(), oeil = new THREE.OrthographicCamera(-4.6, 4.6, 2.6, -6.6, 0.1, 60);
  const modèle = moule.chalet(); studio.add(modèle); oeil.position.set(14, 6, 26); oeil.lookAt(0, 0, 0); oeil.updateMatrixWorld();
  const avant = renderer.getRenderTarget(), fond = renderer.getClearAlpha(); renderer.setClearAlpha(0); renderer.setRenderTarget(cible); renderer.clear(); renderer.render(studio, oeil); renderer.setRenderTarget(avant); renderer.setClearAlpha(fond);
  const loin = [], sap = [[], []], libre = (x, z, r) => plateformes.every((p) => Math.abs(x - p.base.x) > p.a + r || Math.abs(z - p.base.z) > p.b + r);
  for (let k = 0; k < 26; k++) { const s = k % 2 ? 1 : -1, x = s * (22 + alea() * 26), z = 4 - k * 5.6 - alea() * 3, e = 0.9 + alea() * 0.3; loin.push({ x, z, y: sol(x, z) - 1.1, s: V(e * s, e, e) }); }
  for (let k = 0; k < 330; k++) {
    const x = (alea() * 2 - 1) * 56, z = 26 - alea() * 190, e = 0.85 + alea() * 1.1;
    if (Math.abs(x) < 7.5 || !libre(x, z, 3.2) || loin.some((m) => Math.hypot(m.x - x, m.z - z) < 5.5) || [[-15, -20], [15.5, -43], [-15.5, -78]].some(([a, b]) => Math.hypot(a - x, b - z) < 6.5)) continue;
    sap[k % 2].push({ x, z, y: sol(x, z) - 0.15 * e, s: V(e * (alea() < 0.5 ? -1 : 1), e, e) });
  }
  monde.add(rangée(cible.texture, loin, 10.6, 10.6), rangée(a0, sap[0], 3.25, 5.2), rangée(a1, sap[1], 3.25, 5.2), rangée(af, [{ x: 0, z: place.base.z, y: place.base.y - 0.15, s: V(1.75, 1.75, 1.75) }], 3.25, 5.2));
  for (const { o } of panneaux) o.material.side = THREE.DoubleSide;
  // la lumière qui éclaire elle et le renne (le décor a déjà la sienne)
  lumières = new THREE.Group(); const lune = new THREE.DirectionalLight(0xcfdcff, 1.9), chaude = new THREE.DirectionalLight(0xffb878, 1.25);
  lune.position.set(3, 7, -5); chaude.position.set(-4, 3, 6); lumières.add(new THREE.HemisphereLight(0xb9ccff, 0x8a7f9a, 1.9), lune, chaude, lune.target, chaude.target); monde.add(lumières);
  const ombre = () => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: halo(10, 18, 55, 0.12), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); o.rotation.x = -Math.PI / 2; o.renderOrder = 2; monde.add(o); return o; };
  ombreElle = ombre(); ombreRenne = ombre();
  const n = 900, pn = new Float32Array(n * 3); for (let k = 0; k < n * 3; k++) pn[k] = alea();
  const gn = new THREE.BufferGeometry(); gn.setAttribute("position", new THREE.BufferAttribute(pn, 3));
  neige = new THREE.Points(gn, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, o: { value: V(0, 0, 0) }, m: { value: halo(235, 242, 255, 0.2) } },
    vertexShader: "uniform float t; uniform vec3 o; varying float a; void main(){ vec3 b=vec3(34.,20.,34.); vec3 p=position*b; p.y-=t*(1.1+position.x*.9); p.x+=sin(t*.7+position.z*40.)*.7; p=mod(p-o,b)-b*.5+o; vec4 v=modelViewMatrix*vec4(p,1.); a=smoothstep(18.,9.,-v.z)*smoothstep(.6,2.,-v.z); gl_Position=projectionMatrix*v; gl_PointSize=(46.+position.y*50.)/-v.z; }",
    fragmentShader: "uniform sampler2D m; varying float a; void main(){ gl_FragColor=vec4(.93,.96,1.,texture2D(m,gl_PointCoord).a*a*.85); }" })); neige.frustumCulled = false; monde.add(neige);
  const np = 150, gp = new THREE.BufferGeometry(); gp.setAttribute("position", new THREE.BufferAttribute(new Float32Array(np * 3).fill(-999), 3)); gp.setAttribute("color", new THREE.BufferAttribute(new Float32Array(np * 3), 3));
  const pts = new THREE.Points(gp, new THREE.PointsMaterial({ size: 0.24, map: halo(255, 255, 255, 0.2), vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, fog: false })); pts.frustumCulled = false; monde.add(pts);
  poudre = { pts, k: 0, v: Array.from({ length: np }, () => V(0, 0, 0)), vie: new Float32Array(np) };
  for (const s of [monde]) { s.add(renne); try { await renderer.compileAsync(s, new THREE.PerspectiveCamera(55, 0.5, 0.1, 500)); } catch { /* la compilation se fera à la première image */ } }
  monde.remove(renne);
}
function gerbe(p, n, couleur = [0.92, 0.96, 1], force = 1) {
  const P = poudre.pts.geometry.attributes.position, C = poudre.pts.geometry.attributes.color;
  for (let i = 0; i < n; i++) { const k = poudre.k = (poudre.k + 1) % P.count, a = Math.random() * 6.28, r = (0.6 + Math.random() * 1.8) * force; P.setXYZ(k, p.x + Math.cos(a) * 0.2, p.y + 0.08, p.z + Math.sin(a) * 0.2); C.setXYZ(k, ...couleur); poudre.v[k].set(Math.cos(a) * r, (0.8 + Math.random() * 2.2) * force, Math.sin(a) * r); poudre.vie[k] = 0.5 + Math.random() * 0.5; }
  C.needsUpdate = true;
}
function animerPoudre(dt) {
  const P = poudre.pts.geometry.attributes.position;
  for (let k = 0; k < P.count; k++) { if (poudre.vie[k] <= 0) continue; if ((poudre.vie[k] -= dt) <= 0) { P.setY(k, -999); continue; } const v = poudre.v[k]; v.y -= 6 * dt; P.setXYZ(k, P.getX(k) + v.x * dt, P.getY(k) + v.y * dt, P.getZ(k) + v.z * dt); }
  P.needsUpdate = true;
}

// ---------- les sons ----------
let sonné = false, musique = null;
function note(f, t, durée, v, type = "sine", glisse = 0) { const a = audio(), o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (glisse) o.frequency.exponentialRampToValueAtTime(glisse, t + durée); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + durée); o.connect(g).connect(a.destination); o.start(t); o.stop(t + durée + 0.02); }
const SONS = {
  saut: (t) => note(300, t, 0.2, 0.1, "triangle", 640), double: (t) => note(460, t, 0.24, 0.1, "triangle", 980), pose: (t) => note(150, t, 0.12, 0.14, "sine", 70),
  chute: (t) => note(620, t, 0.6, 0.11, "triangle", 120), grelot: (t) => { for (const [k, f] of [[0, 2300], [0.05, 2750], [0.11, 2500]]) { note(f, t + k, 0.35, 0.03); note(f * 1.51, t + k, 0.22, 0.015); } },
  attrape: (t) => [523, 659, 784, 1047].forEach((f, k) => note(f, t + k * 0.09, 0.5, 0.09, "triangle")),
};
const son = (n) => { if (sonné) SONS[n](audio().currentTime); };
// « Vive le vent » (Jingle Bells, 1857), joué par de vrais instruments (échantillons VSCO 2 CE, domaine public, et MuseScore General).
// Le fichier contient une seconde de plus que la boucle : on boucle à l'intérieur, sans jamais entendre de coupure.
const BOUCLE = 62.4;
let disque = null;
async function lancerMusique() {
  const moi = musique = { source: null, volume: null };
  try {
    const a = audio();
    disque ||= await a.decodeAudioData(await tampon("vive_le_vent.mp3"));
    if (musique !== moi) return;                  // la course s'est arrêtée pendant le chargement
    const s = moi.source = a.createBufferSource(), g = moi.volume = a.createGain();
    s.buffer = disque; s.loop = true; s.loopStart = 0.3; s.loopEnd = 0.3 + BOUCLE;
    g.gain.value = 0.42; s.connect(g).connect(a.destination); s.start();
  } catch { /* sans musique, la course continue */ }
}
function couperMusique() {
  const m = musique; musique = null;
  if (!m?.source) return;
  const t = audio().currentTime; m.volume.gain.setValueAtTime(0.42, t); m.volume.gain.linearRampToValueAtTime(0, t + 1.2); m.source.stop(t + 1.25);
}
document.addEventListener("visibilitychange", () => { if (musique?.volume) musique.volume.gain.value = document.hidden ? 0 : 0.42; });

// ---------- la bulle du renne ----------
let bulleReste = 0;
export function crier(texte, durée = 2.2, fort = false) { const b = $("bulle"); b.hidden = true; b.textContent = texte; b.className = fort ? "fort" : ""; void b.offsetWidth; b.hidden = false; bulleReste = durée; son("grelot"); }
const pb = V(0, 0, 0);
export function suivreBulle(camera, dt) {
  const b = $("bulle"); if (b.hidden) return;
  if ((bulleReste -= dt) <= 0) { b.hidden = true; return; }
  pb.setFromMatrixPosition((tête || renne).matrixWorld); pb.y += 0.95; pb.project(camera);
  const l = b.offsetWidth / 2 + 10, derrière = pb.z > 1;
  const x = derrière ? innerWidth / 2 : (pb.x + 1) / 2 * innerWidth, y = derrière ? 150 : (1 - pb.y) / 2 * innerHeight;
  b.style.left = Math.max(l, Math.min(innerWidth - l, x)) + "px"; b.style.top = Math.max(b.offsetHeight + 24, Math.min(innerHeight * 0.55, y)) + "px";
}

// ---------- les bonds du renne ----------
// Dans ses trois sauts il est en l'air entre 0,33 et 1,2 seconde : on ne le déplace que pendant ce temps-là, pour que ses sabots ne glissent pas.
let bond = null;
function bondir(vers, { geste = "Saut_Geant", haut = 1.6, vite = 1, puis = null, repère = null } = {}) {
  bond = { de: renne.position.clone(), vers: vers.clone(), repère, geste, haut, t: 0, vite, puis }; anime(geste, { fois: true, vite, fondu: 0.1 }); son("grelot");
}
const but = V(0, 0, 0);
const versAngle = (o, a, k) => { o.rotation.y += Math.atan2(Math.sin(a - o.rotation.y), Math.cos(a - o.rotation.y)) * Math.min(1, k); };
function animerBond(dt) {
  if (!bond) return false;
  bond.t += dt * bond.vite;
  const u = Math.max(0, Math.min(1, (bond.t - 0.33) / 0.87)); but.copy(bond.vers); if (bond.repère) but.add(bond.repère.p);
  versAngle(renne, Math.atan2(but.x - bond.de.x, but.z - bond.de.z), dt * 14);
  renne.position.lerpVectors(bond.de, but, u); renne.position.y += Math.sin(u * Math.PI) * bond.haut;
  if (bond.t >= (bond.presse ? 1.24 : 1.5)) { const f = bond.puis; bond = null; anime("Attente"); f?.(); }
  return true;
}

// ---------- l'entrée en scène, dans la salle : il jaillit du tableau, la nargue, et y retourne ----------
let intro = null;
export function sortirDuTableau(salle, T, elle, son_, fin) {
  sonné = son_; éclat.value = 0.66; finesse(5); salle.add(renne); renne.scale.setScalar(0.45); renne.position.set(0, T.y - 0.5, T.z + 0.15); renne.rotation.y = 0; bond = null;
  intro = { t: 0, étape: 0, T, elle, fin }; bondir(V(0, 0, T.z + 4.2), { haut: 1, vite: 0.9 }); crier("Neuille !", 2.4, true);
}
export function animerIntro(dt, camera) {         // rend « vrai » tant que la scène dure
  if (!intro) return false;
  const i = intro; i.t += dt; mixeur.update(dt); animerBond(dt);
  if (i.étape < 3) renne.scale.setScalar(Math.min(1, 0.45 + Math.max(0, i.t - 0.35) * 0.75));
  if (i.étape === 0 && !bond) { i.étape = 1; i.t = 5; anime("Tirer_Langue", { fois: true }); }
  if (i.étape === 1) { versAngle(renne, Math.atan2(i.elle.position.x - renne.position.x, i.elle.position.z - renne.position.z), dt * 9); if (i.t > 6.9) { i.étape = 2; anime("Rire"); } }
  if (i.étape === 2 && i.t > 8) { i.étape = 3; i.t = 0; bondir(V(0, i.T.y - 0.4, i.T.z + 0.1), { geste: "Vrille_Tornade", haut: 0.9 }); }
  if (i.étape === 3) { renne.scale.setScalar(Math.max(0.35, 1 - Math.max(0, i.t - 0.45) * 0.85)); if (i.t > 0.95) $("voile").classList.add("plein"); if (i.t > 1.55) { intro = null; bond = null; $("bulle").hidden = true; i.fin(); return false; } }
  const c = camera.position, b = V(1.9, 2.0, i.T.z + 9.6); c.lerp(b, Math.min(1, dt * 2.6)); camera.lookAt(renne.position.x * 0.5, 1.5 + renne.position.y * 0.45, i.T.z + 1.5);
  suivreBulle(camera, dt);
  return true;
}

// ---------- la course ----------
let j = null;                                     // tout ce qui change pendant la partie
export function entrer(elle, animElle, corps, son_, fin) {
  sonné = son_; éclat.value = 1; monde.add(elle, renne); renne.scale.setScalar(1);
  j = { elle, animElle, corps, fin, t: 0, vy: 0, enAir: false, sur: plateformes[0], dernière: plateformes[0], double: true, bordure: 0, mémoire: 0, chutes: 0, tombe: 0, d: 2, attend: 0, humeur: 3, phase: "course", ronde: 0, angle: 0, yCam: 0, attrape: false, recul: 0, dits: new Set() };
  for (const p of plateformes) { p.p.copy(p.base); p.avant.copy(p.base); }
  elle.position.set(0, 0, 1.4); elle.rotation.y = Math.PI; j.yCam = 0;
  const p = plateformes[2]; renne.position.set(p.p.x, p.p.y, p.p.z); renne.rotation.y = 0; bond = null; anime("Tirer_Langue", { fois: true });
  if (sonné) lancerMusique();
  tournerPanneaux(V(0, 3, 9)); setTimeout(() => $("voile").classList.remove("plein"), 120);
}
export function quitter() { couperMusique(); $("bulle").hidden = true; monde.remove(renne); j = null; }
export const peutAttraper = () => !!j && j.attrape && j.phase === "ronde";
export function attraper() { if (!peutAttraper()) return; j.phase = "prise"; j.t0 = 0; bond = null; j.sur = place; j.enAir = false; j.vy = 0; j.elle.position.y = place.p.y; j.animElle.couper(); son("attrape"); gerbe(renne.position, 40, [1, 0.85, 0.4], 1.5); anime("Attente"); }
const dessus = (p, x, z, marge) => { const dx = x - p.p.x, dz = z - p.p.z; return p.rond ? Math.hypot(dx, dz) < p.a + marge : Math.abs(dx) < p.a + marge && Math.abs(dz) < p.b + marge; };
const horizon = V(0, 0, 0), regard = V(0, 0, 0);
export const essai = { plateformes, j: () => j, renne };     // pour les essais automatiques

// cmd : { dir, force, sprinte, saute, lacet, plongée, libre } ; « libre » : elle ne touche pas à la caméra en ce moment. Rend le nouveau lacet.
export function avancer(dt, cmd, camera) {
  const e = j.elle, P = e.position; j.t += dt;
  for (const p of plateformes) if (p.bouge) { p.avant.copy(p.p); p.p.x = p.base.x + Math.sin(j.t * 0.85 + p.i) * p.bouge; p.p.y = p.base.y + Math.sin(j.t * 1.7 + p.i) * 0.12; p.g.position.copy(p.p); p.g.rotation.z = Math.sin(j.t * 1.7 + p.i) * 0.025; if (Math.random() < dt * 14) gerbe(V(p.p.x + (Math.random() - 0.5) * 4, p.p.y - 1.8, p.p.z + (Math.random() - 0.5) * 2), 1, [1, 0.82, 0.4], 0.5); }
  // ---- elle
  const veut = cmd.dir.lengthSq() > 0, fige = j.phase === "prise" || j.phase === "envol" || j.tombe > 0;
  const fx = -Math.sin(cmd.lacet), fz = -Math.cos(cmd.lacet);
  let mx = Math.cos(cmd.lacet) * cmd.dir.x + fx * cmd.dir.y, mz = -Math.sin(cmd.lacet) * cmd.dir.x + fz * cmd.dir.y;
  if (cmd.sprinte && !veut) { mx = Math.sin(e.rotation.y); mz = Math.cos(e.rotation.y); }
  const bouge = !fige && (veut || cmd.sprinte), allure = cmd.sprinte ? "sprint" : cmd.force > 0.5 ? "course" : "marche", v = !bouge ? 0 : { sprint: 8.6, course: 6.8, marche: 1.6 }[allure];
  j.vx = (j.vx || 0) + (mx * v - (j.vx || 0)) * Math.min(1, dt * (j.enAir ? 7 : 16)); j.vz = (j.vz || 0) + (mz * v - (j.vz || 0)) * Math.min(1, dt * (j.enAir ? 7 : 16));
  if (fige) j.vx = j.vz = 0;
  if (j.sur) { P.x += j.sur.p.x - j.sur.avant.x; P.y = j.sur.p.y; }          // le traîneau l'emporte avec lui
  P.x += j.vx * dt; P.z += j.vz * dt;
  if (bouge) { versAngle(e, Math.atan2(mx, mz), dt * 12); j.animElle.couper(); }
  j.mémoire = cmd.saute ? 0.18 : j.mémoire - dt; j.bordure = j.sur ? 0.15 : j.bordure - dt;
  if (j.mémoire > 0 && !fige) {
    const aide = j.chutes >= 3 ? 1.12 : 1;        // après trois chutes au même endroit, ses jambes ont un peu plus de ressort, sans le dire
    if (j.sur || j.bordure > 0) { j.vy = ÉLAN * aide; j.enAir = true; j.sur = null; j.bordure = 0; j.double = true; j.mémoire = 0; j.corps.décolle(); son("saut"); gerbe(P, 9); }
    else if (j.double) { j.vy = ÉLAN * 0.86 * aide; j.double = false; j.mémoire = 0; j.corps.décolle(); son("double"); gerbe(P, 12, [1, 0.88, 0.5]); }
  }
  if (j.sur) {
    const p = j.sur;
    if (p.pièce === "pont" && Math.abs(P.z - p.p.z) < p.b) P.x = Math.max(p.p.x - p.a + 0.2, Math.min(p.p.x + p.a - 0.2, P.x));       // la rambarde
    if (p === place) { const dx = P.x - p.p.x, dz = P.z - p.p.z, r = Math.hypot(dx, dz); if (r > 9.7 && !(dz > 0 && Math.abs(dx) < 2.2)) { P.x = p.p.x + dx / r * 9.7; P.z = p.p.z + dz / r * 9.7; } if (r < 1.5) { P.x = p.p.x + dx / (r || 1) * 1.5; P.z = p.p.z + dz / (r || 1) * 1.5; } }
    if (!dessus(p, P.x, P.z, 0.16)) { j.sur = null; j.enAir = true; j.vy = 0; }
  }
  if (!j.sur && j.tombe <= 0) {
    const y0 = P.y; j.vy -= GRAVITÉ * dt; P.y += j.vy * dt;
    for (const p of plateformes) {
      if (Math.abs(P.z - p.p.z) > p.b + 1) continue;
      const h = p.p.y;
      if (j.vy <= 0 && dessus(p, P.x, P.z, 0.34) && ((y0 >= h - 0.06 && P.y <= h) || (P.y < h && P.y > h - 0.6))) {      // la tolérance rattrape les sauts un peu courts
        P.y = h; j.corps.atterrit(j.vy); if (j.vy < -5) { son("pose"); gerbe(P, 12); } j.vy = 0; j.sur = p; j.enAir = false; p.avant.copy(p.p);
        if (p !== j.dernière) { j.dernière = p; j.chutes = 0; } break;
      }
      if (P.y < h - 0.6 && P.y > p.bas && dessus(p, P.x, P.z, 0.2)) {        // elle a heurté le côté : elle glisse le long du mur
        const dx = P.x - p.p.x, dz = P.z - p.p.z;
        if (p.rond) { const r = Math.hypot(dx, dz) || 1; P.x = p.p.x + dx / r * (p.a + 0.2); P.z = p.p.z + dz / r * (p.a + 0.2); }
        else if (p.a - Math.abs(dx) < p.b - Math.abs(dz)) P.x = p.p.x + Math.sign(dx) * (p.a + 0.2); else P.z = p.p.z + Math.sign(dz) * (p.b + 0.2);
      }
    }
    if (P.y < Math.max(sol(P.x, P.z) - 0.4, j.dernière.p.y - 7.5)) { j.tombe = 1.5; j.chutes++; j.vy = 0; gerbe(V(P.x, sol(P.x, P.z) + 0.2, P.z), 45, undefined, 2); son("chute"); crier("Bakayaro !", 2, true); if (!bond && j.phase === "course") anime("Rire"); }
  }
  if (j.tombe > 0) {
    const t0 = j.tombe; j.tombe -= dt; if (t0 > 0.6 && j.tombe <= 0.6) $("voile").classList.add("plein");
    P.y -= dt * 1.5;
    if (j.tombe <= 0) { const p = j.dernière; P.set(p.p.x, p.p.y, p === place ? p.p.z + 7 : p.p.z); j.vx = j.vz = j.vy = 0; j.sur = p; p.avant.copy(p.p); j.enAir = false; j.yCam = p.p.y; e.rotation.y = Math.PI; j.retour = true; $("voile").classList.remove("plein"); if (!bond && j.phase === "course") anime("Attente"); }
  }
  j.animElle.jouer(j.enAir ? "repos" : bouge ? allure : "repos"); j.animElle.vivre(dt, true); j.corps.pose(dt, j.enAir, j.vy, j.t);

  // ---- le renne
  mixeur.update(dt);
  const ici = j.sur ? j.sur.i : -1, écart = Math.hypot(renne.position.x - P.x, renne.position.z - P.z), face = Math.atan2(P.x - renne.position.x, P.z - renne.position.z);
  if (animerBond(dt)) { /* il est en l'air */ }
  else if (j.phase === "course") {
    const p = plateformes[j.d]; renne.position.x += p.p.x - p.avant.x; if (p.bouge) renne.position.y = p.p.y;
    versAngle(renne, face, dt * 8); j.attend += dt; j.humeur -= dt;
    if (j.d >= 7 && !j.dits.has("tapis") && écart < 24 && !p.bouge) { j.dits.add("tapis"); crier("T'es plus rapide pour le tapis de douche !", 3.6); anime("Parler"); j.humeur = 3.4; j.attend = -1.6; }
    if (j.humeur <= 0) { const g = ["Tirer_Langue", "Rire", "Attente"][Math.floor(Math.random() * 3)]; anime(g, { fois: g === "Tirer_Langue" }); j.humeur = 2 + Math.random() * 1.5; }
    const talonne = j.dernière.i - j.d + 1;       // 0 : elle est juste derrière ; plus : elle l'a rattrapé, il met deux plateformes d'un coup
    if (talonne >= 0 && (j.attend > 0.5 || talonne > 0 || j.pressé)) {
      j.pressé = talonne > 0; j.d = Math.min(FIN, Math.max(j.d + 1, j.dernière.i + 2)); j.attend = 0; j.humeur = 0.5; const q = plateformes[j.d], c = j.d === FIN ? V(0, 0, 6) : V((Math.random() - 0.5) * q.a * 0.6, 0, -q.b * 0.25), l = Math.abs(q.p.z - renne.position.z);
      if (j.pressé) j.humeur = 1;
      bondir(c, { repère: q, geste: ["Saut_Geant", "Salto_Avant", "Vrille_Tornade"][j.d % 3], haut: 1.7 + l * 0.06, vite: j.pressé ? 1.3 : l > 12 ? 0.85 : 1, puis: () => { gerbe(renne.position, 14); if (j.d === FIN) { j.phase = "ronde"; j.angle = Math.atan2(renne.position.x - place.p.x, renne.position.z - place.p.z); } } });
      bond.presse = j.pressé;
    }
  } else if (j.phase === "ronde") {               // sur la place, il tourne autour du sapin ; il se fatigue, petit à petit
    if (j.sur === place) j.ronde += dt;
    const vite = écart > 9 && j.ronde < 1 ? 0 : Math.max(2.6, 8.4 - j.ronde * 0.42), sens = 1;
    if (vite === 0) { versAngle(renne, face, dt * 8); if ((j.humeur -= dt) <= 0) { anime("Tirer_Langue", { fois: true }); j.humeur = 2.6; } }
    else {
      j.angle += sens * vite * dt / 5.6; const x = place.p.x + Math.sin(j.angle) * 5.6, z = place.p.z + Math.cos(j.angle) * 5.6, dx = x - renne.position.x, dz = z - renne.position.z, d = Math.hypot(dx, dz), k = Math.min(1, vite * 1.25 * dt / (d || 1));
      renne.position.x += dx * k; renne.position.z += dz * k; renne.position.y = place.p.y; versAngle(renne, Math.atan2(dx, dz), dt * 10); anime(vite > 4.2 ? "Course" : "Marche", { vite: vite > 4.2 ? vite / 7 : vite / 2 });
    }
    j.attrape = écart < 2.5 && j.sur === place;
  } else if (j.phase === "prise") {
    j.t0 += dt; const t = j.t0; P.x += (renne.position.x + Math.sin(e.rotation.y + Math.PI) * 1.15 - P.x) * Math.min(1, dt * 7); P.z += (renne.position.z + Math.cos(e.rotation.y + Math.PI) * 1.15 - P.z) * Math.min(1, dt * 7);
    versAngle(e, Math.atan2(renne.position.x - P.x, renne.position.z - P.z), dt * 9); versAngle(renne, face, dt * 6);
    if (t > 0.9 && !j.dits.has("nulle")) { j.dits.add("nulle"); anime("Parler"); crier("Je t'aime, mais tu es nulle.", 3.4); }
    if (t > 4.1) { j.phase = "envol"; j.t0 = 0; bondir(V(renne.position.x * 0.4 + 6, place.p.y + 13, place.p.z - 24), { geste: "Vrille_Tornade", haut: 5, vite: 0.62 }); gerbe(renne.position, 50, [1, 0.85, 0.4], 2); }
  }
  if (j.phase === "envol") { j.t0 += dt; if (j.t0 > 0.6 && Math.random() < 0.6) gerbe(renne.position, 2, [1, 0.85, 0.4], 0.6); versAngle(e, Math.atan2(renne.position.x - P.x, renne.position.z - P.z), dt * 4); if (j.t0 > 1.75) $("voile").classList.add("plein"); if (j.t0 > 2.4) { const f = j.fin; quitter(); f(); return cmd.lacet; } }

  // ---- les ombres, la neige, le ciel
  const poseOmbre = (o, q, l, L, ry) => { let h = -99; for (const p of plateformes) if (dessus(p, q.x, q.z, 0.1) && p.p.y > h && p.p.y < q.y + 0.5) h = p.p.y; if (h === -99) h = sol(q.x, q.z); const f = Math.max(0, 1 - (q.y - h) / 5); o.position.set(q.x, h + 0.05, q.z); o.scale.set(l * (0.7 + 0.3 * f), L * (0.7 + 0.3 * f), 1); o.rotation.z = ry; o.material.opacity = 0.25 + 0.55 * f; };
  poseOmbre(ombreElle, P, 1.25, 1.25, 0); poseOmbre(ombreRenne, renne.position, 1.3, 2.3, renne.rotation.y);
  neige.material.uniforms.t.value = j.t; neige.material.uniforms.o.value.copy(camera.position); voûte.material.uniforms.t.value = j.t; voûte.position.copy(camera.position); animerPoudre(dt);

  // ---- la caméra : elle regarde d'elle-même vers la suite du parcours, sauf quand son doigt la tourne
  let lacet = cmd.lacet;
  if (cmd.libre || j.retour || j.phase === "envol") {
    if (j.phase === "ronde" || j.phase === "prise" || j.phase === "envol") horizon.copy(renne.position); else { const s = plateformes[Math.min(FIN, j.dernière.i + 1)]; horizon.set((s.base.x + s.p.x) / 2, 0, s.p.z); }
    const a = Math.atan2(-(horizon.x - P.x), -(horizon.z - P.z)) + (j.phase === "prise" ? 1.0 : 0), k = j.retour ? 1 : 1 - Math.exp(-dt * (j.phase === "course" ? 1.5 : 2.2));
    if (Math.hypot(horizon.x - P.x, horizon.z - P.z) > (j.phase === "prise" ? 0.5 : 1.6)) lacet += Math.atan2(Math.sin(a - lacet), Math.cos(a - lacet)) * k;
    j.retour = false;
  }
  j.yCam += ((j.enAir && j.vy > 0 ? Math.min(P.y, j.yCam + 0.9) : Math.max(P.y, j.dernière.p.y - 2)) - j.yCam) * (1 - Math.exp(-dt * 6));
  const pl = Math.max(0.02, cmd.plongée), dist = j.phase === "prise" ? 5.2 : 7.6; j.recul += (dist - j.recul) * (j.recul ? Math.min(1, dt * 3) : 1); const r = j.recul * Math.cos(pl);
  camera.position.set(P.x + Math.sin(lacet) * r, j.yCam + 1.55 + j.recul * Math.sin(pl), P.z + Math.cos(lacet) * r);
  regard.set(P.x, j.yCam + 2.15, P.z); if (j.phase === "envol") regard.lerp(renne.position, Math.min(0.8, j.t0 * 0.5));
  camera.lookAt(regard);
  if (j.vueArbres === undefined || Math.abs(camera.position.z - j.vueArbres) + Math.abs(camera.position.x - j.vueArbresX) > 0.6) { j.vueArbres = camera.position.z; j.vueArbresX = camera.position.x; tournerPanneaux(camera.position); }
  for (const p of plateformes) p.g.visible = p.p.z < camera.position.z + p.b + 6 && p.p.z > camera.position.z - 95;
  finesse(camera.position.distanceTo(renne.position));
  suivreBulle(camera, dt);
  return lacet;
}
essai.voir = (i) => { const p = plateformes[i]; j.elle.position.set(p.p.x, p.p.y, p.p.z + (p === place ? 7 : p.b * 0.5)); j.sur = p; j.dernière = p; j.enAir = false; p.avant.copy(p.p); j.yCam = p.p.y; j.retour = true; j.d = Math.min(FIN, i + 1); const q = plateformes[j.d]; renne.position.copy(q.p); if (i === FIN) { renne.position.z += 2; j.phase = "ronde"; } bond = null; j.attend = 0; return p.pièce; };
