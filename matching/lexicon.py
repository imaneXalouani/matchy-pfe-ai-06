"""Vocabulaire par catégorie : français, darija tunisienne en lettres latines,
et symptômes (demandes qui ne nomment pas le métier).

Chaque terme a un poids : 1.0 = le terme suffit à identifier le métier,
0.6 = indice fort, 0.35 = indice faible (ex. "porte" peut être menuisier ou serrurier).
Les accents sont retirés automatiquement au chargement.
"""

# ======================================================================
# 1. VOCABULAIRE PAR MÉTIER (ajouter un mot ou un métier ici)
# ======================================================================
LEXICON: dict[str, dict[str, float]] = {
    "Plomberie": {
        "plombier": 1, "plomberie": 1, "plomb": 0.6, "sabbek": 1, "sabbak": 1, "sbabek": 1,
        "sabek": 1, "fuite": 0.9, "fuit": 0.8, "robinet": 0.9, "robinetterie": 0.9,
        "evier": 0.8, "lavabo": 0.8, "wc": 0.8, "toilette": 0.7, "toilettes": 0.7,
        "chasse d eau": 0.9, "canalisation": 0.9, "tuyau": 0.8, "tuyaux": 0.8,
        "bouche": 0.5, "debouchage": 0.9, "deboucher": 0.9, "chauffe eau": 0.9,
        "sakhan": 0.8, "sakhana": 0.8, "douche": 0.6, "inondation": 0.8, "inonde": 0.8,
        "degat des eaux": 0.9, "eau partout": 0.9, "de l eau": 0.5, "eau": 0.45,
        "ma yjich": 0.4, "tgattar": 0.7, "ytgattar": 0.7, "goutte": 0.6, "sanitaire": 0.8,
    },
    "Électricité": {
        "electricien": 1, "electricite": 1, "electrique": 0.9, "trisien": 1, "tricien": 1,
        "triciti": 1, "trisiti": 1, "kahraba": 1, "dhaw": 0.9, "dhaou": 0.9, "courant": 0.9,
        "coupure": 0.7, "coupure de courant": 1, "panne de courant": 1, "plus de lumiere": 0.9,
        "prise": 0.8, "prises": 0.8, "disjoncteur": 1, "disjoncte": 1, "compteur": 0.7,
        "steg": 0.9, "lampe": 0.6, "ampoule": 0.6, "eclairage": 0.8, "lumiere": 0.6,
        "cable": 0.5, "fil electrique": 0.9, "court circuit": 1, "interrupteur": 0.8,
        "domotique": 0.9, "tableau electrique": 1, "mchet edhaw": 1, "tayeh dhaw": 1,
    },
    "Climatisation": {
        "climatiseur": 1, "climatisation": 1, "clim": 1, "klim": 1, "klimatizeur": 1,
        "klimatiseur": 1, "climatizeur": 1, "kilimatizeur": 1, "split": 0.8,
        "refroidit": 0.8, "refroidir": 0.7, "froid": 0.4, "recharge gaz": 0.8,
        "chauffage": 0.7, "chauffage central": 1, "radiateur": 0.6, "chaudiere": 0.7,
        "barred": 0.4, "s5ana": 0.4, "skhana": 0.4, "climatise": 0.8,
    },
    "Menuiserie": {
        "menuisier": 1, "menuiserie": 1, "nejjar": 1, "najjar": 1, "nijjar": 1,
        "bois": 0.7, "placard": 0.9, "armoire": 0.8, "dressing": 0.8, "porte": 0.35,
        "cuisine sur mesure": 0.9, "meuble sur mesure": 0.9, "fenetre": 0.6, "fenetres": 0.6,
        "volet": 0.8, "volets": 0.8, "aluminium": 0.8, "alu": 0.7, "baie vitree": 0.9,
        "chobbek": 0.7, "chobbak": 0.7, "parquet": 0.6, "etagere": 0.6,
    },
    "Peinture": {
        "peintre": 1, "peinture": 1, "peindre": 1, "repeindre": 1, "dahhen": 1, "dahan": 1,
        "dhen": 0.9, "boya": 0.9, "mur": 0.4, "murs": 0.4, "facade": 0.7, "enduit": 0.8,
        "etancheite": 0.8, "humidite": 0.5, "infiltration": 0.5, "decoration": 0.5,
        "plafond": 0.4, "tache": 0.3,
    },
    "Ménage": {
        "menage": 1, "femme de menage": 1, "nettoyage": 1, "nettoyer": 0.9, "ndhif": 0.9,
        "ndhafa": 0.9, "tandhif": 0.9, "khadama": 0.9, "aide menagere": 1, "vitres": 0.6,
        "tapis": 0.6, "zarbiya": 0.6, "poussiere": 0.6, "sale": 0.5, "propre": 0.4,
        "nadhef": 0.9, "nadhfa": 0.9,
    },
    "Cours particuliers": {
        "cours": 0.9, "prof": 0.9, "professeur": 0.9, "enseignant": 0.9, "maths": 0.9,
        "math": 0.9, "mathematiques": 0.9, "physique": 0.8, "bac": 0.8, "college": 0.6,
        "anglais": 0.8, "francais": 0.6, "soutien scolaire": 1, "etude": 0.6, "9raya": 0.8,
        "qraya": 0.8, "examen": 0.6, "concours": 0.5, "lessons": 0.8, "lecon": 0.7,
    },
    "Mécanique auto": {
        "mecanicien": 1, "mecanique": 0.9, "voiture": 0.9, "karhba": 1, "karahba": 1,
        "vidange": 1, "frein": 0.9, "freins": 0.9, "batterie": 0.6, "pneu": 0.9,
        "pneus": 0.9, "moteur": 0.8, "garage": 0.8, "auto": 0.6, "diagnostic": 0.5,
        "demarre": 0.8, "demarre pas": 1, "ma t9omch": 0.6,
    },
    "Photographie": {
        "photographe": 1, "photo": 0.8, "photos": 0.8, "tsawer": 0.9, "taswira": 0.8,
        "mariage": 0.5, "3ers": 0.5, "fiancailles": 0.5, "khotba": 0.5, "evenement": 0.4,
        "shooting": 0.9, "video": 0.5, "filmer": 0.7,
    },
    "Coiffure à domicile": {
        "coiffeuse": 1, "coiffure": 1, "coiffeur": 1, "brushing": 1, "maquillage": 0.9,
        "machta": 1, "mashta": 1, "cheveux": 0.8, "cha3r": 0.8, "mariee": 0.6,
        "coupe": 0.5, "lissage": 0.8, "makeup": 0.9,
    },
    "Jardinage": {
        "jardinier": 1, "jardin": 0.9, "jnina": 0.9, "jardinage": 1, "gazon": 0.9,
        "pelouse": 0.9, "haie": 0.9, "haies": 0.9, "arrosage": 0.8, "arbre": 0.7,
        "arbres": 0.7, "chajra": 0.7, "taille": 0.4, "plantes": 0.6,
    },
    "Serrurerie": {
        "serrurier": 1, "serrure": 1, "cle": 0.8, "cles": 0.8, "clef": 0.8, "clefs": 0.8,
        "mfeteh": 0.9, "meftah": 0.9, "mfete7": 0.9, "mfeta7": 0.9, "bloque dehors": 1,
        "porte bloquee": 0.9, "enferme dehors": 1, "ouvrir la porte": 0.9,
        "ouverture de porte": 1, "msakker": 0.6, "verrou": 0.9,
    },
    "Déménagement": {
        "demenagement": 1, "demenager": 1, "demenageur": 1, "n7awel": 0.9, "nhawel": 0.9,
        "7awel": 0.8, "camion": 0.8, "meubles": 0.6, "transport": 0.6, "carton": 0.6,
        "cartons": 0.6, "tahwil": 0.8,
    },
    "Garde d’enfants": {
        "baby sitter": 1, "babysitter": 1, "baby sitting": 1, "nounou": 1, "garde": 0.6,
        "garder": 0.7, "enfants": 0.6, "enfant": 0.6, "bebe": 0.7, "sghar": 0.7,
        "sghir": 0.6, "wledi": 0.5, "aide aux devoirs": 0.9, "devoirs": 0.6,
    },
    "Informatique": {
        "informatique": 1, "informaticien": 1, "pc": 1, "ordinateur": 1, "ordi": 1,
        "laptop": 1, "telephone": 0.8, "portable": 0.6, "smartphone": 0.9, "wifi": 1,
        "wi fi": 1, "internet": 0.8, "connexion": 0.7, "ecran": 0.6, "virus": 0.8,
        "routeur": 0.9, "imprimante": 0.8,
    },
    "Électroménager": {
        "electromenager": 1, "machine a laver": 1, "lave linge": 1, "machine": 0.6,
        "frigo": 1, "frigidaire": 1, "frijidar": 1, "refrigerateur": 1, "four": 0.9,
        "lave vaisselle": 1, "congelateur": 1, "micro onde": 0.9, "seche linge": 1,
        "cuisiniere": 0.7,
    },
}

# ======================================================================
# 2. BESOINS HORS CATALOGUE (déclenchent « aucun prestataire »)
# ======================================================================
# Besoins hors catalogue : si l'un de ces mots est présent et qu'aucune
# catégorie n'est clairement visée, on répond "aucun prestataire".
OUT_OF_SCOPE = {
    "veterinaire", "vet", "chien", "chat", "kalb", "katous", "avocat", "notaire",
    "medecin", "docteur", "tbib", "dentiste", "pharmacie", "infirmier", "infirmiere",
    "taxi", "restaurant", "pizza", "traiteur", "comptable", "banque", "pret",
    "assurance", "hotel", "billet", "visa", "psychologue", "kine", "masseur",
}
