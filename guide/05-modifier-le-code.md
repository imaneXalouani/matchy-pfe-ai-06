# 5. Modifier le code : recettes

Chaque recette dit **où aller**, **quoi changer** et **comment vérifier**. Toutes ont été essayées sur le code réel ; les résultats indiqués sont ceux obtenus.

## La méthode, à suivre à chaque fois (et à dire à voix haute)

1. **Reformuler** la demande : « Donc vous voulez que… »
2. **Aller au bon endroit** : les réglages sont en haut de `matching/engine.py` (lignes 22 à 30), le vocabulaire dans `matching/lexicon.py`, les données dans `data/providers.json`.
3. **Faire le plus petit changement** possible, de préférence une constante nommée en haut du fichier plutôt qu'un nombre caché dans le code.
4. **Montrer l'effet** sur une demande avec `match.py`, avant et après.
5. **Vérifier que rien n'est cassé** :

```bash
python evaluate.py data/requests.csv --no-llm
python evaluate.py tests/hard_requests.csv --no-llm
python -m pytest -q
```

6. **Commenter** ce qui a changé dans le classement, et pourquoi.

Une demande de démonstration pratique, client à Sahloul :

```bash
python match.py "nheb sabbek" 35.836 10.596 --no-llm
```

Résultat actuel : 1. P02 (1,7 km, 4,9/5) · 2. P01 (0 km, 4,0/5) · 3. P04 (12 km, 4,8/5) · 4. P03 (indisponible).

---

## Index des recettes

| On me demande… | Recette | Fichier |
|---|---|---|
| plus d'importance à la distance, ou à la note | R1 | `engine.py` ligne 25 |
| une distance plus ou moins sévère | R2 | `engine.py` ligne 26 |
| ne pas proposer au-delà de X km | R3 | `engine.py` |
| 3 résultats au lieu de 5 | R4 | `match.py` |
| exclure complètement les indisponibles | R5 | `engine.py` + test |
| changer la pénalité des indisponibles | R6 | `engine.py` ligne 30 |
| ajouter un mot (darija, faute, symptôme) | R7 | `lexicon.py` |
| ajouter un métier | R8 | `lexicon.py` + `providers.json` |
| ajouter ou modifier un prestataire | R9 | `providers.json` |
| refuser un nouveau besoin hors catalogue | R10 | `lexicon.py` ligne 120 |
| être plus ou moins strict sur « aucun », les fautes, le LLM | R11 | `engine.py` lignes 27 à 29 |
| une note minimale | R12 | `engine.py` |
| traiter les demandes urgentes | R13 | `engine.py` |
| ajouter un critère (prix…) au score | R14 | `providers.json` + `engine.py` |
| changer le prompt ou interdire un mot | R15 | `explain.py` |
| changer de LLM | R16 | `.env` |
| ajouter un test | R17 | `tests/test_engine.py` |
| répercuter le changement sur le site | R18 | `tools/`, `docs/` |

---

## R1. Changer les poids de la formule

**Où :** `matching/engine.py`, ligne 25.

```python
W_RELEVANCE, W_DISTANCE, W_RATING = 0.60, 0.25, 0.15
```

**Exemple :** distance plus importante.

```python
W_RELEVANCE, W_DISTANCE, W_RATING = 0.40, 0.45, 0.15
```

**Effet mesuré** sur « nheb sabbek » à Sahloul : **P01 passe n°1** (0 km, score 0,822) devant P02 (1,7 km, 0,809). Précision : toujours 10/10 et 28/28.

Avec la note plus importante (`0.50, 0.15, 0.35`) : P02 reste n°1, P04 (12 km mais 4,8/5) monte n°2. Précision : 10/10, mais **25/28** sur les difficiles (H01, H21, H27 changent). Bon exemple à commenter : trop de poids sur la note fait préférer un artisan lointain bien noté.

**À dire :** garder une somme égale à 1 pour que le score reste entre 0 et 1. Le sens reste le plus important, sinon on propose le bon électricien à un client qui cherche un plombier.

## R2. Distance plus ou moins sévère

**Où :** `engine.py`, ligne 26 : `DISTANCE_SCALE_KM = 8.0`.

Plus petit = plus sévère. Avec `3.0` : P01 (0 km) passe devant P02 (1,7 km). Précision inchangée (10/10).

Avec 8 km : 5 km vaut 0,53. Avec 3 km : 5 km ne vaut plus que 0,19.

## R3. Ne pas proposer au-delà de X km

**Où :** `engine.py`. Ajouter une constante sous les réglages :

```python
MAX_DISTANCE_KM = 10      # au-delà : prestataire écarté
```

puis dans `match`, juste après le calcul de la distance :

```python
        dist = haversine_km(lat, lng, p["lat"], p["lng"])
        if dist > MAX_DISTANCE_KM:
            continue
```

**Effet :** « nheb sabbek » à Sahloul ne propose plus P04 (12 km). Précision : 10/10, 28/28, tests 7/7.

