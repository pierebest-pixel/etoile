// Tous les textes du jeu. Ce sont des brouillons : remplace-les par tes mots à toi.
window.TEXTES = {
  // Ce que dit le narrateur (toi) au début, puis quand elle revient te parler.
  intro: [
    "Te voilà enfin. Je t'attendais.",
    "Bienvenue dans notre clairière. Cette nuit, tout ce qu'il y a ici est pour toi.",
    "Tu vois ces grottes ? Chacune cache un cadeau. Certaines mènent chez moi, là où quelque chose t'attend pour de vrai.",
    "Va où tu veux, dans l'ordre que tu veux. Rien n'est fermé.",
    "Et si tu te perds, reviens me voir. Je ne bouge pas d'ici.",
  ],
  parler: [
    "Chaque grotte que tu visites allume une étoile au-dessus d'elle.",
    "Prends ton temps. Je suis là.",
  ],

  // Les 8 grottes. « type » : piece, musee, tickets, bocal ou video.
  grottes: [
    { nom: "La salle blanche", type: "salle" },
    { nom: "Deuxième cadeau", type: "salle2" },
    { nom: "Troisième cadeau", type: "salle3" },
    { nom: "Quatrième cadeau", type: "salle4" },
    { nom: "Le musée de nous deux", type: "musee", texte: "Nos photos arrivent bientôt." },
    { nom: "Les tickets à gratter", type: "tickets" },
    { nom: "La boîte à mots", type: "bocal" },
    { nom: "Deux lumières", type: "video", texte: "" },
  ],

  // La salle blanche : trois devinettes donnent trois mots, qui lui rappellent sa phrase. Elle va ensuite la redire au tableau.
  salle: {
    accueil: [
      "Tu as vu comme c'est blanc, ici ? Il n'y a que lui, au fond. Et moi.",
      "Il garde quelque chose pour toi. Mais il n'ouvre qu'à un mot de passe.",
      "Ce mot de passe, tu le connais déjà. Je vais juste t'aider à t'en souvenir : trois devinettes, trois mots.",
    ],
    devinettes: [
      { question: "Je pleus sur toi sans un nuage, je te réchauffe sans être un feu, et quand tu me quittes tu es toute neuve. Qui suis-je ?",
        choix: ["La pluie", "La douche", "La mer", "Le soleil"], bon: 1, mot: "douche" },
      { question: "On me marche dessus sans me faire de mal. Je bois ce qui tombe de toi, et pourtant je n'ai jamais soif. Qui suis-je ?",
        choix: ["La serviette", "L'éponge", "Le tapis", "Le sol"], bon: 2, mot: "tapis" },
      { question: "J'ai porté cent ans de feuilles, puis on m'a tout pris. Il me reste mes cercles pour compter mes années. Qui suis-je ?",
        choix: ["L'horloge", "Le livre", "La bague", "La souche"], bon: 3, mot: "souche" },
    ],
    bravo: "Oui. Garde ce mot : « {mot} ».",
    raté: "Non. Écoute encore.",
    après: [
      "Douche. Tapis. Souche.",
      "Ça ne te rappelle rien ? C'est ta phrase. Celle que tu me répètes tout le temps.",
      "Va la lui dire, au fond. Lui, il n'écoute que ça.",
    ],
    rappel: ["Tu as tes trois mots. Va lui dire ta phrase, au fond."],
    tableauFermé: ["Il te regarde. Il attend quelque chose.", "Viens me voir d'abord : je crois savoir ce qu'il veut entendre."],
    consigne: "Touche les morceaux dans l'ordre pour redire ta phrase.",
    // la phrase, en morceaux, dans le bon ordre
    phrase: ["Ordure", "de neuille", "d'hiver,", "quand t'as fini", "ta douche,", "le tapis,", "pose-le", "sur", "la souche."],
    // après la victoire : n est le numéro du cadeau qu'elle a choisi
    victoire: (n) => ["Tu l'as vaincu.", "Tu as choisi le cadeau n° " + n + ".", "Montre-moi cet écran : il est à toi."],
  },

  // La salle de Noël : lui à côté du tableau du renne.
  salle2: {
    accueil: [
      "Oui, encore une salle blanche. Mais cette fois j'ai décoré.",
      "Lui, c'est le renne. Ne te fie pas à sa bonne tête : c'est lui qui garde tes cadeaux.",
      "Je te propose un défi : attrape-le deux fois, et tu choisiras parmi les trois qui restent.",
    ],
    attente: "Attends… il a bougé, non ?",
    panne: "Le renne fait sa timide. Vérifie ta connexion et reparle-moi.",
    suite: ["Tu l'avais ! Il t'a glissé entre les doigts.", "Il s'est sauvé dans le ciel. Reparle-moi quand tu as du réseau, et va le chercher."],
    reprise: "Il s'est sauvé dans le ciel. Tu vas le chercher ?",
    encore: "Tu l'as attrapé deux fois. Tu veux lui courir après encore un peu ?",
    gagné: ["Deux fois ! Jusque sur la lune, en plus.", "Un défi est un défi."],
    choix: ["Voilà les trois qui restent.", "Approche-toi de celui qui t'appelle, et choisis-le. Prends ton temps : il n'y a pas de mauvais choix."],
    sûre: "Le cadeau n° {n}. C'est lui que tu veux ?",
    offert: (n) => ["Le cadeau n° " + n + ". Je le savais.", "Il reste fermé ici : le vrai, c'est moi qui te le donne.", "Montre-moi cet écran : il est à toi."],
    premier: ["Mais avant, il y a celui du Père Noël : tu ne l'as pas encore choisi.", "Va le gagner dans la première grotte. Les trois autres t'attendront ici."],
    réseau: ["Les cadeaux sont coincés dans la cheminée. Vérifie ta connexion et reparle-moi."],
    tableau: ["Il te regarde avec son air innocent.", "Tu jurerais qu'il vient de cligner de l'œil."],
  },

  // La quatrième grotte : la salle du lutin farceur.
  salle4: {
    accueil: [
      "Ne te fie à rien, ici. Le sapin pousse à l'envers, et la neige remonte.",
      "C'est l'œuvre de Pimprelin le Lutin. Il a caché ton dernier cadeau quelque part dans ce décor.",
      "Il ne le rendra que si tu le bats à son jeu : le carré magique. Un farceur, mais il a promis.",
    ],
    défi: "Il t'attend derrière la toile. Vas-y. Moi, pendant ce temps, je fouille.",
    défiChoix: ["J'y vais", "Pas encore"],
    règles: [
      "Bienvenue sur mon toit ! Neuf dalles, neuf chiffres, de un à neuf. Chacun ne sert qu'une fois.",
      "Chaque ligne, chaque colonne et chaque diagonale doit faire quinze.",
      "Moi, je remplis mon carré en une minute. Finis le tien avant, et on parlera de ton cadeau.",
    ],
    encore: (n) => ["Encore toi ? Cette fois, je prends " + n + " minutes. Ne me déçois pas."],
    perdu: (n) => "Perdu ! Allez, je suis bon prince : la prochaine fois, je prendrai " + n + " minutes.",
    perduChoix: ["On recommence", "Souffler un peu"],
    revenue: ["Je cherche encore. Il est malin, mais je suis têtu.", "Repars quand tu veux. Il compte moins vite à chaque fois, je l'ai entendu râler."],
    gagné: ["Plus un bruit. Même la neige a l'air soulagée.", "Il avait promis de le rendre. Je n'y ai jamais cru, alors j'ai cherché."],
    premier: ["Ton dernier cadeau est en sécurité avec moi.", "Va d'abord choisir ceux des trois premières grottes, et reviens me voir."],
    choix: ["Le voilà. Le dernier des quatre.", "Approche-toi. Celui-là, personne ne le cachera plus."],
    offert: (n) => ["Le cadeau n° " + n + ". Le dernier, et le mieux caché.", "Il reste fermé ici : le vrai, c'est moi qui te le donne.", "Montre-moi cet écran : il est à toi."],
    réseau: ["Le cadeau n'arrive pas. Vérifie ta connexion et reparle-moi."],
    attente: "L'encre s'écarte. Attends un peu…",
    tableau: ["De près, on dirait que l'encre bouge encore.", "Attends… Pimprelin vient de te faire un clin d'œil."],
    tableauVide: ["Le toit est vide. Il ne reste qu'une tache d'encre, et la lune."],
    panne: ["La porte est coincée, encore une farce. Vérifie le réseau et réessaie."],
    panneToit: ["La toile ne veut pas s'ouvrir. Vérifie ta connexion et reparle-moi."],
  },

  // La troisième grotte : la forge du Grinch mécanique. Le combat viendra après le dialogue.
  salle3: {
    accueil: [
      "N'avance pas trop vite. Regarde le socle : il est vide.",
      "Ton cadeau était là. Il l'a pris cette nuit.",
    ],
    retour: ["Tu tiens encore debout. Alors écoute-moi bien, cette fois."],
    coupé: "Lui, c'est le Grinch mécanique. Il vole les Noëls des autres pour nourrir sa —",      // il n'a pas le temps de finir
    perdu: "Il t'a eue. Mais il a vacillé, je l'ai vu.",
    perduChoix: ["Reprendre ici", "Tout recommencer"],      // « reprendre » : une seule fois, à la phase où elle est tombée
    encorePerdu: "Il fatigue, lui aussi. Relève-toi.",
    encoreChoix: ["Recommencer", "Souffler un peu"],
    gagné: ["Tu l'as éteint. Tout seul, avec son horloge.", "Il est minuit passé, et les cadeaux sont à nouveau à nous."],
    premier: ["Il en a gardé deux pour toi, mais chaque chose en son temps.", "Va d'abord chercher ceux des deux premières grottes, et reviens me voir."],
    choix: ["Voilà les deux qu'il te cachait.", "Approche-toi de celui que tu veux. L'autre t'attendra, un peu plus loin."],
    offert: (n) => ["Le cadeau n° " + n + ". Tu t'es battue pour lui, au sens propre.", "Il reste fermé ici : le vrai, c'est moi qui te le donne.", "Montre-moi cet écran : il est à toi."],
    revanche: "Il s'est rallumé, dans son cadre. Tu veux ta revanche ?",
    revancheChoix: ["Revanche", "Plus tard"],
    réseau: ["Les cadeaux n'arrivent pas. Vérifie ta connexion et reparle-moi."],
    tableau: ["Il ne cligne pas des yeux. Il rougeoie.", "Dans sa main, ton cadeau. Il sait que tu l'as vu."],
    panne: ["La porte de la forge est coincée. Vérifie ta connexion et réessaie."],
  },

  // « Bon pour » est gravé sur le billet, chaque phrase en est la suite (sauf le 3e, où est gravé « Ce billet dit »).
  // « ouvre » : la date à partir de laquelle il peut être gratté (année-mois-jour) ; avant, il est scellé.
  tickets: [
    { ouvre: "2027-02-14", texte: "un dîner où tu choisis tout, même mon plat." },
    { ouvre: "2027-04-19", texte: "un week-end surprise, rien que nous deux." },
    "tu me dois un restaurant.",
    "un dîner aux chandelles, avec plats au choix que je prépare.",
    "un joker : tu as raison, et je le dis à voix haute (valable en dispute, promis).",
    "une soirée film de ton choix. Je ne critique pas.",
  ],

  // Un mot par semaine en 2027 : 53 mots, dans l'ordre. Chaque semaine commence le lundi (la première, le vendredi 1er janvier).
  mots: [
    "Bonne année mon cœur. Trois cent soixante-cinq matins, et un mot de moi pour chacun ❤️.",   // à partir du 1 janvier
    "Tu n'as rien à prouver aujourd'hui. Be you, parce que tu es la meilleure, je t'aime.",   // à partir du 4 janvier
    "Ton rire est mon son préféré 😘😘.",   // à partir du 11 janvier
    "Ce que tu redoutes ce matin sera derrière toi ce soir, sinon envoie-moi un message, je suis là ❤️.",   // à partir du 18 janvier
    "Un mois de mots. Il en reste onze, et je n'ai pas fini de te dire du bien de toi.",   // à partir du 25 janvier
    "Avec toi, même les jours ordinaires me plaisent.",   // à partir du 1 février
    "Bonne Saint-Valentin. Une lettre t'attend pour aujourd'hui, à côté de cette boîte. Ouvre, j'ai pris du temps à l'écrire.",   // à partir du 8 février
    "Tu as le droit d'être fière de toi sans attendre que je te le dise. Mais là je te le dis : je suis fier de toi.",   // à partir du 15 février
    "Quelqu'un pense à toi en ce moment précis. C'est moi ! Tu pensais à qui ? 😠😠",   // à partir du 22 février
    "Tu fais mieux que tu ne le penses, à chaque fois (tes sites sont trop beaux par exemple, et ton portfolio !!).",   // à partir du 1 mars
    "Coucou",   // à partir du 8 mars
    "J'aime comment tu me regardes quand tu crois que je ne te vois pas 😘.",   // à partir du 15 mars
    "Merci de me rendre heureux",   // à partir du 22 mars
    "I love you",   // à partir du 29 mars
    "T'es la première personne à qui j'ai envie de tout raconter, et à qui je raconte tout sur tout en fait mdr.",   // à partir du 5 avril
    "Le courage, ce n'est pas de ne pas avoir peur. C'est d'y aller quand même, et tu le fais tout le temps (celle-là c'est Claude j'avoue, donc j'ajoute ma patte : neuille d'hiver va).",   // à partir du 12 avril
    "Tu es la plus belle my love.",   // à partir du 19 avril
    "Neuille",   // à partir du 26 avril
    "NEUILLE (en majuscule)",   // à partir du 3 mai
    "Je t'aime plus que Claude",   // à partir du 10 mai
    "Fais-toi confiance : t'as souvent raison avec moi, sauf quand on se dispute.",   // à partir du 17 mai
    "Je suis fier de toi.",   // à partir du 24 mai
    "Merci d'être aussi attentionnée, bonne journée !!",   // à partir du 31 mai
    "Tu me rends meilleur, alors passe une bonne journée en sachant à quel point t'es la goat.",   // à partir du 7 juin
    "Respire. Tu as le temps (Claude v2, je crois qu'il te taille là).",   // à partir du 14 juin
    "Je referais tout pareil, même le mail.",   // à partir du 21 juin
    "Ordure (je rigole, bonne journée, je t'aime)",   // à partir du 28 juin
    "Ton sourire me règle une journée entière.",   // à partir du 5 juillet
    "Demande ce que tu veux aujourd'hui. Tu le mérites, et le pire que je puisse te répondre, c'est non.",   // à partir du 12 juillet
    "Tu es ma personne préférée.",   // à partir du 19 juillet
    "Tu es plus forte que ce que cette journée te réserve.",   // à partir du 26 juillet
    "Nouveau mois. Baka.",   // à partir du 2 août
    "Bakayaro",   // à partir du 9 août
    "Regarde Cyberpunk",   // à partir du 16 août
    "Je pense à toi plus souvent que tu ne l'imagines (tout le temps mdr).",   // à partir du 23 août
    "Tu as le droit de dire non aujourd'hui. Et de pas t'excuser (sauf si tu me le dis à moi, t'as pas le droit).",   // à partir du 30 août
    "uoy evol i",   // à partir du 6 septembre
    "Ce que tu fais compte, même quand personne ne le remarque. (Claude v3 ma puce, eh oui, j'ai pas non plus 365 idées 😩)",   // à partir du 13 septembre
    "J'aime ta voix.",   // à partir du 20 septembre
    "Si la journée est longue, pense que je t'attends au bout.",   // à partir du 27 septembre
    "T'es trop intelligente.",   // à partir du 4 octobre
    "You are the one, for me, for me, for me, formidableuhhhh",   // à partir du 11 octobre
    "Tu me donnes envie d'être quelqu'un de mieux.",   // à partir du 18 octobre
    "Un petit pas compte autant qu'un grand, tant qu'il va dans la bonne direction (la mienne).",   // à partir du 25 octobre
    "Avance à ton rythme. Personne ne chronomètre (sauf moi bahahaha).",   // à partir du 1 novembre
    "J'ai plus de sous à cause de toi 😢😢",   // à partir du 8 novembre
    "Tu as un goût très sûr. La preuve, tu m'as choisi.",   // à partir du 15 novembre
    "Les jours où tu doutes, emprunte ma confiance en toi. J'en ai trop.",   // à partir du 22 novembre
    "Décembre. Le mois des lumières : tu en fais partie.",   // à partir du 29 novembre
    "Je te choisirais dans toutes les vies, et dans celle-ci je l'ai fait.",   // à partir du 6 décembre
    "Je repense à l'an dernier, à ce jeu, à toi devant le tableau. Peureuse de bakayaro.",   // à partir du 13 décembre
    "Joyeux Noël. Il y a un an, je t'offrais cette boîte. Tu l'as ouverte chaque semaine : merci ❤️",   // à partir du 20 décembre
    "Hâte de la nouvelle année ensemble. J'ai adoré t'aimer cette année, merci ❤️",   // à partir du 27 décembre
  ],

  // Elle peut les ouvrir quand elle veut : le titre n'est qu'une invitation.
  boîte: {
    avant: "La boîte est encore fermée. Elle s'ouvrira le 1er janvier 2027 : un mot par semaine, toute l'année.",
    invite: "Un mot t'attend cette semaine. Un seul.",
    demain: "Reviens lundi : il y en aura un autre.",
    après: "L'année est passée. Tes mots sont tous là, en dessous.",
  },
  // Le menu (le bouton en haut à droite).
  menu: {
    jamais: "Aucune sauvegarde à la main pour l'instant.",
    auto: "Le jeu retient déjà tout seul où tu en es. Cette sauvegarde est un point de retour que tu choisis.",
    prévenir: "Me prévenir quand un mot m'attend",
    limite: "L'avis s'affiche à l'ouverture du jeu, chaque semaine où un mot n'a pas encore été tiré.",
    // les vraies notifications du téléphone (appli installée seule)
    téléphone: "Recevoir le mot sur mon téléphone",
    téléphoneOui: "C'est noté : chaque lundi matin, ton mot arrivera dans tes notifications.",
    téléphoneNon: "Les notifications sont refusées pour cette appli. Tu peux les autoriser dans Réglages › Notifications.",
    téléphoneAbsent: "Pour recevoir les mots, ajoute d'abord l'appli à ton écran d'accueil et ouvre-la depuis son icône.",
    téléphoneRaté: "L'inscription n'a pas abouti. Vérifie ta connexion et réessaie.",
  },
  // Le musée de nous deux : le hall aux quatre tableaux.
  musée: {
    accueil: ["Bienvenue dans notre musée.", "Ces tableaux, tu les connais. Mais ici, ce n'est pas eux qu'on vient voir.", "Approche-toi d'une toile. Derrière, il y a nous."],
    // Derrière les toiles, « La rencontre » : ce qu'il dit dans chaque lieu, puis la phrase sous chaque photo.
    rencontre: [["Bezons, entre deux cocktails. C'est là que je t'ai rencontrée.", "Prends ton temps. La suite est derrière le grand cadre."], ["Puis un trajet en métro, et notre premier vrai échange."], ["Le lendemain, tu as pris l'ascenseur. J'ai cru m'être fait des idées.", "Vas-y, monte. Les portes s'ouvrent quand tu t'approches."], ["Et puis, on a fini par rentrer ensemble. Ton Instagram… « pour un dessin ».", "Le grand cadre te ramène au musée, quand tu veux."]],
    // Le nom de chaque image, gravé sous son cadre : bar, métro, ascenseur (deux), rue.
    photos: [["Notre meilleur photomaton"], ["Koswki"], ["Tomodachi voyage 1"], ["Tomodachi voyage 2"], ["Bloody Halloween"]],
    panne: ["Le musée n'est pas encore arrivé jusqu'ici.", "Il lui faut du réseau : réessaie dans un instant."],
  },

  // « Deux lumières » : les phrases de l'intro [début, fin (en secondes), phrase], puis les boutons du film.
  lumières: {
    mots: [[3.4, 6.2, "Deux lumières se cherchaient."], [7.6, 10.4, "Elles se sont croisées, sans se voir."], [12.3, 15.4, "Puis l'une a brillé pour l'autre."]],
    passer: "Passer l'intro", lancer: "Lancer le film", reprendre: "Reprendre", revoir: "Revoir le film", sortir: "Retour à la clairière",
    attente: "Le film arrive…", réseau: "Ce film n'est pas encore gardé sur le téléphone : il lui faut du réseau.",
  },
  // Les lettres. « ouvre » : la date à partir de laquelle elle peut la lire (année-mois-jour). Sans date : quand elle veut.
  // « texte » : un paragraphe par ligne. « signe » : la signature, en bas à droite. « video » : un film à regarder, au-dessus de la lettre.
  enveloppes: [
    { titre: "Pour ton anniversaire", ouvre: "2027-04-19", video: "anniversaire.mp4", texte: [] },
    { titre: "Pour la Saint-Valentin", ouvre: "2027-02-14", video: "saint-valentin.mp4", texte: [] },
    { titre: "Pour un jour où ça ne va pas", video: "mauvais-jour.mp4", texte: [] },
  ],
};
