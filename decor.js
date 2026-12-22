// Le décor : le ciel, puis la banquise, la neige et tous les modèles du prologue de Valar (l'Helcaraxë).
import * as THREE from "three";
import { GLTFLoader } from "./lib/loaders/GLTFLoader.js";

const T = window.TEXTES;
export const RAYON = 19;      // distance des grottes au centre
export const LIMITE = 16.5;   // jusqu'où elle peut marcher
// Une lueur par grotte : 4 pièces, musée, tickets, bocal, vidéo.
const LUEURS = [0xffc46b, 0xffd9a0, 0xfff0d0, 0xffb070, 0xe8eeff, 0xbfd4ff, 0xffe2b8, 0xffffff];

// ---------- hasard reproductible : le décor est le même à chaque visite ----------
let graine = 7;
const rnd = () => {
  graine = (graine + 0x6d2b79f5) | 0;
  let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const entre = (a, b) => a + rnd() * (b - a);
const h1 = (n) => { const s = Math.sin(n) * 43758.5453; return s - Math.floor(s); };
function bruit(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const h = (a, b) => h1(a * 127.1 + b * 311.7);
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
}
const lisse = THREE.MathUtils.smoothstep;
const angle = (i) => (-110 + (220 * i) / (T.grottes.length - 1)) * Math.PI / 180;

// ---------- rendu ----------
export const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("scene"), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
export const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x111b42, 34, 120);
export const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 500);
function taille() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener("resize", taille);
taille();

scene.add(new THREE.HemisphereLight(0xb9c8ff, 0x55629a, 1.5));
const lune = new THREE.DirectionalLight(0xd6e4ff, 2.4);
const DÉCALAGE = new THREE.Vector3(-20, 30, 18);
lune.castShadow = true;
lune.shadow.mapSize.set(2048, 2048);
Object.assign(lune.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 100 });
lune.shadow.bias = -0.0004;
lune.shadow.normalBias = 0.05;
scene.add(lune, lune.target);

// ---------- modèles ----------
const chargeur = new GLTFLoader();
const NOMS = ["altar", "arch", "arche", "banniere", "berg1", "berg2", "boat", "cairn", "crete", "cristaux", "eclats_a", "eclats_b", "falaise", "feu", "hoard", "memorial", "pavilion", "phare", "pic", "pointes", "prow", "sapin", "shelter", "ship", "sledge", "tent"];
const M = Object.fromEntries(await Promise.all(NOMS.map(async (n) => {
  const racine = (await chargeur.loadAsync(`decor/${n}.glb`)).scene;
  // shortcut: on ne garde que la couleur et le relief peints ; les reflets métalliques coûtent trop cher sur téléphone.
  racine.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshLambertMaterial({ map: o.material.map, normalMap: o.material.normalMap }); });
  const b = new THREE.Box3().setFromObject(racine), c = b.getCenter(new THREE.Vector3());
  racine.position.set(-c.x, -b.min.y, -c.z);            // centré, posé au sol
  const g = new THREE.Group();
  g.add(racine);
  g.userData.t = b.getSize(new THREE.Vector3());
  return [n, g];
})));
const solides = [];   // tout ce sur quoi une guirlande peut s'appuyer
// Pose une copie d'un modèle : « h » fixe sa hauteur, « l » sa plus grande largeur.
function poser(nom, { x = 0, y = 0, z = 0, h, l, r = 0, ombre = true, parent = scene, étire }) {
  const t = M[nom].userData.t, g = M[nom].clone();
  g.scale.setScalar(h ? h / t.y : l / Math.max(t.x, t.z));
  if (étire) { g.scale.x *= étire[0]; g.scale.z *= étire[1]; }
  g.position.set(x, y, z);
  g.rotation.y = r;
  g.traverse((o) => { if (o.isMesh) { o.castShadow = ombre; o.receiveShadow = true; } });
  parent.add(g);
  solides.push(g);
  return g;
}

