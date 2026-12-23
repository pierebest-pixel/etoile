import * as lumières from "./lumieres.js";
import * as THREE from "three";
import { GLTFLoader } from "./lib/loaders/GLTFLoader.js";
import { scene, camera, renderer, grottes, obstacles, allumer, animer, cible, LIMITE } from "./decor.js";
import { salle, SALLE, TABLEAU, toileVide, cinématique, animerCiné } from "./salle.js";
import { décorerSalle, animerNoël } from "./noel.js";
import * as musée from "./musee.js";
import * as rencontre from "./rencontre.js";
import * as grinch from "./grinch.js";
import * as lutin from "./lutin.js";
import * as toit from "./toit.js";
import * as forge from "./forge.js";
import * as prise from "./prise.js";
import { combat } from "./combat.js";
import { ambiance } from "./ambiance.js";
import * as course from "./course.js";
import * as cadeaux from "./cadeaux.js";
import { sauteuse, GRAVITÉ, ÉLAN } from "./saut.js";
import { habiller } from "./personnages.js";

const T = window.TEXTES;
const $ = (id) => document.getElementById(id);
const vues = new Set(JSON.parse(localStorage.getItem("clairiere:vues") || "[]"));
allumer(vues);

// ---------- personnages ----------
const horloge = new THREE.Clock();
let elle, lui;
function poser(obj, hauteur) {            // met le modèle à l'échelle, pieds au sol, dans un groupe
  const b = new THREE.Box3().setFromObject(obj);
  const k = hauteur / (b.max.y - b.min.y);
  obj.scale.multiplyScalar(k);
  obj.position.y -= b.min.y * k;
  habiller(obj);
  const g = new THREE.Group();
  g.add(obj);
  scene.add(g);
  return g;
}
const loader = new GLTFLoader();
const [gElle, gLui, gArme] = await Promise.all([loader.loadAsync("elle.glb"), loader.loadAsync("lui.glb"), loader.loadAsync("arme.glb")]);
elle = poser(gElle.scene, 1.72);
const départ = new URLSearchParams(location.search);   // ?x=..&z=.. : point de départ, pour les captures
elle.position.set(+départ.get("x") || 0, 0, +départ.get("z") || 8.5);
// Chaque personnage a ses animations, nommées dans le fichier. « jouer » installe une animation de fond qui tourne en boucle ;
// « geste » en joue une seule fois par-dessus (un salut, un rire), puis le fond reprend. Le visage cligne et sourit tout seul.
function animateur(gltf) {
  const mixer = new THREE.AnimationMixer(gltf.scene), actions = {}, visages = [];
  for (const clip of gltf.animations) actions[clip.name] = mixer.clipAction(clip);
  gltf.scene.traverse((o) => { if (o.morphTargetDictionary) visages.push(o); });
  let courante = null, enGeste = null, clin = 0, prochainClin = 2 + Math.random() * 3, sourire = 0;
  const passer = (a) => {
    if (a === courante) return;
    if (courante) { a.reset().fadeIn(0.25).play(); courante.fadeOut(0.25); }
    else a.reset().play();      // la toute première : sans fondu, sinon on voit un instant la pose bras en croix
    courante = a;
  };
  mixer.addEventListener("finished", (e) => { if (e.action === enGeste) enGeste = null; });
  return {
    mixer,
    jouer(nom) { const a = actions[nom]; if (a && !enGeste) { a.setLoop(THREE.LoopRepeat, Infinity); passer(a); } },
    geste(nom) {
      const a = actions[nom];
      if (!a || enGeste) return;
      a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true;
      enGeste = a; passer(a);
    },
    couper() { enGeste = null; },
    apprendre(clips) { for (const c of clips) actions[c.name] = mixer.clipAction(c); },      // des gestes chargés plus tard, pour une scène
    forcer(nom, { vite = 1, une = false, fondu = 0.2, départ = 0 } = {}) {
      const a = actions[nom]; if (!a) return; a.reset(); a.setLoop(une ? THREE.LoopOnce : THREE.LoopRepeat, une ? 1 : Infinity); a.clampWhenFinished = une; a.timeScale = vite; a.time = départ; a.setEffectiveWeight(1).fadeIn(fondu).play();
      if (courante && courante !== a) courante.fadeOut(fondu); courante = a; enGeste = une ? a : null;
    },
    libérer() { enGeste = null; },
    rythme(nom, k) { if (actions[nom]) actions[nom].timeScale = k; },   // accélère une animation
    vivre(dt, sourit) {
      mixer.update(dt);
      prochainClin -= dt;
      if (prochainClin < 0) { clin = 0.16; prochainClin = 2.2 + Math.random() * 3.5; }
      clin = Math.max(0, clin - dt);
      sourire += (+sourit - sourire) * Math.min(1, dt * 3);
      for (const v of visages) {
        const d = v.morphTargetDictionary;
        if (d.Clignement !== undefined) v.morphTargetInfluences[d.Clignement] = clin > 0 ? Math.sin(Math.PI * (1 - clin / 0.16)) : 0;
        v.morphTargetInfluences[d.Sourire] = Math.max(0, sourire);
        v.morphTargetInfluences[d.Peine] = v.morphTargetInfluences[d.Surprise] = Math.max(0, -sourire);      // le sourire à l'envers : la peur
      }
    },
  };
}
const animElle = animateur(gElle), animLui = animateur(gLui);
animElle.rythme("course", 1.74);
animElle.rythme("sprint", 1.25);   // la foulée suit la vitesse, sinon les pieds glissent
animElle.jouer("repos");
animLui.jouer("repos");
lui = poser(gLui.scene, 1.86);
lui.position.set(-2.4, 0, 2.2);
$("chargement").hidden = true;

// ---------- l'arme : rangée dans l'étui de sa cuisse gauche, puis en main quand elle vise ----------
const arme = gArme.scene;
arme.traverse((o) => { o.castShadow = true; if (o.isMesh) for (const m of [].concat(o.material)) m.metalness = Math.min(m.metalness, 0.3); });
const os = (nom) => { let r = null; gElle.scene.traverse((o) => { if (o.isBone && o.name === nom) r = o; }); return r; };
const cuisse = os("ThighL"), main = os("HandL");
const prises = {};                        // où tient l'arme : dans l'étui, ou dans la main
{
  // Elle est encore bras en croix, immobile : c'est le moment de mesurer où poser l'arme sur chaque os.
  elle.updateWorldMatrix(true, true);
  const k = gElle.scene.scale.x, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const poserArme = (parent, position, bx, by, bz, taille = 1) => {
    arme.position.copy(position);
    arme.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(bx, by, bz));
    arme.scale.setScalar(k * taille);
    scene.add(arme);
    parent.attach(arme);
    return { parent, p: arme.position.clone(), q: arme.quaternion.clone(), s: arme.scale.clone() };
  };
  // dans l'étui : canon vers le bas, crosse qui dépasse vers l'arrière ; un peu penchée comme la cuisse, et réduite, car l'étui du dessin est petit
  prises.étui = poserArme(cuisse, gElle.scene.localToWorld(V(0.207, 0.708, 0.045)), V(0.9928, -0.1197, 0), V(0, 0, 1), V(-0.1197, -0.9928, 0), 0.74);
  // dans la main gauche : canon dans l'axe du bras, dessus de l'arme côté pouce, la crosse au creux de la paume
  prises.main = poserArme(main, main.getWorldPosition(V()).add(V(0.109 * k, -0.033 * k, 0.066 * k)), V(0, 1, 0), V(0, 0, 1), V(1, 0, 0));
}
let enMain = true;
function tenir(où) {
  const t = prises[où];
  t.parent.add(arme);
  arme.position.copy(t.p); arme.quaternion.copy(t.q); arme.scale.copy(t.s);
  enMain = où === "main";
}
tenir("étui");
// Le tir se joue avec les deux bras seulement : on ne garde que leurs os dans les quatre animations de l'arme,
// pour que les jambes et le buste continuent de marcher, de courir ou de respirer en dessous.
const BRAS_GAUCHE = /^(Clavicle|UpperArm|Forearm|Hand|Phalange_\d_\d)[LR]\./;
const brasSeul = (nom, boucle) => {
  const c = gElle.animations.find((a) => a.name === nom).clone();
  c.tracks = c.tracks.filter((t) => BRAS_GAUCHE.test(t.name));
  const a = animElle.mixer.clipAction(c);
  a.setLoop(boucle ? THREE.LoopRepeat : THREE.LoopOnce, boucle ? Infinity : 1);
  return a;
};
const actVise = brasSeul("vise", true), actTir = brasSeul("tir", false), actDég = brasSeul("degaine", false), actRen = brasSeul("rengaine", false);
for (const a of [actDég, actRen]) a.clampWhenFinished = true;
// rangée -> dégaine (la main va à l'étui, sort l'arme, l'autre main la rejoint) -> vise -> rengaine -> rangée
let état = "rangée", tÉtat = 0, brasCourant = null;
const DURÉE_GESTE = 16 / 30;
function passer(vers) {
  état = vers; tÉtat = 0;
  brasCourant = { dégaine: actDég, vise: actVise, rengaine: actRen }[vers] || null;
  for (const a of [actVise, actDég, actRen]) if (a !== brasCourant) a.setEffectiveWeight(0);
  if (brasCourant) brasCourant.reset().setEffectiveWeight(0).play();
}

