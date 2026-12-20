"""Moteur de matching : texte libre + position -> 5 meilleurs prestataires.

Étapes :
1. comprendre le besoin : score de chaque catégorie (lexique + fautes tolérées) ;
2. si la demande reste floue, demander la catégorie au LLM (si configuré) ;
3. si rien ne correspond, le dire ;
4. classer les prestataires : pertinence + distance + note, disponibilité.
"""
import json
import math
from pathlib import Path

from rapidfuzz import fuzz

from . import llm
from .lexicon import LEXICON, OUT_OF_SCOPE
from .normalize import normalize, tokens

DATA = Path(__file__).resolve().parent.parent / "data" / "providers.json"

# ======================================================================
# RÉGLAGES : tout ce qu'on peut changer facilement (poids, seuils, pénalité)
# ======================================================================
# Poids de la formule finale (somme = 1).
W_RELEVANCE, W_DISTANCE, W_RATING = 0.60, 0.25, 0.15
DISTANCE_SCALE_KM = 8.0   # à 8 km le score distance vaut 0.37, à 2 km 0.78
NONE_THRESHOLD = 0.45     # en dessous : "aucun prestataire ne correspond"
UNCLEAR_THRESHOLD = 0.6   # en dessous : on demande l'avis du LLM
FUZZY_MIN = 85            # similarité minimale (0-100) pour accepter une faute de frappe
UNAVAILABLE_PENALTY = 0.7

# Lexique normalisé une seule fois : "Électricien" -> "electricien".
LEX = {cat: {normalize(term): w for term, w in terms.items()} for cat, terms in LEXICON.items()}


# ======================================================================
# 1. OUTILS : chargement des données, distance GPS, combinaison d'indices
# ======================================================================
def load_providers(path: Path = DATA) -> list[dict]:
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Distance à vol d'oiseau entre deux points GPS."""
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = math.radians(lat2 - lat1), math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def noisy_or(scores: list[float]) -> float:
    """Combine plusieurs indices : 1 - (1-a)(1-b)... Reste entre 0 et 1,
    plusieurs indices moyens donnent un score plus fort qu'un seul."""
    result = 1.0
    for s in scores:
        result *= 1 - s
    return 1 - result


# ======================================================================
# 2. COMPRENDRE LA DEMANDE : quel métier le client cherche-t-il ?
# ======================================================================
def term_match(term: str, text: str, words: list[str]) -> float:
    """Force (0-1) avec laquelle un terme du lexique apparaît dans la demande."""
    if " " in term:  # expression de plusieurs mots : recherche exacte
        return 1.0 if f" {term} " in f" {text} " else 0.0
    if term in words:
        return 1.0
    if len(term) < 5:  # mots courts : pas de tolérance, trop de faux positifs
        return 0.0
    best = max((fuzz.ratio(term, w) for w in words if len(w) >= 4), default=0)
    return 0.9 * best / 100 if best >= FUZZY_MIN else 0.0


def category_scores(text: str) -> dict[str, float]:
    """Score de 0 à 1 pour chaque catégorie, à partir du texte normalisé."""
    words = tokens(text)
    scores = {}
    for cat, terms in LEX.items():
        hits = [w * term_match(term, text, words) for term, w in terms.items()]
        scores[cat] = noisy_or([h for h in hits if h > 0])
    return scores


def description_score(provider: dict, words: list[str]) -> float:
    """Départage deux prestataires de la même catégorie
    (ex. "panne de courant" -> dépanneur plutôt qu'installateur)."""
    desc_words = tokens(normalize(provider["description"]))
    hits = []
    for w in words:
        best = max((fuzz.ratio(w, d) for d in desc_words), default=0)
        if best >= FUZZY_MIN:
            hits.append(0.5)
    return noisy_or(hits)


