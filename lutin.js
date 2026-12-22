// La quatrième grotte : la même salle blanche, passée entre les mains du lutin farceur. Son portique de sucre d'orge, le sapin pendu à l'envers,
// ses empreintes d'encre jusqu'au plafond, et son tableau à l'encre qui n'arrête pas de bouger. Les pièces sont éclairées hors du jeu, dans lutin/.
import * as THREE from "three";
import { GLTFLoader } from "./lib/loaders/GLTFLoader.js";
import { DRACOLoader } from "./lib/loaders/DRACOLoader.js";
import { salle, TABLEAU, toileVide } from "./salle.js";

const π = Math.PI, OMBRE = new Set(["cadeaux", "tour_cadeaux", "canne", "poteau", "sapin", "portique", "farceur", "bottes", "boite_diable", "boite_plongeon"]);
// nom : [x, y, z, angle, taille, miroir]
const POSES = {
  portique: [[0, 0, 0.6, 0, 1]],
  volutes: [[0, 0, -14.93, 0, 1], [0, 0, -14.93, 0, 1, -1]],
  rubans: [[-9, 0, 0, 0, 1], [9, 0, 0, 0, 1, -1]],
  lustre: [[0, 11.55, -7.6, 0, 0.72]],
  boite_diable: [[-5.5, 0, -7.6, 0.45, 1]], farceur: [[-5.5, 0, -7.6, 0.45, 1]], boite_plongeon: [[5.4, 0, -6.6, -0.5, 1]], bottes: [[5.4, 0.3, -6.6, -0.5, 1]],
  sapin: [[-6.6, 0, -12, 0.2, 1.05], [6.8, 0, -11.6, 0, 1.12, -1], [-6.3, 0, -2.6, 0.5, 1], [6.4, 0, -2.2, -0.4, 1.05], [-6.6, 0, 5.4, 0, 1.1, -1], [6.4, 0, 5.8, 0.3, 1]],
  canne: [[-4, 0, -11.2, 0, 1, -1], [4, 0, -11.2, 0, 1], [-4.1, 0, -4.4, 0.2, 1, -1], [4.1, 0, -4.2, -0.2, 1], [-4.1, 0, 5.2, 0.2, 1, -1], [4.1, 0, 5.2, -0.2, 1]],
  tour_cadeaux: [[7.4, 0, -8.8, -0.4, 1], [-7.4, 0, 1.8, 0.3, 1], [-4.6, 0, -12.6, 0.4, 0.8]],
  cadeaux: [[4.9, 0, -13, -0.3, 1], [-5.2, 0, 8.6, 0.4, 1.1], [5.3, 0, 8.8, -0.5, 1.1], [7.2, 0, 1.6, -0.6, 1.1], [-7.6, 0, -9.8, 0.6, 0.9]],
  poteau: [-1, 1].flatMap((s) => [-10.4, -7.8, -5.2, -2.6, 4.4, 7, 9.6].map((z) => [s * 2.35, 0, z, 0, 1])),
  lampion: [], lampion2: [],
};
for (let k = 0; k < 14; k++) { const s = k % 2 ? 1 : -1, z = -12 + Math.floor(k / 2) * 3.4; POSES[k % 4 < 2 ? "lampion" : "lampion2"].push([s * (4.9 + (k * 7 % 5) * 0.55), 11.6, z, 0, 1.05 + (k % 3) * 0.2, 1, 1.6 + (k * 5 % 7) * 0.32]); }
export const OBSTACLES = [{ x: -5.5, z: -7.6, r: 1.9 }, { x: 5.4, z: -6.6, r: 1.7 }, { x: -4, z: 0.6, r: 0.9 }, { x: 4, z: 0.6, r: 0.9 }];