// ---------- cibles : des pointes de glace qui encaissent 20 points par rayon ----------
const PV_MAX = 60, DÉGÂTS = 20;
const cibles = [[-9, -6], [9, -6], [-12.5, 3], [12.5, 3], [-5, -11.5], [5, -11.5]].map(([x, z]) => {
  const groupe = cible(x, z), barre = document.createElement("div"), jauge = document.createElement("i");
  barre.className = "pv"; barre.hidden = true; barre.append(jauge); document.body.append(barre);
  const obstacle = { x, z, r: 1 };
  obstacles.push(obstacle);
  return { groupe, centre: new THREE.Vector3(x, 0.75, z), rayon: 0.95, pv: PV_MAX, retour: 0, barre, jauge, obstacle };
});
const texEclat = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.3, "rgba(190,240,255,.6)"); g.addColorStop(1, "rgba(120,220,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const lumière = (opts) => new THREE.SpriteMaterial({ map: texEclat, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, ...opts });
// Un rayon : un trait de lumière de la bouche du canon jusqu'à l'impact, qui s'éteint en un dixième de seconde.
const rayons = Array.from({ length: 5 }, () => {
  const g = new THREE.Group(), geo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  const dedans = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, fog: false }));
  const dehors = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x4fdcff, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  dedans.scale.set(0.018, 0.018, 1); dehors.scale.set(0.07, 0.07, 1);
  const bouche = new THREE.Sprite(lumière({ color: 0xbff3ff })), impact = new THREE.Sprite(lumière({ color: 0xbff3ff }));
  g.add(dedans, dehors); g.visible = false; bouche.visible = impact.visible = false;
  scene.add(g, bouche, impact);
  return { g, dedans, dehors, bouche, impact, vie: 0 };
});
const éclats = [];                        // gerbes de glace quand une cible cède
function gerbe(centre) {
  const n = 46, p = new Float32Array(n * 3), v = [];
  for (let i = 0; i < n; i++) { p.set([centre.x, centre.y, centre.z], i * 3); v.push(new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 + 0.2, Math.random() - 0.5).multiplyScalar(5.5)); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: texEclat, size: 0.55, color: 0xcff4ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  pts.frustumCulled = false; scene.add(pts);
  éclats.push({ pts, v, vie: 0.9 });
}
function chiffre(point, texte) {            // le « −20 » qui s'envole de l'impact
  const e = document.createElement("div");
  e.className = "degat"; e.textContent = texte;
  const q = point.clone().project(camera);
  e.style.left = (q.x + 1) / 2 * innerWidth + "px"; e.style.top = (1 - q.y) / 2 * innerHeight + "px";
  document.body.append(e);
  setTimeout(() => e.remove(), 800);
}
let libre = 0;
function tirer(direction) {
  const départ = arme.localToWorld(new THREE.Vector3(0, 0.022, 0.185)), dir = direction.clone();
  // elle vise un peu pour elle : si une cible est presque dans l'axe, le rayon part vers elle
  const visables = lieu === "dehors" ? cibles : [];
  const lui_ = lieu === "forge" ? forge.visée() : null;             // dans la forge, elle vise son cœur
  if (lui_) dir.copy(lui_).sub(départ).normalize();
  let mieux = null, angle = 0.26;
  for (const c of visables) {
    if (c.pv <= 0) continue;
    const vers = c.centre.clone().sub(départ), d = vers.length(), a = vers.normalize().angleTo(direction);
    if (d < 45 && a < angle) { angle = a; mieux = vers; }
  }
  if (mieux) dir.copy(mieux);
  let portée = lieu === "dehors" ? 45 : 22, touchée = null;
  for (const c of visables) {
    if (c.pv <= 0) continue;
    const t = c.centre.clone().sub(départ).dot(dir);
    if (t > 0 && t < portée && départ.clone().addScaledVector(dir, t).distanceTo(c.centre) < c.rayon) { portée = t - c.rayon * 0.5; touchée = c; }
  }
  if (lui_) portée = Math.max(0.5, lui_.distanceTo(départ) - 0.55);
  const fin = départ.clone().addScaledVector(dir, portée), r = rayons[libre++ % rayons.length];
  r.g.position.copy(départ); r.g.lookAt(fin); r.g.scale.set(1, 1, portée); r.g.visible = true; r.vie = 0.13;
  r.bouche.position.copy(départ); r.bouche.visible = true;
  r.impact.position.copy(fin); r.impact.visible = !!touchée;
  actTir.reset().setEffectiveWeight(70).play();
  if (lui_) { const n = forge.toucher(DÉGÂTS, fin); r.impact.visible = !!n; if (n) chiffre(fin, "−" + n); }
  if (touchée) {
    touchée.pv -= DÉGÂTS;
    chiffre(fin, "−" + DÉGÂTS);
    if (touchée.pv <= 0) { touchée.groupe.visible = false; touchée.obstacle.r = 0; touchée.retour = 14; gerbe(touchée.centre); }
  }
}

// ---------- commandes : le joystick de gauche la déplace, un doigt ailleurs sur l'écran tourne la caméra ; à droite : sauter, sprinter, tirer ----------
const dir = new THREE.Vector2();          // déplacement voulu : x = vers la droite de l'écran, y = vers le fond
const corps = sauteuse(elle);
let enAir = false, élan = 0;                // le saut
let force = 0;                            // de 0 à 1 : joystick à peine poussé = elle marche, à fond = elle court
const vue = new THREE.Vector2();          // joystick de droite : x tourne, y monte ou descend
let sauteVoulu = false, dernierRegard = 0;  // un appui sur « Sauter » pas encore servi ; quand elle a tourné la caméra pour la dernière fois
let sprinte = false, tire = false, lacet = 0, plongée = 0.2;
const touches = new Set();
let origine = null, doigtGauche = null, doigtDroit = null;
const toile = $("scene");
toile.addEventListener("pointerdown", (e) => {
  if (doigtGauche !== null) return;
  doigtGauche = e.pointerId; origine = { x: e.clientX, y: e.clientY }; toile.setPointerCapture(e.pointerId);
});
toile.addEventListener("pointermove", (e) => {
  if (e.pointerId !== doigtGauche) return;
  lacet -= (e.clientX - origine.x) * 0.0065;                                              // glisser tourne la caméra, donc la dirige
  plongée = Math.min(1.05, Math.max(-0.06, plongée + (e.clientY - origine.y) * 0.004));   // doigt vers le bas : la caméra monte
  origine = { x: e.clientX, y: e.clientY }; dernierRegard = performance.now();
});
const lâcher = (e) => { if (e.pointerId !== doigtGauche) return; doigtGauche = null; origine = null; };
toile.addEventListener("pointerup", lâcher);
toile.addEventListener("pointercancel", lâcher);
// le joystick : son manche suit le pouce, même s'il sort du cercle
{
  const base = $("manche"), pommeau = base.firstElementChild;
  let doigt = null;
  const pousser = (e) => {
    const r = base.getBoundingClientRect(), R = r.width / 2;
    let x = (e.clientX - r.left - R) / (R * 0.72), y = (e.clientY - r.top - R) / (R * 0.72);
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    pommeau.style.transform = `translate(${x * R * 0.6}px, ${y * R * 0.6}px)`;
    force = Math.min(1, l);
    if (force < 0.16) { dir.set(0, 0); force = 0; } else dir.set(x, -y).normalize();
  };
  const rendre = (e) => { if (e && e.pointerId !== doigt) return; doigt = null; dir.set(0, 0); force = 0; pommeau.style.transform = ""; };
  base.addEventListener("pointerdown", (e) => { if (doigt !== null) return; doigt = e.pointerId; base.setPointerCapture(e.pointerId); pousser(e); e.preventDefault(); });
  base.addEventListener("pointermove", (e) => { if (e.pointerId === doigt) pousser(e); });
  for (const fin of ["pointerup", "pointercancel", "lostpointercapture"]) base.addEventListener(fin, rendre);
}
const manche = $("camera"), pouce = $("pouce");
const pencher = (e) => {
  const r = manche.getBoundingClientRect();
  let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
  const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  vue.set(x, -y);
  pouce.style.transform = `translate(${x * 32}px, ${y * 32}px)`;
};
manche.addEventListener("pointerdown", (e) => { doigtDroit = e.pointerId; manche.setPointerCapture(e.pointerId); pencher(e); e.preventDefault(); });
manche.addEventListener("pointermove", (e) => { if (e.pointerId === doigtDroit) pencher(e); });
const redresser = (e) => { if (e.pointerId !== doigtDroit) return; doigtDroit = null; vue.set(0, 0); pouce.style.transform = ""; };
manche.addEventListener("pointerup", redresser);
manche.addEventListener("pointercancel", redresser);
for (const [id, régler] of [["sprint", (v) => { sprinte = v; }], ["tirer", (v) => { tire = v; }], ["sauter", (v) => { if (v) sauteVoulu = true; }]]) {
  const b = $(id);
  b.addEventListener("pointerdown", (e) => { régler(true); b.setPointerCapture(e.pointerId); b.classList.add("tenu"); e.preventDefault(); });
  for (const fin of ["pointerup", "pointercancel"]) b.addEventListener(fin, () => { régler(false); b.classList.remove("tenu"); });
}
// au clavier : flèches pour bouger, Maj pour sprinter, Espace pour sauter, F pour tirer, I J K L pour la caméra
const auClavier = () => {
  const a = (t) => (touches.has(t) ? 1 : 0);
  dir.set(a("ArrowRight") - a("ArrowLeft"), a("ArrowUp") - a("ArrowDown")).normalize();
  force = dir.lengthSq() ? 1 : 0;
  sprinte = !!a("Shift"); tire = !!a("f");
  if (doigtDroit === null) vue.set(a("l") - a("j"), a("k") - a("i"));
};
addEventListener("keydown", (e) => { if (e.key === " " && !e.repeat) sauteVoulu = true; touches.add(e.key); auClavier(); if (e.key === " ") e.preventDefault(); });
addEventListener("keyup", (e) => { touches.delete(e.key); auClavier(); });

// ---------- dialogue ----------
let répliques = null, ensuite = null, question = false;
const parle = (qui) => { if (qui) $("dialogue").dataset.qui = qui; else delete $("dialogue").dataset.qui; };      // le nom de celui qui parle, quand ce n'est pas lui
function dire(lignes, puis = null, qui = "") {          // « puis » : ce qui se passe quand il a fini de parler
  parle(qui);
  répliques = lignes.slice(); ensuite = puis; question = false;
  $("replique").textContent = répliques.shift();
  $("choix").hidden = true; $("suite").hidden = false;
  $("dialogue").hidden = false;
  $("agir").hidden = true;
}
function demander(texte, choix, répondre, qui = "") {     // il pose une question : elle touche une des réponses
  parle(qui);
  répliques = []; ensuite = null; question = true;
  $("replique").textContent = texte;
  $("suite").hidden = true;
  const c = $("choix");
  c.replaceChildren();
  choix.forEach((libellé, i) => { const b = balise("button", libellé, c); b.onclick = (e) => { e.stopPropagation(); répondre(i); }; });
  c.hidden = false;
  $("dialogue").hidden = false;
  $("agir").hidden = true;
}
$("dialogue").addEventListener("click", () => {
  if (question) return;
  if (répliques.length) { $("replique").textContent = répliques.shift(); return; }
  const puis = ensuite;
  répliques = null; ensuite = null; $("dialogue").hidden = true;
  if (puis) puis();
});

