// Sous notre étoile, installée seule : garde tout le jeu sur le téléphone, et reçoit le mot de la semaine.
// Fichier fabriqué par faire_sw.js : ne pas le modifier à la main.
const CACHE = "etoile-0.23";
const FICHIERS = ["./","arme.glb","cadre2.webp","cadre2_relief.png","combat.js","cri.jpg","cri2.jpg","cri3.jpg","decor.js","decor/altar.glb","decor/arch.glb","decor/arche.glb","decor/banniere.glb","decor/berg1.glb","decor/berg2.glb","decor/boat.glb","decor/cairn.glb","decor/crete.glb","decor/cristaux.glb","decor/eclats_a.glb","decor/eclats_b.glb","decor/falaise.glb","decor/feu.glb","decor/hoard.glb","decor/memorial.glb","decor/pavilion.glb","decor/phare.glb","decor/pic.glb","decor/pointes.glb","decor/prow.glb","decor/sapin.glb","decor/shelter.glb","decor/ship.glb","decor/sledge.glb","decor/sol.glb","decor/sol_cendre.jpg","decor/sol_glace.jpg","decor/sol_glace_n.jpg","decor/sol_lac.jpg","decor/sol_neige.jpg","decor/sol_relief.jpg","decor/sol_relief_n.jpg","decor/tent.glb","elle.glb","game.js","icon.png","icone-180.png","icone-192.png","icone-512.png","index.html","lib/loaders/GLTFLoader.js","lib/three.core.js","lib/three.module.js","lib/utils/BufferGeometryUtils.js","lib/utils/SkeletonUtils.js","lui.glb","manifest.webmanifest","noel.js","pere_pixel.png","salle.js","sceau.png","tableau.jpg","tableau2.jpg","textes.js"];

self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((clés) => Promise.all(clés.filter((k) => k.startsWith("etoile-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Le jeu d'abord depuis le téléphone (les adresses d'essai, avec ?…, retombent sur le même fichier), sinon le réseau.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
// Le mot de la semaine, envoyé chaque lundi.
self.addEventListener("push", (e) => {
  const d = e.data ? e.data.json() : {};
  e.waitUntil(self.registration.showNotification(d.titre || "La boîte à mots", { body: d.texte || "", icon: "icone-192.png", badge: "icone-192.png", tag: "mot" }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((l) => (l[0] ? l[0].focus() : self.clients.openWindow("./index.html"))));
});
