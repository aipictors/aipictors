import type { GuideLocaleText } from "~/lib/guides/guide-types"

/** 解説記事の fr の版（英語版から scripts/guide-i18n/translate.ts で訳した。手で直してよい） */
export const GUIDE_TEXT_FR: GuideLocaleText = {
  "index": {
    "title": "Guides AI Art : Prompts Anime, Tags Danbooru et Modèles",
    "heading": "Guides pour l'art généré par IA",
    "description": "Guides illustrés gratuits pour créer de l'art IA anime : comment écrire des prompts, utiliser des prompts négatifs, tags Danbooru, choisir un modèle Stable Diffusion et publier sur Aipictors."
  },
  "articles": {
    "features": {
      "title": "Aipictors : Guide complet et tarifs du générateur IA",
      "description": "Découvrez Aipictors : 10 images IA gratuites/jour, studio 3D avec 8000 poses, entraînement LoRA, vidéo IA et communauté. Fonctionnalités et tarifs.",
      "summaryTitle": "Guide Aipictors : Fonctionnalités et tarifs",
      "summaryDescription": "Génération d'images gratuite, studio 3D, entraînement LoRA, vidéo IA, communauté et détails des plans tarifaires.",
      "coverAlt": "Illustration générée par IA d'une femme travaillant à un bureau avec un écran affichant une œuvre, un mannequin de dessin en bois et une tablette graphique",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors est une plateforme permettant de créer des images et des vidéos par IA et de les publier. Le service fonctionne directement dans votre navigateur, sans installation ni PC puissant requis. Ce guide détaille les fonctionnalités disponibles, illustrées par des captures d'écran, et présente les tarifs de chaque plan."
        },
        {
          "type": "image",
          "image": "ft-4koma-a-en",
          "alt": "Une BD en quatre cases de Pictor-chan, la mascotte d’Aipictors : jusqu’à 10 images gratuites par jour, de nombreux modèles et LoRA, le studio 3D avec la Composition par IA et 8 014 poses au choix",
          "caption": "La BD en 4 cases de Pictor-chan, spécial 1 : Créer sur Aipictors (nombre de poses au 1er décembre 2026)"
        },
        {
          "type": "image",
          "image": "ft-4koma-b-en",
          "alt": "Une BD en quatre cases de Pictor-chan : entraîner et partager des LoRA, vidéo IA avec son, plus de 700 000 œuvres et 16 langues avec traduction automatique des commentaires",
          "caption": "La BD en 4 cases de Pictor-chan, spécial 2 : Grandir avec Aipictors"
        },
        {
          "type": "h2",
          "text": "Générateur d'images IA : 10 images gratuites par jour"
        },
        {
          "type": "feature",
          "image": "ft-generation-en",
          "alt": "Le générateur Aipictors : une zone de texte unique pour décrire votre image et cliquer sur Générer",
          "title": "10 images gratuites chaque jour, même sur mobile",
          "badge": "Free",
          "text": "Connectez-vous pour générer jusqu'à 10 images par jour gratuitement. Commencez simplement par décrire l'image en une phrase ; le fonctionnement est identique sur le navigateur de votre smartphone.",
          "to": "/generation",
          "linkLabel": "Ouvrir le générateur"
        },
        {
          "type": "feature",
          "image": "ft-models-en",
          "alt": "Sélection de modèles dans le générateur : modèles d'illustration, semi-réalistes, réalistes et d'arrière-plan avec exemples de styles",
          "title": "De nombreux modèles, ainsi que LoRA et ControlNet",
          "badge": "Free",
          "text": "Choisissez parmi une vaste sélection de modèles, du style anime au photoréalisme, incluant SDXL, Illustrious, Pony, SD1.5 et le récent Z-Image Turbo. Ajoutez un LoRA pour un style ou un personnage, ou utilisez ControlNet pour générer à partir d'une pose ou d'un croquis. La liste des LoRA affiche uniquement ceux compatibles avec le modèle sélectionné pour garantir leur efficacité.",
          "to": "/models",
          "linkLabel": "Parcourir les modèles"
        },
        {
          "type": "h2",
          "text": "Configurer la composition et créer vos propres modèles"
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "Le studio 3D : un mannequin de dessin placé dans une salle de classe avec des outils de déplacement et de rotation",
          "title": "Générer à partir d'une composition 3D",
          "text": "Placez un mannequin de dessin, réglez sa pose et l'angle de caméra, puis transformez cette composition en image. Vous pouvez ajouter des décors et des accessoires pour définir des positions et des angles complexes à décrire par des mots.",
          "to": "/generation/studio",
          "linkLabel": "Ouvrir le studio 3D"
        },
        {
          "type": "list",
          "items": [
            "Composition IA (nouveauté décembre 2026) : décrivez une scène en une phrase, et l'IA place les personnages, leurs poses, les meubles, les accessoires, l'arrière-plan et la caméra pour vous. Tout reste modifiable par la suite. Chaque utilisation coûte 3 coins, avec une limite quotidienne augmentant selon votre plan.",
            "Une bibliothèque de 8 014 poses réparties en 12 catégories, ainsi que 900 clips de mouvement que vous pouvez parcourir image par image pour choisir une pose (au 1er décembre 2026).",
            "724 accessoires et éléments de décor à placer dans votre scène, des bureaux de classe, chaises de bureau et lits aux parapluies, cerisiers, distributeurs automatiques, vélos et animaux (au 1er décembre 2026).",
            "Hip IK, 52 formes de mains, copie et miroir de poses, et un panneau de référence d'image pour reproduire une pose à partir d'une photo."
          ]
        },
        {
          "type": "feature",
          "image": "ft-studio-en",
          "alt": "Le studio 3D avec un mannequin de dessin posé, utilisé pour parcourir la bibliothèque de références de poses",
          "title": "Bibliothèque de poses gratuite",
          "badge": "Free",
          "text": "Parcourez les 8 014 poses par catégorie ou recherchez-les par mots-clés, sans inscription nécessaire. Ouvrez n'importe quelle pose dans le studio 3D pour l'utiliser lors de la génération ou comme référence de dessin.",
          "to": "/generation/poses",
          "linkLabel": "Parcourir les poses"
        },
        {
          "type": "feature",
          "image": "ft-train-en",
          "alt": "La page Entraîner un LoRA : un schéma montrant un LoRA de personnage créé à partir de quelques images",
          "title": "Entraînez votre propre LoRA",
          "badge": "Lite et supérieur",
          "text": "Créez un LoRA à partir d'images de vos propres créations ou d'un personnage original, et utilisez-le immédiatement pour la génération. Les plans incluent 1 à 2 entraînements gratuits par mois ; au-delà, chaque entraînement coûte 450 coins.",
          "to": "/models/train",
          "linkLabel": "À propos de l'entraînement LoRA"
        },
        {
          "type": "feature",
          "image": "ft-upload-en",
          "alt": "La page Téléverser un modèle : les règles de téléchargement et un bouton Ajouter depuis une URL",
          "title": "Téléversez et partagez des LoRA et des checkpoints",
          "text": "Téléversez vos propres modèles ou ceux autorisant la redistribution pour qu'ils soient utilisables par tous dans le générateur Aipictors. Les modèles présents sur Civitai peuvent être importés simplement en collant l'URL de la page. Le modèle de base (SDXL, Illustrious, Pony, SD1.5, Z-Image, etc.) est détecté automatiquement, rendant les LoRA Z-Image prêts à l'emploi avec Z-Image Turbo.",
          "to": "/models/upload",
          "linkLabel": "Téléverser un modèle"
        },
        {
          "type": "h2",
          "text": "Outils pratiques dans le générateur"
        },
        {
          "type": "feature",
          "image": "ft-keywords-en",
          "alt": "La fenêtre Sélectionner à partir de mots-clés avec des ensembles prêts à l'emploi et des catégories comme la coiffure et l'expression",
          "title": "Choisir des mots-clés, générer depuis une image, supprimer les arrière-plans",
          "text": "Plus besoin d'écrire un prompt de zéro : construisez-le en sélectionnant des mots-clés (tags Danbooru) tels que les coiffures et les expressions. Vous pouvez également supprimer l'arrière-plan d'une image générée pour l'utiliser comme détourage.",
          "to": "/generation",
          "linkLabel": "Ouvrir le générateur"
        },
        {
          "type": "list",
          "items": [
            "Image to image (img2img) et redessiner uniquement la partie à corriger : Lite et supérieur",
            "Génération en temps réel qui met à jour l'image au fur et à mesure que vous dessinez",
            "Génération programmée pour des lots à une heure définie, et mode rapide pour réduire l'attente : Standard et supérieur"
          ]
        },
        {
          "type": "h2",
          "text": "Générateur de vidéo IA"
        },
        {
          "type": "feature",
          "image": "ft-video-en",
          "alt": "La page de génération de vidéo IA listant image to video, text to video, 5, 10 et 15 secondes et plus",
          "title": "Vidéos avec son à partir d'une image ou d'un texte",
          "text": "Animez une image générée ou une œuvre publiée, ou créez une vidéo à partir d'un simple texte. Les vidéos durent 5, 10 ou 15 secondes, en 720p ou 1080p, avec du son. Les plans incluent un quota mensuel gratuit.",
          "to": "/video-generation",
          "linkLabel": "Ouvrir la génération vidéo"
        },
        {
          "type": "h2",
          "text": "Publiez vos œuvres et partagez-les"
        },
        {
          "type": "feature",
          "image": "ft-rankings-en",
          "alt": "La page Classements avec les trois meilleures œuvres du jour couronnées",
          "title": "Plus de 700 000 œuvres et une communauté",
          "badge": "Free",
          "text": "Plus de 700 000 œuvres ont été publiées. Utilisez le prompt et les paramètres de n'importe quelle œuvre pour générer la vôtre, et faites connaître vos créations via les Thème du jour, les classements et les événements.",
          "to": "/rankings",
          "linkLabel": "Voir les classements"
        },
        {
          "type": "list",
          "items": [
            "Demandes payantes : commandez des œuvres à vos créateurs préférés",
            "Support coins : soutenez vos créateurs favoris avec des coins",
            "Traduction automatique des commentaires : échangez avec des personnes du monde entier dans votre propre langue",
            "Applications iOS et Android pour parcourir et publier des œuvres"
          ]
        },
        {
          "type": "h2",
          "text": "Tarifs"
        },
        {
          "type": "p",
          "text": "La plupart des fonctionnalités ci-dessus sont gratuites. Un plan payant (Aipictors+) offre plus d'images par génération et par jour, et ajoute l'image to image, l'entraînement LoRA, l'absence de publicités, et plus encore. Vous pouvez annuler à tout moment."
        },
        {
          "type": "plans"
        },
        {
          "type": "links",
          "title": "Lire la suite",
          "items": [
            {
              "label": "Comparer les plans en détail",
              "to": "/plus"
            },
            {
              "label": "De la génération à la publication sur Aipictors",
              "to": "/guides/generate-and-post"
            },
            {
              "label": "Comment écrire des prompts IA pour l'art anime",
              "to": "/guides/prompt-basics"
            }
          ]
        }
      ]
    },
    "prompt-basics": {
      "title": "Comment écrire des prompts IA anime : guide et exemples",
      "description": "Apprenez à rédiger des prompts pour l'IA anime sur Stable Diffusion : ordre des tags, poids (tag:1.2), qualité, prompts négatifs et exemples.",
      "summaryTitle": "Guide des prompts pour l'IA anime",
      "summaryDescription": "Ordre des tags, poids, tags de qualité et exemples pour les modèles anime sur Stable Diffusion.",
      "coverAlt": "Illustration anime générée par IA d'une femme aux longs cheveux bruns sous des cerisiers en fleurs au printemps",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Un prompt est le texte qui indique à un modèle d'image ce qu'il doit dessiner. Avec le même modèle, un prompt différent peut donner un résultat totalement différent. Ce guide couvre les bases de la rédaction de prompts pour les modèles anime Stable Diffusion (SD1.5, SDXL, Illustrious et similaires) afin que vous puissiez obtenir plus rapidement l'image que vous avez en tête."
        },
        {
          "type": "h2",
          "text": "La formule de base : sujet, détails, scène, style"
        },
        {
          "type": "p",
          "text": "Les modèles anime fonctionnent mieux avec des tags anglais courts séparés par des virgules. Pensez dans cet ordre : qui ou quoi vous dessinez (une personne, un animal ou un paysage), à quoi cela ressemble (coiffure, vêtements, expression et pose), la scène (lieu, moment et météo) et l'aspect général (éclairage, couleurs et angle de vue)."
        },
        {
          "type": "code",
          "caption": "Exemple : une fille sous des cerisiers en fleurs",
          "text": "1girl, long hair, brown hair, white blouse, beige cardigan, long skirt, smile, cherry blossoms, spring, outdoors, soft lighting, upper body"
        },
        {
          "type": "list",
          "items": [
            "Sujet : 1girl, cat, scenery",
            "Apparence : long hair, blue eyes, white dress",
            "Expression et pose : smile, looking at viewer, sitting",
            "Scène : cherry blossoms, night sky, cafe",
            "Aspect : soft lighting, depth of field, watercolor"
          ]
        },
        {
          "type": "compare",
          "title": "Même modèle, même seed, prompts différents",
          "items": [
            {
              "image": "pb-short",
              "label": "Prompt court uniquement (1girl, smile)",
              "alt": "Illustration anime générée par IA à partir d'un prompt court : une femme aux longs cheveux noirs dans une robe sombre"
            },
            {
              "image": "pb-full",
              "label": "Prompt rédigé avec la formule",
              "alt": "Illustration anime générée par IA d'une femme souriante aux longs cheveux bruns en cardigan sous des cerisiers en fleurs"
            }
          ],
          "caption": "Avec un prompt court, le modèle décide du lieu, de la tenue et de l'éclairage à votre place. Les rédiger dans l'ordre permet de se rapprocher beaucoup plus de l'image que vous aviez en tête."
        },
        {
          "type": "p",
          "text": "De nombreux modèles anime ont été entraînés sur des images étiquetées avec des tags de sites d'illustration (tags Danbooru), donc les tags courts fonctionnent généralement mieux que les longues phrases. Certains modèles, comme FLUX et Gemini, préfèrent des phrases naturelles, vérifiez donc aussi la description du modèle."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Liste de tags Danbooru par catégorie",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Ordre des tags et poids"
        },
        {
          "type": "p",
          "text": "Les tags placés au début du prompt ont tendance à avoir un effet plus fort, placez donc l'élément le plus important en premier. Dans Stable Diffusion, vous pouvez également renforcer un tag avec des parenthèses et un nombre, comme (tag:1.2). 1.0 est la valeur normale et 1.1 à 1.3 est une bonne plage ; aller beaucoup plus haut dégrade souvent l'image."
        },
        {
          "type": "code",
          "text": "(cherry blossoms:1.2), 1girl, smile, (looking at viewer:1.1)"
        },
        {
          "type": "tip",
          "text": "La syntaxe des poids peut varier selon les outils. Si un poids ne semble pas fonctionner, essayez de supprimer les parenthèses et de déplacer le tag vers le début."
        },
        {
          "type": "h2",
          "text": "Tags de qualité et style"
        },
        {
          "type": "p",
          "text": "Les tags de qualité tels que masterpiece, best quality et highly detailed sont souvent placés au début. Chaque famille de modèles a ses propres ensembles recommandés. Par exemple, Animagine XL suggère masterpiece, best quality, very aesthetic, absurdres. La page de téléchargement du modèle, ou les prompts d'images populaires créées avec ce modèle, sont le moyen le plus rapide de trouver ce qui fonctionne."
        },
        {
          "type": "compare",
          "title": "Avec et sans tags de qualité (Animagine XL 4.0)",
          "items": [
            {
              "image": "pb-noquality",
              "label": "Sans tags de qualité",
              "alt": "Illustration générée par IA d'une femme sous des cerisiers en fleurs réalisée sans tags de qualité"
            },
            {
              "image": "pb-full",
              "label": "masterpiece, high score… ajoutés au début",
              "alt": "Illustration générée par IA d'une femme sous des cerisiers en fleurs réalisée avec des tags de qualité"
            }
          ],
          "caption": "Même seed ; seuls les tags de qualité (au début du prompt et dans le prompt négatif) changent. Les tags recommandés par un modèle donnent généralement des lignes et des couleurs plus nettes."
        },
        {
          "type": "h2",
          "text": "Associez-le toujours à un prompt négatif"
        },
        {
          "type": "p",
          "text": "Le prompt négatif liste ce que vous ne voulez pas, comme des mains déformées, du texte ou une faible qualité. Les tags courants incluent worst quality, low quality, bad hands, text et watermark. Consultez le guide des prompts négatifs pour des listes complètes."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Prompts négatifs pour l'anime et SDXL",
              "to": "/guides/negative-prompt"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Apprenez des prompts d'images populaires"
        },
        {
          "type": "p",
          "text": "Sur Aipictors, vous pouvez voir le prompt de n'importe quelle image dont le créateur a rendu les informations de génération publiques. Les pages de collections de prompts résument quels tags apparaissent le plus souvent dans les images populaires, par personnage, tag et modèle. Copiez un prompt que vous aimez et remplacez un tag à la fois pour voir ce que chaque tag fait."
        },
        {
          "type": "links",
          "title": "Parcourir les collections de prompts",
          "items": [
            {
              "label": "Toutes les collections de prompts",
              "to": "/prompts"
            },
            {
              "label": "Prompts Hatsune Miku",
              "to": "/prompts/tags/初音ミク"
            },
            {
              "label": "Prompts paysages",
              "to": "/prompts/tags/風景"
            },
            {
              "label": "Prompts oreilles de chat",
              "to": "/prompts/tags/猫耳"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Liste de vérification pour le dépannage"
        },
        {
          "type": "list",
          "items": [
            "Trop de tags ? Au-delà d'environ 30 à 40 tags, ceux situés à la fin n'ont plus beaucoup d'effet",
            "Tags contradictoires ? Par exemple short hair et long hair ensemble",
            "Le bon style pour le modèle ? Tags pour les modèles anime, phrases pour FLUX ou Gemini",
            "Avez-vous comparé plusieurs images ? Chaque image varie aussi beaucoup par hasard, jugez donc un prompt sur quelques générations"
          ]
        }
      ]
    },
    "negative-prompt": {
      "title": "Prompts négatifs pour IA anime (SDXL & Illustrious)",
      "description": "Apprenez à utiliser les prompts négatifs pour améliorer vos images anime, corriger les mains et éviter la basse qualité sur SDXL.",
      "summaryTitle": "Prompts négatifs pour anime, SDXL et Illustrious",
      "summaryDescription": "Listes de prompts négatifs à copier et conseils pour éviter les excès.",
      "coverAlt": "Illustration anime générée par IA d'une femme peignant sur une toile dans un studio lumineux",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Un prompt négatif indique au modèle ce que vous ne voulez pas voir dans l'image. Dans les modèles Stable Diffusion, l'image est orientée à l'opposé de ce que vous écrivez. Il est principalement utilisé pour réduire les problèmes de mains déformées, la basse qualité, ainsi que les textes ou filigranes indésirables."
        },
        {
          "type": "compare",
          "title": "Avec et sans prompt négatif (même prompt, même seed)",
          "items": [
            {
              "image": "np-il-off",
              "label": "Sans prompt négatif",
              "alt": "Illustration générée par IA d'une femme sous des cerisiers en fleurs sans prompt négatif"
            },
            {
              "image": "np-il-on",
              "label": "Avec un prompt négatif",
              "alt": "Illustration générée par IA d'une femme sous des cerisiers en fleurs avec un prompt négatif"
            }
          ],
          "caption": "Un modèle basé sur Illustrious (flanimeIllustriousXL) avec le prompt négatif ajouté ou supprimé."
        },
        {
          "type": "h2",
          "text": "Un prompt négatif de base à copier"
        },
        {
          "type": "code",
          "caption": "Prompt négatif polyvalent",
          "text": "worst quality, low quality, normal quality, lowres, bad anatomy, bad hands, extra fingers, missing fingers, text, signature, watermark, blurry"
        },
        {
          "type": "list",
          "items": [
            "Qualité d'image : worst quality, low quality, lowres, blurry, jpeg artifacts",
            "Anatomie : bad anatomy, bad hands, extra fingers, missing fingers, extra limbs",
            "Éléments indésirables : text, signature, watermark, logo, username",
            "Contrôle du style : 3d, realistic (si vous voulez du style anime) ou anime (si vous voulez un rendu photo)"
          ]
        },
        {
          "type": "h2",
          "text": "Prompts négatifs pour les modèles Illustrious et Pony"
        },
        {
          "type": "p",
          "text": "Certaines familles de modèles possèdent leurs propres tags de qualité. Les modèles basés sur Illustrious utilisent souvent worst aesthetic et displeasing dans le prompt négatif, tandis que ceux basés sur Pony utilisent score_6, score_5, score_4. Consultez la page du modèle pour connaître les Ensembles recommandés."
        },
        {
          "type": "code",
          "caption": "Exemple de style Illustrious",
          "text": "worst quality, low quality, worst aesthetic, displeasing, bad anatomy, bad hands, text, watermark"
        },
        {
          "type": "h2",
          "text": "Ne pas en abuser"
        },
        {
          "type": "p",
          "text": "Un prompt négatif plus long n'est pas forcément meilleur. Trop de tags peuvent affaiblir les éléments que vous souhaitez conserver et rendre l'image terne. Commencez avec la liste de base ci-dessus et n'ajoutez un tag que si un problème spécifique apparaît."
        },
        {
          "type": "tip",
          "text": "De nombreux créateurs de modèles publient un prompt négatif recommandé. Consultez la description du modèle ou les paramètres des images populaires créées avec celui-ci."
        },
        {
          "type": "h2",
          "text": "Modèles où les prompts négatifs ne s'appliquent pas"
        },
        {
          "type": "p",
          "text": "Les modèles que vous guidez par des phrases, comme Gemini, peuvent ne pas avoir de champ de prompt négatif ou le traiter différemment. Dans ce cas, écrivez l'instruction dans le prompt principal, par exemple \"no text\" ou \"plain background\"."
        },
        {
          "type": "h2",
          "text": "Sélectionner des tags négatifs dans le générateur"
        },
        {
          "type": "p",
          "text": "Dans le générateur Aipictors, le prompt négatif dispose également d'une option Sélectionner à partir de mots-clés avec des tags regroupés par basse qualité, anatomie, texte et logos, ainsi que des Ensembles recommandés."
        },
        {
          "type": "links",
          "title": "Lire la suite",
          "items": [
            {
              "label": "Comment écrire des prompts IA anime",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Liste de tags Danbooru",
              "to": "/guides/danbooru-tags"
            },
            {
              "label": "Comment choisir un modèle",
              "to": "/guides/choose-model"
            },
            {
              "label": "Générateur d'images IA gratuit",
              "to": "/generation"
            }
          ]
        }
      ]
    },
    "choose-model": {
      "title": "Meilleurs modèles IA anime : comment bien choisir",
      "description": "Apprenez à choisir votre modèle IA : différences entre SD1.5, SDXL, Illustrious, FLUX et Gemini pour vos images anime ou réalistes.",
      "summaryTitle": "Meilleurs modèles IA anime : comment bien choisir",
      "summaryDescription": "Comparatif des modèles SD1.5, SDXL, Illustrious, FLUX et Gemini selon vos besoins créatifs.",
      "coverAlt": "Paysage fantastique généré par IA représentant une cité sur des îles flottantes avec des cascades au coucher du soleil",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Le même prompt peut donner un résultat radicalement différent selon le modèle ; choisir un modèle, c'est choisir le style de votre image. Ce guide utilise les types de modèles disponibles sur le générateur d'images Aipictors comme exemples."
        },
        {
          "type": "h2",
          "text": "Familles de modèles"
        },
        {
          "type": "list",
          "items": [
            "SD1.5 : une génération légère avec une immense variété de modèles, de l'anime au semi-réaliste, souvent avec un style artistique marqué.",
            "SDXL : des images plus grandes avec des détails plus fins. Les modèles anime populaires comme Animagine XL et ceux basés sur Illustrious appartiennent à cette catégorie, où les tags Danbooru fonctionnent très bien.",
            "FLUX : excellent pour suivre des instructions complexes et générer du texte lisible à l'intérieur de l'image.",
            "Gemini (Nano Banana) : permet de donner des instructions sous forme de phrases naturelles et excelle dans l'édition à partir d'une image de référence."
          ]
        },
        {
          "type": "p",
          "text": "Le style de prompt varie selon la famille. SD1.5 et SDXL préfèrent les tags Danbooru séparés par des virgules, tandis que FLUX et Gemini privilégient les phrases naturelles. Adaptez votre prompt lors du changement de modèle."
        },
        {
          "type": "compare",
          "title": "Le même prompt sur trois modèles",
          "items": [
            {
              "image": "cm-animagine",
              "label": "animagine XL 4.0 (anime)",
              "alt": "Illustration anime générée par IA d'une femme tenant une tasse de café dans un café, réalisée avec un modèle anime"
            },
            {
              "image": "cm-beret",
              "label": "beret mix Real (semi-réaliste)",
              "alt": "Image semi-réaliste générée par IA d'une femme tenant une tasse de café dans un café"
            },
            {
              "image": "cm-cyber",
              "label": "CyberRealistic XL (réaliste)",
              "alt": "Image réaliste générée par IA d'une femme tenant une tasse de café dans un café"
            }
          ],
          "caption": "Une femme tenant une tasse de café dans un café, générée avec le même seed. Les tags de qualité suivent les recommandations de chaque modèle, et les modèles réalistes incluent également 1woman, 30 years old."
        },
        {
          "type": "h2",
          "text": "Choisir selon ce que vous voulez dessiner"
        },
        {
          "type": "list",
          "items": [
            "Personnages et filles anime : modèles anime SDXL (Animagine, basés sur Illustrious) ou modèles d'illustration SD1.5",
            "Personnes réalistes, style photo : modèles semi-réalistes ou réalistes. Les tags de lumière et d'appareil photo (natural light, 35mm photo) fonctionnent bien",
            "Arrière-plans et paysages : modèles spécialisés dans les décors ou modèles avec de nombreux exemples de paysages",
            "Instructions détaillées ou images de référence : FLUX ou Gemini"
          ]
        },
        {
          "type": "h2",
          "text": "Regardez d'abord les exemples d'images"
        },
        {
          "type": "p",
          "text": "La description d'un modèle suffit rarement à anticiper le résultat. Aipictors enregistre le modèle utilisé pour chaque image, vous permettant de comparer les visuels et les prompts fréquents par modèle. Tester le modèle et le prompt d'une image que vous aimez est le moyen le plus rapide de débuter."
        },
        {
          "type": "links",
          "title": "Collections de prompts par modèle",
          "items": [
            {
              "label": "Tous les modèles",
              "to": "/prompts#models"
            },
            {
              "label": "prompts animagine-xl-3.0",
              "to": "/prompts/models/animagine-xl-3.0"
            },
            {
              "label": "prompts blue_pencil-v10",
              "to": "/prompts/models/blue_pencil-v10"
            },
            {
              "label": "prompts GeminiNanoBanana",
              "to": "/prompts/models/GeminiNanoBanana"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Coût et limites quotidiennes"
        },
        {
          "type": "p",
          "text": "Le générateur Aipictors est utilisable chaque jour avec un compte gratuit. La consommation par image dépend du modèle et de la taille, et un abonnement augmente la limite quotidienne tout en débloquant plus de fonctionnalités. Consultez la page des plans pour les détails actuels."
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Générateur d'images IA gratuit",
              "to": "/generation"
            },
            {
              "label": "Plans et avantages",
              "to": "/plus"
            }
          ]
        }
      ]
    },
    "character-prompts": {
      "title": "Prompts IA : comment garder le même personnage",
      "description": "Apprenez à créer des prompts IA cohérents pour vos personnages : décrivez les cheveux, les yeux et la tenue pour garder le même style.",
      "summaryTitle": "Prompts IA : garder un personnage cohérent",
      "summaryDescription": "Gardez le même visage, la même coiffure et la même tenue sur vos images grâce à un prompt fixe.",
      "coverAlt": "Illustration anime générée par IA d'une femme au carré argenté et manteau beige assise à la fenêtre d'un café sous la pluie",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Que vous dessiniez un personnage célèbre ou votre propre personnage original (OC), il arrive souvent qu'il change d'apparence à chaque génération. Quelques ajustements dans la rédaction de votre prompt peuvent grandement limiter ce problème."
        },
        {
          "type": "h2",
          "text": "Ne comptez pas uniquement sur le nom"
        },
        {
          "type": "p",
          "text": "Certains modèles peuvent générer un personnage connu simplement par son nom (généralement écrit en anglais). Cependant, la connaissance du modèle varie, il est donc préférable de décrire les traits visuels : coiffure, couleur de cheveux, couleur des yeux, tenue et accessoires."
        },
        {
          "type": "code",
          "caption": "Exemple : ajouter des traits visuels",
          "text": "1girl, twintails, aqua hair, aqua eyes, very long hair, detached sleeves, necktie, headset, smile"
        },
        {
          "type": "links",
          "items": [
            {
              "label": "Tags de cheveux, yeux et tenue par catégorie",
              "to": "/guides/danbooru-tags"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Personnages originaux : fixer un prompt de personnage"
        },
        {
          "type": "list",
          "items": [
            "Définissez la coiffure, les couleurs, la couleur des yeux, la morphologie et la tenue, puis utilisez les mêmes tags dans le même ordre à chaque fois.",
            "Placez la scène (lieu, pose, expression) à la fin et ne modifiez que cette partie.",
            "Gardez le même modèle, car changer de modèle modifiera le visage même avec un prompt identique.",
            "Lorsque vous obtenez une image qui vous plaît, enregistrez son prompt et ses paramètres."
          ]
        },
        {
          "type": "compare",
          "title": "Tags de personnage fixes, seule la scène change",
          "items": [
            {
              "image": "cp-library",
              "label": "Lecture dans une bibliothèque",
              "alt": "Illustration anime générée par IA d'une femme au carré argenté et col roulé noir lisant un livre dans une bibliothèque"
            },
            {
              "image": "cp-rain",
              "label": "Nuit pluvieuse en ville",
              "alt": "Illustration anime générée par IA d'une femme au carré argenté et manteau beige tenant un parapluie transparent sous la pluie"
            },
            {
              "image": "cp-sea",
              "label": "Au bord de la mer au coucher du soleil",
              "alt": "Illustration anime générée par IA d'une femme au carré argenté et manteau beige debout au bord de la mer au coucher du soleil"
            }
          ],
          "caption": "short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings restent identiques dans les trois exemples ; seuls les tags de scène à la fin changent. Le modèle et le seed sont également conservés."
        },
        {
          "type": "code",
          "caption": "Les 8 premiers tags décrivent le personnage et ne changent jamais ; seuls les 2 derniers (la scène) sont modifiés.",
          "text": "1girl, short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings, reading a book in a library, bookshelves"
        },
        {
          "type": "tip",
          "text": "Dans le générateur Aipictors, les paramètres de chaque image sont conservés dans votre Historique de génération. Chargez les paramètres d'une image que vous aimez et modifiez uniquement les tags de scène pour la suivante."
        },
        {
          "type": "h2",
          "text": "Étiquette pour les fan arts"
        },
        {
          "type": "p",
          "text": "Lorsque vous dessinez des personnages existants, vérifiez les directives officielles et les règles du site sur lequel vous publiez. Sur Aipictors, ajouter le nom du personnage et de la série en tant que tags aide les autres fans à trouver votre travail."
        },
        {
          "type": "links",
          "title": "Collections de prompts de personnages",
          "items": [
            {
              "label": "Personnages et séries",
              "to": "/prompts#characters"
            },
            {
              "label": "Hatsune Miku",
              "to": "/prompts/tags/初音ミク"
            },
            {
              "label": "Genshin Impact",
              "to": "/prompts/tags/原神"
            },
            {
              "label": "hololive",
              "to": "/prompts/tags/ホロライブ"
            },
            {
              "label": "Personnages originaux",
              "to": "/prompts/tags/うちの子"
            }
          ]
        }
      ]
    },
    "danbooru-tags": {
      "title": "Tags Danbooru pour IA : Guide complet des prompts",
      "description": "Apprenez à utiliser les tags Danbooru pour vos prompts IA anime : qualité, cheveux, yeux, poses, tenues, décors et prompts négatifs.",
      "summaryTitle": "Guide des tags Danbooru pour prompts IA",
      "summaryDescription": "Maîtrisez les tags Danbooru pour vos prompts : cheveux, yeux, tenues, poses, décors et prompts négatifs pour modèles anime.",
      "coverAlt": "Illustration anime générée par IA d'une femme à un bureau couvert de carnets et de notes autocollantes colorées la nuit",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Les tags Danbooru sont de courts mots-clés en anglais utilisés pour décrire les illustrations anime. La plupart des modèles d'IA (checkpoints SD1.5, SDXL, Illustrious, NoobAI et modèles basés sur Pony) ont été entraînés sur des images étiquetées ainsi. Utiliser ces tags est donc la méthode la plus fiable pour obtenir le résultat souhaité. Cette liste est classée par catégorie et utilise les mêmes tags que l'outil Sélectionner à partir de mots-clés dans le générateur d'images Aipictors."
        },
        {
          "type": "h2",
          "text": "Comment fonctionnent les tags Danbooru dans un prompt"
        },
        {
          "type": "list",
          "items": [
            "Écriture en minuscules. Les espaces et les underscores sont équivalents : long hair et long_hair sont identiques.",
            "Séparez les tags par des virgules.",
            "Ordre recommandé : nombre de personnages (1girl) → apparence → expression et pose → lieu → éclairage et cadrage.",
            "Les tags comme spring (season) ou watercolor (medium) utilisent des parenthèses pour distinguer les mots ayant plusieurs sens. Comme les parenthèses servent aussi à ajuster le poids des mots, certains préfèrent les échapper ainsi : spring \\(season\\).",
            "Les premiers tags ont généralement plus d'influence, placez donc les plus importants au début."
          ]
        },
        {
          "type": "code",
          "caption": "Exemple : une fille sous des cerisiers en fleurs",
          "text": "masterpiece, best quality, 1girl, solo, long hair, silver hair, blue eyes, school uniform, smile, looking at viewer, cherry blossoms, outdoors, upper body, depth of field"
        },
        {
          "type": "h2",
          "text": "Tags de qualité"
        },
        {
          "type": "p",
          "text": "Généralement placés au tout début du prompt. amazing quality, very aesthetic et newest sont souvent recommandés pour les modèles basés sur Illustrious ; score_9, score_8_up et source_anime sont destinés aux modèles basés sur Pony."
        },
        {
          "type": "code",
          "text": "masterpiece, best quality, high quality, amazing quality, very aesthetic, absurdres, highres, newest, extremely detailed, intricate details, detailed background, detailed eyes, beautiful detailed eyes, score_9, score_8_up, score_7_up, source_anime"
        },
        {
          "type": "h2",
          "text": "Personnages et nombre de sujets"
        },
        {
          "type": "p",
          "text": "Définissez d'abord qui est présent. Combiner 1girl avec solo permet d'isoler un personnage ; no humans est le tag pour un paysage pur."
        },
        {
          "type": "code",
          "text": "1girl, 1boy, solo, 2girls, 2boys, multiple girls, multiple boys, couple, mature female, mature male, old man, old woman, no humans, animal ears, cat ears, fox ears, rabbit ears, elf, pointy ears"
        },
        {
          "type": "h2",
          "text": "Tags de coiffure"
        },
        {
          "type": "p",
          "text": "Décrivez la longueur (long hair), la manière dont ils sont attachés (ponytail, twintails) et la frange (blunt bangs) avec des tags séparés. Les modèles anime réagissent bien mieux à ces tags courts qu'à une phrase."
        },
        {
          "type": "code",
          "text": "long hair, very long hair, medium hair, short hair, bob cut, twintails, low twintails, ponytail, high ponytail, side ponytail, braid, twin braids, french braid, hair bun, double bun, half updo, hime cut, blunt bangs, swept bangs, hair between eyes, hair over one eye, sidelocks, ahoge, messy hair"
        },
        {
          "type": "compare",
          "title": "Seul le tag de coiffure change",
          "items": [
            {
              "image": "dt-hair-ponytail",
              "label": "ponytail",
              "alt": "Illustration anime générée par IA d'une femme avec une queue de cheval"
            },
            {
              "image": "dt-hair-bob",
              "label": "short hair, bob cut",
              "alt": "Illustration anime générée par IA d'une femme avec un carré noir"
            },
            {
              "image": "dt-hair-braid",
              "label": "single braid",
              "alt": "Illustration anime générée par IA d'une femme avec une tresse unique"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tags de couleur de cheveux"
        },
        {
          "type": "p",
          "text": "Nom de la couleur + hair. Pour plusieurs couleurs, utilisez multicolored hair, two-tone hair ou gradient hair ; colored inner hair ajoute une couleur en dessous."
        },
        {
          "type": "code",
          "text": "black hair, brown hair, light brown hair, blonde hair, silver hair, white hair, grey hair, red hair, pink hair, orange hair, purple hair, blue hair, dark blue hair, light blue hair, aqua hair, green hair, multicolored hair, two-tone hair, gradient hair, streaked hair, colored inner hair"
        },
        {
          "type": "h2",
          "text": "Tags pour les yeux"
        },
        {
          "type": "p",
          "text": "Nom de la couleur + eyes. Certains tags viennent du japonais, comme tsurime (yeux étirés vers le haut), tareme (yeux tombants) et jitome (regard mi-clos)."
        },
        {
          "type": "code",
          "text": "blue eyes, red eyes, green eyes, brown eyes, purple eyes, yellow eyes, orange eyes, pink eyes, black eyes, grey eyes, aqua eyes, heterochromia, glowing eyes, sparkling eyes, empty eyes, slit pupils, heart-shaped pupils, tsurime, tareme, jitome, long eyelashes"
        },
        {
          "type": "h2",
          "text": "Tags d'expression et de regard"
        },
        {
          "type": "p",
          "text": "Combinez une expression faciale (smile, blush, pout) avec la direction du regard (looking at viewer, looking back)."
        },
        {
          "type": "code",
          "text": "smile, light smile, grin, laughing, open mouth, closed mouth, parted lips, blush, embarrassed, happy, sad, crying, tears, angry, surprised, scared, serious, expressionless, smug, pout, sleepy, tongue out, wink, closed eyes"
        },
        {
          "type": "h2",
          "text": "Tags de pose et d'action"
        },
        {
          "type": "p",
          "text": "La posture (standing, sitting), les gestes (v, hand on hip) et les objets tenus (holding umbrella, holding sword) sont tous des tags distincts."
        },
        {
          "type": "code",
          "text": "standing, sitting, lying, kneeling, squatting, walking, running, jumping, flying, dancing, fighting stance, arms up, arms behind back, hand on hip, crossed arms, v, waving, outstretched arm, hand on own cheek, head tilt, leaning forward, heart hands, salute, finger to mouth"
        },
        {
          "type": "h2",
          "text": "Tags de vêtements et tenues"
        },
        {
          "type": "p",
          "text": "Nommez directement le vêtement : school uniform, serafuku (sailor uniform), kimono, maid. Placez la couleur devant si nécessaire, par exemple white shirt."
        },
        {
          "type": "code",
          "text": "school uniform, serafuku, blazer, gakuran, shirt, white shirt, t-shirt, hoodie, sweater, cardigan, jacket, coat, dress, sundress, wedding dress, gothic lolita, kimono, yukata, japanese clothes, china dress, maid, suit, military uniform, armor"
        },
        {
          "type": "compare",
          "title": "Seul le tag de tenue change",
          "items": [
            {
              "image": "dt-outfit-hoodie",
              "label": "hoodie",
              "alt": "Illustration anime générée par IA d'une femme en sweat à capuche"
            },
            {
              "image": "dt-outfit-kimono",
              "label": "kimono",
              "alt": "Illustration anime générée par IA d'une femme en kimono"
            },
            {
              "image": "dt-outfit-suit",
              "label": "business suit",
              "alt": "Illustration anime générée par IA d'une femme en tailleur"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tags d'accessoires"
        },
        {
          "type": "p",
          "text": "Ornements de cheveux, chapeaux, lunettes, ailes et halos : les petits détails qui rendent un personnage unique."
        },
        {
          "type": "code",
          "text": "hair ribbon, hair bow, hairband, hair ornament, hairclip, hair flower, hat, beret, witch hat, straw hat, baseball cap, hood up, glasses, sunglasses, eyepatch, mask, earrings, necklace, choker, neck ribbon"
        },
        {
          "type": "h2",
          "text": "Tags de décor et de lieu"
        },
        {
          "type": "p",
          "text": "simple background et white background conviennent aux fiches de personnages ; outdoors, scenery et des lieux précis (classroom, cafe, shrine) donnent un contexte à l'image."
        },
        {
          "type": "code",
          "text": "simple background, white background, black background, gradient background, outdoors, indoors, scenery, city, cityscape, city lights, street, alley, rooftop, school, classroom, library, bedroom, living room, kitchen, cafe, restaurant, office, train interior, train station"
        },
        {
          "type": "h2",
          "text": "Tags de météo, moment de la journée et saison"
        },
        {
          "type": "p",
          "text": "Le moment de la journée (sunset, night), le ciel (blue sky, starry sky) et les motifs saisonniers (cherry blossoms, autumn leaves) modifient l'ambiance plus que tout autre élément."
        },
        {
          "type": "code",
          "text": "day, morning, sunset, twilight, night, blue sky, orange sky, cloudy sky, cloud, night sky, starry sky, full moon, crescent moon, sun, rain, snow, snowing, fog, storm, lightning, rainbow, wind, spring (season), summer"
        },
        {
          "type": "h2",
          "text": "Tags d'éclairage et de couleur"
        },
        {
          "type": "p",
          "text": "backlighting, rim lighting, depth of field et des tags de couleur comme pastel colors ou vibrant colors contrôlent le rendu global."
        },
        {
          "type": "code",
          "text": "sunlight, dappled sunlight, light rays, backlighting, rim lighting, soft lighting, dramatic lighting, cinematic lighting, volumetric lighting, lens flare, bloom, glowing, neon lights, light particles, sparkle, reflection, shadow, silhouette, depth of field, bokeh, colorful, pastel colors, vibrant colors, muted colors"
        },
        {
          "type": "compare",
          "title": "Seuls les tags d'éclairage et de météo changent",
          "items": [
            {
              "image": "dt-light-sunset",
              "label": "sunset, backlighting, golden hour",
              "alt": "Illustration anime générée par IA d'une femme à contre-jour au coucher du soleil"
            },
            {
              "image": "dt-light-neon",
              "label": "night, neon lights, city",
              "alt": "Illustration anime générée par IA d'une femme dans une ville la nuit avec des néons"
            },
            {
              "image": "dt-light-rain",
              "label": "rain, overcast",
              "alt": "Illustration anime générée par IA d'une femme sous la pluie par temps couvert"
            }
          ]
        },
        {
          "type": "h2",
          "text": "Tags de composition et de cadrage"
        },
        {
          "type": "p",
          "text": "Cadrage (portrait, upper body, cowboy shot, full body) et position de la caméra (from above, from below, from side, dutch angle)."
        },
        {
          "type": "code",
          "text": "portrait, close-up, upper body, cowboy shot, full body, wide shot, very wide shot, from above, from below, from side, from behind, profile, straight-on, dutch angle, dynamic angle, dynamic pose, pov, fisheye, symmetry, multiple views"
        },
        {
          "type": "h2",
          "text": "Tags de style artistique"
        },
        {
          "type": "p",
          "text": "Rendu et médium : anime coloring, cel shading, watercolor (medium), pixel art, chibi, 1990s (style)."
        },
        {
          "type": "code",
          "text": "anime coloring, anime screencap, cel shading, flat color, official art, game cg, illustration, watercolor (medium), oil painting (medium), traditional media, sketch, lineart, ink (medium), pixel art, chibi, comic, retro artstyle, 1990s (style), ukiyo-e, impressionism, art nouveau, pop art, realistic, photorealistic"
        },
        {
          "type": "h2",
          "text": "Tags de prompt négatif"
        },
        {
          "type": "p",
          "text": "Ce que vous ne voulez pas voir s'écrit aussi sous forme de tags dans le prompt négatif. Vous n'avez pas besoin de tous les utiliser : commencez par les tags de qualité et n'ajoutez des tags de corps ou de texte que si un problème apparaît."
        },
        {
          "type": "code",
          "text": "worst quality, low quality, normal quality, bad quality, lowres, blurry, jpeg artifacts, worst aesthetic, displeasing, bad anatomy, bad hands, bad proportions, deformed, disfigured, extra fingers, missing fingers, fused fingers, extra digits, fewer digits, poorly drawn hands, mutated hands, poorly drawn face, bad feet, text, watermark, signature, username, artist name, logo, cropped, out of frame, border, letterboxed, duplicate"
        },
        {
          "type": "h2",
          "text": "Sélectionnez les tags dans le générateur au lieu de les taper"
        },
        {
          "type": "p",
          "text": "Dans le générateur Aipictors, le bouton Sélectionner à partir de mots-clés près de la zone de prompt ouvre une liste de 479 tags de style Danbooru classés par catégories. Recherchez, cliquez pour ajouter un tag, et utilisez les Ensembles recommandés ou vos tags Récents. Le prompt négatif dispose du même outil. Vous pouvez générer gratuitement chaque jour avec un compte."
        },
        {
          "type": "links",
          "title": "Essayez ces tags",
          "items": [
            {
              "label": "Générer avec ce prompt",
              "to": "/generation?prompts=masterpiece%2C%20best%20quality%2C%201girl%2C%20solo%2C%20long%20hair%2C%20silver%20hair%2C%20blue%20eyes%2C%20school%20uniform%2C%20smile%2C%20looking%20at%20viewer%2C%20cherry%20blossoms%2C%20outdoors%2C%20upper%20body%2C%20depth%20of%20field"
            },
            {
              "label": "Générateur d'images IA gratuit",
              "to": "/generation"
            },
            {
              "label": "Comment écrire des prompts IA anime",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "Prompts négatifs",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "Collections de prompts",
              "to": "/prompts"
            }
          ]
        }
      ]
    },
    "generate-and-post": {
      "title": "Créer et publier des images IA sur Aipictors (Gratuit)",
      "description": "Apprenez à générer des images IA gratuitement sur Aipictors et à les publier avec leurs prompts pour partager votre travail avec la communauté.",
      "summaryTitle": "Générer et publier sur Aipictors",
      "summaryDescription": "Créez une image avec le générateur gratuit et publiez-la avec son prompt.",
      "coverAlt": "Illustration générée par IA d'un bureau confortable avec un ordinateur affichant une image anime, une tablette graphique et des plantes sous la lumière du matin",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "Aipictors est une plateforme dédiée au partage et à la découverte d'art généré par IA, intégrant son propre générateur d'images. Ce guide vous accompagne étape par étape, de la création de votre image jusqu'à sa publication."
        },
        {
          "type": "h2",
          "text": "1. Créer un compte"
        },
        {
          "type": "p",
          "text": "L'inscription est gratuite. Vous pouvez vous enregistrer avec une adresse e-mail ou un compte de réseau social. Une fois connecté, vous pouvez générer des images, mais aussi liker, commenter et suivre d'autres créateurs."
        },
        {
          "type": "h2",
          "text": "2. Créer une image avec le générateur"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "Ouvrez le générateur (www.aipictors.com/generation)",
            "Sélectionnez le modèle que vous souhaitez utiliser",
            "Saisissez un prompt et un negative prompt",
            "Ajustez la taille de l'image et les autres paramètres, puis appuyez sur Générer",
            "Chaque image est conservée dans votre Historique de génération, vous pouvez donc choisir celles qui vous plaisent"
          ]
        },
        {
          "type": "tip",
          "text": "Les œuvres qui partagent leurs informations affichent leur prompt sur la page de l'œuvre, ce qui permet d'apprendre des autres. Sur les pages de collections de prompts, Générer avec ce prompt ouvre le générateur avec le prompt déjà rempli."
        },
        {
          "type": "h2",
          "text": "3. Publier en tant qu'œuvre"
        },
        {
          "type": "list",
          "ordered": true,
          "items": [
            "Ouvrez la page de publication d'images et utilisez Choisir depuis l'historique de génération pour sélectionner votre image (vous pouvez également importer une image depuis votre appareil)",
            "Rédigez un titre et une description",
            "Choisissez la Classification par âge (tous publics, R15, R18, etc.)",
            "Ajoutez des tags (jusqu'à 10 ; des suggestions automatiques sont disponibles)",
            "Choisissez si vous souhaitez partager les Informations de génération (prompt et paramètres)",
            "Publiez immédiatement ou configurez une Publication programmée"
          ]
        },
        {
          "type": "p",
          "text": "Lorsque vous partagez les informations de génération, le prompt et le modèle apparaissent sur la page de l'œuvre pour aider les autres utilisateurs. Les prompts partagés peuvent également être intégrés aux collections de prompts."
        },
        {
          "type": "h2",
          "text": "4. Aidez les autres à trouver votre travail"
        },
        {
          "type": "list",
          "items": [
            "Ajoutez des tags pour le nom du personnage, la série et le contenu de votre dessin (cat ears, scenery, etc.)",
            "Participez aux Thème du jour et aux événements",
            "Essayez l'Évaluation IA pour obtenir un commentaire et une note sur votre travail"
          ]
        },
        {
          "type": "links",
          "title": "À lire ensuite",
          "items": [
            {
              "label": "Comment écrire des prompts IA anime",
              "to": "/guides/prompt-basics"
            },
            {
              "label": "À propos du générateur d'images",
              "to": "/generation/about"
            },
            {
              "label": "Aide",
              "to": "/help"
            },
            {
              "label": "Thème du jour",
              "to": "/themes"
            }
          ]
        }
      ]
    },
    "enjoy-together": {
      "title": "Astuces IA : Éviter les logos et marques indésirables",
      "description": "Apprenez à éviter les logos, textes et marques indésirables dans vos images IA grâce à des prompts et negative prompts efficaces.",
      "summaryTitle": "Astuces pour vos créations IA",
      "summaryDescription": "Comment éviter les marques indésirables générées par l'IA lors de la création de vos images.",
      "coverAlt": "Illustration générée par IA d'une petite galerie d'art chaleureuse avec des tableaux colorés aux murs et un éclairage doux",
      "updatedAt": "2026-12-10",
      "blocks": [
        {
          "type": "p",
          "text": "L'IA génère parfois des éléments non sollicités. Bien que cela soit souvent sans importance, certains détails méritent votre attention. Une vérification rapide avant la publication garantit une meilleure expérience pour les créateurs comme pour les spectateurs."
        },
        {
          "type": "h2",
          "text": "Éléments qui apparaissent fréquemment"
        },
        {
          "type": "list",
          "items": [
            "L'emblème de la croix rouge (croix rouge sur fond blanc) : son usage est strictement réglementé. Il apparaît souvent sur les trousses de secours ou les tenues d'infirmière ; préférez une croix verte ou un symbole de cœur.",
            "Logos de marques réelles : des symboles ressemblant à des logos peuvent s'incruster sur les vêtements, les panneaux ou les canettes.",
            "Textes semi-lisibles, signatures et filigranes : ils nuisent à la qualité visuelle et peuvent être confondus avec la signature d'un autre artiste.",
            "Visages trop ressemblants à des personnes réelles : les images imitant des célébrités peuvent être problématiques."
          ]
        },
        {
          "type": "h2",
          "text": "Comment les éviter lors de la génération"
        },
        {
          "type": "list",
          "items": [
            "Ajoutez-les dans le negative prompt : logo, text, watermark, signature et red cross réduisent considérablement leur apparition.",
            "Pour les scènes médicales ou hospitalières, spécifiez une autre forme dans votre prompt, comme green cross ou heart symbol.",
            "Si un élément indésirable persiste, sélectionnez une autre image ou relancez la génération avec un seed différent."
          ]
        },
        {
          "type": "code",
          "text": "logo, text, watermark, signature, red cross",
          "caption": "Exemple de negative prompt"
        },
        {
          "type": "h2",
          "text": "Avant de publier"
        },
        {
          "type": "list",
          "items": [
            "Zoomez sur l'image pour vérifier les bords et l'arrière-plan à la recherche d'éléments indésirables.",
            "Choisissez la Classification par âge appropriée (tous publics, R15, R18, etc.)."
          ]
        },
        {
          "type": "tip",
          "text": "En cas de doute, consultez les règles. Si vous trouvez une œuvre problématique, utilisez Signaler un problème via le menu … sur la page de l'œuvre pour en informer l'équipe."
        },
        {
          "type": "links",
          "title": "À lire ensuite",
          "items": [
            {
              "label": "Negative prompts",
              "to": "/guides/negative-prompt"
            },
            {
              "label": "Règles",
              "to": "/guideline"
            },
            {
              "label": "De la génération à la publication",
              "to": "/guides/generate-and-post"
            }
          ]
        }
      ]
    }
  }
}