// ---------- la salle blanche : les devinettes, puis la phrase à redire au tableau ----------
let lieu = "dehors", numéro = 1;          // numéro : quelle grotte occupe la salle (1, le Père Noël ; 2, le renne ; 3, le Grinch mécanique)
const mots = new Set(JSON.parse(localStorage.getItem("clairiere:mots") || "[]"));
const dehors = { elle: new THREE.Vector3(), lui: new THREE.Vector3() };
function entrerSalle(n = 1) {
  if (lieu === "dehors") course.renvoyer();
  lieu = "salle"; numéro = n;
  décorerSalle(n); grinch.montrer(n === 3); lutin.montrer(n === 4);
  if (n === 2) course.préparer(renderer).catch(() => {});   // le village du tableau se charge pendant qu'elle découvre la salle
  elle.position.y = 0; enAir = false;
  const place = n === 4 ? SALLE.lui4 : n === 3 ? SALLE.lui3 : n === 2 ? SALLE.lui2 : SALLE.lui;
  dehors.elle.copy(elle.position); dehors.lui.copy(lui.position);
  salle.add(elle, lui);
  for (const r of rayons) salle.add(r.g, r.bouche, r.impact);
  for (const c of cibles) c.barre.hidden = true;
  elle.position.set(SALLE.entrée[0], 0, SALLE.entrée[1]); elle.rotation.y = Math.PI;
  lui.position.set(place[0], 0, place[1]); lui.rotation.y = 0;
  lacet = 0; plongée = 0.16;
  cadeaux.cacher();
  if (n === 4 && tué()) { if (cadeaux.choisi4()) montrerChoisi4(); else if (tousPris()) cadeaux.installer(cadeaux.restants4(), { arrivée: true, avecSon: Von.sound }).catch(() => {}); }
  if (n === 3 && vaincu()) { placerLui3(); if (cadeaux.choisi3()) montrerChoisi3(); else if (premierPris() && cadeaux.choisi()) cadeaux.installer(cadeaux.restants3(), { avecSon: Von.sound }).catch(() => {}); }
  if (n === 2 && étape() === 2) { placerLui(); if (cadeaux.choisi()) montrerChoisi(); else if (premierPris()) cadeaux.installer(cadeaux.restants(), { avecSon: Von.sound }).catch(() => {}); }
}
// Les coffrets : ils montent du sol après la victoire, elle s'approche de l'un d'eux et le choisit. Rien ne s'ouvre à l'écran : le vrai est entre ses mains à lui.
const premierPris = () => +(localStorage.getItem("clairiere:cadeau1") || 0) > 0;
const placerLui = () => { if (numéro === 2 && étape() === 2) lui.position.set(2.15, 0, -5.9); };       // il se met de côté, pour laisser voir les coffrets
function apporter() {
  if (!premierPris()) return dire(T.salle2.premier);           // ici il n'y en a jamais plus de trois : elle choisit d'abord celui du Père Noël
  cadeaux.installer(cadeaux.restants(), { arrivée: true, avecSon: Von.sound, puis: () => dire(T.salle2.choix) }).catch(() => dire(T.salle2.réseau));
}
function montrerChoisi() { cadeaux.installer([cadeaux.choisi()], { avecSon: Von.sound }).catch(() => {}); }
function choisirCadeau(n) {
  if (numéro === 4) { localStorage.setItem("clairiere:cadeau4", n); return cadeaux.choisir(n, () => dire(T.salle4.offert(n))); }      // le dernier : il n'y a plus à hésiter
  demander(T.salle2.sûre.replace("{n}", n), ["Oui, celui-là", "Attends…"], (i) => {
    $("dialogue").hidden = true; question = false; répliques = null;
    if (i) return;
    localStorage.setItem(numéro === 3 ? "clairiere:cadeau3" : "clairiere:cadeau2", n);
    cadeaux.choisir(n, () => dire((numéro === 3 ? T.salle3 : T.salle2).offert(n)));
  });
}
// Le défi du renne : il jaillit du tableau, elle le poursuit à l'intérieur.
const étape = () => +(localStorage.getItem("clairiere:renne") || 0);       // 0 : jamais attrapé, 1 : une fois, 2 : les deux
async function lancerCourse(direct = false, n = 1) {
  ouvert = true; $("manette").hidden = true; $("agir").hidden = true;
  if (!course.estPrêt(n)) {
    if (!direct) { dire([T.salle2.attente]); $("suite").hidden = true; }
    try { await (n === 2 ? course.préparerCiel(renderer) : course.préparer(renderer)); } catch { répliques = null; $("dialogue").hidden = true; ouvert = false; return dire([T.salle2.panne]); }
    répliques = null; $("dialogue").hidden = true; $("suite").hidden = false;
  }
  ouvert = false; images = 0; depuis = performance.now();
  const courir = (m) => {
    toileVide(null); lieu = "course"; lacet = 0; plongée = 0.24; sauteVoulu = false; dernierRegard = 0; document.body.classList.add("en-course");
    if (enMain) tenir("étui"); if (état !== "rangée") passer("rangée");
    course.entrer(m, elle, animElle, corps, Von.sound, () => {
      if (!départ.get("course")) localStorage.setItem("clairiere:renne", Math.max(étape(), m));
      if (m === 1) return auCiel();               // il file vers la lune : elle le suit aussitôt
      cadeaux.cacher(); revenir(T.salle2.gagné, cadeaux.choisi() ? montrerChoisi : apporter);
    }, camera);
  };
  const auCiel = async () => {
    ouvert = true;                                // l'écran reste blanc le temps que le ciel soit prêt
    try { await course.préparerCiel(renderer); } catch { ouvert = false; course.quitter(); return revenir(T.salle2.suite); }
    ouvert = false; images = 0; depuis = performance.now(); courir(2);
  };
  const revenir = (texte, puis = null) => {
    document.body.classList.remove("en-course"); lieu = "salle"; salle.add(elle); enAir = false; elle.position.y = 0;
    elle.position.set(0, 0, -3.4); elle.rotation.y = Math.PI; lacet = 0; plongée = 0.16; $("voile").classList.remove("plein"); placerLui();
    dire(texte, puis);
  };
  const dedans = () => { courir(n); if (n === 1) course.préparerCiel(renderer).catch(() => {}); };
  if (direct) return dedans();
  if (n === 2) { $("voile").classList.add("plein"); return setTimeout(dedans, 600); }
  toileVide(course.toileVide()); course.sortirDuTableau(salle, TABLEAU, elle, Von.sound, dedans);
}
function sortirSalle() {
  lieu = "dehors"; document.body.classList.remove("au-musee"); lui.visible = true;
  scene.add(elle, lui);
  for (const r of rayons) scene.add(r.g, r.bouche, r.impact);
  elle.position.copy(dehors.elle); lui.position.copy(dehors.lui);
}
// La quatrième grotte, celle du lutin farceur : chargée elle aussi derrière le voile.
async function entrerLutin() {
  ouvert = true; $("voile").classList.add("plein"); $("agir").hidden = true;
  try { await Promise.all([lutin.préparer(), new Promise((r) => setTimeout(r, 560))]); entrerSalle(4); if (!tué()) toit.préparer(renderer).catch(() => {}); }
  catch { dire(T.salle4.panne); }
  ouvert = false; images = 0; depuis = performance.now(); $("voile").classList.remove("plein");
}
// Le musée de nous deux : le hall aux quatre tableaux, puis leurs souvenirs, derrière les quatre toiles. Tout se charge à la première visite.
let pièce = musée, toilePrise = 1;      // les quatre toiles ouvrent sur le même trajet, même si aucun cadeau n'est gagné ; elle ressort par celle qu'elle a prise
async function entrerMusée(p = musée, toileQuittée = 0) {
  ouvert = true; $("voile").classList.add("plein"); $("agir").hidden = true;
  try {
    await Promise.all([p.préparer(renderer), new Promise((r) => setTimeout(r, 560))]);
    if (lieu !== "musee") { if (lieu === "dehors") course.renvoyer(); elle.position.y = 0; dehors.elle.copy(elle.position); dehors.lui.copy(lui.position); }
    else if (p !== pièce) { musée.alléger(pièce.monde); pièce.monde.background = null; }
    lieu = "musee"; pièce = p; document.body.classList.add("au-musee"); elle.position.y = 0; enAir = false; tire = false; lui.visible = elle.visible = true; p.monde.add(elle, lui);
    for (const c of cibles) c.barre.hidden = true;
    elle.position.set(p.ENTRÉE[0], 0, p.ENTRÉE[1]); elle.rotation.y = Math.PI; lui.position.set(p.LUI[0], 0, p.LUI[1]); lui.rotation.y = 0; p.entrer(elle, lui, toileQuittée);
    lacet = toileQuittée && p === musée ? elle.rotation.y - Math.PI : 0; plongée = 0.05; salué = false;
  } catch (e) { console.warn(e); dire(T.musée.panne); }
  ouvert = false; images = 0; depuis = performance.now(); $("voile").classList.remove("plein");
}
function agirAuMusée(a) {
  if (a.type === "tableau") { toilePrise = a.n; entrerMusée(rencontre); }
  else if (a.type === "retour") entrerMusée(musée, toilePrise);
  else if (a.type === "photo") { pièce.regarder(a.n); dire(T.musée.photos[a.n]); }
  else if (a.type === "parler") dire(pièce === musée ? T.musée.accueil : T.musée.rencontre[a.n]);
  else sortirSalle();
}
// La troisième grotte se charge à la première visite, derrière un voile blanc.
async function entrerGrinch() {
  ouvert = true; $("voile").classList.add("plein"); $("agir").hidden = true;
  try { await Promise.all([grinch.préparer(), new Promise((r) => setTimeout(r, 560))]); entrerSalle(3); if (!vaincu()) await Promise.race([préparerPrise().catch(() => {}), new Promise((r) => setTimeout(r, 6000))]); }
  catch { dire(T.salle3.panne); }
  ouvert = false; images = 0; depuis = performance.now(); $("voile").classList.remove("plein");
}
let saitPourLeVol = false;
// Le duel : la toile l'appelle, elle se retrouve dans la forge ; à la fin elle revient ici et choisit parmi les deux cadeaux qu'il cachait.
const vaincu = () => localStorage.getItem("clairiere:grinch") === "1";
const fermerQuestion = () => { $("dialogue").hidden = true; question = false; répliques = null; };
const voiler = (noir) => { $("voile").className = "plein" + (noir ? " noir" : ""); return new Promise((r) => setTimeout(r, 620)); };
let repriseForge = true;
// Il ne lui laisse pas le choix : pendant l’explication, la toile éclate et son bras l’emporte.
const préparerPrise = () => prise.préparer(renderer, animElle, animLui);
async function lancerForge(direct = false) {
  $("manette").hidden = true; $("agir").hidden = true;
  if (enMain) tenir("étui"); if (état !== "rangée") passer("rangée");
  const chargée = direct ? forge.préparer(renderer) : préparerPrise();
  const panne = () => { prise.abandonner(); fermerQuestion(); $("voile").className = ""; ouvert = false; dire(T.salle3.panne); };
  if (direct) { ouvert = true; await voiler(true); try { await chargée; } catch { return panne(); } repriseForge = true; return duel(1); }
  enAir = false; elle.position.y = 0;
  prise.lancer({ elle, lui, animElle, animLui, son: Von.sound, image: grinch.image(), prête: chargée, panne, saisie: fermerQuestion, fin: () => { repriseForge = true; duel(1, true); } });
}
function duel(phase, jetée = false) {
  lieu = "forge"; for (const r of rayons) forge.monde.add(r.g, r.bouche, r.impact);
  if (enMain) tenir("étui"); if (état !== "rangée") passer("rangée");
  enAir = false; sauteVoulu = false; lacet = 0; plongée = 0.1; dernierRegard = 0; document.body.classList.add("en-forge");
  forge.entrer({ elle, son: Von.sound, depuis: phase, jetée: jetée ? () => animElle.forcer("atterrit", { une: true, fondu: 0, vite: 1.05 }) : null, fin: (gagné, tombée) => (gagné ? victoire() : défaite(tombée)) });
  ouvert = false; images = 0; depuis = performance.now(); horloge.getDelta(); $("voile").className = "";
}
function défaite(phase) {
  ouvert = true; const encore = repriseForge && phase > 1; $("manette").hidden = true;
  demander(encore ? T.salle3.perdu : T.salle3.encorePerdu, encore ? T.salle3.perduChoix : T.salle3.encoreChoix, async (i) => {
    fermerQuestion(); await voiler(true);
    if (encore) { if (i === 0) repriseForge = false; duel(i === 0 ? phase : 1); } else if (i === 0) duel(1); else quitterForge();
  });
}
function quitterForge(texte = null, puis = null) {
  document.body.classList.remove("en-forge"); lieu = "salle"; salle.add(elle); for (const r of rayons) salle.add(r.g, r.bouche, r.impact);
  elle.visible = true; enAir = false; elle.position.set(0, 0, -3.6); elle.rotation.y = Math.PI; lacet = 0; plongée = 0.16; lui.position.set(SALLE.lui3[0], 0, SALLE.lui3[1]); placerLui3();
  ouvert = false; images = 0; depuis = performance.now(); horloge.getDelta(); $("voile").className = ""; if (texte) dire(texte, puis);
}
async function victoire() {
  ouvert = true; if (!départ.get("forge")) localStorage.setItem("clairiere:grinch", "1"); await voiler(false); forge.jingle("victoire", 0.8);
  quitterForge(T.salle3.gagné, cadeaux.choisi3() ? montrerChoisi3 : apporter3);
}
const placerLui3 = () => { if (numéro === 3 && vaincu()) lui.position.set(2.15, 0, -5.9); };
function apporter3() {
  if (!premierPris() || !cadeaux.choisi()) return dire(T.salle3.premier);
  cadeaux.installer(cadeaux.restants3(), { arrivée: true, avecSon: Von.sound, puis: () => dire(T.salle3.choix) }).catch(() => dire(T.salle3.réseau));
}
function montrerChoisi3() { cadeaux.installer([cadeaux.choisi3()], { avecSon: Von.sound }).catch(() => {}); }
// Le duel de Pimprelin : la toile l'aspire jusque sur son toit, elle remplit son carré avant lui, et la suite est une scène.
const tué = () => localStorage.getItem("clairiere:pimprelin") === "1", tousPris = () => premierPris() && !!cadeaux.choisi() && !!cadeaux.choisi3();
function apporter4() {
  if (!tousPris()) return dire(T.salle4.premier);
  cadeaux.installer(cadeaux.restants4(), { arrivée: true, avecSon: Von.sound, puis: () => dire(T.salle4.choix) }).catch(() => dire(T.salle4.réseau));
}
function montrerChoisi4() { cadeaux.installer([cadeaux.choisi4()], { avecSon: Von.sound }).catch(() => {}); }
async function lancerToit(direct = false) {
  $("manette").hidden = true; $("agir").hidden = true; ouvert = true; if (enMain) tenir("étui"); if (état !== "rangée") passer("rangée");
  if (!direct) demander(T.salle4.attente, [], () => {});
  let coffret; try { [coffret] = await Promise.all([cadeaux.coffret(cadeaux.restants4()[0]), toit.préparer(renderer)]); } catch { fermerQuestion(); ouvert = false; return dire(T.salle4.panneToit); }
  fermerQuestion(); ouvert = false; enAir = false; elle.position.y = 0; lieu = "toit"; horloge.getDelta();
  const monter = () => {
    toit.entrer({ elle, lui_: lui, animElle, animLui, arme, tenir, dire, demander, fermer: fermerQuestion, coffret, son: Von.sound, essai: +(localStorage.getItem("clairiere:toit") || 1), noter: (n) => localStorage.setItem("clairiere:toit", n),
      fin: async () => { if (!départ.get("toit")) localStorage.setItem("clairiere:pimprelin", "1"); await voiler(false); toit.quitter(); quitterToit(T.salle4.gagné, apporter4); }, partir: () => quitterToit(T.salle4.revenue) });
    $("voile").className = "";
  };
  if (direct) return monter();
  toit.avaler({ elle, animElle, animLui, son: Von.sound, fin: () => { $("voile").className = "plein noir vif"; setTimeout(monter, 320); } });
}
function quitterToit(texte, puis = null) {
  lieu = "salle"; salle.add(elle, lui); lutin.montrer(true); if (enMain) tenir("étui"); animElle.libérer(); elle.scale.setScalar(1);
  elle.position.set(0, 0, -3.6); elle.rotation.set(0, Math.PI, 0); lui.position.set(SALLE.lui4[0], 0, SALLE.lui4[1]); lui.rotation.set(0, 0, 0); lacet = 0; plongée = 0.16;
  images = 0; depuis = performance.now(); horloge.getDelta(); $("voile").className = ""; dire(texte, puis);
}
let parléCadeau = false;                          // après son choix, il le rappelle une fois sur deux ; l'autre fois, il propose de rejouer
function parlerSalle() {
  if (numéro === 4) {
    if (tué()) return cadeaux.choisi4() ? dire(T.salle4.offert(cadeaux.choisi4())) : cadeaux.prêts() ? dire(T.salle4.choix) : apporter4();
    const défier = () => demander(T.salle4.défi, T.salle4.défiChoix, (i) => { fermerQuestion(); if (!i) lancerToit(); });
    return +(localStorage.getItem("clairiere:toit") || 1) > 1 ? défier() : dire(T.salle4.accueil, défier);
  }
  if (numéro === 3) {
    if (cadeaux.choisi3() && !parléCadeau) { parléCadeau = true; return dire(T.salle3.offert(cadeaux.choisi3())); }
    parléCadeau = false;
    if (vaincu() && !cadeaux.choisi3() && !cadeaux.prêts()) return apporter3();
    if (vaincu() && !cadeaux.choisi3()) return dire(T.salle3.choix);
    if (vaincu()) return demander(T.salle3.revanche, T.salle3.revancheChoix, (i) => { fermerQuestion(); if (!i) lancerForge(); });
    const lignes = saitPourLeVol ? T.salle3.retour : T.salle3.accueil; saitPourLeVol = true;
    return dire(lignes, () => { demander(T.salle3.coupé, [], () => {}); lancerForge(); });      // sa phrase reste à l’écran, et il n’a pas le temps de la finir
  }
  if (numéro === 2) {
    if (étape() === 0) return dire(T.salle2.accueil, lancerCourse);
    if (étape() === 2 && !cadeaux.choisi()) return cadeaux.prêts() ? dire(T.salle2.choix) : apporter();
    if (étape() === 2 && !parléCadeau) { parléCadeau = true; return dire(T.salle2.offert(cadeaux.choisi())); }
    parléCadeau = false;
    return demander(étape() === 1 ? T.salle2.reprise : T.salle2.encore, étape() === 1 ? ["Dans le ciel", "Tout reprendre"] : ["Le village", "Le ciel", "Plus tard"], (i) => {
      $("dialogue").hidden = true; question = false; répliques = null;
      if (étape() === 1) lancerCourse(false, i === 0 ? 2 : 1); else if (i < 2) lancerCourse(false, i + 1);
    });
  }
  const D = T.salle.devinettes;
  const poser = () => {
    const k = D.findIndex((_, i) => !mots.has(i));
    if (k < 0) return dire(T.salle.après);
    demander(D[k].question, D[k].choix, (i) => {
      if (i !== D[k].bon) return dire([T.salle.raté], poser);
      mots.add(k);
      localStorage.setItem("clairiere:mots", JSON.stringify([...mots]));
      dire([T.salle.bravo.replace("{mot}", D[k].mot)], poser);
    });
  };
  if (mots.size >= D.length) dire(T.salle.rappel);
  else if (mots.size === 0) dire(T.salle.accueil, poser);
  else poser();
}
function lancerCombat(essai) {                  // dans le tableau, puis le panneau qui dit quel cadeau elle a choisi
  ouvert = true;
  $("manette").hidden = true; $("agir").hidden = true;
  combat(Von.sound, essai, (n) => {
    const c = $("contenu");
    $("titre").textContent = "Le Père Noël";
    c.replaceChildren();
    for (const ligne of T.salle.victoire(n)) balise("p", ligne, c);
    $("panneau").hidden = false;
  });
}
function direLaPhrase() {                       // devant le tableau : les morceaux en désordre, à toucher dans l'ordre
  ouvert = true;
  $("titre").textContent = "Le mot de passe";
  const c = $("contenu"), bonne = T.salle.phrase;
  c.replaceChildren();
  balise("p", T.salle.consigne, c);
  const dite = balise("div", "", c), tas = balise("div", "", c);
  dite.id = "dite"; tas.id = "morceaux";
  let rang = 0;
  const ordre = bonne.map((m, i) => i).sort(() => Math.random() - 0.5);
  const boutons = ordre.map((i) => {
    const b = balise("button", bonne[i], tas);
    b.onclick = () => {
      if (i !== rang) {                         // un faux pas : tout s'efface, elle recommence
        rang = 0; dite.textContent = ""; dite.className = "faux";
        setTimeout(() => { dite.className = ""; }, 400);
        boutons.forEach((x) => { x.disabled = false; });
        return;
      }
      b.disabled = true; rang++;
      dite.textContent = bonne.slice(0, rang).join(" ");
      if (rang === bonne.length) setTimeout(() => {
        $("panneau").hidden = true;
        $("manette").hidden = true; $("agir").hidden = true;
        cinématique(Von.sound, camera, () => lancerCombat(false));   // le tableau s'ouvre : le combat
      }, 700);
    };
    return b;
  });
  $("panneau").hidden = false;
  $("panneau").scrollTop = 0;
  $("agir").hidden = true;
}

