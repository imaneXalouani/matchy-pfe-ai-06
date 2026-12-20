# Matchy+ · Test PFE-AI-06 · Moteur de matching

Imane Alouani · Master d'Excellence en Intelligence Artificielle, FS Ben M'Sik (Casablanca)

Un client écrit son besoin (français, darija tunisienne en lettres latines, fautes, mélange) et le programme renvoie jusqu'à 5 prestataires pertinents, disponibles et proches, avec un score, la distance et une phrase d'explication générée par un LLM.

[![Ouvrir dans Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/imaneXalouani/matchy-pfe-ai-06/blob/main/demo_colab.ipynb)

## Sommaire

| Partie | Où |
|---|---|
| Lancer le projet | [Lancer](#lancer) |
| Fonctionnement et formule | [Comment ça marche](#comment-ça-marche), [Formule de score](#formule-de-score-et-pourquoi) |
| Résultats et limites | [Résultats](#résultats), [3 limites](#3-limites) |
| Partie LLM | [Partie B](#partie-b--explications-par-llm) |
| Site web | [Site web](#site-web-démo-en-ligne) · en ligne : https://imanexalouani.github.io/matchy-pfe-ai-06/ |
| **Guide détaillé** | [`guide/`](guide/README.md) : démarche, notions de base, code partie par partie, recettes de modification, préparation de l'entretien · [version PDF](guide/Guide_Matchy_PFE-AI-06.pdf) |

## Lancer

```bash
pip install -r requirements.txt
cp .env.example .env          # mettre sa clé (Groq gratuite), jamais commitée

python match.py "il y a de l'eau partout dans ma cuisine" 35.836 10.596
python evaluate.py data/requests.csv            # top-1 accuracy (A5)
python -m pytest -q                             # 7 tests, LLM simulé, sans réseau
python tools/check_parity.py                    # le site donne les mêmes résultats (Node.js)
uvicorn api:app --reload                        # API : GET /match?texte=...&lat=...&lng=...
```

`--no-llm` (ou `llm=false` dans l'API) lance le moteur sans aucun appel LLM.

## Comment ça marche

```
demande ──► normalisation ──► scores par catégorie (lexique FR + darija, fautes tolérées)
                                     │
                     floue (< 0,6) ? ├──► le LLM choisit la catégorie ou "aucun"
                                     ▼
              aucune catégorie ≥ 0,45 ? ──► "Aucun prestataire ne correspond"
                                     ▼
          score = 0,60 × pertinence + 0,25 × proximité + 0,15 × note  (× 0,7 si indisponible)
                                     ▼
                 top 5 (un indisponible n'est jamais n°1) ──► explications LLM vérifiées
```

1. **Normalisation** (`matching/normalize.py`) : minuscules, accents retirés, lettres répétées réduites (« sabbbek » → « sabbek »). Les chiffres sont gardés car en darija ils sont des lettres (3, 7, 9).
2. **Compréhension du sens** (`matching/lexicon.py`, `matching/engine.py`) : chaque catégorie a un vocabulaire pondéré en français, en darija (« sabbek », « trisien », « nejjar », « klimatizeur », « karhba », « n7awel »…) et en symptômes pour les demandes sans nom de métier (« eau partout », « plus de lumière », « ne démarre plus »). Les fautes sont tolérées par similarité de chaînes (RapidFuzz, seuil 85/100, seulement pour les mots de 5 lettres ou plus). Plusieurs indices se combinent par un « OU probabiliste » : 1 − (1 − a)(1 − b)…
3. **LLM en renfort** : si aucune catégorie n'atteint 0,6, le LLM reçoit la demande brute et la liste des catégories et répond en JSON `{"categorie", "confiance"}`. Il peut répondre « aucun ».
4. **Cas « aucun »** (A4) : pas de catégorie au-dessus de 0,45, ou un besoin hors catalogue détecté (vétérinaire, avocat, médecin…), ou le LLM sûr à plus de 0,7 que rien ne convient. Le programme le dit au lieu de proposer n'importe qui.

## Formule de score et pourquoi

```
pertinence = 0,75 × score_catégorie + 0,25 × recoupement avec la description du prestataire
proximité  = exp(−distance_km / 8)          # 1 km → 0,88 · 8 km → 0,37 · 20 km → 0,08
note       = (note − 3) / 2, borné à [0, 1] # 3/5 → 0 · 5/5 → 1
score      = 0,60 × pertinence + 0,25 × proximité + 0,15 × note
indisponible : score × 0,7, et jamais en n°1 (règle appliquée après le tri)
```

* **Le sens d'abord (0,60)** : un plombier noté 5/5 à 100 m ne sert à rien pour une clim en panne. Seules les catégories proches de la meilleure (au moins 60 % de son score) sont gardées.
* **La description (0,25 de la pertinence)** départage les prestataires d'une même catégorie : « coupure de courant » favorise le dépanneur (P06) plutôt que l'installateur (P07).
* **La distance (0,25)** avec une décroissance exponentielle : quelques centaines de mètres comptent peu, 15 km comptent beaucoup. L'échelle de 8 km correspond à la taille de la zone Sousse, Monastir, Msaken.
* **La note (0,15)** départage à distance égale, sans écraser la proximité (R01 : P02 à 0,3 km noté 4,9 passe devant P01 à 1,5 km noté 4,0).
* **Indisponible** : encore affiché (le client peut attendre), mais pénalisé et jamais en tête.

Seuls les prestataires pertinents sont renvoyés : pour une demande de serrurier, la liste contient 1 résultat (il n'y a qu'un serrurier dans les données) plutôt que d'ajouter des métiers sans rapport.

## Résultats

| Jeu | Top-1 accuracy (sans LLM) |
|---|---|
| `data/requests.csv` (10 exemples fournis) | **10/10** |
| `tests/hard_requests.csv` (28 demandes écrites par moi : fautes, darija, mélange, sans mot-clé, 4 cas « aucun ») | 28/28 |

Honnêteté sur le second chiffre : ces 28 demandes ont été écrites en même temps que le lexique, il est donc optimiste. Il sert surtout de test de non-régression. Le vrai test est celui de vos demandes cachées.

## Partie B · Explications par LLM

**Fournisseurs** : Groq (`openai/gpt-oss-120b` par défaut, modifiable avec `LLM_MODEL`), Gemini ou Ollama en local, via la même API compatible OpenAI (`matching/llm.py`). Configuration dans `.env`.

**Prompt** (`matching/explain.py`) :

> Tu écris, pour chaque prestataire, UNE phrase courte en français (max 25 mots) qui explique au client pourquoi il lui est proposé. Utilise UNIQUEMENT les faits fournis (distance_km, quartier, description, note, disponible). N'invente rien : pas de prix, pas d'années d'expérience, pas de délai, pas de diplôme, pas d'avis client. Écris les nombres exactement comme fournis, avec une virgule décimale. Si disponible vaut false, dis qu'il est actuellement indisponible. Réponds en JSON : {"explications": [{"id": "...", "phrase": "..."}]}.

Le message utilisateur contient seulement la liste JSON des faits des 5 prestataires (distance déjà formatée « 1,2 », note « 4,9 »).

**Comment j'évite les inventions** :
1. Le LLM ne voit que les faits du prestataire, rien d'autre à « compléter ».
2. Consigne explicite de ce qui est interdit, température 0, sortie JSON imposée.
3. **Vérification après coup** de chaque phrase : tout nombre absent des faits, tout mot qui trahit une invention (prix, dinar, expérience, garanti, avis, diplôme, minutes…) ou un indisponible présenté comme disponible ⇒ la phrase est rejetée et remplacée par une phrase modèle construite uniquement à partir des données. Testé dans `tests/test_engine.py` (une phrase « 15 ans d'expérience, 30 DT » est bien rejetée).
4. Si le LLM est en panne ou hors délai, le moteur fonctionne quand même (phrases modèles).

**Coût d'un appel** : un seul appel groupé pour les 5 explications (et un appel de classification uniquement pour les demandes floues). Mesuré avec Groq et `openai/gpt-oss-120b` : environ 300 tokens en entrée et 250 en sortie pour classer une demande floue (0,7 s), environ 470 en entrée et 900 en sortie pour les explications de 4 prestataires (1,3 s ; ce modèle « réfléchit » avant de répondre, ces tokens de raisonnement sont comptés en sortie). `match.py` affiche après chaque requête le temps et les tokens réels du dernier appel (champ `usage` de l'API). Sur l'offre gratuite de Groq, cela tient largement dans les quotas.

## 3 limites

1. **Le lexique est écrit à la main** : un mot de darija ou un symptôme absent du lexique ne sera reconnu que par le LLM. Sans LLM, « la porte d'entrée ne s'ouvre plus » finit en « aucun » (le mot « porte » seul est trop ambigu entre menuisier et serrurier).
2. **La darija en caractères arabes** n'est pas gérée par le lexique (seul le LLM peut la comprendre).
3. **Distance à vol d'oiseau** : elle ne tient pas compte des routes ni de la zone d'intervention de chaque prestataire, et la disponibilité est un simple booléen (pas de créneaux).

## Avec plus de temps

* Ajouter des **embeddings multilingues** (ex. `paraphrase-multilingual-MiniLM`) pour comparer le sens de la demande aux descriptions, en complément du lexique, et apprendre les poids de la formule sur des demandes réelles annotées.
* Enrichir le lexique automatiquement à partir des demandes où le LLM a dû intervenir (boucle d'amélioration), et gérer l'arabe.
* Mettre en cache les classifications LLM des demandes fréquentes, et ajouter la zone d'intervention et les créneaux des prestataires.

## Outils utilisés

J'ai utilisé Claude (Anthropic) comme assistant de code pour écrire et relire ce projet. Les choix (lexique, seuils, formule, vérification anti-invention) ont été discutés et compris ligne par ligne. Bibliothèques : RapidFuzz, Requests, python-dotenv, FastAPI, pytest.

## Site web (démo en ligne)

Le dossier `docs/` est un site statique complet : recherche en français ou en darija, carte des prestataires, réglage des poids du score en direct, détail de ce que le moteur a compris et évaluation intégrée. Le moteur y est porté en JavaScript (`docs/engine.js`) avec exactement les mêmes règles : sur les 38 demandes de test, il donne les mêmes classements et les mêmes scores que la version Python.

* **Mise en ligne** : GitHub, Settings, Pages, branche `main`, dossier `/docs`. Le site est alors en ligne à `https://<compte>.github.io/<depot>/`.
* **Explications rédigées par le LLM** : déployer `api.py` (Render, Railway…) avec `LLM_PROVIDER` et `LLM_API_KEY`, puis mettre son adresse dans `API_URL` en haut de `docs/app.js`. La clé reste sur le serveur, jamais dans le navigateur.
* **Photos** : dans `docs/img/` (Sidi Bou Said en ouverture, artisan à la médina, un portrait par métier).

## Structure

```
match.py            CLI (A1 + B1)
evaluate.py         top-1 accuracy sur un CSV (A5)
api.py              API FastAPI
matching/
  normalize.py      nettoyage du texte
  lexicon.py        vocabulaire FR + darija + symptômes, besoins hors catalogue
  engine.py         compréhension, cas « aucun », score, classement
  llm.py            client Groq / Gemini / Ollama (JSON, mesure du coût)
  explain.py        explications LLM + vérification anti-invention
data/               providers.json, requests.csv
tests/              tests unitaires + 28 demandes difficiles
tools/
  build_site_data.py  régénère docs/data.js depuis le lexique et les prestataires
  check_parity.py     compare les classements du site et du Python (38 demandes)
docs/               site web (index.html, app.js, engine.js, data.js, photos/)
guide/              guide détaillé : démarche, code expliqué, recettes de modification
```
