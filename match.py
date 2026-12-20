"""Ligne de commande : python match.py "texte de la demande" LAT LNG [--no-llm]"""
import argparse

from matching import llm
from matching.engine import match
from matching.explain import explain


def main() -> None:
    parser = argparse.ArgumentParser(description="Trouver les meilleurs prestataires Matchy+")
    parser.add_argument("texte")
    parser.add_argument("lat", type=float)
    parser.add_argument("lng", type=float)
    parser.add_argument("--no-llm", action="store_true", help="lexique seul, sans appel LLM")
    args = parser.parse_args()

    use_llm = not args.no_llm
    result = match(args.texte, args.lat, args.lng, use_llm=use_llm)
    if result["aucun"]:
        print(result["message"])
        return
    sentences = explain(result["resultats"], use_llm=use_llm)
    for rank, (p, sentence) in enumerate(zip(result["resultats"], sentences), start=1):
        state = "" if p["disponible"] else "  [indisponible]"
        print(f"{rank}. {p['id']} {p['categorie']} | score {p['score']:.3f} | "
              f"{p['distance_km']} km | {p['note']}/5{state}")
        print(f"   {sentence}")
    if use_llm and llm.is_configured():
        c = llm.LAST_CALL
        print(f"\n(dernier appel LLM : {c['seconds']} s, "
              f"{c['prompt_tokens']} + {c['completion_tokens']} tokens)")


if __name__ == "__main__":
    main()
