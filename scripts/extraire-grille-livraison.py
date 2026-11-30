"""Extraction de la grille de livraison Trust vers un JSON exploitable.

    python3 -I scripts/extraire-grille-livraison.py <TARIF_LIVRAISON_FRANCE.xlsx> <sortie.json>

Chaque feuille est une region. Dans une feuille, les departements sont
poses cote a cote : une cellule « DEPARTEMENT xx » en premiere ligne
ouvre un bloc, la ligne suivante porte les en-tetes.

Deux mises en page coexistent selon les feuilles : soit une colonne de
prix par formule, soit un couple HT puis TTC. Dans les deux cas la
colonne juste avant « TRANSPORTEUR » porte le prix TTC, ce qui permet
de lire les deux sans cas particulier.
"""
import json
import re
import sys
import zipfile
from xml.etree import ElementTree as ET

NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
REL = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"


def numero_colonne(lettres):
    n = 0
    for ch in lettres:
        n = n * 26 + (ord(ch) - 64)
    return n


def decouper(ref):
    lettres = "".join(c for c in ref if c.isalpha())
    return lettres, int("".join(c for c in ref if c.isdigit()))


def lire_feuille(z, cible, partagees):
    sh = ET.fromstring(z.read("xl/" + cible.lstrip("/")))
    grille = {}
    for row in sh.iter(NS + "row"):
        for c in row.iter(NS + "c"):
            v = c.find(NS + "v")
            if v is None:
                continue
            val = partagees[int(v.text)] if c.get("t") == "s" else v.text
            if val not in (None, ""):
                grille[c.get("r")] = val
    return grille


def _codes_departement(valeur):
    """« DEPARTEMENT 83 : VAR » -> ['83'] ; « 2.0 » -> ['02'] ; « 2A / 2B » -> ['2A','2B']."""
    texte = str(valeur).strip()
    corses = re.findall(r"\b(2[AB])\b", texte.upper())
    if corses:
        return corses
    if re.fullmatch(r"\d+(\.0)?", texte):
        return [f"{int(float(texte)):02d}"]
    return re.findall(r"\b(\d{2})\b", texte)


def _ouvre_un_bloc(valeur):
    if valeur in (None, ""):
        return False
    texte = str(valeur).strip()
    if "DEPARTEMENT" in texte.upper():
        return True
    return bool(re.fullmatch(r"\d+(\.0)?", texte))


def bornes(texte):
    """« 1 000€ > 1 500€ » -> (1000, 1500). Le dernier palier n'a pas de fin."""
    nombres = [int(n.replace(" ", "").replace(" ", ""))
               for n in re.findall(r"\d[\d  ]*", texte.replace("€", " "))]
    if not nombres:
        return None
    if len(nombres) == 1:
        return (nombres[0], None)
    return (nombres[0], nombres[1])


def main():
    source, sortie = sys.argv[1], sys.argv[2]
    z = zipfile.ZipFile(source)
    partagees = ["".join(t.text or "" for t in si.iter(NS + "t"))
                 for si in ET.fromstring(z.read("xl/sharedStrings.xml")).iter(NS + "si")]
    rels = {r.get("Id"): r.get("Target")
            for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
    feuilles = [(s.get("name"), rels[s.get(REL + "id")])
                for s in ET.fromstring(z.read("xl/workbook.xml")).iter(NS + "sheet")]

    departements = {}
    vides = []

    for nom_feuille, cible in feuilles:
        if not re.match(r"^[A-Z\-' ]+$", nom_feuille):
            continue  # feuilles annexes (prix install, codes postaux...)
        g = lire_feuille(z, cible, partagees)
        par_colonne = {}
        for ref, val in g.items():
            lettres, ligne = decouper(ref)
            par_colonne.setdefault(ligne, {})[numero_colonne(lettres)] = val

        # Un bloc s'ouvre sur « DEPARTEMENT xx », mais certaines feuilles
        # n'ecrivent que le numero (« 2 » pour l'Aisne). On accepte les deux.
        entetes = par_colonne.get(1, {})
        debuts = sorted(c for c, v in entetes.items()
                        if _ouvre_un_bloc(v))
        if not debuts:
            continue

        for i, debut in enumerate(debuts):
            fin = debuts[i + 1] if i + 1 < len(debuts) else 10_000
            codes = _codes_departement(entetes[debut])
            if not codes:
                continue

            ligne_entete = par_colonne.get(2, {})
            colonnes = {c: v for c, v in ligne_entete.items() if debut <= c < fin}
            col_tranche = next((c for c, v in colonnes.items()
                                if isinstance(v, str) and "TOTAL COMMANDE" in v.upper()), None)
            if col_tranche is None:
                continue
            formules = []
            for c, v in sorted(colonnes.items()):
                if isinstance(v, str) and v.strip().upper() == "TRANSPORTEUR":
                    libelle = colonnes.get(c - 1, "")
                    formules.append({
                        "col_prix": c - 1,
                        "col_transporteur": c,
                        "nom": re.sub(r"\s*TTC\s*$", "", str(libelle)).strip().title(),
                    })

            paliers = []
            for ligne in sorted(l for l in par_colonne if l > 2):
                cellules = par_colonne[ligne]
                brut = cellules.get(col_tranche)
                if not isinstance(brut, str) or ">" not in brut:
                    continue
                b = bornes(brut)
                if not b:
                    continue
                options = []
                for f in formules:
                    prix = cellules.get(f["col_prix"])
                    transporteur = cellules.get(f["col_transporteur"])
                    if prix is None:
                        continue
                    # « //// » : la formule n'est pas proposee sur cette zone.
                    try:
                        montant = round(float(prix), 2)
                    except (TypeError, ValueError):
                        continue
                    options.append({
                        "formule": f["nom"],
                        "prixTtc": montant,
                        "transporteur": (str(transporteur).strip() or None) if transporteur else None,
                    })
                if options:
                    paliers.append({"min": b[0], "max": b[1], "options": options})

            for code in codes:
                if paliers:
                    departements[code] = {"region": nom_feuille, "paliers": paliers}
                else:
                    vides.append((code, nom_feuille))

    json.dump({"departements": departements}, open(sortie, "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)

    print(f"{len(departements)} departements avec tarifs")
    couverts = sorted(departements)
    print("couverts :", " ".join(couverts))
    if vides:
        print("\nSANS AUCUN TARIF (en-tete present, lignes vides) :")
        for code, feuille in sorted(set(vides)):
            print(f"  departement {code} — feuille {feuille}")


if __name__ == "__main__":
    main()
