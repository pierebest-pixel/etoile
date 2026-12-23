// Le combat d'arcade contre le Père Noël, dans le tableau : fond noir, gros pixels.
// Elle pose le doigt où elle veut aller, à gauche ou à droite, et elle tire toute seule. Chaque défaite adoucit un peu le combat suivant.
import * as THREE from "three";
import { GLTFLoader } from "./lib/loaders/GLTFLoader.js";
import { audio } from "./salle.js";
import { habiller } from "./personnages.js";

const L = 160, H = 240, DÉGÂTS = 20;
const image = (src) => new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = non; i.src = src; });
const toile = (l, h) => { const c = document.createElement("canvas"); c.width = l; c.height = h; return c; };

// ---------- l'héroïne en pixels : son modèle du jeu, vu de dos en visée, réduit à 32 × 52 ----------
async function photographier() {
  const l = 32, h = 52, K = 6, g = await new GLTFLoader().loadAsync("elle.glb");
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setSize(l * K, h * K); r.setClearColor(0, 0);
  const s = new THREE.Scene(), soleil = new THREE.DirectionalLight(0xffffff, 1.2);
  soleil.position.set(-2, 4, -4);
  s.add(habiller(g.scene), new THREE.HemisphereLight(0xffffff, 0xaab4e0, 1.1), soleil);
  const boîte = new THREE.Box3().setFromObject(g.scene), t = boîte.max.y - boîte.min.y;
  const cam = new THREE.OrthographicCamera(-t * 0.36, t * 0.36, t * 0.62, -t * 0.53, 0.1, 50);
  cam.position.set(0, t * 0.75, -8); cam.lookAt(0, t * 0.5, 0);
  const mixer = new THREE.AnimationMixer(g.scene), poses = {};
  for (const [nom, clip, quand] of [["vise", "vise", 0.1], ["tir", "tir", 0.06]]) {
    mixer.stopAllAction(); mixer.clipAction(g.animations.find((c) => c.name === clip)).play(); mixer.setTime(quand);
    r.render(s, cam);
    const c = toile(l + 2, h + 2), x = c.getContext("2d");
    x.imageSmoothingQuality = "high"; x.drawImage(r.domElement, 1, 1, l, h);
    const img = x.getImageData(0, 0, l + 2, h + 2), d = img.data, plein = (i) => d[i * 4 + 3] === 255;
    for (let i = 0; i < d.length; i += 4) {                    // des aplats francs : couleurs arrondies, contour net
      d[i + 3] = d[i + 3] > 110 ? 255 : 0;
      for (let q = 0; q < 3; q++) d[i + q] = Math.min(255, Math.round((Math.pow(d[i + q] / 255, 0.72) * 255 * 1.1 + 8) / 24) * 24);
    }
    const bord = [];
    for (let y = 0; y < h + 2; y++) for (let px = 0; px < l + 2; px++) {
      const i = y * (l + 2) + px;
      if (!plein(i) && ((px > 0 && plein(i - 1)) || (px < l + 1 && plein(i + 1)) || (y > 0 && plein(i - l - 2)) || (y < h + 1 && plein(i + l + 2)))) bord.push(i);
    }
    for (const i of bord) d.set([44, 66, 150, 255], i * 4)   // un liseré bleu : sur fond noir, un contour sombre ne se verrait pas;
    x.putImageData(img, 0, 0);
    poses[nom] = c;
  }
  r.dispose(); r.forceContextLoss();
  return poses;
}
let prêt = null;
const charger = () => (prêt ||= Promise.all([photographier(), image("pere_pixel.png")]).then(([elle, planche]) => {
  const blanc = toile(64, 95), x = blanc.getContext("2d");      // sa silhouette en blanc, pour l'éclair quand un rayon le touche
  x.drawImage(planche, 64, 0, 64, 95, 0, 0, 64, 95); x.globalCompositeOperation = "source-in"; x.fillStyle = "#fff"; x.fillRect(0, 0, 64, 95);
  const grains = [], lire = toile(64, 95).getContext("2d");     // ses pixels, un sur deux, pour le faire éclater à la fin
  lire.drawImage(planche, 64, 0, 64, 95, 0, 0, 64, 95);
  const d = lire.getImageData(0, 0, 64, 95).data;
  for (let y = 0; y < 95; y += 2) for (let px = 0; px < 64; px += 2) { const i = (y * 64 + px) * 4; if (d[i + 3]) grains.push([px - 32, y - 47, `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`]); }
  return { elle, planche, blanc, grains };
}));

