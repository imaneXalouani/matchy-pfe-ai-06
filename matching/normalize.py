"""Nettoyage du texte : minuscules, accents, apostrophes, lettres répétées.

Les chiffres sont gardés car en darija latine ils remplacent des lettres
(3 = ع, 7 = ح, 9 = ق, 5 = خ) : "ysala7", "3andi".
"""
import re
import unicodedata

# ======================================================================
# 1. MOTS IGNORÉS (stopwords français + darija)
# ======================================================================
# Mots trop fréquents pour aider au matching (français + darija).
STOPWORDS = {
    "je", "j", "tu", "il", "elle", "on", "nous", "vous", "ils", "mon", "ma", "mes",
    "ton", "ta", "tes", "son", "sa", "ses", "le", "la", "les", "l", "un", "une", "des",
    "de", "du", "d", "a", "au", "aux", "et", "ou", "en", "dans", "sur", "sous", "pour",
    "par", "avec", "est", "suis", "ai", "as", "ont", "pas", "ne", "plus", "tres", "qui",
    "que", "qu", "c", "ce", "cette", "ca", "y", "besoin", "cherche", "veux", "voudrais",
    "svp", "merci", "bonjour", "salam", "slm", "aslema", "nheb", "n7eb", "nhib", "bech",
    "besh", "fi", "fil", "w", "wa", "el", "l", "mta3i", "mte3i", "3andi", "andi", "ya",
    "barcha", "taw", "chkoun", "chnowa", "ama", "kif", "ken", "ki", "illi", "eli", "li",
}


# ======================================================================
# 2. NETTOYAGE DU TEXTE
# ======================================================================
def strip_accents(text: str) -> str:
    """'Électricité' -> 'Electricite'."""
    decomposed = unicodedata.normalize("NFD", text)
    return "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")


def normalize(text: str) -> str:
    """Texte brut -> texte comparable (sans accents, sans ponctuation)."""
    text = strip_accents(text.lower())
    text = text.replace("’", "'").replace("`", "'")
    text = re.sub(r"[^a-z0-9' ]+", " ", text)      # garde lettres, chiffres, apostrophes
    text = text.replace("'", " ")                   # "l'evier" -> "l evier"
    text = re.sub(r"([a-z])\1{2,}", r"\1\1", text)  # "sabbbbek" -> "sabbek"
    return re.sub(r"\s+", " ", text).strip()


def tokens(text: str) -> list[str]:
    """Mots utiles d'un texte déjà normalisé."""
    return [t for t in text.split() if t not in STOPWORDS and len(t) > 1]