// ---------- panneaux des grottes ----------
// La date du jour. ?date=2027-02-14 la remplace, pour essayer les lettres et la boîte sans attendre.
// Dans l'appli installée, cinq touches sur le titre du menu font croire qu'on est le 14 février 2027, jusqu'à la fermeture de l'appli.
const ESSAI = "clairiere:essai-date";
const VERSION = "0.46";
const aujourdhui = () => { const d = départ.get("date") || sessionStorage.getItem(ESSAI); return d ? new Date(d + "T12:00") : new Date(); };
// Le 1er janvier 2027 est un vendredi : la semaine 0 va du 1er au 3, puis chaque lundi en ouvre une nouvelle (52 = du 27 au 31 décembre).
const semaineDe = (d) => Math.floor((Math.round((new Date(2027, d.getMonth(), d.getDate()) - new Date(2027, 0, 1)) / 864e5) + 4) / 7);
const enClair = (d) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
function balise(nom, texte, parent) {
  const e = document.createElement(nom);
  if (texte) e.textContent = texte;
  if (parent) parent.append(e);
  return e;
}
// Un billet à gratter : l'image gravée, le texte sur son parchemin, et la pellicule d'or qui s'arrache sous le doigt. Une fois gratté, il le reste.
const grattés = new Set(JSON.parse(localStorage.getItem("clairiere:tickets") || "[]"));
function ticket(billet, n, parent) {
  const texte = billet.texte || billet, date = billet.ouvre && new Date(billet.ouvre + "T00:00");
  const t = balise("div", "", parent), fond = balise("img", "", t);
  t.className = "ticket"; fond.src = "billets/" + (n % 6 + 1) + ".webp"; fond.alt = "Billet n° " + (n + 1);
  if (date && aujourdhui() < date) {                                // pas encore : la pellicule est sanglée de velours et cachetée, et le texte n'est pas dessous
    const s = balise("div", "", t); s.className = "scellé";
    balise("span", "Scellé jusqu'au " + enClair(date), s);
    return;
  }
  balise("p", texte, t).className = texte.length > 65 ? "long" : "";
  if (grattés.has(n)) return;
  const c = balise("canvas", "", t), x = c.getContext("2d", { willReadFrequently: true }), or = new Image();
  c.width = 664; c.height = 242;
  x.fillStyle = "#b98a2e"; x.fillRect(0, 0, 664, 242);              // l'or uni, le temps que la feuille gravée arrive : le texte ne se voit jamais avant
  let avant = null;
  or.onload = () => { if (!avant) x.drawImage(or, 0, 0); };
  or.src = "billets/pellicule.webp";
  const gratter = (e) => {
    if (e.type === "pointerdown") c.setPointerCapture(e.pointerId); else if (!avant || !c.hasPointerCapture(e.pointerId)) return;
    const r = c.getBoundingClientRect(), p = [(e.clientX - r.left) * 664 / r.width, (e.clientY - r.top) * 242 / r.height], q = e.type === "pointerdown" ? p : avant;
    x.globalCompositeOperation = "destination-out"; x.lineCap = "round"; x.lineWidth = 54;
    x.beginPath(); x.moveTo(...q); x.lineTo(p[0] + 0.1, p[1]); x.stroke();
    for (let k = 0; k < 16; k++) {                                  // les bords s'effritent
      const f = Math.random(), a = Math.random() * 7, d = 24 + Math.random() * 15;
      x.beginPath(); x.arc(q[0] + (p[0] - q[0]) * f + Math.cos(a) * d, q[1] + (p[1] - q[1]) * f + Math.sin(a) * d, 1 + Math.random() * 4, 0, 7); x.fill();
    }
    avant = p;
  };
  const lever = () => {                                             // assez gratté : le reste de la pellicule s'efface
    const d = x.getImageData(0, 0, 664, 242).data;
    let vide = 0, vus = 0;
    for (let k = 3; k < d.length; k += 4 * 37) { vus++; if (d[k] < 40) vide++; }
    if (vide / vus < 0.55 || grattés.has(n)) return;
    grattés.add(n); localStorage.setItem("clairiere:tickets", JSON.stringify([...grattés]));
    c.classList.add("parti"); setTimeout(() => c.remove(), 700);
  };
  c.addEventListener("pointerdown", gratter); c.addEventListener("pointermove", gratter);
  c.addEventListener("pointerup", lever); c.addEventListener("pointercancel", lever);
}
const contenus = {
  tickets(c) { T.tickets.forEach((t, n) => ticket(t, n, c)); },
  // La boîte à mots : un mot par semaine, et un seul, du 1er janvier au 31 décembre 2027. Les lettres s'ouvrent à leur date.
  bocal(c) {
    const jour = aujourdhui(), tirés = JSON.parse(localStorage.getItem("clairiere:semaines") || "{}");
    const rang = semaineDe(jour);                  // 0 du 1er au 3 janvier, puis une de plus chaque lundi, jusqu'à 52
    const depuis = (n) => "semaine du " + new Date(2027, 0, Math.max(1, 1 + n * 7 - 4)).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
    const montrer = (n, parent) => { const p = balise("div", T.mots[n % T.mots.length], parent); p.className = "papier"; balise("small", "Mot n° " + (n + 1) + " sur 53 · " + depuis(n), p); };
    const zone = balise("div", "", c);
    if (jour.getFullYear() < 2027) balise("p", T.boîte.avant, zone);
    else if (jour.getFullYear() > 2027) balise("p", T.boîte.après, zone);
    else if (rang in tirés) { montrer(rang, zone); if (rang < 52) balise("p", T.boîte.demain, zone).className = "note"; }
    else {
      balise("p", T.boîte.invite, zone);
      balise("button", "Tirer le mot de la semaine", zone).onclick = () => {
        tirés[rang] = 1; localStorage.setItem("clairiere:semaines", JSON.stringify(tirés));
        zone.replaceChildren(); montrer(rang, zone); if (rang < 52) balise("p", T.boîte.demain, zone).className = "note";
      };
    }
    const anciens = Object.keys(tirés).map(Number).filter((n) => n !== rang || jour.getFullYear() !== 2027).sort((x, y) => y - x);
    if (anciens.length) {                           // les mots déjà tirés restent à elle
      balise("p", "Tes mots", c).className = "note";
      for (const n of anciens) montrer(n, c);
    }
    balise("p", "Les lettres", c).className = "note";
    const lues = new Set(JSON.parse(localStorage.getItem("clairiere:lettres") || "[]"));
    T.enveloppes.forEach((env, n) => {
      const date = env.ouvre && new Date(env.ouvre + "T00:00"), scellée = date && jour < date;
      const l = balise("div", "", c), sceau = balise("div", "", l), texte = balise("div", "", l);
      l.className = "lettre" + (scellée ? " scellee" : lues.has(n) ? " brisee" : ""); sceau.className = "sceau";
      balise("b", env.titre, texte);
      balise("small", scellée ? "Scellée jusqu'au " + enClair(date) : "Touche pour l'ouvrir", texte);
      if (scellée) return;
      let feuille = null;
      l.onclick = () => {
        if (feuille) { feuille.remove(); feuille = null; return; }
        feuille = balise("div", "", null); feuille.className = "papier longue"; l.after(feuille);      // une vraie lettre : son film s'il y en a un, ses paragraphes, puis la signature
        if (env.video) {
          const v = balise("video", "", feuille), état = balise("small", "", feuille);
          v.poster = env.video.replace(".mp4", ".jpg"); v.controls = true; v.playsInline = true; v.preload = "none";
          // gardé sur le téléphone, le film se lit depuis cette copie, sans réseau ; sinon il vient du réseau
          filmGardé(env.video).then((copie) => { v.src = copie ? URL.createObjectURL(copie) : env.video; état.textContent = copie ? "" : "Ce film n'est pas encore gardé sur le téléphone : il lui faut du réseau."; état.hidden = !!copie; });
        }
        for (const p of [].concat(env.texte)) balise("p", p, feuille);
        if (env.signe) balise("p", env.signe, feuille).className = "signe";
        l.classList.add("brisee"); lues.add(n); localStorage.setItem("clairiere:lettres", JSON.stringify([...lues]));
      };
    });
  },
};
let ouvert = false;
let dernier = "";
function entrer(g) {
  dernier = g.def.type;
  if (g.def.type === "salle4") { vues.add(g.i); localStorage.setItem("clairiere:vues", JSON.stringify([...vues])); allumer(vues); return entrerLutin(); }
  if (g.def.type === "salle3") { vues.add(g.i); localStorage.setItem("clairiere:vues", JSON.stringify([...vues])); allumer(vues); return entrerGrinch(); }
  if (g.def.type === "salle" || g.def.type === "salle2") {
    vues.add(g.i); localStorage.setItem("clairiere:vues", JSON.stringify([...vues])); allumer(vues);
    return entrerSalle(g.def.type === "salle2" ? 2 : 1);
  }
  if (g.def.type === "musee") { vues.add(g.i); localStorage.setItem("clairiere:vues", JSON.stringify([...vues])); allumer(vues); return entrerMusée(); }
  if (g.def.type === "video") {                  // les deux lumières, puis le film
    vues.add(g.i); localStorage.setItem("clairiere:vues", JSON.stringify([...vues])); allumer(vues);
    ouvert = true; $("agir").hidden = true; for (const c of cibles) c.barre.hidden = true;
    return lumières.lancer({ textes: T.lumières, avecSon: Von.sound, copie: () => filmGardé("deux-lumieres.mp4?v=3"), fin: () => { ouvert = false; images = 0; depuis = performance.now(); horloge.getDelta(); } });
  }
  ouvert = true;
  for (const c of cibles) c.barre.hidden = true;
  vues.add(g.i);
  localStorage.setItem("clairiere:vues", JSON.stringify([...vues]));
  allumer(vues);
  $("titre").textContent = g.def.nom;
  const c = $("contenu");
  c.replaceChildren();
  if (contenus[g.def.type]) contenus[g.def.type](c); else balise("p", g.def.texte, c);
  $("panneau").hidden = false;
  $("panneau").scrollTop = 0;
  $("agir").hidden = true;
}
$("retour").onclick = () => { if (lieu === "dehors") animLui.geste("applaudit"); if (dernier === "tickets") animElle.geste("rire"); ouvert = false; images = 0; depuis = performance.now(); $("panneau").hidden = true; };

