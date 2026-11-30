#!/usr/bin/env bash
# Conversion des images de la villa en AVIF.
#
#   ./scripts/villa-avif.sh <dossier-source> <dossier-sortie>
#
# Parcourt le dossier source en gardant l'arborescence (un sous-dossier
# par segment), convertit chaque JPEG en AVIF et affiche le poids avant
# et après. Les fichiers d'origine ne sont jamais modifiés ni supprimés.
# Relancer le script reprend là où il s'est arrêté : une image déjà
# convertie est ignorée.
#
# Réglages par variables d'environnement :
#   CRF=32   qualité (plus haut = plus léger et plus dégradé)
#   CPU=6    compromis vitesse/compression de l'encodeur
#   PAR      nombre de conversions simultanées (défaut : nombre de cœurs)

set -euo pipefail

SRC="${1:-}"
OUT="${2:-}"
CRF="${CRF:-32}"
CPU="${CPU:-6}"
PAR="${PAR:-$(nproc 2>/dev/null || echo 2)}"

if [ -z "$SRC" ] || [ -z "$OUT" ]; then
  echo "Usage : $0 <dossier-source> <dossier-sortie>" >&2
  exit 1
fi
if [ ! -d "$SRC" ]; then
  echo "Dossier source introuvable : $SRC" >&2
  exit 1
fi

SRC="$(cd "$SRC" && pwd)"
mkdir -p "$OUT"
OUT="$(cd "$OUT" && pwd)"

liste="$(mktemp)"
trap 'rm -f "$liste"' EXIT
find "$SRC" -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' \) -print0 > "$liste"
total=$(tr -cd '\0' < "$liste" | wc -c)

poids_avant=$(du -sb "$SRC" | cut -f1)
echo "$total images, qualité crf=$CRF, $PAR en parallèle"
debut=$(date +%s)

# Un sous-shell par image : reconstruit le chemin relatif, saute le
# travail déjà fait, puis encode.
export SRC OUT CRF CPU
xargs -0 -n1 -P "$PAR" bash -c '
  fichier="$1"
  relatif="${fichier#"$SRC"/}"
  cible="$OUT/${relatif%.*}.avif"
  [ -f "$cible" ] && exit 0
  mkdir -p "$(dirname "$cible")"
  ffmpeg -nostdin -loglevel error -y -i "$fichier" \
    -c:v libaom-av1 -still-picture 1 -crf "$CRF" -cpu-used "$CPU" \
    -pix_fmt yuv420p "$cible"
' _ < "$liste"

fin=$(date +%s)
faits=$(find "$OUT" -type f -name '*.avif' | wc -l)
poids_apres=$(du -sb "$OUT" | cut -f1)

echo
echo "Terminé : $faits images en $(( (fin - debut) / 60 )) min $(( (fin - debut) % 60 )) s"
echo "Avant : $((poids_avant / 1048576)) Mo"
echo "Après : $((poids_apres / 1048576)) Mo"
if [ "$poids_avant" -gt 0 ]; then
  echo "Gain  : $((100 - poids_apres * 100 / poids_avant)) %"
fi
