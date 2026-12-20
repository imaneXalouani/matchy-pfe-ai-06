"""Petite API : uvicorn api:app --reload  puis  GET /match?texte=...&lat=...&lng=..."""
from fastapi import FastAPI

from matching.engine import match
from matching.explain import explain

app = FastAPI(title="Matchy+ matching")


@app.get("/match")
def match_endpoint(texte: str, lat: float, lng: float, llm: bool = True) -> dict:
    result = match(texte, lat, lng, use_llm=llm)
    for p, sentence in zip(result["resultats"], explain(result["resultats"], use_llm=llm)):
        p["explication"] = sentence
    return result
