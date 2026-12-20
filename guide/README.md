# Guide du projet Matchy+ (test PFE-AI-06)

**Version PDF : [Guide_Matchy_PFE-AI-06.pdf](Guide_Matchy_PFE-AI-06.pdf)** (30 pages, même contenu).

Ce dossier explique tout le projet : la démarche, les notions de base, le code fichier par fichier, le site web, et surtout **où aller et quoi changer** quand une modification est demandée.

| # | Page | À lire pour… |
|---|---|---|
| 1 | [La démarche](01-demarche.md) | comprendre le problème, les étapes suivies et les résultats |
| 2 | [Les notions de base](02-notions-de-base.md) | normalisation, similarité de chaînes, OU probabiliste, haversine, LLM, JSON |
| 3 | [Le code Python, partie par partie](03-code-python.md) | chaque fichier, chaque fonction, chaque réglage |
| 4 | [Le site web](04-site-web.md) | `docs/` : comment le site reproduit le moteur dans le navigateur |
| 5 | [Modifier le code : recettes](05-modifier-le-code.md) | « si on me demande X » : fichier, ligne, changement, vérification |
| 6 | [Préparer l'entretien](06-entretien.md) | présentation en 5 minutes, questions probables, check-list |

## Carte rapide : où se trouve quoi

```
match.py              ligne de commande : une demande -> top 5 + explications
evaluate.py           précision top-1 sur un fichier CSV
api.py                petite API web (FastAPI) : GET /match
matching/
  normalize.py        nettoyage du texte (accents, ponctuation, lettres répétées)
  lexicon.py          vocabulaire par métier (FR + darija + symptômes), besoins hors catalogue
  engine.py           RÉGLAGES en haut, puis : comprendre, décider « aucun », classer
  llm.py              appel au LLM (Groq, Gemini ou Ollama), réponse JSON
  explain.py          phrases d'explication + vérification anti-invention
data/
  providers.json      les 28 prestataires
  requests.csv        les 10 demandes d'exemple fournies
tests/
  test_engine.py      7 tests automatiques (LLM simulé, sans réseau)
  hard_requests.csv   28 demandes difficiles
tools/
  build_site_data.py  régénère docs/data.js après une modification du lexique ou des données
  check_parity.py     vérifie que le site et le Python donnent les mêmes classements
docs/                 le site web (GitHub Pages)
guide/                ce guide
```

## Les 4 commandes à connaître par cœur

```bash
python match.py "il y a de l'eau partout dans ma cuisine" 35.836 10.596 --no-llm
python evaluate.py data/requests.csv --no-llm
python -m pytest -q
python tools/check_parity.py
```

Après **chaque** modification : relancer `evaluate.py` sur les deux CSV et `pytest`. Si le changement touche le lexique, les prestataires ou une règle du moteur, relancer aussi `tools/build_site_data.py` et `tools/check_parity.py` pour garder le site à jour.
