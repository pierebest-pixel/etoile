// Astra et Lyra : la peinture des planches, les mèches et l'implant qui changent avec l'angle de vue, les lignes lumineuses, le liseré et le trait.
import * as THREE from "three";

const TRI = /* glsl */`
uniform vec3 uV; uniform vec3 uDV[9];`;
// les mèches existent en neuf dessins (gros plan, profils, dos, dessus...) : chaque point garde celui qui convient à l'angle
const MÈCHES = /* glsl */`
float c[9], net[9], tete[9], arr[9]; float cote = _co.y / 255., bo = _nc.w, mx = 0.; int moi = int(_co.x + .5);
for (int i = 0; i < 9; i++) { c[i] = max(dot(uV, uDV[i]), 0.); net[i] = LONG ? smoothstep(.95, .99, c[i]) : 1.; arr[i] = 1.; }
if (LONG) { c[1] *= mix(.62, 1., smoothstep(.80, .93, c[1])); c[2] *= mix(.62, 1., smoothstep(.80, .93, c[2])); c[6] *= mix(.8, 1., smoothstep(.90, .97, c[6])); c[7] *= mix(.8, 1., smoothstep(.90, .97, c[7])); }
float face = float(c[8] > max(c[0], c[5])), gros = float(c[5] < c[0] * 1.12);
c[0] *= gros * (1. - face); c[5] *= (1. - gros) * (1. - face); c[8] *= face;
for (int i = 0; i < 9; i++) mx = max(mx, c[i]);
for (int i = 0; i < 9; i++) tete[i] = float(c[i] >= mx - 1e-4);
arr[6] = cote * 3. * float(c[6] > max(c[1], c[3])); arr[7] = cote * 3. * float(c[7] > max(c[2], c[3])); arr[3] = float(c[3] >= max(c[6], c[7]));
if (LONG) { arr[6] = max(arr[6], cote * .5 * (1. - max(net[1], net[3]))); arr[7] = max(arr[7], cote * .5 * (1. - max(net[2], net[3]))); arr[3] = max(arr[3], cote * .5 * (1. - max(net[6], net[7]))); }
float own = 0., aut = 0., cm = 0., te = 0.;
for (int i = 0; i < 9; i++) {
  float b = bo * tete[i] * (LONG ? net[i] : 1.), n = dot(_nc.xyz, uDV[i]) - (LONG ? (1. - net[i]) * .30 * ((i == 1 || i == 2) ? cote : 1.) : 0.);
  float s = (max(max(n, 0.), b) + (LONG ? .012 : .05)) * c[i] * c[i] * c[i];
  if (i == 0 || i == 5 || i == 8) s *= 1.2 + b * .8;
  if (LONG && (i == 0 || i == 5)) s *= mix(.15, 1., smoothstep(.60, .73, c[i]));
  s *= arr[i];
  if (i == moi) { own = max(own, s); cm = max(cm, c[i]); te = max(te, tete[i]); } else aut = max(aut, s);
}
float fa = dot(_nc.xyz, uV), loin = float(cm < .80), tm = float(moi == 0 || moi == 5 || moi == 8);
float ote = max(loin * float(fa < -.15 + .60 * tm), float(bo > .45) * max(loin * float(fa > .42), float(cm < .66)));
ote = max(ote * (1. - te), float(bo < -.5) * float(cm < .93));
if (LONG) { ote = max(ote, tm * (1. - te) * float(cm < .70) * float(position.z > uLim.x) * float(position.y < uLim.y)); transformed.z -= _co.z / 2000. * .62 * (1. - max(net[1], net[2])) * uLim.z; }
vPart = min(own / (aut + 1e-4), 60.); vOte = float(own < aut * .80 || ote > 0.);`;
const IMPLANT = /* glsl */`
{ float ct = dot(uV, uDV[0]); bool face = uV.z > ct, prof = uV.x > max(ct, uV.z), cote = abs(uV.x) > max(ct, uV.z); int k = int(_tri.y + .5);
  if ((k == 1 && !prof) || (k == 2 && (!face || prof)) || (k == 3 && (face || prof)) || (k == 4 && !cote) || (k == 5 && (cote || face)) || (k == 6 && (cote || !face)) || (k == 7 && uV.z < .47)) gl_Position = vec4(2., 2., 2., 1.); }`;
const LISERÉ = /* glsl */`
{ float lu = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(.33)) / (dot(diffuseColor.rgb, vec3(.33)) + .02);
  outgoingLight += uRim.rgb * uRim.a * min(lu, 1.2) * smoothstep(.62, 1., 1. - abs(dot(normal, normalize(vViewPosition)))) * (1. - feu); }
#include <opaque_fragment>`;