// ---------- le menu : une sauvegarde à la main, et l'avis du mot de la semaine ----------
function panneau(titre, remplir) {
  ouvert = true; dernier = "menu";
  for (const c of cibles) c.barre.hidden = true;
  $("titre").textContent = titre;
  const c = $("contenu");
  c.replaceChildren(); remplir(c);
  $("panneau").hidden = false; $("panneau").scrollTop = 0; $("agir").hidden = true;
}
const GARDÉ = "clairiere:sauvegarde";
const àGarder = () => Object.keys(localStorage).filter((k) => k.startsWith("clairiere:") && k !== GARDÉ);
function menu(c) {
  balise("p", "Sauvegarde", c).className = "note";
  const état = balise("p", "", c), sauver = balise("button", "Sauvegarder maintenant", c), revenir = balise("button", "Revenir à cette sauvegarde", c);
  revenir.className = "discret";
  const montrer = () => {
    const s = JSON.parse(localStorage.getItem(GARDÉ) || "null");
    état.textContent = s ? "Dernière sauvegarde : " + new Date(s.quand).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" }) : T.menu.jamais;
    revenir.hidden = !s;
  };
  sauver.onclick = () => {
    localStorage.setItem(GARDÉ, JSON.stringify({ quand: Date.now(), données: Object.fromEntries(àGarder().map((k) => [k, localStorage.getItem(k)])) }));
    montrer(); sauver.textContent = "Sauvegardé ✓"; setTimeout(() => { sauver.textContent = "Sauvegarder maintenant"; }, 1600);
  };
  let sûr = false;
  revenir.onclick = () => {                      // deux touches : la première demande, la seconde remet tout comme à la sauvegarde
    if (!sûr) { sûr = true; revenir.textContent = "Touche encore pour confirmer : ce qui a été fait depuis sera perdu"; return; }
    const s = JSON.parse(localStorage.getItem(GARDÉ));
    for (const k of àGarder()) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(s.données)) localStorage.setItem(k, v);
    location.reload();
  };
  montrer();
  balise("p", T.menu.auto, c).className = "petit";
  if (Von.autonome) {                           // installée seule, c'est ici que se règle le son
    balise("p", "Son", c).className = "note";
    const s = balise("button", "Le son du jeu", c);
    s.className = "bascule"; s.setAttribute("aria-pressed", Von.sound);
    s.onclick = () => { const oui = !Von.sound; localStorage.setItem("clairiere:son", oui ? "1" : "0"); s.setAttribute("aria-pressed", oui); };
  }
  balise("p", "Le mot de la semaine", c).className = "note";
  if (Von.autonome) {                           // la vraie notification du téléphone, chaque lundi
    const t = balise("button", T.menu.téléphone, c), mot = balise("p", "", c);
    t.className = "bascule"; mot.className = "petit";
    const afficher = (oui, texte) => { t.setAttribute("aria-pressed", oui); mot.textContent = texte; mot.hidden = !texte; };
    afficher(false, "");
    abonnement().then((ab) => afficher(!!ab, ab ? T.menu.téléphoneOui : ""), () => afficher(false, T.menu.téléphoneAbsent));
    t.onclick = async () => {
      if (t.getAttribute("aria-pressed") === "true") { const ab = await abonnement(); if (ab) await ab.unsubscribe(); return afficher(false, ""); }
      try { await abonner(); afficher(true, T.menu.téléphoneOui); }
      catch (e) { afficher(false, T.menu["téléphone" + (e.message === "refusé" ? "Non" : e.message === "absent" ? "Absent" : "Raté")]); }
    };
  }
  const b = balise("button", T.menu.prévenir, c);
  b.className = "bascule"; b.setAttribute("aria-pressed", localStorage.getItem("clairiere:avis") !== "0");
  b.onclick = () => { const oui = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", oui); localStorage.setItem("clairiere:avis", oui ? "1" : "0"); };
  balise("p", T.menu.limite, c).className = "petit";
  const ex = balise("button", "Voir un exemple", c); ex.className = "discret";
  balise("p", "Version " + VERSION, c).className = "petit";
  balise("p", "Musiques : instruments FluidR3 (Frank Wen), licence CC BY 3.0", c).className = "petit";
  ex.onclick = () => { $("retour").click(); annoncer(true); };
}
$("menu").onclick = () => panneau("Menu", menu);
// Les films des lettres, gardés à part sur le téléphone (appli installée seule). À chaque ouverture, on réessaie ceux qui manquent.
const FILMS = "films-etoile";
const filmGardé = async (f) => { const r = "caches" in window && await (await caches.open(FILMS)).match(f); return r ? r.blob() : null; };
if (Von.autonome && "caches" in window) for (const f of ["deux-lumieres.mp4?v=3", ...T.enveloppes.map((e) => e.video).filter(Boolean)]) caches.open(FILMS).then(async (c) => { await c.delete("deux-lumieres.mp4"); await c.delete("deux-lumieres.mp4?v=2"); if (!(await c.match(f))) await c.add(f); }).catch(() => {});
let touches5 = 0;
$("titre").onclick = () => {
  if (dernier !== "menu" || ++touches5 < 5) return;
  touches5 = 0;
  if (sessionStorage.getItem(ESSAI)) sessionStorage.removeItem(ESSAI); else sessionStorage.setItem(ESSAI, "2027-02-14");
  $("titre").textContent = sessionStorage.getItem(ESSAI) ? "Essai : 14 février 2027" : "Menu";
};

