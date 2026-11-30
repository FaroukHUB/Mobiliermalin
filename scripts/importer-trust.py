"""Import des 19 produits Trust Industrie dans Sanity.

Source : l'objet P extrait de la villa (scratchpad/produits.json).
Relancer le script est sans danger : les documents portent un identifiant
stable et les photos deja televersees sont reprises depuis le cache.

    python3 -I scripts/importer-trust.py <produits.json> <cache-photos.json>
"""
import json
import re
import sys
import unicodedata

sys.path.insert(0, "/tmp/claude-0/-home-user-Mobiliermalin/564eb106-c1cc-5c77-929a-200a160d35c3/scratchpad")
from sanity_api import mutate, query, televerser_image  # noqa: E402

CATEGORIE_CANAPES = "000f3879-dd98-4075-99b0-26030d016d88"
CATEGORIE_LITS = "category.lits"

# Les noms d'options arrivent avec des espaces en fin et des pluriels
# incoherents d'un produit a l'autre : « Tailles » ici, « Taille » la.
# Sans ca, deux produits afficheraient le meme choix sous deux noms.
NOMS_OPTIONS = {
    "tailles": "Taille",
    "taille": "Taille",
    "couleurs": "Couleur",
    "couleur": "Couleur",
    "modeles": "Modèle",
    "modèles": "Modèle",
    "matelas": "Matelas",
    "matière": "Matière",
    "matiere": "Matière",
}


def slugifier(texte):
    sans_accent = unicodedata.normalize("NFKD", texte).encode("ascii", "ignore").decode()
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", sans_accent.lower())).strip("-")


def nom_option(brut):
    propre = brut.strip()
    return NOMS_OPTIONS.get(propre.lower(), propre)


def en_blocs(texte):
    """Texte multiligne vers Portable Text, une ligne par paragraphe."""
    blocs = []
    for i, ligne in enumerate(l.strip() for l in (texte or "").split("\n")):
        if not ligne:
            continue
        blocs.append({
            "_type": "block",
            "_key": f"b{i}",
            "style": "normal",
            "markDefs": [],
            "children": [{"_type": "span", "_key": f"s{i}", "text": ligne, "marks": []}],
        })
    return blocs


def main():
    source, fichier_cache = sys.argv[1], sys.argv[2]
    P = json.load(open(source, encoding="utf-8"))
    try:
        cache = json.load(open(fichier_cache, encoding="utf-8"))
    except FileNotFoundError:
        cache = {}

    # La categorie Canapes existe deja ; celle des lits est a creer.
    mutate([{
        "createOrReplace": {
            "_id": CATEGORIE_LITS,
            "_type": "category",
            "name": "Lits",
            "slug": {"_type": "slug", "current": "lits"},
            "order": 2,
        }
    }])

    documents = []
    for clef, p in P.items():
        est_lit = p.get("fam") == "lits"
        categorie = CATEGORIE_LITS if est_lit else CATEGORIE_CANAPES

        # Photos : televersees une fois, puis reprises du cache
        images = []
        for i, url in enumerate(p.get("photos") or []):
            if url not in cache:
                cache[url] = televerser_image(url, f"{clef}-{i + 1}.webp")
                json.dump(cache, open(fichier_cache, "w"), ensure_ascii=False)
                print(f"    photo {i + 1}/{len(p['photos'])} de {clef}")
            images.append({
                "_type": "image",
                "_key": f"img{i}",
                "asset": {"_type": "reference", "_ref": cache[url]},
                "alt": p["title"],
            })

        options = [
            {"_type": "productOption", "_key": f"opt{i}",
             "name": nom_option(o["name"]), "values": o["values"]}
            for i, o in enumerate(p.get("opts") or [])
        ]

        variantes = []
        for i, v in enumerate(p.get("vars") or []):
            variante = {
                "_type": "productVariant",
                "_key": f"var{i}",
                "values": v.get("o") or [],
                "price": v["p"],
            }
            if v.get("c"):
                variante["comparePrice"] = v["c"]
            variantes.append(variante)

        moins_chere = min(variantes, key=lambda v: v["price"]) if variantes else None

        caracs = []
        for i, (label, valeur) in enumerate(p.get("carac") or []):
            # Jade : la fiche annoncait « Velours » alors que le titre et la
            # voix de Lea disent un tissu clair. Farouk a tranche : tissu clair.
            if clef == "jade" and label.strip().lower() == "tissu":
                valeur = "Clair"
            caracs.append({"_type": "caracteristique", "_key": f"car{i}",
                           "label": label, "value": valeur})

        doc = {
            "_id": f"product.trust-{clef}",
            "_type": "product",
            "name": p["title"],
            "slug": {"_type": "slug", "current": slugifier(p["title"])},
            "status": "published",
            "condition": "new",
            "brand": "Trust Industrie",
            "villaKey": clef,
            "categories": [{"_type": "reference", "_ref": categorie, "_key": "cat0"}],
            "primaryCategory": {"_type": "reference", "_ref": categorie},
            "images": images,
            "description": en_blocs(p.get("desc")),
            "caracteristiques": caracs,
            "options": options,
            "variants": variantes,
            # Stock : le mobilier part de chez Trust, il n'y a pas de stock
            # propre a suivre. Valeur de disponibilite en attendant la regle
            # retenue avec eux.
            "stock": 99,
            "availabilityStatus": "inStock",
        }
        if moins_chere:
            doc["price"] = moins_chere["price"]
            doc["voixPrix"] = moins_chere["price"]
            if moins_chere.get("comparePrice"):
                doc["comparePrice"] = moins_chere["comparePrice"]

        documents.append(doc)
        print(f"  {clef:10s} {len(images)} photo(s), {len(options)} option(s), "
              f"{len(variantes)} variante(s), des {doc.get('price')} EUR")

    for i in range(0, len(documents), 5):
        mutate([{"createOrReplace": d} for d in documents[i:i + 5]])
    print(f"\n{len(documents)} produits ecrits")
    print("publies :", query('count(*[_type=="product" && status=="published"])'))


if __name__ == "__main__":
    main()