// ---------- petits outils de dessin ----------
function toile(l, h, dessin) {
  const c = document.createElement("canvas");
  c.width = l; c.height = h;
  dessin(c.getContext("2d"));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// Un éclat d'étoile : cœur brûlant, halo doux, quatre longues aigrettes et quatre courtes. Rien n'a de bord net.
function éclatEtoile(t, aigrettes = 1) {
  return toile(t, t, (x) => {
    const c = t / 2, halo = (r, stops) => {
      const g = x.createRadialGradient(c, c, 0, c, c, r);
      stops.forEach(([p, a]) => g.addColorStop(p, "rgba(255,255,255," + a + ")"));
      x.fillStyle = g; x.fillRect(0, 0, t, t);
    };
    halo(c, [[0, 0.22], [0.25, 0.07], [1, 0]]);
    halo(c * 0.3, [[0, 1], [0.2, 0.85], [0.5, 0.25], [1, 0]]);
    for (let k = 0; k < 8; k++) {                 // une aigrette = un halo très aplati
      const longue = k % 2 === 0, l = c * (longue ? 0.98 : 0.42) * aigrettes;
      x.save(); x.translate(c, c); x.rotate(k * Math.PI / 4); x.scale(1, longue ? 0.016 : 0.022);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, l);
      g.addColorStop(0, "rgba(255,255,255," + (longue ? 0.95 : 0.5) + ")"); g.addColorStop(0.3, "rgba(255,255,255,0.35)"); g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, l, 0, 7); x.fill(); x.restore();
    }
  });
}
const texHalo = toile(128, 128, (x) => {
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
});
const texEtoile = éclatEtoile(128);
function halo(couleur, t, opacité = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo, color: couleur, opacity: opacité,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  s.scale.setScalar(t);
  return s;
}
function nappe(couleur, t, opacité) {          // une lueur posée à plat sur la neige
  const m = new THREE.Mesh(new THREE.PlaneGeometry(t, t), new THREE.MeshBasicMaterial({ map: texHalo, color: couleur, opacity: opacité,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

// ---------- ciel : nuit profonde, étoiles, Voie lactée, aurore en rideaux, lune, et « notre étoile » ----------
const ciel = new THREE.Group();
scene.add(ciel);
const DIR_LUNE = new THREE.Vector3(-105, 96, -250).normalize();
const matCiel = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: { value: 0 }, uLune: { value: DIR_LUNE } },
  vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
  fragmentShader: `
    varying vec3 vD; uniform float uT; uniform vec3 uLune;
    float h1(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float bruit(vec3 p){
      vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z);
    }
    // one layer of stars: a jittered point per cell, round and soft, each with its own brightness, tint and twinkle
    vec3 couche(vec3 d, float echelle, float rayon, float rare){
      vec3 p = d * echelle, c = floor(p), f = fract(p) - 0.5;
      float h = h1(c);
      if (h < rare) return vec3(0.);
      vec3 o = (vec3(h1(c + 1.3), h1(c + 2.7), h1(c + 4.1)) - 0.5) * 0.55;
      float lum = pow((h - rare) / (1. - rare), 2.2);
      float pt = smoothstep(rayon * (0.55 + 0.6 * lum), 0., length(f - o));
      float scint = 0.72 + 0.28 * sin(uT * (0.8 + h * 3.5) + h * 80.);
      vec3 teinte = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.88, 0.72), h1(c + 7.7));
      return teinte * pt * (0.25 + 1.6 * lum) * scint;
    }
    float rideau(float az, float t, float k){ return sin(az * k + t + sin(az * k * 2.3 + t * 1.3) * 0.8); }
    vec3 aurore(float az, float h, float t, float decal){
      float bas = 0.20 + decal + 0.05 * rideau(az, t * 0.10, 3.) + 0.018 * rideau(az, t * 0.17, 9.);
      float haut = h - bas;
      float corps = smoothstep(0.0, 0.012, haut) * exp(-haut * 9.);                       // sharp lower hem, long fade upward
      float rayons = 0.5 + 0.5 * sin(az * 74. + t * 0.5 + sin(az * 21. + t * 0.2) * 2.2);   // the vertical rays of the curtain
      rayons = mix(1., rayons, smoothstep(0.0, 0.10, haut));
      float plis = 0.25 + 0.75 * smoothstep(-0.3, 0.8, rideau(az, t * 0.07, 5.));   // folds, and gaps of open sky between curtains
      vec3 col = mix(vec3(0.10, 1.0, 0.52), vec3(0.62, 0.22, 0.85), smoothstep(0.02, 0.30, haut));
      return col * corps * (0.25 + 0.75 * rayons) * plis * smoothstep(2.3, 0.6, abs(az));
    }
    void main(){
      vec3 d = normalize(vD);
      float h = clamp(d.y, 0., 1.);
      vec3 col = mix(vec3(0.030, 0.050, 0.130), vec3(0.003, 0.005, 0.018), pow(h, 0.38));  // deep night, a little lighter at the horizon
      col += vec3(0.020, 0.045, 0.060) * pow(1. - h, 9.);                                  // airglow just above the ice
      float versLune = max(dot(d, uLune), 0.);
      col += vec3(0.16, 0.20, 0.30) * (pow(versLune, 60.) * 0.9 + pow(versLune, 7.) * 0.16);  // moonlight scattered in the air
      // the Milky Way: a hazy band, denser in stars
      float bande = exp(-pow(dot(d, normalize(vec3(0.55, 0.45, 0.70))) / 0.21, 2.));
      float nuage = bruit(d * 5.0) * 0.6 + bruit(d * 13.0) * 0.3 + bruit(d * 31.0) * 0.1;
      col += vec3(0.085, 0.095, 0.150) * bande * smoothstep(0.30, 0.85, nuage);
      col -= vec3(0.03) * bande * smoothstep(0.55, 0.75, bruit(d * 8.0 + 3.0));              // dark dust lanes
      float clair = smoothstep(0.02, 0.22, h) * (1. - 0.75 * pow(versLune, 14.));           // stars fade near the horizon and the moon
      vec3 et = couche(d, 42., 0.085, 0.88) * 1.8 + couche(d, 78., 0.15, 0.78) * 1.1 + couche(d, 135., 0.25, 0.60 - 0.25 * bande) * 0.6;
      col += et * clair;
      float az = atan(d.x, -d.z);
      vec3 au = aurore(az, h, uT, 0.) + aurore(az + 0.9, h, uT * 0.8 + 4., 0.07) * 0.5;
      col = col * (1. - 0.3 * min(1., dot(au, vec3(0.5)))) + au * 0.5;
      gl_FragColor = vec4(max(col, 0.), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
ciel.add(new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), matCiel));
// la lune : un disque éclairé de biais, ses mers, ses cratères, et sa lueur dans l'air
const disqueLune = new THREE.Sprite(new THREE.SpriteMaterial({ fog: false, depthWrite: false, transparent: true,
  map: toile(256, 256, (x) => {
    x.save(); x.beginPath(); x.arc(128, 128, 60, 0, 7); x.clip();
    const jour = x.createRadialGradient(104, 100, 6, 128, 128, 74);
    jour.addColorStop(0, "#fdfdf6"); jour.addColorStop(0.6, "#e3e6e2"); jour.addColorStop(1, "#9fa6b4");
    x.fillStyle = jour; x.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 16; k++) {               // les mers : de grandes taches sombres et floues
      const a = rnd() * 6.3, d = rnd() * 44, r = entre(8, 24), g = x.createRadialGradient(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 0, 128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r);
      g.addColorStop(0, "rgba(96,104,124,0.42)"); g.addColorStop(1, "rgba(96,104,124,0)");
      x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    }
    for (let k = 0; k < 26; k++) {               // les cratères : un point clair, un liseré sombre
      const a = rnd() * 6.3, d = rnd() * 54, r = entre(1.2, 4), cx = 128 + Math.cos(a) * d, cy = 128 + Math.sin(a) * d;
      x.fillStyle = "rgba(255,255,250,0.35)"; x.beginPath(); x.arc(cx - r * 0.2, cy - r * 0.2, r, 0, 7); x.fill();
      x.strokeStyle = "rgba(70,78,98,0.35)"; x.lineWidth = 0.8; x.beginPath(); x.arc(cx, cy, r, 0.4, 2.6); x.stroke();
    }
    const ombre = x.createLinearGradient(80, 70, 190, 190);   // le côté opposé au soleil s'assombrit
    ombre.addColorStop(0.45, "rgba(8,12,30,0)"); ombre.addColorStop(1, "rgba(8,12,30,0.62)");
    x.fillStyle = ombre; x.fillRect(0, 0, 256, 256);
    x.restore();
  }) }));
disqueLune.position.copy(DIR_LUNE).multiplyScalar(280);
disqueLune.scale.setScalar(62);
const lueurLune = halo(0xbcd0ff, 150, 0.5);
lueurLune.position.copy(disqueLune.position);
ciel.add(lueurLune, disqueLune);
const notreEtoile = new THREE.Sprite(new THREE.SpriteMaterial({ fog: false, depthWrite: false, transparent: true,
  blending: THREE.AdditiveBlending, color: 0xeaf2ff, map: éclatEtoile(512) }));
notreEtoile.position.set(0, 96, -260);   // juste au-dessus de la cime du grand sapin
ciel.add(notreEtoile);

// ---------- sol : la banquise du prologue de Valar, aplanie là où elle marche ----------
const PLAT = 21;                 // rayon de la clairière, plate ; au-delà, le vrai relief de la banquise
const CASE = 3, grille = new Map();
const tempsSol = { value: 0 };
export function hauteur(x, z) {  // hauteur de la banquise sous un point (0 dans la clairière)
  const i = Math.round(x / CASE), j = Math.round(z / CASE);
  for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = grille.get((i + a) + "," + (j + b));
    if (c) return c[0] / c[1];
  }
  return -2.5;                   // hors de la banquise : la mer
}
{
  const maille = (await chargeur.loadAsync("decor/sol.glb")).scene.getObjectByProperty("isMesh", true);
  maille.updateWorldMatrix(true, false);
  const g = maille.geometry.clone().applyMatrix4(maille.matrixWorld).rotateY(Math.PI / 2);   // la longueur dans l'axe du regard
  g.computeBoundingBox();
  const centre = g.boundingBox.getCenter(new THREE.Vector3());
  g.translate(-centre.x, 0, -centre.z);
  const P = g.attributes.position, C = g.attributes.color;
  let somme = 0, n = 0;
  for (let i = 0; i < P.count; i++) if (Math.hypot(P.getX(i), P.getZ(i)) < 10) { somme += P.getY(i); n++; }
  const h0 = n ? somme / n : 0;
  // Les couleurs du modèle sont le masque du prologue : rouge = glace fissurée, vert = lac gelé, bleu = cendre, le reste = neige.
  const masque = new Float32Array(P.count * 3), uv = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i);
    const y = (P.getY(i) - h0) * lisse(Math.hypot(x, z), PLAT, PLAT + 8);
    P.setY(i, y);
    const k = (x) => Math.round(x / CASE), clé = k(x) + "," + k(z), cellule = grille.get(clé) || [0, 0];
    cellule[0] += y; cellule[1]++; grille.set(clé, cellule);
    if (C) masque.set([C.getX(i), C.getY(i), C.getZ(i)], i * 3);
    uv.set([x / 3.5, z / 3.5], i * 2);
  }
  g.deleteAttribute("color");
  g.setAttribute("masque", new THREE.BufferAttribute(masque, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  // Le matériau du prologue : neige sculptée par le vent, glace fissurée, lac gelé et cendre, mêlés selon le masque,
  // avec le relief de la neige à deux échelles. L'étoile du centre y est sertie : de la glace vive dans la neige.
  const tex = new THREE.TextureLoader();
  const lire = async (nom, couleur) => {
    const t = await tex.loadAsync("decor/" + nom + ".jpg");
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (couleur) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const [tNeige, tGlace, tLac, tCendre, tRelief, tGlaceN, tReliefN] = await Promise.all([lire("sol_neige", true), lire("sol_glace", true),
    lire("sol_lac", true), lire("sol_cendre", true), lire("sol_relief"), lire("sol_glace_n"), lire("sol_relief_n")]);
  const matSol = new THREE.MeshLambertMaterial({ normalMap: tReliefN });
  matSol.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { tNeige: { value: tNeige }, tGlace: { value: tGlace }, tLac: { value: tLac }, tCendre: { value: tCendre },
      tRelief: { value: tRelief }, tGlaceN: { value: tGlaceN }, uT: tempsSol });
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 masque;\nvarying vec3 vMasque;\nvarying vec2 vSol;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMasque = masque;\nvSol = position.xz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform sampler2D tNeige, tGlace, tLac, tCendre, tRelief, tGlaceN;
        uniform float uT;
        varying vec3 vMasque;
        varying vec2 vSol;
        vec2 tourne(vec2 p) { return vec2(p.x * 0.829 - p.y * 0.559, p.x * 0.559 + p.y * 0.829); }
        // two samples at unrelated scale and angle, blended by a slow noise: the tile can no longer be read
        vec3 sansMotif(sampler2D t, vec2 u, float n) { return mix(texture2D(t, u).rgb, texture2D(t, tourne(u) * 0.43 + 0.31).rgb, n); }
        float etoile(vec2 p, float R) {          // signed distance to the 8-pointed star edge, positive inside
          p = abs(p); if (p.y > p.x) p = p.yx;
          vec2 A = vec2(R, 0.), V = 0.36 * R * vec2(0.9239, 0.3827), C = 0.68 * R * vec2(0.7071, 0.7071);
          bool bas = p.x * V.y - p.y * V.x > 0.;
          vec2 e = bas ? V - A : C - V, o = bas ? A : V;
          return (e.x * (p.y - o.y) - e.y * (p.x - o.x)) / length(e);
        }`)
      .replace("#include <map_fragment>", `
        vec2 uS = vSol * 0.24;
        float lent = smoothstep(0.30, 0.70, texture2D(tRelief, vSol * 0.013 + 0.2).b);      // slow noise, patches of ~15 m
        float macro = texture2D(tRelief, tourne(vSol) * 0.021 + 0.4).r;
        vec3 rel = mix(texture2D(tRelief, vSol * 0.11).rgb, texture2D(tRelief, tourne(vSol) * 0.047 + 0.5).rgb, lent);   // R height, G hollows, B waves
        vec3 mk = clamp(vMasque, 0., 1.);
        mk.r = smoothstep(0.30, 0.62, mk.r + (rel.r - 0.5) * 0.45);       // edges break along the snow waves
        mk.g = smoothstep(0.30, 0.62, mk.g + (rel.r - 0.5) * 0.45);
        float plaque = smoothstep(0.58, 0.72, texture2D(tRelief, tourne(vSol) * 0.034 + 0.6).b * 0.65 + rel.r * 0.35);
        mk.r = max(mk.r, plaque * 0.85 * (1. - mk.g)) * smoothstep(5.5, 10.5, length(vSol));                    // here and there the wind has swept the ice bare
        float dE = etoile(vSol, 3.7) + (rel.r - 0.5) * 0.12;
        float dans = smoothstep(-0.02, 0.10, dE);
        vec3 cNeige = sansMotif(tNeige, uS, lent) * mix(vec3(0.84, 0.90, 1.0), vec3(1.05, 1.03, 1.0), macro) * mix(0.90, 1.04, rel.g) * mix(0.96, 1.03, texture2D(tRelief, vSol * 0.55).g);
        vec3 cSol = mix(cNeige, sansMotif(tGlace, uS, 1. - lent) * mix(0.82, 1.08, macro), mk.r);
        cSol = mix(cSol, sansMotif(tLac, uS, lent), mk.g);
        cSol = mix(cSol, texture2D(tCendre, uS).rgb, mk.b);
        vec3 cEtoile = texture2D(tGlace, vSol * 0.33 + 0.37).rgb;         // the star: live ice set into the snow
        cSol = mix(cSol, cEtoile * vec3(0.92, 1.0, 1.08), dans);
        cSol = mix(cSol, vec3(1.0), smoothstep(0.30, 0.0, abs(dE + 0.14)) * 0.85 * (1. - dans));   // the snow lip around it
        cSol *= 1. - 0.38 * smoothstep(0.18, 0.0, dE) * dans;             // shadow under the lip
        diffuseColor.rgb *= cSol;
        float coeur = smoothstep(3.7, 0.0, length(vSol));
        vec3 lueurEtoile = cEtoile * vec3(0.55, 0.8, 1.0) * dans * (0.32 + 0.75 * coeur) * (0.85 + 0.15 * sin(uT * 0.8));
        float glace = max(max(mk.r, mk.g), dans);`)
      .replace("#include <normal_fragment_maps>", THREE.ShaderChunk.normal_fragment_maps.replace(
        "vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;", `
        vec3 nA = mix(texture2D(normalMap, vSol * 0.11).xyz, texture2D(normalMap, tourne(vSol) * 0.047 + 0.5).xyz, lent) * 2. - 1.;
        vec3 nB = texture2D(normalMap, vSol * 0.55).xyz * 2. - 1.;
        vec3 nG = texture2D(tGlaceN, uS).xyz * 2. - 1.;
        vec3 mapN = normalize(vec3(nA.xy * 0.9 + nB.xy * 0.35, 1.));
        mapN = normalize(mix(mapN, vec3(nG.xy * 1.2, 1.), glace));`))
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += lueurEtoile;");
  };
  const sol = new THREE.Mesh(g, matSol);
  sol.receiveShadow = true;
  // la mer noire sous la banquise, comme dans le prologue
  const mer = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshLambertMaterial({ color: 0x070d1e }));
  mer.rotation.x = -Math.PI / 2;
  mer.position.y = -3;
  scene.add(sol, mer);
  solides.push(sol);
}

