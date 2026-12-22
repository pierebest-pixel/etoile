// La salle blanche : la première grotte. Une pièce vide, un tableau au fond, lui au centre.
// Et ce qui arrive quand elle dit le mot de passe au tableau.
import * as THREE from "three";

export const salle = new THREE.Scene();
salle.background = new THREE.Color(0xffffff);
// Les mesures de la pièce, en mètres. Elle entre côté +z, le tableau est au fond côté -z.
export const SALLE = { demiLargeur: 8.4, couloir: 2.35, zFond: -11.4, zPorte: 13.4, entrée: [0, 8.6], lui: [0, -1.5], lui2: [1.55, -9.7], lui3: [1.6, -7.7], lui4: [1.6, -8.6], zTableau: -9.6, zSortie: 11.8 };

const L = 18, H = 11.6, P = 30;
const ambiance = new THREE.HemisphereLight(0xffffff, 0xd6dcea, 2.0);
salle.add(ambiance);
const plafonnier = new THREE.DirectionalLight(0xffffff, 1.5);
plafonnier.position.set(5, 18, 9);
plafonnier.castShadow = true;
plafonnier.shadow.mapSize.set(2048, 2048);
Object.assign(plafonnier.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 50 });
plafonnier.shadow.bias = -0.0004;
salle.add(plafonnier);

// Un blanc pur, sans éclairage ni brume : les murs ne grisent pas. Seules les ombres et quelques lignes donnent le volume.
const blanc = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false });
const blancSol = blanc.clone(); Object.assign(blancSol, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4, color: blanc.color });      // toujours derrière le tapis ; sa couleur est celle des murs, elle change avec eux
const sol = new THREE.Mesh(new THREE.PlaneGeometry(L, P, 18, 30), blancSol);      // en carreaux d'un mètre : d'un seul tenant, il passait par-dessus le tapis vu de l'entrée
sol.rotation.x = -Math.PI / 2;
salle.add(sol);
const ombres = new THREE.Mesh(new THREE.PlaneGeometry(L, P, 18, 30), new THREE.ShadowMaterial({ opacity: 0.16, fog: false }));   // le sol ne reçoit que les ombres
ombres.rotation.x = -Math.PI / 2; ombres.position.y = 0.01; ombres.receiveShadow = true;
salle.add(ombres);
const mur = (l, h, x, y, z, ry) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), blanc);
  m.position.set(x, y, z); m.rotation.y = ry;
  salle.add(m);
};
mur(L, H, 0, H / 2, -P / 2, 0);
mur(L, H, 0, H / 2, P / 2, Math.PI);
mur(P, H, -L / 2, H / 2, 0, Math.PI / 2);
mur(P, H, L / 2, H / 2, 0, -Math.PI / 2);
const plafond = new THREE.Mesh(new THREE.PlaneGeometry(L, P), blanc);
plafond.rotation.x = Math.PI / 2; plafond.position.y = H;
salle.add(plafond);
// Dans une pièce toute blanche, l'œil a besoin de quelques lignes pour lire les volumes : des plinthes et des joints.
const trait = new THREE.MeshBasicMaterial({ color: 0xdfe4ee, toneMapped: false });
const barre = (l, h, p, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), trait); m.position.set(x, y, z); salle.add(m); };
for (const c of [-1, 1]) {
  barre(0.06, 0.16, P, c * (L / 2 - 0.03), 0.08, 0);
  barre(L, 0.16, 0.06, 0, 0.08, c * (P / 2 - 0.03));
  barre(0.05, 0.05, P, c * (L / 2 - 0.03), H - 0.03, 0);
  for (const z of [-7.5, 0, 7.5]) barre(0.04, H, 0.04, c * (L / 2 - 0.02), H / 2, z);
}
for (let k = -2; k <= 2; k++) {                   // dalles lumineuses au plafond
  const dalle = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.1), new THREE.MeshBasicMaterial({ color: 0xeef3fb, toneMapped: false }));
  dalle.rotation.x = Math.PI / 2; dalle.position.set(0, H - 0.02, k * 5.6);
  salle.add(dalle);
  barre(3.4, 0.05, 1.3, 0, H - 0.01, k * 5.6);
}

// ---------- le tableau : une huile ancienne dans un cadre d'apparat, éclairée comme au musée ----------
const LT = 3.9, HT = LT * 372 / 247, YT = 4.5, ZT = -P / 2 + 0.06;
const [image, image2] = await Promise.all(["tableau.jpg", "tableau2.jpg"].map((f) => new THREE.TextureLoader().loadAsync(f)));
for (const i of [image, image2]) { i.colorSpace = THREE.SRGBColorSpace; i.anisotropy = 8; }
const toile = new THREE.Mesh(new THREE.PlaneGeometry(LT, HT), new THREE.MeshBasicMaterial({ map: image, toneMapped: false }));
toile.position.set(0, YT, ZT + 0.05);
salle.add(toile);
// l'or a besoin de quelque chose à refléter : un ciel de salon dessiné, chaud en haut, sombre en bas, avec quelques éclats
export const reflets = (() => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 128;
  const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "#fff6dc"); g.addColorStop(0.45, "#c79a4a"); g.addColorStop(0.62, "#5a3a14"); g.addColorStop(1, "#120a04");
  x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  for (let k = 0; k < 9; k++) { x.fillStyle = "rgba(255,250,230,.9)"; x.beginPath(); x.ellipse(14 + k * 28, 22 + (k % 3) * 9, 7, 3, 0, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const or = new THREE.MeshStandardMaterial({ color: 0xd9a83e, metalness: 1, roughness: 0.27, envMap: reflets, envMapIntensity: 1.5 });
const orSombre = new THREE.MeshStandardMaterial({ color: 0x9c6f22, metalness: 1, roughness: 0.42, envMap: reflets, envMapIntensity: 1.1 });
// Le bois sculpté : un relief d'enroulements, de feuilles et de rinceaux, dessiné puis converti en carte de relief,
// pour que même les faces plates du cadre paraissent ciselées.
const ciselure = (() => {
  const N = 256, c = document.createElement("canvas"); c.width = c.height = N;
  const x = c.getContext("2d");
  x.fillStyle = "#555"; x.fillRect(0, 0, N, N);
  x.lineCap = "round";
  const rinceau = (cx, cy, r, sens, ton) => {            // une spirale qui s'enroule, épaisse au départ, fine au cœur
    for (let k = 0; k < 60; k++) {
      const a0 = k * 0.16 * sens, a1 = (k + 1) * 0.16 * sens, r0 = r * (1 - k / 66), r1 = r * (1 - (k + 1) / 66);
      x.strokeStyle = ton; x.lineWidth = 9 * (1 - k / 70) + 1.5;
      x.beginPath(); x.moveTo(cx + Math.cos(a0) * r0, cy + Math.sin(a0) * r0); x.lineTo(cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1); x.stroke();
    }
  };
  const feuille = (cx, cy, a, l, ton) => {               // une feuille pointue, nervurée
    x.save(); x.translate(cx, cy); x.rotate(a);
    x.fillStyle = ton; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.5, -l * 0.3, l, 0); x.quadraticCurveTo(l * 0.5, l * 0.3, 0, 0); x.fill();
    x.strokeStyle = "#333"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, 0); x.lineTo(l, 0); x.stroke();
    x.restore();
  };
  for (const [ox, oy] of [[0, 0], [N, 0], [0, N], [N, N], [N / 2, N / 2]]) {     // le motif se raccorde d'une tuile à l'autre
    rinceau(ox, oy, 54, 1, "#e8e8e8"); rinceau(ox + (ox ? -1 : 1) * 0, oy, 30, -1, "#bdbdbd");
    for (let k = 0; k < 8; k++) feuille(ox + Math.cos(k * 0.785) * 58, oy + Math.sin(k * 0.785) * 58, k * 0.785, 34, "#d0d0d0");
  }
  for (let k = 0; k < 4; k++) { const a = k * 1.5708 + 0.785; for (let q = 1; q < 4; q++) feuille(N / 2 + Math.cos(a) * q * 30, N / 2 + Math.sin(a) * q * 30, a + (q % 2 ? 0.9 : -0.9), 22, "#f4f4f4"); }
  const src = x.getImageData(0, 0, N, N).data, out = x.createImageData(N, N), h = (px, py) => src[(((py + N) % N) * N + ((px + N) % N)) * 4] / 255;
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const gx = (h(px + 1, py) - h(px - 1, py)) * 3.2, gy = (h(px, py + 1) - h(px, py - 1)) * 3.2, n = Math.hypot(gx, gy, 1), k = (py * N + px) * 4;
    out.data[k] = (-gx / n * 0.5 + 0.5) * 255; out.data[k + 1] = (gy / n * 0.5 + 0.5) * 255; out.data[k + 2] = (1 / n * 0.5 + 0.5) * 255; out.data[k + 3] = 255;
  }
  x.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.6, 1.6);
  return t;
})();
for (const m of [or, orSombre]) { m.normalMap = ciselure; m.normalScale = new THREE.Vector2(1.1, 1.1); m.flatShading = false; }
const grenat = new THREE.MeshStandardMaterial({ color: 0x7a0a16, metalness: 0.6, roughness: 0.12, envMap: reflets, envMapIntensity: 2, emissive: 0x3a0006, flatShading: true });
const vif = new THREE.MeshStandardMaterial({ color: 0xe9bd52, metalness: 1, roughness: 0.2, envMap: reflets, envMapIntensity: 1.7, flatShading: true });
const cadre = new THREE.Group();
cadre.position.set(0, YT, ZT);
salle.add(cadre);
const dore = (geo, x, y, z, mat = or) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; cadre.add(m); return m; };
const relief = (forme, ep, biseau = 0.012) => new THREE.ExtrudeGeometry(forme, { depth: ep, bevelEnabled: true, bevelThickness: biseau, bevelSize: biseau, bevelSegments: 1 });
const poly = (pts) => { const f = new THREE.Shape(); pts.forEach(([x, y], k) => f[k ? "lineTo" : "moveTo"](x, y)); f.closePath(); return f; };
const semer = (geo, mat, liste) => {                      // beaucoup de petites pièces identiques, posées d'un coup
  const inst = new THREE.InstancedMesh(geo, mat, liste.length), m = new THREE.Object3D();
  liste.forEach(([x, y, z, rz = 0, sx = 1, sy = 1, sz = 1], k) => { m.position.set(x, y, z); m.rotation.set(0, 0, rz); m.scale.set(sx, sy, sz); m.updateMatrix(); inst.setMatrixAt(k, m.matrix); });
  inst.castShadow = true;
  cadre.add(inst);
};
const lx = LT / 2, hy = HT / 2;

