"""A5 : python evaluate.py requests.csv [--no-llm]
Affiche le top-1 accuracy sur n'importe quel CSV au même format.
Une ligne attendue "AUCUN" (ou vide) teste le cas où rien ne convient."""
import argparse
import csv

from matching.engine import load_providers, match


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("csv_path")
    parser.add_argument("--no-llm", action="store_true")
    args = parser.parse_args()

    providers = load_providers()
    correct = total = 0
    with open(args.csv_path, encoding="utf-8") as f:
        for row in csv.DictReader(f):
            result = match(row["texte"], float(row["lat"]), float(row["lng"]),
                           use_llm=not args.no_llm, providers=providers)
            got = result["resultats"][0]["id"] if result["resultats"] else "AUCUN"
            expected = (row.get("attendu_top1") or "AUCUN").strip().upper()
            ok = got == expected
            correct += ok
            total += 1
            print(f"{'OK ' if ok else 'XX '} {row['id']:<4} attendu {expected:<6} obtenu {got:<6} "
                  f"| {row['texte']}")
    print(f"\nTop-1 accuracy : {correct}/{total} = {correct / total:.0%}")


if __name__ == "__main__":
    main()