export function habiller(modèle) {
  const os = {}, u = { uV: { value: new THREE.Vector3(0, 0, 1) }, uDV: { value: null }, uLim: { value: new THREE.Vector3() } }, peau = [], M = new THREE.Matrix4(), v = new THREE.Vector3(), traits = [];
  modèle.traverse((o) => { if (o.isBone) os[o.name] = o; if (o.isSkinnedMesh) peau.push(o); });
  const e = peau.find((o) => /cheveux/.test(o.name)).material.userData, centre = new THREE.Vector3(...e.centre), it = peau[0].skeleton.bones.indexOf(os.Head), inv = peau[0].skeleton.boneInverses[it];
  u.uDV.value = Array.from({ length: 9 }, (_, i) => new THREE.Vector3(...e.DV.slice(i * 3, i * 3 + 3))); u.uLim.value.set(e.ys, e.zs, e.echelle);
  const regarde = (r, s, cam) => { v.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(M.multiplyMatrices(os.Head.matrixWorld, inv).invert()).sub(centre).normalize(); u.uV.value.copy(v); };
  for (const o of peau) {
    const chev = /cheveux/.test(o.name), vis = /visage/.test(o.name), m = o.material = o.material.clone();
    m.metalness = 0; m.roughness = chev ? 0.62 : vis ? 0.7 : 0.5; m.transparent = false; m.side = chev ? THREE.DoubleSide : THREE.FrontSide;
    if (chev) { m.alphaTest = 0.42; m.alphaToCoverage = true; }
    const rim = { value: chev ? new THREE.Vector4(1, 0.5, 0.75, 0.05) : vis ? new THREE.Vector4(1, 0.78, 0.7, 0.16) : new THREE.Vector4(0.8, 0.6, 0.78, 0.2) }, peint = { value: chev ? 0.5 : vis ? 0.4 : 0.6 };
    m.userData.peint = peint; m.userData.rim = rim;
    m.customProgramCacheKey = () => "perso-" + (chev ? "c" + e.long : vis ? "v" : "b");
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u, { uRim: rim, uPeint: peint, uFeu: { value: vis ? 0.6 : 0.8 } });
      s.vertexShader = (chev ? `#define LONG ${!!e.long}\nattribute vec4 _nc, _co; varying float vPart, vOte; uniform vec3 uLim;` : `attribute vec4 _tri; varying float vMx;` + (vis ? "\nattribute vec2 uv1; varying vec2 vUvB;" : "")) + TRI + "\n" + s.vertexShader
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + (chev ? MÈCHES : "vMx = _tri.x / 100.;" + (vis ? "vUvB = uv1;" : "")))
        .replace("#include <project_vertex>", "#include <project_vertex>" + (vis ? IMPLANT : ""));
      s.fragmentShader = `vec3 chaud(vec3 c) { return max(mix(vec3(dot(c, vec3(.3, .6, .1))), c, ${chev ? (e.long ? "0.86" : "1.05") : vis ? "1.3" : "1.12"}), 0.) * ${chev ? (e.long ? "vec3(1.02, 1.03, .82)" : "vec3(1.04, 1., .92)") : vis ? "vec3(1.03, .97, .80)" : "vec3(1.08, 1., .92)"}; }
` // la lune et le rendu du jeu bleuissent et pâlissent tout : on rattrape pour retrouver les teintes du dessin
        + "uniform vec4 uRim; uniform float uPeint, uFeu; uniform vec3 uV;" + (chev ? "varying float vPart, vOte;" : "varying float vMx;") + (vis ? "varying vec2 vUvB;" : "") + "\n" + s.fragmentShader
        .replace("#include <map_fragment>", chev ? "if (vOte > .001) discard; vec4 pe = texture2D(map, vMapUv); float feu = 0.; pe.rgb = chaud(pe.rgb); diffuseColor.rgb = pe.rgb; diffuseColor.a = min(pe.a, smoothstep(.80, .98, vPart));"
          : `vec4 pe = texture2D(map, vMapUv);${vis ? " pe = mix(pe, texture2D(map, vUvB), vMx > 1.5 ? smoothstep(.62, .88, abs(uV.x)) : vMx);" : ""} float feu = clamp((1. - pe.a) * 2., 0., 1.); pe.rgb = mix(chaud(pe.rgb), pe.rgb, feu); diffuseColor = vec4(pe.rgb * (1. - feu), 1.);`)
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += pe.rgb * (uPeint * (1. - feu) + feu * uFeu);")
        .replace("#include <opaque_fragment>", LISERÉ);
    };
    o.onBeforeRender = regarde; o.castShadow = true; o.receiveShadow = !chev && !vis; o.frustumCulled = false;
    if (chev) continue;
    // le trait sombre du dessin : la même forme, un peu gonflée et retournée ; de loin il ne se verrait pas, il n'est donc pas dessiné
    const g = new THREE.BufferGeometry(); g.setIndex(o.geometry.index); for (const k in o.geometry.attributes) g.setAttribute(k, o.geometry.attributes[k]); g.morphAttributes = o.geometry.morphAttributes; g.morphTargetsRelative = true;
    const n = new THREE.MeshBasicMaterial({ color: vis ? 0x120609 : 0x050409, side: THREE.BackSide }), t = new THREE.SkinnedMesh(g, n);
    n.customProgramCacheKey = () => "trait" + vis;
    n.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = "attribute vec4 _tri;" + TRI + "\n" + s.vertexShader
      .replace("#include <begin_vertex>", `#include <begin_vertex>\ntransformed += normal * _tri.z * ${(0.00001 * e.echelle).toFixed(7)};`).replace("#include <project_vertex>", "#include <project_vertex>\nif (_tri.z < 1.) gl_Position = vec4(2., 2., 2., 1.);"); };
    t.name = o.name + "_trait"; t.bind(o.skeleton, o.bindMatrix); t.frustumCulled = false; t.castShadow = false; t.morphTargetInfluences = o.morphTargetInfluences; t.morphTargetDictionary = undefined;
    t.onBeforeRender = (r, s, cam) => { regarde(r, s, cam); v.setFromMatrixPosition(cam.matrixWorld).sub(M.setPosition(0, 0, 0) && new THREE.Vector3().setFromMatrixPosition(os.Head.matrixWorld)); g.setDrawRange(0, v.length() < 4 ? Infinity : 0); };
    traits.push([o.parent, t]);
  }
  for (const [p, t] of traits) p.add(t);
  return modèle;
}