// 1. la gloire : des rayons d'or qui jaillissent derrière le cadre, longs et courts en alternance
{
  const rayon = relief(poly([[-0.085, 0], [0.085, 0], [0.012, 1], [-0.012, 1]]), 0.03, 0.006), liste = [];
  const N = 112;
  for (let k = 0; k < N; k++) {
    const a = k / N * Math.PI * 2, c = Math.cos(a), si = Math.sin(a);
    const t = Math.min((lx + 0.6) / Math.abs(c || 1e-6), (hy + 0.6) / Math.abs(si || 1e-6));      // on part du bord du cadre, pas d'un cercle
    const long = k % 4 === 0 ? 1.55 : k % 2 === 0 ? 1.05 : 0.62;
    liste.push([c * t, si * t, -0.02 - (k % 2) * 0.012, a - Math.PI / 2, k % 4 === 0 ? 1.25 : 1, long, 1]);
  }
  semer(rayon, orSombre, liste);
}
// 2. la moulure : sept gradins à arêtes vives
const anneau = (dehors, dedans, ep, z, mat, biseau = 0.02) => {
  const f = poly([[-lx - dehors, -hy - dehors], [lx + dehors, -hy - dehors], [lx + dehors, hy + dehors], [-lx - dehors, hy + dehors]]);
  f.holes.push(new THREE.Path([[-lx - dedans, -hy - dedans], [-lx - dedans, hy + dedans], [lx + dedans, hy + dedans], [lx + dedans, -hy - dedans]].map(([x, y]) => new THREE.Vector2(x, y))));
  dore(new THREE.ExtrudeGeometry(f, { depth: ep, bevelEnabled: true, bevelThickness: biseau, bevelSize: biseau, bevelSegments: 1 }), 0, 0, z, mat);
};
anneau(0.86, 0.70, 0.07, 0.00, orSombre);
anneau(0.72, 0.60, 0.17, 0.00, or, 0.03);
anneau(0.62, 0.46, 0.12, 0.00, orSombre);
anneau(0.48, 0.36, 0.26, 0.00, or, 0.035);
anneau(0.38, 0.26, 0.19, 0.00, orSombre);
anneau(0.28, 0.14, 0.33, 0.00, or, 0.03);
anneau(0.16, -0.02, 0.20, 0.00, vif, 0.02);
// 3. les frises, tout le tour : denticules, pointes de diamant, oves et dards, perles taillées
const tour = (marge, pas, pose) => {
  const l = lx + marge, h = hy + marge, nx = Math.round(2 * l / pas), ny = Math.round(2 * h / pas);
  for (let k = 0; k <= nx; k++) { const x = -l + 2 * l * k / nx; pose(x, h, 0); pose(x, -h, Math.PI); }
  for (let k = 1; k < ny; k++) { const y = -h + 2 * h * k / ny; pose(-l, y, Math.PI / 2); pose(l, y, -Math.PI / 2); }
};
{
  const denticules = [], diamants = [], oves = [], dards = [], perles = [], crocs = [];
  tour(0.79, 0.105, (x, y) => denticules.push([x, y, 0.085]));
  tour(0.66, 0.2, (x, y, r) => diamants.push([x, y, 0.2, r + Math.PI / 4]));
  let alt = 0;
  tour(0.42, 0.13, (x, y, r) => (alt++ % 2 ? dards : oves).push([x, y, 0.29, r]));
  tour(0.21, 0.085, (x, y, r) => perles.push([x, y, 0.36, r + Math.PI / 4]));
  tour(0.86, 0.34, (x, y, r) => crocs.push([x, y, 0.04, r]));
  semer(new THREE.BoxGeometry(0.055, 0.075, 0.05), vif, denticules);
  semer(new THREE.ConeGeometry(0.075, 0.07, 4).rotateX(Math.PI / 2), vif, diamants);
  semer(new THREE.OctahedronGeometry(0.052), or, oves.map(([x, y, z, r]) => [x, y, z, r, 0.85, 1.5, 0.7]));
  semer(new THREE.ConeGeometry(0.02, 0.14, 4), vif, dards.map(([x, y, z, r]) => [x, y, z, r + Math.PI, 1, 1, 1]));
  semer(new THREE.OctahedronGeometry(0.032), vif, perles);
  semer(relief(poly([[-0.07, 0], [0.07, 0], [0.03, 0.09], [0.05, 0.16], [0, 0.3], [-0.05, 0.16], [-0.03, 0.09]]), 0.04, 0.008), or, crocs);   // fleurons en fer de lance sur le pourtour
}
// 4. les pièces sculptées : feuilles d'acanthe dentelées, volutes plates, cabochons de grenat
const acanthe = (l, w) => {
  const pts = [[0, 0]];
  for (let k = 1; k <= 5; k++) { const t = k / 6; pts.push([w * (1 - t) * 0.5, l * (t - 0.07)], [w * (1 - t) * 1.05, l * t]); }     // un bord en dents de scie
  pts.push([0, l * 1.06]);
  for (let k = 5; k >= 1; k--) { const t = k / 6; pts.push([-w * (1 - t) * 1.05, l * t], [-w * (1 - t) * 0.5, l * (t - 0.07)]); }
  return relief(poly(pts), 0.035, 0.012);
};
const volute = (r, tours, larg, sens = 1) => {              // un ruban plat qui s'enroule en spirale, comme sur un chapiteau
  const dehors = [], dedans = [], n = Math.round(tours * 26);
  for (let k = 0; k <= n; k++) {
    const a = k / 26 * Math.PI * 2 * sens, rr = r * (1 - k / (n * 1.12));
    dehors.push([Math.cos(a) * rr, Math.sin(a) * rr]); dedans.push([Math.cos(a) * Math.max(0.004, rr - larg * (1 - k / (n * 1.3))), Math.sin(a) * Math.max(0.004, rr - larg * (1 - k / (n * 1.3)))]);
  }
  return relief(poly([...dehors, ...dedans.reverse()]), 0.05, 0.012);
};
const fGrande = acanthe(0.62, 0.2), fMoyenne = acanthe(0.4, 0.15), fPetite = acanthe(0.26, 0.1);
const cartouche = (x, y, z, t, n) => {                      // trois couronnes de feuilles décalées, un grenat taillé au centre, serti de pointes
  for (let k = 0; k < n; k++) dore(fGrande, x, y, z, orSombre).rotation.z = k / n * Math.PI * 2;
  for (let k = 0; k < n; k++) dore(fMoyenne, x, y, z + 0.05, or).rotation.z = (k + 0.5) / n * Math.PI * 2;
  for (let k = 0; k < n; k++) dore(fPetite, x, y, z + 0.1, vif).rotation.z = k / n * Math.PI * 2;
  cadre.children.slice(-3 * n).forEach((m) => m.scale.setScalar(t));
  dore(new THREE.CylinderGeometry(0.17 * t, 0.2 * t, 0.07, 8).rotateX(Math.PI / 2), x, y, z + 0.17, orSombre);
  dore(new THREE.OctahedronGeometry(0.13 * t), x, y, z + 0.21, grenat).scale.set(1, 1, 0.6);
  for (let k = 0; k < 8; k++) dore(new THREE.ConeGeometry(0.03 * t, 0.07 * t, 4).rotateX(Math.PI / 2), x + Math.cos(k * 0.785) * 0.17 * t, y + Math.sin(k * 0.785) * 0.17 * t, z + 0.2, vif);
};
for (const cx of [-1, 1]) for (const cy of [-1, 1]) cartouche(cx * (lx + 0.5), cy * (hy + 0.5), 0.3, 1, 8);
for (const c of [-1, 1]) {
  cartouche(c * (lx + 0.5), 0, 0.3, 0.72, 6);              // au milieu de chaque montant
  for (const s of [-1, 1]) {                                // de part et d'autre : volutes adossées et chute de feuilles
    dore(volute(0.3, 1.7, 0.09, c * s), c * (lx + 0.5), s * 0.72, 0.3, or).rotation.z = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    for (let k = 0; k < 5; k++) dore(fPetite, c * (lx + 0.5), s * (1.15 + k * 0.42), 0.32 - k * 0.01, k % 2 ? or : vif).rotation.z = (s > 0 ? Math.PI : 0) + (k % 2 ? 0.5 : -0.5) * c;
  }
}
cartouche(0, -hy - 0.5, 0.3, 0.8, 6);                       // au bas de la traverse
// 5. le fronton : un tympan en accolade hérissé de flèches, de grandes volutes, et leur étoile en gloire au sommet
{
  const Y = hy + 0.86;
  dore(relief(poly([[-2.1, 0], [2.1, 0], [1.9, 0.16], [1.3, 0.24], [0.86, 0.5], [0.5, 0.62], [0.24, 0.94], [0, 1.34], [-0.24, 0.94], [-0.5, 0.62], [-0.86, 0.5], [-1.3, 0.24], [-1.9, 0.16]]), 0.14, 0.03), 0, Y, 0.06, orSombre);
  dore(relief(poly([[-1.7, 0.06], [1.7, 0.06], [1.2, 0.18], [0.78, 0.42], [0.44, 0.52], [0.2, 0.8], [0, 1.1], [-0.2, 0.8], [-0.44, 0.52], [-0.78, 0.42], [-1.2, 0.18]]), 0.1, 0.02), 0, Y, 0.2, or);
  for (const c of [-1, 1]) {
    dore(volute(0.46, 2.1, 0.12, c), c * 1.5, Y + 0.44, 0.22, vif);
    dore(volute(0.26, 1.6, 0.08, -c), c * 0.92, Y + 0.82, 0.24, or);
    dore(volute(0.2, 1.5, 0.06, c), c * 2.16, Y + 0.3, 0.2, or);
    for (let k = 0; k < 4; k++) dore(fMoyenne, c * (0.5 + k * 0.44), Y + 0.16, 0.3, k % 2 ? vif : or).rotation.z = -c * (0.5 + k * 0.28);
    for (const [x, h] of [[2.02, 0.5], [1.66, 0.34], [0.62, 0.42]]) dore(new THREE.ConeGeometry(0.05, h, 4), c * x, Y + 0.3 + h / 2 + (x < 1 ? 0.3 : 0), 0.14, vif);   // flèches
  }
  const cime = Y + 1.72;
  for (let k = 0; k < 24; k++) {                             // la gloire de l'étoile
    const a = k / 24 * Math.PI * 2, m = dore(relief(poly([[-0.04, 0], [0.04, 0], [0, 1]]), 0.02, 0.004), Math.cos(a) * 0.3, cime + Math.sin(a) * 0.3, 0.12, orSombre);
    m.rotation.z = a - Math.PI / 2; m.scale.y = k % 2 ? 0.34 : 0.6;
  }
  const etoile = [];
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, d = k % 2 ? 0.13 : (k % 4 ? 0.25 : 0.4); etoile.push([Math.sin(a) * d, Math.cos(a) * d]); }
  dore(relief(poly(etoile), 0.09, 0.03), 0, cime, 0.16, vif);
  dore(new THREE.OctahedronGeometry(0.1), 0, cime, 0.3, grenat).scale.set(1, 1, 0.55);
  dore(new THREE.CylinderGeometry(0.05, 0.09, 0.42, 6), 0, Y + 1.22, 0.14, or);
}
// 6. le tablier, sous le cadre : une console découpée d'où pendent des fleurons, et où s'accroche le cartel
{
  const Y = -hy - 0.86;
  dore(relief(poly([[-2.0, 0], [2.0, 0], [1.8, -0.2], [1.36, -0.26], [1.14, -0.56], [0.9, -0.34], [0.62, -0.4], [0.3, -0.9], [0, -1.06], [-0.3, -0.9], [-0.62, -0.4], [-0.9, -0.34], [-1.14, -0.56], [-1.36, -0.26], [-1.8, -0.2]]), 0.12, 0.03), 0, Y, 0.06, orSombre);
  for (const c of [-1, 1]) {
    dore(volute(0.3, 1.8, 0.09, -c), c * 1.56, Y - 0.2, 0.2, vif);
    for (const [x, y, h] of [[1.14, -0.56, 0.3], [1.92, -0.14, 0.24], [0.62, -0.42, 0.2]]) dore(new THREE.ConeGeometry(0.045, h, 4).rotateX(Math.PI), c * x, Y + y - h / 2, 0.12, vif);
    for (let k = 0; k < 3; k++) dore(fPetite, c * (0.5 + k * 0.4), Y - 0.1, 0.2, k % 2 ? vif : or).rotation.z = Math.PI + c * (0.4 + k * 0.3);
  }
  dore(new THREE.ConeGeometry(0.06, 0.34, 4).rotateX(Math.PI), 0, Y - 1.2, 0.12, vif);
}