// Les vraies notifications : le téléphone s'inscrit auprès d'Apple ou de Google, et range son adresse d'envoi dans la base en ligne.
// Chaque lundi, le programme du dépôt (.github/envoyer.js) lit ces adresses et y envoie le mot de la semaine.
const CLÉ_ENVOI = "BBslOQz5WBPfmP0gpdjAlFtnnjzfBHFWi_O9TeUvNSvJqTirvLc66_pSs8Gxpa-ZtM-duHz3hS87lDqAgt9fpUE";
const ABONNÉS = "https://von-en-ligne-default-rtdb.europe-west1.firebasedatabase.app/etoile/abonnes/";
async function abonnement() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) throw new Error("absent");
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) throw new Error("absent");
  return reg.pushManager.getSubscription();
}
async function abonner() {
  let ab = await abonnement();
  if (await Notification.requestPermission() !== "granted") throw new Error("refusé");
  const clé = Uint8Array.from(atob(CLÉ_ENVOI.replace(/-/g, "+").replace(/_/g, "/")), (ch) => ch.charCodeAt(0));
  ab ||= await (await navigator.serviceWorker.ready).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clé });
  const j = ab.toJSON(), empreinte = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(j.endpoint));
  const adresse = ABONNÉS + [...new Uint8Array(empreinte)].slice(0, 16).map((o) => o.toString(16).padStart(2, "0")).join("") + ".json";
  if (await (await fetch(adresse)).json()) return;                    // déjà rangée
  const r = await fetch(adresse, { method: "PUT", body: JSON.stringify({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, quand: Date.now() }) });
  if (!r.ok) { await ab.unsubscribe(); throw new Error("raté"); }
}