// ---------- le centre : l'étoile dans la neige, la bannière, les 8 cristaux ----------
export const obstacles = [];
{
  const lueur = nappe(0x9fd0ff, 12, 0.16);
  lueur.position.y = 0.05;
  scene.add(lueur);
  poser("banniere", { x: -5.2, z: -1.6, h: 5.2, r: 0.5 });
  obstacles.push({ x: -5.2, z: -1.6, r: 0.9 });
}

// ---------- les grottes : la falaise de glace de Valar, sa lueur, ses lanternes ----------
function étiquette(texte) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, fog: false, depthWrite: false,
    map: toile(768, 128, (x) => {
      x.font = "52px Georgia"; x.textAlign = "center"; x.textBaseline = "middle";
      x.shadowColor = "#000"; x.shadowBlur = 14; x.fillStyle = "#f3f6ff";
      x.fillText("✦  " + texte + "  ✦", 384, 64);
    }) }));
  s.scale.set(7.8, 1.3, 1);
  return s;
}
const LARGEUR = 8.4, tA = M.arche.userData.t;
const TRAVERS = tA.x < tA.z;                       // le passage suit le petit côté du modèle : on le tourne vers le centre
const kA = LARGEUR / Math.max(tA.x, tA.z);
const hFalaise = tA.y * kA, zBouche = Math.min(tA.x, tA.z) * kA / 2;
// On lance des rayons à travers l'arche : là où ils passent entre deux parois, c'est l'ouverture.
const contour = (() => {
  M.arche.updateMatrixWorld(true);
  const rayon = new THREE.Raycaster(), N = 46, large = Math.max(tA.x, tA.z), lignes = [];
  const dir = TRAVERS ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
  for (let j = 0; j < N; j++) {
    const y = (j + 0.5) / N * tA.y, plein = [];
    for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) / N - 0.5) * large;
      rayon.set(TRAVERS ? new THREE.Vector3(-tA.x, y, u) : new THREE.Vector3(u, y, -tA.z), dir);
      plein.push(rayon.intersectObject(M.arche, true).length > 0);
    }
    let meilleur = null, début = -1;
    for (let i = plein.indexOf(true); i <= plein.lastIndexOf(true) && i >= 0; i++) {
      if (!plein[i] && début < 0) début = i;
      if (plein[i] && début >= 0) { if (!meilleur || i - début > meilleur[1] - meilleur[0]) meilleur = [début, i]; début = -1; }
    }
    if (meilleur && meilleur[1] - meilleur[0] > 2) lignes.push({ y: y * kA, a: ((meilleur[0] / N) - 0.5) * large * kA, b: ((meilleur[1] / N) - 0.5) * large * kA });
  }
  return lignes;
})();
const bord = [...contour.map((l) => [l.a, l.y]), ...contour.map((l) => [l.b, l.y]).reverse()];   // le tour de l'ouverture, de gauche à droite
const uMin = Math.min(...contour.map((l) => l.a)), uMax = Math.max(...contour.map((l) => l.b)), yMax = contour.at(-1).y;
const formeFond = (() => {        // le fond épouse l'ouverture, un peu plus large pour se glisser derrière la glace
  const m = 0.35, f = new THREE.Shape();
  f.moveTo(uMin - m, -0.3);
  contour.forEach((l) => f.lineTo(l.a - m, l.y + m * 0.6));
  [...contour].reverse().forEach((l) => f.lineTo(l.b + m, l.y + m * 0.6));
  f.lineTo(uMax + m, -0.3);
  const g = new THREE.ShapeGeometry(f), P = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) - uMin) / (uMax - uMin), P.getY(i) / yMax);
  return g;
})();
// ---------- ornements : ampoules, boules, étoiles, flocons, glaçons lumineux ----------
const pal = (...c) => c.map((x) => new THREE.Color(x));
const CHAUD = pal(0xffe2ad, 0xffd27a, 0xffffff), OR = pal(0xffc864, 0xffe2ad), FROID = pal(0xe6f2ff, 0xbfe0ff, 0xffffff);
const BOULES = pal(0xe0b24a, 0xdfe6f2, 0x8a1c30, 0x24356e), BOULES_OR = pal(0xe0b24a, 0xf3e3b0, 0xdfe6f2);
const texBoule = toile(64, 64, (x) => {          // une boule de Noël : reflet en haut à gauche, petite attache
  const d = x.createRadialGradient(24, 26, 2, 32, 36, 26);
  d.addColorStop(0, "#fff"); d.addColorStop(0.25, "#d8d8d8"); d.addColorStop(1, "#5a5a5a");
  x.fillStyle = d; x.beginPath(); x.arc(32, 36, 25, 0, 7); x.fill();
  x.fillStyle = "#cfcfcf"; x.fillRect(27, 4, 10, 9);
});
const texFlocon = toile(64, 64, (x) => {
  x.strokeStyle = "#fff"; x.lineWidth = 3; x.lineCap = "round"; x.shadowColor = "#fff"; x.shadowBlur = 6;
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3, c = Math.cos(a), n = Math.sin(a);
    x.beginPath(); x.moveTo(32, 32); x.lineTo(32 + c * 26, 32 + n * 26); x.stroke();
    for (const e of [-1, 1]) { x.beginPath(); x.moveTo(32 + c * 16, 32 + n * 16); x.lineTo(32 + Math.cos(a + e * 0.7) * 25, 32 + Math.sin(a + e * 0.7) * 25); x.stroke(); }
  }
});
const scintillent = [];
// Pose une série d'ornements identiques. « lueur » : ils brillent et scintillent ; sinon ce sont des objets pleins.
function ornements(pts, { tex = texHalo, taille = 0.6, couleurs = CHAUD, lueur = true, parent = scene, vitesse = 2.4, mini = 0.55, ph = rnd() * 6 } = {}) {
  if (!pts.length) return;
  const cols = [];
  for (let k = 0; k < pts.length / 3; k++) couleurs[k % couleurs.length].toArray(cols, k * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: tex, size: taille * 1.7, vertexColors: true, transparent: true, depthWrite: false,
    fog: false, blending: lueur ? THREE.AdditiveBlending : THREE.NormalBlending, alphaTest: lueur ? 0 : 0.4 }));
  p.frustumCulled = false;
  parent.add(p);
  if (lueur) scintillent.push({ p, v: vitesse, ph, mini });
}
// Deux séries entrelacées qui clignotent en alternance.
function alterné(pts, opts) {
  const a = [], b = [];
  for (let k = 0; k < pts.length; k += 3) (k / 3 % 2 ? b : a).push(pts[k], pts[k + 1], pts[k + 2]);
  ornements(a, { ...opts, ph: 0 }); ornements(b, { ...opts, ph: Math.PI });
}
const texSapin = toile(64, 64, (x) => {
  x.fillStyle = "#12301f"; x.fillRect(0, 0, 64, 64);
  for (let k = 0; k < 320; k++) {              // des aiguilles, claires et sombres
    x.strokeStyle = k % 3 ? "#256b40" : "#0a1d12";
    const a = rnd() * 64, b = rnd() * 64;
    x.beginPath(); x.moveTo(a, b); x.lineTo(a + entre(-5, 5), b + entre(3, 9)); x.stroke();
  }
});
texSapin.wrapS = texSapin.wrapT = THREE.RepeatWrapping;
const matSapin = new THREE.MeshLambertMaterial({ map: texSapin }), matGivre = new THREE.MeshLambertMaterial({ color: 0xf2f6ff });
// Les tracés sont des listes de points [x, y, z] ou [x, y, z, dx, dy, dz] (d = le côté où la guirlande dépasse de son support).
function adoucir(pts, passes = 2) {
  for (let p = 0; p < passes; p++) for (let k = 1; k < pts.length - 1; k++) pts[k] = pts[k].map((v, c) => (pts[k - 1][c] + v * 2 + pts[k + 1][c]) / 4);
  return pts;
}
function rééchantillonner(pts, pas, départ = 0) {
  const out = [];
  let reste = départ;
  for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k], b = pts[k + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    let p = reste;
    for (; p < d; p += pas) out.push(a.map((v, c) => v + (b[c] - v) * p / d));
    reste = p - d;
  }
  return out;
}
function aplatir(pts, hors = 0, tombe = 0) {   // en liste plate, décalée vers l'extérieur du support et vers le bas
  const out = [];
  for (const p of pts) out.push(p[0] + (p[3] || 0) * hors, p[1] + (p[4] || 0) * hors - tombe, p[2] + (p[5] || 0) * hors);
  return out;
}
function geoGuirlande(pts, rayon = 0.1) {
  const v = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), c = new THREE.CatmullRomCurve3(v);
  const vert = new THREE.TubeGeometry(c, v.length * 2, rayon, 6), uv = vert.attributes.uv, l = c.getLength();
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * l / 0.5);
  const neige = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v.map((p) => p.clone().setY(p.y + rayon * 0.72))), v.length * 2, rayon * 0.6, 5);
  return [vert, neige];
}
function poserGuirlande(geos, parent = scene) {
  const a = new THREE.Mesh(geos[0], matSapin), b = new THREE.Mesh(geos[1], matGivre);
  a.castShadow = true;
  parent.add(a, b);
}
function gouttes(pts, tous, lMin, lMax) {         // des brins verticaux qui tombent d'un fil : les glaçons lumineux
  const out = [];
  for (let k = 0; k < pts.length; k += 3 * tous) {
    const l = entre(lMin, lMax);
    for (let d = 0.22; d < l; d += 0.22) out.push(pts[k], pts[k + 1] - d, pts[k + 2]);
  }
  return out;
}
// Tirer un rayon sur l'arche (en mètres, dans le repère de la grotte) : où touche-t-il la glace ?
const viseur = new THREE.Raycaster();
const versModèle = (v) => TRAVERS ? new THREE.Vector3(-v[2], v[1], v[0]) : new THREE.Vector3(v[0], v[1], v[2]);
function toucherArche(o, d, portée = Infinity) {
  viseur.far = portée / kA;
  viseur.set(versModèle(o).divideScalar(kA), versModèle(d).normalize());
  const t = viseur.intersectObject(M.arche, true)[0];
  if (!t) return null;
  const p = t.point;
  return TRAVERS ? [p.z * kA, p.y * kA, -p.x * kA] : [p.x * kA, p.y * kA, p.z * kA];
}
const cx0 = (uMin + uMax) / 2, cy0 = yMax * 0.45;
const dehors = (x, y) => { const d = Math.hypot(x - cx0, y - cy0) || 1; return [(x - cx0) / d, (y - cy0) / d]; };
// l'épaisseur de la glace, mesurée à mi-hauteur : la guirlande tourne autour du cœur de l'arche
const flanc = toucherArche([-LARGEUR, yMax * 0.4, 0], [1, 0, 0]);
const DEMI = THREE.MathUtils.clamp(flanc ? (contour[Math.floor(contour.length * 0.4)].a - flanc[0]) / 2 : 0.6, 0.3, 1.1);
// 1. La guirlande enroulée : elle fait six tours autour de l'arche en restant plaquée sur la glace, dedans comme dehors.
const enroulé = (() => {
  const âme = rééchantillonner(adoucir(bord.map(([x, y]) => { const [nx, ny] = dehors(x, y); return [x + nx * DEMI, y + ny * DEMI, 0]; }), 3), 0.1);
  const out = [], TOURS = 6;
  for (let k = 1; k < âme.length - 1; k++) {
    const c = âme[k];
    if (c[1] < 0.3) continue;
    let tx = âme[k + 1][0] - âme[k - 1][0], ty = âme[k + 1][1] - âme[k - 1][1];
    const l = Math.hypot(tx, ty) || 1;
    let nx = ty / l, ny = -tx / l;
    if (nx * (c[0] - cx0) + ny * (c[1] - cy0) < 0) { nx = -nx; ny = -ny; }
    const φ = 2 * Math.PI * TOURS * k / âme.length, co = Math.cos(φ), si = Math.sin(φ);
    const d = [nx * co, ny * co, si], R = co < -0.2 ? Math.min(1.4, (uMax - uMin) / 2) : 3.2;
    const p = toucherArche([c[0] + d[0] * R, c[1] + d[1] * R, d[2] * R], [-d[0], -d[1], -d[2]], R);
    if (p) out.push([p[0] + d[0] * 0.07, p[1] + d[1] * 0.07, p[2] + d[2] * 0.07, ...d]);
  }
  return adoucir(out, 2);
})();
// 2. Le feston : sur la façade, il suit le tour de l'ouverture et retombe en courbes entre ses points d'attache.
const rive = adoucir(bord.map(([x, y]) => {
  const [nx, ny] = dehors(x, y);
  for (const e of [0.4, 0.6, 0.25, 0.85]) {
    const p = toucherArche([x + nx * e, y + ny * e, zBouche + 3], [0, 0, -1]);
    if (p && p[1] > 0.45) return [p[0], p[1], p[2] + 0.09, 0, 0, 1];
  }
  return null;
}).filter(Boolean), 3);
const ENTRE_ATTACHES = 1.5;
const feston = rééchantillonner(rive, 0.12).map((p, k, R) => {
  const q = R[Math.min(k + 1, R.length - 1)], r = R[Math.max(k - 1, 0)];
  const àPlat = Math.abs(q[0] - r[0]) / (Math.hypot(q[0] - r[0], q[1] - r[1]) || 1), creux = Math.abs(Math.sin(Math.PI * k * 0.12 / ENTRE_ATTACHES));
  return [p[0], p[1] - 0.36 * creux * àPlat, p[2] + 0.1 * creux, 0, 0, 1];
});
const attaches = rééchantillonner(rive, ENTRE_ATTACHES);
const geoEnroulé = enroulé.length > 8 ? geoGuirlande(enroulé, 0.1) : null, geoFeston = feston.length > 8 ? geoGuirlande(feston, 0.08) : null;
// Les ornements se nichent dans la guirlande : « hors » les fait dépasser un peu de la glace, « tombe » les suspend dessous.
function décorerArche(g, i) {
  const o = { parent: g }, sur = (tracé, pas, dép = 0, hors = 0.1, tombe = 0) => aplatir(rééchantillonner(tracé, pas, dép), hors, tombe);
  if (geoEnroulé) poserGuirlande(geoEnroulé, g);
  if (i % 4 === 0) {            // ampoules chaudes en alternance, étoiles dorées
    alterné(sur(enroulé, 0.3), { ...o, taille: 0.45 });
    ornements(sur(enroulé, 1.3, 0.6, 0.16, 0.06), { ...o, tex: texEtoile, taille: 0.5, couleurs: OR, vitesse: 1.6, mini: 0.75 });
  } else if (i % 4 === 1) {     // boules or, argent, bordeaux, bleu nuit, piquées de petites lumières
    ornements(sur(enroulé, 0.75, 0, 0.16, 0.08), { ...o, tex: texBoule, taille: 0.42, couleurs: BOULES, lueur: false });
    ornements(sur(enroulé, 0.75, 0.37), { ...o, taille: 0.32, couleurs: OR, vitesse: 3.2 });
  } else if (i % 4 === 2) {     // flocons blancs et ampoules dorées
    ornements(sur(enroulé, 1.1, 0, 0.18, 0.06), { ...o, tex: texFlocon, taille: 0.5, couleurs: FROID, vitesse: 1.4, mini: 0.7 });
    alterné(sur(enroulé, 0.28, 0.14), { ...o, taille: 0.36, couleurs: OR });
  } else {                      // boules claires et fil de lumière serré
    ornements(sur(enroulé, 0.9, 0, 0.16, 0.08), { ...o, tex: texBoule, taille: 0.4, couleurs: BOULES_OR, lueur: false });
    ornements(sur(enroulé, 0.2, 0.1), { ...o, taille: 0.22, couleurs: CHAUD, vitesse: 5, mini: 0.35 });
  }
  if (i % 2 && geoFeston) {     // une arche sur deux porte en plus le feston, épinglé d'étoiles, avec ses glaçons lumineux
    poserGuirlande(geoFeston, g);
    ornements(aplatir(attaches, 0.08), { ...o, tex: texEtoile, taille: 0.62, couleurs: OR, vitesse: 1.5, mini: 0.8 });
    ornements(gouttes(aplatir(rééchantillonner(feston, 0.45), 0.05), 1, 0.25, 0.85), { ...o, taille: 0.2, couleurs: FROID, vitesse: 4, mini: 0.3 });
    ornements(sur(feston, 0.35, 0.1, 0.09), { ...o, taille: 0.3, couleurs: CHAUD, vitesse: 2.6 });
  }
}
function cadeau(couleur, ruban, t) {
  const tex = toile(64, 64, (x) => {
    x.fillStyle = couleur; x.fillRect(0, 0, 64, 64);
    x.fillStyle = ruban; x.fillRect(26, 0, 12, 64); x.fillRect(0, 26, 64, 12);
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(t, t * 0.8, t), new THREE.MeshLambertMaterial({ map: tex }));
  m.castShadow = true;
  m.position.y = t * 0.4;
  return m;
}
export const grottes = T.grottes.map((def, i) => {
  const a = angle(i), couleur = LUEURS[i], ext = new THREE.Group(), g = new THREE.Group();
  ext.position.set(Math.sin(a) * RAYON, 0, -Math.cos(a) * RAYON);
  ext.lookAt(0, 0, 0);                            // l'entrée (+Z) regarde le centre
  ext.rotateY(entre(-0.12, 0.12));                // aucune n'est exactement de face
  // « g » est le corps de l'arche : chacune a sa taille, ses proportions et son sens (une sur deux est retournée)
  const T_ARCHE = [1, 1.13, 0.92, 1.07, 1.15, 0.94, 1.09, 1][i], H_ARCHE = [1, 0.93, 1.09, 0.98, 0.95, 1.1, 0.94, 1.05][i];
  g.scale.set(T_ARCHE * (i % 2 ? -1 : 1), T_ARCHE * H_ARCHE, T_ARCHE);
  ext.add(g);
  poser("arche", { l: LARGEUR, r: TRAVERS ? Math.PI / 2 : 0, parent: g });
  poser(["berg1", "pic", "berg2", "falaise", "pic", "berg1", "falaise", "berg2"][i], { x: entre(-1.6, 1.6), z: -zBouche - entre(3.8, 5.2), y: -0.5,
    h: hFalaise * entre(1.4, 2.1), r: rnd() * 6, parent: g, étire: [entre(0.8, 1.3), entre(0.8, 1.3)] });
  // le fond de la grotte : une lumière chaude à la couleur de la grotte, pas un trou noir
  const teinte = new THREE.Color(0xffb85c).lerp(new THREE.Color(couleur), 0.25), nuit = new THREE.Color(0x0d0a14);
  const chaud = new THREE.Mesh(formeFond, new THREE.MeshBasicMaterial({ fog: false, map: toile(128, 128, (x) => {
    const d = x.createRadialGradient(64, 104, 0, 64, 104, 100);
    d.addColorStop(0, "#" + teinte.clone().lerp(new THREE.Color(0xffffff), 0.3).getHexString()); d.addColorStop(0.3, "#" + teinte.clone().multiplyScalar(0.5).getHexString()); d.addColorStop(0.8, "#" + nuit.getHexString()); d.addColorStop(1, "#" + nuit.getHexString());
    x.fillStyle = d; x.fillRect(0, 0, 128, 128);
  }) }));
  g.add(chaud);
  décorerArche(g, i);
  // trois cadeaux au pied de l'arche
  const PAPIERS = [["#16224a", "#d9dfee"], ["#eef1f8", "#b9973f"], ["#5e1020", "#d8b25a"], ["#16224a", "#d8b25a"], ["#eef1f8", "#5e1020"], ["#233a2c", "#d8b25a"]];
  for (let k = 0, n = 1 + Math.floor(rnd() * 4); k < n; k++) {
    const [c1, c2] = PAPIERS[Math.floor(rnd() * PAPIERS.length)], côté = rnd() < 0.5 ? -1 : 1, b = cadeau(c1, c2, entre(0.45, 0.9));
    b.position.x = côté * ((uMax - uMin) / 2 + entre(0.7, 2.2));
    b.position.z = zBouche + entre(0.7, 2.1);
    b.rotation.y = rnd() * 3;
    g.add(b);
  }

  // la lueur de la grotte : au fond de la bouche et sur la neige devant
  const fond = halo(couleur, 5.5, 0.18);
  fond.position.set((uMin + uMax) / 2, yMax * 0.5, zBouche);
  const sol = nappe(couleur, 11, 0.5);
  sol.position.set(0, 0.06, zBouche + 1.6);
  g.add(fond, sol);

  for (const c of [-1, 1]) {
    const voisin = ["eclats_a", "pointes", "eclats_b", "cristaux", "cairn", "eclats_a", "pointes", "eclats_b", "cristaux"][(i * 3 + (c > 0 ? 4 : 0)) % 9];
    poser(voisin, { x: c * entre(4.3, 5.2), z: zBouche + entre(-0.6, 1), l: entre(1.6, 3), r: rnd() * 6, parent: g, étire: [entre(0.8, 1.25), entre(0.8, 1.25)] });
  }

  // l'étoile de la grotte, qui s'allume quand elle l'a visitée
  const étoile = new THREE.Sprite(new THREE.SpriteMaterial({ map: texEtoile, transparent: true, depthWrite: false, fog: false }));
  étoile.scale.setScalar(1.5);
  étoile.position.set(0, hFalaise * T_ARCHE * H_ARCHE + 1.1, (zBouche - 1) * T_ARCHE);
  const éclat = halo(couleur, 5, 0.9);
  éclat.position.copy(étoile.position);
  const nom = étiquette(def.nom);
  nom.position.set(0, hFalaise * T_ARCHE * H_ARCHE + 2.5, (zBouche - 1) * T_ARCHE);
  ext.add(éclat, étoile, nom);
  scene.add(ext);
  obstacles.push({ x: ext.position.x, z: ext.position.z, r: (zBouche + 1.2) * T_ARCHE });

  // son cristal, autour du centre
  const px = Math.sin(a) * 6, pz = -Math.cos(a) * 6;
  const gemme = poser("cristaux", { x: px, z: pz, y: -0.45, h: entre(1.5, 2.7), étire: [entre(0.75, 1.3) * (rnd() < 0.5 ? -1 : 1), entre(0.75, 1.3)], r: rnd() * 6 });
  const mat = new THREE.MeshLambertMaterial({ emissive: couleur });
  gemme.traverse((o) => { if (o.isMesh) { mat.map = mat.emissiveMap = o.material.map; o.material = mat; } });
  const aura = halo(couleur, 3.4, 0.7);
  aura.position.set(px, 1.2, pz);
  scene.add(aura);
  obstacles.push({ x: px, z: pz, r: 0.8 });
  return { def, i, pos: ext.position, groupe: g, étoile, éclat, mat, aura };
});

export function allumer(vues) {
  for (const g of grottes) {
    const vu = vues.has(g.i);
    g.étoile.material.opacity = vu ? 1 : 0.3;
    g.mat.emissiveIntensity = vu ? 0.75 : 0.06;
    g.éclat.visible = g.aura.visible = vu;
  }
}

// ---------- le paysage : tout le prologue de Valar, posé sur la banquise ----------
{
  const place = (nom, a, d, o) => {
    const x = Math.sin(a) * d, z = -Math.cos(a) * d;
    return poser(nom, { x, z, y: hauteur(x, z) - 0.3, r: Math.atan2(-x, -z) + (o.tourne || 0), ombre: false, étire: [entre(0.8, 1.3) * (rnd() < 0.5 ? -1 : 1), entre(0.8, 1.3)], ...o });
  };
  const milieu = (i) => (angle(i) + angle(i + 1)) / 2;
  // entre deux grottes, au pied : les petits objets du campement
  ["cairn", "hoard", "pointes", "sledge", "cristaux", "boat", "cairn"].forEach((n, i) => {
    const o = place(n, milieu(i), 15.2, { l: 2.6, ombre: true });
    obstacles.push({ x: o.position.x, z: o.position.z, r: 1.4 });
  });
  // derrière les grottes : le campement et ses monuments
  ["shelter", "tent", "altar", "falaise", "memorial", "pavilion", "arch"].forEach((n, i) => place(n, milieu(i), entre(30, 34), { h: entre(7, 9) }));
  // plus loin : l'épave, la proue, la baleine, et ce que la glace a pris
  [["ship", -1.15, 44, 12], ["prow", -0.55, 40, 13], ["pic", 0.3, 44, 22], ["pic", 1.75, 40, 20], ["crete", -0.2, 37, 5], ["crete", 0.9, 36, 5]]
    .forEach(([n, a, d, h]) => place(n, a, d, { h, tourne: entre(-0.6, 0.6) }));
  // la chaîne de glace à l'horizon
  const massifs = ["berg1", "berg2", "pic", "falaise", "berg2", "pic"];
  for (let i = 1; i < 16; i++) place(massifs[i % massifs.length],   // pas de massif plein nord : on doit voir notre étoile
    (i / 16) * Math.PI * 2 + entre(-0.15, 0.15), entre(56, 82), { h: entre(26, 46), tourne: rnd() * 6 });
  // deux phares de glace ferment l'arc des grottes
  for (const c of [-1, 1]) {
    const x = c * 17.5, z = 12.5;
    poser("phare", { x, z, h: 9.5, r: c * 2 });
    const feu = halo(0xffd9a0, 5, 0.9);
    feu.position.set(x, 8.6, z);
    scene.add(feu);
    obstacles.push({ x, z, r: 1.8 });
  }
}

// ---------- Noël : le grand sapin, ses petits frères, le feu de camp, les guirlandes ----------
// Une guirlande qui monte en spirale autour de ce qui se dresse là, en se posant sur sa surface.
const sonde = new THREE.Raycaster();
// « cibles » : on ne sonde que l objet concerné, sinon le chargement devient trop long.
const près = (x, z) => solides.filter((o) => o.parent === scene && Math.hypot(o.position.x - x, o.position.z - z) < 0.5);
function enroulerDebout(cibles, x, z, y0, y1, tours, R, x1 = x, z1 = z) {   // (x1, z1) : où est le sommet, si l objet penche
  const n = Math.round(tours * 44), rayons = [], dirs = [];
  sonde.far = R;
  for (let k = 0; k <= n; k++) {
    const f = k / n, φ = f * tours * Math.PI * 2, d = [Math.cos(φ), 0, Math.sin(φ)], y = y0 + (y1 - y0) * f;
    const ax = x + (x1 - x) * f, az = z + (z1 - z) * f;
    sonde.set(new THREE.Vector3(ax + d[0] * R, y, az + d[2] * R), new THREE.Vector3(-d[0], 0, -d[2]));
    const t = sonde.intersectObjects(cibles, true)[0];
    rayons.push(t ? R - t.distance : null);
    dirs.push([ax, y, az, d]);
  }
  // Un feuillage a des trous : on comble les rayons manquants, puis on lisse, pour que la guirlande suive la silhouette sans faire de barres.
  const connus = rayons.map((r, k) => r === null ? -1 : k).filter((k) => k >= 0);
  if (connus.length < 8) return [];
  const plein = rayons.map((r, k) => {
    if (r !== null) return r;
    const a = connus.filter((c) => c < k).pop(), b = connus.find((c) => c > k);
    return a === undefined ? rayons[b] : b === undefined ? rayons[a] : rayons[a] + (rayons[b] - rayons[a]) * (k - a) / (b - a);
  });
  const L = 7, lisse = plein.map((_, k) => { let s = 0, c = 0; for (let e = -L; e <= L; e++) if (plein[k + e] !== undefined) { s += plein[k + e]; c++; } return s / c; });
  return dirs.map(([ax, y, az, d], k) => [ax + d[0] * (lisse[k] + 0.08), y, az + d[2] * (lisse[k] + 0.08), ...d]);
}
// La hauteur de ce qui se trouve sous un point : le sol, ou l'objet posé dessus s'il n'est pas trop haut.
function auSol(x, z, maxi = 2.6) {
  sonde.far = Infinity;
  sonde.set(new THREE.Vector3(x, 40, z), new THREE.Vector3(0, -1, 0));
  for (const t of sonde.intersectObjects(solides, true)) if (t.point.y <= maxi) return t.point.y;
  return 0;
}
scene.updateMatrixWorld(true);
function sapinIlluminé(x, z, h, ampoules) {
  const y0 = hauteur(x, z) - 0.2, arbre = poser("sapin", { x, z, y: y0, h, r: rnd() * 6, étire: [entre(0.85, 1.2) * (rnd() < 0.5 ? -1 : 1), entre(0.85, 1.2)] }), pts = [], boules = [], étoiles = [], v = new THREE.Vector3();
  arbre.updateMatrixWorld(true);
  let cimeY = -1e9, cx = x, cz = z, rayonMax = 0;
  arbre.traverse((o) => {                    // les ampoules se posent sur de vrais points des branches
    if (!o.isMesh) return;
    const P = o.geometry.attributes.position, pas = Math.max(1, Math.floor(P.count / ampoules));
    for (let k = 0; k < P.count; k++) {
      v.fromBufferAttribute(P, k).applyMatrix4(o.matrixWorld);
      if (v.y > cimeY) { cimeY = v.y; cx = v.x; cz = v.z; }
      rayonMax = Math.max(rayonMax, Math.hypot(v.x - x, v.z - z));
      if (v.y < y0 + h * 0.22) continue;
      if (k % pas === 0) pts.push(v.x, v.y, v.z);
      else if (k % (pas * 3) === 1) boules.push(v.x, v.y - 0.12, v.z);
      else if (k % (pas * 9) === 2) étoiles.push(v.x, v.y, v.z);
    }
  });
  const grand = h > 9;
  const spirale = enroulerDebout([arbre], x, z, y0 + h * 0.2, cimeY - h * 0.06, grand ? 7 : 5, rayonMax * 1.25, cx, cz);
  if (spirale.length > 8) {
    poserGuirlande(geoGuirlande(spirale, grand ? 0.1 : 0.07));
    alterné(aplatir(rééchantillonner(spirale, 0.32), 0.1), { taille: grand ? 0.5 : 0.4 });
  } else alterné(pts, { taille: grand ? 0.75 : 0.55 });
  ornements(boules, { tex: texBoule, taille: grand ? 0.6 : 0.42, couleurs: BOULES, lueur: false });
  ornements(étoiles, { tex: texEtoile, taille: grand ? 0.7 : 0.5, couleurs: OR, vitesse: 1.6, mini: 0.7 });
  const cime = new THREE.Sprite(new THREE.SpriteMaterial({ map: texEtoile, color: 0xfff0c8, transparent: true, depthWrite: false, fog: false }));
  cime.scale.setScalar(h * 0.13);
  cime.position.set(cx, cimeY + h * 0.04, cz);
  const éclat = halo(0xffd9a0, h * 0.5, 0.8);
  éclat.position.copy(cime.position);
  scene.add(éclat, cime);
}
sapinIlluminé(0, -21.5, 12.5, 180);         // le grand sapin, entre les deux arches du milieu, sous notre étoile
[[-2.6, -18.6, 1.1, "#16224a", "#d9dfee"], [-1.2, -17.9, 0.8, "#eef1f8", "#b9973f"], [0.3, -18.3, 1, "#5e1020", "#d8b25a"], [1.7, -17.8, 0.75, "#16224a", "#d8b25a"],
  [2.9, -18.7, 1.05, "#eef1f8", "#5e1020"], [-0.5, -17.2, 0.6, "#5e1020", "#d9dfee"], [1, -17, 0.55, "#eef1f8", "#b9973f"]].forEach(([x, z, t, c1, c2]) => {
  const b = cadeau(c1, c2, t);
  b.position.x = x; b.position.z = z; b.rotation.y = rnd() * 3;
  scene.add(b);
});
[[-24, -12, 8], [24, -12, 8], [-27, 4, 7], [27, 4, 7], [-11.5, -27, 9], [11.5, -27, 9]].forEach(([x, z, h]) => sapinIlluminé(x, z, h, 60));
const pied = (g, côté) => g.groupe.localToWorld(new THREE.Vector3(côté * ((uMax - uMin) / 2 + DEMI * 2 + 0.3), 0, zBouche * 0.4));
for (let i = 0; i < grottes.length - 1; i++) {   // d'une arche à la suivante, la guirlande est couchée sur la neige et passe par-dessus ce qu'elle rencontre
  let A, B, court = 1e9;
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const p = pied(grottes[i], a), q = pied(grottes[i + 1], b), d = p.distanceTo(q);
    if (d < court) { court = d; A = p; B = q; }
  }
  const n = Math.ceil(court / 0.25), tracé = [];
  for (let k = 0; k <= n; k++) {
    const f = k / n, vers = 1 - 0.07 * Math.sin(Math.PI * f);            // une légère courbe vers le centre
    const x = (A.x + (B.x - A.x) * f) * vers, z = (A.z + (B.z - A.z) * f) * vers;
    tracé.push([x, auSol(x, z) + 0.1, z, 0, 1, 0]);
  }
  adoucir(tracé, 2);
  if (tracé.length < 6) continue;
  poserGuirlande(geoGuirlande(tracé, 0.11));
  const sur = (pas, dép, hors) => aplatir(rééchantillonner(tracé, pas, dép), hors);
  if (i % 3 === 0) alterné(sur(0.3, 0, 0.13), { taille: 0.42 });
  else if (i % 3 === 1) { ornements(sur(0.8, 0, 0.15), { tex: texBoule, taille: 0.42, couleurs: BOULES, lueur: false }); ornements(sur(0.8, 0.4, 0.13), { taille: 0.32, couleurs: OR, vitesse: 3 }); }
  else { ornements(sur(1.1, 0, 0.2), { tex: texEtoile, taille: 0.5, couleurs: OR, vitesse: 1.5, mini: 0.75 }); ornements(sur(0.22, 0.1, 0.13), { taille: 0.22, couleurs: CHAUD, vitesse: 5, mini: 0.35 }); }
}
for (const c of [-1, 1]) {                       // elle grimpe en spirale autour des deux phares
  const sp = enroulerDebout(près(c * 17.5, 12.5), c * 17.5, 12.5, 0.5, 7.6, 5, 4);
  if (sp.length < 8) continue;
  poserGuirlande(geoGuirlande(sp, 0.09));
  alterné(aplatir(rééchantillonner(sp, 0.3), 0.1), { taille: 0.42 });
  ornements(aplatir(rééchantillonner(sp, 1, 0.5), 0.15, 0.08), { tex: texBoule, taille: 0.4, couleurs: BOULES, lueur: false });
}
for (const g of grottes) {                       // et un fil de lumière fine s'enroule sur chaque cristal du centre
  const a = angle(g.i), sp = enroulerDebout(près(Math.sin(a) * 6, -Math.cos(a) * 6), Math.sin(a) * 6, -Math.cos(a) * 6, 0.25, 1.75, 3, 1.6);
  ornements(aplatir(rééchantillonner(sp, 0.1), 0.03), { taille: 0.16, couleurs: OR, vitesse: 3.5, mini: 0.4 });
}
// le feu de camp, près de lui : la seule vraie lumière chaude de la scène
poser("feu", { x: -0.5, z: 4.6, l: 1.7 });
obstacles.push({ x: -0.5, z: 4.6, r: 1.1 });
const flamme = halo(0xff7a1c, 1.9, 0.85);
flamme.position.set(-0.5, 0.8, 4.6);
const foyer = new THREE.PointLight(0xffa858, 16, 17, 1.8);
foyer.position.set(-0.5, 1.3, 4.6);
scene.add(flamme, foyer);