// le cartel gravé, sous le cadre
const graver = (nom, sous) => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 128;
  const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "#e9c979"); g.addColorStop(0.5, "#c59a45"); g.addColorStop(1, "#8f6a26");
  x.fillStyle = g; x.fillRect(0, 0, 512, 128);
  x.strokeStyle = "#5d431a"; x.lineWidth = 4; x.strokeRect(10, 10, 492, 108);
  x.fillStyle = "#3a2a10"; x.textAlign = "center";
  x.font = "bold 44px Georgia"; x.fillText(nom, 256, 62);
  x.font = "italic 24px Georgia"; x.fillText(sous, 256, 98);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const gravure = graver("LE PÈRE NOËL", "huile sur toile — auteur inconnu"), gravure2 = graver("LE RENNE", "huile sur toile — ne pas le provoquer");
const cartel = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 0.06), [or, or, or, or, new THREE.MeshBasicMaterial({ map: gravure, toneMapped: false }), or]);
cartel.position.set(0, YT - HT / 2 - 1.36, ZT + 0.24);
salle.add(cartel);
// La même salle sert aux deux premières grottes : on change la toile, le cartel, et le cadre d'or laisse place au cadre de bois de noel.js.
export const TABLEAU = { l: LT, h: HT, y: YT, z: ZT };
export const cacherToile = (oui) => { toile.visible = !oui; };      // le temps qu'une autre, qui se déchire, prenne sa place
export function toileVide(image) { toile.material.map = image || image2; toile.material.needsUpdate = true; }   // le renne n'est plus dans le tableau
export function habiller(n) {
  cadre.visible = cartel.visible = n === 1;                                    // le cadre de bois a sa propre plaque
  lueur.visible = n < 3;
  for (const o of allée) o.visible = n < 3;                  // le Grinch a mis son tapis, ses poteaux et ses lustres à la place
  toile.material.map = n === 2 ? image2 : image;
  cartel.material[4].map = n === 2 ? gravure2 : gravure;
}
// l'éclairage de galerie : une applique de laiton au-dessus, et sa lumière chaude qui tombe sur la toile et le mur
dore(new THREE.CylinderGeometry(0.035, 0.035, 0.75, 8).rotateX(Math.PI / 2), 0, HT / 2 + 1.5, 0.42, orSombre);
dore(new THREE.CylinderGeometry(0.11, 0.11, 2.4, 14, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), 0, HT / 2 + 1.5, 0.86, or);
const halo = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), g = x.createRadialGradient(64, 28, 0, 64, 28, 100);
  g.addColorStop(0, "rgba(255,214,150,.55)"); g.addColorStop(0.5, "rgba(255,200,130,.16)"); g.addColorStop(1, "rgba(255,200,130,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const lueur = new THREE.Mesh(new THREE.PlaneGeometry(LT + 3.6, HT + 3.2), new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, toneMapped: false }));
lueur.position.set(0, YT + 0.4, ZT + 0.03);
salle.add(lueur);
const reflet = new THREE.Mesh(new THREE.PlaneGeometry(LT, HT), new THREE.MeshBasicMaterial({ map: halo, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
reflet.position.set(0, YT, ZT + 0.07);                                       // le vernis accroche la lumière de l'applique
salle.add(reflet);
const chaleur = new THREE.PointLight(0xffc98a, 30, 12, 1.6);                // elle se réchauffe en approchant
chaleur.position.set(0, YT + 1, ZT + 3.2);
salle.add(chaleur);
// le mur du fond reçoit l'ombre du cadre
const ombreMur = new THREE.Mesh(new THREE.PlaneGeometry(L, H), new THREE.ShadowMaterial({ opacity: 0.2 }));
ombreMur.position.set(0, H / 2, -P / 2 + 0.02); ombreMur.receiveShadow = true;
salle.add(ombreMur);
const avantAllée = salle.children.length;
// un tapis d'apparat mène à lui : champ cramoisi semé de leurs étoiles, médaillons, rinceaux d'or, triple bordure, franges
const LARG_TAPIS = 3.6, LONG_TAPIS = 25.2, Z_TAPIS = 0.9;
const dessinTapis = (() => {
  const N = 512, c = document.createElement("canvas"); c.width = c.height = N;
  const x = c.getContext("2d");
  const etoile = (cx, cy, r, plein, trait) => {
    x.beginPath();
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, d = k % 2 ? r * 0.38 : (k % 4 ? r * 0.7 : r); x[k ? "lineTo" : "moveTo"](cx + Math.sin(a) * d, cy - Math.cos(a) * d); }
    x.closePath();
    if (plein) { x.fillStyle = plein; x.fill(); }
    if (trait) { x.strokeStyle = trait; x.lineWidth = 2; x.stroke(); }
  };
  const rinceau = (cx, cy, r, sens, a0) => {             // une tige d'or qui s'enroule, avec ses feuilles
    x.strokeStyle = "#d9b25a"; x.lineCap = "round";
    for (let k = 0; k < 34; k++) {
      const a = a0 + k * 0.2 * sens, b = a0 + (k + 1) * 0.2 * sens, r0 = r * (1 - k / 40), r1 = r * (1 - (k + 1) / 40);
      x.lineWidth = 3.4 * (1 - k / 44) + 0.8;
      x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(b) * r1, cy + Math.sin(b) * r1); x.stroke();
      if (k % 6 === 2) {
        x.save(); x.translate(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.rotate(a + sens * 1.1);
        x.fillStyle = "#e9c877"; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(9, -6, 18, 0); x.quadraticCurveTo(9, 6, 0, 0); x.fill(); x.restore();
      }
    }
  };
  // le champ
  const fond = x.createLinearGradient(0, 0, N, 0);
  fond.addColorStop(0, "#5f0812"); fond.addColorStop(0.5, "#8a1020"); fond.addColorStop(1, "#5f0812");
  x.fillStyle = fond; x.fillRect(0, 0, N, N);
  x.strokeStyle = "rgba(60,4,10,.55)"; x.lineWidth = 2;        // un treillis en losanges, tissé dans le fond
  for (let k = -8; k < 16; k++) { x.beginPath(); x.moveTo(k * 64, 0); x.lineTo(k * 64 + N, N); x.stroke(); x.beginPath(); x.moveTo(k * 64 + N, 0); x.lineTo(k * 64, N); x.stroke(); }
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {     // un semis de petites étoiles aux croisements
    const cx = 96 + i * 64 - (j % 2 ? 32 : 0), cy = j * 64;
    if (cx > 104 && cx < N - 104) etoile(cx, cy, 9, "#c79a45", null);
  }
  // le grand médaillon, au centre de chaque tuile, et ses demi-frères aux raccords
  for (const cy of [N / 2, 0, N]) {
    if (cy === N / 2) {
      x.fillStyle = "#3d050c"; x.beginPath(); x.ellipse(N / 2, cy, 118, 150, 0, 0, 7); x.fill();
      x.strokeStyle = "#d9b25a"; x.lineWidth = 5; x.beginPath(); x.ellipse(N / 2, cy, 118, 150, 0, 0, 7); x.stroke();
      x.lineWidth = 2; x.beginPath(); x.ellipse(N / 2, cy, 104, 136, 0, 0, 7); x.stroke();
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; etoile(N / 2 + Math.cos(a) * 111, cy + Math.sin(a) * 143, 5, "#f0d58c", null); }
      for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) rinceau(N / 2 + sx * 44, cy + sy * 62, 36, sx * sy, sy > 0 ? 0.6 : -0.6);
      etoile(N / 2, cy, 54, "#7a0f1c", "#f0d58c"); etoile(N / 2, cy, 36, "#d9b25a", null); etoile(N / 2, cy, 15, "#fff2c8", null);
    } else {
      x.fillStyle = "#3d050c"; x.beginPath(); x.moveTo(N / 2, cy - 70); x.lineTo(N / 2 + 50, cy); x.lineTo(N / 2, cy + 70); x.lineTo(N / 2 - 50, cy); x.fill();
      x.strokeStyle = "#d9b25a"; x.lineWidth = 3; x.stroke();
      etoile(N / 2, cy, 26, "#d9b25a", null); etoile(N / 2, cy, 11, "#fff2c8", null);
    }
  }
  for (const cy of [N / 4, 3 * N / 4]) for (const sx of [-1, 1]) rinceau(N / 2 + sx * 104, cy, 30, sx, 1.5);
  // les bordures, de chaque côté : galon d'or, bande bleu nuit aux étoiles, frise de palmettes, liseré
  for (const [x0, miroir] of [[0, 1], [N, -1]]) {
    x.save(); x.translate(x0, 0); x.scale(miroir, 1);
    x.fillStyle = "#b98a2e"; x.fillRect(0, 0, 10, N);
    x.fillStyle = "#f0d58c"; x.fillRect(3, 0, 2, N);
    x.fillStyle = "#101a3c"; x.fillRect(10, 0, 34, N);
    for (let y = 0; y < N; y += 32) { x.save(); x.translate(27, y + 16); x.scale(miroir, 1); x.translate(-27, -(y + 16)); etoile(27, y + 16, 10, "#d9b25a", null); x.restore(); x.fillStyle = "#8fa2d6"; x.fillRect(25, y - 1, 4, 3); }
    x.fillStyle = "#b98a2e"; x.fillRect(44, 0, 5, N);
    x.fillStyle = "#3d050c"; x.fillRect(49, 0, 30, N);
    for (let y = 0; y < N; y += 32) {                            // palmettes
      x.fillStyle = "#d9b25a"; x.beginPath(); x.moveTo(52, y + 16); x.quadraticCurveTo(64, y, 76, y + 16); x.quadraticCurveTo(64, y + 32, 52, y + 16); x.fill();
      x.fillStyle = "#7a0f1c"; x.beginPath(); x.ellipse(64, y + 16, 5, 9, 0, 0, 7); x.fill();
    }
    x.fillStyle = "#b98a2e"; x.fillRect(79, 0, 4, N); x.fillStyle = "#f0d58c"; x.fillRect(86, 0, 2, N);
    x.restore();
  }
  // le tissage : un grain fin, et une carte de relief pour que la laine accroche la lumière
  const img = x.getImageData(0, 0, N, N), d = img.data, relief = x.createImageData(N, N), h = new Float32Array(N * N);
  for (let k = 0; k < N * N; k++) {
    const px = k % N, py = (k / N) | 0, grain = (Math.sin(px * 2.1) * Math.sin(py * 2.1)) * 0.5 + (Math.random() - 0.5) * 0.5;
    const lum = (d[k * 4] * 0.5 + d[k * 4 + 1] * 0.3 + d[k * 4 + 2] * 0.2) / 255;
    h[k] = lum * 0.75 + grain * 0.25;                            // l'or est brodé en relief sur le champ
    for (let q = 0; q < 3; q++) d[k * 4 + q] = Math.max(0, Math.min(255, d[k * 4 + q] * (1 + grain * 0.14)));
  }
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const H = (ax, ay) => h[((ay + N) % N) * N + ((ax + N) % N)];
    const gx = (H(px + 1, py) - H(px - 1, py)) * 3.4, gy = (H(px, py + 1) - H(px, py - 1)) * 3.4, n = Math.hypot(gx, gy, 1), k = (py * N + px) * 4;
    relief.data[k] = (-gx / n * 0.5 + 0.5) * 255; relief.data[k + 1] = (gy / n * 0.5 + 0.5) * 255; relief.data[k + 2] = (1 / n * 0.5 + 0.5) * 255; relief.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const couleur = new THREE.CanvasTexture(c); couleur.colorSpace = THREE.SRGBColorSpace;
  const c2 = document.createElement("canvas"); c2.width = c2.height = N; c2.getContext("2d").putImageData(relief, 0, 0);
  const bosse = new THREE.CanvasTexture(c2);
  for (const t of [couleur, bosse]) { t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, LONG_TAPIS / LARG_TAPIS); t.anisotropy = 8; }
  return { couleur, bosse };
})();
const laine = new THREE.MeshStandardMaterial({ map: dessinTapis.couleur, normalMap: dessinTapis.bosse, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.92, metalness: 0 });
const chemin = new THREE.Mesh(new THREE.BoxGeometry(LARG_TAPIS, 0.035, LONG_TAPIS), [
  new THREE.MeshLambertMaterial({ color: 0x4a0810 }), new THREE.MeshLambertMaterial({ color: 0x4a0810 }), laine,
  new THREE.MeshLambertMaterial({ color: 0x4a0810 }), new THREE.MeshLambertMaterial({ color: 0x4a0810 }), new THREE.MeshLambertMaterial({ color: 0x4a0810 })]);
{   // la face du dessus : les coordonnées de la texture vont d'un bord à l'autre et suivent la longueur
  const uv = chemin.geometry.attributes.uv, pos = chemin.geometry.attributes.position;
  for (let k = 0; k < uv.count; k++) if (pos.getY(k) > 0) uv.setXY(k, pos.getX(k) / LARG_TAPIS + 0.5, pos.getZ(k) / LONG_TAPIS + 0.5);
}
chemin.position.set(0, 0.018, Z_TAPIS); chemin.receiveShadow = true;
salle.add(chemin);
{   // les deux bouts : un galon d'or en travers, et une frange de pompons
  const fils = [], m = new THREE.Object3D();
  const galon = new THREE.MeshStandardMaterial({ color: 0xcaa24c, metalness: 0.9, roughness: 0.4, envMap: reflets });
  for (const c of [-1, 1]) {
    const z = Z_TAPIS + c * (LONG_TAPIS / 2);
    const g = new THREE.Mesh(new THREE.BoxGeometry(LARG_TAPIS, 0.05, 0.16), galon); g.position.set(0, 0.03, z - c * 0.1); salle.add(g);
    for (let k = 0; k < 46; k++) fils.push([(k + 0.5) / 46 * LARG_TAPIS - LARG_TAPIS / 2, z + c * 0.13, c]);
  }
  const frange = new THREE.InstancedMesh(new THREE.ConeGeometry(0.032, 0.26, 5).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xd9b25a }), fils.length);
  fils.forEach(([fx, fz, c], k) => { m.position.set(fx, 0.02, fz); m.rotation.set(0, c > 0 ? 0 : Math.PI, 0); m.scale.set(1, 1, 0.8 + (k % 3) * 0.15); m.updateMatrix(); frange.setMatrixAt(k, m.matrix); });
  salle.add(frange);
}
const laiton = new THREE.MeshStandardMaterial({ color: 0xcaa24c, metalness: 1, roughness: 0.3, envMap: reflets, envMapIntensity: 1.4 });
const velours = new THREE.MeshLambertMaterial({ color: 0x8c1424 });
const ZC = -12.1;
const poteau = (x, z) => {
  for (const [geo, y] of [[new THREE.CylinderGeometry(0.2, 0.24, 0.06, 20), 0.03], [new THREE.CylinderGeometry(0.035, 0.035, 1.05, 12), 0.55],
    [new THREE.CylinderGeometry(0.06, 0.035, 0.08, 12), 1.09], [new THREE.OctahedronGeometry(0.085), 1.2]]) {
    const m = new THREE.Mesh(geo, laiton); m.position.set(x, y, z); m.castShadow = true; salle.add(m);
  }
};
const corde = (ax, az, bx, bz) => {
  const pts = Array.from({ length: 13 }, (_, k) => { const f = k / 12; return new THREE.Vector3(ax + (bx - ax) * f, 1.04 - 0.3 * Math.sin(Math.PI * f), az + (bz - az) * f); });
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, 0.035, 8), velours);
  m.castShadow = true; salle.add(m);
};
poteau(-2.7, ZC); poteau(2.7, ZC); corde(-2.7, ZC, 2.7, ZC);
for (const c of [-1, 1]) {
  const zs = [-9.4, -5.2, -1, 3.2, 7.4, 11.6];
  zs.forEach((z, k) => { poteau(c * 2.7, z); if (k) corde(c * 2.7, zs[k - 1], c * 2.7, z); });
  corde(c * 2.7, ZC, c * 2.7, zs[0]);
}

