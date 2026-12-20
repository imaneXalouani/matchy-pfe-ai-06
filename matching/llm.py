"""Client LLM minimal (API compatible OpenAI) : Groq, Gemini ou Ollama.

Configuration dans .env (jamais dans le dépôt) :
    LLM_PROVIDER=groq | gemini | ollama
    LLM_API_KEY=...            (inutile pour ollama)
    LLM_MODEL=...              (optionnel, sinon modèle par défaut)
"""
import json
import os
import sys
import time

import requests
from dotenv import load_dotenv

load_dotenv()

# ======================================================================
# 1. FOURNISSEURS : adresse de l'API et modèle par défaut
# ======================================================================
PROVIDERS = {
    "groq": ("https://api.groq.com/openai/v1/chat/completions", "openai/gpt-oss-120b"),
    "gemini": (
        "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
        "gemini-2.5-flash",
    ),
    "ollama": ("http://localhost:11434/v1/chat/completions", "llama3.1"),
}

# Dernier appel : utile pour mesurer le coût (README, partie B2).
LAST_CALL = {"seconds": 0.0, "prompt_tokens": 0, "completion_tokens": 0}


# ======================================================================
# 2. APPEL : envoi du message, réponse JSON, mesure du coût
# ======================================================================
def warn(error: Exception) -> None:
    """Affiche pourquoi l'appel LLM a échoué (clé, modèle retiré, réseau...), sans arrêter le moteur."""
    detail = getattr(getattr(error, "response", None), "text", "") or str(error)
    print(f"[LLM indisponible, repli sur le lexique et les phrases modèles] "
          f"{type(error).__name__}: {detail[:200]}", file=sys.stderr)


def is_configured() -> bool:
    provider = os.getenv("LLM_PROVIDER", "").lower()
    if provider == "ollama":
        return True
    return provider in PROVIDERS and bool(os.getenv("LLM_API_KEY"))


def chat_json(system: str, user: str, timeout: float = 30.0) -> dict:
    """Envoie un message et renvoie la réponse du modèle décodée en JSON."""
    provider = os.getenv("LLM_PROVIDER", "groq").lower()
    url, default_model = PROVIDERS[provider]
    headers = {"Content-Type": "application/json"}
    if os.getenv("LLM_API_KEY"):
        headers["Authorization"] = f"Bearer {os.getenv('LLM_API_KEY')}"
    body = {
        "model": os.getenv("LLM_MODEL", default_model),
        "temperature": 0,  # réponses stables, moins de créativité = moins d'inventions
        "response_format": {"type": "json_object"},
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
    }
    start = time.perf_counter()
    response = requests.post(url, headers=headers, json=body, timeout=timeout)
    response.raise_for_status()
    data = response.json()
    usage = data.get("usage") or {}
    LAST_CALL.update(
        seconds=round(time.perf_counter() - start, 2),
        prompt_tokens=usage.get("prompt_tokens", 0),
        completion_tokens=usage.get("completion_tokens", 0),
    )
    return json.loads(data["choices"][0]["message"]["content"])
