"""Extraction de la grille de livraison Trust vers un JSON exploitable.

    python3 -I scripts/extraire-grille-livraison.py <sortie.json> <classeur.xlsx> [autre.xlsx...]

Un bloc de tarifs s'ouvre sur une cellule d'en-tete en premiere ligne :
« DEPARTEMENT 83 : VAR », parfois juste « 2 » (Aisne), « 2A / 2B » pour
la Corse, et pour le 13 et le 83 la liste des codes postaux couverts,
car ces deux departements sont decoupes en zones tarifaires.

La ligne suivante porte les en-tetes de colonnes. Deux mises en page
coexistent, avec ou sans colonne HT separee ; dans les deux cas la
colonne juste avant « TRANSPORTEUR » porte le prix TTC.

« //// » signifie que la formule n'est pas proposee sur la zone.
Les classeurs suivants completent les precedents : une zone plus precise
(par codes postaux) l'emporte sur une zone qui couvre tout le departement.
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
    return ("".join(c for c in ref if c.isalpha()),
            int("".join(c for c in ref if c.isdigit())))


def montant(valeur):
    """Accepte 80, « 80€ », « 1 080 € ». Renvoie None si ce n'est pas un prix."""
    if valeur is None:
        return None
    texte = str(valeur).replace(" ", "").replace("\xa0", "")
    texte = texte.replace("€", "").replace(" ", "").replace(",", ".")
    try:
        return round(float(texte), 2)
    except ValueError:
        return None


def bornes(texte):
    nombres = [int(n.replace(" ", "").replace(" ", ""))
               for n in re.findall(r"\d[\d  ]*", texte.replace("€", " "))]
    if not nombres:
        return None
    return (nombres[0], nombres[1] if len(nombres) > 1 else None)


def analyser_entete(valeur):
    """-> (codes departement, codes postaux) ; la liste de CP peut etre vide."""
    texte = str(valeur).strip()
    postaux = re.findall(r"\b(\d{5})\b", texte)
    if postaux:
        deps = sorted({cp[:2] for cp in postaux})
        return deps, postaux
    corses = re.findall(r"\b(2[AB])\b", texte.upper())
    if corses:
        return corses, []
    if re.fullmatch(r"\d+(\.0)?", texte):
        return [f"{int(float(texte)):02d}"], []
    if "DEPARTEMENT" in texte.upper():
        return re.findall(r"\b(\d{2})\b", texte), []
    return [], []


