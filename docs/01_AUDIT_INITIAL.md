# Audit initial — ASTRA 12E.2

Mesuré le 25/12/2026 dans Chrome 160, 1920 × 1080, RTX 5070 Ti Laptop. Captures : `captures/avant`.

## Architecture existante
- WebGL 2 écrit à la main, sans Three.js ni étape de build. JavaScript en modules, serveur Node local obligatoire (`server.mjs`).
- Voyage piloté par une valeur `journey` de 0 à 6 : galaxie, Saturne, Jupiter, Mars, Lune, Terre, forêt. Puis un rail de 107 m jusqu'à un portail, et une plage à caméra fixe.
- Textes 3D : maillages extrudés encodés en base64 dans 20 Mo de JavaScript.
- 22 pistes audio, un contexte Web Audio partagé au sol, fondus par scène.
- 59 tests Node, tous réussis. Aucun test dans un vrai navigateur.

## Mesures
| Mesure | Valeur |
|---|---|
| Données transférées | 486 Mo |
| Temps avant de pouvoir cliquer (serveur local) | 17,5 s |
| Mémoire JavaScript | 388 Mo |
| Images par seconde, galaxie / forêt / plage (sans limite) | 1591 / 825 / 246 |

## Qualités à conserver
Le concept cosmos → Terre → sol → plage, la sphère d'entrée, le Big Bang calé sur la musique, les titres 3D ancrés dans l'espace, la réversibilité à la molette, l'identité sonore, le formulaire projeté dans le décor, l'épilogue au coin du feu.

## Défauts constatés
| Défaut | Gravité |
|---|---|
| 486 Mo chargés avant le premier clic : impubliable | Bloquant |
| Emplacements « PHOTO À VENIR », « VISUEL À VENIR », « APERÇU À VENIR » visibles | Haute |
| Déplacement sur rail : on ne peut ni aller de côté, ni quitter le chemin | Haute |
| Aucun accès direct au contenu ; compétences et projets absents de la forêt | Haute |
| Rien n'est lisible sans WebGL ni sur téléphone (pas de déplacement tactile en forêt) | Haute |
| Impossible de quitter la plage autrement qu'en recommençant tout | Moyenne |
| Lettres 3D facettées, étoiles rares et uniformes, explosion presque noire vers 6 s | Moyenne |
| Terre : titre à cheval sur la planète ; mêmes titres visibles depuis la Lune | Moyenne |
| Éclairage sans ombres portées, brume grise, matériaux ternes dans la forêt | Moyenne |
| Un seul réglage audio (coupé / actif), pas de volume | Moyenne |

## Ressources
- **Réutilisables** : galaxie, textures des planètes, torii, toute la bande-son, formulaire de contact.
- **À remplacer** : `forest.glb` (123 Mo), géométries de Saturne et Jupiter (257 Mo de débris d'anneaux dupliqués), textes en base64.
- **Droits** : les métadonnées des fichiers lèvent les deux doutes notés dans `ATTRIBUTIONS.md`. Forêt : 99.Miles, CC BY 4.0. Torii : Bazylonator, CC BY 4.0.

## Fonctionnalités à préserver
| Fonction | Décision |
|---|---|
| Clic sur la sphère, Big Bang synchronisé à l'audio, attente si l'onglet est masqué | Conservée |
| Défilement avant et arrière dans le cosmos, tactile compris | Conservé |
| Raccourcis S P J M L T F R U | Conservés (S recule quand on est au jardin) |
| E pour ouvrir un point d'intérêt, Échap pour en sortir | Conservé et étendu aux cinq sections |
| Retour vers l'espace à la molette depuis le point de départ | Conservé |
| Envoi FormSubmit, validation, champ anti-robot | Conservé à l'identique |
| Traversée d'un portail vers la plage, arrivée automatique, vue fixe | Conservée ; un retour au jardin est ajouté |
| `prefers-reduced-motion` | Conservé et étendu |

## Risques
Rendu natif et Three.js dans un même contexte WebGL (états GPU à réinitialiser) ; coût des feuillages transparents ; RAM libre faible sur le PC (3,6 Go) pendant les cuissons Blender.
