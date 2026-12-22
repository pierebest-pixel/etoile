// Le duel de Pimprelin : sur le toit du temple, un carré magique à remplir avant lui. Il a une minute, puis deux, puis trois… à chaque défaite.
// Quand il perd, il refuse de rendre le cadeau : la suite est une scène, le joueur la regarde.
import * as THREE from "three";
import { GLTFLoader } from "./lib/loaders/GLTFLoader.js";
import { DRACOLoader } from "./lib/loaders/DRACOLoader.js";
import { audio, salle, TABLEAU } from "./salle.js";

export const monde = new THREE.Scene();
const T = window.TEXTES.salle4, D = "toit/", V = THREE.Vector3, π = Math.PI, $ = (id) => document.getElementById(id), borne = (x) => Math.max(0, Math.min(1, x)), doux = (x) => { x = borne(x); return x * x * (3 - 2 * x); };
const PAS = 1.08, Z0 = -0.1, LUTIN = new V(-0.62, 0.64, -3.95), ELLE = new V(0, 0, 2.75);
const LIGNES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
monde.background = new THREE.Color(0x3b4a7c); monde.fog = new THREE.Fog(0x3b4a7c, 16, 46);
monde.add(new THREE.HemisphereLight(0xb9c8ff, 0x8a5a3c, 2.0)); { const l = new THREE.DirectionalLight(0xffd9a8, 1.9); l.position.set(-4, 7, 7); const c = new THREE.DirectionalLight(0x86a8ff, 2.4); c.position.set(3, 8, -10); monde.add(l, c); }

let cam = null, prêt = null, mixer = null, clips = {}, lutin = null, tête = null, bonnet = null, chiffres = null, tache = null, dalles = [], sommes = [], papier = null, neige = null, encre = null, flaques = [], ombres = [], éclair = null, trait = null, coffret = null, sol = null, rendu = null, j = null;
const tampons = {}; let piste = null, avecSon = true;

