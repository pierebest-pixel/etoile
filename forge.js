// Le combat contre le Grinch mécanique, dans sa forge : une plateforme ronde au-dessus du métal en fusion.
// Trois phases, une musique plus rapide à chacune. Toute attaque s'annonce au sol ou par un geste avant de porter.
import * as THREE from "three";
import { GLTFLoader } from "./lib/loaders/GLTFLoader.js";
import { DRACOLoader } from "./lib/loaders/DRACOLoader.js";
import { audio } from "./salle.js";
import { matières, monter } from "./grinch.js";

export const monde = new THREE.Scene();
const D = "forge/", BORD = 10.9, V = THREE.Vector3, hasard = Math.random, TAU = Math.PI * 2;
const angleVers = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), écart = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const $ = (id) => document.getElementById(id);
let prêt = null, boss = null, mixer = null, actions = {}, lueurs = [], coeurOs = null, mainOs = null, roues = [], aiguilles = [], feux = [], j = null;

// ---------- le décor et la lumière ----------
monde.background = new THREE.Color(0x120609); monde.fog = new THREE.FogExp2(0x1c0a0c, 0.013);
monde.add(new THREE.HemisphereLight(0x7f95d8, 0xff5a1c, 1.5));
const lampe = (c, f, x, y, z) => { const l = new THREE.DirectionalLight(c, f); l.position.set(x, y, z); monde.add(l); return l; };
const clé = lampe(0xffe2c4, 2.1, 6, 14, 9); lampe(0x4a86ff, 2.2, 0, 9, -16); lampe(0xff6a24, 1.1, -10, 3, 6);
clé.castShadow = true; clé.shadow.mapSize.set(1024, 1024); clé.shadow.bias = -0.0008; clé.shadow.normalBias = 0.03; Object.assign(clé.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 40 });
const rond = (dessin, n = 256) => { const c = document.createElement("canvas"); c.width = c.height = n; dessin(c.getContext("2d"), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const dégradé = (arrêts) => rond((x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); for (const [k, c] of arrêts) g.addColorStop(k, c); x.fillStyle = g; x.fillRect(0, 0, n, n); }, 128);
const texOmbre = dégradé([[0, "rgba(0,0,0,.75)"], [0.6, "rgba(0,0,0,.4)"], [1, "rgba(0,0,0,0)"]]);
const texFeu = dégradé([[0, "rgba(255,236,170,1)"], [0.3, "rgba(255,140,30,.95)"], [1, "rgba(255,50,0,0)"]]);
const texCible = rond((x, n) => {                    // la marque au sol : un cadran cranté, rouge, qui se remplit
  const c = n / 2; x.strokeStyle = "#ff4a1c"; x.lineWidth = 9; x.beginPath(); x.arc(c, c, c - 12, 0, 7); x.stroke();
  x.lineWidth = 5; for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, r = k % 6 ? c - 30 : c - 46; x.beginPath(); x.moveTo(c + Math.cos(a) * r, c + Math.sin(a) * r); x.lineTo(c + Math.cos(a) * (c - 18), c + Math.sin(a) * (c - 18)); x.stroke(); }
  const g = x.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, "rgba(255,60,10,.10)"); g.addColorStop(1, "rgba(255,60,10,.5)"); x.fillStyle = g; x.beginPath(); x.arc(c, c, c - 12, 0, 7); x.fill();
});
const texVoie = rond((x, n) => { x.fillStyle = "rgba(255,60,10,.34)"; x.fillRect(0, 0, n, n); x.fillStyle = "rgba(255,110,40,.95)"; x.fillRect(0, 0, 14, n); x.fillRect(n - 14, 0, 14, n); for (let k = 0; k < 4; k++) { const y = k * 64; x.beginPath(); x.moveTo(60, y + 50); x.lineTo(n / 2, y + 10); x.lineTo(n - 60, y + 50); x.lineTo(n - 60, y + 32); x.lineTo(n / 2, y - 8); x.lineTo(60, y + 32); x.fill(); } });
texVoie.wrapT = THREE.RepeatWrapping;
const auSol = (map, add = false) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -3 })); m.renderOrder = 2; m.visible = false; monde.add(m); return m; };
const réserve = (n, f) => { const L = Array.from({ length: n }, f); let k = 0; return () => L[k++ % n]; };
const marque = réserve(9, () => auSol(texCible)), voie = réserve(4, () => auSol(texVoie.clone())), ombre = auSol(texOmbre);