**Attention :** si personne n'est dans le rayon, la liste est vide. On peut alors renvoyer un message, juste avant le `return` final :

```python
    if not results:
        return {"demande": text, "aucun": True, "resultats": [],
                "message": "Aucun prestataire disponible dans ce rayon."}
```

## R4. 3 résultats au lieu de 5

`match` a déjà un paramètre `top_k=5` (ligne 147). Pour le choisir en ligne de commande, dans `match.py` :

```python
    parser.add_argument("--top", type=int, default=5, help="nombre de résultats")
    ...
    result = match(args.texte, args.lat, args.lng, top_k=args.top, use_llm=use_llm)
```

Puis : `python match.py "nheb sabbek" 35.836 10.596 --no-llm --top 3`. Pour changer la valeur par défaut partout : `top_k: int = 3` ligne 147.

## R5. Exclure complètement les indisponibles

**Où :** `engine.py`, au début de la boucle de `match` :

```python
    for p in providers:
        if not p["disponible"]:
            continue  # indisponibles exclus
        cat_score = scores[p["categorie"]]
```

**Effet :** précision 10/10 et 28/28, mais le test `test_unavailable_never_first` **échoue**, car il vérifie que P03 reste dans la liste. C'est normal : la règle a changé. Modifier la dernière ligne du test :

```python
    assert all(p["id"] != "P03" for p in result["resultats"])
```

