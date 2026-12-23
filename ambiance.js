// La musique de chaque lieu : vrais instruments, un fondu en passant de l'un à l'autre.
import { audio } from "./salle.js";
const TOUR = { clairiere: 86.7857, salle_blanche: 67.8261, renne: 68.8889, grinch: 69.3333, lutin: 66.8852, musee: 97.8947, souvenir: 74.2857 };      // la longueur exacte de chaque boucle ; le fichier déborde d'un quart de seconde de chaque côté
const FORCE = 0.36;
let voulu = null, piste = null;
export async function ambiance(nom) {
  if (nom === voulu) return;
  voulu = nom;
  if (piste) { const { s, g } = piste, t = audio().currentTime; piste = null; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(document.hidden ? 0 : g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 1.2); s.stop(t + 1.3); }
  if (!nom) return;
  try {
    const a = audio(), disque = await a.decodeAudioData(await (await fetch("musiques/" + nom + ".mp3")).arrayBuffer());
    if (voulu !== nom || piste) return;           // elle a déjà changé de lieu
    const s = a.createBufferSource(), g = a.createGain(), t = a.currentTime;
    s.buffer = disque; s.loop = true; s.loopStart = 0.2; s.loopEnd = 0.2 + TOUR[nom];
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(document.hidden ? 0 : FORCE, t + 2); s.connect(g).connect(a.destination); s.start(t, 0.25); piste = { s, g };
  } catch { /* sans musique, le jeu continue */ }
}
document.addEventListener("visibilitychange", () => { if (!piste) return; const p = piste.g.gain; p.cancelScheduledValues(0); p.value = document.hidden ? 0 : FORCE; });
for (const e of ["pointerup", "touchend", "keydown"]) addEventListener(e, () => { if (voulu && audio().state !== "running") audio().resume().catch(() => {}); }, { passive: true, capture: true });      // le téléphone n'ouvre le son qu'après un toucher
