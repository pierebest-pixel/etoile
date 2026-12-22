// La salle de Noël après le défi : les coffrets qui restent montent du sol sur leur piédestal, elle en choisit un, il s'envole vers elle.
import * as THREE from "three";
import { salle, audio } from "./salle.js";

const D = "cadeaux/", Z = -7.9, ÉCART = 1.42, TAILLE = 0.36, HAUT = 2.35 * TAILLE + 0.07;
const groupe = new THREE.Group(); groupe.visible = false; salle.add(groupe);
const chargeur = new THREE.TextureLoader();
const pièces = {};
async function pièce(nom) {                       // mêmes fichiers compacts que ceux des courses : la lumière est déjà peinte dans l'image
  if (pièces[nom]) return pièces[nom];
  const [t, map] = await Promise.all([fetch(D + nom + ".bin").then((r) => { if (!r.ok) throw new Error(nom); return r.arrayBuffer(); }), chargeur.loadAsync(D + nom + ".webp")]);
  map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const [n, m] = new Uint32Array(t, 0, 2), [x, y, z, e] = new Float32Array(t, 8, 4), g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Uint16Array(t, 24, n * 4), 4, true));
  g.setAttribute("uv", new THREE.BufferAttribute(new Uint16Array(t, 24 + n * 8, n * 2), 2, true));
  g.setIndex(new THREE.BufferAttribute(new (n < 65536 ? Uint16Array : Uint32Array)(t, 24 + n * 12, m), 1));
  const mat = new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false });
  return (pièces[nom] = () => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.scale.setScalar(e); const c = new THREE.Group(); c.add(o); return c; });
}
const rond = (dedans, dehors) => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, dedans); g.addColorStop(1, dehors); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const plan = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const texOmbre = rond("rgba(60,45,70,.5)", "rgba(60,45,70,0)"), texLueur = rond("rgba(255,196,84,.85)", "rgba(255,205,120,0)");

// des étincelles dorées : peintes en couleur, parce qu'une lumière ajoutée ne se voit pas sur du blanc
const NE = 260, pos = new Float32Array(NE * 3).fill(-99), vit = Array.from({ length: NE }, () => new THREE.Vector3()), vies = new Float32Array(NE); let kE = 0;
const étoile = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); x.translate(32, 32); x.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, r = k % 2 ? 7 : 30; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); const g = x.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, "#fff3c4"); g.addColorStop(0.35, "#f2b632"); g.addColorStop(1, "#c98a12"); x.fillStyle = g; x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const geoE = new THREE.BufferGeometry(); geoE.setAttribute("position", new THREE.BufferAttribute(pos, 3));
const étincelles = new THREE.Points(geoE, new THREE.PointsMaterial({ size: 0.15, map: étoile, transparent: true, alphaTest: 0.05, depthWrite: false, toneMapped: false })); étincelles.frustumCulled = false; groupe.add(étincelles);
function gerbe(x, y, z, n, force = 1) { for (let i = 0; i < n; i++) { const k = kE = (kE + 1) % NE, a = Math.random() * 6.28, r = (0.3 + Math.random()) * force; pos.set([x + Math.cos(a) * 0.3, y, z + Math.sin(a) * 0.3], k * 3); vit[k].set(Math.cos(a) * r, (0.6 + Math.random() * 1.8) * force, Math.sin(a) * r); vies[k] = 0.8 + Math.random() * 0.9; } }

let son = true;
function note(f, quand, durée, v) { if (!son) return; const a = audio(), t = a.currentTime + quand, g = a.createGain(); g.connect(a.destination); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + durée); for (const [m, k] of [[1, 1], [2.76, 0.25]]) { const o = a.createOscillator(), h = a.createGain(); h.gain.value = k; o.frequency.value = f * m; o.connect(h).connect(g); o.start(t); o.stop(t + durée); } }
const carillon = (notes, pas = 0.13, v = 0.07) => notes.forEach((f, k) => note(f, k * pas, 1.6, v));