// Les outils à guirlandes servent aussi à la salle de Noël.
export { geoGuirlande, poserGuirlande };

// Une cible à viser : des pointes de glace, que le jeu fait éclater puis repousser.
export function cible(x, z) { return poser("pointes", { x, z, y: -0.15, l: 1.9, r: rnd() * 6 }); }

// ---------- flocons et lucioles ----------
function nuage(n, placerPoint, opts) {
  const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) placerPoint(p, i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: texHalo, transparent: true, depthWrite: false, ...opts }));
  pts.frustumCulled = false;
  scene.add(pts);
  return pts;
}
const neige = nuage(700, (p, i) => p.set([entre(-22, 22), entre(0, 16), entre(-22, 22)], i), { size: 0.2, opacity: 0.9 });
const lucioles = nuage(110, (p, i) => {
  const a = rnd() * 6.3, d = Math.sqrt(rnd()) * 24;
  p.set([Math.cos(a) * d, entre(0.4, 3.6), Math.sin(a) * d], i);
}, { size: 0.42, color: 0xffd9a0, blending: THREE.AdditiveBlending, fog: false });
const base = lucioles.geometry.attributes.position.array.slice();

// À appeler à chaque image : fait vivre le décor autour d'elle.
export function animer(t, dt, centre) {
  matCiel.uniforms.uT.value = t;
  tempsSol.value = t;
  ciel.position.set(camera.position.x, 0, camera.position.z);
  notreEtoile.scale.setScalar(118 + Math.sin(t * 1.3) * 7 + Math.sin(t * 7.1) * 2);   // elle scintille, elle ne bat pas
  lune.position.copy(centre).add(DÉCALAGE);
  lune.target.position.copy(centre);
  const n = neige.geometry.attributes.position;
  for (let i = 0; i < n.count; i++) {
    n.setY(i, n.getY(i) < 0 ? 16 : n.getY(i) - (1.2 + (i % 5) * 0.2) * dt);
    n.setX(i, n.getX(i) + Math.sin(t * 0.7 + i) * 0.25 * dt);
  }
  n.needsUpdate = true;
  neige.position.set(centre.x, 0, centre.z);
  const l = lucioles.geometry.attributes.position;
  for (let i = 0; i < l.count; i++) {
    l.setXYZ(i, base[i * 3] + Math.sin(t * 0.3 + i) * 0.8, base[i * 3 + 1] + Math.sin(t * 0.6 + i * 1.7) * 0.5, base[i * 3 + 2] + Math.cos(t * 0.25 + i) * 0.8);
  }
  l.needsUpdate = true;
  for (const e of scintillent) e.p.material.opacity = e.mini + (1 - e.mini) * (0.5 + 0.5 * Math.sin(t * e.v + e.ph));
  foyer.intensity = 15 + Math.sin(t * 11) * 2 + Math.sin(t * 23) * 1.5;      // le feu vacille
  flamme.scale.setScalar(1.9 + Math.sin(t * 9) * 0.2);
  for (const g of grottes) {
    g.étoile.material.rotation = Math.sin(t * 0.5 + g.i) * 0.15;
  }
}