// L'avis : une carte en haut de l'écran qui apporte le mot de la semaine, habillée selon la saison du jour.
const SAISONS = { hiver: "Hiver", printemps: "Printemps", ete: "Été", automne: "Automne" };
const saisonDe = (d) => { const n = (d.getMonth() + 1) * 100 + d.getDate(); return n >= 1221 || n < 320 ? "hiver" : n < 621 ? "printemps" : n < 922 ? "ete" : "automne"; };
function décor(saison) {                          // le dessin de saison, à droite de la carte
  const P = [], tr = (x1, y1, x2, y2, l = 1.6) => P.push(`<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke-width="${l}"/>`);
  const feuille = (x, y, a, t, plein = 0.5) => P.push(`<path transform="translate(${x} ${y}) rotate(${a}) scale(${t})" d="M0 0C6 -9 20 -10 30 0C20 10 6 9 0 0ZM2 0L27 0" fill-opacity="${plein}"/>`);
  if (saison === "hiver") {                       // un grand flocon à six branches, chacune garnie de barbes, et deux petits
    for (const [cx, cy, R, l] of [[110, 100, 78, 2.2], [36, 44, 24, 1.3], [44, 164, 18, 1.2]]) for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
      tr(cx, cy, cx + c * R, cy + s * R, l);
      for (const [f, t] of [[0.36, 0.26], [0.58, 0.22], [0.8, 0.14]]) for (const côté of [-1, 1]) {
        const b = a + côté * Math.PI / 3;
        tr(cx + c * R * f, cy + s * R * f, cx + c * R * f + Math.cos(b) * R * t, cy + s * R * f + Math.sin(b) * R * t, l * 0.8);
      }
      P.push(`<circle cx="${(cx + c * R).toFixed(1)}" cy="${(cy + s * R).toFixed(1)}" r="${l * 1.4}"/>`);
      tr(cx + c * R * 0.2, cy + s * R * 0.2, cx + Math.cos(a + Math.PI / 3) * R * 0.2, cy + Math.sin(a + Math.PI / 3) * R * 0.2, l * 0.8);
    }
  } else if (saison === "printemps") {            // une branche qui s'élance, ses jeunes feuilles et ses fleurs blanches
    P.push('<path d="M200 190C150 170 120 120 60 96C40 88 22 70 8 40" stroke-width="3.2" fill="none"/><path d="M118 122C104 100 104 78 112 56" stroke-width="2.2" fill="none"/><path d="M150 160C150 136 166 116 186 104" stroke-width="2.2" fill="none"/>');
    for (const [x, y, a, t] of [[60, 96, 200, 1], [84, 108, 20, 0.9], [34, 76, 250, 0.9], [112, 80, 230, 0.8], [170, 116, 300, 0.9], [16, 52, 210, 0.7], [140, 150, 150, 0.8]]) feuille(x, y, a, t);
    for (const [x, y, t] of [[112, 52, 1.1], [188, 100, 1], [8, 36, 0.8], [96, 120, 0.8]]) {
      for (let k = 0; k < 5; k++) P.push(`<ellipse transform="translate(${x} ${y}) rotate(${k * 72}) translate(0 ${-8 * t})" rx="${5 * t}" ry="${8 * t}" fill="#fff" fill-opacity=".85" stroke="none"/>`);
      P.push(`<circle cx="${x}" cy="${y}" r="${3.4 * t}" fill="#f3dc9c" stroke="none"/>`);
    }
  } else if (saison === "ete") {                  // un soleil : disque, couronne, rayons longs et courts alternés, et des épis
    P.push('<circle cx="120" cy="96" r="30" fill-opacity=".55"/><circle cx="120" cy="96" r="39" fill="none" stroke-width="1.4"/><circle cx="120" cy="96" r="20" fill="none" stroke-width="1"/>');
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, r1 = 46, r2 = k % 2 ? 62 : 84; tr(120 + Math.cos(a) * r1, 96 + Math.sin(a) * r1, 120 + Math.cos(a) * r2, 96 + Math.sin(a) * r2, k % 2 ? 1.4 : 2.6); }
    for (const [x, pente] of [[26, -6], [48, 4], [8, -14]]) { P.push(`<path d="M${x} 196Q${x + pente} 150 ${x + pente * 2} 108" fill="none" stroke-width="1.6"/>`); for (let k = 0; k < 6; k++) for (const côté of [-1, 1]) feuille(x + pente * (1.1 + k * 0.16), 150 - k * 8, côté > 0 ? -60 : -120, 0.34, 0.8); }
  } else {                                        // trois feuilles d'érable découpées, avec leurs nervures
    for (const [cx, cy, t, rot] of [[112, 92, 1.15, -18], [40, 150, 0.7, 30], [48, 44, 0.55, 160]]) {
      const pts = [];
      for (let k = 0; k <= 70; k++) { const a = k / 70 * Math.PI * 2, r = 46 * (0.5 + 0.5 * Math.abs(Math.cos(a * 2.5)) ** 0.6) * (0.82 + 0.18 * Math.cos(a * 15)); pts.push((Math.sin(a) * r).toFixed(1) + " " + (-Math.cos(a) * r).toFixed(1)); }
      P.push(`<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${t})"><path d="M${pts.join("L")}Z" fill-opacity=".5" stroke-width="1.6"/><path d="M0 62L0 -40M0 4L30 -22M0 4L-30 -22M0 14L36 12M0 14L-36 12" fill="none" stroke-width="1.3"/></g>`);
    }
  }
  return `<svg viewBox="0 0 200 200" fill="var(--t)" stroke="var(--t)" stroke-linecap="round" stroke-linejoin="round">${P.join("")}</svg>`;
}
let fermeture = 0;
function annoncer(exemple) {
  const jour = aujourdhui(), rang = semaineDe(jour), tirés = JSON.parse(localStorage.getItem("clairiere:semaines") || "{}"), an = jour.getFullYear() === 2027;
  if (!exemple && (localStorage.getItem("clairiere:avis") === "0" || !an || rang in tirés)) return;
  const a = $("avis"), saison = départ.get("saison") || saisonDe(jour);
  a.className = saison;
  a.querySelector(".decor").innerHTML = décor(saison);
  a.querySelector(".pluie").innerHTML = Array.from({ length: 14 }, (_, k) =>
    `<i style="--x:${(k * 37 + 11) % 100}%;--s:${4 + (k * 5) % 6}px;--d:${3.5 + (k * 7) % 5}s;--r:-${(k * 1.3) % 6}s;--v:${((k * 23) % 60) - 30}px"></i>`).join("");
  a.querySelector("small").textContent = "La boîte à mots · " + SAISONS[saison];
  a.querySelector("q").textContent = T.mots[(an ? rang : 0) % T.mots.length];
  a.hidden = false;
  const fermer = () => { clearTimeout(fermeture); a.classList.add("part"); setTimeout(() => { a.hidden = true; }, 400); };
  a.onclick = () => {                             // elle le garde : il compte comme le mot tiré de la semaine, et la boîte s'ouvre dessus
    fermer();
    if (exemple) return;
    tirés[rang] = 1; localStorage.setItem("clairiere:semaines", JSON.stringify(tirés));
    panneau("La boîte à mots", contenus.bocal);
  };
  clearTimeout(fermeture);
  fermeture = setTimeout(fermer, exemple ? 7000 : 14000);     // sans réponse, il repart ; le mot reste à tirer dans la boîte
}
setTimeout(() => annoncer(!!départ.get("avis")), 1800);

// ---------- boucle ----------
let cible_ = null;     // ce que le bouton d'action déclenche
$("agir").onclick = () => { if (cible_) cible_(); };
let pause = false, images = 0, depuis = performance.now();
let attente = 0, seuil = 6, attenteLui = 0, seuilLui = 9, salué = false, dégainée = 0, visée = 0, cadence = 0;
Von.onPause(() => { pause = true; });
Von.onResume(() => { pause = false; images = 0; depuis = performance.now(); horloge.getDelta(); });

