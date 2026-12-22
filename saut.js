// Le saut de l'héroïne. Son modèle n'a pas d'animation de saut : on plie ses jambes et on écarte ses bras par-dessus l'animation du moment.
import * as THREE from "three";
const X = new THREE.Vector3(), Z = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Quaternion();
export const GRAVITÉ = 26, ÉLAN = 10.6;
export function sauteuse(groupe) {
  const os = {}, corps = groupe.children[0], base = corps.position.y;
  corps.traverse((o) => { if (o.isBone) os[o.name.replace(/[._]/g, "")] = o; });
  const nues = new Map(), pliées = new Map();       // la pose d'avant, à rendre : l'animation ne réécrit pas les os qui ne bougent pas
  const plier = (nom, axe, angle) => {              // tourne un os autour d'un axe du personnage, quelle que soit sa pose
    const b = os[nom];
    if (!b || !angle) return;
    if (!nues.has(b)) nues.set(b, b.quaternion.clone());
    b.parent.getWorldQuaternion(p);
    b.quaternion.premultiply(p).premultiply(q.setFromAxisAngle(axe, angle)).premultiply(p.invert());
    pliées.set(b, b.quaternion.clone());
  };
  let air = 0, tasse = 0, monte = 0, pied = 1;
  return {
    décolle() { pied = -pied; tasse = 0; },
    atterrit(vy) { tasse = Math.min(1, Math.abs(vy) / 13); },
    pose(dt, enAir, vy, tour = 0) {                 // à appeler juste après l'animation
      air += ((enAir ? 1 : 0) - air) * Math.min(1, dt * (enAir ? 14 : 11));
      monte += ((vy > 0 ? 1 : 0) - monte) * Math.min(1, dt * 7);
      tasse = Math.max(0, tasse - dt * 4.2);
      for (const [b, a] of nues) if (b.quaternion.equals(pliées.get(b))) b.quaternion.copy(a);
      nues.clear(); pliées.clear();
      const t = enAir ? 0 : Math.sin(Math.min(1, tasse) * Math.PI * 0.5);
      corps.position.y = base - t * 0.17;
      if (air < 0.01 && t < 0.01) return;
      groupe.updateWorldMatrix(true, false);
      X.set(1, 0, 0).applyQuaternion(groupe.quaternion); Z.set(0, 0, 1).applyQuaternion(groupe.quaternion);
      const a = pied > 0 ? "L" : "R", b = pied > 0 ? "R" : "L", m = monte, d = 1 - monte;
      plier("Spine", X, air * (0.1 * m + 0.16 * d) + t * 0.32);
      plier("Thigh" + a, X, -air * (1.15 * m + 0.62 * d) - t * 0.62); plier("Shin" + a, X, air * (1.35 * m + 0.75 * d) + t * 1.15);
      plier("Thigh" + b, X, -air * (-0.22 * m + 0.2 * d) - t * 0.62); plier("Shin" + b, X, air * (0.85 * m + 0.5 * d) + t * 1.15);
      plier("Foot" + a, X, air * 0.35 - t * 0.5); plier("Foot" + b, X, air * 0.5 - t * 0.5);
      const bat = Math.sin(tour * 13) * 0.16 * d;   // en retombant, les bras battent un peu pour garder l'équilibre
      plier("UpperArmL", Z, air * (0.95 * m + 1.25 * d + bat) + t * 0.35); plier("UpperArmR", Z, -air * (0.95 * m + 1.25 * d - bat) - t * 0.35);
      plier("UpperArm" + b, X, -air * 0.7 * m); plier("ForearmL", Z, air * 0.3); plier("ForearmR", Z, -air * 0.3);
    },
  };
}
