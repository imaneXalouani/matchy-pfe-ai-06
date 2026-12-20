"""Tests : python -m pytest -q  (aucun appel réseau, le LLM est simulé)."""
from matching import engine, explain, llm
from matching.engine import match

SAHLOUL = (35.836, 10.596)


def test_darija_and_typos():
    assert match("nheb sabek yesla7li el robinet", 35.731, 10.581, use_llm=False)["resultats"][0]["id"] == "P04"
    assert match("j ai une fuitte au lavabo", 35.846, 10.606, use_llm=False)["resultats"][0]["categorie"] == "Plomberie"


def test_no_provider_for_vet():
    result = match("mon chien est malade, il faut un vétérinaire", *SAHLOUL, use_llm=False)
    assert result["aucun"] and result["resultats"] == []


def test_unavailable_never_first():
    # P03 (indisponible) est à 0 km du client, il ne doit quand même pas sortir n°1.
    result = match("plombier urgence chauffe-eau gaz", 35.83605, 10.59652, use_llm=False)
    assert result["resultats"][0]["disponible"] is True
    assert any(p["id"] == "P03" for p in result["resultats"])


def test_llm_rescues_unclear_request(monkeypatch):
    monkeypatch.setattr(llm, "is_configured", lambda: True)
    monkeypatch.setattr(llm, "chat_json", lambda s, u: {"categorie": "Serrurerie", "confiance": 0.9})
    result = match("la porte d'entrée ne s'ouvre plus", 35.803, 10.606)
    assert result["resultats"][0]["id"] == "P24"


def test_llm_says_none(monkeypatch):
    monkeypatch.setattr(llm, "is_configured", lambda: True)
    monkeypatch.setattr(llm, "chat_json", lambda s, u: {"categorie": "aucun", "confiance": 0.95})
    assert match("je veux réserver un billet d'avion", *SAHLOUL)["aucun"]


def test_invented_facts_are_rejected(monkeypatch):
    results = match("fuite sous l'évier", 35.846, 10.606, use_llm=False)["resultats"][:2]
    good = f"Tout près de chez vous ({explain.fr_number(results[0]['distance_km'])} km), spécialiste des fuites, noté 4,9/5."
    bad = "Plombier avec 15 ans d'expérience, à partir de 30 DT."
    monkeypatch.setattr(llm, "is_configured", lambda: True)
    monkeypatch.setattr(llm, "chat_json", lambda s, u: {"explications": [
        {"id": results[0]["id"], "phrase": good}, {"id": results[1]["id"], "phrase": bad}]})
    sentences = explain.explain(results)
    assert sentences[0] == good
    assert sentences[1] == explain.template(results[1])  # phrase inventée remplacée


def test_llm_down_falls_back(monkeypatch):
    def boom(s, u):
        raise TimeoutError
    monkeypatch.setattr(llm, "is_configured", lambda: True)
    monkeypatch.setattr(llm, "chat_json", boom)
    result = match("fuite d'eau", *SAHLOUL)
    assert result["resultats"] and explain.explain(result["resultats"])
