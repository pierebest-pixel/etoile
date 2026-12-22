// Le pelage : des couches de peau de plus en plus écartées, où l'on ne garde que la section de chaque poil.
// L'attribut _fur, posé sur chaque sommet, va de la racine à la pointe du poil d'origine : il donne la longueur et le sens.
import * as THREE from "three";
const TEINTE = "mat3(1.167, 0.122, -0.005, -0.060, 0.987, 0.068, -0.099, -0.040, 1.073)";   // accorde la couleur au rendu d'origine
const touffes = [], couchesLoin = [], épaisseur = { value: 0.00085 };
export function finesse(d) {                 // de loin : moins de poils, un peu plus larges, et moins de couches
  const f = Math.max(0.22, Math.min(1, 1.25 - d / 9));
  for (const g of touffes) g.setDrawRange(0, Math.floor(g.index.count / 9 * f) * 9);
  épaisseur.value = 0.00085 / Math.sqrt(f);
  couchesLoin.forEach((c) => { c.visible = d < 9; });
}
export const éclat = { value: 1 };           // la salle blanche est très éclairée : on y assombrit un peu son pelage
export function pelage(racine, textures, couches = 6) {
  const peaux = [], poils = [];
  racine.traverse((o) => { if (o.isMesh && o.geometry.attributes._fur) peaux.push(o); });
  for (const peau of peaux) {
    const map = textures[peau.name.includes("Corps") ? "corps" : /L\b|L$|_?L/.test(peau.name.replace("Oreille", "")) ? "oreilleL" : "oreilleR"];
    peau.material = new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
    peau.material.onBeforeCompile = (s) => { s.uniforms.uEclat = éclat; s.fragmentShader = "uniform float uEclat;\n" + s.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>\n diffuseColor.rgb = max(${TEINTE} * diffuseColor.rgb, 0.) * 0.8 * uEclat;`); };
    for (let k = 1; k <= couches; k++) {
      const h = { value: k / couches * 0.6 }, m = new THREE.MeshStandardMaterial({ map, roughness: 0.85 });
      m.onBeforeCompile = (s) => {
        s.uniforms.uH = h; s.uniforms.uEclat = éclat;
        s.vertexShader = "attribute vec3 _fur; uniform float uH; varying vec3 vRacine; varying float vLong;\n" + s.vertexShader.replace("#include <begin_vertex>",
          "#include <begin_vertex>\n vRacine = position; vLong = length(_fur); transformed += normal * vLong * uH * 0.6 + _fur * pow(uH, 1.35) * 1.15 + vec3(0., -1., 0.) * vLong * uH * uH * 0.12;");
        s.fragmentShader = `uniform float uH, uEclat; varying vec3 vRacine; varying float vLong;
          float hasard(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
          ` + s.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
          if (vLong < 0.0012) discard;
          vec3 q = vRacine * 340.0 + 500.0, c = floor(q); float a = hasard(c), b = hasard(c + 71.7);
          vec3 d = fract(q) - 0.5 - (vec3(b, a, fract(a * 7.31 + b)) - 0.5) * 0.35;
          float bout = 0.45 + 0.55 * a, r = 0.68 * (1.0 - uH / bout * 0.7);
          if (uH > bout || dot(d, d) > r * r) discard;
          diffuseColor.rgb = max(${TEINTE} * diffuseColor.rgb, 0.) * mix(0.8, 1.08, uH) * (0.92 + 0.16 * b) * uEclat;`);
      };
      const c = peau.isSkinnedMesh ? new THREE.SkinnedMesh(peau.geometry, m) : new THREE.Mesh(peau.geometry, m);
      if (peau.isSkinnedMesh) c.bind(peau.skeleton, peau.bindMatrix);
      if (peau.morphTargetInfluences) { c.morphTargetInfluences = peau.morphTargetInfluences; c.morphTargetDictionary = peau.morphTargetDictionary; }
      c.position.copy(peau.position); c.quaternion.copy(peau.quaternion); c.scale.copy(peau.scale); c.frustumCulled = false; c.receiveShadow = true; peau.parent.add(c); poils.push(c); if (k % 2 === 0) couchesLoin.push(c);
    }
  }
  return poils;
}