def lire_classeur(chemin):
    z = zipfile.ZipFile(chemin)
    try:
        partagees = ["".join(t.text or "" for t in si.iter(NS + "t"))
                     for si in ET.fromstring(z.read("xl/sharedStrings.xml")).iter(NS + "si")]
    except KeyError:
        partagees = []
    rels = {r.get("Id"): r.get("Target")
            for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
    for s in ET.fromstring(z.read("xl/workbook.xml")).iter(NS + "sheet"):
        sh = ET.fromstring(z.read("xl/" + rels[s.get(REL + "id")].lstrip("/")))
        par_ligne = {}
        for row in sh.iter(NS + "row"):
            for c in row.iter(NS + "c"):
                v = c.find(NS + "v")
                if v is None:
                    continue
                val = partagees[int(v.text)] if c.get("t") == "s" else v.text
                if val in (None, ""):
                    continue
                lettres, ligne = decouper(c.get("r"))
                par_ligne.setdefault(ligne, {})[numero_colonne(lettres)] = val
        yield s.get("name").strip(), par_ligne


def blocs_de_la_feuille(par_ligne):
    entetes = par_ligne.get(1, {})
    debuts = sorted(c for c, v in entetes.items() if analyser_entete(v)[0])
    for i, debut in enumerate(debuts):
        fin = debuts[i + 1] if i + 1 < len(debuts) else 10_000
        deps, postaux = analyser_entete(entetes[debut])
        colonnes = {c: v for c, v in par_ligne.get(2, {}).items() if debut <= c < fin}
        # Dans un bloc de tarifs, « TOTAL COMMANDE » est exactement sous
        # l'en-tete. Ailleurs, c'est une feuille de references (listes de
        # communes) ou un bloc voisin : on ne s'y rattache pas, sinon les
        # tarifs du Var finissent sur Chartres.
        col_tranche = next((c for c, v in colonnes.items()
                            if isinstance(v, str) and "TOTAL COMMANDE" in v.upper()), None)
        if col_tranche is None or col_tranche != debut:
            continue
        # Les classeurs n'ont pas tous le meme ordre : tantot « HT | X TTC |
        # TRANSPORTEUR », tantot « X TTC | HT | TRANSPORTEUR ». On repere
        # donc la colonne de prix par son en-tete, jamais par sa position.
        formules = []
        delimiteurs = [col_tranche] + [c for c, v in sorted(colonnes.items())
                                       if isinstance(v, str) and v.strip().upper() == "TRANSPORTEUR"]
        for i in range(1, len(delimiteurs)):
            gauche, col_transporteur = delimiteurs[i - 1], delimiteurs[i]
            groupe = [(c, str(colonnes.get(c, "")).strip())
                      for c in range(gauche + 1, col_transporteur)]
            if not groupe:
                continue
            col_prix = next((c for c, t in groupe if "TTC" in t.upper()), None)
            if col_prix is None:
                col_prix = next((c for c, t in groupe if t.upper() not in ("HT", "")), None)
            if col_prix is None:
                col_prix = groupe[-1][0]
            libelle = str(colonnes.get(col_prix, "")).strip()
            formules.append({
                "prix": col_prix,
                "transporteur": col_transporteur,
                "nom": re.sub(r"\s*TTC\s*$", "", libelle, flags=re.I).strip().title(),
            })

        paliers = []
        for ligne in sorted(l for l in par_ligne if l > 2):
            cellules = par_ligne[ligne]
            brut = cellules.get(col_tranche)
            if not isinstance(brut, str) or ">" not in brut:
                continue
            b = bornes(brut)
            if not b:
                continue
            options = []
            for f in formules:
                prix = montant(cellules.get(f["prix"]))
                if prix is None:
                    continue
                t = cellules.get(f["transporteur"])
                options.append({"formule": f["nom"], "prixTtc": prix,
                                "transporteur": str(t).strip() if t else None})
            if options:
                paliers.append({"min": b[0], "max": b[1], "options": options})
        if paliers:
            yield deps, postaux, paliers


def main():
    sortie, classeurs = sys.argv[1], sys.argv[2:]
    departements = {}

    for chemin in classeurs:
        for nom_feuille, par_ligne in lire_classeur(chemin):
            for deps, postaux, paliers in blocs_de_la_feuille(par_ligne):
                for dep in deps:
                    entree = departements.setdefault(dep, {"region": nom_feuille, "zones": []})
                    zone = {"paliers": paliers}
                    if postaux:
                        zone["codesPostaux"] = sorted(set(postaux))
                        # Deux blocs peuvent couvrir les memes communes :
                        # le dernier lu fait foi.
                        entree["zones"] = [z for z in entree["zones"]
                                           if z.get("codesPostaux") != zone["codesPostaux"]]
                    else:
                        # Zone par defaut du departement : une seule.
                        entree["zones"] = [z for z in entree["zones"] if "codesPostaux" in z]
                    entree["zones"].append(zone)

    json.dump({"departements": departements}, open(sortie, "w", encoding="utf-8"),
              ensure_ascii=False, separators=(",", ":"))

    avec_zones = {d: e for d, e in departements.items() if any("codesPostaux" in z for z in e["zones"])}
    print(f"{len(departements)} departements")
    manquants = [f"{n:02d}" for n in range(1, 96) if f"{n:02d}" not in departements and n != 20]
    print("manquants :", " ".join(manquants) or "aucun")
    if avec_zones:
        print("decoupes par codes postaux :", ", ".join(
            f"{d} ({len(e['zones'])} zones)" for d, e in sorted(avec_zones.items())))


if __name__ == "__main__":
    main()
