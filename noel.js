// La deuxième grotte : la même salle blanche, habillée pour Noël. Sapins illuminés, guirlandes, couronnes, sucres d'orge,
// boules suspendues, cadeaux et neige fine. Tout est rangé dans un seul groupe, construit à sa première visite.
import * as THREE from "three";
import { geoGuirlande, poserGuirlande } from "./decor.js";
import { salle, habiller, reflets, TABLEAU } from "./salle.js";

let groupe = null, neige = null;
const charger = new THREE.TextureLoader();
const [imageCadre, reliefCadre] = await Promise.all([charger.loadAsync("cadre2.webp"), charger.loadAsync("cadre2_relief.png").then((x) => x.image)]);
imageCadre.colorSpace = THREE.SRGBColorSpace; imageCadre.anisotropy = 8;
const clignotent = [];
const entre = (a, b) => a + Math.random() * (b - a);
const toile = (l, h, dessin) => { const c = document.createElement("canvas"); c.width = l; c.height = h; dessin(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

// Sur des murs blancs, une lumière ajoutée ne se voit pas : chaque ampoule est peinte, cœur clair et halo coloré.
const texAmpoule = toile(64, 64, (x) => {
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.3, "rgba(255,255,255,.95)"); g.addColorStop(0.42, "rgba(255,255,255,.6)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
});
const CHAUD = [0xffb52e, 0xffd060, 0xffa21f], FÊTE = [0xffc14d, 0xff4a3d, 0x35c46a, 0x4aa3ff, 0xffd98a];
function ampoules(pts, taille, couleurs) {             // deux séries entrelacées, qui clignotent en alternance
  for (const s of [0, 1]) {
    const pos = [], col = [];
    for (let k = s; k < pts.length; k += 2) { pos.push(pts[k].x, pts[k].y, pts[k].z); new THREE.Color(couleurs[(k >> 1) % couleurs.length]).toArray(col, col.length); }
    if (!pos.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ map: texAmpoule, size: taille * 1.7, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }));
    p.frustumCulled = false;
    groupe.add(p); clignotent.push({ m: p.material, ph: s * Math.PI });
  }
}
const o = new THREE.Object3D();
function semer(geo, mat, liste, ombre = false) {      // liste : [x, y, z, taille, ry, rx, couleur]
  if (!liste.length) return;
  const n = new THREE.InstancedMesh(geo, mat, liste.length);
  liste.forEach(([x, y, z, t = 1, ry = 0, rx = 0, c], k) => {
    o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.scale.setScalar(t); o.updateMatrix(); n.setMatrixAt(k, o.matrix);
    if (c !== undefined) n.setColorAt(k, new THREE.Color(c));
  });
  n.castShadow = ombre; n.frustumCulled = false;
  groupe.add(n);
}