const allée = salle.children.slice(avantAllée);          // le tapis, les poteaux, les cordons... et plus bas les lustres

// la porte par où elle est entrée : une ouverture de lumière bleutée dans le mur
const porte = new THREE.Mesh(new THREE.PlaneGeometry(3, 4.6), new THREE.MeshBasicMaterial({ color: 0xcfe6ff }));
porte.position.set(0, 2.3, P / 2 - 0.03); porte.rotation.y = Math.PI;
salle.add(porte);
for (const [l, h, x, y] of [[3.4, 0.2, 0, 4.7], [0.2, 4.8, -1.6, 2.4], [0.2, 4.8, 1.6, 2.4]]) barre(l, h, 0.12, x, y, P / 2 - 0.06);

// ---------- les lustres : trois grands lustres de bronze doré et de cristal, au-dessus du tapis et devant le tableau ----------
const avantLustres = salle.children.length;
const flammes = [];                               // tout ce qui éclaire, pour l'éteindre pendant la scène du tableau
const lampe = new THREE.PointLight(0xffd9a0, 70, 26, 1.5);
lampe.position.set(0, 7.4, -2);
salle.add(lampe);
{
  const bronze = new THREE.MeshStandardMaterial({ color: 0xcaa24c, metalness: 1, roughness: 0.26, envMap: reflets, envMapIntensity: 1.3 });
  const cristal = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.35, roughness: 0.03, envMap: reflets, envMapIntensity: 2.6, transparent: true, opacity: 0.78, flatShading: true });
  const cire = new THREE.MeshLambertMaterial({ color: 0xfff1d6, emissive: 0x70502a });
  const peint = (dessin) => { const c = document.createElement("canvas"); c.width = c.height = 128; dessin(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const texFlamme = peint((x) => {                // une goutte de feu : cœur blanc, corps doré, pointe orange
    const g = x.createRadialGradient(64, 86, 0, 64, 70, 58);
    g.addColorStop(0, "rgba(255,255,236,1)"); g.addColorStop(0.3, "rgba(255,206,96,1)"); g.addColorStop(0.62, "rgba(255,128,24,.7)"); g.addColorStop(1, "rgba(255,90,0,0)");
    x.translate(64, 0); x.scale(0.5, 1); x.translate(-64, 0); x.fillStyle = g; x.fillRect(-64, 0, 256, 128);
  });
  const texHalo = peint((x) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,206,120,1)"); g.addColorStop(0.35, "rgba(255,190,100,.42)"); g.addColorStop(1, "rgba(255,180,90,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  });
  const lueurDe = (m, o) => { m.userData.o = m.opacity = o; flammes.push(m); return m; };
  // sur un mur blanc, une lueur ajoutée ne se voit pas : flammes et halos sont peints en couleur ; sur le tapis sombre, la nappe s'ajoute
  const matFlamme = lueurDe(new THREE.SpriteMaterial({ map: texFlamme, transparent: true, depthWrite: false, toneMapped: false }), 1);
  const matHalo = lueurDe(new THREE.SpriteMaterial({ map: texHalo, transparent: true, depthWrite: false, toneMapped: false }), 0.5);
  const matNappe = lueurDe(new THREE.MeshBasicMaterial({ map: texHalo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 0.4);

  const tour = (pts, n = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
  const pièces = {
    rosace: [tour([[0, 0], [0.92, 0], [0.97, -0.04], [0.82, -0.1], [0.62, -0.12], [0.52, -0.2], [0.32, -0.24], [0.13, -0.34], [0.05, -0.42]], 40), bronze, []],
    maillon: [new THREE.TorusGeometry(0.06, 0.014, 6, 14), bronze, []],
    // la tige : un balustre tourné, renflements et gorges
    tige: [tour([[0.02, 0], [0.09, -0.05], [0.16, -0.18], [0.07, -0.3], [0.05, -0.55], [0.13, -0.66], [0.2, -0.8], [0.26, -0.98], [0.15, -1.14], [0.06, -1.22], [0.05, -1.5], [0.11, -1.58],
      [0.17, -1.7], [0.3, -1.86], [0.36, -2.02], [0.24, -2.2], [0.1, -2.3], [0.07, -2.42], [0.16, -2.5], [0.2, -2.62], [0.1, -2.76], [0.02, -2.86]]), bronze, []],
    // un bras : il part de la tige, plonge, puis remonte en col de cygne
    bras: [new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.26, 0, 0], [0.62, -0.26, 0], [1.1, -0.34, 0], [1.52, -0.14, 0], [1.72, 0.08, 0], [1.75, 0.22, 0]].map((p) => new THREE.Vector3(...p))), 36, 0.028, 8), bronze, []],
    volute: [new THREE.TorusGeometry(0.1, 0.02, 6, 20, Math.PI * 1.6), bronze, []],
    feuille: [new THREE.ConeGeometry(0.045, 0.2, 4).rotateZ(-Math.PI / 2), bronze, []],
    coupe: [tour([[0, 0], [0.07, 0.01], [0.15, 0.05], [0.17, 0.09], [0.1, 0.1], [0.045, 0.12], [0.045, 0.16]], 16), bronze, []],
    bougie: [new THREE.CylinderGeometry(0.034, 0.034, 0.32, 10), cire, []],
    goutte: [new THREE.OctahedronGeometry(1), cristal, []],
  };
  const o = new THREE.Object3D();
  const repère = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rz = 0) => { o.position.set(x, y, z); o.rotation.set(0, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix(); return o.matrix.clone(); };
  for (const [z, e] of [[-8.6, 0.78], [-1.2, 1], [6.4, 1]]) {
    const M = repère(0, H, z, 0, e), Y0 = -1.5;
    const pose = (nom, m) => pièces[nom][2].push(M.clone().multiply(m));
    const goutte = (x, y, zz, taille, long = 1) => pose("goutte", repère(x, y, zz, (x * 7 + zz * 13) % 3, taille, taille * long, taille));
    pose("rosace", repère(0, 0, 0));
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; pose("feuille", repère(Math.cos(a) * 0.72, -0.07, -Math.sin(a) * 0.72, a, 1.3)); }
    for (let k = 0; k < 8; k++) pose("maillon", repère(0, -0.46 - k * 0.14, 0, k % 2 ? Math.PI / 2 : 0));
    pose("tige", repère(0, Y0, 0));
    for (const [n, y, s, décalage] of [[12, -1.94, 1, 0], [6, -0.9, 0.62, Math.PI / 6]]) {
      const bouts = [];
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + décalage, B = repère(0, Y0 + y, 0, a, s);
        const dans = (x, yy, rz = 0, t = 1) => B.clone().multiply(repère(x, yy, 0, 0, t, t, t, rz));
        pose("bras", B); pose("volute", dans(0.95, -0.46, 2.2)); pose("volute", dans(1.56, 0.02, -0.6, 0.6)); pose("feuille", dans(0.5, -0.12, -0.55, 1.2));
        pose("coupe", dans(1.75, 0.22)); pose("bougie", dans(1.75, 0.54));
        const bout = new THREE.Vector3(1.75, 0.22, 0).applyMatrix4(B); bouts.push(bout);
        const feu = new THREE.Sprite(matFlamme); feu.position.copy(new THREE.Vector3(1.75, 0.8, 0).applyMatrix4(B)).applyMatrix4(M); feu.scale.set(0.2 * e * s, 0.34 * e * s, 1); salle.add(feu);
        goutte(bout.x, bout.y - 0.16 * s, bout.z, 0.05 * s, 2.6);                              // une pendeloque sous chaque coupe
        const haut = new THREE.Vector3(Math.cos(a) * 0.14, Y0 + y + 1.05 * s + 0.6, -Math.sin(a) * 0.14);
        for (let k = 1; k < 9; k++) { const f = k / 9, p = haut.clone().lerp(bout, f); goutte(p.x, p.y - Math.sin(Math.PI * f) * 0.22 * s, p.z, 0.026); }   // un fil de perles depuis le haut de la tige
      }
      bouts.forEach((p, i) => {                                                                // une guirlande de cristal d'une coupe à l'autre
        const q = bouts[(i + 1) % n];
        for (let k = 1; k < 8; k++) { const f = k / 8, r = p.clone().lerp(q, f), creux = Math.sin(Math.PI * f); goutte(r.x, r.y - creux * 0.3 * s, r.z, k === 4 ? 0.045 : 0.03, k === 4 ? 2.2 : 1); }
      });
    }
    for (const [R, y, n] of [[0.55, -2.95, 14], [0.38, -3.14, 10], [0.2, -3.33, 6]])              // la corbeille de pendeloques, en dessous
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; goutte(Math.cos(a) * R, Y0 + y + 0.5, Math.sin(a) * R, 0.05, 2.6); }
    goutte(0, Y0 - 3.12, 0, 0.13, 1.7);                                                         // et la grosse goutte taillée, tout en bas
    const halo = new THREE.Sprite(matHalo); halo.position.set(0, H + (Y0 - 1.7) * e, z); halo.scale.setScalar(6.4 * e); salle.add(halo);
    const nappe = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.5).rotateX(-Math.PI / 2), matNappe); nappe.position.set(0, 0.062, z); salle.add(nappe);
  }
  for (const [geo, mat, liste] of Object.values(pièces)) {
    const nuée = new THREE.InstancedMesh(geo, mat, liste.length);
    liste.forEach((m, k) => nuée.setMatrixAt(k, m));
    nuée.frustumCulled = false;
    salle.add(nuée);
  }
}
allée.push(...salle.children.slice(avantLustres).filter((o) => !o.isLight));