// les étincelles : un seul nuage pour tout le combat
const NE = 420, eP = new Float32Array(NE * 3).fill(-99), eV = Array.from({ length: NE }, () => new V()), eT = new Float32Array(NE); let eK = 0;
const geoE = new THREE.BufferGeometry(); geoE.setAttribute("position", new THREE.BufferAttribute(eP, 3));
const nuage = new THREE.Points(geoE, new THREE.PointsMaterial({ map: texFeu, size: 0.34, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); nuage.frustumCulled = false; monde.add(nuage);
function gerbe(p, n, force = 5, haut = 1) { for (let i = 0; i < n; i++) { const k = eK = (eK + 1) % NE, a = hasard() * TAU, r = hasard() * force; eP.set([p.x, p.y, p.z], k * 3); eV[k].set(Math.cos(a) * r, hasard() * force * haut, Math.sin(a) * r); eT[k] = 0.5 + hasard() * 0.7; } }

// ce qui vole et ce qui roule
const PAPIERS = [0x8f0f1c, 0x0f5a30, 0x173a8c, 0xd8c49a, 0x5c0d33];
const cadeau = (k) => {
  const g = new THREE.Group(), p = new THREE.MeshStandardMaterial({ color: PAPIERS[k % 5], roughness: 0.45 }), r = new THREE.MeshStandardMaterial({ color: 0xe0b24a, metalness: 0.7, roughness: 0.35 }), b = (l, h, q, m, y = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(l, h, q), m); o.position.y = y; g.add(o); };
  b(0.9, 0.7, 0.9, p); b(0.98, 0.18, 0.98, p, 0.4); b(0.16, 0.9, 1, r, 0.05); b(1, 0.9, 0.16, r, 0.05);
  for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 14), r); o.position.set(s * 0.15, 0.62, 0); o.rotation.z = s * 0.6; g.add(o); }
  g.visible = false; monde.add(g); return g;
};
const colis = réserve(8, () => cadeau(Math.floor(hasard() * 5)));
const roue = (() => {
  const f = new THREE.Shape(), n = 18; for (let k = 0; k < n * 4; k++) { const a = k / (n * 4) * TAU, r = k % 4 < 2 ? 1.12 : 0.94; f[k ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } f.closePath();
  for (let k = 0; k < 5; k++) { const a = (k + 0.15) / 5 * TAU, b = (k + 0.85) / 5 * TAU, h = new THREE.Path(); h.absarc(0, 0, 0.74, a, b, false); h.absarc(0, 0, 0.34, b - 0.12, a + 0.12, true); h.closePath(); f.holes.push(h); }
  const geo = new THREE.ExtrudeGeometry(f, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 1, curveSegments: 8 }).translate(0, 0, -0.11), mat = new THREE.MeshStandardMaterial({ color: 0xc8812c, metalness: 0.75, roughness: 0.38, emissive: 0xff3a08, emissiveIntensity: 0.35 });
  return réserve(6, () => { const g = new THREE.Group(), m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); g.userData.r = m; g.visible = false; monde.add(g); return g; });
})();
const onde = réserve(3, () => {
  const g = new THREE.Group(), a = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 72).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, toneMapped: false, fog: false })), b = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.03, 1, 72, 1, true), new THREE.MeshBasicMaterial({ color: 0xff4a10, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  b.position.y = 0.35; b.scale.y = 0.7; g.add(a, b); g.visible = false; monde.add(g); return g;
});
const lumCoeur = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFeu, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); lumCoeur.visible = false; monde.add(lumCoeur);
const lumForge = new THREE.PointLight(0xff5a18, 60, 26, 1.4); lumForge.position.set(0, 1.2, 0); monde.add(lumForge);

