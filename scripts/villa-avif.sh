#!/usr/bin/env bash
# Conversion des images de la villa en AVIF.
#
#   ./scripts/villa-avif.sh <dossier-source> <dossier-sortie>
#
# Parcourt le dossier source en gardant l'arborescence (un sous-dossier
# par segment), convertit chaque JPEG en AVIF et affiche le poids avant
# et après. Les fichiers d'origine ne sont jamais modifiés ni supprimés.
#
# Qualité : crf 32 donne un rendu très proche du JPEG de départ pour une
# séquence de ce type. Monter le chiffre allège et dégrade, le baisser
# fait l'inverse. cpu-used 6 est le compromis vitesse/compression usuel
# sur un gros lot.

set -euo pipefail

SRC="${1:-}"
OUT="${2:-}"
CRF="${CRF:-32}"
CPU="${CPU:-6}"

if [ -z "$SRC" ] || [ -z "$OUT" ]; then
  echo "Usage : $0 <dossier-source> <dossier-sortie>" >&2
  exit 1
fi
if [ ! -d "$SRC" ]; then
  echo "Dossier source introuvable : $SRC" >&2
  exit 1
fi

mkdir -p "$OUT"

total=0
faits=0
poids_avant=0
poids_apres=0

while IFS= read -r -d '' fichier; do
  total=$((total + 1))
done < <(find "$SRC" -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' \) -print0)

echo "$total images à convertir, qualité crf=$CRF"

while IFS= read -r -d '' fichier; do
  relatif="${fichier#"$SRC"/}"
  cible="$OUT/${relatif%.*}.avif"
  mkdir -p "$(dirname "$cible")"

  if [ -f "$cible" ]; then
    faits=$((faits + 1))
    continue
  fi

  ffmpeg -nostdin -loglevel error -y -i "$fichier" \
    -c:v libaom-av1 -still-picture 1 -crf "$CRF" -cpu-used "$CPU" \
    -pix_fmt yuv420p "$cible"

  poids_avant=$((poids_avant + $(stat -c%s "$fichier")))
  poids_apres=$((poids_apres + $(stat -c%s "$cible")))
  faits=$((faits + 1))

  if [ $((faits % 50)) -eq 0 ]; then
    echo "  $faits / $total"
  fi
done < <(find "$SRC" -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' \) -print0)

echo
echo "Terminé : $faits images"
if [ "$poids_avant" -gt 0 ]; then
  echo "Avant : $((poids_avant / 1048576)) Mo"
  echo "Après : $((poids_apres / 1048576)) Mo"
  echo "Gain  : $((100 - poids_apres * 100 / poids_avant)) %"
fi
