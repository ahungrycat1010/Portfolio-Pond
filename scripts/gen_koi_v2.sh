#!/usr/bin/env bash
# Generate one koi per variety with Higgsfield GPT Image 2.6 (transparent,
# high quality, 2k) into art-src/v2/. Requires a Higgsfield plan that allows
# gpt_image_2_6 and `higgsfield auth login`.
set -u
cd "$(dirname "$0")/../art-src/v2"

declare -A KOI=(
  [kohaku]="kohaku variety: pearly white body with large vivid red patches on the back"
  [sanke]="taisho sanke variety: white body with red patches and small crisp black spots"
  [showa]="showa sanshoku variety: glossy black body with bold red and white patches"
  [tancho]="tancho variety: pure pearly white body with one perfectly round red spot on the top of the head and no other colour"
  [gold]="yamabuki ogon variety: solid shimmering metallic gold body"
  [platinum]="platinum ogon variety: solid metallic pearly silver-white body"
  [pink]="soft pastel pink koi with a pearly blush sheen"
  [skyblue]="pale sky-blue koi with silvery blue reticulated scales"
  [shusui]="shusui variety: blue-grey back with a neat row of large scales along the spine and orange-red sides"
  [kujaku]="kujaku variety: metallic white body with orange patches and a dark net pattern on the scales"
)

gen() {
  local name=$1 desc=$2
  [ -s "$name.png" ] && { echo "$name: exists"; return; }
  higgsfield generate create gpt_image_2_6 --resolution 2k --quality high --background transparent \
    --output_format png --aspect_ratio 21:9 \
    --prompt "Photorealistic top-down photograph taken from directly above of a single long-finned butterfly koi fish, $desc. The fish lies perfectly straight and horizontal with its nose pointing left and tail to the right, symmetric, whole fish in frame with margin. Long flowing sheer translucent pectoral fins spread out to both sides and a long flowing veil tail, delicate fin rays visible through the thin membranes. Crisp detailed scales, soft even diffused light, isolated on a fully transparent background, no water, no shadow." \
    --wait --wait-timeout 20m --json > "$name.json" 2> "$name.err"
  local rc=$?
  if [ $rc -eq 0 ]; then
    curl -s -o "$name.png" "$(jq -r '.[0].result_url' "$name.json")"
    echo "$name: ok"
  else
    echo "$name: failed ($(cat "$name.err"))"
  fi
}

for name in "${!KOI[@]}"; do
  gen "$name" "${KOI[$name]}" &
  # keep a few jobs in flight at once
  while [ "$(jobs -rp | wc -l)" -ge 4 ]; do wait -n; done
done
wait