function construire() {
  groupe = new THREE.Group();
  salle.add(groupe);
  const verre = new THREE.MeshStandardMaterial({ metalness: 0.55, roughness: 0.16, envMap: reflets, envMapIntensity: 1.3 });
  const or = new THREE.MeshStandardMaterial({ color: 0xe0b24a, metalness: 1, roughness: 0.25, envMap: reflets, envMapIntensity: 1.5 });
  const satin = new THREE.MeshStandardMaterial({ color: 0xb3101f, roughness: 0.38, metalness: 0.1, side: THREE.DoubleSide });
  const boule = new THREE.SphereGeometry(1, 20, 14), attache = new THREE.CylinderGeometry(0.24, 0.24, 0.28, 10);
  const COULEURS = [0xb3101f, 0xe0b24a, 0x1d3f8f, 0xf1ece2, 0x14663c], boules = [], attaches = [], fils = [];
  const suspendre = (x, y, z, r, k) => { boules.push([x, y, z, r, 0, 0, COULEURS[k % 5]]); attaches.push([x, y + r * 1.02, z, r]); };
  const forme = (pointes, R, r) => { const f = new THREE.Shape(); for (let k = 0; k < pointes * 2; k++) { const a = k / pointes * Math.PI, d = k % 2 ? r : R; f[k ? "lineTo" : "moveTo"](Math.sin(a) * d, Math.cos(a) * d); } f.closePath(); return f; };
  const étoile = new THREE.ExtrudeGeometry(forme(5, 1, 0.42), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.06, bevelSegments: 2 }).translate(0, 0, -0.06), étoiles = [];

  // le nœud de satin : deux boucles gonflées, deux pans
  const ruban = (pts, l) => {                          // une bande de tissu qui suit une courbe
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = 22, pos = [], idx = [];
    for (let k = 0; k <= n; k++) { const p = c.getPoint(k / n); pos.push(p.x, p.y, p.z - l / 2, p.x, p.y, p.z + l / 2); if (k < n) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const nœud = [];
  for (const s of [-1, 1]) {
    nœud.push(ruban([[0, 0, 0], [s * 0.4, 0.42, 0], [s * 0.95, 0.5, 0], [s * 1.12, 0.16, 0], [s * 0.7, -0.08, 0], [0, 0, 0]], 0.44));
    nœud.push(ruban([[0, 0, 0], [s * 0.3, -0.28, 0.05], [s * 0.42, -0.8, 0.02], [s * 0.72, -1.3, 0.08]], 0.4));
  }
  nœud.push(new THREE.SphereGeometry(0.22, 14, 10));
  const nœuds = { satin: [], or: [] };

  // ---------- les sapins : des étages de branches peintes, givrées au bout, une spirale d'ampoules, des boules, une étoile d'or ----------
  const texBranche = toile(256, 192, (x) => {
    x.lineCap = "round";
    const rameau = (ax, ay, bx, by, l) => {               // une tige et ses aiguilles, claires dessus, givrées vers la pointe
      x.strokeStyle = "#4a3320"; x.lineWidth = 3; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
      const n = Math.hypot(bx - ax, by - ay) / 1.5, a = Math.atan2(by - ay, bx - ax);
      for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
        const f = k / n, px = ax + (bx - ax) * f, py = ay + (by - ay) * f, d = a + s * entre(0.45, 0.95), q = l * entre(0.75, 1.1) * (1 - f * 0.35);
        x.strokeStyle = Math.random() < 0.10 + 0.22 * (px / 256) ? "#dfeaf2" : ["#0f3d24", "#17522f", "#1f6a3c", "#2b7d49"][Math.floor(Math.random() * 4)];
        x.lineWidth = entre(1.6, 2.6); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(d) * q, py + Math.sin(d) * q); x.stroke();
      }
    };
    for (let k = 0; k < 7; k++) { const f = 0.08 + k * 0.125, l = 92 * (1 - f) + 22; for (const s of [-1, 1]) rameau(250 * f, 96, 250 * f + l * 0.72, 96 + s * l * 0.72, 17); }
    rameau(2, 96, 236, 96, 19);
  });
  const branche = (() => {                                // deux feuilles croisées, un peu tombantes : quelques triangles suffisent
    const g = new THREE.PlaneGeometry(1, 0.8, 4, 2).translate(0.5, 0, 0).rotateX(-Math.PI / 2), P = g.attributes.position;
    for (let k = 0; k < P.count; k++) { const u = P.getX(k); P.setY(k, -0.22 * u * u - Math.abs(P.getZ(k)) * 0.42); }
    g.computeVertexNormals(); return g;
  })();
  const matBranche = new THREE.MeshLambertMaterial({ map: texBranche, alphaTest: 0.35, side: THREE.DoubleSide }), matCœur = new THREE.MeshLambertMaterial({ color: 0x0c2b1a });
  const branches = [], troncs = [];
  const sapin = (x, z, h, k0) => {
    const R = h * 0.31, étages = 19, rayonÀ = (f) => R * Math.pow(1 - f, 0.9) + 0.1;
    const cœur = new THREE.Mesh(new THREE.ConeGeometry(R * 0.62, h * 0.86, 14), matCœur); cœur.position.set(x, h * 0.53, z); cœur.castShadow = true; groupe.add(cœur);
    troncs.push([x, h * 0.06, z, h]);
    for (let e = 0; e < étages; e++) {
      const f = e / étages, n = Math.round(17 * (1 - f)) + 6;
      for (let k = 0; k < n; k++) branches.push([x, h * (0.12 + 0.85 * f), z, (k + entre(-0.2, 0.2)) / n * 6.283 + e * 0.9, 0.12 - 0.7 * f + entre(-0.07, 0.07), rayonÀ(f) * entre(0.92, 1.12)]);
    }
    const lum = [], n = 210;
    for (let k = 0; k < n; k++) {
      const f = k / n, a = f * 6.283 * 7.5 + k0, d = rayonÀ(f) * 0.98, p = new THREE.Vector3(x + Math.cos(a) * d, h * (0.115 + 0.85 * f) - d * 0.2, z + Math.sin(a) * d);
      if (k % 4 === 2) suspendre(p.x, p.y - 0.12, p.z, h * entre(0.015, 0.023), k + k0); else lum.push(p);
    }
    ampoules(lum, 0.27, k0 % 2 ? FÊTE : CHAUD);
    étoiles.push([x, h * 1.02, z, h * 0.055, x < 0 ? 0.6 : -0.6]);
  };
  sapin(-7, -11.4, 5.8, 0); sapin(7, -11.4, 5.8, 1);
  sapin(-6.7, -4.4, 5.6, 2); sapin(6.7, -4.4, 5.6, 3);
  sapin(-6.7, 4.2, 5.6, 5); sapin(6.7, 4.2, 5.6, 4);

  {
    const n = new THREE.InstancedMesh(branche, matBranche, branches.length);
    branches.forEach(([x, y, z, a, pente, l], k) => { o.position.set(x, y, z); o.rotation.set(0, -a, 0); o.rotateZ(-pente); o.scale.set(l, l, l * 0.95); o.updateMatrix(); n.setMatrixAt(k, o.matrix); });
    n.frustumCulled = false; groupe.add(n);
    semer(new THREE.CylinderGeometry(0.03, 0.04, 0.14, 10), new THREE.MeshLambertMaterial({ color: 0x4a3020 }), troncs);
  }

  // ---------- le cadre du renne : noyer ciré, rinceaux dorés, neige. Sculpté et éclairé hors du jeu (cadre2.webp), puis remis en relief ----------
  {
    const L = 7, H = 9.6, nx = 140, ny = 192, c = document.createElement("canvas"); c.width = nx; c.height = ny;
    const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(reliefCadre, 0, 0);
    const d = x.getImageData(0, 0, nx, ny).data, g = new THREE.PlaneGeometry(L, H, nx - 1, ny - 1), P = g.attributes.position;
    for (let k = 0; k < P.count; k++) P.setZ(k, d[k * 4] / 255 * 0.5);          // les sommets suivent les points de l'image, ligne par ligne
    const cadre = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: imageCadre, alphaTest: 0.5, toneMapped: false }));
    cadre.position.set(0, TABLEAU.y + 0.55, TABLEAU.z); cadre.castShadow = true; groupe.add(cadre);
  }

  // ---------- la guirlande de sapin, en festons tout le long des murs, avec un nœud à chaque attache ----------
  const vert = [], givre = [], aiguilles = [];
  const feston = (A, B, creux, hors) => {
    const pts = [];
    for (let k = 0; k <= 22; k++) { const f = k / 22, p = A.clone().lerp(B, f); p.y -= creux * 4 * f * (1 - f); pts.push([p.x, p.y, p.z]); }
    const [a, b] = geoGuirlande(pts, 0.15); vert.push(a); givre.push(b);
    for (let k = 0; k < 330; k++) {                       // et sa toison d'aiguilles
      const f = Math.random(), p = A.clone().lerp(B, f), b = Math.random() * 6.283; p.y -= creux * 4 * f * (1 - f);
      p.addScaledVector(hors, 0.13 * Math.cos(b)); p.y += 0.15 * Math.sin(b); aiguilles.push([p, b + entre(-1, 1), hors.x ? Math.PI / 2 : 0, entre(-1.1, 1.1)]);
    }
    const lum = [];
    for (let k = 1; k < 30; k++) { const f = k / 30, p = A.clone().lerp(B, f); p.y -= creux * 4 * f * (1 - f) + (k % 2 ? 0.1 : -0.05); p.addScaledVector(hors, 0.3); if (k % 5 === 0) suspendre(p.x, p.y - 0.14, p.z, 0.13, k / 5); else lum.push(p); }
    ampoules(lum, 0.26, CHAUD);
  };
  const Y = 7.7;
  for (const c of [-1, 1]) {
    const hors = new THREE.Vector3(-c, 0, 0), zs = [-14.6, -7.5, 0, 7.5, 14.6];
    zs.forEach((z, k) => { if (k) feston(new THREE.Vector3(c * 8.8, Y, zs[k - 1]), new THREE.Vector3(c * 8.8, Y, z), 1.15, hors); if (k && k < 4) nœuds.satin.push([c * 8.55, Y, z, 0.62, -c * Math.PI / 2]); });
  }
  for (const [a, b] of vert.map((g, k) => [g, givre[k]])) poserGuirlande([a, b], groupe);

  // ---------- les couronnes, entre deux sapins ----------
  const couronne = (x, y, z, R, ry) => {
    const place = (a, r, dz) => new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, dz).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(new THREE.Vector3(x, y, z));
    for (let k = 0; k < 260; k++) { const a = Math.random() * 6.283, b = Math.random() * 6.283, p = place(a, R + Math.cos(b) * 0.17, 0.12 + Math.sin(b) * 0.15); aiguilles.push([p, a + entre(0.5, 1.6), ry, entre(-0.7, 0.7)]); }
    const lum = [];
    for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, p = place(a, R + (k % 2 ? 0.12 : -0.08), 0.34); if (k % 4 === 0) suspendre(p.x, p.y, p.z, 0.11, k / 4); else lum.push(p); }
    ampoules(lum, 0.22, CHAUD);
    const p = place(-Math.PI / 2, R, 0.36); nœuds.satin.push([p.x, p.y, p.z, 0.5, ry]);
  };
  for (const c of [-1, 1]) for (const z of [-8.2, -0.1, 8.4]) couronne(c * 8.8, 4.1, z, 0.95, -c * Math.PI / 2);
  {
    const n = new THREE.InstancedMesh(new THREE.ConeGeometry(0.045, 0.42, 4), new THREE.MeshLambertMaterial({ color: 0xffffff }), aiguilles.length);
    aiguilles.forEach(([p, a, ry, inc], k) => { o.position.copy(p); o.rotation.set(0, ry, 0); o.rotateZ(a); o.rotateX(inc); o.scale.setScalar(1); o.updateMatrix(); n.setMatrixAt(k, o.matrix); n.setColorAt(k, new THREE.Color(k % 9 === 0 ? 0xe9f1f6 : k % 3 ? 0x1f6b3a : 0x124526)); });
    n.frustumCulled = false; groupe.add(n);
  }

  // ---------- les sucres d'orge, derrière les cordons ----------
  const rayures = toile(64, 64, (x) => { x.fillStyle = "#fffaf4"; x.fillRect(0, 0, 64, 64); x.fillStyle = "#c01526"; for (let k = -1; k < 2; k++) { x.beginPath(); x.moveTo(k * 64, 64); x.lineTo(k * 64 + 34, 64); x.lineTo(k * 64 + 98, 0); x.lineTo(k * 64 + 64, 0); x.fill(); } });
  rayures.wrapS = rayures.wrapT = THREE.RepeatWrapping; rayures.repeat.set(7, 1);
  const canne = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.7, 0], [0, 1.4, 0], [0, 1.78, 0], [0.09, 2.04, 0], [0.32, 2.15, 0], [0.55, 2.04, 0], [0.63, 1.78, 0]].map((p) => new THREE.Vector3(...p))), 60, 0.085, 12);
  const bout = new THREE.SphereGeometry(0.085, 12, 8), sucre = new THREE.MeshStandardMaterial({ map: rayures, roughness: 0.18, envMap: reflets, envMapIntensity: 0.35 }), cannes = [], bouts = [];
  for (const c of [-1, 1]) for (const z of [-3.1, 2.2, 7.5]) {
    cannes.push([c * 3.35, 0, z, 1, c > 0 ? 0 : Math.PI]); bouts.push([c * (3.35 + 0.63), 1.78, z]); nœuds.satin.push([c * 3.35, 1.32, z + 0.13, 0.24, 0]);
  }
  semer(canne, sucre, cannes, true); semer(bout, new THREE.MeshLambertMaterial({ color: 0xc01526 }), bouts);

  // ---------- les cadeaux, au pied des sapins ----------
  const papier = (fond, motif, dessin) => toile(128, 128, (x) => { x.fillStyle = fond; x.fillRect(0, 0, 128, 128); x.fillStyle = x.strokeStyle = motif; dessin(x); });
  const pois = (x) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.beginPath(); x.arc(11 + i * 21 + (j % 2) * 10, 11 + j * 21, 4, 0, 7); x.fill(); } };
  const raies = (x) => { x.lineWidth = 9; for (let k = -128; k < 256; k += 25.6) { x.beginPath(); x.moveTo(k, 128); x.lineTo(k + 128, 0); x.stroke(); } };
  const flocons = (x) => { x.lineWidth = 2; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, cx = 22 + i * 42, cy = 22 + j * 42; x.beginPath(); x.moveTo(cx - Math.cos(a) * 13, cy - Math.sin(a) * 13); x.lineTo(cx + Math.cos(a) * 13, cy + Math.sin(a) * 13); x.stroke(); } };
  const PAPIERS = [papier("#a80f1e", "#f0cf7c", pois), papier("#0f4a2c", "#efe6d2", raies), papier("#16285f", "#e8eefb", flocons), papier("#f3ead9", "#a80f1e", raies), papier("#d9ad4c", "#fff3cf", flocons)], cube = new THREE.BoxGeometry(1, 1, 1);
  const parPapier = PAPIERS.map(() => []), rubans = { satin: [], or: [] };
  const cadeau = (x, z, l, h, p, r, q) => {
    parPapier[q].push([x, h / 2, z, l, h, p, r]);
    const t = q === 1 || q === 3 || q === 4 ? "satin" : "or";
    rubans[t].push([x, h / 2 + 0.006, z, l * 0.14, h + 0.02, p + 0.02, r], [x, h / 2 + 0.006, z, l + 0.02, h + 0.02, p * 0.14, r]);
    nœuds[t].push([x, h + 0.03, z, l * 0.33, r]);
  };
  for (const c of [-1, 1]) {
    [[-5.3, 9.5, 1, 0.7, 0], [-4.75, 10.9, 0.75, 0.95, 1], [-5.0, 8.6, 0.6, 0.45, 2], [-7.6, 9.2, 0.9, 1.15, 3], [-6.4, 8.7, 0.8, 0.55, 4]].forEach(([x, z, l, h, q], k) => cadeau(c * x, -z, l, h, l * 0.95, 0.4 * c + k, (q + (c > 0 ? 2 : 0)) % 5));
    for (const z0 of [-4.4, 4.2]) [[5.3, 1.1, 0.85, 0.6, 2], [6.2, 2.1, 0.7, 0.85, 0], [5.2, -0.6, 0.6, 0.42, 3], [7.4, 1.9, 0.95, 0.7, 1], [5.5, 2.3, 0.45, 0.36, 4]].forEach(([x, z, l, h, q], k) => cadeau(c * x, z0 + z, l, h, l * 0.9, k * 1.3 + z0, (q + (z0 > 0 ? 1 : 0) + (c > 0 ? 1 : 0)) % 5));
  }
  const boîtes = (mat, liste) => {
    const n = new THREE.InstancedMesh(cube, mat, liste.length);
    liste.forEach(([x, y, z, l, h, p, r], k) => { o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.set(l, h, p); o.updateMatrix(); n.setMatrixAt(k, o.matrix); });
    n.castShadow = true; n.frustumCulled = false; groupe.add(n);
  };
  parPapier.forEach((l, k) => boîtes(new THREE.MeshStandardMaterial({ map: PAPIERS[k], roughness: 0.45 }), l));
  boîtes(satin, rubans.satin); boîtes(or, rubans.or);
  const satinOr = new THREE.MeshStandardMaterial({ color: 0xe0b24a, metalness: 0.7, roughness: 0.35, envMap: reflets, side: THREE.DoubleSide });
  for (const g of nœud) { semer(g, satin, nœuds.satin); semer(g, satinOr, nœuds.or); }

  // ---------- suspendues au plafond, de part et d'autre du tapis : boules et étoiles, à des hauteurs différentes ----------
  for (const c of [-1, 1]) for (let k = 0; k < 6; k++) {
    const x = c * entre(4.4, 5.6), z = -7 + k * 3, y = 6.6 + (k * 7 % 5) * 0.62, r = 0.17 + (k * 3 % 4) * 0.05;
    if (k % 3 === 1) étoiles.push([x, y, z, r * 1.5, k]); else suspendre(x, y, z, r, k + (c > 0 ? 2 : 0));
    fils.push(x, y + r, z, x, 11.6, z);
  }
  semer(boule, verre, boules, true); semer(attache, or, attaches); semer(étoile, or, étoiles);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(fils, 3));
  groupe.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xcdb27a, toneMapped: false })));

  // ---------- la neige : bleutée, pour se voir sur le blanc ----------
  const p = new Float32Array(260 * 3);
  for (let k = 0; k < 260; k++) p.set([entre(-8.5, 8.5), entre(0, 11), entre(-14, 14)], k * 3);
  const gn = new THREE.BufferGeometry(); gn.setAttribute("position", new THREE.BufferAttribute(p, 3));
  neige = new THREE.Points(gn, new THREE.PointsMaterial({ map: texAmpoule, color: 0xa9c4ea, size: 0.13, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }));
  neige.frustumCulled = false; groupe.add(neige);
}

// n = 1 : la salle blanche et le Père Noël ; n = 2 : la salle de Noël et le renne.
export function décorerSalle(n) {
  if (n === 2 && !groupe) construire();
  if (groupe) groupe.visible = n === 2;
  habiller(n);
}
export function animerNoël(t, dt) {
  if (!groupe || !groupe.visible) return;
  for (const c of clignotent) c.m.opacity = 0.62 + 0.38 * Math.sin(t * 2.2 + c.ph);
  const P = neige.geometry.attributes.position;
  for (let k = 0; k < P.count; k++) { const y = P.getY(k) - (0.45 + (k % 5) * 0.12) * dt; P.setY(k, y < 0 ? 11 : y); P.setX(k, P.getX(k) + Math.sin(t * 0.6 + k) * 0.12 * dt); }
  P.needsUpdate = true;
}
