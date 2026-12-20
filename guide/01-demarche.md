# 1. La démarche

## Le problème

Matchy+ met en relation des clients et des prestataires de services à domicile autour de Sousse (plombiers, électriciens, femmes de ménage, profs particuliers…). Un client écrit son besoin **en texte libre** et donne sa position GPS. Le programme doit renvoyer **jusqu'à 5 prestataires** pertinents, proches et bien notés.

La difficulté vient du texte :

| Type de demande | Exemple |
|---|---|
| Français correct | « J'ai une fuite d'eau sous l'évier, besoin d'un plombier » |
| Darija tunisienne en lettres latines | « nheb sabbek fi msaken, 3andi mochkla fil robinet » |
| Fautes de frappe | « j ai une fuitte au niveau du lavabo urgen » |
| Sans nom de métier (symptôme) | « il y a de l'eau partout dans ma cuisine » |
| Besoin hors catalogue | « mon chien est malade, il faut un vétérinaire » |

En darija écrite, des chiffres remplacent des lettres arabes : **3 = ع, 7 = ح, 9 = ق, 5 = خ** (« ysala7 », « 3andi »).

## Ce qui est demandé (et où c'est fait)

| Partie | Exigence | Où |
|---|---|---|
| A1 | Texte + position → top 5 avec score et distance | `matching/engine.py`, fonction `match` |
| A2 | Un prestataire indisponible n'est jamais n°1 | fin de `match` |
| Formule | Score combinant sens, distance, note, justifié | réglages en haut de `engine.py`, README |
| A4 | Dire « aucun prestataire » quand rien ne convient | `understand` + `OUT_OF_SCOPE` dans `lexicon.py` |
| A5 | Mesurer la précision top-1 sur un CSV | `evaluate.py` |
| B1 | Une phrase d'explication par prestataire, rédigée par un LLM, sans invention | `matching/explain.py` |
| B2 | Coût d'un appel LLM | `matching/llm.py` (`LAST_CALL`), affiché par `match.py` |

## Les étapes suivies

1. **Lire les données.** 28 prestataires dans 16 catégories (`data/providers.json`), 10 demandes d'exemple avec la bonne réponse (`data/requests.csv`). Plusieurs catégories n'ont qu'un seul prestataire (serrurier, photographe, jardinier…).
2. **Choisir une approche simple et explicable.** Un lexique pondéré par métier, plutôt qu'un modèle entraîné : il n'y a que 10 exemples annotés, un modèle appris n'aurait rien pour apprendre. Le lexique est lisible, rapide, et chaque décision s'explique.
3. **Nettoyer le texte** pour que « Électricité », « electricite » et « ÉLECTRICITÉ » deviennent identiques, et que « sabbbbek » devienne « sabbek ».
4. **Tolérer les fautes** avec une mesure de similarité de chaînes (RapidFuzz) : « fuitte » est reconnu comme « fuite ».
5. **Combiner les indices** (« fuite » + « lavabo ») avec un OU probabiliste : plusieurs indices moyens donnent un score fort.
6. **Gérer les demandes floues avec un LLM**, seulement quand le lexique n'est pas sûr (score < 0,6). Le LLM choisit une catégorie ou répond « aucun ».
7. **Classer** avec une formule : 60 % le sens, 25 % la distance, 15 % la note. Pénalité de 30 % pour un indisponible, qui ne sort jamais en tête.
8. **Écrire les explications avec le LLM**, puis **vérifier chaque phrase** : un chiffre absent des données, ou un mot comme « prix » ou « expérience », et la phrase est remplacée par une phrase modèle construite avec les données.
9. **Tester** : 7 tests automatiques, 28 demandes difficiles écrites à la main, et la précision sur les 10 exemples.
10. **Bonus : un site web** qui fait tourner le même moteur dans le navigateur, avec une carte, des réglages en direct et l'évaluation intégrée.

## Résultats

| Jeu de test | Précision top-1 (sans LLM) |
|---|---|
| `data/requests.csv` : 10 exemples fournis | **10/10** |
| `tests/hard_requests.csv` : 28 demandes difficiles | **28/28** |
| Tests automatiques `pytest` | **7/7** |
| Site web contre Python, 38 demandes | **38/38 identiques** |

À dire honnêtement : les 28 demandes difficiles ont été écrites en même temps que le lexique, ce chiffre est donc optimiste. Il sert de test de non-régression. Le vrai test, ce sont les demandes cachées de l'entreprise.

## Les 3 limites connues

1. **Lexique écrit à la main** : un mot absent n'est compris que par le LLM. Sans LLM, « la porte d'entrée ne s'ouvre plus » donne « aucun » (« porte » est ambigu entre menuisier et serrurier).
2. **Darija en caractères arabes** : seul le LLM peut la comprendre.
3. **Distance à vol d'oiseau**, sans routes ni zone d'intervention ; la disponibilité est un simple oui/non, sans créneaux.

## Avec plus de temps

* Des **embeddings multilingues** (par exemple `paraphrase-multilingual-MiniLM`) pour comparer le sens de la demande aux descriptions, en complément du lexique.
* **Apprendre les poids** de la formule sur de vraies demandes annotées.
* Enrichir le lexique automatiquement avec les demandes où le LLM a dû intervenir, et mettre ces réponses en cache.
