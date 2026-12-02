# -*- coding: utf-8 -*-
"""Accroches courtes des 19 produits.

Elles s'affichent sous le nom sur les cartes du catalogue, et servent de
description SEO quand la fiche n'en a pas d'autre. Deux phrases au plus,
sur deux lignes dans la carte.

Chaque phrase ne dit que ce que portent les caracteristiques et les
dimensions Trust : longueur, matiere, couchage, coffre, ce qui est
inclus. Rien sur le confort ressenti, rien de superlatif qu'on ne
puisse verifier sur la fiche.

    python3 -I accroches.py            # montre et compare
    python3 -I accroches.py --ecrire   # ecrit dans Sanity
"""
import sys

sys.path.insert(0, "/tmp/claude-0/-home-user-Mobiliermalin/564eb106-c1cc-5c77-929a-200a160d35c3/scratchpad")
from sanity_api import mutate, query  # noqa: E402

ACCROCHES = {
    # ── Canapés ────────────────────────────────────────────────────
    "seville": "Le plus compact de nos canapés : 2,55 m, réversible selon la pièce, "
               "et un couchage de 150 × 200 pour la nuit. Tissu anti-taches.",
    "karon": "Un angle de 2,60 m en tissu tweed, qui se déplie en couchage de "
             "150 × 200. L’angle se choisit à gauche ou à droite.",
    "lana": "Méridienne de 1,70 m et assise de 70 cm de profondeur, sur 2,70 m "
            "de long. Angle à gauche ou à droite, tissu anti-taches.",
    "lisbonne": "2,70 m de long pour 1,54 m de méridienne : l’angle tient dans un "
                "salon de taille normale. Structure en bois massif.",
    "montana": "Velours sur 2,75 m, et un couchage de 160 × 200 quand il faut "
               "loger quelqu’un. Assise dense de 50 kg/m³.",
    "lisa": "Trois mètres de long, 2,20 m de méridienne : le grand format, pour "
            "les pièces qui peuvent l’accueillir. Angle au choix.",
    "clara": "Trois mètres de long, suspension à ressorts et 75 cm d’assise. "
             "Angle à gauche ou à droite, tissu anti-taches.",
    "ibiza": "Le plus grand du catalogue : 3,10 m. En velours côtelé ou en "
             "Marbella, avec assises et coussins déhoussables.",
    "bella": "Trois blocs et un pouf à disposer comme on veut, en velours ou en "
             "Marbella. Quatre à cinq places sur 2,60 m.",
    "monica": "Tissu chenille, trois blocs et un pouf : il se recompose quand la "
              "pièce change d’usage. 2,90 m de long.",
    "optima": "Assise de 85 cm de profondeur, trois blocs et un pouf à déplacer "
              "à volonté. 3,05 m de long, quatre à cinq places.",
    # ── Lits coffres ───────────────────────────────────────────────
    "cloute": "Tête de lit cloutée en velours, beige ou gris. Le coffre s’ouvre "
              "sur toute la surface du couchage, sommier compris.",
    "coco": "Tête de lit de 1,30 m de haut en velours : elle habille le mur de "
            "la chambre. Double coffre, sommier inclus, beige ou gris.",
    "ratuna": "Velours beige ou gris, double coffre à vérins, sommier et tête de "
              "lit inclus. En 140, 160 ou 180.",
    "tokyo": "Velours beige ou gris, et le matelas en option : gardez le vôtre, "
             "ou prenez le sien. Sommier et tête de lit inclus.",
    "jade": "Tissu clair et double coffre : la chambre gagne un rangement sans "
            "perdre un mètre carré. Sommier et tête de lit inclus.",
    "maya": "Tissu chenille, double coffre ouvrant par l’avant sur vérins. "
            "Sommier et tête de lit inclus, en 140, 160 ou 180.",
    "luny": "Tissu chenille blanc, double coffre et sommier inclus. Trois "
            "tailles, avec ou sans matelas.",
    "nuage": "Laine bouclée blanche sur une structure acier et MDF. Double "
             "coffre à vérins, sommier et tête de lit inclus.",
}


def main():
    ecrire = "--ecrire" in sys.argv
    produits = query(
        '*[_type=="product" && status=="published" && defined(villaKey)]'
        '{_id, villaKey, name, shortDescription}'
    )
    manquants = [p["villaKey"] for p in produits if p["villaKey"] not in ACCROCHES]
    orphelines = [k for k in ACCROCHES if k not in {p["villaKey"] for p in produits}]
    if manquants or orphelines:
        print("ATTENTION — sans accroche :", manquants, "| sans produit :", orphelines)

    patches = []
    for p in sorted(produits, key=lambda x: x["name"]):
        texte = ACCROCHES.get(p["villaKey"])
        if not texte:
            continue
        print(f"\n{p['name'][:58]}")
        print(f"  {texte}  [{len(texte)} caractères]")
        if p.get("shortDescription"):
            print(f"  (remplace : {p['shortDescription'][:60]}…)")
        patches.append({"patch": {"id": p["_id"], "set": {"shortDescription": texte}}})

    print(f"\n{len(patches)} accroches prêtes")
    if not ecrire:
        print("(essai à blanc : rien n'a été écrit)")
        return
    for i in range(0, len(patches), 10):
        mutate(patches[i : i + 10])
        print(f"   écrites {min(i + 10, len(patches))}/{len(patches)}")
    restants = query(
        'count(*[_type=="product" && status=="published" && !defined(shortDescription)])'
    )
    print("produits publiés sans accroche :", restants)


if __name__ == "__main__":
    main()
