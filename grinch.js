// La troisième grotte : la même salle blanche, crevée par la machine du Grinch mécanique. Tuyaux, engrenages qui tournent, sapins de fer,
// cages de cadeaux volés, et le socle vide de son cadeau à elle. Le décor est sculpté hors du jeu et rangé dans grinch/salle3.bin.
import * as THREE from "three";
import { salle, reflets, TABLEAU, toileVide } from "./salle.js";

const lin = (r, g, b) => new THREE.Color().setRGB(r, g, b);          // couleurs linéaires, comme dans l'atelier
const roues = [];
let groupe = null, toile = null, braises = null, feux = [], prêt = null;

// une patine : des taches de roussi et de brillant, projetées sur chaque pièce de métal
function patine() {
  const N = 256, c = document.createElement("canvas"); c.width = c.height = N;
  const x = c.getContext("2d"); x.fillStyle = "#d8d8d8"; x.fillRect(0, 0, N, N);
  for (let k = 0; k < 900; k++) {
    const px = Math.random() * N, py = Math.random() * N, r = 2 + Math.random() ** 3 * 34, v = Math.random() < 0.6 ? 60 : 255;
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
      if (px + ox < -r || px + ox > N + r || py + oy < -r || py + oy > N + r) continue;
      const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); g.addColorStop(0, `rgba(${v},${v},${v},.20)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(px + ox - r, py + oy - r, 2 * r, 2 * r);
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function matières() {
  const p = patine();
  const métal = (c, roughness, envMapIntensity = 1.4) => new THREE.MeshStandardMaterial({ color: c, map: p, metalness: 1, roughness, envMap: reflets, envMapIntensity });
  const laqué = (c, roughness = 0.25, metalness = 0.3) => new THREE.MeshStandardMaterial({ color: c, roughness, metalness, envMap: reflets, envMapIntensity: 0.8 });
  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const feu = (c) => { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); m.userData.c = c.clone(); feux.push(m); return m; };
  return {
    fer: Object.assign(métal(lin(0.085, 0.09, 0.14), 0.45, 0.8), { metalness: 0.55 }), acier: métal(lin(0.55, 0.57, 0.62), 0.32), laiton: métal(lin(0.92, 0.60, 0.20), 0.28, 1.6), cuivre: métal(lin(0.86, 0.36, 0.17), 0.32, 1.5), rouille: Object.assign(métal(lin(0.26, 0.10, 0.05), 0.6, 0.9), { metalness: 0.7 }),
    suie: mat(lin(0.03, 0.026, 0.034)), braise: feu(lin(1, 0.24, 0.02)), ampoule: feu(lin(1, 0.62, 0.12)), sousol: feu(lin(1, 0.26, 0.02)),
    rubisv: laqué(lin(0.75, 0.004, 0.008), 0.1), bv0: laqué(lin(0.6, 0.01, 0.02), 0.14, 0.5), bv1: laqué(lin(0.85, 0.5, 0.1), 0.14, 0.7), bv2: laqué(lin(0.02, 0.1, 0.4), 0.14, 0.5), bv3: laqué(lin(0.7, 0.7, 0.75), 0.14, 0.5),
    p0: laqué(lin(0.42, 0.012, 0.02), 0.5, 0), p1: laqué(lin(0.012, 0.16, 0.07), 0.5, 0), p2: laqué(lin(0.02, 0.05, 0.3), 0.5, 0), p3: laqué(lin(0.55, 0.46, 0.32), 0.5, 0), p4: laqué(lin(0.26, 0.02, 0.1), 0.5, 0),
    r0: métal(lin(0.83, 0.55, 0.16), 0.3), r1: mat(lin(0.85, 0.84, 0.8)), orr: métal(lin(0.95, 0.62, 0.16), 0.22, 1.8), cire: mat(lin(0.1, 0.02, 0.02)), marbre: mat(lin(0.8, 0.8, 0.84)), neige: mat(lin(0.9, 0.93, 1)),
    velours: mat(lin(0.42, 0.008, 0.018)), velours2: mat(lin(0.2, 0.003, 0.008)),
    vitre: new THREE.MeshBasicMaterial({ color: 0x9fc4e6, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }),
  };
}
// salle3.bin : un en-tête, puis pour chaque matière ses points sur 16 bits, ses normales sur 8 bits et ses triangles
export function monter(données, M, groupe, tourner) {      // tourner : ce qu'on fait des pièces qui bougent
  const n = new DataView(données).getUint32(0, true), tête = JSON.parse(new TextDecoder().decode(new Uint8Array(données, 4, n))), base = 4 + n;
  for (const { m, t, c, e, v, i, g: grand, o } of tête.l) {
    const pos = new Int16Array(données, base + o, v * 4), nor = new Int8Array(données, base + o + v * 8, v * 4), Idx = grand ? Uint32Array : Uint16Array, idx = new Idx(données, base + o + v * 12, i);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 4, true)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.75);
    const matière = M[m] || M.fer;
    if (matière.map) {                              // la patine est projetée selon la face la plus tournée vers nous
      const uv = new Float32Array(v * 2), k = e / 32767 * 0.45;
      for (let q = 0; q < v; q++) {
        const x = pos[q * 4] * k, y = pos[q * 4 + 1] * k, z = pos[q * 4 + 2] * k, ax = Math.abs(nor[q * 4]), ay = Math.abs(nor[q * 4 + 1]), az = Math.abs(nor[q * 4 + 2]);
        uv[q * 2] = ax > ay && ax > az ? z : x; uv[q * 2 + 1] = ay >= ax && ay >= az ? z : y;
      }
      g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    }
    const pièce = new THREE.Mesh(g, matière);
    pièce.position.set(...c); pièce.scale.setScalar(e);
    pièce.userData.m = m;
    if (m === "marbre") pièce.castShadow = pièce.receiveShadow = true;
    if (m === "vitre") pièce.renderOrder = 3;
    if (t) tourner(pièce, t, tête.r); else groupe.add(pièce);
  }
}
async function construire() {
  const image = (f, couleur = true) => new THREE.TextureLoader().loadAsync("grinch/" + f).then((t) => { if (couleur) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; } return t; });
  const [données, tableau, cadre, relief, tapis, suie] = await Promise.all([
    fetch("grinch/salle3.bin").then((r) => { if (!r.ok) throw new Error("décor absent"); return r.arrayBuffer(); }), image("tableau3.jpg"), image("cadre3.webp"), image("cadre3_relief.png", false), image("tapis3.webp"), image("suie3.webp")]);
  groupe = new THREE.Group(); groupe.visible = false; toile = tableau; feux = [];
  monter(données, matières(), groupe, (pièce, t, R) => {               // les petites roues tournent plus vite, les voisines à contresens
    const [r, s] = R[t - 1]; roues.push({ o: pièce, axe: Math.abs(pièce.position.x) > 8.4 ? "x" : "z", v: s * (t % 2 ? 1 : -1) * 0.3 / r }); groupe.add(pièce);
  });

  // le cadre : l'image détourée, remise en relief point par point
  const nx = 140, ny = 192, c = document.createElement("canvas"); c.width = nx; c.height = ny;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(relief.image, 0, 0);
  const d = x.getImageData(0, 0, nx, ny).data, g = new THREE.PlaneGeometry(11 * 1400 / 1920, 11, nx - 1, ny - 1), P = g.attributes.position;
  for (let k = 0; k < P.count; k++) P.setZ(k, 0.06 + d[k * 4] / 255 * 0.74);
  const bois = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: cadre, alphaTest: 0.5, toneMapped: false }));
  bois.position.set(0, TABLEAU.y + 0.32, TABLEAU.z); bois.castShadow = true; groupe.add(bois);
  // la suie soufflée sur le mur
  const s = new THREE.Mesh(new THREE.PlaneGeometry(13.6, 14), new THREE.MeshBasicMaterial({ map: suie, transparent: true, depthWrite: false, toneMapped: false }));
  s.position.set(0, TABLEAU.y + 0.2, TABLEAU.z - 0.03); s.renderOrder = -1; groupe.add(s);
  // son tapis, tissé de rouages
  tapis.wrapT = THREE.RepeatWrapping; tapis.repeat.set(1, 7);
  const laine = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 25.2, 4, 28).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tapis }));
  laine.position.set(0, 0.036, 0.9); laine.receiveShadow = true; groupe.add(laine);

  // les étincelles qui montent
  const n = 220, p = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) p.set([(Math.random() - 0.5) * 15, Math.random() * 9, Math.random() * 26 - 14.5], k * 3);
  const b = document.createElement("canvas"); b.width = b.height = 32;
  const y = b.getContext("2d"), h = y.createRadialGradient(16, 16, 0, 16, 16, 16); h.addColorStop(0, "rgba(255,214,120,1)"); h.addColorStop(0.35, "rgba(255,120,20,.95)"); h.addColorStop(1, "rgba(255,70,0,0)"); y.fillStyle = h; y.fillRect(0, 0, 32, 32);
  const lueur = new THREE.CanvasTexture(b); lueur.colorSpace = THREE.SRGBColorSpace;
  const gb = new THREE.BufferGeometry(); gb.setAttribute("position", new THREE.BufferAttribute(p, 3));
  braises = new THREE.Points(gb, new THREE.PointsMaterial({ map: lueur, size: 0.11, transparent: true, depthWrite: false, toneMapped: false }));
  braises.frustumCulled = false; groupe.add(braises);
  salle.add(groupe);
}
export const préparer = () => (prêt ||= construire().catch((e) => { prêt = null; throw e; }));
export const SOCLE = { x: 0, z: -9.9, r: 1.15 };                       // on ne marche pas à travers
export function montrer(oui) {
  if (groupe) groupe.visible = oui;
  if (oui) toileVide(toile);
}
// L'appel : la caméra avance vers la toile, la lumière tremble, ses yeux s'allument. Rend « vrai » tant que la scène tient la caméra.
let appel = null; const yeux = [];
export function appeler(camera, fin) {
  if (!yeux.length) for (const u of [0.4835, 0.5225]) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: braises.material.map, transparent: true, depthWrite: false, toneMapped: false })); m.position.set((u - 0.5) * TABLEAU.l, TABLEAU.y + (0.5 - 0.3165) * TABLEAU.h, TABLEAU.z + 0.1); groupe.add(m); yeux.push(m); }
  const d = new THREE.Vector3(); camera.getWorldDirection(d); appel = { t0: performance.now(), de: camera.position.clone(), vu: camera.position.clone().addScaledVector(d, 7), fin };
}
export function animerAppel(camera) {
  if (!appel) return false;
  const k = Math.min(1, (performance.now() - appel.t0) / 3000), e = k * k * (3 - 2 * k), h = TABLEAU.y + (0.5 - 0.3165) * TABLEAU.h, s = e * e * 0.07;
  camera.position.lerpVectors(appel.de, new THREE.Vector3(0, h - 0.2, TABLEAU.z + 1.5), e); camera.position.x += (Math.random() - 0.5) * s; camera.position.y += (Math.random() - 0.5) * s;
  camera.lookAt(appel.vu.clone().lerp(new THREE.Vector3(0, h, TABLEAU.z), Math.min(1, e * 1.5)));
  for (const o of yeux) { o.visible = true; o.material.opacity = Math.min(1, k * 1.6); o.scale.setScalar(0.03 + e * 0.3 + Math.random() * e * 0.05); }
  for (const r of roues) r.o.rotation[r.axe] += r.v * 0.12 * k;       // et toute sa machine s'emballe
  if (k >= 1) { const f = appel.fin; appel = null; for (const o of yeux) o.visible = false; f(); }
  return true;
}
export function animer(t, dt) {
  if (!groupe || !groupe.visible) return;
  for (const r of roues) r.o.rotation[r.axe] += r.v * dt;
  const souffle = 0.86 + 0.14 * Math.sin(t * 2.6) * Math.sin(t * 1.1);  // la forge respire
  for (const m of feux) m.color.copy(m.userData.c).multiplyScalar(souffle);
  const P = braises.geometry.attributes.position;
  for (let k = 0; k < P.count; k++) { const y = P.getY(k) + (0.35 + (k % 7) * 0.11) * dt; P.setY(k, y > 9.5 ? 0 : y); P.setX(k, P.getX(k) + Math.sin(t * 0.9 + k) * 0.16 * dt); }
  P.needsUpdate = true;
}
