# Déploiement

Le site est un dossier de fichiers (`dist`, environ 58 Mo, dont chaque visiteur ne charge qu'une partie). Aucun serveur à programmer, aucune clé secrète.

## Hébergements
| Service | Réglages | Remarque |
|---|---|---|
| Cloudflare Pages | commande `npm run build`, dossier `dist` | Recommandé pour ce poids de fichiers. `public/_headers` est lu automatiquement |
| Netlify | lu dans `netlify.toml` | On peut aussi déposer `dist` à la main |
| Vercel | lu dans `vercel.json` | |
| GitHub Pages | branche `gh-pages`, dossier racine | Contenu de `dist`. Dépôt public avec un compte gratuit |
| Hébergement classique (FTP) | copier le contenu de `dist` à la racine | HTTPS nécessaire pour le formulaire et la capture de souris |

Vérifier les quotas de bande passante de l'offre choisie avant de publier : une visite complète pèse 44 Mo, une visite en mode léger moins de 1 Mo.
Le site fonctionne à la racine d'un domaine comme dans un sous-dossier.

## Avant la mise en ligne
1. Relire les textes et la liste des compétences dans `index.html`.
2. Ajouter vos images si vous en avez (voir `README.md`), puis `npm run build`.
3. Formulaire : il passe par FormSubmit. Au premier envoi depuis le vrai domaine, FormSubmit écrit à l'adresse du formulaire pour demander une activation. Tant qu'elle n'est pas confirmée, aucun message n'arrive.
4. Garder `credits.html` en ligne.

## Après
Ouvrir le site, entrer dans le voyage, envoyer un message d'essai, tester un téléphone. Pour revenir en arrière, remettre en ligne la version précédente depuis le tableau de bord de l'hébergeur.