let liste = [], mode = "", t0 = 0, élu = null, fini = null;   // mode : arrivée, attente, envol, repos
function socle(n, x, rang, ped, cof) {
  const g = new THREE.Group(), pied = ped(), boîte = new THREE.Group(), c = cof(); pied.scale.setScalar(TAILLE); c.scale.setScalar(TAILLE); boîte.add(c); boîte.position.y = HAUT; g.add(pied, boîte); g.position.set(x, 0, Z);
  const disque = (map, l, y) => { const o = new THREE.Mesh(plan, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); o.position.set(x, y, Z); o.scale.setScalar(l); groupe.add(o); return o; };
  const s = { n, x, rang, g, boîte, pied, ombre: disque(texOmbre, 1.9, 0.05), lueur: disque(texLueur, 2.6, 0.056), proche: 0, tour: (x < 0 ? 0.18 : x > 0 ? -0.18 : 0), arrivé: false };
  s.lueur.material.opacity = 0; groupe.add(g); return s;
}
function vider() { for (const s of liste) groupe.remove(s.g, s.ombre, s.lueur); liste = []; élu = null; }
export const restants = () => { const pris = +localStorage.getItem("clairiere:cadeau1") || 0; return [1, 2, 3, 4].filter((n) => n !== pris).slice(0, 3); };
export const choisi = () => +localStorage.getItem("clairiere:cadeau2") || 0;
export const restants3 = () => { const pris = [1, 2].map((k) => +localStorage.getItem("clairiere:cadeau" + k) || 0); return [1, 2, 3, 4].filter((n) => !pris.includes(n)).slice(0, 2); };      // après le Grinch, il en reste deux
export const choisi3 = () => +localStorage.getItem("clairiere:cadeau3") || 0;
export const restants4 = () => { const pris = [1, 2, 3].map((k) => +localStorage.getItem("clairiere:cadeau" + k) || 0); return [1, 2, 3, 4].filter((n) => !pris.includes(n)).slice(0, 1); };      // après le lutin, le dernier
export const choisi4 = () => +localStorage.getItem("clairiere:cadeau4") || 0;
export const coffret = async (n) => { const c = (await pièce("coffret_" + n))(); c.scale.setScalar(TAILLE); return c; };
export const préparer = (nombres) => Promise.all([pièce("piedestal"), ...nombres.map((n) => pièce("coffret_" + n))]);
// montre les coffrets : tous ceux qui restent, ou seulement celui qu'elle a déjà choisi
export async function installer(nombres, { arrivée = false, avecSon = true, puis = null } = {}) {
  const [ped, ...cof] = await préparer(nombres);
  vider(); son = avecSon; groupe.visible = true; fini = puis; t0 = 0; mode = arrivée ? "arrivée" : nombres.length === 1 ? "repos" : "attente";
  liste = nombres.map((n, k) => socle(n, (k - (nombres.length - 1) / 2) * ÉCART, k, ped, cof[k]));
  if (arrivée) for (const s of liste) { s.g.position.y = -3.2; s.boîte.scale.setScalar(0.001); s.ombre.material.opacity = 0; }
}
export const prêts = () => groupe.visible;
export const cacher = () => { groupe.visible = false; };
export const occupé = () => groupe.visible && (mode === "arrivée" || mode === "envol");
export const prochain = (P) => { if (!groupe.visible || mode !== "attente") return null; let b = null, d = 1.75; for (const s of liste) { const l = Math.hypot(P.x - s.x, P.z - Z); if (l < d) { d = l; b = s; } } return b?.n || null; };
export function repousser(P) { if (!groupe.visible) return; for (const s of liste) { const dx = P.x - s.x, dz = P.z - Z, l = Math.hypot(dx, dz), r = 0.78; if (l < r && l > 0) { P.x = s.x + dx / l * r; P.z = Z + dz / l * r; } } }
export function choisir(n, puis) { élu = liste.find((s) => s.n === n); mode = "envol"; t0 = 0; fini = puis; carillon([523, 659, 784, 1047, 1319], 0.11, 0.08); }