let groupe = null, toiles = [], flocons = null, prêt = null, lustre = null, diable = null, bottes = null, vue = -1, mort = false; const lampions = [];
async function construire() {
  const image = (f, couleur = true) => new THREE.TextureLoader().loadAsync("lutin/" + f).then((t) => { if (couleur) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; } return t; });
  const noms = Object.keys(POSES), draco = new DRACOLoader().setDecoderPath("forge/draco/"), chargeur = new GLTFLoader().setDRACOLoader(draco);
  const [pièces, traits, [cadre, relief, tapis, halo, mur0, mur1]] = await Promise.all([
    Promise.all(noms.map((n) => chargeur.loadAsync(`lutin/${n}.glb`))),
    Promise.all(["a", "b", "c", "d", "e"].map((k) => image(`tableau4${k}.jpg`))),
    Promise.all([image("cadre4.webp"), image("cadre4_relief.png", false), image("tapis4.webp"), image("halo.webp"), image("mur0.webp"), image("mur1.webp")])]);
  draco.dispose();
  const g = new THREE.Group(); g.visible = false; toiles = traits;
  noms.forEach((nom, i) => {
    let modèle = null; pièces[i].scene.updateMatrixWorld(true); pièces[i].scene.traverse((o) => { if (o.isMesh) modèle = o; });
    const map = modèle.material.map; map.anisotropy = 4;                       // la lumière est déjà peinte dans l'image : rien à recalculer
    const matière = new THREE.MeshBasicMaterial({ map, toneMapped: false, side: nom === "volutes" || nom === "rubans" ? THREE.DoubleSide : THREE.FrontSide });
    const fil = new THREE.MeshBasicMaterial({ color: 0xb98a3a, toneMapped: false });
    for (const [x, y, z, a, t, miroir = 1, corde = 0] of POSES[nom]) {
      const o = new THREE.Mesh(modèle.geometry, matière), p = new THREE.Group();
      o.scale.set(miroir, 1, 1); p.add(o); p.position.set(x, y - corde, z); p.rotation.y = a; p.scale.setScalar(t); o.castShadow = OMBRE.has(nom);
      if (corde) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, corde / t, 5), fil); c.position.y = corde / t / 2; p.add(c); lampions.push({ o: p, ph: x * 3 + z }); }
      if (nom === "lustre") lustre = p; if (nom === "farceur") diable = p; if (nom === "bottes") bottes = p;
      g.add(p);
    }
  });
  // le cadre : l'image détourée, remise en relief point par point
  const nx = 140, ny = 192, c = document.createElement("canvas"); c.width = nx; c.height = ny;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(relief.image, 0, 0);
  const d = x.getImageData(0, 0, nx, ny).data, géo = new THREE.PlaneGeometry(11 * 1400 / 1920, 11, nx - 1, ny - 1), P = géo.attributes.position;
  for (let k = 0; k < P.count; k++) P.setZ(k, 0.06 + d[k * 4] / 255 * 0.8);
  const bois = new THREE.Mesh(géo, new THREE.MeshBasicMaterial({ map: cadre, alphaTest: 0.5, toneMapped: false }));
  bois.position.set(0, TABLEAU.y + 0.32, TABLEAU.z); bois.castShadow = true; g.add(bois);
  // l'encre : le grand cercle derrière le cadre, les volutes et les empreintes sur les deux murs
  const encre = (map, l, h, px, py, pz, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); m.position.set(px, py, pz); m.rotation.y = ry; m.renderOrder = -1; g.add(m); };
  encre(halo, 15.4, 11.4, 0, 5.75, TABLEAU.z - 0.03, 0); encre(mur0, 27, 10.6, -8.95, 5.6, 0, π / 2); encre(mur1, 27, 10.6, 8.95, 5.6, 0, -π / 2);
  tapis.wrapT = THREE.RepeatWrapping; tapis.repeat.set(1, 7);
  const laine = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 25.2, 4, 28).rotateX(-π / 2), new THREE.MeshBasicMaterial({ map: tapis, toneMapped: false }));
  laine.position.set(0, 0.036, 0.9); g.add(laine);
  const ombre = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 25.2, 4, 28).rotateX(-π / 2), new THREE.ShadowMaterial({ opacity: 0.3 })); ombre.position.set(0, 0.044, 0.9); ombre.receiveShadow = true; g.add(ombre);
  // la neige qui remonte vers le plafond, mêlée de paillettes
  const n = 260, p = new Float32Array(n * 3), q = new Float32Array(n * 3), teintes = [[0.72, 0.8, 0.95], [0.95, 0.72, 0.25], [0.85, 0.12, 0.14]];
  for (let k = 0; k < n; k++) { p.set([(Math.random() - 0.5) * 16, Math.random() * 11, Math.random() * 27 - 14.5], k * 3); q.set(teintes[k % 5 === 0 ? 1 : k % 9 === 0 ? 2 : 0], k * 3); }
  const b = document.createElement("canvas"); b.width = b.height = 32; const y = b.getContext("2d"), h = y.createRadialGradient(16, 16, 0, 16, 16, 16); h.addColorStop(0, "#fff"); h.addColorStop(0.5, "rgba(255,255,255,.9)"); h.addColorStop(1, "rgba(255,255,255,0)"); y.fillStyle = h; y.fillRect(0, 0, 32, 32);
  const gp = new THREE.BufferGeometry(); gp.setAttribute("position", new THREE.BufferAttribute(p, 3)); gp.setAttribute("color", new THREE.BufferAttribute(q, 3));
  flocons = new THREE.Points(gp, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(b), size: 0.1, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); flocons.frustumCulled = false; g.add(flocons);
  salle.add(g); groupe = g;
}
export const préparer = () => (prêt ||= construire().catch((e) => { prêt = null; throw e; }));
export function montrer(oui) {
  if (groupe) groupe.visible = oui;
  if (oui) { mort = localStorage.getItem("clairiere:pimprelin") === "1"; diable.visible = bottes.visible = !mort; vue = mort ? 4 : 0; toileVide(toiles[vue]); }
}
export function animer(t, dt) {
  if (!groupe || !groupe.visible) return;
  // la peinture redessinée à la main : trois encrages qui alternent, et de temps en temps le clin d'œil
  const k = mort ? 4 : t % 6.5 > 5.8 ? 3 : Math.floor(t * 5) % 3;
  if (k !== vue) { vue = k; toileVide(toiles[k]); }
  for (const l of lampions) { l.o.rotation.z = Math.sin(t * 1.1 + l.ph) * 0.05; l.o.rotation.x = Math.sin(t * 0.8 + l.ph * 2) * 0.035; }
  lustre.rotation.y += dt * 0.12;
  const s = Math.abs(Math.sin(t * 3.1)) * Math.max(0, Math.sin(t * 0.7)); diable.scale.set(1 - s * 0.02, 1 + s * 0.045, 1 - s * 0.02);      // le ressort le fait sautiller
  bottes.rotation.z = Math.sin(t * 5.2) * 0.05 * Math.max(0, Math.sin(t * 0.9)); // il gigote pour ressortir
  const P = flocons.geometry.attributes.position;
  for (let q = 0; q < P.count; q++) { const y = P.getY(q) + (0.3 + (q % 5) * 0.12) * dt; P.setY(q, y > 11.4 ? 0 : y); P.setX(q, P.getX(q) + Math.sin(t * 0.6 + q) * 0.12 * dt); }
  P.needsUpdate = true;
}