// ---------- le chargement ----------
export function préparer(renderer) {
  return (prêt ||= (async () => {
    const draco = new DRACOLoader().setDecoderPath(D + "draco/"), chargeur = new GLTFLoader().setDRACOLoader(draco);
    const [données, g] = await Promise.all([fetch(D + "arene.bin").then((r) => { if (!r.ok) throw new Error("arène"); return r.arrayBuffer(); }), chargeur.loadAsync(D + "boss.glb")]);
    const M = matières(), feu = (r, v, b) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(r, v, b), toneMapped: false, fog: false }); m.userData.c = m.color.clone(); feux.push(m); return m; };
    Object.assign(M, { lave: feu(1, 0.16, 0.01), fournaise: feu(1, 0.26, 0.02), braise: feu(1, 0.24, 0.02), sousol: feu(1, 0.2, 0.015), ampoule: feu(1, 0.62, 0.12), aiguille: feu(1, 0.5, 0.1) });
    for (const [n, c] of [["nuit", [0.02, 0.07, 0.24]], ["lune", [0.8, 0.88, 1]], ["flocon", [0.7, 0.8, 1]], ["foret", [0.008, 0.012, 0.03]]]) M[n] = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...c), toneMapped: false, fog: false });
    for (const [n, c, r] of [["fer", 0x1d1e29, 0.62], ["acier", 0x343845, 0.6], ["rouille", 0x4a2413, 0.75]]) { M[n].color.set(c); M[n].roughness = r; M[n].metalness = 0.35; M[n].envMapIntensity = 0.35; }      // des plaques sombres : les dangers doivent se lire au sol
    const décor = new THREE.Group(); monde.add(décor);
    const pivots = {};
    monter(données, M, décor, (pièce, t, r) => {           // roues et aiguilles : chacune tourne autour de son axe, tourné vers le centre
      const [rayon, sens, genre, axe] = r[t - 1], a = new V(...axe);
      const p = pivots[t] ||= (() => { const o = new THREE.Group(); o.position.copy(a); décor.add(o); const d = { o, axe: new V(a.x, 0, a.z).normalize(), v: sens * 0.5 / rayon, genre }; (genre === "roue" ? roues : aiguilles).push(d); return o; })();
      pièce.position.sub(a); p.add(pièce);
    });
    décor.traverse((o) => { if (o.isMesh && /^(fer|suie|rouille|acier|laiton)$/.test(o.userData.m)) o.receiveShadow = true; });
    // un salon de feu et de lune à refléter pour son armure
    const pm = new THREE.PMREMGenerator(renderer), e = new THREE.Scene(); e.background = new THREE.Color(0x140b10);
    for (const [x, y, z, l, h, c, f] of [[-5, 4, 5, 5, 4, 0xffe2c0, 5], [6, 3, -4, 4, 7, 0x4a86ff, 5], [-6, -1, -3, 3, 5, 0xff5a14, 6], [0, -5, 0, 8, 8, 0xff4a10, 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(f), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }
    const env = pm.fromScene(e, 0.03).texture; pm.dispose();
    boss = new THREE.Group(); g.scene.scale.setScalar(2.9); boss.add(g.scene); monde.add(boss);
    g.scene.traverse((o) => {
      if (o.isBone) { const n = o.name.replace(/[._]/g, ""); if (n === "spine03") coeurOs = o; if (n === "handR") mainOs = o; }
      if (!o.isMesh) return; o.frustumCulled = false;
      const m = o.material; m.envMap = env; m.envMapIntensity = 0.95; m.fog = false;
      if (/Lueur/.test(m.name)) { m.userData.i = m.emissiveIntensity * 1.5; lueurs.push(m); }
    });
    mixer = new THREE.AnimationMixer(g.scene);
    const C = Object.fromEntries(g.animations.map((c) => [c.name, c])), part = (c, n, a, b) => THREE.AnimationUtils.subclip(C[c], n, a, b, 30);
    const clips = { repos: C.Repos, marche: C.Marche, court: C.court, rugit: C.rugit, frappe: C.frappe, tourne: C.tourne, lance: C.lance, mort: C.mort, genou: part("genou", "genou", 0, 70), relève: part("genou", "relève", 71, 140) };
    for (const [n, c] of Object.entries(clips)) { const a = actions[n] = mixer.clipAction(c); if (!["repos", "marche", "court", "genou"].includes(n)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } }
    actions.marche.timeScale = 0.95;
    renderer.compile(monde, new THREE.PerspectiveCamera());
    sons();                                                // le son arrive à son rythme : le combat n'attend pas après lui
  })().catch((e) => { prêt = null; throw e; }));
}

// ---------- le son ----------
const NOMS = ["phase1", "phase2", "phase3", "rugit", "impact", "boum", "lance", "engrenage", "blesse", "coeur", "ouvert", "cloche", "chute", "victoire", "tension", "dechire"], tampons = {};
let chargés = null, avecSon = true, piste = null, voulue = 0;
const sons = () => (chargés ||= Promise.all(NOMS.map(async (n) => { try { tampons[n] = await audio().decodeAudioData(await (await fetch(D + n + ".mp3")).arrayBuffer()); if (n === "phase" + voulue && j && !piste) musique(voulue); } catch { /* sans ce son, le combat continue */ } })));
function jouer(n, v = 1, vite = 1) { if (!avecSon || !tampons[n]) return; const a = audio(), s = a.createBufferSource(), g = a.createGain(); s.buffer = tampons[n]; s.playbackRate.value = vite; g.gain.value = v; s.connect(g).connect(a.destination); s.start(); }
function musique(n) {                                 // chaque piste commence et finit par un quart de seconde de débord : la boucle est sans couture
  voulue = n; const a = audio(), t = a.currentTime;
  if (piste) { const p = piste; p.g.gain.cancelScheduledValues(t); p.g.gain.setValueAtTime(p.g.gain.value, t); p.g.gain.linearRampToValueAtTime(0, t + (n ? 0.45 : 2.4)); p.s.stop(t + 2.6); piste = null; }
  if (!n || !avecSon || !tampons["phase" + n]) return;
  const s = a.createBufferSource(), g = a.createGain(), b = tampons["phase" + n], tour = [0, 73.2203, 57.6, 46.4516][n];
  s.buffer = b; s.loop = true; s.loopStart = 0.2; s.loopEnd = 0.2 + tour; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.62, t + 0.12); s.connect(g).connect(a.destination); s.start(t, 0.25); piste = { s, g };
}
document.addEventListener("visibilitychange", () => { if (piste) piste.g.gain.value = document.hidden ? 0 : 0.62; });

