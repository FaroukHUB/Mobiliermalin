# Demande à l'atelier qui a produit la visite immersive

Message prêt à copier-coller. Il décrit où en est l'intégration et ce
qui manque pour finir. Tout ce qui est affirmé ci-dessous a été
vérifié dans le fichier livré, pas supposé.

---

Bonjour,

La visite immersive est intégrée au site Mobilier Malin et fonctionne.
Voici l'état exact, puis ce qu'il me manque.

## Ce qui est en place

- Les **2 863 images** des 59 segments sont converties en AVIF (82 Mo
  contre 155 Mo en JPEG) et servies depuis `/villa/seq/<segment>/NNN.avif`.
- Le lecteur `index.html` que vous avez livré tourne tel quel sur
  `/villa`. Je ne l'ai pas réécrit : son moteur de défilement est
  calé à l'image près.
- Trois retouches seulement : le chemin des images, les photos de la
  fiche latérale qui pointent maintenant sur notre propre médiathèque
  au lieu de la boutique Shopify de Trust, et le bouton « Je le veux »
  qui ouvre désormais la vraie fiche produit du site.
- Les **19 arrêts produit** sont reliés aux 19 fiches par leur clé :
  `lisa, ibiza, seville, lana, lisbonne, montana, karon, clara, bella,
  monica, optima` pour les salons, `coco, tokyo, ratuna, cloute, jade,
  maya, nuage, luny` pour les suites.

## Ce qui manque : la voix de Léa et les sous-titres

La note de remise annonçait **22 clips audio et des sous-titres**. Ils
ne sont jamais arrivés, et le lecteur livré n'en contient aucune
trace : pas une balise `<audio>`, pas un chemin de fichier, aucune
fonction de lecture. La visite est donc muette.

Il me faudrait :

1. **Les 22 fichiers audio**, en MP3 ou AAC, avec un volume homogène
   d'un clip à l'autre.
2. **La correspondance clip → segment.** Je compte 19 arrêts produit,
   plus l'entrée (`00_entree`) et l'escalier (`35_escalier`), soit 21.
   Le 22e correspond-il à la fin de visite ? Merci de me donner la
   liste sous la forme `nom-du-fichier → clé` (par exemple
   `lea-lisa.mp3 → lisa`), je ne veux pas deviner.
3. **Les sous-titres**, de préférence en WebVTT, un fichier par clip,
   avec les temps. Si vous n'avez que le texte brut, envoyez-le quand
   même, je calerai les temps.
4. **Le déclenchement voulu** : le son doit-il démarrer quand le
   visiteur s'arrête dans la pièce, ou dès qu'il y entre ? Que se
   passe-t-il s'il repart avant la fin ? Et au retour dans une pièce
   déjà visitée ?

## Trois questions qui changent la suite

- **Avez-vous déjà une version du lecteur avec la logique audio ?**
  Si oui, envoyez-la plutôt que les fichiers seuls : je repartirai de
  la vôtre au lieu d'écrire la mienne, et on évite deux versions qui
  divergent.
- **Les voix citent-elles des prix ou des dimensions ?** C'est
  important : les prix viennent de notre catalogue et changent. Un
  prix dit à l'oral devient faux sans prévenir, et personne ne s'en
  rend compte. Si c'est le cas, je préfère le savoir pour vous
  demander une version sans chiffres.
- **Existe-t-il un jeu d'images en portrait ?** Aujourd'hui le lecteur
  affiche « Tournez votre téléphone » sur mobile. Ça se défend, mais
  si un rendu vertical existe, je l'intègre.

Merci,

---

## Pour mémoire, côté technique

- Table des segments : `SEG=[[dossier, nb_images, type, clé, hx, hy, …]]`
  dans `public/villa/index.html`. Types : `entree`, `tr` (transition),
  `salon`, `suite`, `escalier`.
- Les fichiers audio iront dans `public/villa/audio/`, les sous-titres
  dans `public/villa/vtt/`.
- Poids actuel de la visite : 82 Mo d'images, servies depuis le dépôt.
  Si l'audio dépasse quelques dizaines de Mo, il faudra reparler de
  l'hébergement.
