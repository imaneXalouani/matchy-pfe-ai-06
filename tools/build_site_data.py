"""Régénère docs/data.js à partir de matching/lexicon.py, matching/normalize.py et data/providers.json.

À lancer après TOUTE modification du lexique, des mots ignorés ou des prestataires,
pour que le site web utilise les mêmes données que la version Python :
    python tools/build_site_data.py
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from matching.engine import LEX, load_providers  # noqa: E402  (LEX = lexique déjà normalisé)
from matching.lexicon import OUT_OF_SCOPE  # noqa: E402
from matching.normalize import STOPWORDS  # noqa: E402


def dump(x) -> str:
    return json.dumps(x, ensure_ascii=False)


def main() -> None:
    lines = [
        "// Généré depuis matching/lexicon.py et data/providers.json (même moteur que la version Python)",
        "// Ne pas modifier à la main : python tools/build_site_data.py",
        f"const LEX={dump(LEX)};",
        f"const OUT_OF_SCOPE=new Set({dump(sorted(OUT_OF_SCOPE))});",
        f"const STOPWORDS=new Set({dump(sorted(STOPWORDS))});",
        f"const PROVIDERS={dump(load_providers())};",
    ]
    out = ROOT / "docs" / "data.js"
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"{out.relative_to(ROOT)} régénéré : {len(LEX)} catégories, {len(load_providers())} prestataires")


if __name__ == "__main__":
    main()
