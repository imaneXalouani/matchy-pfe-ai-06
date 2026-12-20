# 3. Le code Python, partie par partie

Le chemin d'une demande dans le code :

```
match.py  ──►  engine.match()
                 │
                 ├─ engine.understand()
                 │     ├─ normalize.normalize()          nettoyage
                 │     ├─ engine.category_scores()       lexique + fautes + OU probabiliste
                 │     ├─ engine.llm_category()          seulement si score < 0,6
                 │     └─ décision « aucun »             seuil 0,45 et OUT_OF_SCOPE
                 │
                 ├─ pour chaque prestataire : pertinence, distance, note → score
                 ├─ tri, puis règle « indisponible jamais n°1 »
                 └─ top 5
               ──►  explain.explain()  ──►  llm.chat_json()  ──►  is_grounded() ou template()
```

Les numéros de ligne correspondent à la version actuelle du dépôt. Dans chaque fichier, des titres en commentaire (`# ===== 1. ... =====`) découpent le code en parties.

---

## 3.1 `matching/normalize.py` : nettoyer le texte

| Ligne | Élément | Rôle |
|---|---|---|
| 13 | `STOPWORDS` | mots ignorés, français et darija (« je », « besoin », « nheb », « 3andi »…) |
| 28 | `strip_accents(text)` | « Électricité » → « Electricite » (décomposition Unicode NFD, on retire les accents) |
| 34 | `normalize(text)` | minuscules, accents, ponctuation, lettres répétées, espaces |
| 44 | `tokens(text)` | découpe en mots, retire les stopwords et les mots d'une lettre |

Le cœur de `normalize` :

```python
text = strip_accents(text.lower())
text = re.sub(r"[^a-z0-9' ]+", " ", text)      # garde lettres, chiffres, apostrophes
text = text.replace("'", " ")                   # "l'evier" -> "l evier"
text = re.sub(r"([a-z])\1{2,}", r"\1\1", text)  # "sabbbbek" -> "sabbek"
```

`([a-z])\1{2,}` veut dire : une lettre suivie d'au moins deux fois la même lettre. On la remplace par deux fois la lettre.

---

## 3.2 `matching/lexicon.py` : le vocabulaire

| Ligne | Élément | Rôle |
|---|---|---|
| 12 | `LEXICON` | dictionnaire `{catégorie: {mot: poids}}`, 16 catégories |
| 120 | `OUT_OF_SCOPE` | besoins hors catalogue : vétérinaire, avocat, médecin, taxi, pizza… |

Extrait :

```python
"Plomberie": {
    "plombier": 1, "sabbek": 1, "fuite": 0.9, "robinet": 0.9, "lavabo": 0.8,
    "eau partout": 0.9, "eau": 0.45, ...
},
```

