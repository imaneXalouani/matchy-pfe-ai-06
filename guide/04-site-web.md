# 4. Le site web (`docs/`)

En ligne : https://imanexalouani.github.io/matchy-pfe-ai-06/

Le site est **statique** : ni serveur, ni clé, ni base de données. GitHub Pages sert le dossier `docs/` de la branche `main`. Le moteur tourne directement dans le navigateur.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | la page : styles (CSS) en haut, puis les sections |
| `engine.js` | **le moteur, traduit de Python en JavaScript**, mêmes règles et mêmes seuils |
| `data.js` | lexique, mots ignorés, hors catalogue et prestataires. **Généré** par `tools/build_site_data.py`, ne pas modifier à la main |
| `app.js` | l'interface : recherche, résultats, carte, fiche artisan, mode expert, évaluation |
| `img/` | photos (métiers, accueil, plombier à la médina), agrandies par super-résolution (EDSR) |

L'ordre de chargement compte : `data.js`, puis `engine.js`, puis `app.js` (voir le bas de `index.html`). Le `?v=4` après chaque nom de fichier force les navigateurs à recharger la nouvelle version : l'augmenter après une modification.

## `engine.js` : le même moteur

| Python (`engine.py`) | JavaScript (`engine.js`) |
|---|---|
| `normalize`, `tokens` | `normalize`, `tokens` |
| `fuzz.ratio` (RapidFuzz) | `ratio` : réécrit à la main, même calcul (plus longue sous-séquence commune) |
| `noisy_or` | `noisyOr` |
| `term_match`, `category_scores`, `description_score` | `termMatch`, `categoryScores`, `descriptionScore` |
| `haversine_km` | `haversineKm` |
| `match` | `match(text, lat, lng, opts)` |
| `explain.template` | `explain(p)` |

Différences voulues :
* `match` accepte des **options** venant du mode expert : `wSens`, `wDist`, `wNote` (poids), `scaleKm`, `topK`, `onlyAvailable`, `maxKm`. Par défaut : 0,6 / 0,25 / 0,15, 8 km, top 5, comme en Python.
* Les poids sont divisés par leur somme : en bougeant les curseurs, le score reste entre 0 et 1.
* **Pas d'appel LLM** dans le navigateur (une clé y serait visible par tout le monde). Les explications sont les phrases modèles. Pour des phrases rédigées par le LLM : déployer `api.py` sur un serveur avec la clé, et mettre son adresse dans `API_URL` (ligne 4 de `app.js`).

`tools/check_parity.py` fait tourner les deux moteurs sur les 38 demandes de test et compare les classements et les scores : **38/38 identiques**.

## `app.js` : l'interface

| Ligne | Élément | Rôle |
|---|---|---|
| 4 | `API_URL` | vide : explications modèles. Une adresse : explications du LLM via `api.py` |
| 10 | `QUARTIERS` | les 12 quartiers proposés, avec leurs coordonnées GPS |
| 18 | `TILES` | les 16 métiers affichés : catégorie, libellé, recherche lancée au clic |
| 30 | `CAT` | pour chaque catégorie : nom de la photo, couleurs, pictogramme |
| 56 | `NAMES` | prénoms **fictifs** affichés (P01 « Karim B. »…) : les données n'ont pas de noms |
| 79 | `state` | position du client et dernier résultat |
| 80 | `opts()` | lit les réglages du mode expert |
| 153 | `run()` | lance `ENGINE.match` et affiche les résultats |
| 213 | `openProfile(id)` | fiche d'un artisan (réservation de démonstration, rien n'est envoyé) |
| 247 | `renderBrain()` | « ce que le moteur a compris » : scores par catégorie |
| 259 | `initLeaflet()` | carte OpenStreetMap (gratuite, sans clé). Si aucune tuile ne charge en 6 s, carte de secours dessinée en SVG |
| 274 | `renderLeaflet()` | marqueurs des prestataires, du client, et lignes vers les résultats |
| 318 / 325 | `SET_A`, `SET_B` | les 10 exemples et les 28 demandes difficiles pour l'évaluation intégrée |
| 341 | `runEval()` | précision top-1 affichée dans le mode expert |
| 363 | `onScroll()` | effet de parallaxe sur les images `data-speed` |

## `index.html` : les sections de la page

| Ligne | Section | Contenu |
|---|---|---|
| 93 | `#top` | titre, barre de recherche (besoin + quartier), deux photos |
| 128 | `#metiers` | pastilles et cartes des 16 métiers |
| 176 | `#trouver` | résultats classés + carte |
| 197 | (sans id) | « Pourquoi passer par Qrib » |
| 212 | `#quartiers` | les 12 quartiers, avec le nombre de pros à moins de 5 km |
| 232 | `#confiance` | « Comment Qrib choisit vos pros », les 3 critères |
| 280 | `#expert` | curseurs des poids, échelle, rayon, disponibles seulement, top-k, évaluation |
| 346 | `dialog` | fiche artisan |
| 359 | `footer` | crédits |

## Mettre à jour le site après une modification

1. Modifier le Python (lexique, données ou règle).
2. Données ou lexique : `python tools/build_site_data.py`. Règle du moteur : faire **la même modification** dans `docs/engine.js`.
3. `python tools/check_parity.py` : doit afficher 38/38.
4. Augmenter `?v=4` dans `index.html`, puis `git add`, `git commit`, `git push`. GitHub Pages se met à jour en une minute environ.
