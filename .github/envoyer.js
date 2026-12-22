// Envoie le mot de la semaine aux téléphones inscrits. Lancé chaque lundi matin par .github/workflows/mot.yml.
// La clé privée d'envoi vient du secret VAPID_PRIVEE du dépôt ; la publique est la même que dans game.js.
const webpush = require("web-push"), fs = require("fs"), path = require("path");
const PUBLIQUE = "BBslOQz5WBPfmP0gpdjAlFtnnjzfBHFWi_O9TeUvNSvJqTirvLc66_pSs8Gxpa-ZtM-duHz3hS87lDqAgt9fpUE";
const ABONNÉS = "https://von-en-ligne-default-rtdb.europe-west1.firebasedatabase.app/etoile/abonnes.json";
const essai = process.env.ESSAI === "true";

global.window = {};
require(path.join(__dirname, "..", "textes.js"));
const mots = window.TEXTES.mots;
// la même règle que dans le jeu : semaine 0 du 1er au 3 janvier 2027, puis une de plus chaque lundi
const [an, mois, jour] = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" }).split("-").map(Number);
const rang = Math.floor((Math.round((Date.UTC(2027, mois - 1, jour) - Date.UTC(2027, 0, 1)) / 864e5) + 4) / 7);

(async () => {
  if (!essai && an !== 2027) return console.log("Hors 2027 : rien à envoyer.");
  if (!process.env.VAPID_PRIVEE) throw new Error("Le secret VAPID_PRIVEE manque dans les réglages du dépôt.");
  webpush.setVapidDetails("https://pierebest-pixel.github.io/etoile/", PUBLIQUE, process.env.VAPID_PRIVEE.trim());
  const inscrits = Object.values((await (await fetch(ABONNÉS)).json()) || {}).filter((a) => a && a.endpoint).sort((a, b) => (b.quand || 0) - (a.quand || 0)).slice(0, 30);
  const message = JSON.stringify(essai ? { titre: "La boîte à mots", texte: "Essai : les notifications fonctionnent. " + mots[0] } : { titre: "La boîte à mots", texte: mots[rang % mots.length] });
  console.log(essai ? "Essai" : "Semaine " + rang, "—", inscrits.length, "téléphone(s) inscrit(s)");
  let envoyés = 0;
  for (const a of inscrits) {
    try { await webpush.sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, message, { TTL: 3 * 86400, urgency: "high" }); envoyés++; }
    catch (e) { console.log("Refusé par", new URL(a.endpoint).host, ":", e.statusCode || e.message); }   // 404 ou 410 : ce téléphone s'est désinscrit
  }
  console.log(envoyés, "envoi(s) accepté(s)");
  if (inscrits.length && !envoyés) process.exit(1);
})();