Les noms des catégories doivent être **exactement** ceux du champ `categorie` dans `data/providers.json` (accents compris : « Électricité », « Garde d’enfants » avec l'apostrophe typographique).

Les accents des mots du lexique sont retirés automatiquement au chargement (ligne 33 de `engine.py`), on peut donc écrire « électricité » ou « electricite ».

---

## 3.3 `matching/engine.py` : le moteur

### Réglages (lignes 22 à 30)

```python
W_RELEVANCE, W_DISTANCE, W_RATING = 0.60, 0.25, 0.15   # poids de la formule (somme = 1)
DISTANCE_SCALE_KM = 8.0     # échelle de la décroissance de distance
NONE_THRESHOLD = 0.45       # sous ce score : « aucun prestataire »
UNCLEAR_THRESHOLD = 0.6     # sous ce score : on demande au LLM
FUZZY_MIN = 85              # similarité minimale pour accepter une faute
UNAVAILABLE_PENALTY = 0.7   # score × 0,7 si indisponible
```

**C'est le premier endroit où regarder** quand on demande de changer le comportement.

Ligne 33 : `LEX`, le lexique avec ses mots déjà normalisés.

### Partie 1 : outils

| Ligne | Fonction | Rôle |
|---|---|---|
| 39 | `load_providers()` | lit `data/providers.json` |
| 44 | `haversine_km(lat1, lng1, lat2, lng2)` | distance à vol d'oiseau en km |
| 53 | `noisy_or(scores)` | combine des indices : 1 − Π(1 − s) |

### Partie 2 : comprendre la demande

**`term_match(term, text, words)` (ligne 65)** : force (0 à 1) d'un mot du lexique dans la demande.

```python
if " " in term:                 # expression : recherche exacte dans la phrase
    return 1.0 if f" {term} " in f" {text} " else 0.0
if term in words:               # mot exact
    return 1.0
if len(term) < 5:               # mot court : pas de tolérance
    return 0.0
best = max(fuzz.ratio(term, w) for w in words if len(w) >= 4)
return 0.9 * best / 100 if best >= FUZZY_MIN else 0.0
```

Les espaces ajoutés autour (`f" {term} "`) obligent l'expression à tomber sur des mots entiers : « eau partout » n'est pas trouvé dans « réseau partout ».

**`category_scores(text)` (ligne 77)** : pour chaque catégorie, multiplie chaque poids par sa force, puis combine avec `noisy_or`. Résultat : `{"Plomberie": 0.97, "Électricité": 0.0, ...}`.

**`description_score(provider, words)` (ligne 87)** : départage deux prestataires d'une même catégorie. Chaque mot de la demande retrouvé (exact ou à 85 près) dans la description du prestataire vaut 0,5, puis OU probabiliste. Exemple : à distance comparable, « coupure de courant » favorise P06 (dépannage) plutôt que P07 (installation).

### Partie 3 : renfort LLM

**`llm_category(raw_text)` (ligne 102)** : envoie au LLM la demande brute et la liste des catégories. Réponse attendue : `{"categorie": "...", "confiance": 0..1}`, ou `"aucun"`.
* Si le LLM plante (réseau, clé, modèle retiré) : `llm.warn` affiche la raison dans le terminal, on renvoie `(None, 0)` et le moteur continue avec le lexique seul.
* Si la catégorie n'existe pas dans la liste : ignorée.

### Partie 4 : décision

**`understand(raw_text, use_llm)` (ligne 127)** renvoie `(scores, aucun)` :

1. normalise et calcule les scores ;
2. si le meilleur score est < 0,6 et que le LLM est configuré : le LLM donne son avis. Sa catégorie reçoit `max(score actuel, 0,9 × confiance)` (ligne 135). S'il dit « aucun » avec une confiance ≥ 0,7, on s'arrête (ligne 136) ;
3. ligne 140 : « aucun » si le meilleur score < 0,45, **ou** si un mot hors catalogue est présent et qu'aucune catégorie ne dépasse 0,8.

Pourquoi « et < 0,8 » : « mon chien a cassé le robinet » contient « chien » mais demande clairement un plombier.

### Partie 5 : classement

**`match(text, lat, lng, top_k=5, use_llm=True, providers=None)` (ligne 147)** :

```python
if cat_score < max(0.3, 0.6 * best):      # ligne 161 : métiers sans rapport écartés
    continue
relevance = 0.75 * cat_score + 0.25 * description_score(p, words)
dist = haversine_km(lat, lng, p["lat"], p["lng"])
proximity = math.exp(-dist / DISTANCE_SCALE_KM)
rating = min(max((p["note"] - 3) / 2, 0), 1)
score = W_RELEVANCE * relevance + W_DISTANCE * proximity + W_RATING * rating
if not p["disponible"]:
    score *= UNAVAILABLE_PENALTY
```

Puis tri décroissant. Enfin la règle A2 : le premier prestataire disponible est remonté en tête. Un indisponible reste dans la liste (le client peut attendre), mais jamais n°1. Retour : `{"demande", "aucun", "resultats": [... top_k ...], "message"}`, chaque résultat avec `distance_km`, `pertinence` et `score`.

---

## 3.4 `matching/llm.py` : parler au LLM

| Ligne | Élément | Rôle |
|---|---|---|
| 21 | `PROVIDERS` | adresse et modèle par défaut de Groq, Gemini, Ollama |
| 31 | `LAST_CALL` | temps, tokens d'entrée et de sortie du dernier appel (coût, partie B2) |
| 37 | `warn(error)` | affiche pourquoi l'appel a échoué (clé, modèle retiré, réseau) sans arrêter le moteur |
| 44 | `is_configured()` | vrai si `.env` contient un fournisseur et une clé (Ollama n'a pas besoin de clé) |
| 51 | `chat_json(system, user)` | envoie le message, température 0, JSON imposé, renvoie un dictionnaire |

La clé est lue dans `.env` (`LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL` facultatif). Modèle Groq par défaut : `openai/gpt-oss-120b` (Groq a retiré `llama-3.3-70b-versatile` en 2026 ; si un modèle disparaît, le message de `warn` le dit et il suffit de mettre un autre nom dans `LLM_MODEL`). `.env` n'est jamais commité (`.gitignore`) ; `.env.example` montre le format.

---

## 3.5 `matching/explain.py` : les phrases d'explication

| Ligne | Élément | Rôle |
|---|---|---|
| 17 | `SYSTEM_PROMPT` | consigne : une phrase de 25 mots max, uniquement les faits, rien d'inventé, JSON |
| 31 | `FORBIDDEN` | mots qui trahissent une invention : prix, tarif, dinar, expérience, garanti, avis, minutes… |
| 38 | `fr_number(x)` | 4.9 → « 4,9 » |
| 43 | `facts(p)` | les seuls champs envoyés au LLM : id, distance, quartier, description, note, disponible |
| 49 | `template(p)` | phrase de secours construite seulement avec les données |
| 65 | `is_grounded(sentence, fact)` | vérifie la phrase du LLM |
| 83 | `explain(results, use_llm)` | une phrase par prestataire, dans l'ordre du classement |

`is_grounded` rejette la phrase si : un nombre n'apparaît pas dans les faits (« 15 ans », « 30 DT ») ; un mot interdit apparaît ; le prestataire est indisponible et la phrase ne le dit pas ; la phrase est vide ou dépasse 35 mots.

`explain` fait **un seul appel** pour les 5 prestataires (moins cher et plus rapide), puis garde chaque phrase vérifiée ou la remplace par `template`. Si le LLM est absent ou en panne : toutes les phrases viennent de `template`, le programme fonctionne quand même.

Exemple de phrase modèle :
> Tout près de chez vous (0,3 km, Khezama), installation sanitaire, fuites, noté 4,9/5.

---

## 3.6 Les scripts à la racine

**`match.py`** : ligne de commande.

```bash
python match.py "texte" LAT LNG [--no-llm]
```

Affiche pour chaque résultat : rang, id, catégorie, score, distance, note, `[indisponible]` si besoin, puis la phrase d'explication, et le coût du dernier appel LLM.

**`evaluate.py`** : précision top-1 sur n'importe quel CSV avec les colonnes `id, texte, lat, lng, attendu_top1`. Ligne `OK` ou `XX` par demande, puis le total.

**`api.py`** : API FastAPI. `uvicorn api:app --reload`, puis `GET /match?texte=...&lat=...&lng=...&llm=true`. Renvoie le JSON de `match` avec une `explication` par prestataire. CORS ouvert pour que le site puisse l'appeler (`ALLOWED_ORIGINS`).

---

## 3.7 Les tests : `tests/test_engine.py`

| Test | Ce qu'il vérifie |
|---|---|
| `test_darija_and_typos` | darija (« sabek », « yesla7li ») et faute (« fuitte ») bien compris |
| `test_no_provider_for_vet` | vétérinaire → « aucun » |
| `test_unavailable_never_first` | P03, indisponible et à 0 km, n'est pas n°1 mais reste dans la liste |
| `test_llm_rescues_unclear_request` | LLM simulé : « la porte d'entrée ne s'ouvre plus » → serrurier P24 |
| `test_llm_says_none` | LLM simulé qui répond « aucun » → « aucun » |
| `test_invented_facts_are_rejected` | « 15 ans d'expérience, 30 DT » est rejeté et remplacé |
| `test_llm_down_falls_back` | LLM en panne → le moteur répond quand même |

Le LLM est **simulé** avec `monkeypatch` (on remplace `llm.chat_json` par une petite fonction) : les tests ne dépendent ni du réseau ni d'une clé.

---

## 3.8 Les données

**`data/providers.json`**, un objet par prestataire :

```json
{"id": "P01", "categorie": "Plomberie",
 "description": "Plomberie, fuite d’eau, chauffe-eau, débouchage",
 "quartier": "Sahloul", "lat": 35.83571, "lng": 10.59636,
 "note": 4.0, "disponible": true}
```

**`data/requests.csv`** : `id, langue, texte, quartier_client, lat, lng, attendu_top1`.

**`tests/hard_requests.csv`** : même format, 28 demandes, dont 4 où la bonne réponse est `AUCUN`.
