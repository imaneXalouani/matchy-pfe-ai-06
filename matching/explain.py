"""Partie B : une phrase d'explication par prestataire, générée par le LLM.

Contre les inventions :
1. le LLM ne reçoit QUE les faits du prestataire (pas de champ libre à compléter) ;
2. consigne explicite + température 0 ;
3. chaque phrase est vérifiée : un chiffre absent des faits = phrase rejetée,
   remplacée par une phrase modèle construite uniquement à partir des données.
"""
import json
import re

from . import llm

# ======================================================================
# 1. PROMPT ENVOYÉ AU LLM (ce qu'il a le droit de dire)
# ======================================================================
SYSTEM_PROMPT = (
    "Tu écris, pour chaque prestataire, UNE phrase courte en français (max 25 mots) qui "
    "explique au client pourquoi il lui est proposé. Utilise UNIQUEMENT les faits fournis "
    "(distance_km, quartier, description, note, disponible). N'invente rien : pas de prix, "
    "pas d'années d'expérience, pas de délai, pas de diplôme, pas d'avis client. "
    "Écris les nombres exactement comme fournis, avec une virgule décimale. "
    "Si disponible vaut false, dis qu'il est actuellement indisponible. "
    'Réponds en JSON : {"explications": [{"id": "...", "phrase": "..."}]}.'
)

# ======================================================================
# 2. GARDE-FOUS : mots interdits
# ======================================================================
# Mots qui trahissent une information inventée.
FORBIDDEN = ("prix", "tarif", "dinar", " dt", "€", "ans d", "expérience", "garanti",
             "avis", "diplôm", "certifi", "minutes", "heures")


# ======================================================================
# 3. FAITS ET PHRASE DE SECOURS (sans LLM, zéro invention)
# ======================================================================
def fr_number(x: float) -> str:
    """4.9 -> '4,9'."""
    return f"{x:.1f}".replace(".", ",")


def facts(p: dict) -> dict:
    return {"id": p["id"], "distance_km": fr_number(p["distance_km"]), "quartier": p["quartier"],
            "description": p["description"], "note": fr_number(p["note"]),
            "disponible": p["disponible"]}


def template(p: dict) -> str:
    """Phrase de secours, construite seulement avec les données (zéro invention)."""
    d = p["distance_km"]
    if d < 8:
        label = "Tout près de chez vous" if d < 2 else "Proche de chez vous"
        where = f"{label} ({fr_number(d)} km, {p['quartier']})"
    else:
        where = f"À {fr_number(d)} km ({p['quartier']})"
    speciality = ", ".join(p["description"].split(", ")[:2]).lower()
    status = "" if p["disponible"] else ", actuellement indisponible"
    return f"{where}, {speciality}, noté {fr_number(p['note'])}/5{status}."


# ======================================================================
# 4. VÉRIFICATION : la phrase du LLM est-elle fidèle aux faits ?
# ======================================================================
def is_grounded(sentence: str, fact: dict) -> bool:
    """Vrai si la phrase ne contient que des chiffres et infos présents dans les faits."""
    allowed_text = " ".join(str(v) for v in fact.values()) + " 5"  # "/5" de la note
    allowed_numbers = set(re.findall(r"\d+(?:,\d+)?", allowed_text))
    for number in re.findall(r"\d+(?:[.,]\d+)?", sentence):
        if number.replace(".", ",") not in allowed_numbers:
            return False
    lowered = sentence.lower()
    if any(word in lowered for word in FORBIDDEN):
        return False
    if fact["disponible"] is False and "indisponible" not in lowered:
        return False
    return 0 < len(sentence.split()) <= 35


# ======================================================================
# 5. POINT D'ENTRÉE : une phrase par prestataire
# ======================================================================
def explain(results: list[dict], use_llm: bool = True) -> list[str]:
    """Une phrase par prestataire, dans le même ordre que results."""
    if not results:
        return []
    fallback = [template(p) for p in results]
    if not (use_llm and llm.is_configured()):
        return fallback
    fact_list = [facts(p) for p in results]
    try:
        answer = llm.chat_json(SYSTEM_PROMPT, json.dumps(fact_list, ensure_ascii=False))
        by_id = {e.get("id"): e.get("phrase", "") for e in answer.get("explications", [])}
    except Exception as e:
        llm.warn(e)
        return fallback
    sentences = []
    for fact, backup in zip(fact_list, fallback):
        sentence = (by_id.get(fact["id"]) or "").strip()
        sentences.append(sentence if is_grounded(sentence, fact) else backup)
    return sentences