**À dire :** le choix actuel (garder l'indisponible, pénalisé, jamais n°1) laisse au client l'option d'attendre un très bon artisan. Les deux se défendent ; c'est une décision produit.

## R6. Changer la pénalité des indisponibles

`engine.py`, ligne 30 : `UNAVAILABLE_PENALTY = 0.7`. Plus petit = plus pénalisé. La règle « jamais n°1 » est appliquée après le tri (fin de `match`), indépendamment de la pénalité.

## R7. Ajouter un mot au lexique

**Où :** `matching/lexicon.py`, dans la bonne catégorie. Exemple testé : « el 9fal mkasser » (la serrure est cassée) donne aujourd'hui « aucun ». On ajoute « 9fal » (serrure) et « mkasser » (cassé) :

```python
    "Serrurerie": {
        ..., "9fal": 0.9, "mkasser": 0.4,
    },
```

**Effet :** « el 9fal mkasser » → P24, le serrurier (score 0,704). Précision 10/10, 28/28, tests 7/7.

**Choisir le poids :** 1 si le mot suffit à identifier le métier, 0,6 à 0,9 si c'est un indice fort, 0,35 à 0,5 s'il est ambigu.

**Piège :** un mot faible seul ne suffit pas. Avec seulement « mkasser » à 0,4, le score reste sous le seuil « aucun » (0,45) : il faut un indice fort, ou plusieurs faibles qui se combinent.

Une **expression** de plusieurs mots s'écrit avec des espaces, sans apostrophe : `"chasse d eau"`. Les accents ne comptent pas.

Vérifier avec une phrase qui contient le mot, puis les deux évaluations. Pour le site : `python tools/build_site_data.py` (R18).

## R8. Ajouter un nouveau métier

Testé avec un vitrier :

**1.** `matching/lexicon.py`, nouvelle entrée dans `LEXICON` :

```python
    "Vitrerie": {
        "vitrier": 1, "vitrerie": 1, "vitre": 0.9, "vitres": 0.9, "verre": 0.6,
        "carreau casse": 0.9, "zjej": 0.9,
    },
```

**2.** `data/providers.json`, au moins un prestataire avec **exactement** le même nom de catégorie :

```json
{"id": "P29", "categorie": "Vitrerie", "description": "Vitrier, remplacement de vitres, miroirs",
 "quartier": "Khezama", "lat": 35.846, "lng": 10.606, "note": 4.5, "disponible": true}
```

**Effet :** « ma vitre est cassée » → P29 (score 0,835). « zjej mkasser » → P29. Précision 10/10, 28/28, tests 7/7.

**3.** Pour le site : `python tools/build_site_data.py`, puis dans `docs/app.js` ajouter le métier dans `TILES` (ligne 18) et `CAT` (ligne 30), avec une photo `docs/img/vitrerie.webp`.

**Piège :** un nom de catégorie différent entre le lexique et le JSON (accent, apostrophe) provoque une `KeyError` dans `match` (ligne `scores[p["categorie"]]`).

## R9. Ajouter ou modifier un prestataire

`data/providers.json` : copier un objet existant et changer `id`, `categorie`, `description`, `quartier`, `lat`, `lng`, `note`, `disponible`. La **description** compte : ses mots servent à départager les prestataires d'un même métier (`description_score`). Puis `python tools/build_site_data.py` pour le site.

## R10. Refuser un nouveau besoin hors catalogue

`matching/lexicon.py`, ligne 120 : ajouter le mot (sans accent) dans `OUT_OF_SCOPE`, par exemple `"pharmacien"`. Rappel de la règle : le mot déclenche « aucun » seulement si aucune catégorie ne dépasse 0,8 (« mon chien a cassé le robinet » trouve bien un plombier).

## R11. Plus ou moins strict

`engine.py` :

| Constante | Ligne | Plus haut | Plus bas |
|---|---|---|---|
| `NONE_THRESHOLD = 0.45` | 27 | plus souvent « aucun » | propose plus facilement, risque de mauvais métier |
| `UNCLEAR_THRESHOLD = 0.6` | 28 | appelle le LLM plus souvent (coût) | moins d'appels |
| `FUZZY_MIN = 85` | 29 | moins de fautes tolérées | plus de fautes tolérées, plus de faux positifs |

Toujours relancer les deux évaluations : les 4 demandes « AUCUN » des difficiles servent justement à ça.

## R12. Note minimale

```python
MIN_RATING = 4.5          # sous les réglages

        if p["note"] < MIN_RATING:     # au début de la boucle de match
            continue
```

**Effet mesuré :** précision **8/10**. R05 change (P06, noté 4,3, disparaît) et R08 n'a plus aucun menuisier. Bon exemple à commenter : un filtre dur peut vider une catégorie qui n'a qu'un ou deux prestataires. Mieux vaut augmenter le poids de la note (R1) qu'éliminer.

## R13. Demandes urgentes : la distance compte plus

```python
URGENT_WORDS = {"urgent", "urgence", "vite", "daba"}    # sous les réglages
```

Dans `match`, après `words = tokens(normalize(text))` :

```python
    urgent = any(w in URGENT_WORDS for w in words)
```

et à la place de la ligne du score :

```python
        w_rel, w_dist, w_rat = W_RELEVANCE, W_DISTANCE, W_RATING
        if urgent:  # demande urgente : la distance compte plus
            w_rel, w_dist, w_rat = 0.50, 0.40, 0.10
        score = w_rel * relevance + w_dist * proximity + w_rat * rating
```

**Effet :** « plombier » à Sahloul → P02 n°1. « plombier urgent » → **P01 n°1** (0 km). Précision 10/10, 28/28, tests 7/7.

## R14. Ajouter un critère au score (exemple : prix)

1. Ajouter le champ dans chaque prestataire de `providers.json` : `"prix": 40`.
2. Dans `match`, le transformer en score entre 0 et 1 (moins cher = mieux), en tolérant un champ absent :

```python
        price = 1 - min(p.get("prix", 50) / 100, 1)
        score = 0.55 * relevance + 0.25 * proximity + 0.10 * rating + 0.10 * price
```

3. Garder une somme des poids égale à 1, et l'expliquer.
4. Ne pas l'envoyer au LLM sans adapter la vérification : « prix » et « dinar » sont dans `FORBIDDEN`, il faudrait les retirer et ajouter le prix dans `facts(p)`.

## R15. Changer le prompt ou interdire un mot

`matching/explain.py` : `SYSTEM_PROMPT` (ligne 17) pour la consigne, `FORBIDDEN` (ligne 31) pour les mots refusés. Exemple : interdire « meilleur » → ajouter `"meilleur"` au tuple. Le test `test_invented_facts_are_rejected` montre comment vérifier un rejet.

## R16. Changer de LLM

Fichier `.env` (copie de `.env.example`) :

```
LLM_PROVIDER=gemini
LLM_API_KEY=...
LLM_MODEL=gemini-2.5-flash
```

Avec Groq, sans `LLM_MODEL`, le modèle utilisé est `openai/gpt-oss-120b`. Alternatives testables : `openai/gpt-oss-20b` (plus rapide), `qwen/qwen3.8-27b`.

Les adresses et modèles par défaut sont dans `matching/llm.py`, ligne 21. Pour voir les modèles disponibles avec sa clé : `https://api.groq.com/openai/v1/models`. Pour un nouveau fournisseur compatible OpenAI : ajouter une ligne dans `PROVIDERS`.

## R17. Ajouter un test

Dans `tests/test_engine.py`, une fonction qui commence par `test_` :

```python
def test_vitrier():
    assert match("ma vitre est cassée", 35.836, 10.596, use_llm=False)["resultats"][0]["id"] == "P29"
```

Ou une ligne dans `tests/hard_requests.csv` : `H29,fr,ma vitre est cassée,Sahloul,35.836,10.596,P29`.

## R18. Répercuter sur le site

| Ce qui a changé | À faire pour le site |
|---|---|
| lexique, mots ignorés, hors catalogue, prestataires | `python tools/build_site_data.py` |
| une règle ou un réglage du moteur | même changement dans `docs/engine.js` (les poids par défaut sont dans `match`, la ligne `const o = {...}`) |
| dans tous les cas | `python tools/check_parity.py` → 38/38, puis augmenter `?v=` dans `docs/index.html` |

Puis :

```bash
git add -A
git commit -m "Description courte du changement"
git push
```