// ---------- le son ----------
function bip(son, f0, f1, durée, type = "square", volume = 0.12) {
  if (!son) return;
  const a = audio(), t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + durée);
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.001, t + durée);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + durée + 0.02);
}
// Un chant de Noël qui a mal tourné : les quatre notes du « Carol of the Bells », en boucle sur une boîte à musique
// désaccordée, une basse qui descend, un bourdon grave, et de temps en temps une cloche fausse.
function musique() {
  const a = audio(), sortie = a.createGain(), TEMPS = 0.3, MESURE = TEMPS * 3;
  sortie.gain.value = 0.3; sortie.connect(a.destination);
  const note = (f, quand, durée, volume, type = "sine") => {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 44;
    g.gain.setValueAtTime(0.0001, quand); g.gain.exponentialRampToValueAtTime(volume, quand + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, quand + durée);
    o.connect(g).connect(sortie); o.start(quand); o.stop(quand + durée + 0.02);
  };
  const bourdon = a.createOscillator(), bg = a.createGain();
  bourdon.type = "sawtooth"; bourdon.frequency.value = 49; bg.gain.value = 0.1; bourdon.connect(bg).connect(sortie); bourdon.start();
  const BASSE = [98, 87.31, 77.78, 73.42];
  let mesure = 0, prochaine = a.currentTime + 0.1;
  const minuteur = setInterval(() => {
    while (prochaine < a.currentTime + 0.4) {
      const t = prochaine, haut = Math.floor(mesure / 8) % 2 ? 2 : 1;              // une fois sur deux, une octave plus haut
      for (const [f, quand, durée] of [[466.16, 0, 1], [440, 1, 0.5], [466.16, 1.5, 0.5], [392, 2, 1]]) {
        note(f * haut, t + quand * TEMPS, durée * TEMPS + 0.5, 0.5); note(f * haut * 3, t + quand * TEMPS, 0.25, 0.08);
      }
      note(BASSE[mesure % 4], t, MESURE * 1.1, 0.55, "triangle"); note(BASSE[mesure % 4] / 2, t, MESURE * 1.1, 0.5);
      if (mesure % 4 === 3) note(554.37, t + 2 * TEMPS, 1.6, 0.3);                  // la cloche fausse
      if (mesure % 16 > 7) note(BASSE[mesure % 4] * 6 * 1.06, t + TEMPS * 1.5, 1.2, 0.12, "sawtooth");
      mesure++; prochaine += MESURE;
    }
  }, 100);
  return () => { clearInterval(minuteur); const t = a.currentTime; sortie.gain.setValueAtTime(sortie.gain.value, t); sortie.gain.linearRampToValueAtTime(0, t + 0.6); bourdon.stop(t + 0.7); };
}

