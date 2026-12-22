// La prise : pendant qu'on lui explique le vol, la toile se bombe, éclate, et le bras du Grinch mécanique en jaillit pour l'emporter dans sa forge.
// Le bras est le sien : on ne garde de son modèle que les triangles du bras gauche, et on le guide jusqu'à elle.
import * as THREE from "three";
import { GLTFLoader } from "./lib/loaders/GLTFLoader.js";
import { salle, TABLEAU, cacherToile } from "./salle.js";
import * as forge from "./forge.js";

const V = THREE.Vector3, Q = THREE.Quaternion, borne = (x) => Math.max(0, Math.min(1, x)), doux = (x) => { x = borne(x); return x * x * (3 - 2 * x); }, $ = (id) => document.getElementById(id);
const TAILLE = 3.9, MAIN = 0.74, PAUME = 1.14, FLANC = 0.39, DOIGT = 0.1, BRAS = /^(upperarm|forearm|hand|annulaire|auriculaire|index|majeur|pouce).*L$/, DOIGTS = ["index", "majeur", "annulaire", "auriculaire"];
const TROU = new V(0.25, 3.35, TABLEAU.z), PLACE = new V(1.0, 0, -10.95), HAUT = 0.98;      // où la toile crève, où elle se tient, la hauteur de sa taille
const BOSSE = 2.15, ÉCLATE = 3.25, SAISIT = 3.68, TIRE = 5.6, AVALÉE = 6.2, FIN = 6.85;     // les temps de la scène, en secondes
let groupe = null, os = {}, repos = null, toile = null, lambeaux = null, yeux = [], braises = null, lampe = null, s = null, prêt = null;

const nuance = (dessin) => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [k, v] of dessin) g.addColorStop(k, v); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

