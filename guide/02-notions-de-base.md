# 2. Les notions de base

Chaque notion est expliquée simplement, avec l'endroit du code où elle est utilisée.

## 2.1 Normaliser le texte

**Idée :** rendre deux écritures du même mot identiques avant de comparer.

| Avant | Après |
|---|---|
| `J’ai une fuite d’eau sous l’évier, besoin d’un plombier` | `j ai une fuite d eau sous l evier besoin d un plombier` |
| `ÉLECTRICITÉ !!! sabbbbek` | `electricite sabbek` |

Étapes (`matching/normalize.py`, fonction `normalize`) : minuscules, accents retirés, apostrophes unifiées puis remplacées par un espace, ponctuation supprimée, lettres répétées 3 fois ou plus réduites à 2, espaces en trop supprimés.

Les **chiffres sont gardés** car en darija ils sont des lettres (« ysala7 »).

Ensuite, `tokens` découpe en mots et retire les **mots vides** (stopwords) qui n'aident pas à trouver le métier : « je », « le », « besoin », « nheb », « 3andi »… Exemple : la phrase ci-dessus donne `['fuite', 'eau', 'evier', 'plombier']`.

## 2.2 Le lexique pondéré

**Idée :** pour chaque métier, une liste de mots avec un poids entre 0 et 1 (`matching/lexicon.py`).

* **1,0** : le mot suffit (« plombier », « sabbek », « klimatizeur »).
* **0,6 à 0,9** : indice fort (« fuite » 0,9, « lavabo » 0,8).
* **0,35 à 0,5** : indice faible ou ambigu (« porte » 0,35 : menuisier ou serrurier ?).

Le lexique contient trois sortes de mots : le français, la **darija** en lettres latines (« nejjar », « trisien », « karhba ») et des **symptômes** pour les demandes qui ne nomment pas le métier (« eau partout », « plus de lumière »).

Les expressions de plusieurs mots (« eau partout », « coupure de courant ») sont cherchées telles quelles dans la phrase.

## 2.3 Tolérer les fautes : la similarité de chaînes

**Idée :** mesurer à quel point deux mots se ressemblent, de 0 à 100.

La bibliothèque **RapidFuzz** (`fuzz.ratio`) compte les lettres communes dans le bon ordre :

```
ratio = 2 × (lettres communes dans l'ordre) / (longueur a + longueur b) × 100
```

| Mot écrit | Mot du lexique | Ratio | Accepté ? (seuil 85) |
|---|---|---|---|
| fuitte | fuite | 90,9 | oui |
| klimatizeur | klimatiseur | 90,9 | oui |
| poste | porte | 80,0 | non |

Règles (`engine.py`, fonction `term_match`) :
* mot exact : force 1 ;
* faute tolérée seulement si le mot du lexique a **5 lettres ou plus** (sinon trop de faux positifs : « wc », « pc ») et si le ratio est **≥ 85** (`FUZZY_MIN`) ;
* une faute vaut un peu moins qu'un mot exact : force = 0,9 × ratio / 100.

## 2.4 Combiner plusieurs indices : le OU probabiliste

**Idée :** « fuite » (0,9) et « lavabo » (0,8) ensemble doivent donner plus que chacun seul, sans dépasser 1.

```
noisy_or(a, b, …) = 1 − (1 − a) × (1 − b) × …
```

* fuite 0,9 et lavabo 0,8 : 1 − 0,1 × 0,2 = **0,98**
* deux indices faibles à 0,5 : 1 − 0,5 × 0,5 = **0,75**

Intuition : c'est la probabilité qu'au moins un des indices « ait raison ». Fonction `noisy_or` dans `engine.py`, utilisée pour les catégories et pour le recoupement avec la description.

## 2.5 La distance GPS : formule de haversine

**Idée :** la distance à vol d'oiseau entre deux points (latitude, longitude) sur une sphère de rayon 6 371 km. Fonction `haversine_km` dans `engine.py`.