// ---------- la partie ----------
const PV = 5600, SEUILS = [1, 2 / 3, 1 / 3];
let aide = 0, dernière = null;                        // aide : une défaite, un combat un peu plus doux
const phaseDe = (pv) => (pv > j.max * SEUILS[1] ? 1 : pv > j.max * SEUILS[2] ? 2 : 3);
function animer_(n, fondu = 0.22, vite = 1) { const a = actions[n]; if (!a) return; if (dernière === a && a.loop === THREE.LoopRepeat) { a.timeScale = vite; return; } a.reset(); a.timeScale = vite; a.setEffectiveWeight(1).play(); if (dernière && dernière !== a) dernière.crossFadeTo(a, fondu, false); dernière = a; }
export function entrer({ elle, son, fin, depuis = 1, jetée = null }) {
  avecSon = son; const coeurs = 5 + Math.min(2, aide), max = PV * (1 - 0.14 * Math.min(3, aide));
  j = { elle, fin, coeurs, coeursMax: coeurs, max, pv: max * SEUILS[depuis - 1], phase: depuis, p: new V(0, 0, -4), cap: 0, état: "entrée", t: 0, prochain: 1.4, suite: [], intouchable: 0, recul: new V(), secousse: 0, objets: [], faible: 0, lent: 1 - 0.07 * Math.min(3, aide), dit: new Set(), minute: 0, fumée: 0, vit: new V(), avantP: new V(0, 0, 6.5) };
  elle.position.set(0, 0, 6.5); elle.rotation.y = Math.PI; monde.add(elle); if (jetée) { j.jetée = 0; j.t = -1.15; jetée(); }
  boss.visible = true; boss.scale.setScalar(1); boss.position.copy(j.p); boss.rotation.y = 0; mixer.stopAllAction(); dernière = null; if (jetée) animer_("repos", 0); else rugir();
  ombre.visible = true; $("duel").hidden = false; $("duel").className = "p" + depuis; tableau(); musique(depuis);
  for (const m of lueurs) m.emissiveIntensity = m.userData.i;
}
function rugir() { animer_("rugit", 0.15, 0.75); jouer("rugit", 0.9); }
export const enCours = () => !!j;
export function quitter() { if (!j) return; for (const o of j.objets) o.fini?.(); j = null; $("duel").hidden = true; annonce(""); lumCoeur.visible = ombre.visible = false; musique(0); }
function tableau() {
  $("duel").querySelector("i").style.width = Math.max(0, j.pv / j.max * 100) + "%";
  $("duel").querySelector("p").innerHTML = Array.from({ length: j.coeursMax }, (_, k) => `<svg viewBox="0 0 24 22" class="${k < j.coeurs ? "" : "vide"}"><path d="M12 21 2.6 11.6A5.9 5.9 0 0 1 11 3.4l1 1 1-1a5.9 5.9 0 0 1 8.4 8.2z"/></svg>`).join("");
}
let finAnnonce = 0;
function annonce(t, durée = 2.2) { const b = $("duel").querySelector("em"); b.textContent = t; b.classList.toggle("la", !!t); clearTimeout(finAnnonce); if (t) finAnnonce = setTimeout(() => b.classList.remove("la"), durée * 1000); }
const unefois = (clé_, t) => { if (!j.dit.has(clé_)) { j.dit.add(clé_); annonce(t, 2.6); } };

// où elle vise, ce que ses rayons lui font
const poitrine = new V();
export function visée() { if (!j || !coeurOs) return null; coeurOs.getWorldPosition(poitrine); return poitrine; }
export function toucher(dégâts, point) {
  if (!j || ["entrée", "change", "mort", "perdu"].includes(j.état)) return 0;
  const n = j.faible > 0 ? dégâts * 2 : dégâts; j.pv -= n; gerbe(point, j.faible > 0 ? 9 : 4, 3.4);
  const ph = phaseDe(j.pv);
  if (j.pv <= 0) mourir(); else if (ph !== j.phase) changer(ph);
  tableau(); return n;
}
function blesser(depuis_, force = 9) {
  if (j.intouchable > 0 || ["mort", "perdu", "change"].includes(j.état)) return;
  j.coeurs--; j.intouchable = 1.3; j.secousse = 0.5; jouer("blesse", 0.8); if (navigator.vibrate) navigator.vibrate(90);
  j.recul.set(j.elle.position.x - depuis_.x, 0, j.elle.position.z - depuis_.z).normalize().multiplyScalar(force);
  const d = $("duel"); d.classList.remove("aie"); void d.offsetWidth; d.classList.add("aie"); tableau();
  if (j.coeurs <= 0) { j.état = "perdu"; j.t = 0; vider(); animer_("rugit", 0.2, 0.7); jouer("rugit", 0.8, 0.85); musique(0); aide++; }
}
function vider() { for (const o of j.objets) o.fini?.(); j.objets = []; j.faible = 0; }
function changer(ph) {
  vider(); j.phase = ph; j.pv = j.max * SEUILS[ph - 1]; j.état = "change"; j.t = 0; animer_("rugit", 0.15, 0.7); jouer("rugit", 1); jouer("cloche", 0.6); musique(ph); $("duel").className = "p" + ph; j.secousse = 0.6; gerbe(j.p.clone().setY(3), 60, 9);
  if (j.coeurs < j.coeursMax) { j.coeurs++; jouer("coeur", 0.7); }
  annonce(ph === 2 ? "La forge se réveille" : "Minuit approche");
}
function mourir() { vider(); j.pv = 0; j.état = "mort"; j.t = 0; j.coups = 0; animer_("mort", 0.15, 0.62); jouer("chute", 1); musique(0); j.secousse = 0.8; gerbe(j.p.clone().setY(3.4), 120, 11); annonce(""); }