// ---------- le son, fabriqué sur place ----------
let ctx = null;
export const audio = () => (ctx ||= new (window.AudioContext || window.webkitAudioContext)());
const saturation = (force) => { const c = new Float32Array(2048); for (let k = 0; k < 2048; k++) c[k] = Math.tanh((k / 1024 - 1) * force); return c; };
function écho(a, secondes) {                     // une grande salle vide : du bruit qui s'éteint lentement
  const b = a.createBuffer(2, Math.ceil(a.sampleRate * secondes), a.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / d.length, 2.6); }
  const n = a.createConvolver(); n.buffer = b;
  return n;
}
function dérive(a, secondes, vitesse) {          // un hasard lent, pour qu'une voix tremble au lieu de tenir sa note
  const b = a.createBuffer(1, Math.ceil(a.sampleRate * secondes), a.sampleRate), d = b.getChannelData(0);
  let v = 0;
  for (let k = 0; k < d.length; k++) { v += (Math.random() * 2 - 1 - v) * vitesse; d[k] = v * 3; }
  const n = a.createBufferSource(); n.buffer = b;
  return n;
}
// Cinq secondes de montée : grondement, cœur qui s'emballe, cordes qui grimpent en grinçant, souffle qui enfle. Puis plus rien.
function montée(durée) {
  const a = audio(), t = a.currentTime, g = a.createGain(), salleVide = écho(a, 2.2), mouillé = a.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + durée); g.gain.setValueAtTime(0, t + durée);
  mouillé.gain.setValueAtTime(0.35, t); mouillé.gain.setValueAtTime(0, t + durée);
  g.connect(a.destination); g.connect(salleVide).connect(mouillé).connect(a.destination);
  for (const [f0, f1, type, v] of [[30, 54, "sine", 0.6], [45, 88, "triangle", 0.5], [96, 230, "sawtooth", 0.08]]) {
    const o = a.createOscillator(), og = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + durée);
    og.gain.value = v; o.connect(og).connect(g); o.start(t); o.stop(t + durée);
  }
  for (let k = 0; k < 9; k++) {                  // neuf cordes à un quart de ton les unes des autres, qui glissent vers l'aigu
    const o = a.createOscillator(), og = a.createGain(), f = 196 * Math.pow(2, k / 24 + (k % 3) * 0.5);
    o.type = "sawtooth"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.7, t + durée);
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.05, t + durée);
    const tr = a.createOscillator(), trg = a.createGain(); tr.frequency.value = 5 + k; trg.gain.value = f * 0.02; tr.connect(trg).connect(o.frequency); tr.start(t); tr.stop(t + durée);
    o.connect(og).connect(g); o.start(t); o.stop(t + durée);
  }
  const souffle = a.createBufferSource(), tampon = a.createBuffer(1, Math.ceil(a.sampleRate * durée), a.sampleRate), d = tampon.getChannelData(0);
  for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  const passe = a.createBiquadFilter(), sg = a.createGain();
  passe.type = "bandpass"; passe.Q.value = 1.2; passe.frequency.setValueAtTime(400, t); passe.frequency.exponentialRampToValueAtTime(5200, t + durée);
  sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(0.5, t + durée);
  souffle.buffer = tampon; souffle.connect(passe).connect(sg).connect(g); souffle.start(t); souffle.stop(t + durée);
  for (let quand = 0.2, écart = 0.95; quand < durée - 0.1; quand += écart, écart = Math.max(0.17, écart * 0.82)) {     // le cœur
    for (const [dq, f] of [[0, 62], [0.13, 50]]) {
      const o = a.createOscillator(), og = a.createGain(), q = t + quand + dq;
      o.type = "sine"; o.frequency.setValueAtTime(f * 1.9, q); o.frequency.exponentialRampToValueAtTime(f, q + 0.09);
      og.gain.setValueAtTime(0.0001, q); og.gain.exponentialRampToValueAtTime(1, q + 0.012); og.gain.exponentialRampToValueAtTime(0.0001, q + 0.2);
      o.connect(og).connect(a.destination); o.start(q); o.stop(q + 0.22);
    }
  }
}
// Le cri. Pas une sirène : une gorge. Chaque voix est une corde vocale (une onde riche, instable, râpeuse) passée dans
// les résonances d'une bouche grande ouverte, ce qui donne un « AAAH » et non un sifflement. Quatre gorges ensemble :
// un hurlement, un second désaccordé juste au-dessus, un grognement de bête en dessous, un suraigu au-dessus de tout.
// Par-dessus : du métal qui crisse, un accord qui frotte, un coup sourd dans le ventre, et l'écho d'une salle vide
// qui continue de résonner une fois l'image coupée.
export function cri(durée, a = audio()) {
  const t = a.currentTime;
  const bus = a.createGain(), sature = a.createWaveShaper(), sec = a.createGain(), mouillé = a.createGain(), salleVide = écho(a, 3.2), limite = a.createDynamicsCompressor();
  sature.curve = saturation(26); sature.oversample = "4x";
  limite.threshold.value = -16; limite.ratio.value = 16; limite.attack.value = 0.001; limite.release.value = 0.06;
  sec.gain.setValueAtTime(1, t); sec.gain.setValueAtTime(1, t + durée - 0.02); sec.gain.linearRampToValueAtTime(0, t + durée);     // l'image se coupe : le cri aussi
  mouillé.gain.value = 0.1;                                                                                                        // ... mais pas son écho
  bus.connect(sature); sature.connect(sec).connect(limite); sature.connect(salleVide).connect(mouillé).connect(limite);
  // le limiteur seul laissait le cri à mi-volume : on le remonte à fond, et un écrêteur garde le tout dans les clous
  const pousse = a.createGain(), écrête = a.createWaveShaper();
  pousse.gain.value = 1.4; écrête.curve = saturation(1.8);
  limite.connect(pousse).connect(écrête).connect(a.destination);
  for (const q of [0, 0.43, 0.94]) {              // un coup de fouet à chaque nouveau visage
    const n = a.createBufferSource(), nb = a.createBuffer(1, Math.ceil(a.sampleRate * 0.09), a.sampleRate), nd = nb.getChannelData(0), ng = a.createGain();
    for (let k = 0; k < nd.length; k++) nd[k] = (Math.random() * 2 - 1) * (1 - k / nd.length);
    ng.gain.value = 2.2; n.buffer = nb; n.connect(ng).connect(limite); n.start(t + q);
    const o = a.createOscillator(), og = a.createGain();
    o.type = "square"; o.frequency.setValueAtTime(190, t + q); o.frequency.exponentialRampToValueAtTime(38, t + q + 0.28);
    og.gain.setValueAtTime(1.4, t + q); og.gain.exponentialRampToValueAtTime(0.001, t + q + 0.32);
    o.connect(og).connect(limite); o.start(t + q); o.stop(t + q + 0.34);
  }
  const gorge = (f0, f1, f2, bouche, râpe, volume, type = "sawtooth") => {
    const cordes = a.createGain(), sortie = a.createGain(), tremble = dérive(a, durée, 0.004), tg = a.createGain();
    tg.gain.value = f1 * 0.11; tremble.connect(tg); tremble.start(t);
    for (const désaccord of [1, 1.013, 0.497]) {              // deux cordes presque à l'unisson, et une à l'octave du dessous qui casse
      const o = a.createOscillator();
      o.type = type; o.frequency.setValueAtTime(f0 * désaccord, t); o.frequency.exponentialRampToValueAtTime(f1 * désaccord, t + 0.14);
      o.frequency.exponentialRampToValueAtTime(f2 * désaccord, t + durée);
      tg.connect(o.frequency); o.connect(cordes); o.start(t); o.stop(t + durée);
    }
    const lfo = a.createOscillator(), lg = a.createGain();   // la râpe : la voix se hache des dizaines de fois par seconde
    lfo.type = "square"; lfo.frequency.setValueAtTime(râpe, t); lfo.frequency.linearRampToValueAtTime(râpe * 1.6, t + durée);
    cordes.gain.value = 0.55; lg.gain.value = 0.45; lfo.connect(lg).connect(cordes.gain); lfo.start(t); lfo.stop(t + durée);
    for (const [f, q, v] of bouche) {
      const b = a.createBiquadFilter(), bg = a.createGain();
      b.type = "bandpass"; b.frequency.setValueAtTime(f * 0.8, t); b.frequency.linearRampToValueAtTime(f, t + 0.12); b.Q.value = q; bg.gain.value = v;
      cordes.connect(b).connect(bg).connect(sortie);
    }
    sortie.gain.value = volume; sortie.connect(bus);
  };
  gorge(230, 640, 520, [[850, 7, 1], [1300, 8, 0.85], [2900, 9, 0.6], [3900, 9, 0.35]], 57, 1.5);
  gorge(300, 905, 760, [[1000, 6, 1], [1750, 8, 0.75], [3300, 9, 0.55]], 73, 1.1);
  gorge(62, 122, 88, [[420, 5, 1], [860, 6, 0.8], [2300, 8, 0.35]], 29, 1.9, "square");
  gorge(880, 2450, 2100, [[2000, 7, 1], [3500, 9, 0.9], [5400, 10, 0.5]], 101, 0.7);
  gorge(450, 1500, 1750, [[1500, 6, 1], [2700, 8, 1], [3600, 9, 0.8]], 44, 1.3);       // une cinquième, en plein dans la bande où l'oreille a le plus mal
  const porteuse = a.createOscillator(), modul = a.createOscillator(), mg = a.createGain(), pg = a.createGain();                    // le métal
  porteuse.frequency.setValueAtTime(1600, t); porteuse.frequency.linearRampToValueAtTime(2700, t + durée);
  modul.frequency.value = 739; mg.gain.setValueAtTime(500, t); mg.gain.linearRampToValueAtTime(2600, t + durée);
  modul.connect(mg).connect(porteuse.frequency); pg.gain.value = 0.26; porteuse.connect(pg).connect(bus);
  porteuse.start(t); modul.start(t); porteuse.stop(t + durée); modul.stop(t + durée);
  for (const f of [233, 247, 262, 277, 466, 494, 523, 554, 932, 988]) {                                                            // l'accord qui frotte
    const o = a.createOscillator(), og = a.createGain();
    o.type = "sawtooth"; o.frequency.value = f; og.gain.setValueAtTime(0.16, t); og.gain.exponentialRampToValueAtTime(0.02, t + durée);
    o.connect(og).connect(bus); o.start(t); o.stop(t + durée);
  }
  const souffle = a.createBufferSource(), tampon = a.createBuffer(1, Math.ceil(a.sampleRate * durée), a.sampleRate), d = tampon.getChannelData(0);
  for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  const passe = a.createBiquadFilter(), sg = a.createGain();
  passe.type = "bandpass"; passe.Q.value = 0.6; passe.frequency.setValueAtTime(700, t); passe.frequency.exponentialRampToValueAtTime(4200, t + 0.25);
  sg.gain.value = 0.9; souffle.buffer = tampon; souffle.connect(passe).connect(sg).connect(bus); souffle.start(t);
  const coup = a.createOscillator(), cg = a.createGain();                                                                           // le coup dans le ventre
  coup.type = "sine"; coup.frequency.setValueAtTime(120, t); coup.frequency.exponentialRampToValueAtTime(24, t + 0.6);
  cg.gain.setValueAtTime(1.6, t); cg.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
  coup.connect(cg).connect(limite); coup.start(t); coup.stop(t + 1.15);
}

