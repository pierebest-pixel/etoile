// Sous notre étoile, installée seule : garde tout le jeu sur le téléphone, et reçoit le mot de la semaine.
// Fichier fabriqué par faire_sw.js : ne pas le modifier à la main.
const CACHE = "etoile-0.41";
const FICHIERS = ["./","anniversaire.jpg","arme.glb","billets/1.webp","billets/2.webp","billets/3.webp","billets/4.webp","billets/5.webp","billets/6.webp","billets/pellicule.webp","billets/scellee.webp","cadeaux.js","cadeaux/coffret_1.bin","cadeaux/coffret_1.webp","cadeaux/coffret_2.bin","cadeaux/coffret_2.webp","cadeaux/coffret_3.bin","cadeaux/coffret_3.webp","cadeaux/coffret_4.bin","cadeaux/coffret_4.webp","cadeaux/piedestal.bin","cadeaux/piedestal.webp","cadre2.webp","cadre2_relief.png","ciel.js","ciel/aiguille.bin","ciel/aiguille.webp","ciel/ballon.bin","ciel/ballon.webp","ciel/croissant.bin","ciel/croissant.webp","ciel/etoile.bin","ciel/etoile.webp","ciel/flocon.bin","ciel/flocon.webp","ciel/grande_lune.webp","ciel/horloge.bin","ciel/horloge.webp","ciel/lampion.bin","ciel/lampion.webp","ciel/lune.bin","ciel/lune.webp","ciel/nuage_a.bin","ciel/nuage_a.webp","ciel/nuage_b.bin","ciel/nuage_b.webp","ciel/vol_1.webp","ciel/vol_2.webp","ciel/vol_3.webp","ciel/vol_4.webp","combat.js","course.js","course/arbre_0.webp","course/arbre_1.webp","course/arbre_fete.webp","course/bonhomme.bin","course/bonhomme.webp","course/cadeau_bleu.webp","course/cadeau_rouge.bin","course/cadeau_rouge.webp","course/cadeau_vert.webp","course/canne.bin","course/canne.webp","course/chalet.bin","course/chalet.webp","course/corps.webp","course/lanterne.bin","course/lanterne.webp","course/oreilleL.webp","course/oreilleR.webp","course/place.bin","course/place.webp","course/poils_Corps.bin","course/poils_OreilleL.bin","course/poils_OreilleR.bin","course/pont.bin","course/pont.webp","course/renne.glb","course/souche.bin","course/souche.webp","course/tableau_vide.jpg","course/traineau.bin","course/traineau.webp","course/vive_le_vent.mp3","cri.jpg","cri2.jpg","cri3.jpg","decor.js","decor/altar.glb","decor/arch.glb","decor/arche.glb","decor/banniere.glb","decor/berg1.glb","decor/berg2.glb","decor/boat.glb","decor/cairn.glb","decor/crete.glb","decor/cristaux.glb","decor/eclats_a.glb","decor/eclats_b.glb","decor/falaise.glb","decor/feu.glb","decor/hoard.glb","decor/memorial.glb","decor/pavilion.glb","decor/phare.glb","decor/pic.glb","decor/pointes.glb","decor/prow.glb","decor/sapin.glb","decor/shelter.glb","decor/ship.glb","decor/sledge.glb","decor/sol.glb","decor/sol_cendre.jpg","decor/sol_glace.jpg","decor/sol_glace_n.jpg","decor/sol_lac.jpg","decor/sol_neige.jpg","decor/sol_relief.jpg","decor/sol_relief_n.jpg","decor/tent.glb","elle.glb","forge.js","forge/arene.bin","forge/blesse.mp3","forge/boss.glb","forge/boum.mp3","forge/chute.mp3","forge/cloche.mp3","forge/coeur.mp3","forge/dechire.mp3","forge/draco/draco_decoder.wasm","forge/draco/draco_wasm_wrapper.js","forge/engrenage.mp3","forge/gestes_elle.glb","forge/gestes_lui.glb","forge/impact.mp3","forge/lance.mp3","forge/ouvert.mp3","forge/phase1.mp3","forge/phase2.mp3","forge/phase3.mp3","forge/rugit.mp3","forge/tension.mp3","forge/victoire.mp3","game.js","grinch.js","grinch/cadre3.webp","grinch/cadre3_relief.png","grinch/salle3.bin","grinch/suie3.webp","grinch/tableau3.jpg","grinch/tapis3.webp","icon.png","icone-180.png","icone-192.png","icone-512.png","index.html","lib/loaders/DRACOLoader.js","lib/loaders/GLTFLoader.js","lib/three.core.js","lib/three.module.js","lib/utils/BufferGeometryUtils.js","lib/utils/SkeletonUtils.js","lui.glb","lumieres.js","lumieres.mp3","lutin.js","lutin/boite_diable.glb","lutin/boite_plongeon.glb","lutin/bottes.glb","lutin/cadeaux.glb","lutin/cadre4.webp","lutin/cadre4_relief.png","lutin/canne.glb","lutin/farceur.glb","lutin/halo.webp","lutin/lampion.glb","lutin/lampion2.glb","lutin/lustre.glb","lutin/mur0.webp","lutin/mur1.webp","lutin/portique.glb","lutin/poteau.glb","lutin/rubans.glb","lutin/sapin.glb","lutin/tableau4a.jpg","lutin/tableau4b.jpg","lutin/tableau4c.jpg","lutin/tableau4d.jpg","lutin/tableau4e.jpg","lutin/tapis4.webp","lutin/tour_cadeaux.glb","lutin/volutes.glb","manifest.webmanifest","mauvais-jour.jpg","noel.js","pelage.js","pere_pixel.png","prise.js","saint-valentin.jpg","salle.js","saut.js","sceau.png","tableau.jpg","tableau2.jpg","textes.js","toit.js","toit/chiffres.webp","toit/dalle.glb","toit/dalle.mp3","toit/dos.jpg","toit/duel.mp3","toit/encre.mp3","toit/faitage.glb","toit/gong.mp3","toit/grelot.mp3","toit/lampadaire.glb","toit/pimprelin.glb","toit/pinceau.mp3","toit/rouleau.glb","toit/tache.webp","toit/tambour.glb","toit/terrasse.glb","toit/tir.mp3","toit/toiture.glb","toit/vent.mp3","toit/ville.jpg"];
const FILMS = ["anniversaire.mp4","deux-lumieres.mp4","mauvais-jour.mp4","saint-valentin.mp4"];

// Les films ne sont pas pris ici : c'est le jeu qui les garde à part (« films-etoile »), pour qu'une mise à jour reste légère.
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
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
