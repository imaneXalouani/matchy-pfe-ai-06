"""Vérifie que le site (docs/engine.js) et le moteur Python donnent les mêmes classements.

    python tools/check_parity.py        (nécessite Node.js)

Utile après une modification du moteur : si on change une règle dans engine.py,
il faut faire la même chose dans docs/engine.js, puis lancer ce script.
"""
import csv
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from matching.engine import load_providers, match  # noqa: E402

FILES = [ROOT / "data" / "requests.csv", ROOT / "tests" / "hard_requests.csv"]


def main() -> None:
    rows = []
    for f in FILES:
        with open(f, encoding="utf-8") as fh:
            rows += [{"id": r["id"], "texte": r["texte"], "lat": float(r["lat"]), "lng": float(r["lng"])}
                     for r in csv.DictReader(fh)]
    providers = load_providers()
    py = {}
    for r in rows:
        res = match(r["texte"], r["lat"], r["lng"], use_llm=False, providers=providers)
        py[r["id"]] = ["AUCUN"] if res["aucun"] else [f"{p['id']}:{p['score']:.3f}" for p in res["resultats"]]
    js = json.loads(subprocess.run(["node", str(ROOT / "tools" / "parity.js")], input=json.dumps(rows),
                                   capture_output=True, text=True, check=True).stdout)
    diffs = [k for k in py if py[k] != js.get(k)]
    for k in diffs:
        print(f"DIFFÉRENCE {k}\n  python : {py[k]}\n  site   : {js.get(k)}")
    print(f"{len(rows) - len(diffs)}/{len(rows)} demandes identiques entre Python et le site")
    sys.exit(1 if diffs else 0)


if __name__ == "__main__":
    main()