// ---------- la préparation : le bras, la toile qui se déforme, ses lambeaux, et les gestes enregistrés des deux personnages ----------
export function préparer(renderer, animElle, animLui) {
  return (prêt ||= (async () => {
    const L = new GLTFLoader();
    const [gE, gL] = await Promise.all([L.loadAsync("forge/gestes_elle.glb"), L.loadAsync("forge/gestes_lui.glb"), forge.préparer(renderer)]);
    animElle.apprendre(gE.animations); animLui.apprendre(gL.animations);
    const corps = forge.corps(); groupe = new THREE.Group(); groupe.visible = false; salle.add(groupe);
    corps.traverse((o) => { if (o.isBone) os[o.name] ??= o; });
    corps.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      const { skinIndex: I, skinWeight: P } = o.geometry.attributes, idx = o.geometry.index, dedans = o.skeleton.bones.map((b) => BRAS.test(b.name)), garde = new Uint8Array(I.count), tri = [];
      for (let k = 0; k < I.count; k++) { let p = 0; for (let q = 0; q < 4; q++) if (dedans[I.getComponent(k, q)]) p += P.getComponent(k, q); garde[k] = p > 0.5; }
      for (let k = 0; k < idx.count; k += 3) { const a = idx.getX(k), b = idx.getX(k + 1), c = idx.getX(k + 2); if (garde[a] && garde[b] && garde[c]) tri.push(a, b, c); }
      if (!tri.length) return;
      const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(o.geometry.attributes)) g.setAttribute(n, a); g.setIndex(tri);
      const m = new THREE.SkinnedMesh(g, o.material); m.bind(o.skeleton, o.bindMatrix); m.frustumCulled = false; m.castShadow = true; groupe.add(m);
    });
    // la toile : elle se bombe là où ses doigts poussent, puis se déchire en étoile sur la fournaise
    toile = new THREE.Mesh(new THREE.PlaneGeometry(TABLEAU.l, TABLEAU.h, 84, 126), new THREE.ShaderMaterial({
      uniforms: { image: { value: null }, doigts: { value: Array.from({ length: 6 }, () => new V()) }, trou: { value: new THREE.Vector2(TROU.x, TROU.y - TABLEAU.y) }, rayon: { value: 0 }, pousse: { value: 0 }, t: { value: 0 } },
      vertexShader: `uniform vec3 doigts[6]; uniform vec2 trou; uniform float rayon; varying vec2 vUv; varying vec2 vP; varying float vZ;
        float bord(float a){ return 1.0 + .28*sin(a*5.0+.7) + .2*sin(a*9.0+2.1) + .11*sin(a*17.0); }
        void main(){ vUv = uv; vec3 p = position; float z = 0.0;
          for(int k=0;k<6;k++){ vec2 d = p.xy - doigts[k].xy; float l = k==5 ? .55 : .15; z = max(z, doigts[k].z * exp(-dot(d,d)/(l*l))); }
          vec2 q = p.xy - trou; float r = length(q), R = rayon * bord(atan(q.y,q.x)); if (rayon > .01) z += .5 * exp(-pow((r-R)/.2, 2.0));
          p.z += z; vZ = z; vP = q; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform sampler2D image; uniform float pousse; uniform float rayon; uniform float t; varying vec2 vUv; varying vec2 vP; varying float vZ;
        float bord(float a){ return 1.0 + .28*sin(a*5.0+.7) + .2*sin(a*9.0+2.1) + .11*sin(a*17.0); }
        void main(){ vec3 c = texture2D(image, vUv).rgb; float pente = clamp(dFdy(vZ)/max(1e-4, length(dFdy(vP))), -1.6, 1.6); c *= mix(1.0, .34, pousse) * clamp(1.0 + pente*.9, .2, 2.6); c += vec3(1.0,.24,.03) * pousse * smoothstep(.12, 1.0, vZ) * 1.1;
          float r = length(vP), R = rayon * bord(atan(vP.y, vP.x)); 
          if (rayon > .01) { float b = r - R; float f = .75 + .25*sin(t*17.0 + r*9.0); vec3 fond = mix(vec3(.9,.16,.015)*f, vec3(.02,.003,.004), smoothstep(.0, .75, r/max(R,.01))); 
            c = mix(fond, c, smoothstep(-.012, .012, b)); c += vec3(1.6,.42,.05) * exp(-b*b/.0012); c *= mix(1.0, .35 + .65*smoothstep(.0,.4,b), step(0.0,b)); }
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    toile.position.set(0, TABLEAU.y, TABLEAU.z + 0.02); groupe.add(toile);
    // les lambeaux de toile peinte, soufflés vers la salle
    const n = 90, g = new THREE.BufferGeometry(), p = new Float32Array(n * 9), uv = new Float32Array(n * 6); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    lambeaux = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false })); lambeaux.frustumCulled = false; lambeaux.userData.L = Array.from({ length: n }, () => ({ p: new V(), v: new V(), a: new THREE.Euler(), w: new V(), f: [0, 1, 2].map((k) => { const a = k * 2.1 + Math.random(), r = 0.06 + Math.random() * 0.17; return new V(Math.cos(a) * r, Math.sin(a) * r, 0); }) })); groupe.add(lambeaux);
    const feu = nuance([[0, "rgba(255,236,170,1)"], [0.3, "rgba(255,140,30,.95)"], [1, "rgba(255,50,0,0)"]]);
    for (const u of [0.4835, 0.5225]) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: feu, transparent: true, depthWrite: false, toneMapped: false })); m.position.set((u - 0.5) * TABLEAU.l, TABLEAU.y + (0.5 - 0.3165) * TABLEAU.h, TABLEAU.z + 0.12); groupe.add(m); yeux.push(m); }
    const gb = new THREE.BufferGeometry(); gb.setAttribute("position", new THREE.BufferAttribute(new Float32Array(160 * 3).fill(-99), 3));
    braises = new THREE.Points(gb, new THREE.PointsMaterial({ map: feu, size: 0.13, transparent: true, depthWrite: false, toneMapped: false })); braises.frustumCulled = false; braises.userData.L = Array.from({ length: 160 }, () => ({ v: new V(), t: 0 })); groupe.add(braises);
    lampe = new THREE.PointLight(0xff5a18, 0, 14, 1.4); lampe.position.copy(TROU).setZ(TABLEAU.z + 1.2);
  })().catch((e) => { prêt = null; throw e; }));
}

// ---------- le bras ----------
const a_ = new V(), b_ = new V(), c_ = new V(), q_ = new Q(), qp = new Q();
const où = (o, v = new V()) => v.setFromMatrixPosition(o.matrixWorld);
function pivoter(o, dq) { o.parent.getWorldQuaternion(qp); o.getWorldQuaternion(q_).premultiply(dq); o.quaternion.copy(qp.invert().multiply(q_)); o.updateMatrixWorld(true); }
const viser = (o, bout, vers) => pivoter(o, new Q().setFromUnitVectors(où(bout, a_).sub(où(o, b_)).normalize(), c_.copy(vers).normalize()));
// épaule et poignet donnés : le coude se place, la main se tourne (doigts vers « f », paume vers « n »), les doigts se ferment de 0 à 1
const LONG = (0.5395 + 0.4072) * TAILLE;
function épauleDe(poignet) {
  const d = poignet.clone().sub(b_.copy(TROU).setZ(TROU.z - 1.6)); d.z = Math.max(d.z, 0.6); d.normalize();
  return poignet.clone().addScaledVector(d, -Math.max(LONG * 0.965, (poignet.z - (TABLEAU.z - 0.35)) / d.z));      // l’épaule ne sort jamais de la toile
}
function guider(poignet, f, n, ferme, écarte, corpsElle) {
  const épaule = épauleDe(poignet);
  const corps = forge.corps(), U = os.upperarmL, F = os.forearmL, H = os.handL;
  for (const [o, r] of repos) { o.quaternion.copy(r.q); o.position.copy(r.p); } H.scale.setScalar(MAIN);
  corps.rotation.set(0, 0, 0); corps.scale.setScalar(TAILLE); corps.position.set(0, 0, 0); corps.updateMatrixWorld(true);
  corps.position.copy(épaule).sub(où(U)); corps.updateMatrixWorld(true);
  let l1 = où(U).distanceTo(où(F)), l2 = où(F).distanceTo(où(H)); const d = new V().subVectors(poignet, épaule), D = d.length(), k = Math.max(1, D / ((l1 + l2) * 0.985));
  if (k > 1) { F.position.multiplyScalar(k); H.position.multiplyScalar(k); l1 *= k; l2 *= k; corps.updateMatrixWorld(true); }      // une machine : ses vérins s'allongent
  d.normalize(); const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), haut = new V(-0.35, 1, 0).addScaledVector(d, -d.dot(new V(-0.35, 1, 0))).normalize();
  const coude = épaule.clone().addScaledVector(d, x).addScaledVector(haut, h);
  viser(U, F, coude.clone().sub(épaule)); viser(F, H, poignet.clone().sub(coude));
  // la main : on aligne ses doigts, puis sa paume
  viser(H, os.majeur_01L, f); const lat = où(os.index_01L, new V()).sub(où(os.auriculaire_01L)), u = new V().crossVectors(n, f).normalize();      // u : du petit doigt vers l'index
  lat.addScaledVector(f, -lat.dot(f)).normalize(); const angle = Math.atan2(new V().crossVectors(lat, u).dot(f), lat.dot(u)); pivoter(H, new Q().setFromAxisAngle(f, angle));
  // chaque doigt se ferme jusqu’à la toucher : on essaie des fermetures croissantes, et on garde la dernière qui ne la traverse pas
  [...DOIGTS, "pouce"].forEach((nom, i) => {
    const o = [1, 2, 3].map((q) => os[`${nom}_0${q}L`]), p0 = où(o[0], new V()), l = [où(o[0]).distanceTo(où(o[1], c_)), où(o[1]).distanceTo(où(o[2], c_))]; l.push(l[1] * 1.8);
    const dirs = (x, y, z) => i < 4 ? [x, y, z].map((_, q, L) => { const a = -0.35 + L[0] * 1.35 + (q > 0 ? 0.4 + L[1] * 1.0 : 0) + (q > 1 ? 0.35 + L[2] * 0.9 : 0); return new V().addScaledVector(f, Math.cos(a)).addScaledVector(n, Math.sin(a)).addScaledVector(u, (1.5 - i) * 0.17 * écarte).normalize(); })
      : [[0.8 - x * 0.15, 0.2 + x * 0.55, 0.75 - x * 0.85], [0.8 - y * 0.5, 0.2 + y * 0.9, 0.45 - y * 0.6], [0.7 - z * 0.1, 0.2 + z * 0.9, 0.3 - z * 0.45]].map(([q, w, e]) => new V().addScaledVector(f, q).addScaledVector(n, w).addScaledVector(u, e).normalize());
    const touche = (D, de) => { const p = p0.clone(), q = new V(); for (let k = 0; k < 3; k++) { q.copy(p).addScaledVector(D[k], l[k]); if (k >= de) for (const c of corpsElle) if (entre(p, q, c.a, c.b) < c.r + DOIGT * (k === 2 ? 0.75 : 1)) return true; p.copy(q); } return false; };
    const c = [0, 0, 0]; for (let k = 0; k < 3; k++) for (let e = 1; e <= 12; e++) { const v = c[k], w = ferme * e / 12; for (let m = k; m < 3; m++) c[m] = w; if (touche(dirs(...c), k)) { for (let m = k; m < 3; m++) c[m] = v; break; } }
    const m = serré[i]; for (let k = 0; k < 3; k++) m[k] += (c[k] - m[k]) * (c[k] < m[k] ? 1 : 0.45);      // il lâche aussitôt qu’elle bouge contre lui, il resserre en douceur
    const D = dirs(...m); viser(o[0], o[1], D[0]); viser(o[1], o[2], D[1]); pivoter(o[2], new Q().setFromUnitVectors(D[1], D[2]));
  });
}
const serré = [0, 1, 2, 3, 4].map(() => [0, 0, 0]);
// la plus courte distance entre deux segments
const e1 = new V(), e2 = new V(), e3 = new V();
function entre(p1, q1, p2, q2) {
  e1.subVectors(q1, p1); e2.subVectors(q2, p2); e3.subVectors(p1, p2); const a = e1.dot(e1), e = e2.dot(e2), f = e2.dot(e3), c = e1.dot(e3), b = e1.dot(e2), D = a * e - b * b;
  let s = D > 1e-9 ? borne((b * f - c * e) / D) : 0, t = (b * s + f) / e; if (t < 0) { t = 0; s = borne(-c / a); } else if (t > 1) { t = 1; s = borne((b - c) / a); }
  return e3.addScaledVector(e1, s).addScaledVector(e2, -t).length();
}
// son corps à elle, en quelques capsules posées sur ses os
const MEMBRES = [["Hips", "UpperChest", 0.135], ["Neck", "Head", 0.1], ["Head", null, 0.12], ["ThighL", "ShinL", 0.085], ["ThighR", "ShinR", 0.085], ["ShinL", "FootL", 0.055], ["ShinR", "FootR", 0.055], ["UpperArmL", "ForearmL", 0.045], ["UpperArmR", "ForearmR", 0.045], ["ForearmL", "HandL", 0.04], ["ForearmR", "HandR", 0.04]];
let siens = null;
function capsules(elle) {
  if (!siens) { siens = {}; elle.traverse((o) => { if (o.isBone) siens[o.name] ??= o; }); }
  elle.updateMatrixWorld(true); return MEMBRES.map(([a, b, r]) => { const p = où(siens[a], new V()); return { a: p, b: b ? où(siens[b], new V()) : p.clone().add(new V(0, 0.14, 0)), r }; });
}

// ---------- la scène ----------
export const enCours = () => !!s;
export function lancer({ elle, lui, animElle, animLui, son, image, prête, panne, saisie, fin }) {
  s = { elle, lui, animElle, animLui, son, image, saisie, fin, t: 0, attend: 0, prête: false, faits: new Set(), secousse: 0, W: new V(), coupe: 0 };
  prête.then(() => { if (s) commencer(); }, panne);
}
function commencer() {
  if (!repos) { forge.pause(); repos = [...Object.values(os)].filter((o) => BRAS.test(o.name)).map((o) => [o, { q: o.quaternion.clone(), p: o.position.clone() }]); }
  s.prête = true; s.t = 0; for (const m of serré) m.fill(0); toile.material.uniforms.image.value = s.image; toile.material.uniforms.rayon.value = 0; lambeaux.material.map = s.image; lambeaux.visible = false; groupe.visible = true; cacherToile(true); salle.add(lampe); lampe.intensity = 0;
  s.elle.position.copy(PLACE); s.elle.rotation.set(0, Math.PI + 0.22, 0); s.lui.position.set(2.1, 0, -7.6); s.lui.rotation.y = Math.PI + 0.1; s.W.copy(PLACE).setY(HAUT); jouer("tension", 0.85);
}
export const abandonner = () => { s = null; };
const jouer = (n, v, vite) => { if (s.son) forge.jingle(n, v, vite); };
const fois = (nom, f) => { if (!s.faits.has(nom)) { s.faits.add(nom); f(); } };
function éclater() {
  lambeaux.visible = true; const U = lambeaux.geometry.attributes.uv;
  lambeaux.userData.L.forEach((l, k) => {
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 1.1; l.p.set(TROU.x + Math.cos(a) * r, TROU.y + Math.sin(a) * r, TABLEAU.z + 0.15); l.v.set(Math.cos(a) * r * 3.4 + (Math.random() - 0.5) * 2, Math.sin(a) * r * 3 + 1.2 + Math.random() * 2, 2.5 + Math.random() * 7); l.w.set(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 10 - 5);
    l.f.forEach((c, q) => U.setXY(k * 3 + q, (l.p.x + c.x) / TABLEAU.l + 0.5, (l.p.y + c.y - TABLEAU.y) / TABLEAU.h + 0.5));
  }); U.needsUpdate = true;
}
function étincelles(p, n, force) { let k = 0; const P = braises.geometry.attributes.position; for (const [i, b] of braises.userData.L.entries()) { if (b.t > 0) continue; P.setXYZ(i, p.x, p.y, p.z); b.v.set((Math.random() - 0.5) * force, Math.random() * force * 0.7, (Math.random() - 0.3) * force); b.t = 0.5 + Math.random() * 0.8; if (++k >= n) break; } }

const plan = (camera, x, y, z, vx, vy, vz) => { camera.position.set(x, y, z); a_.set(vx, vy, vz); };
// Rend « vrai » tant que la scène tient la caméra.
export function animer(dtRéel, camera) {
  if (!s) return false;
  const ralenti = s.prête && s.t > SAISIT && s.t < SAISIT + 0.16 ? 0.28 : 1, dt = dtRéel * ralenti;
  if (!s.prête) { s.attend += dtRéel; s.animElle.jouer("repos"); s.animLui.jouer("parle"); s.animElle.vivre(dtRéel, false); s.animLui.vivre(dtRéel, false); return true; }
  s.t += dt; const t = s.t, U = toile.material.uniforms, { elle, W } = s; U.t.value = t; s.secousse = Math.max(0, s.secousse - dtRéel * 1.7);
  // les lumières qui faiblissent, ses yeux qui s'allument
  const ombre = t < ÉCLATE ? doux(t / 1.4) * 0.42 + (Math.random() < 0.16 + t * 0.07 ? Math.random() * 0.4 : 0) : 0.36; $("nuit").style.opacity = ombre;
  for (const y of yeux) { const k = doux((t - 0.5) / 1.6); y.material.opacity = k; y.scale.setScalar(0.03 + k * 0.3 + Math.random() * k * 0.07); }
  // elle, prise par la taille
  const main = new V(), f = new V(-0.1, -0.35, 1).normalize(), n = new V(-1, -0.02, -0.1); let ferme = 0, écarte = 1, penche = 0;
  const PRISE = PLACE.clone().setY(HAUT), LEVÉE = new V(0.75, 2.3, -11.3);
  if (t < SAISIT + 0.12) W.copy(PRISE);
  else if (t < TIRE) { const k = doux((t - SAISIT - 0.2) / 0.65), tr = k * (1 - doux((t - TIRE + 0.25) / 0.25)); W.lerpVectors(PRISE, LEVÉE, k); W.x += Math.sin(t * 13) * 0.10 * tr; W.y += Math.sin(t * 17 + 1) * 0.06 * tr; W.z += 0.35 * doux((t - TIRE + 0.4) / 0.4); penche = -0.12 * k + Math.sin(t * 13) * 0.05 * tr; }
  else { const k = borne((t - TIRE) / (AVALÉE - TIRE)), e = k * k * (1.6 - 0.6 * k); W.lerpVectors(LEVÉE.clone().setZ(LEVÉE.z + 0.35), new V(TROU.x, TROU.y + 0.1, TABLEAU.z - 2.6), e); penche = -0.12 - 1.0 * doux(k * 1.6); }
  n.addScaledVector(f, -n.dot(f)).normalize();
  // le poignet : la paume se pose sur sa taille, les doigts en font le tour
  const poignetSur = (c) => c.clone().addScaledVector(f, -PAUME).addScaledVector(n, -FLANC).setY(c.y + 0.4 + 0.1), DERRIÈRE = new V(TROU.x, TROU.y + 0.5, TABLEAU.z - (t < ÉCLATE ? 9 : 2.9));
  if (t < ÉCLATE) { const k = doux((t - BOSSE) / 0.5); main.copy(DERRIÈRE); main.z += k * 0.2; écarte = 1.3; }
  else if (t < SAISIT) { const k = (t - ÉCLATE) / (SAISIT - ÉCLATE), e = k < 0.5 ? 0.72 * (1 - (1 - k * 2) ** 2.4) : 0.72 + 0.28 * ((k - 0.5) * 2) ** 1.8;      // il jaillit, reste suspendu un instant au-dessus d’elle, et fond
     main.lerpVectors(DERRIÈRE, poignetSur(PRISE), e); main.y += Math.sin(k * 3.14) * 0.35; main.addScaledVector(n, -Math.sin(k * 3.14) * 0.5); écarte = 1.5; }
  else { main.copy(poignetSur(W)); ferme = doux((t - SAISIT + 0.03) / 0.13); écarte = 1 - ferme * 0.7; }
  // ses doigts poussent la toile avant qu'elle ne cède
  const bosse = t < BOSSE ? 0 : t < ÉCLATE ? doux((t - BOSSE) / 0.75) * (0.86 + 0.14 * Math.sin(t * 21)) : Math.max(0, 1 - (t - ÉCLATE) * 14), D = U.doigts.value;
  [[-0.42, 0.42], [-0.12, 0.6], [0.18, 0.55], [0.44, 0.34], [-0.5, -0.12], [0, 0]].forEach(([x, y], k) => D[k].set(TROU.x + x * (0.8 + bosse * 0.2), TROU.y - TABLEAU.y + y, bosse * (k === 5 ? 0.6 : 1)));
  U.pousse.value = t < ÉCLATE ? bosse : 0;
  U.rayon.value = t < ÉCLATE ? 0 : 0.98 * (1 - (1 - borne((t - ÉCLATE) / 0.16)) ** 3) + 0.22 * doux((t - TIRE) / 0.35);
  lampe.intensity = t < ÉCLATE ? bosse * 6 : 42 + Math.sin(t * 31) * 9;

  // les moments
  if (t > BOSSE) fois("bosse", () => { jouer("engrenage", 0.7, 0.7); s.secousse = 0.3; });
  if (t > ÉCLATE) fois("éclate", () => { éclater(); étincelles(TROU, 90, 8); jouer("dechire", 1); s.secousse = 1; s.saisie(); s.animElle.forcer("sprint", { vite: 1.1, fondu: 0.12 }); s.animLui.forcer("recule", { vite: 1.5, une: true, fondu: 0.06, départ: 0.12 }); navigator.vibrate?.(60); });
  if (t > SAISIT) fois("saisit", () => { s.animElle.forcer("choc", { une: true, fondu: 0.05, départ: 0.22, vite: 1.1 }); jouer("impact", 0.9); étincelles(W, 24, 4); s.secousse = 0.9; navigator.vibrate?.([80, 40, 80]); });
  if (t > SAISIT + 0.45) fois("débat", () => s.animElle.forcer("debat", { vite: 2.7, fondu: 0.25 }));
  if (t > SAISIT + 0.7) fois("rugit", () => { jouer("rugit", 0.8, 0.9); s.secousse = 0.45; });
  if (t > TIRE) fois("tire", () => { s.animElle.forcer("emporte", { vite: 1.4, fondu: 0.16 }); jouer("lance", 1, 0.7); jouer("boum", 0.8); s.secousse = 0.8; });
  if (t > AVALÉE - 0.12) fois("avalée", () => { étincelles(TROU, 110, 9); jouer("chute", 0.55); s.secousse = 0.7; });
  if (t > AVALÉE + 0.12) fois("noir", () => { $("voile").className = "plein noir vif"; });
  s.animElle.vivre(dt, t > ÉCLATE ? -0.85 : 0); s.animLui.vivre(dt, false);      // le sourire à l'envers : elle a peur
  elle.rotation.x = 0; if (t > ÉCLATE) elle.rotation.y = (Math.PI + 0.22) * (1 - doux((t - ÉCLATE - 0.03) / 0.36));      // elle fait volte-face pour fuir
  if (t > SAISIT) { elle.rotation.order = "YXZ"; elle.rotation.x = penche; elle.position.set(0, -HAUT, 0).applyEuler(elle.rotation).add(W); }

  guider(main, f, n, ferme, écarte, t > ÉCLATE ? capsules(elle) : []);

  // les lambeaux et les étincelles
  if (lambeaux.visible) { const P = lambeaux.geometry.attributes.position; lambeaux.userData.L.forEach((l, k) => { l.v.y -= 6.5 * dt; l.v.multiplyScalar(1 - dt * 1.1); l.p.addScaledVector(l.v, dt); if (l.p.y < 0.05) { l.p.y = 0.05; l.v.set(0, 0, 0); l.w.set(0, 0, 0); } l.a.x += l.w.x * dt; l.a.y += l.w.y * dt; l.a.z += l.w.z * dt; l.f.forEach((c, q) => { b_.copy(c).applyEuler(l.a).add(l.p); P.setXYZ(k * 3 + q, b_.x, b_.y, b_.z); }); }); P.needsUpdate = true; }
  { const P = braises.geometry.attributes.position; braises.userData.L.forEach((b, k) => { if (b.t <= 0) return; b.t -= dt; b.v.y -= 5 * dt; if (b.t <= 0) return P.setXYZ(k, 0, -99, 0); P.setXYZ(k, P.getX(k) + b.v.x * dt, P.getY(k) + b.v.y * dt, P.getZ(k) + b.v.z * dt); }); P.needsUpdate = true; }

  // les plans
  if (t < BOSSE) { const k = doux(t / BOSSE); plan(camera, 1.75 - k * 0.15, 1.55 + k * 0.1, -4.4 - k * 1.0, 1.0, 2.5 + k * 0.35, -13); }             // par-dessus leurs épaules : la salle s'assombrit
  else if (t < ÉCLATE - 0.04) { const k = doux((t - BOSSE) / (ÉCLATE - BOSSE)); plan(camera, -1.25 + k * 0.35, 3.0, -10.9 - k * 0.8, 0.35, 4.0 - k * 0.2, TABLEAU.z); }     // la toile se bombe
  else if (t < SAISIT + 0.05) { const k = borne((t - ÉCLATE) / 0.3); plan(camera, 1.25 + k * 0.05, 1.05, -7.2 + k * 0.3, 0.8, 2.1, -12.6); }           // il jaillit droit sur nous
  else if (t < TIRE - 0.25) { const k = doux((t - SAISIT) / 1.5); plan(camera, W.x + 0.35 - k * 0.45, W.y + 0.05 + k * 0.1, W.z + 2.75 - k * 0.45, W.x + 0.12, W.y + 0.22, W.z); }      // son visage, sa taille prise
  else if (t < AVALÉE) { const k = doux((t - TIRE + 0.25) / 0.85); plan(camera, 1.55 - k * 0.2, 1.35, -6.4 - k * 1.7, 0.7, 2.6 + k * 0.7, -13); }               // arrachée vers la toile
  else { const k = borne((t - AVALÉE) / 0.45); plan(camera, 1.35 - k * k * 0.85, 1.35 + k * k * 2.2, -8.1 - k * k * 6.5, TROU.x, TROU.y, TABLEAU.z - 1); }                                    // on tombe à sa suite
  const q = s.secousse * s.secousse * 0.22; camera.position.x += (Math.random() - 0.5) * q; camera.position.y += (Math.random() - 0.5) * q; camera.lookAt(a_);
  if (t > FIN) terminer();
  return true;
}
function terminer() {
  const { fin, elle, lui } = s; for (const [o, r] of repos) { o.quaternion.copy(r.q); o.position.copy(r.p); }
  os.handL.scale.setScalar(1); const corps = forge.corps(); corps.scale.setScalar(1); groupe.visible = false; cacherToile(false); salle.remove(lampe); $("nuit").style.opacity = 0; elle.rotation.set(0, Math.PI, 0); elle.rotation.order = "XYZ"; s.animElle.libérer(); s.animLui.libérer(); s = null; fin();
}
export const essai = { s: () => s, bras: () => groupe };      // pour les essais automatiques