```
a = sin²(Δlat/2) + cos(lat1) × cos(lat2) × sin²(Δlng/2)
d = 2 × 6371 × arcsin(√a)
```

## 2.6 Transformer la distance en score : décroissance exponentielle

**Idée :** proche = presque 1, loin = presque 0, et les premières centaines de mètres comptent peu.

```
proximité = exp(−distance / 8)
```

| Distance | 0,3 km | 1 km | 2 km | 5 km | 8 km | 12 km | 20 km |
|---|---|---|---|---|---|---|---|
| Proximité | 0,96 | 0,88 | 0,78 | 0,53 | 0,37 | 0,22 | 0,08 |

Le **8** est `DISTANCE_SCALE_KM` : la taille de la zone Sousse, Monastir, Msaken. Plus il est petit, plus la distance devient sévère.

## 2.7 La note

```
score_note = (note − 3) / 2, borné entre 0 et 1
```

3/5 donne 0, 4/5 donne 0,5, 5/5 donne 1. Dans les données, les notes vont de 4,0 à 4,9 : partir de 3 au lieu de 0 fait vraiment ressortir l'écart entre un 4,0 et un 4,9 (0,50 contre 0,95). Un seul prestataire est indisponible : P03.

## 2.8 La formule finale, sur un exemple réel

```
pertinence = 0,75 × score_catégorie + 0,25 × recoupement_description
score      = 0,60 × pertinence + 0,25 × proximité + 0,15 × note
si indisponible : score × 0,7, et jamais classé n°1
```

Demande R01 : « J'ai une fuite d'eau sous l'évier, besoin d'un plombier », client à Khezama.

| | P02 | P01 |
|---|---|---|
| Score catégorie Plomberie | 1,00 | 1,00 |
| Recoupement description | 0,50 | 0,75 |
| Pertinence | 0,875 | 0,94 |
| Distance → proximité | 0,3 km → 0,96 | 1,4 km → 0,84 |
| Note → score note | 4,9 → 0,95 | 4,0 → 0,50 |
| **Score final** | **0,909** | **0,846** |

P02 gagne : un peu moins précis sur la description, mais plus proche et bien mieux noté. C'est la réponse attendue.

## 2.9 LLM, API, JSON

* **LLM** (grand modèle de langage) : `openai/gpt-oss-120b` chez Groq, Gemini, ou un modèle local avec Ollama. Il comprend les demandes que le lexique ne connaît pas.
* **API compatible OpenAI** : les trois fournisseurs acceptent le même format de requête (`/chat/completions`), donc un seul client suffit (`matching/llm.py`).
* **JSON imposé** (`response_format`) : la réponse est un objet structuré, facile à lire par le programme, par exemple `{"categorie": "Serrurerie", "confiance": 0.9}`.
* **Température 0** : réponses stables et moins créatives, donc moins d'inventions.
* **Tokens** : les morceaux de texte facturés. `LAST_CALL` mesure le temps et les tokens de chaque appel.

## 2.10 Ancrage (grounding) : empêcher les inventions

Un LLM peut inventer (« 15 ans d'expérience », « à partir de 30 DT »). Trois protections dans `matching/explain.py` :

1. il ne reçoit **que les faits** du prestataire ;
2. la consigne liste ce qui est interdit ;
3. chaque phrase est **vérifiée** par `is_grounded` : tout nombre absent des faits, tout mot interdit (prix, dinar, expérience, garanti, avis…), ou un indisponible présenté comme disponible, et la phrase est remplacée par une phrase modèle sûre (`template`).

## 2.11 Précision top-1

Pour chaque demande d'un CSV, le premier prestataire renvoyé est-il celui attendu ? Précision = bonnes réponses / total. Une ligne attendue « AUCUN » vérifie le cas où rien ne doit être proposé. Script : `evaluate.py`.