// ---------- ses attaques ----------
const plusTard = (dans, faire) => j.suite.push({ t: dans, faire });
function attaquer() {
  const d = Math.hypot(j.elle.position.x - j.p.x, j.elle.position.z - j.p.z), L = j.phase === 1 ? ["lance", "lance", "tourne"] : j.phase === 2 ? ["frappe", "frappe", "engrenages", "lance", "tourne"] : ["charge", "charge", "frappe", "engrenages", "lance"];
  let n = L[Math.floor(hasard() * L.length)]; if (d < 4.6 && j.phase < 3 && hasard() < 0.7) n = "tourne"; if (n === "tourne" && d > 6.5) n = "lance"; if (n === j.avant && hasard() < 0.6) n = L.find((x) => x !== n && x !== "tourne") || n;
  j.avant = n; j.état = n; j.t = 0; ATTAQUES[n]();
}
const ATTAQUES = {
  lance() {                                          // il arrache des cadeaux au tas et les jette là où elle va
    animer_("lance", 0.2, 1.15); unefois("lance", "Sors des cercles !");
    const n = [0, 3, 4, 5][j.phase];
    for (let k = 0; k < n; k++) plusTard(1.25 + k * 0.2, () => {
      const e = j.elle.position, a = hasard() * TAU, r = k === 0 ? 0.3 : 0.9 + hasard() * 2.4, av = [0.95, 0.35, 1.25, 0.7, 1.0][k] / j.lent, but = new V(e.x + j.vit.x * av + Math.cos(a) * r, 0, e.z + j.vit.z * av + Math.sin(a) * r); if (but.length() > BORD) but.setLength(BORD);
      const o = colis(), m = marque(), de = mainOs.getWorldPosition(new V()), T = 1.15 / j.lent; o.visible = m.visible = true; m.position.set(but.x, 0.05, but.z); jouer("lance", 0.35, 0.9 + hasard() * 0.3); let t = 0;
      j.objets.push({ avancer(dt) {
        t += dt; const f = t / T; m.scale.setScalar(3.9 * Math.min(1, 0.35 + f)); m.rotation.y += dt; m.material.opacity = 0.5 + 0.5 * f;
        if (f < 1) { o.position.lerpVectors(de, but, f); o.position.y = de.y * (1 - f) + 4.2 * 4 * f * (1 - f) * 0.62 + 0.3; o.rotation.x += dt * 7; o.rotation.z += dt * 5; return; }
        gerbe(but.clone().setY(0.4), 26, 7); jouer("boum", 0.5, 0.9 + hasard() * 0.25); j.secousse = Math.max(j.secousse, 0.18);
        if (Math.hypot(j.elle.position.x - but.x, j.elle.position.z - but.z) < 1.9 && j.elle.position.y < 1.3) blesser(but); this.fini(); return true;
      }, fini() { o.visible = m.visible = false; } });
    });
    plusTard(2.9, repos);
  },
  tourne() {                                         // un grand tour de griffes : s'éloigner, ou sauter au bon moment
    animer_("tourne", 0.2, 0.72); unefois("tourne", "Recule, ou saute !"); const m = marque(); m.visible = true; let t = 0, fait = false;
    j.objets.push({ avancer(dt) { t += dt; m.position.set(j.p.x, 0.05, j.p.z); m.scale.setScalar(9.6); m.rotation.y -= dt * 2; m.material.opacity = Math.min(1, t * 1.4) * (t > 1.15 ? 0.4 : 1);
      if (t > 1.02 && !fait) { fait = true; jouer("lance", 0.8, 0.6); jouer("impact", 0.35, 1.5); }
      if (t > 1.05 && t < 1.55 && j.elle.position.y < 0.75 && Math.hypot(j.elle.position.x - j.p.x, j.elle.position.z - j.p.z) < 4.7) blesser(j.p, 12);
      if (t > 1.6) { this.fini(); return true; } }, fini() { m.visible = false; } });
    plusTard(2.7, repos);
  },
  frappe() {                                         // le poing levé, puis le sol : une onde de feu qu'il faut sauter ; son cœur reste ouvert un instant
    animer_("frappe", 0.18, 0.95); unefois("frappe", "Saute par-dessus l'onde !");
    const coup = () => { const o = onde(); let r = 1.2; o.visible = true; const c = new V(j.p.x + Math.sin(j.cap) * 2.4, 0, j.p.z + Math.cos(j.cap) * 2.4); o.position.copy(c); jouer("impact", 0.9); j.secousse = 0.55; gerbe(c.clone().setY(0.3), 50, 8);
      j.objets.push({ avancer(dt) { const avant = r; r += (j.phase === 3 ? 11 : 9.6) * j.lent * dt; o.scale.set(r, 1, r); const d = Math.hypot(j.elle.position.x - c.x, j.elle.position.z - c.z);
        if (d > avant - 0.35 && d < r + 0.35 && j.elle.position.y < 0.42) blesser(c); if (r > 24) { this.fini(); return true; } }, fini() { o.visible = false; } }); };
    plusTard(1.86, coup); if (j.phase === 3) plusTard(2.42, coup);
    plusTard(2.0, () => { ouvrir(1.9); actions.frappe.timeScale = 0.12; }); plusTard(3.9, () => { actions.frappe.timeScale = 1; }); plusTard(4.6, repos);
  },
  engrenages() {                                     // trois roues traversent l'arène, chacune annoncée par sa voie
    animer_("rugit", 0.2, 0.9); jouer("rugit", 0.4, 1.3); unefois("engrenages", "Écarte-toi des voies !");
    const e = j.elle.position, a0 = hasard() * TAU; jouer("engrenage", 0.7);
    for (let k = 0; k < 3; k++) {
      const a = a0 + (k - 1) * 0.95, sens = new V(-Math.cos(a), 0, -Math.sin(a)), vise = new V(e.x * 0.85 + j.vit.x * 0.7, 0, e.z * 0.85 + j.vit.z * 0.7).addScaledVector(new V(-sens.z, 0, sens.x), (k - 1) * 2.4), de = vise.clone().addScaledVector(sens, -15), o = roue(), m = voie(); let t = -k * 0.35, bruit = false;
      m.visible = true; m.position.set(vise.x, 0.055, vise.z); m.rotation.y = Math.atan2(sens.x, sens.z) + Math.PI; m.scale.set(1.9, 1, 30); m.material.map.repeat.set(1, 9);
      j.objets.push({ avancer(dt) { t += dt; m.material.map.offset.y -= dt * 1.6; m.material.opacity = t < 0 ? 0.35 : Math.min(1, 0.5 + t * 0.5); if (t < 1.25) return;
        if (!bruit) { bruit = true; jouer("engrenage", 0.35, 1.2); }
        const s = (t - 1.25) * 12.5 * j.lent; o.visible = true; o.position.copy(de).addScaledVector(sens, s); o.position.y = 1.12; o.rotation.y = Math.atan2(sens.x, sens.z) - Math.PI / 2; o.userData.r.rotation.z -= dt * 11; if (hasard() < 0.5) gerbe(o.position.clone().setY(0.1), 1, 2.5);
        const vx = j.elle.position.x - o.position.x, vz = j.elle.position.z - o.position.z, long = vx * sens.x + vz * sens.z, lat = Math.abs(-vx * sens.z + vz * sens.x);
        if (Math.abs(long) < 1.15 && lat < 0.72 && j.elle.position.y < 2) blesser(o.position); if (s > 30) { this.fini(); return true; } }, fini() { o.visible = m.visible = false; } });
    }
    plusTard(j.phase === 3 ? 2.0 : 2.8, repos);
  },
  charge() {                                         // il se jette tout droit et s'écrase contre la rambarde
    animer_("rugit", 0.15, 1.5); jouer("rugit", 0.6, 1.2); unefois("charge", "Écarte-toi au dernier moment !"); const m = voie(); m.visible = true; let t = 0, cap = j.cap, parti = false; const T = 1.15 / j.lent;
    j.objets.push({ avancer(dt) { t += dt;
      if (t < T - 0.24) { cap = angleVers(j.p, new V(j.elle.position.x + j.vit.x * 0.3, 0, j.elle.position.z + j.vit.z * 0.3)); } j.cap += écart(j.cap, cap) * Math.min(1, dt * 9);
      const s = new V(Math.sin(cap), 0, Math.cos(cap)); m.position.set(j.p.x + s.x * 11, 0.055, j.p.z + s.z * 11); m.rotation.y = cap + Math.PI; m.scale.set(2.6, 1, 22); m.material.map.repeat.set(1, 6); m.material.map.offset.y -= dt * 2.4; m.material.opacity = parti ? 0.3 : 0.4 + 0.6 * Math.min(1, t / T);
      if (t < T) return; if (!parti) { parti = true; animer_("court", 0.12, 1.3); jouer("lance", 0.9, 0.5); }
      j.p.addScaledVector(s, 17 * j.lent * dt); if (hasard() < 0.7) gerbe(j.p.clone().setY(0.2), 2, 3); if (Math.hypot(j.elle.position.x - j.p.x, j.elle.position.z - j.p.z) < 1.75 && j.elle.position.y < 2.2) blesser(j.p, 13);
      if (Math.hypot(j.p.x, j.p.z) > 9.9 && j.p.dot(s) > 0) { j.p.setLength(9.9); this.fini(); jouer("impact", 1); j.secousse = 0.8; gerbe(j.p.clone().setY(2.5), 60, 9); animer_("genou", 0.12); ouvrir(3.4); plusTard(3.4, () => animer_("relève", 0.2, 1.4)); plusTard(5.0, repos); return true; }
    }, fini() { m.visible = false; } });
  },
};
function ouvrir(durée) { j.faible = durée; jouer("ouvert", 0.7); unefois("coeur", "Son cœur est ouvert : tire !"); }
function repos() { if (!["mort", "perdu", "change"].includes(j.état)) { j.état = "marche"; j.t = 0; j.prochain = (j.phase === 1 ? 1.1 : j.phase === 2 ? 0.7 : 0.35) / j.lent + hasard() * 0.5; } }