// La musique du lieu se tait pendant le combat du tableau, l'intro et les films, qui ont la leur.
const AIRS = [null, "salle_blanche", "renne", "grinch", "lutin"];
function air() {
  if (!Von.sound || pause || !$("combat").hidden || !$("lumieres").hidden || [...document.querySelectorAll("video")].some((v) => !v.paused)) return null;
  return lieu === "dehors" ? "clairiere" : lieu === "salle" ? AIRS[numéro] : lieu === "musee" ? (pièce === musée ? "musee" : "souvenir") : null;
}
renderer.setAnimationLoop(() => {
  const dt = Math.min(horloge.getDelta(), 0.05);
  if (lieu === "salle" && prise.enCours()) { ambiance(null); if (pause) return; prise.animer(dt, camera); if (lieu === "salle") { grinch.animer(horloge.elapsedTime, dt); renderer.render(salle, camera); } return; }      // son bras sort du tableau
  if (lieu === "toit") { ambiance(null); if (!pause && !ouvert) { const vue_ = toit.animer(dt, horloge.elapsedTime, camera); if (vue_ === salle) lutin.animer(horloge.elapsedTime, dt); if (lieu === "toit") renderer.render(vue_, camera); } return; }      // le toit de Pimprelin tient la caméra
  if (animerCiné(camera)) { ambiance(null);                     // la scène du tableau tient la caméra : les personnages continuent de respirer
    animElle.vivre(dt, false); animLui.vivre(dt, false);
    renderer.render(salle, camera);
    return;
  }
  ambiance(air());
  if (pause || ouvert) return;
  if (course.animerIntro(dt, camera)) {          // le renne sort du tableau : elle et lui le regardent
    $("manette").hidden = true; $("agir").hidden = true;
    animElle.jouer("repos"); animElle.vivre(dt, true); animLui.jouer("repos"); animLui.vivre(dt, true); animerNoël(horloge.elapsedTime, dt);
    renderer.render(salle, camera);
    return;
  }
  // Si le téléphone peine, on baisse la finesse de l'image plutôt que la fluidité.
  if (++images === 120) {
    const fps = 120000 / (performance.now() - depuis);
    if (fps < 40 && renderer.getPixelRatio() > 1) renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() - 0.5));
    images = 0; depuis = performance.now();
  }
  // la caméra tourne autour d'elle avec le joystick de droite
  lacet -= vue.x * 2.3 * dt;
  plongée = Math.min(1.05, Math.max(-0.06, plongée + vue.y * 1.3 * dt));
  const saute = sauteVoulu; sauteVoulu = false;
  if (lieu === "course") {
    lacet = course.avancer(dt, { dir, force, sprinte, saute, lacet, plongée, libre: doigtGauche === null && !vue.x && performance.now() - dernierRegard > 1400 }, camera);
    if (lieu !== "course") { lacet = 0; return; }        // de retour dans la salle, face au tableau
    $("manette").hidden = false; cible_ = course.peutAttraper() ? course.attraper : null;
    $("agir").hidden = !cible_; if (cible_) $("agir").textContent = "Attraper !";
    renderer.render(course.monde, camera);
    return;
  }
  if (lieu === "forge" && doigtGauche === null && !vue.x && performance.now() - dernierRegard > 900) { const c = forge.capVersLui(); lacet += Math.atan2(Math.sin(c - lacet), Math.cos(c - lacet)) * Math.min(1, dt * 3.6); plongée += (0.1 - plongée) * Math.min(1, dt * 1.5); }
  const devant = new THREE.Vector3(-Math.sin(lacet), 0, -Math.cos(lacet));       // là où regarde la caméra, à plat
  // elle se déplace par rapport à la caméra ; le bouton sprint la lance droit devant elle
  const veut = dir.lengthSq() > 0;
  let mx = Math.cos(lacet) * dir.x + devant.x * dir.y, mz = -Math.sin(lacet) * dir.x + devant.z * dir.y;
  if (sprinte && !veut) { mx = Math.sin(elle.rotation.y); mz = Math.cos(elle.rotation.y); }
  const bouge = !répliques && (veut || sprinte) && !(lieu === "forge" && forge.figée());
  const allure = sprinte ? "sprint" : force > 0.5 ? "course" : "marche";
  const vitesse = { sprint: 11.5, course: 7.7, marche: 1.6 }[allure];           // accordées aux foulées, pour que les pieds ne glissent pas
  const tourner = (vers, raideur) => { elle.rotation.y += Math.atan2(Math.sin(vers - elle.rotation.y), Math.cos(vers - elle.rotation.y)) * Math.min(1, dt * raideur); };
  if (bouge) {
    const p = elle.position;
    p.x += mx * vitesse * dt;
    p.z += mz * vitesse * dt;
    if (lieu === "salle") {
      p.x = Math.max(-SALLE.couloir, Math.min(SALLE.couloir, p.x));     // elle reste sur le tapis, entre les cordons
      if (numéro > 1) cadeaux.repousser(p);
      p.z = Math.max(SALLE.zFond, Math.min(SALLE.zPorte, p.z));
    } else if (lieu === "forge") forge.limiter(p);
    else if (lieu === "musee") pièce.limiter(p);
    else if (p.length() > LIMITE) p.setLength(LIMITE);
    for (const o of lieu === "forge" ? [] : lieu === "musee" ? [...pièce.OBSTACLES, { x: lui.position.x, z: lui.position.z, r: pièce.RLUI }] : lieu === "salle" ? [{ x: lui.position.x, z: lui.position.z, r: 0.75 }, ...(numéro === 3 ? [grinch.SOCLE] : numéro === 4 ? lutin.OBSTACLES : [])] : obstacles) {          // on ne traverse ni la glace ni les cibles
      const dx = p.x - o.x || 0.05, dz = p.z - o.z, d = Math.hypot(dx, dz);      // pile en face, on glisse quand même sur le côté
      if (d < o.r) { p.x = o.x + dx / d * o.r; p.z = o.z + dz / d * o.r; }
    }
    animElle.couper();
    attente = 0;
  }
  // le tir : elle dégaine, se tourne vers là où regarde la caméra, et tire tant que le bouton est tenu
  if (tire && !répliques) {
    dégainée = 2.4; animElle.couper(); attente = 0;
    if (état === "rangée" || état === "rengaine") passer("dégaine");
  }
  dégainée -= dt; tÉtat += dt;
  if (état === "dégaine") {
    if (tÉtat > 0.19 && !enMain) tenir("main");          // l'instant où ses doigts se referment sur la crosse
    if (tÉtat >= DURÉE_GESTE) passer("vise");
  } else if (état === "vise") {
    if (dégainée <= 0) passer("rengaine");
  } else if (état === "rengaine") {
    if (tÉtat > 0.36 && enMain) tenir("étui");
    if (tÉtat >= DURÉE_GESTE) passer("rangée");
  }
  // les bras de l'arme prennent le dessus sur l'animation du corps, avec un court fondu à l'entrée et à la sortie
  if (brasCourant) brasCourant.setEffectiveWeight(30 * Math.max(0, Math.min(1, état === "dégaine" ? tÉtat / 0.1 : état === "rengaine" ? (DURÉE_GESTE - tÉtat) / 0.1 : 1)));
  if (état !== "rangée") tourner(Math.atan2(devant.x, devant.z), 14);
  else if (bouge) tourner(Math.atan2(mx, mz), 11);    // elle se tourne vers sa direction au lieu de pivoter d'un coup
  cadence -= dt;
  if (tire && !répliques && état === "vise" && tÉtat > 0.08 && cadence <= 0) { cadence = 0.27; tirer(devant); }
  const écartLui = lieu === "forge" ? 99 : lui.position.distanceTo(elle.position), près = écartLui < 4.2;
  if (!bouge && !répliques && état === "rangée") {   // à l'arrêt, elle ne reste pas figée : un regard, la nuque, un étirement
    attente += dt;
    if (attente > seuil) { animElle.geste(["regard", "nuque", "regard", "etire"][Math.floor(Math.random() * 4)]); attente = 0; seuil = 7 + Math.random() * 7; }
  }
  if (près && !salué && !répliques) { salué = true; animLui.geste("salut"); if (!bouge && état === "rangée") animElle.geste("salut"); }
  if (répliques) animLui.couper();
  else if ((attenteLui += dt) > seuilLui) { animLui.geste("regard"); attenteLui = 0; seuilLui = 11 + Math.random() * 9; }
  if (saute && !enAir && !répliques) { enAir = true; élan = ÉLAN * 0.8; corps.décolle(); animElle.couper(); attente = 0; }
  if (enAir) { élan -= GRAVITÉ * dt; elle.position.y += élan * dt; if (elle.position.y <= 0) { elle.position.y = 0; enAir = false; corps.atterrit(élan); } }
  animElle.jouer(bouge && !enAir ? allure : "repos");
  animLui.jouer(répliques ? "parle" : "repos");
  animElle.vivre(dt, près || !!répliques);
  corps.pose(dt, enAir, élan, horloge.elapsedTime);
  animLui.vivre(dt, près);
  const versElle = Math.atan2(elle.position.x - lui.position.x, elle.position.z - lui.position.z);
  lui.rotation.y += Math.atan2(Math.sin(versElle - lui.rotation.y), Math.cos(versElle - lui.rotation.y)) * Math.min(1, dt * 4);

  const loin = lieu === "musee" ? 5.4 : 7.9, recul = loin * Math.cos(plongée);
  camera.position.set(elle.position.x - devant.x * recul, Math.max(0.5, 1.9 + loin * Math.sin(plongée)), elle.position.z - devant.z * recul);
  const vise = lieu === "musee" ? pièce.cadrer(camera, elle.position, lui, !!répliques, dt) : null;
  if (lieu === "salle") {                        // la caméra reste à l'intérieur des murs
    const bord = numéro > 1 ? 3 : 8.6;           // dans la salle de Noël, elle ne traverse pas les sapins
    camera.position.x = Math.max(-bord, Math.min(bord, camera.position.x));
    camera.position.z = Math.max(-14.5, Math.min(14.5, camera.position.z));
    camera.position.y = Math.min(8.5, camera.position.y);
  }
  if (vise) camera.lookAt(vise); else camera.lookAt(elle.position.x, 2.2, elle.position.z);
  let câlin = false;
  if (lieu === "forge") { forge.avancer(dt, horloge.elapsedTime); if (lieu !== "forge" || ouvert) return; forge.cadrer(camera, elle, devant, plongée); }
  else if (lieu === "musee") pièce.animer(horloge.elapsedTime, dt, elle, lui, Von.sound);
  else if (lieu === "dehors") {
    animer(horloge.elapsedTime, dt, elle.position);
    if (étape() === 2) câlin = course.accompagner(dt, elle, scene, [...obstacles, { x: lui.position.x, z: lui.position.z, r: 0.8 }], LIMITE, camera, Von.sound, !bouge && !répliques);     // le renne attrapé deux fois ne la quitte plus
  } else { animerNoël(horloge.elapsedTime, dt); grinch.animer(horloge.elapsedTime, dt); lutin.animer(horloge.elapsedTime, dt); cadeaux.animer(horloge.elapsedTime, dt, elle.position); }

  // rayons, gerbes de glace, cibles
  for (const r of rayons) {
    if (r.vie <= 0) continue;
    r.vie -= dt;
    const f = Math.max(0, r.vie / 0.13);
    r.dedans.material.opacity = f; r.dehors.material.opacity = f * 0.8;
    r.bouche.material.opacity = r.impact.material.opacity = f;
    r.bouche.scale.setScalar(0.9 + (1 - f) * 0.5); r.impact.scale.setScalar(1.2 + (1 - f) * 1.6);
    if (r.vie <= 0) r.g.visible = r.bouche.visible = r.impact.visible = false;
  }
  for (let i = éclats.length - 1; i >= 0; i--) {
    const e = éclats[i], P = e.pts.geometry.attributes.position;
    e.vie -= dt;
    for (let k = 0; k < P.count; k++) { e.v[k].y -= 9 * dt; P.setXYZ(k, P.getX(k) + e.v[k].x * dt, Math.max(0.05, P.getY(k) + e.v[k].y * dt), P.getZ(k) + e.v[k].z * dt); }
    P.needsUpdate = true;
    e.pts.material.opacity = Math.max(0, e.vie / 0.9);
    if (e.vie <= 0) { scene.remove(e.pts); e.pts.geometry.dispose(); éclats.splice(i, 1); }
  }
  for (const c of lieu === "dehors" ? cibles : []) {
    if (c.pv <= 0 && (c.retour -= dt) <= 0) { c.pv = PV_MAX; c.groupe.visible = true; c.obstacle.r = 1; }
    const blessée = c.pv > 0 && c.pv < PV_MAX;
    c.barre.hidden = !blessée;
    if (blessée) {
      const q = c.centre.clone().setY(2.1).project(camera);
      c.barre.hidden = q.z > 1;
      c.barre.style.left = (q.x + 1) / 2 * innerWidth + "px"; c.barre.style.top = (1 - q.y) / 2 * innerHeight + "px";
      c.jauge.style.width = c.pv / PV_MAX * 100 + "%";
    }
  }
  $("manette").hidden = !!répliques;

  // bouton d'action : la grotte ou le narrateur le plus proche
  cible_ = null;
  let libellé = "";
  const proche = lieu === "dehors" && grottes.find((g) => g.pos.distanceTo(elle.position) < 7.2);
  if (proche) { cible_ = () => entrer(proche); libellé = "Entrer : " + proche.def.nom; }
  else if (lieu === "salle" && numéro > 1 && cadeaux.prochain(elle.position)) { const n = cadeaux.prochain(elle.position); cible_ = () => choisirCadeau(n); libellé = "Choisir le cadeau n° " + n; }
  else if (lieu === "musee") { const a = pièce.action(elle.position, lui); if (a) { cible_ = () => agirAuMusée(a); libellé = a.libellé; } }
  else if (écartLui < 3) { cible_ = () => (lieu === "salle" ? parlerSalle() : dire(T.parler)); libellé = "Lui parler"; }
  else if (lieu === "salle" && elle.position.z < SALLE.zTableau) {
    const prête = mots.size >= T.salle.devinettes.length;
    cible_ = () => (numéro === 4 ? dire(tué() ? T.salle4.tableauVide : T.salle4.tableau) : numéro === 3 ? dire(T.salle3.tableau) : numéro === 2 ? dire(T.salle2.tableau) : prête ? direLaPhrase() : dire(T.salle.tableauFermé));
    libellé = prête && numéro === 1 ? "Dire le mot de passe" : "Regarder le tableau";
  } else if (lieu === "salle" && elle.position.z > SALLE.zSortie) { cible_ = sortirSalle; libellé = "Sortir"; }
  if (!cible_ && câlin) { cible_ = course.caresser; libellé = "Caresser le renne"; }
  $("agir").hidden = !cible_ || !!répliques || (lieu === "salle" && cadeaux.occupé());
  if (cible_) $("agir").textContent = libellé;

  renderer.render(lieu === "forge" ? forge.monde : lieu === "musee" ? pièce.monde : lieu === "salle" ? salle : scene, camera);
});

if (étape() === 2) setTimeout(() => course.apprivoiser(renderer).catch(() => {}), 2500);      // la clairière d'abord, puis il arrive
if (départ.get("forge")) { const p = +départ.get("forge"); entrerGrinch().then(() => lancerForge(true)).then(() => { if (p > 1) { forge.quitter(); duel(p); } }); }      // ?forge=1, 2 ou 3 : droit au duel, à cette phase
else if (départ.get("salle") === "3") entrerGrinch();
else if (départ.get("toit")) entrerLutin().then(() => lancerToit(true)).then(() => { window.essai = toit.essai; if (départ.get("toit") === "fin") toit.essai.scène(+départ.get("t") || 0); });      // ?toit=1 : droit au duel ; ?toit=fin : la scène qui le suit
else if (départ.get("salle") === "4") entrerLutin();
else if (départ.get("musee")) entrerMusée(départ.get("souvenir") ? rencontre : musée);      // ?musee=1 : droit au musée ; &souvenir=1 : droit derrière une toile
else if (départ.get("salle") || départ.get("combat")) entrerSalle(+départ.get("salle") === 2 ? 2 : 1);   // ?salle=2 : droit à la salle de Noël
if (départ.get("combat")) lancerCombat(true);       // ?combat=1 : droit au combat, pour les réglages (le choix du cadeau n'est pas retenu)
if (départ.get("course")) { entrerSalle(2); lancerCourse(true, +départ.get("course") === 2 ? 2 : 1); }   // ?course=1 ou 2 : droit dans la course
if (false) entrerSalle();            // ?salle=1 : arriver directement dans la salle blanche, pour les essais
if (!localStorage.getItem("clairiere:intro")) {
  localStorage.setItem("clairiere:intro", "1");
  dire(T.intro);
}
