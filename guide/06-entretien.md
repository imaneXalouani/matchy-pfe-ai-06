# 6. Préparer l'entretien

Format annoncé : **30 minutes**, à Sahloul ou en visio. Présentation de la solution, puis **une petite modification en direct**. Réponse finale le vendredi 25 décembre.

## Présentation en 5 minutes

| Temps | Contenu | À montrer |
|---|---|---|
| 0:00 | **Le problème** : texte libre, français, darija en lettres latines, fautes, demandes sans nom de métier | 3 exemples de demandes |
| 0:45 | **L'approche** : lexique pondéré + tolérance aux fautes + LLM seulement pour les cas flous | le schéma de la page 3 |
| 1:45 | **La formule** : 0,60 sens + 0,25 distance + 0,15 note ; indisponible × 0,7 et jamais n°1 | l'exemple R01 (P02 contre P01) |
| 2:45 | **Le cas « aucun »** et la **partie LLM** : explications vérifiées, phrase modèle de secours | le test « 15 ans d'expérience » rejeté |
| 3:30 | **Résultats** : 10/10, 28/28, 7 tests, et la limite honnête du 28/28 | `evaluate.py` en direct |
| 4:15 | **Démo du site** : une demande en darija, la carte, le mode expert | le lien GitHub Pages |
| 4:45 | **Limites et suite** : embeddings, poids appris, arabe | |

Phrase d'ouverture possible : « J'ai choisi une approche simple et explicable : un lexique pondéré qui comprend le français, la darija et les fautes, une formule de score justifiée, et un LLM utilisé seulement là où il apporte quelque chose, avec une vérification pour qu'il n'invente rien. »

## Questions probables et réponses

**Pourquoi un lexique et pas un modèle de machine learning ?**
Il n'y a que 10 exemples annotés : un modèle n'aurait rien pour apprendre. Le lexique est rapide, gratuit, et chaque décision s'explique. Le LLM couvre ce que le lexique ne connaît pas. Avec de vraies données, j'ajouterais des embeddings multilingues et j'apprendrais les poids.

**Pourquoi 0,60 / 0,25 / 0,15 ?**
Le sens d'abord : un plombier à 100 m ne sert à rien pour une clim. La distance ensuite, car c'est un service à domicile. La note départage à distance égale. Ces poids donnent 10/10 et 28/28 ; si on met trop de poids sur la note (0,35), on tombe à 25/28 parce qu'un artisan lointain bien noté passe devant.

**Pourquoi une exponentielle pour la distance ?**
Quelques centaines de mètres ne changent presque rien, 15 km changent beaucoup. L'échelle de 8 km correspond à la taille de la zone Sousse, Monastir, Msaken. À 8 km le score vaut 0,37.

**Pourquoi le OU probabiliste ?**
Plusieurs indices moyens (« fuite » et « lavabo ») doivent donner un score fort, sans jamais dépasser 1. Une simple somme dépasserait 1, un maximum ignorerait le deuxième indice.

**Comment le LLM est-il empêché d'inventer ?**
Il ne reçoit que les faits, la consigne interdit prix, expérience, délais, avis ; température 0 ; puis chaque phrase est vérifiée par le code. Un nombre absent des faits ou un mot interdit, et elle est remplacée par une phrase modèle. C'est testé.

**Et si le LLM est en panne ?**
Le moteur fonctionne sans lui : le lexique décide, et les explications viennent des phrases modèles. Testé dans `test_llm_down_falls_back`.

**Combien coûte un appel ?**
Un seul appel groupé pour les 5 explications. Mesuré avec Groq : environ 470 tokens en entrée et 900 en sortie (le modèle raisonne avant de répondre), 1,3 seconde. La classification n'est appelée que pour les demandes floues. `match.py` affiche le temps et les tokens réels de chaque appel. L'offre gratuite de Groq suffit largement.

**Avec 10 000 prestataires ?**
Calculer les scores de catégorie une seule fois par demande (déjà le cas), puis ne parcourir que les prestataires de la catégorie retenue et proches : index par catégorie, puis index géographique (geohash ou arbre). Mettre en cache les réponses LLM des demandes fréquentes.

**La darija en caractères arabes ?**
Pas gérée par le lexique aujourd'hui, seulement par le LLM. Solution : ajouter les mots en arabe au lexique, ou translittérer avant la normalisation.

**Comment avez-vous évalué ?**
Précision top-1 sur les 10 exemples (10/10) et sur 28 demandes difficiles écrites moi-même (28/28), avec 4 cas « aucun ». Le 28/28 est optimiste car écrit en même temps que le lexique : c'est un test de non-régression.

**Les prénoms et les photos du site ?**
Les données n'ont pas de noms : les prénoms sont fictifs, et les photos sont des images d'illustration générées par IA. C'est indiqué sur le site.

**Avez-vous utilisé une IA pour coder ?**
Oui, comme assistant de code, c'est écrit dans le README. Les choix (lexique, seuils, formule, vérification) sont les miens et je les comprends ligne par ligne, ce que la modification en direct permet justement de vérifier.

## La modification en direct : réflexes

1. Reformuler la demande, poser une question si elle est ambiguë (« exclure, ou seulement pénaliser ? »).
2. Annoncer le fichier avant de l'ouvrir : « C'est un réglage, donc en haut de `engine.py`. »
3. Montrer une demande **avant** le changement.
4. Changer le minimum, avec une constante nommée.
5. Relancer la même demande, puis `evaluate.py` sur les deux CSV et `pytest`.
6. Commenter le résultat, y compris si la précision baisse : expliquer pourquoi et proposer une alternative.

Les recettes testées sont dans [la page 5](05-modifier-le-code.md).

## Check-list avant l'entretien

- [ ] `pip install -r requirements.txt` fonctionne sur l'ordinateur utilisé le jour J
- [ ] `.env` rempli avec la clé Groq, et `python match.py "la porte d'entrée ne s'ouvre plus" 35.803 10.606` testé **avec** le LLM
- [ ] Les 4 commandes de base lancées une fois (match, evaluate ×2, pytest)
- [ ] Le site ouvert dans un onglet : https://imanexalouani.github.io/matchy-pfe-ai-06/
- [ ] Le dépôt ouvert dans l'éditeur, `engine.py` affiché sur les réglages
- [ ] Les recettes R1, R3, R5 et R8 refaites une fois à la main, puis annulées avec `git checkout -- .`
- [ ] Connexion et micro testés si visio
