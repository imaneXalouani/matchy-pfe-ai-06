"""Petite API : uvicorn api:app --reload  puis  GET /match?texte=...&lat=...&lng=..."""
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from matching.engine import match
from matching.explain import explain

app = FastAPI(title="Matchy+ matching")
# Le site web (docs/) appelle cette API depuis un autre domaine : on l'autorise.
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("ALLOWED_ORIGINS", "*").split(","),
                   allow_methods=["GET"], allow_headers=["*"])


@app.get("/match")
def match_endpoint(texte: str, lat: float, lng: float, llm: bool = True) -> dict:
    result = match(texte, lat, lng, use_llm=llm)
    for p, sentence in zip(result["resultats"], explain(result["resultats"], use_llm=llm)):
        p["explication"] = sentence
    return result