// ---------- à chaque image ----------
export function limiter(p) {                         // elle reste sur la plateforme et ne le traverse pas
  const r = Math.hypot(p.x, p.z); if (r > BORD) { p.x *= BORD / r; p.z *= BORD / r; }
  if (!j || j.état === "mort") return; const dx = p.x - j.p.x || 0.05, dz = p.z - j.p.z, d = Math.hypot(dx, dz); if (d < 1.35 && j.état !== "charge") { p.x = j.p.x + dx / d * 1.35; p.z = j.p.z + dz / d * 1.35; }
}
export const capVersLui = () => (j ? angleVers(j.elle.position, j.p) + Math.PI : 0);      // la caméra se cale derrière elle, face à lui
export const figée = () => !!j && (j.état === "perdu" || (j.état === "entrée" && j.t < 1.4));
export function avancer(dt, t) {
  if (!j) return; if (j.t < 0 && j.t + dt >= 0) rugir(); j.t += dt; j.intouchable -= dt; j.faible -= dt; j.secousse = Math.max(0, j.secousse - dt * 1.4);
  const e = j.elle.position;
  const vx = (e.x - j.avantP.x) / Math.max(dt, 0.001), vz = (e.z - j.avantP.z) / Math.max(dt, 0.001); j.vit.x += (vx - j.vit.x) * Math.min(1, dt * 5); j.vit.z += (vz - j.vit.z) * Math.min(1, dt * 5); j.avantP.copy(e);      // sa course, pour viser là où elle va
  if (j.recul.lengthSq() > 0.1) { e.addScaledVector(j.recul, dt); j.recul.multiplyScalar(Math.max(0, 1 - dt * 7)); limiter(e); }
  j.elle.visible = !(j.intouchable > 0 && Math.floor(t * 15) % 2) || j.état === "perdu";
  if (j.jetée !== undefined) { j.jetée += dt; if (j.jetée > 0.34) { j.jetée = undefined; jouer("impact", 0.8); gerbe(new V(e.x, 0.1, e.z), 26, 4); j.secousse = 0.7; } }      // il vient de la jeter là
  // les actions prévues, puis tout ce qui vole, roule ou brûle
  const S = j.suite; j.suite = []; for (const s of S) { s.t -= dt; if (["mort", "perdu", "change"].includes(j.état)) continue; if (s.t <= 0) s.faire(); else j.suite.push(s); }
  const O = j.objets; j.objets = []; for (const o of O) { if (["mort", "perdu", "change"].includes(j.état)) { o.fini?.(); continue; } if (!o.avancer(dt)) j.objets.push(o); }
  // lui
  const d = Math.hypot(e.x - j.p.x, e.z - j.p.z), vers = angleVers(j.p, e);
  if (j.état === "entrée" && j.t > 2.1) repos();
  if (j.état === "change" && j.t > 2.3) { j.état = "entrée"; repos(); }
  if (j.état === "marche") {
    j.cap += écart(j.cap, vers) * Math.min(1, dt * 3.4); const avance = d > (j.phase === 1 ? 5.2 : 4.4);
    if (avance) { const v = (j.phase === 3 ? 3.4 : 2.5) * j.lent; j.p.x += Math.sin(j.cap) * v * dt; j.p.z += Math.cos(j.cap) * v * dt; if (Math.hypot(j.p.x, j.p.z) > 9.4) j.p.setLength(9.4); }
    animer_(avance ? "marche" : "repos", 0.3, avance ? (j.phase === 3 ? 1.3 : 0.95) : 1); if ((j.prochain -= dt) <= 0) attaquer();
  } else if (["lance", "tourne", "engrenages", "entrée"].includes(j.état) || (j.état === "frappe" && j.t < 1.5)) j.cap += écart(j.cap, vers) * Math.min(1, dt * (j.état === "tourne" ? 1 : 2.6));
  boss.position.copy(j.p); boss.rotation.y = j.cap; mixer.update(dt);
  ombre.position.set(j.p.x, 0.045, j.p.z); ombre.scale.setScalar(5.2);
  // la mort : il s'éteint morceau par morceau pendant que l'horloge sonne minuit
  if (j.état === "mort") {
    const f = Math.max(0, 1 - j.t / 4.2); lueurs.forEach((m, k) => { m.emissiveIntensity = m.userData.i * Math.max(0, Math.min(1, f * 1.6 - k * 0.08)) * (hasard() < 0.85 ? 1 : 0.2); });
    if (j.t > 1 + j.coups * 1.05 && j.coups < 4) { j.coups++; jouer("cloche", 0.7); } if (j.t < 3 && hasard() < 0.4) gerbe(poitrine.clone(), 4, 4);
    if (j.t > 5.4) { aide = 0; const fin = j.fin; quitter(); fin(true); return; }
  } else { const b = (0.85 + 0.25 * Math.sin(t * (2 + j.phase * 2))) * (j.phase === 3 ? 1.5 : 1) * (j.faible > 0 ? 1.7 : 1); for (const m of lueurs) m.emissiveIntensity = m.userData.i * b; }
  if (j.état === "perdu" && j.t > 1.7) { const { fin, phase } = j; quitter(); fin(false, phase); return; }
  // en phase 3 son manteau brûle ; quand son cœur est ouvert, il flambe
  if (j.phase === 3 && j.état !== "mort" && (j.fumée -= dt) < 0) { j.fumée = 0.05; gerbe(new V(j.p.x + (hasard() - 0.5) * 2.4, 0.5 + hasard() * 3.4, j.p.z + (hasard() - 0.5) * 2.4), 1, 1.4, 1.8); }
  visée(); lumCoeur.visible = j.faible > 0; if (j.faible > 0) { lumCoeur.position.copy(poitrine); lumCoeur.scale.setScalar(2.6 + Math.sin(t * 16) * 0.5); }
  décorVivant(dt, t);
}
function décorVivant(dt, t) {
  const vite = j ? [1, 1, 1.9, 3.6][j.phase] : 0.5, reste = j ? j.pv / j.max : 0;
  for (const r of roues) r.o.rotateOnWorldAxis(r.axe, r.v * vite * dt);
  if (j) { j.minute += (((j.phase === 3 ? 0.10 : 0.55) * reste) - j.minute) * Math.min(1, dt * 2); for (const a of aiguilles) a.o.setRotationFromAxisAngle(a.axe, (a.genre === "minute" ? 1 : 0.35) * -j.minute); }      // plus il faiblit, plus il est tard
  const s = 0.8 + 0.2 * Math.sin(t * 2.1) * Math.sin(t * 0.9) + (j?.phase === 3 ? 0.25 : 0); for (const m of feux) m.color.copy(m.userData.c).multiplyScalar(s); lumForge.intensity = 60 * s;
  if (hasard() < 0.35) { const a = hasard() * TAU, r = 12.5 + hasard() * 6; const k = eK = (eK + 1) % NE; eP.set([Math.cos(a) * r, -3, Math.sin(a) * r], k * 3); eV[k].set(0, 4 + hasard() * 3, 0); eT[k] = 2.6; }
  for (let k = 0; k < NE; k++) { if (eT[k] <= 0) continue; eT[k] -= dt; if (eT[k] <= 0) { eP[k * 3 + 1] = -99; continue; } eV[k].y -= (eT[k] > 1.3 ? 0.4 : 7) * dt; eP[k * 3] += eV[k].x * dt; eP[k * 3 + 1] += eV[k].y * dt; eP[k * 3 + 2] += eV[k].z * dt; }
  geoE.attributes.position.needsUpdate = true;
}
const œil = new V(), regard = new V();
export function cadrer(camera, elle, devant, plongée) {        // derrière elle, un peu au-dessus, les deux dans l'image
  const recul = 8.4 * Math.cos(plongée), P = elle.position; camera.position.set(P.x - devant.x * recul, Math.max(0.6, 2.3 + 8.4 * Math.sin(plongée)), P.z - devant.z * recul);
  const r = Math.hypot(camera.position.x, camera.position.z); if (r > 19) { camera.position.x *= 19 / r; camera.position.z *= 19 / r; }
  if (j && j.t < 0) { const s = j.secousse * j.secousse * 0.5; camera.position.set(P.x + 1.5 + (hasard() - 0.5) * s, 1.15 + (hasard() - 0.5) * s, P.z - 3.9 + (j.t + 1.15) * 0.5); camera.lookAt(P.x, 0.95, P.z); return; }      // elle retombe sur la plateforme, avant qu'il ne rugisse
  if (!j) return; const k = Math.min(0.45, 3.4 / Math.max(1, P.distanceTo(j.p))); regard.lerpVectors(P, j.p, k); regard.y = 2.3;
  if (j.état === "entrée" && j.t < 1.6) { const f = 1 - j.t / 1.6, s = f * f * (3 - 2 * f); œil.set(j.p.x + 1.6, 3.3, j.p.z + 5.6); camera.position.lerp(œil, s); regard.lerp(poitrine.clone().setY(4.2), s); }
  if (j.état === "mort") { const f = Math.min(1, j.t / 1.8); regard.lerp(j.p.clone().setY(1.4), f * 0.8); }
  if (j.secousse > 0) { const s = j.secousse * j.secousse * 0.8; camera.position.x += (hasard() - 0.5) * s; camera.position.y += (hasard() - 0.5) * s; }
  camera.lookAt(regard);
}
export const jingle = (n, v, vite) => { const avant = avecSon; avecSon = true; jouer(n, v, vite); avecSon = avant; };
export const corps = () => boss;                      // pour la scène où son bras sort du tableau
export const pause = () => { mixer.stopAllAction(); dernière = null; animer_("repos", 0); mixer.update(0.01); };
export const essai = { j: () => j, get aide() { return aide; }, blesser, attaque: (n) => { j.suite = []; vider(); j.état = n; j.t = 0; ATTAQUES[n](); } };       // pour les essais automatiques