# ======================================================================
# 3. RENFORT LLM : seulement quand la demande reste floue
# ======================================================================
def llm_category(raw_text: str) -> tuple[str | None, float]:
    """Demande au LLM la catégorie d'une demande floue. Renvoie (catégorie ou None, confiance)."""
    system = (
        "Tu classes des demandes de clients d'une application de services à domicile en Tunisie. "
        "Les demandes peuvent être en français, en darija tunisienne en lettres latines "
        "(3=ع, 7=ح, 9=ق), avec des fautes. Réponds uniquement en JSON : "
        '{"categorie": "<une catégorie de la liste ou aucun>", "confiance": <0 à 1>}. '
        'Si aucune catégorie ne correspond au besoin, réponds "aucun".'
    )
    user = f"Catégories : {', '.join(LEX)}\nDemande : {raw_text}"
    try:
        answer = llm.chat_json(system, user)
    except Exception as e:
        llm.warn(e)
        return None, 0.0  # LLM indisponible : on garde le résultat du lexique
    cat = answer.get("categorie")
    conf = float(answer.get("confiance", 0) or 0)
    if cat not in LEX:
        return None, conf  # "aucun" ou réponse hors liste
    return cat, min(max(conf, 0.0), 1.0)


# ======================================================================
# 4. DÉCISION : une catégorie claire, ou « aucun prestataire »
# ======================================================================
def understand(raw_text: str, use_llm: bool) -> tuple[dict[str, float], bool]:
    """Scores des catégories + booléen 'aucun prestataire ne convient'."""
    text = normalize(raw_text)
    scores = category_scores(text)
    best = max(scores.values())
    if best < UNCLEAR_THRESHOLD and use_llm and llm.is_configured():
        cat, conf = llm_category(raw_text)
        if cat:
            scores[cat] = max(scores[cat], 0.9 * conf)
        elif conf >= 0.7:  # le LLM est sûr que rien ne convient
            return scores, True
        best = max(scores.values())
    out_of_scope = any(w in OUT_OF_SCOPE for w in tokens(text))
    no_match = best < NONE_THRESHOLD or (out_of_scope and best < 0.8)
    return scores, no_match


# ======================================================================
# 5. CLASSEMENT : score final, tri, règle « indisponible jamais n°1 »
# ======================================================================
def match(text: str, lat: float, lng: float, top_k: int = 5, use_llm: bool = True,
          providers: list[dict] | None = None) -> dict:
    """A1 : renvoie jusqu'à top_k prestataires pertinents, avec score et distance."""
    providers = providers or load_providers()
    scores, no_match = understand(text, use_llm)
    if no_match:
        return {"demande": text, "aucun": True, "resultats": [],
                "message": "Aucun prestataire de notre catalogue ne correspond à cette demande."}

    best = max(scores.values())
    words = tokens(normalize(text))
    results = []
    for p in providers:
        cat_score = scores[p["categorie"]]
        if cat_score < max(0.3, 0.6 * best):  # catégories nettement moins pertinentes : écartées
            continue
        relevance = 0.75 * cat_score + 0.25 * description_score(p, words)
        dist = haversine_km(lat, lng, p["lat"], p["lng"])
        proximity = math.exp(-dist / DISTANCE_SCALE_KM)
        rating = min(max((p["note"] - 3) / 2, 0), 1)  # note 3/5 -> 0, 5/5 -> 1
        score = W_RELEVANCE * relevance + W_DISTANCE * proximity + W_RATING * rating
        if not p["disponible"]:
            score *= UNAVAILABLE_PENALTY
        results.append({**p, "distance_km": round(dist, 1), "pertinence": round(relevance, 2),
                        "score": round(score, 3)})

    results.sort(key=lambda r: r["score"], reverse=True)
    # A2 : un prestataire indisponible ne sort jamais en n°1.
    first_available = next((i for i, r in enumerate(results) if r["disponible"]), None)
    if first_available:
        results.insert(0, results.pop(first_available))
    return {"demande": text, "aucun": False, "resultats": results[:top_k], "message": ""}