// ---------- les dessins au pixel ----------
function dessinerBalle(x, b) {
  const px = Math.round(b.x), py = Math.round(b.y);
  if (b.type === "cadeau") {
    x.fillStyle = "#0a0408"; x.fillRect(px - 5, py - 5, 10, 10);
    x.fillStyle = b.teinte; x.fillRect(px - 4, py - 4, 8, 8);
    x.fillStyle = "#f0d58c"; x.fillRect(px - 1, py - 4, 2, 8); x.fillRect(px - 4, py - 1, 8, 2);
  } else if (b.type === "charbon") {
    x.fillStyle = "#ff7a1a"; x.fillRect(px - 3, py - 3, 6, 6);
    x.fillStyle = "#4a444f"; x.fillRect(px - 2, py - 2, 4, 4);
    x.fillStyle = Math.floor(b.âge * 10) % 2 ? "#ff7a1a" : "#ffd24a"; x.fillRect(px - 1, py - 1, 2, 2);
  } else {                                                       // un sucre d'orge, rayé rouge et blanc, avec sa crosse
    x.fillStyle = "#0a0408"; x.fillRect(px - 2, py - 6, 4, 12); x.fillRect(px - 2, py - 6, 6, 4);
    for (let k = 0; k < 10; k++) { x.fillStyle = k % 4 < 2 ? "#f4efe6" : "#d0182a"; x.fillRect(px - 1, py - 5 + k, 2, 1); }
    x.fillStyle = "#d0182a"; x.fillRect(px + 1, py - 5, 2, 2);
  }
}
const CADEAUX = [["#b3142a", "#f0d58c"], ["#1c5a3a", "#e8e2d2"], ["#1c2a6a", "#c9ccd6"], ["#5a1c6a", "#f0d58c"]];   // papier, ruban
const PLACES = [[50, 108], [110, 108], [50, 168], [110, 168]];
function dessinerCadeau(x, n, cx, cy, ouvert) {
  const [papier, ruban] = CADEAUX[n], saut = ouvert ? 9 : 0;
  x.fillStyle = "#0a0408"; x.fillRect(cx - 17, cy - 9, 34, 26); x.fillRect(cx - 19, cy - 17 - saut, 38, 10);
  x.fillStyle = papier; x.fillRect(cx - 16, cy - 8, 32, 24); x.fillRect(cx - 18, cy - 16 - saut, 36, 8);
  x.fillStyle = "rgba(255,255,255,.16)"; x.fillRect(cx - 16, cy - 8, 3, 24); x.fillRect(cx - 18, cy - 16 - saut, 36, 2);
  x.fillStyle = "rgba(0,0,0,.28)"; x.fillRect(cx + 12, cy - 8, 4, 24); x.fillRect(cx - 16, cy - 8, 32, 2);
  x.fillStyle = ruban; x.fillRect(cx - 2, cy - 8, 4, 24); x.fillRect(cx - 2, cy - 16 - saut, 4, 8); x.fillRect(cx - 16, cy + 2, 32, 3);
  x.fillRect(cx - 8, cy - 21 - saut, 6, 5); x.fillRect(cx + 2, cy - 21 - saut, 6, 5);                    // le nœud
  x.fillStyle = "#0a0408"; x.fillRect(cx - 6, cy - 19 - saut, 2, 2); x.fillRect(cx + 4, cy - 19 - saut, 2, 2);
  if (ouvert) { x.fillStyle = "#fff6c8"; x.fillRect(cx - 14, cy - 9, 28, 2); for (let k = 0; k < 5; k++) x.fillRect(cx - 12 + k * 6, cy - 12 - (k % 2) * 3, 1, 3); }
}