// ---------- la préparation ----------
export function préparer(renderer) { rendu = renderer; return (prêt ||= construire().catch((e) => { prêt = null; throw e; })); }
async function construire() {
  const draco = new DRACOLoader().setDecoderPath("forge/draco/"), G = new GLTFLoader().setDRACOLoader(draco), I = new THREE.TextureLoader();
  const image = (f) => I.loadAsync(D + f).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  const noms = ["terrasse", "faitage", "lampadaire", "toiture", "dalle", "tambour", "rouleau"], [perso, pièces, [ville, dos, c, t]] = await Promise.all([G.loadAsync(D + "pimprelin.glb"), Promise.all([...noms.map((n) => D + n), "lutin/tour_cadeaux", "lutin/cadeaux"].map((f) => G.loadAsync(f + ".glb"))), Promise.all([image("ville.jpg"), image("dos.jpg"), image("chiffres.webp"), image("tache.webp")]), Promise.all(["duel", "dalle", "pinceau", "encre", "gong", "tir", "grelot", "vent"].map(async (n) => { const r = await fetch(D + n + ".mp3"); if (!r.ok) throw new Error(n); tampons[n] = await audio().decodeAudioData(await r.arrayBuffer()); }))]);
  draco.dispose(); chiffres = c; tache = t;
  const P = {}; [...noms, "tour", "tas"].forEach((n, i) => { pièces[i].scene.updateMatrixWorld(true); pièces[i].scene.traverse((o) => { if (o.isMesh) { o.material.map.anisotropy = 8; P[n] = { g: o.geometry, m: new THREE.MeshBasicMaterial({ map: o.material.map, toneMapped: false, fog: false }) }; } }); });
  const poser = (n, x = 0, y = 0, z = 0, a = 0) => { const o = new THREE.Mesh(P[n].g, P[n].m); o.position.set(x, y, z); o.rotation.y = a; monde.add(o); return o; };
  poser("terrasse"); poser("faitage"); poser("toiture"); for (const [x, z, s] of [[-3.35, -4.7, 1], [3.35, -4.7, -1], [-3.35, 4.6, 1], [3.35, 4.6, -1]]) poser("lampadaire", x, 0, z).scale.x = s;
  P.tour.m.color.set(0x9a93bd); P.tas.m.color.set(0x9a93bd); for (const [n, x, z, a, t] of [["tour", -2.5, -4.1, 0.4, 0.86], ["tas", 2.75, -4.2, -0.5, 0.8], ["tas", -3.15, -2.1, 1.3, 0.5]]) poser(n, x, 0, z, a).scale.setScalar(t);      // son butin : les cadeaux de la salle, dans la lumière de la nuit
  poser("tambour", LUTIN.x, 0, LUTIN.z); const rouleau = poser("rouleau", 1.32, 0, -3.55, -0.2);
  // la ville sous la lune, peinte à l'encre : une grande toile devant, une autre derrière
  for (const [map, s] of [[ville, 1], [dos, -1]]) { const d = 40, l = 2 * d * Math.tan(50 * π / 180), h = l * map.image.height / map.image.width, m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false, depthWrite: false })); m.position.set(0, 2.2 + d * 0.038, 2 - s * d); if (s < 0) m.rotation.y = π; m.renderOrder = -5; monde.add(m); }
  // Pimprelin : sa lumière est peinte, un trait d'encre fait le tour
  lutin = perso.scene; const M = []; lutin.traverse((o) => { if (o.isMesh) M.push(o); if (o.isBone && o.name === "tete") tête = o; });
  const contour = new THREE.MeshBasicMaterial({ color: 0x0c0a16, side: THREE.BackSide, toneMapped: false, fog: false }); contour.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed += normalize(normal) * 0.034;"); };
  for (const o of M) {
    o.frustumCulled = false; o.material = new THREE.MeshBasicMaterial({ map: o.material.map, toneMapped: false, fog: false });
    if (o.name.startsWith("bonnet")) { bonnet = new THREE.Group(); const b = new THREE.Mesh(o.geometry, o.material), e = new THREE.Mesh(o.geometry, contour); o.geometry.computeBoundingBox(); const q = o.geometry.boundingBox, m = q.getCenter(new V()); b.position.copy(m).negate(); b.position.y = -q.min.y; e.position.copy(b.position); bonnet.add(b, e); }
    if (o.name.startsWith("traits")) continue;
    const e = new THREE.SkinnedMesh(o.geometry, contour); e.bind(o.skeleton, o.bindMatrix); e.frustumCulled = false; if (o.morphTargetInfluences) { e.morphTargetInfluences = o.morphTargetInfluences; e.morphTargetDictionary = o.morphTargetDictionary; } o.parent.add(e);
  }
  lutin.scale.setScalar(0.18); lutin.position.copy(LUTIN); monde.add(lutin); bonnet.scale.setScalar(0.18); bonnet.visible = false; monde.add(bonnet);
  mixer = new THREE.AnimationMixer(lutin); for (const a of perso.animations) clips[a.name.startsWith("Saut 2") ? "Salto" : a.name.startsWith("Saut 1") ? "Joie" : a.name] = mixer.clipAction(a);
  mixer.addEventListener("finished", () => { if (j && j.après) { const n = j.après; j.après = null; geste(n); } });
  // les neuf dalles, chacune avec son chiffre posé dessus
  const plan = new THREE.PlaneGeometry(1, 1).rotateX(-π / 2);
  for (let k = 0; k < 9; k++) {
    const g = new THREE.Group(), x = (k % 3 - 1) * PAS, z = Z0 + (Math.floor(k / 3) - 1) * PAS; g.position.set(x, 0.05, z); const pierre = new THREE.Mesh(P.dalle.g, P.dalle.m.clone()); pierre.rotation.y = (k * 5 % 4) * π / 2; pierre.userData.k = k; g.add(pierre);
    const n = new THREE.Mesh(plan.clone(), new THREE.MeshBasicMaterial({ map: chiffres, transparent: true, depthWrite: false, toneMapped: false, fog: false })); n.position.y = 0.112; n.scale.set(0.86, 1, 0.86); n.visible = false; n.renderOrder = 2; g.add(n);
    const s = new THREE.Mesh(plan, new THREE.MeshBasicMaterial({ map: tache, color: 0x0d0a18, transparent: true, depthWrite: false, toneMapped: false, fog: false })); s.position.y = 0.118; s.visible = false; s.renderOrder = 3; g.add(s);
    monde.add(g); dalles.push({ g, pierre, n, s, x, z, saut: 0, tache: 0 });
  }
  // les totaux au bout de chaque ligne
  const B = PAS * 1.5 + 0.29, bouts = [[B, -1], [B, 0], [B, 1], [-1, 9], [0, 9], [1, 9], [B, 9], [-B, 9]];
  bouts.forEach(([a, b], k) => { const e = document.createElement("canvas"); e.width = e.height = 128; const map = new THREE.CanvasTexture(e); map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(plan, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false })); m.position.set(k < 3 ? a : k < 6 ? a * PAS : a, 0.13, k < 3 ? Z0 + b * PAS : Z0 + B); m.scale.setScalar(0.46); m.renderOrder = 4; monde.add(m); sommes.push({ m, x: e.getContext("2d"), map, vu: "" }); });
  // son rouleau à lui
  { const e = document.createElement("canvas"); e.width = 420; e.height = 480; const map = new THREE.CanvasTexture(e); map.colorSpace = THREE.SRGBColorSpace; papier = { x: e.getContext("2d"), map }; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 1.326), new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false })); m.position.set(0, 1.2, 0.05); rouleau.add(m); }
  // la neige, l'encre qui jaillit, les flaques, l'éclair du tir
  const rond = document.createElement("canvas"); rond.width = rond.height = 32; { const x = rond.getContext("2d"), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, "#fff"); g.addColorStop(0.6, "rgba(255,255,255,.9)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 32, 32); } const point = new THREE.CanvasTexture(rond);
  const nuée = (n, taille, coul) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3).fill(-99), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: point, size: taille, color: coul, transparent: true, depthWrite: false, toneMapped: false, fog: false })); p.frustumCulled = false; monde.add(p); return p; };
  neige = nuée(320, 0.07, 0xf2f6ff); { const p = neige.geometry.attributes.position; for (let k = 0; k < p.count; k++) p.setXYZ(k, (Math.random() - 0.5) * 16, Math.random() * 9 - 1, (Math.random() - 0.5) * 18); }
  encre = nuée(420, 0.2, 0x0d0a18); encre.material.alphaTest = 0.4; encre.userData.v = Array.from({ length: 420 }, () => ({ v: new V(), t: 0 }));
  for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(plan, new THREE.MeshBasicMaterial({ map: tache, color: 0x0d0a18, transparent: true, depthWrite: false, toneMapped: false, fog: false })); m.visible = false; m.renderOrder = 1; monde.add(m); flaques.push(m); }
  { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(8,6,22,.62)"); g.addColorStop(1, "rgba(8,6,22,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false, fog: false }); for (let k = 0; k < 3; k++) { const o = new THREE.Mesh(plan, m); o.scale.setScalar([1.25, 1.35, 1.1][k]); o.renderOrder = 1; monde.add(o); ombres.push(o); } }
  éclair = new THREE.Sprite(new THREE.SpriteMaterial({ map: point, color: 0xdff6ff, transparent: true, depthWrite: false, toneMapped: false, fog: false })); éclair.visible = false; monde.add(éclair);
  trait = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 8).rotateX(π / 2).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: 0xbdf0ff, transparent: true, depthWrite: false, toneMapped: false, fog: false })); trait.visible = false; monde.add(trait);
  sol = new THREE.Raycaster();
}

