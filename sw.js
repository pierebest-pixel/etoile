// Sous notre étoile, installée seule : garde tout le jeu sur le téléphone, et reçoit le mot de la semaine.
// Fichier fabriqué par faire_sw.js : ne pas le modifier à la main.
const CACHE = "etoile-0.24";
const FICHIERS = ["./","arme.glb","cadre2.webp","cadre2_relief.png","combat.js","cri.jpg","cri2.jpg","cri3.jpg","decor.js","decor/altar.glb","decor/arch.glb","decor/arche.glb","decor/banniere.glb","decor/berg1.glb","decor/berg2.glb","decor/boat.glb","decor/cairn.glb","decor/crete.glb","decor/cristaux.glb","decor/eclats_a.glb","decor/eclats_b.glb","decor/falaise.glb","decor/feu.glb","decor/hoard.glb","decor/memorial.glb","decor/pavilion.glb","decor/phare.glb","decor/pic.glb","decor/pointes.glb","decor/prow.glb","decor/sapin.glb","decor/shelter.glb","decor/ship.glb","decor/sledge.glb","decor/sol.glb","decor/sol_cendre.jpg","decor/sol_glace.jpg","decor/sol_glace_n.jpg","decor/sol_lac.jpg","decor/sol_neige.jpg","decor/sol_relief.jpg","decor/sol_relief_n.jpg","decor/tent.glb","elle.glb","game.js","icon.png","icone-180.png","icone-192.png","icone-512.png","index.html","lib/loaders/GLTFLoader.js","lib/three.core.js","lib/three.module.js","lib/utils/BufferGeometryUtils.js","lib/utils/SkeletonUtils.js","lui.glb","manifest.webmanifest","noel.js","pere_pixel.png","saint-valentin.jpg","salle.js","sceau.png","tableau.jpg","tableau2.jpg","textes.js"];
const FILMS = ["saint-valentin.mp4"];

// Le jeu d'abord, en bloc ; puis les films, un par un : si l'un ne passe pas, le jeu marche quand même et le film se lira par le réseau.
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS).then(() => Promise.all(FILMS.map((f) => c.add(f).catch(() => {}))))).then(() => self.skipWaiting()));
});
// Un film gardé sur le téléphone : l'iPhone le demande par morceaux (« bytes=début-fin »), on lui sert exactement le morceau demandé.
async function film(requête) {
  const gardé = await caches.match(requête.url, { ignoreSearch: true });
  if (!gardé) return fetch(requête);
  const tout = await gardé.blob(), m = /bytes=(\d*)-(\d*)/.exec(requête.headers.get("range") || "");
  const type = { "Content-Type": "video/mp4", "Accept-Ranges": "bytes" };
  if (!m || (!m[1] && !m[2])) return new Response(tout, { headers: { ...type, "Content-Length": tout.size } });
  const début = m[1] ? +m[1] : Math.max(0, tout.size - +m[2]), fin = m[1] && m[2] ? Math.min(+m[2], tout.size - 1) : tout.size - 1;
  if (début > fin) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + tout.size } });
  return new Response(tout.slice(début, fin + 1), { status: 206, headers: { ...type, "Content-Range": "bytes " + début + "-" + fin + "/" + tout.size, "Content-Length": fin - début + 1 } });
}
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((clés) => Promise.all(clés.filter((k) => k.startsWith("etoile-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Le jeu d'abord depuis le téléphone (les adresses d'essai, avec ?…, retombent sur le même fichier), sinon le réseau.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  if (new URL(e.request.url).pathname.endsWith(".mp4")) return e.respondWith(film(e.request));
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