// ---------- la scène du mot de passe ----------
// Elle se joue dans la salle elle-même, pour que le cadre reste là : la caméra avance vers le tableau, la pièce s'assombrit
// et vacille, les yeux du Père Noël s'allument sur la toile. Puis noir et silence. Puis il sort du cadre.
const braises = [0.4684, 0.5474].map((u) => {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.18, "rgba(255,60,30,1)"); g.addColorStop(0.5, "rgba(200,0,0,.45)"); g.addColorStop(1, "rgba(160,0,0,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, toneMapped: false }));
  m.position.set((u - 0.5) * LT, YT + (0.5 - 0.1532) * HT, ZT + 0.09);
  m.visible = false;
  salle.add(m);
  return m;
});
const ROUGE_NUIT = new THREE.Color(0x1c0206), BLANC = new THREE.Color(0xffffff);
let regard = null;                                // { t0, durée, départ, visée } tant que la caméra est à elle
export function rallumer() {
  ambiance.intensity = 2.0; plafonnier.intensity = 1.5; chaleur.intensity = 30; lampe.intensity = 70;
  for (const m of flammes) m.opacity = m.userData.o;
  blanc.color.copy(BLANC); trait.color.set(0xdfe4ee); salle.background.copy(BLANC);
  toile.material.color.set(0xffffff); lueur.material.opacity = 1; reflet.material.opacity = 0.5;
  for (const b of braises) { b.visible = false; b.material.opacity = 0; }
}
// À appeler à chaque image : renvoie vrai tant que la scène tient la caméra.
export function animerCiné(camera) {
  if (!regard) return false;
  const k = Math.min(1, (performance.now() - regard.t0) / regard.durée), e = k * k * (3 - 2 * k), fort = k * k;
  const yeux = YT + (0.5 - 0.1532) * HT;
  camera.position.lerpVectors(regard.départ, new THREE.Vector3(0, yeux - 0.55, ZT + 3.5 + (1 - e) * 5), e);
  const tremble = fort * 0.05;
  camera.position.x += (Math.random() - 0.5) * tremble; camera.position.y += (Math.random() - 0.5) * tremble;
  camera.lookAt(regard.visée.clone().lerp(new THREE.Vector3(0, yeux - 0.1, ZT), Math.min(1, e * 1.6)));
  // la lumière meurt, par à-coups
  const t = performance.now() / 1000, coupure = k > 0.5 && (Math.sin(t * 37) + Math.sin(t * 61.3) > 1.35 - k * 0.9) ? 0.25 : 1;
  const jour = (1 - e * 0.94) * coupure;
  blanc.color.copy(ROUGE_NUIT).lerp(BLANC, jour); salle.background.copy(blanc.color); trait.color.copy(ROUGE_NUIT).lerp(new THREE.Color(0xdfe4ee), jour);
  ambiance.intensity = 2.0 * (0.12 + 0.88 * jour); plafonnier.intensity = 1.5 * jour; chaleur.intensity = 30 * (0.3 + 0.7 * jour);
  toile.material.color.setRGB(0.42 + 0.58 * jour, 0.3 + 0.7 * jour, 0.3 + 0.7 * jour);
  lueur.material.opacity = jour; reflet.material.opacity = 0.5 * jour;
  lampe.intensity = 70 * jour; for (const m of flammes) m.opacity = m.userData.o * jour;      // les lustres s'éteignent avec le reste
  for (const b of braises) { b.visible = true; b.material.opacity = Math.min(1, fort * 1.2); b.scale.setScalar(0.03 + fort * 0.62 + Math.random() * fort * 0.05); }
  return true;
}
export function cinématique(son, camera, fin) {
  const c = document.getElementById("cine");
  c.innerHTML = `<div class="vue v1"><img src="cri.jpg" alt=""><img class="dechire" src="cri.jpg" alt=""></div>
    <div class="vue v2"><img src="cri2.jpg" alt=""><img class="dechire" src="cri2.jpg" alt=""></div>
    <div class="vue v3"><img src="cri3.jpg" alt=""><img class="dechire" src="cri3.jpg" alt=""></div>
    <div class="eclair"></div>`;
  c.className = "regarde";
  c.hidden = false;
  const devant = new THREE.Vector3();
  camera.getWorldDirection(devant);
  regard = { t0: performance.now(), durée: 5000, départ: camera.position.clone(), visée: camera.position.clone().addScaledVector(devant, 6) };
  if (son) montée(5);
  const attente = 5000 + 700 + Math.random() * 900;          // on ne sait jamais exactement quand
  const à = (ms, f) => setTimeout(f, ms);
  à(5000, () => { c.className = "silence"; });
  à(attente, () => { c.className = "hurle un"; if (son) cri(1.85); if (navigator.vibrate) navigator.vibrate([120, 30, 700, 40, 600]); });
  à(attente + 430, () => { c.className = "hurle deux"; });
  à(attente + 940, () => { c.className = "hurle trois"; });
  à(attente + 1850, () => { c.className = "noir"; });
  à(attente + 4600, () => { regard = null; rallumer(); c.hidden = true; c.replaceChildren(); fin(); });
}