// ---------- les sons ----------
function jouer(n, v = 1, vite = 1) { if (!avecSon || !tampons[n]) return; const a = audio(), s = a.createBufferSource(), g = a.createGain(); s.buffer = tampons[n]; s.playbackRate.value = vite; g.gain.value = v; s.connect(g).connect(a.destination); s.start(); }
function musique(oui, v = 0.5, début = 0.25) {                     // la boucle déborde d'un quart de seconde de chaque côté : on n'entend pas la couture
  const a = audio(), t = a.currentTime; if (piste) { const p = piste; p.g.gain.cancelScheduledValues(t); p.g.gain.setValueAtTime(p.g.gain.value, t); p.g.gain.linearRampToValueAtTime(0, t + 1.2); p.s.stop(t + 1.3); piste = null; }
  if (!oui || !avecSon) return; const s = a.createBufferSource(), g = a.createGain(); s.buffer = tampons.duel; s.loop = true; s.loopStart = 0.2; s.loopEnd = 83.277; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.5); s.connect(g).connect(a.destination); s.start(t, début); piste = { s, g, v };
}
document.addEventListener("visibilitychange", () => { if (piste) piste.g.gain.value = document.hidden ? 0 : piste.v; });

// ---------- lui ----------
function geste(n, { une = false, vite = 1, puis = null, fondu = 0.22, départ = 0 } = {}) {
  const a = clips[n], b = j.geste; if (!a) return; j.après = puis; a.reset(); a.setLoop(une ? THREE.LoopOnce : THREE.LoopRepeat, une ? 1 : Infinity); a.clampWhenFinished = true; a.timeScale = vite; a.time = départ; a.setEffectiveWeight(1).fadeIn(fondu).play(); if (b && b !== a) b.fadeOut(fondu); j.geste = a;
}

