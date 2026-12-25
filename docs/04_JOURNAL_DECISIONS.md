# Journal des décisions

| Décision | Raison | Écarté |
|---|---|---|
| Garder le moteur WebGL de l'espace et de la plage | Il est bon et rapide : aucune raison démontrée de repartir de zéro | Tout réécrire en Three.js |
| Three.js pour le jardin seulement | Ombres, modèles et instances éprouvés | L'écrire à la main |
| Même contexte WebGL pour tout | La porte montre la vraie plage, sans coupure ni second canvas | Deux canvas superposés |
| Jardin de promenade (*kaiyū-shiki*) | Un chemin en boucle révèle les vues une par une : c'est aussi un bon menu | Carte ouverte vide |
| Texte du site en HTML, relu par la 3D | Une seule source ; lisible par un recruteur pressé, un lecteur d'écran, un moteur de recherche | Texte dans les shaders |
| Fiches latérales, au lieu du formulaire collé au panneau 3D | Lisible sur téléphone, utilisable au clavier | Interface projetée |
| Planètes recompressées en textures | 257 Mo de débris d'anneaux dupliqués | Garder les GLB |
| Lettres 3D en binaire quantifié | 32 Mo de JavaScript → 3,3 Mo | Base64 |
| Son du jardin par synthèse | Aucun droit tiers à vérifier | Banque de sons |
| Construction du jardin en tranches, suspendue pendant le Big Bang | L'introduction se figeait 2 s | Chargement avant le premier clic |
| Effacement du feuillage à moins de 1,5 m, branches épaisses solides | La caméra traversait les cerisiers | Relever tous les arbres |
| Écrans debout : recadrage par planète, cadres latéraux masqués | « PHOTOGRAPHIE » sortait de l'écran | Réduire toute la scène |
| Textures 1024 et 512 préparées à l'avance | Firefox perd la transparence quand `createImageBitmap` redimensionne : le feuillage y devenait un bloc plein | Redimensionner dans le navigateur |
| Position sonore mise à jour 20 fois par seconde, seulement si elle change | Un plantage isolé, non reproduit, avait suivi une erreur du moteur audio. Précaution : le lien n'est pas établi | Mise à jour à chaque image |
| Images absentes : aucun cadre | Plus de « PHOTO À VENIR » | Images inventées |

## Fonctions retirées
La forêt, son rail et son portail (demande), le formulaire projeté sur le panneau, le téléchargement facultatif de textures 4K. Les raccourcis, la molette réversible, l'introduction, les titres, la bande-son et la plage sont conservés.