// Par-dessus les couches, de vrais poils du modèle : de fins rubans tournés vers l'œil, qui s'affinent jusqu'à la pointe.
export function brins(peau, tampon) {
  const v = new DataView(tampon), n = v.getUint32(0, true), f = [4, 8, 12, 16, 20, 24].map((k) => v.getFloat32(k, true)); let o = 28;
  const pts = new Uint16Array(tampon.slice(o, o += n * 18)), col = new Uint8Array(tampon, o, n * 3); o += n * 3; const nor = new Int8Array(tampon, o, n * 3); o += n * 3;
  const os = peau.isSkinnedMesh, J = os && new Uint8Array(tampon, o, n * 4), W = os && new Uint8Array(tampon, o + n * 4, n * 4);
  const P = new Float32Array(n * 15), T = new Float32Array(n * 15), H = new Float32Array(n * 10), C = new Uint8Array(n * 20), N = new Int8Array(n * 20), SI = new Uint8Array(n * 20), SW = new Uint8Array(n * 20), I = new Uint32Array(n * 9);
  const q = [[], [], []];
  for (let b = 0; b < n; b++) {
    const nuance = 0.9 + ((b * 0.61803) % 1) * 0.17;            // aucun poil n'a tout à fait la couleur du voisin
    for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) q[k][a] = f[a] + pts[b * 9 + k * 3 + a] / 65535 * f[a + 3];
    for (let s = 0; s < 5; s++) {
      const k = s >> 1, i = b * 5 + s, u = q[Math.max(0, k - 1)], w = q[Math.min(2, k + 1)];
      for (let a = 0; a < 3; a++) { P[i * 3 + a] = q[k][a]; T[i * 3 + a] = w[a] - u[a]; C[i * 4 + a] = Math.min(255, col[b * 3 + a] * nuance); N[i * 4 + a] = nor[b * 3 + a]; }
      C[i * 4 + 3] = 255; H[i * 2] = [-1, 1, -0.8, 0.8, 0][s]; H[i * 2 + 1] = k / 2;
      if (os) for (let a = 0; a < 4; a++) { SI[i * 4 + a] = J[b * 4 + a]; SW[i * 4 + a] = W[b * 4 + a]; }
    }
    I.set([0, 1, 2, 2, 1, 3, 2, 3, 4].map((x) => x + (b * 7919 % n) * 5), b * 9);   // dans le désordre : n'en dessiner qu'une partie n'en dégarnit aucun endroit
  }
  const g = new THREE.BufferGeometry(), att = (nom, t, k, no) => g.setAttribute(nom, new THREE.BufferAttribute(t, k, no));
  att("position", P, 3); att("aTan", T, 3); att("aBrin", H, 2); att("aTeinte", C, 4, true); att("normal", N, 4, true); if (os) { att("skinIndex", SI, 4); att("skinWeight", SW, 4, true); } g.setIndex(new THREE.BufferAttribute(I, 1)); touffes.push(g);
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uLarge = épaisseur; s.uniforms.uEclat = éclat;
    s.vertexShader = "attribute vec3 aTan; attribute vec2 aBrin; attribute vec4 aTeinte; uniform float uLarge; varying vec3 vTeinte; varying float vH;\n" + s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
      vTeinte = pow(aTeinte.rgb, vec3(2.2)); vH = aBrin.y; vec4 tg = vec4(aTan, 0.);
      #ifdef USE_SKINNING
      tg = bindMatrixInverse * (skinMatrix * (bindMatrix * tg));
      #endif
      vec3 t3 = (modelViewMatrix * tg).xyz; mvPosition.xyz += normalize(cross(t3, mvPosition.xyz) + 1e-9) * aBrin.x * uLarge * length(modelMatrix[1].xyz); gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = "uniform float uEclat; varying vec3 vTeinte; varying float vH;\n" + s.fragmentShader.replace("#include <map_fragment>", `diffuseColor.rgb = max(${TEINTE} * vTeinte, 0.) * mix(0.82, 1.14, vH) * uEclat;`).replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;");
  };
  const c = os ? new THREE.SkinnedMesh(g, m) : new THREE.Mesh(g, m); if (os) c.bind(peau.skeleton, peau.bindMatrix);
  c.position.copy(peau.position); c.quaternion.copy(peau.quaternion); c.scale.copy(peau.scale); c.frustumCulled = false; c.receiveShadow = true; peau.parent.add(c); return c;
}
