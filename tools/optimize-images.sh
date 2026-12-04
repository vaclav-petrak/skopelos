#!/usr/bin/env bash
# Převede originální fotky z images/ na webové verze do img/.
# Pro každou fotku vznikne <jméno>-800.jpg (náhled) a <jméno>-1600.jpg (velká verze, i pro retina displeje).
# Metadata (včetně GPS polohy) se odstraní.
# Spuštění z kořene webu:  ./tools/optimize-images.sh
# Potřebuje ImageMagick (brew install imagemagick).
set -euo pipefail
cd "$(dirname "$0")/.."

find images -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.heic' -o -iname '*.png' \) | while read -r src; do
  rel="${src#images/}"
  base="${rel%.*}"
  mkdir -p "img/$(dirname "$rel")"
  for w in 800 1600; do
    out="img/${base}-${w}.jpg"
    if [[ ! -f "$out" || "$src" -nt "$out" ]]; then
      magick "${src}[0]" -auto-orient -resize "${w}x${w}>" -strip \
        -sampling-factor 4:2:0 -interlace JPEG -quality 80 "$out"
      echo "✓ $out"
    fi
  done
done