const doux = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
export function animer(t, dt, P) {
  if (!groupe.visible) return;
  t0 += dt;
  if (mode === "arrivée") {
    let tous = true;
    for (const s of liste) {
      const u = t0 - 0.3 - s.rang * 0.75, k = doux(u / 1.1), b = Math.max(0, Math.min(1, (u - 0.95) / 0.5));
      s.g.position.y = -3.2 * (1 - k); s.ombre.material.opacity = k;
      s.boîte.scale.setScalar(Math.max(0.001, b < 1 ? doux(b) * (1 + 0.22 * Math.sin(b * Math.PI)) : 1)); s.boîte.rotation.y = s.tour + (1 - doux(b)) * 4;
      if (u > 0 && u < 1.1 && Math.random() < dt * 30) gerbe(s.x, 0.1, Z, 1, 0.6);
      if (u > 1.05 && !s.arrivé) { s.arrivé = true; gerbe(s.x, HAUT + 0.5, Z, 34, 1.3); carillon([[523, 784], [587, 880], [659, 1047]][s.rang % 3], 0.1); }
      if (u < 1.6) tous = false;
    }
    if (tous) { mode = "attente"; const f = fini; fini = null; f?.(); }
  }
  if (mode === "attente" || mode === "repos") for (const s of liste) {     // le coffret devant elle se soulève et brille
    const près = mode === "attente" && prochain(P) === s.n ? 1 : 0; s.proche += (près - s.proche) * Math.min(1, dt * 6);
    s.boîte.position.y = HAUT + s.proche * (0.16 + 0.03 * Math.sin(t * 2.4)); s.boîte.rotation.y = s.tour + s.proche * Math.sin(t * 0.9) * 0.35; s.boîte.scale.setScalar(1 + s.proche * 0.06);
    if (mode === "repos") { s.boîte.position.y = HAUT + 0.75 + Math.sin(t * 2) * 0.04; s.boîte.scale.setScalar(1.3); s.pose = (s.pose || 0) + dt; s.boîte.rotation.y = Math.sin(s.pose * 0.6) * 0.4; }      // celui qu'elle a choisi reste en l'air, en grand
    s.lueur.material.opacity = mode === "repos" ? 0.6 + 0.15 * Math.sin(t * 1.6) : s.proche;
    if (Math.random() < dt * (mode === "repos" ? 3 : 1 + s.proche * 9)) gerbe(s.x, HAUT + 0.3 + Math.random() * 0.9, Z, 1, 0.3);
  }
  if (mode === "envol") {
    for (const s of liste) {
      if (s === élu) {
        const k = doux(t0 / 1.3); s.g.position.x = s.x * (1 - k); s.ombre.position.x = s.lueur.position.x = s.g.position.x; s.lueur.material.opacity = Math.max(s.lueur.material.opacity, k * 0.8);
        s.boîte.position.y = HAUT + k * 0.75 + Math.sin(t * 2) * 0.04; s.boîte.rotation.y = s.tour * (1 - k) + doux(t0 / 3.2) * Math.PI * 4; s.boîte.scale.setScalar(1 + k * 0.3);
        if (t0 > 0.4 && Math.random() < dt * 60) gerbe(s.g.position.x, s.boîte.position.y + 0.5, Z, 2, 1);
      } else { const k = doux(t0 / 1.4); s.g.position.y = -3.6 * k; s.ombre.material.opacity = 1 - k; s.lueur.material.opacity *= 0.9; }
    }
    if (t0 > 1.4 && !élu.fête) { élu.fête = true; gerbe(0, HAUT + 1.2, Z, 120, 2.2); carillon([1047, 1319, 1568, 2093], 0.07, 0.06); }
    if (t0 > 3.4) { const s = élu; for (const q of liste) if (q !== s) groupe.remove(q.g, q.ombre, q.lueur); liste = [s]; s.x = 0; s.tour = 0; s.boîte.rotation.y = 0; s.proche = 1; mode = "repos"; const f = fini; fini = null; f?.(); }
  }
  for (let k = 0; k < NE; k++) { if (vies[k] <= 0) continue; if ((vies[k] -= dt) <= 0) { pos[k * 3 + 1] = -99; continue; } const v = vit[k]; v.y -= 2.2 * dt; pos[k * 3] += v.x * dt; pos[k * 3 + 1] += v.y * dt; pos[k * 3 + 2] += v.z * dt; }
  geoE.attributes.position.needsUpdate = true;
}