// ---------- le carré ----------
const mélange = (n) => Math.floor(Math.random() * n);
function carré() { let c = [2, 7, 6, 9, 5, 1, 4, 3, 8]; for (let k = mélange(4); k > 0; k--) c = c.map((_, i) => c[(2 - i % 3) * 3 + Math.floor(i / 3)]); return Math.random() < 0.5 ? c : c.map((_, i) => c[i - i % 3 + 2 - i % 3]); }
const somme = (l) => { let s = 0, n = 0; for (const k of l) if (j.cases[k]) { s += j.cases[k]; n++; } return { s, n }; };
function chiffrer(d, n, donné) { const uv = d.n.geometry.attributes.uv, x = (n - 1) % 3, y = Math.floor((n - 1) / 3); [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b], k) => uv.setXY(k, (x + a) / 3, 1 - (y + b) / 3)); uv.needsUpdate = true; d.n.material.color.set(donné ? 0x17121f : 0xa3121c); }
function rafraîchir() {
  dalles.forEach((d, k) => { const n = j.cases[k]; d.n.visible = !!n; if (n) chiffrer(d, n, j.donnés.has(k)); });
  LIGNES.forEach((l, k) => {
    const { s, n } = somme(l), juste = n === 3 && s === 15, faux = n === 3 && s !== 15, vu = s + (juste ? "j" : faux ? "f" : "") + n, o = sommes[k]; if (o.vu === vu) return; o.vu = vu; const x = o.x; x.clearRect(0, 0, 128, 128);
    if (n) { x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fillStyle = juste ? "#e9b949" : faux ? "#a3121c" : "rgba(20,18,44,.78)"; x.fill(); x.lineWidth = 5; x.strokeStyle = juste ? "#fff2c4" : "#e9c987"; x.stroke(); x.fillStyle = juste ? "#2a1606" : "#fff3d8"; x.font = "bold 62px Georgia"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(s, 64, 69); } o.map.needsUpdate = true;
  });
  for (const b of $("jetons").children) { const n = +b.dataset.n; b.classList.toggle("pris", j.cases.includes(n)); b.classList.toggle("choisi", j.main === n); }
  dalles.forEach((d, k) => d.pierre.material.color.set(j.vise === k ? 0xffd98a : 0xffffff));
}
function dessinerRouleau() {
  const x = papier.x, im = chiffres.image; x.fillStyle = "#efe4c8"; x.fillRect(0, 0, 420, 480); x.strokeStyle = "#17121f"; x.lineWidth = 7; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(30 + k * 120, 28 + (k % 2) * 4); x.lineTo(30 + k * 120, 392); x.moveTo(27, 30 + k * 120); x.lineTo(393 - (k % 2) * 5, 30 + k * 120); x.stroke(); }
  const t = document.createElement("canvas"); t.width = t.height = 120; const y = t.getContext("2d");
  j.lui.forEach((n, k) => { if (!n) return; y.globalCompositeOperation = "source-over"; y.clearRect(0, 0, 120, 120); y.drawImage(im, (n - 1) % 3 * 256, Math.floor((n - 1) / 3) * 256, 256, 256, 4, 4, 112, 112); y.globalCompositeOperation = "source-in"; y.fillStyle = "#1a1430"; y.fillRect(0, 0, 120, 120); x.drawImage(t, 30 + k % 3 * 120, 30 + Math.floor(k / 3) * 120); });
  x.fillStyle = "#a3121c"; x.font = "bold 40px Georgia"; x.textAlign = "center"; x.fillText("Pimprelin", 210, 448); papier.map.needsUpdate = true;
}
function toucherDalle(k) {
  if (j.état !== "jeu" || j.donnés.has(k)) { if (j.donnés.has(k)) dalles[k].saut = 0.35; return; }
  if (dalles[k].tache > 0) return;
  if (j.main) { const o = j.cases.indexOf(j.main); if (o >= 0) j.cases[o] = 0; j.cases[k] = j.main; j.main = 0; j.vise = -1; dalles[k].saut = 1; jouer("dalle", 0.8); jouer("pinceau", 0.5); }
  else if (j.cases[k]) { j.main = j.cases[k]; j.cases[k] = 0; j.vise = -1; jouer("pinceau", 0.4, 1.3); }
  else j.vise = j.vise === k ? -1 : k;
  rafraîchir(); vérifier();
}
function toucherJeton(n) {
  if (j.état !== "jeu") return; const o = j.cases.indexOf(n); if (o >= 0 && j.donnés.has(o)) return;
  if (j.vise >= 0) { const k = j.vise; if (o >= 0) j.cases[o] = 0; j.main = n; j.vise = -1; return toucherDalle(k); }
  j.main = j.main === n ? 0 : n; jouer("pinceau", 0.35, 1.5); rafraîchir();
}
function vérifier() {
  if (j.cases.some((n) => !n)) return ($("consigne").className = "");
  if (LIGNES.every((l) => somme(l).s === 15)) return gagner();
  $("consigne").className = "faux"; navigator.vibrate?.(40);
}
{
  const J = $("jetons"); for (let n = 1; n <= 9; n++) { const b = document.createElement("button"); b.dataset.n = n; b.setAttribute("aria-label", n); const i = document.createElement("i"); i.style.webkitMaskPosition = i.style.maskPosition = `${(n - 1) % 3 * 50}% ${Math.floor((n - 1) / 3) * 50}%`; b.append(i); b.onclick = () => j && toucherJeton(n); J.append(b); }
  const p = new THREE.Vector2(); 
  $("scene").addEventListener("pointerdown", (e) => { if (!j || j.état !== "jeu" || !cam) return; p.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); sol.setFromCamera(p, cam); const t = sol.intersectObjects(dalles.map((d) => d.pierre))[0]; if (t) toucherDalle(t.object.userData.k); });
}