// ---------- la partie ----------
// essai : lancé par ?combat=1, pour les réglages ; le choix du cadeau n'est alors pas retenu.
export async function combat(son, essai, fin) {
  const racine = document.getElementById("combat"), c = racine.querySelector("canvas"), x = c.getContext("2d");
  x.fillStyle = "#000"; x.fillRect(0, 0, L, H);
  racine.hidden = false;
  const { elle, planche, blanc, grains } = await charger();
  const arrêterMusique = son ? musique() : () => {};
  x.imageSmoothingEnabled = false;
  const déjà = essai ? 0 : +localStorage.getItem("clairiere:cadeau1") || 0;
  const touches = new Set();
  let é, morts = 0, avant = performance.now(), image_ = 0, reprise = true;     // reprise : le cadeau qui la relève, une seule fois

  function partie() {
    const aide = Math.min(morts, 3);                              // chaque défaite : il a moins de vie, ses tirs ralentissent, elle a une vie de plus
    é = { mode: "combat", t: 0, j: { x: 80, y: 208, vies: 5 + aide, max: 5 + aide, vers: null, intouchable: 1.5, feu: 0, recul: 0 },
      p: { x: 80, y: 58, pv: 2200 * (1 - 0.18 * aide), max: 2200 * (1 - 0.18 * aide), éclair: 0, charge: null },
      lent: 1 - 0.12 * aide, rayons: [], balles: [], éclats: [], horloges: { cadeau: 1.6, charbon: 2.5, sucre: 1.2, charge: 4 }, depuis: 0, choisi: 0 };
    if (essai) window.combatEssai = é;
  }
  partie();

  const phase = () => (é.p.pv > é.p.max * 2 / 3 ? 1 : é.p.pv > é.p.max / 3 ? 2 : 3);
  function touchée() {
    const j = é.j;
    if (j.intouchable > 0 || é.mode !== "combat") return;
    j.vies--; j.intouchable = 1.4; bip(son, 220, 60, 0.3, "sawtooth", 0.2);
    if (navigator.vibrate) navigator.vibrate(80);
    if (j.vies <= 0) { é.mode = "perdu"; é.depuis = 0; morts++; bip(son, 180, 30, 0.9, "sawtooth", 0.25); }
  }
  function avancer(dt) {
    é.t += dt; é.depuis += dt;
    const { j, p } = é;
    for (const g of é.éclats) { g.x += g.vx * dt; g.y += g.vy * dt; g.vy += 160 * dt; }
    if (é.mode !== "combat") return;
    // elle
    j.x += ((touches.has("ArrowRight") ? 1 : 0) - (touches.has("ArrowLeft") ? 1 : 0)) * 120 * dt;
    j.y += ((touches.has("ArrowDown") ? 1 : 0) - (touches.has("ArrowUp") ? 1 : 0)) * 120 * dt;
    if (j.vers !== null) j.x += Math.max(-280 * dt, Math.min(280 * dt, j.vers - j.x));      // elle file vers le doigt
    j.x = Math.max(12, Math.min(L - 12, j.x)); j.y = Math.max(140, Math.min(H - 22, j.y));
    j.intouchable -= dt; j.recul -= dt;
    if ((j.feu -= dt) <= 0) { j.feu = 0.2; j.recul = 0.07; é.rayons.push({ x: j.x + 1, y: j.y - 26 }); bip(son, 1500, 600, 0.06, "square", 0.03); }
    for (const r of é.rayons) {
      r.y -= 320 * dt;
      if (Math.abs(r.x - p.x) < 21 && r.y < p.y + 40 && r.y > p.y - 46) {
        r.y = -99; p.pv -= DÉGÂTS; p.éclair = 0.07;
        é.éclats.push({ x: r.x, y: p.y + 30, vx: (Math.random() - 0.5) * 60, vy: -40, c: "#fff6c8", vie: 0.3 });
      }
    }
    é.rayons = é.rayons.filter((r) => r.y > -10);
    // lui
    const ph = phase(), h = é.horloges;
    p.éclair -= dt;
    if (p.pv <= 0) {                                              // il éclate en pixels
      é.mode = "gagné"; é.depuis = 0; é.balles = []; é.rayons = [];
      é.éclats = grains.map(([gx, gy, c_]) => ({ x: p.x + gx, y: p.y + gy, vx: gx * 3 + (Math.random() - 0.5) * 50, vy: gy * 2.4 - 60 - Math.random() * 60, c: c_, vie: 9 }));
      arrêterMusique(); bip(son, 90, 20, 1.4, "sawtooth", 0.3); bip(son, 900, 60, 1.2, "square", 0.12);
      return;
    }
    if (p.charge) {                                               // il tremble gueule ouverte, plonge là où elle était, remonte
      const k = (p.charge.t += dt);
      if (k < 0.9) { p.x = p.charge.x + Math.sin(k * 70) * 2; p.y = 58; }
      else if (k < 1.3) p.y = 58 + (k - 0.9) / 0.4 * 150;
      else if (k < 2.1) p.y = 208 - (k - 1.3) / 0.8 * 150;
      else { p.charge = null; é.t0 = é.t - Math.asin(Math.max(-1, Math.min(1, (p.x - 80) / 44))) / (0.6 + 0.2 * ph); }
      if (k >= 0.9 && Math.abs(j.x - p.x) < 20 && Math.abs(j.y - p.y) < 40) touchée();
    } else {
      p.x = 80 + Math.sin((é.t - (é.t0 || 0)) * (0.6 + 0.2 * ph)) * 44; p.y = 58 + Math.sin(é.t * 1.7) * 3;
      if ((h.cadeau -= dt) <= 0) {                                // un cadeau, droit sur elle
        h.cadeau = 1.35 - 0.2 * ph;
        const dx = j.x - p.x, dy = j.y - (p.y + 20), n = Math.hypot(dx, dy), v = 62 * é.lent;
        é.balles.push({ type: "cadeau", x: p.x, y: p.y + 20, vx: dx / n * v, vy: dy / n * v, r: 4, âge: 0, teinte: CADEAUX[Math.floor(Math.random() * 4)][0] });
        bip(son, 300, 200, 0.08, "square", 0.04);
      }
      if (ph >= 2 && (h.charbon -= dt) <= 0) {                    // un éventail de charbon
        h.charbon = 3.1;
        for (let k = -2; k <= 2; k++) { const a = Math.PI / 2 + k * 0.3, v = 50 * é.lent; é.balles.push({ type: "charbon", x: p.x, y: p.y + 24, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2.5, âge: 0 }); }
      }
      if (ph >= 2 && (h.sucre -= dt) <= 0) {                      // un sucre d'orge qui ondule
        h.sucre = 2.3;
        é.balles.push({ type: "sucre", x: 20 + Math.random() * (L - 40), y: -8, vx: 0, vy: 46 * é.lent, r: 3, âge: Math.random() * 6, onde: 1 });
      }
      if (ph === 3 && (h.charge -= dt) <= 0) { h.charge = 5.5; p.charge = { t: 0, x: j.x }; bip(son, 70, 240, 0.9, "sawtooth", 0.18); }
    }
    for (const b of é.balles) {
      b.âge += dt; b.x += (b.vx + (b.onde ? Math.cos(b.âge * 3) * 34 : 0)) * dt; b.y += b.vy * dt;
      if (Math.hypot(b.x - j.x, b.y - (j.y - 4)) < b.r + 3) { b.y = 999; touchée(); }
    }
    é.balles = é.balles.filter((b) => b.y < H + 12 && b.x > -12 && b.x < L + 12);
  }

  const CŒUR = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."];
  const cœur = (cx, cy, plein) => {                               // une vie : un cœur rouge, ou son ombre quand elle est perdue
    CŒUR.forEach((ligne, yy) => { for (let xx = 0; xx < 7; xx++) if (ligne[xx] === "#") { x.fillStyle = plein ? "#e0182a" : "#3a0a12"; x.fillRect(cx + xx, cy + yy, 1, 1); } });
    if (plein) { x.fillStyle = "#ff9aa6"; x.fillRect(cx + 1, cy + 1, 1, 1); }
  };
  const texte = (t, cx, cy, taille = 8, couleur = "#f0d58c") => { x.font = `bold ${taille}px monospace`; x.textAlign = "center"; x.fillStyle = "#000"; x.fillText(t, cx + 1, cy + 1); x.fillStyle = couleur; x.fillText(t, cx, cy); };
  function dessiner() {
    const { j, p } = é;
    x.fillStyle = "#000"; x.fillRect(0, 0, L, H);
    if (é.mode === "combat") {
      if (p.charge && p.charge.t < 0.9 && Math.floor(p.charge.t * 12) % 2) { x.fillStyle = "rgba(200,0,0,.22)"; x.fillRect(Math.round(p.charge.x) - 20, 0, 40, H); }   // là où il va tomber
      const pose = p.charge ? 2 : phase() === 3 ? 1 : 0;
      if (p.éclair > 0) x.drawImage(blanc, Math.round(p.x) - 32, Math.round(p.y) - 47);
      else x.drawImage(planche, pose * 64, 0, 64, 95, Math.round(p.x) - 32, Math.round(p.y) - 47, 64, 95);
      for (const b of é.balles) dessinerBalle(x, b);
      for (const r of é.rayons) { x.fillStyle = "#ffd24a"; x.fillRect(Math.round(r.x) - 1, Math.round(r.y), 3, 9); x.fillStyle = "#fff"; x.fillRect(Math.round(r.x), Math.round(r.y), 1, 9); }
    }
    if (é.mode !== "perdu" && !(é.mode === "gagné" && é.depuis > 1.6) && (j.intouchable <= 0 || Math.floor(é.t * 14) % 2)) x.drawImage(j.recul > 0 ? elle.tir : elle.vise, Math.round(j.x) - 17, Math.round(j.y) - 27 + (j.recul > 0 ? 1 : 0));
    for (const g of é.éclats) { x.fillStyle = g.c; x.fillRect(Math.round(g.x), Math.round(g.y), 2, 2); }
    é.éclats = é.éclats.filter((g) => (g.vie -= 1 / 60) > 0 && g.y < H + 4);
    if (é.mode === "combat") {                                    // sa vie en haut, les siennes en bas
      x.fillStyle = "#f0d58c"; x.fillRect(9, 5, L - 18, 6); x.fillStyle = "#1a0306"; x.fillRect(10, 6, L - 20, 4);
      x.fillStyle = phase() === 3 ? "#ff2a1a" : "#b3142a"; x.fillRect(10, 6, Math.max(0, Math.round((L - 20) * p.pv / p.max)), 4);
      for (let k = 0; k < j.max; k++) cœur(6 + k * 9, H - 10, k < j.vies);
    } else if (é.mode === "perdu") {
      texte("IL T'A EUE", 80, reprise ? 70 : 112, 14, "#ff2a1a");
      if (reprise) {                                              // un cadeau l'attend : il la relève là où elle est tombée, une seule fois
        texte("un cadeau pour toi", 80, 96, 9);
        dessinerCadeau(x, 0, 80, 138 + Math.round(Math.sin(é.t * 3) * 1.5), false);
        texte("ouvre-le : tu reprends", 80, 176, 8, "#e8e2d2"); texte("là où tu es tombée", 80, 187, 8, "#e8e2d2");
        if (é.depuis > 0.9) texte("ou touche ailleurs : tout recommencer", 80, 214, 6, "#8a7a5a");
      } else if (é.depuis > 0.9 && Math.floor(é.t * 2) % 2) texte("touche pour recommencer", 80, 136, 8);
    } else if (é.depuis > 1.6) {                                  // gagné : les quatre cadeaux
      if (!é.choisi && déjà) { é.choisi = déjà; é.quand = é.t; }
      texte(é.choisi ? "CADEAU N° " + é.choisi : "CHOISIS TON CADEAU", 80, 44, 11);
      texte(é.choisi ? "il est à toi" : "un seul, de 1 à 4", 80, 60, 8, "#e8e2d2");
      PLACES.forEach(([cx, cy], n) => {
        if (é.choisi && é.choisi !== n + 1) return;
        dessinerCadeau(x, n, é.choisi ? 80 : cx, é.choisi ? 138 : cy + Math.round(Math.sin(é.t * 3 + n) * 1.5), !!é.choisi);
        if (!é.choisi) texte(String(n + 1), cx, cy + 32, 10);
      });
      if (é.choisi && é.t - é.quand > 1.2 && Math.floor(é.t * 2) % 2) texte("touche pour continuer", 80, 200, 8);
    }
  }

  const point = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * L, (e.clientY - r.top) / r.height * H]; };
  let doigt = null;
  const appui = (e) => {
    doigt = [e.clientX, e.clientY];
    const [px, py] = point(e);
    if (é.mode === "perdu" && é.depuis > 0.9) {
      if (reprise && Math.abs(px - 80) < 26 && Math.abs(py - 136) < 30) {     // elle ouvre le cadeau : les trois quarts de sa vie, et le combat reprend
        reprise = false;
        Object.assign(é, { mode: "combat", balles: [], rayons: [] });
        Object.assign(é.j, { vies: Math.ceil(é.j.max * 0.75), intouchable: 2.5, vers: null });
        é.p.charge = null; é.horloges.charge = 4;
        bip(son, 520, 1560, 0.5, "triangle", 0.2);
        for (let k = 0; k < 40; k++) é.éclats.push({ x: 80, y: 128, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 170, c: k % 2 ? "#fff6c8" : "#f0d58c", vie: 1.2 });
      } else partie();
      return;
    }
    if (é.mode === "combat") é.j.vers = px;
    if (é.mode !== "gagné" || é.depuis < 1.8) return;
    if (é.choisi) { if (é.t - é.quand > 1.2) terminer(); return; }
    const n = PLACES.findIndex(([cx, cy]) => Math.abs(px - cx) < 22 && Math.abs(py - cy) < 28);
    if (n < 0) return;
    é.choisi = n + 1; é.quand = é.t;
    if (!essai) localStorage.setItem("clairiere:cadeau1", é.choisi);
    bip(son, 520, 1560, 0.5, "triangle", 0.2);
    for (let k = 0; k < 40; k++) é.éclats.push({ x: 80, y: 128, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 170, c: k % 2 ? "#fff6c8" : "#f0d58c", vie: 1.2 });
  };
  const glisse = (e) => {
    if (!doigt || é.mode !== "combat") return;
    é.j.vers = point(e)[0];
  };
  const lâche = () => { doigt = null; if (é.j) é.j.vers = null; };
  const clavier = (e) => { if (e.type === "keydown") touches.add(e.key); else touches.delete(e.key); };
  racine.addEventListener("pointerdown", appui); racine.addEventListener("pointermove", glisse);
  addEventListener("pointerup", lâche); addEventListener("keydown", clavier); addEventListener("keyup", clavier);
  function terminer() {
    cancelAnimationFrame(image_); arrêterMusique();
    racine.removeEventListener("pointerdown", appui); racine.removeEventListener("pointermove", glisse);
    removeEventListener("pointerup", lâche); removeEventListener("keydown", clavier); removeEventListener("keyup", clavier);
    racine.hidden = true;
    fin(é.choisi);
  }
  (function boucle(maintenant) {
    image_ = requestAnimationFrame(boucle);
    const dt = Math.min(0.05, (maintenant - avant) / 1000 || 0); avant = maintenant;
    avancer(dt); dessiner();
  })(avant);
}
