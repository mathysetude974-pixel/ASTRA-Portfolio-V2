# Direction artistique et choix techniques

## Principe
Jardin-promenade (*kaiyū-shiki*) autour d'un bassin, en fin d'après-midi. On ne voit jamais tout : chaque virage, butte ou massif cache la scène suivante (*miegakure*). Des collines boisées servent de décor emprunté (*shakkei*).

## Plan
| Zone | Lieu | Rôle |
|---|---|---|
| A | Torii, allée de pierres, lanternes | Entrée |
| B | Cerisiers à l'ouest, galerie en bois | **Projets** |
| C | Bassin, carpes, nénuphars, pont arqué | Cœur visuel |
| C′ | Terrasse sur l'eau | **Contact** |
| D | Gravier ratissé et rochers, à l'est | **Compétences** |
| E | Pavillon face au bassin, au nord | **À propos** |
| F | Sentier des bambous, au nord-ouest | Respiration |
| L | Sentier des lanternes, au sud-est | **Parcours** |
| G | Porte-lune au nord-est | Passage vers la plage |

## Méthodes vérifiées
| Méthode | Source | Usage ici |
|---|---|---|
| Vent en deux couches : la plante entière, puis la feuille, dans le vertex shader | Crysis, GPU Gems 3 ch. 16 | Tous les végétaux |
| Translucidité des feuilles à contre-jour | Kusternig et Habel, TU Wien | Fleurs, érables, bambous |
| Cartes de feuillage et instances pour tout objet répété | Portfolio 2025 de Bruno Simon, Awwwards | Arbres, herbe, pierres, lanternes |
| Contexte partagé, `resetState()` avant et après le rendu natif | Forum Three.js, documentation `WebGLRenderer` | Cohabitation cosmos / jardin |
| Éviter `getError` et les lectures GPU synchrones | MDN, WebGL best practices | Tout le rendu |

## Décisions
- **Three.js pour le jardin seul.** Ombres, éclairage par image et multi-échantillonnage y sont éprouvés. Le cosmos et la plage gardent leur moteur natif : les réécrire n'apporterait rien au visiteur.
- **WebGL 2, pas WebGPU.** Le moteur existant est en WebGL 2 et le contexte est partagé.
- **Occlusion ambiante écrite pour le projet**, à demi-résolution : évite deux dépendances.

## Adaptations propres au projet
- Terrain, bassin, chemins et collisions sortent des mêmes fonctions (`src/garden/layout.js`) : ce qui se voit est ce qui arrête le visiteur.
- Ombres du soleil calculées une fois en 4096 px, puis conservées : le soleil ne bouge pas.

## Hypothèses à mesurer
Coût des feuillages superposés en 1440p ; rendu des reflets à demi-résolution ; qualité sur processeur graphique intégré.