// ---------- la partie ----------
// Le tableau l'aspire : elle décolle, tournoie, et rapetisse jusque dans l'encre.
export function avaler(c) { avecSon = c.son; j = { ...c, état: "aspirée", t: 0, d: c.elle.position.clone(), r: c.elle.rotation.y }; jouer("vent", 1); jouer("grelot", 0.5, 0.7); }
function aspirer(dt, camera) {
  j.t += dt; const { elle, animElle, animLui, d } = j, u = borne((j.t - 0.5) / 1.5), k = u * u * u;
  elle.position.set(d.x * (1 - k), d.y + (TABLEAU.y - 0.6 - d.y) * k + Math.sin(u * π) * 0.5, d.z + (TABLEAU.z + 0.1 - d.z) * k); elle.rotation.set(-1.3 * k, j.r + (π - j.r) * doux(j.t * 2) + k * 9, 0); elle.scale.setScalar(1 - 0.94 * k);
  animElle.jouer("repos"); animElle.vivre(dt, false); animLui.jouer("repos"); animLui.vivre(dt, false);
  const c = doux(j.t / 2.1); camera.position.set(1.7 * (1 - c), 2.7 + c * 1.6, d.z + 5.4 + (TABLEAU.z + 3.4 - d.z - 5.4) * c * c); camera.lookAt(0, 2 + (TABLEAU.y - 2) * c, TABLEAU.z);
  if (j.t > 1.95) { const f = j.fin; j = null; jouer("encre", 0.8); f(); }
}
export const enCours = () => !!j;
export const essai = { j: () => j, avance: (s) => { for (let k = 0; k < s * 30 && j; k++) animer(1 / 30, k / 30, cam); }, toucherDalle: (k) => toucherDalle(k), toucherJeton: (n) => toucherJeton(n), scène: (t) => { trahison(); j.t = t || 0; }, image: () => { rendu.render(monde, cam); return rendu.domElement; } };      // pour les essais automatiques
export function entrer(c) {      // c : elle, lui, animElle, animLui, arme, tenir, dire, demander, fermer, essai, noter, son, cadeau, fin, partir
  avecSon = c.son; coffret = c.coffret; j = { ...c, état: "entrée", t: 0, cases: Array(9).fill(0), donnés: new Set(), lui: Array(9).fill(0), main: 0, vise: -1, faits: new Set(), secousse: 0, regard: null, geste: null };
  monde.add(c.elle); c.elle.scale.setScalar(1); c.elle.position.set(0, 0, 3.4); c.elle.rotation.set(0, π, 0); c.elle.visible = true;
  mixer.stopAllAction(); lutin.visible = true; bonnet.visible = false; for (const f of flaques) f.visible = false; for (const d of dalles) { d.tache = 0; d.s.visible = false; } geste("Repos"); dessinerRouleau(); rafraîchir(); document.body.classList.add("en-toit"); $("carre").hidden = true; jouer("gong", 0.7); musique(true, 0.4); mots();
}
function manche() {
  const c = carré(); let l; do l = carré(); while (l.join() === c.join());      // jamais le même que le sien : elle n'aurait qu'à recopier
  const coin = [0, 2, 6, 8][mélange(4)], arête = { 0: [1, 3], 2: [1, 5], 6: [3, 7], 8: [5, 7] }[coin][mélange(2)];      // trois chiffres offerts : de quoi tout déduire
  j.donnés = new Set([4, coin, arête]); j.cases = c.map((n, k) => (j.donnés.has(k) ? n : 0)); j.solution = c; j.but = l; j.lui = l.map((n, k) => (j.donnés.has(k) ? n : 0)); j.ordre = l.map((_, k) => k).filter((k) => !j.donnés.has(k)).sort(() => Math.random() - 0.5);
  j.temps = j.essai * 60; j.reste = j.temps; j.main = 0; j.vise = -1; j.farces = j.essai === 1 ? [0.5] : [0.4, 0.72]; j.état = "jeu"; for (const d of dalles) { d.tache = 0; d.s.visible = false; }
  $("carre").hidden = false; $("consigne").className = ""; geste("Repos"); musique(true, 0.55); dessinerRouleau(); rafraîchir(); compter();
}
const compter = () => { const r = Math.max(0, Math.ceil(j.reste)); $("reste").textContent = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`; $("carre").classList.toggle("presse", r <= 15); };
function farce() {                                      // il triche : une dalle tachée, ou deux chiffres échangés
  const posés = j.cases.map((n, k) => (n && !j.donnés.has(k) ? k : -1)).filter((k) => k >= 0); geste("Rire", { vite: 1.2 }); j.rit = 2.4;
  if (posés.length >= 2 && j.essai > 1) { const a = posés.splice(mélange(posés.length), 1)[0], b = posés[mélange(posés.length)];[j.cases[a], j.cases[b]] = [j.cases[b], j.cases[a]]; dalles[a].saut = dalles[b].saut = 1; jouer("dalle", 0.8, 0.8); mots("Pimprelin", "Oups. J'ai échangé deux dalles.", 2.6); rafraîchir(); }
  else { const libres = [0, 1, 2, 3, 5, 6, 7, 8].filter((k) => !j.donnés.has(k)), k = libres[mélange(libres.length)]; dalles[k].tache = 5; dalles[k].s.rotation.y = Math.random() * 6; jouer("encre", 0.9); mots("Pimprelin", "Oh, une tache. Quel maladroit.", 2.6); }
}
function perdre() {
  j.état = "perdu"; $("carre").hidden = true; musique(false); jouer("gong", 0.8, 0.8); mots(); geste("Salto", { une: true, puis: "Rire" }); j.essai++; j.noter(j.essai); const e = j.essai;
  setTimeout(() => { if (j && j.état === "perdu") j.demander(T.perdu(e), T.perduChoix, (i) => { j.fermer(); if (i) return partir(); manche(); }, "Pimprelin"); }, 2600);
}
function gagner() { j.état = "gagné"; j.t = 0; j.main = 0; rafraîchir(); $("carre").hidden = true; mots(); musique(false); jouer("gong", 1); for (const d of dalles) d.saut = 1; navigator.vibrate?.([40, 60, 40]); }
function partir() { const f = j.partir; quitter(); f(); }
export function quitter() { if (!j) return; musique(false); mots(); $("carre").hidden = true; document.body.classList.remove("en-toit"); monde.remove(j.elle, j.lui); if (coffret) { monde.remove(coffret); coffret = null; } j = null; }

// ---------- les mots qui passent, sans toucher l'écran ----------
let fane = 0;
function mots(qui = "", texte = "", durée = 0) { const e = $("mots"); clearTimeout(fane); if (!texte) return e.classList.remove("la"); e.firstElementChild.textContent = qui; e.lastElementChild.textContent = texte; e.classList.add("la"); e.classList.toggle("crie", texte === texte.toUpperCase() || /TUER|MORT/.test(texte)); fane = setTimeout(() => e.classList.remove("la"), durée * 1000); }

// ---------- la trahison : quarante secondes, des plans, et une seule balle ----------
const a_ = new V(), b_ = new V(), LUI = new V(1.0, 0, 2.55), TIR = 33.6;
const RÉPLIQUES = [[0.9, 1.9, "Pimprelin", "Quoi ?!"], [3.1, 2.3, "Pimprelin", "Bon. Bien joué. Vraiment."], [5.6, 2.2, "Elle", "Mon cadeau."], [8.0, 2.6, "Pimprelin", "Un cadeau ? Quel cadeau ?"], [10.8, 2.7, "Pimprelin", "J'ai dit « si tu gagnes ». J'ai pas dit « je le donne »."], [14.0, 2.3, "Lui", "Tu parles de celui-là ?"], [16.5, 2.5, "Lui", "Il était dans le sapin à l'envers."], [19.4, 2.0, "Pimprelin", "MON cadeau…"], [21.5, 2.5, "Pimprelin", "Je vais vous TUER !"], [24.1, 2.7, "Pimprelin", "Vous êtes MORTS ! Tous les deux ! MORTS !"], [27.2, 2.3, "Lui", "… Il compte bouger, ou pas ?"], [29.6, 1.8, "Pimprelin", "Je vais vous TUER, j'ai dit !"], [32.3, 1.25, "Pimprelin", "Attends, on peut en disc…"], [40.4, 2.6, "Lui", "Voilà. Réglé."]];
const fois = (n, quand, f) => { if (j.t >= quand && !j.faits.has(n)) { j.faits.add(n); f(); } };
function trahison() {
  j.état = "scène"; j.t = 0; j.elle.position.copy(ELLE); j.faits.clear(); $("carre").hidden = true; mots(); geste("Depit", { une: true }); jouer("vent", 0.7);
}
function scène(dt, camera) {
  const ralenti = j.t > TIR && j.t < TIR + 0.5 ? 0.3 : 1; dt *= ralenti; j.t += dt; const t = j.t, { elle, lui_: lui, animElle, animLui } = j;
  RÉPLIQUES.forEach(([q, d, qui, m], k) => fois("m" + k, q, () => mots(qui, m, d)));
  fois("feint", 3.0, () => geste("Repos")); fois("moque", 7.7, () => geste("Moquerie", { une: true, puis: "Repos" })); fois("rit", 13.0, () => geste("Rire"));
  fois("lui", 13.7, () => { monde.add(lui); lui.position.copy(LUI); lui.rotation.set(0, π + 0.35, 0); if (coffret) { monde.add(coffret); coffret.position.set(LUI.x + 0.52, 0, LUI.z - 0.62); coffret.rotation.y = π - 0.35; coffret.scale.setScalar(0.2); } animLui.couper(); jouer("grelot", 0.35, 0.8); elle.rotation.y = π - 0.45; animElle.couper(); });
  fois("choc", 19.0, () => { geste("Depit", { une: true, vite: 1.2 }); elle.rotation.y = π; });
  fois("rage", 21.0, () => { geste("Colere", { fondu: 0.12 }); j.secousse = 0.8; jouer("gong", 0.8, 0.6); musique(true, 0.5, 64.87); });
  fois("crie", 24.0, () => { j.secousse = 0.7; }); fois("silence", 26.9, () => { musique(false); jouer("vent", 0.8); });
  fois("dégaine", 30.9, () => animElle.forcer("degaine", { une: true, fondu: 0.1 })); fois("prise", 31.1, () => j.tenir("main")); fois("vise", 31.45, () => animElle.forcer("vise", { fondu: 0.12 }));
  fois("peur", 32.2, () => geste("Depit", { une: true, vite: 1.6 }));
  fois("tir", TIR, tirer); fois("mort", TIR + 0.06, mourir);
  fois("tinte", TIR + 2.05, () => jouer("grelot", 0.9)); fois("range", TIR + 5.4, () => { animElle.forcer("rengaine", { une: true, fondu: 0.15 }); }); fois("étui", TIR + 5.8, () => j.tenir("étui")); fois("repos", TIR + 6.2, () => animElle.libérer());
  if (t < 30.9 || t > TIR + 6.2) animElle.jouer("repos"); animLui.jouer(t > 13.9 && t < 19 || t > 27.1 && t < 29.4 || t > 40.3 ? "parle" : "repos");
  // le bonnet, tout ce qu'il en reste
  if (bonnet.visible) { const k = t - TIR - 0.06, h = 2.05, b = bonnet.position; if (k < h) { const u = k / h; b.set(LUTIN.x + 0.10 * u, LUTIN.y + 1.0 * (1 - u) + 5.2 * u * (1 - u), LUTIN.z + 0.16 * u); bonnet.rotation.set(u * 12.57, u * 7, 0); } else { const v = k - h; b.set(LUTIN.x + 0.10, LUTIN.y + Math.abs(Math.sin(v * 7)) * 0.16 * Math.exp(-v * 4), LUTIN.z + 0.16); bonnet.rotation.set(Math.sin(v * 9) * 0.25 * Math.exp(-v * 3), 7, Math.cos(v * 8) * 0.2 * Math.exp(-v * 3)); } }
  // les plans
  const T = tête.getWorldPosition(b_).clone(); T.y += 0.12; if (!lutin.visible) T.set(LUTIN.x, LUTIN.y + 1.1, LUTIN.z);
  const plan = (x, y, z, vx, vy, vz) => { camera.position.set(x, y, z); a_.set(vx, vy, vz); }, k = (a, b) => doux((t - a) / (b - a)), tremble = Math.sin(t * 37) * 0.012;
  if (t < 3) plan(T.x + 0.12, T.y + 0.02, T.z + 2.15 - k(0, 3) * 0.6, T.x, T.y - 0.02, T.z);                                        // sa tête quand il comprend
  else if (t < 5.4) plan(0.9 - k(3, 5.4) * 0.3, 1.75, 0.6, LUTIN.x + 0.05, 1.45, LUTIN.z);
  else if (t < 7.7) plan(-0.55 + k(5.4, 7.7) * 0.15, 1.6, 0.95, 0.05, 1.42, ELLE.z);                                                 // elle, qui attend
  else if (t < 13.7) { const u = k(7.7, 13.7); plan(LUTIN.x + 0.75 - u * 0.5, 1.72, LUTIN.z + 3.1 - u * 0.9, LUTIN.x, 1.42, LUTIN.z); }
  else if (t < 16.4) { const u = k(13.7, 16.4); plan(1.55 - u * 0.25, 0.75 + u * 0.65, -0.35 - u * 0.5, LUI.x + 0.22, 0.45 + u * 0.75, LUI.z); }        // lui, le cadeau à ses pieds
  else if (t < 19) plan(0.2 + k(16.4, 19) * 0.3, 1.6, -1.75, 0.62, 1.05, 2.6);                                                        // tous les deux
  else if (t < 21) plan(T.x - 0.1, T.y, T.z + 1.75 - k(19, 21) * 0.45, T.x, T.y, T.z);
  else if (t < 24) plan(T.x + 0.1 + tremble, T.y - 0.25, T.z + 1.35, T.x, T.y - 0.02 + tremble, T.z);                                       // il hurle
  else if (t < 27) { const u = k(24, 27); plan(0.35, 1.9 + u * 0.35, 4.6 + u * 1.3, -0.1, 1.15, -2.5); }                                   // de loin : personne ne bouge
  else if (t < 29.4) plan(0.25, 1.62, -0.85, 0.55, 1.3, 2.65);
  else if (t < 30.9) plan(0.15, 1.7, 5.4, -0.15, 1.2, -2.5);
  else if (t < 32.2) { const u = k(30.9, 32.2); plan(-1.25 + u * 0.2, 1.35, 1.35, 0, 1.25, ELLE.z); }                                    // elle dégaine
  else if (t < TIR) { const u = k(32.2, TIR); plan(0.38 - u * 0.05, 1.8, 4.25 - u * 0.3, LUTIN.x + 0.1, 1.5, LUTIN.z); }                         // par-dessus son épaule
  else if (t < TIR + 1.3) { const u = borne((t - TIR) / 1.3); plan(LUTIN.x + 0.8, 1.8, LUTIN.z + 3.3 + u * 0.4, LUTIN.x, 1.55, LUTIN.z); }
  else if (t < TIR + 4.4) { const u = k(TIR + 1.3, TIR + 3.2); plan(LUTIN.x + 0.45 - u * 0.15, 1.55 - u * 0.25, LUTIN.z + 2.7 - u * 0.95, LUTIN.x + 0.05, 1.45 - u * 0.62, LUTIN.z); }      // le bonnet retombe
  else plan(0.35, 1.6, -1.0 - k(38, 43) * 1.1, 0.58, 1.15, 2.65);
  if (t > 43.2) { const f = j.fin; j.état = "fini"; f(); }
}
function tirer() {
  const o = j.arme.localToWorld(new V(0, 0.022, 0.185)), c = tête.getWorldPosition(new V()); c.y += 0.12; jouer("tir", 1); j.animElle.forcer("tir", { une: true, fondu: 0.02 }); j.secousse = 1; navigator.vibrate?.(90);
  trait.position.copy(o); trait.lookAt(c); trait.scale.set(1, 1, o.distanceTo(c)); trait.visible = éclair.visible = true; éclair.position.copy(o); j.feu = 0.16; j.cible = c;
}
function mourir() {                                    // une seule balle : il éclate en encre
  lutin.visible = false; bonnet.visible = true; jouer("encre", 1, 0.8); const P = encre.geometry.attributes.position;
  encre.userData.v.forEach((e, k) => { const h = Math.random(), a = Math.random() * 6.283, f = 1 + Math.random() * 3.2; P.setXYZ(k, LUTIN.x + Math.cos(a) * 0.16, LUTIN.y + h * 1.35, LUTIN.z + Math.sin(a) * 0.12); e.v.set(Math.cos(a) * f, 1 + Math.random() * 3.4 * (0.4 + h), Math.sin(a) * f * 0.8 - 0.8); e.t = 0.9 + Math.random() * 1.6; });
  flaques.forEach((m, k) => { const a = k * 2.4, r = 0.25 + (k % 5) * 0.42; m.position.set(LUTIN.x + Math.cos(a) * r, r < 0.7 ? 0.655 + k * 0.0006 : 0.022 + k * 0.0006, LUTIN.z + Math.sin(a) * r * 0.8); m.scale.setScalar(0.01); m.userData.s = 0.5 + (k * 7 % 5) * 0.2; m.rotation.y = k; m.visible = r >= 0.95 || r < 0.6; });
}

// ---------- la boucle ----------
// La vue du jeu : assez loin pour que le carré et ses totaux tiennent dans la largeur du téléphone.
function jeuCam(camera, u) { const d = 2.62 / (Math.tan(camera.fov * π / 360) * Math.min(camera.aspect, 0.8)), y = d * 0.80, z = 1.9 + d * 0.60; camera.position.set(2.6 * (1 - u), 1.6 + (y - 1.6) * u, 1.5 + (z - 1.5) * u); a_.set(LUTIN.x * (1 - u), 1.9 - 1.75 * u, LUTIN.z * (1 - u) - 0.75 * u); }
// Rend la scène à montrer : la salle pendant qu'il l'aspire, puis le toit.
export function animer(dt, t, camera) {
  if (!j) return salle; if (j.état === "aspirée") { aspirer(dt, camera); return salle; }
  cam = camera; mixer.update(j.état === "scène" && j.t > TIR && j.t < TIR + 0.5 ? dt * 0.3 : dt);
  const { elle, animElle } = j; j.t += j.état === "scène" ? 0 : dt; j.secousse = Math.max(0, j.secousse - dt * 1.6);
  if (j.état === "entrée") {
    jeuCam(camera, doux(j.t / 3.6));
    if (j.t > 3.7) { j.état = "règles"; j.dire(j.essai > 1 ? T.encore(j.essai) : T.règles, manche, "Pimprelin"); geste("Moquerie", { une: true, puis: "Repos" }); }
  } else if (j.état !== "scène" && j.état !== "fini") { jeuCam(camera, 1); }
  if (j.état === "jeu") {
    const avant = Math.floor((1 - j.reste / j.temps) * j.ordre.length + 1e-6); j.reste -= dt; const fait = Math.min(j.ordre.length, Math.floor((1 - j.reste / j.temps) * j.ordre.length + 1e-6));
    if (fait > avant && fait <= j.ordre.length) { const k = j.ordre[fait - 1]; j.lui[k] = j.but[k]; dessinerRouleau(); jouer("pinceau", 0.7, 0.8); if (!j.rit) geste("Place", { une: true, puis: "Repos" }); }
    if (j.farces.length && 1 - j.reste / j.temps > j.farces[0]) { j.farces.shift(); farce(); }
    if (j.rit && (j.rit -= dt) <= 0) { j.rit = 0; geste("Repos"); }
    compter(); if (j.reste <= 0) perdre();
  }
  if (j && j.état === "gagné" && j.t > 1.7) trahison();
  if (!j) return salle;
  if (j.état === "scène") scène(dt, camera); else animElle.jouer("repos");
  if (!j) return salle;
  animElle.vivre(dt, false); if (j.lui_.parent === monde) j.animLui.vivre(dt, false);
  [elle, j.lui_, coffret].forEach((o, k) => { const m = ombres[k]; m.visible = !!o && o.parent === monde; if (m.visible) m.position.set(o.position.x, 0.024, o.position.z); });
  // les dalles qui sautent et se tachent, la neige, l'encre
  dalles.forEach((d, k) => { d.saut = Math.max(0, d.saut - dt * 2.4); const s = Math.sin((1 - d.saut) * π) * (d.saut > 0 ? 1 : 0); d.g.position.y = 0.05 + s * 0.22; d.g.rotation.z = s * 0.10 * (k % 2 ? 1 : -1); if (d.tache > 0) { d.tache -= dt; d.s.visible = d.tache > 0; d.s.material.opacity = borne(d.tache * 2); d.s.scale.setScalar(1.15 * doux((5 - d.tache) * 7)); } if (j.état === "gagné" || j.état === "scène") d.pierre.material.color.set(0xffd98a); });
  { const P = neige.geometry.attributes.position; for (let k = 0; k < P.count; k++) { const y = P.getY(k) - (0.45 + (k % 5) * 0.12) * dt; P.setY(k, y < -1 ? 8 : y); P.setX(k, P.getX(k) + Math.sin(t * 0.7 + k) * 0.15 * dt); } P.needsUpdate = true; }
  { const P = encre.geometry.attributes.position; encre.userData.v.forEach((e, k) => { if (e.t <= 0) return; e.t -= dt; e.v.y -= 7.5 * dt; const y = P.getY(k) + e.v.y * dt; if (y < 0.03 || e.t <= 0) { e.t = 0; return P.setXYZ(k, 0, -99, 0); } P.setXYZ(k, P.getX(k) + e.v.x * dt, y, P.getZ(k) + e.v.z * dt); }); P.needsUpdate = true; for (const m of flaques) if (m.visible) m.scale.setScalar(m.scale.x + (m.userData.s - m.scale.x) * Math.min(1, dt * 5)); }
  if (j.feu > 0) { j.feu -= dt; const f = borne(j.feu / 0.16); trait.material.opacity = éclair.material.opacity = f; éclair.scale.setScalar(0.5 + (1 - f) * 0.9); if (j.feu <= 0) trait.visible = éclair.visible = false; }
  const q = j.secousse ** 2 * 0.14; camera.position.x += (Math.random() - 0.5) * q; camera.position.y += (Math.random() - 0.5) * q; camera.lookAt(a_);
  return monde;
}
