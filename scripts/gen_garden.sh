#!/usr/bin/env bash
# Generate the garden pieces seen below the pond (bridge, mossy boulders,
# shoreline, pagoda) with Higgsfield GPT Image 2.6: transparent background,
# high quality, 2k, photographed from directly above. Output: art-src/garden/.
set -u
mkdir -p "$(dirname "$0")/../art-src/garden"
cd "$(dirname "$0")/../art-src/garden"

TOP="Photorealistic top-down aerial photograph taken from directly above, orthographic view, soft even overcast daylight"
END="isolated on a fully transparent background, no water, no ground, no cast shadow, high detail"

declare -A AR PROMPT
AR[bridge]=21:9
PROMPT[bridge]="$TOP, of a traditional East Asian wooden garden footbridge seen from above: a long narrow walkway running straight from the left edge to the right edge of the frame, weathered dark brown cedar planks laid crosswise, a slim wooden handrail with posts along both long sides, gently aged and mossy at the joints, the whole bridge in frame, $END."
AR[boulder1]=1:1
PROMPT[boulder1]="$TOP, of one large rounded grey granite boulder, its top covered with soft thick patches of bright green moss and a little lichen, natural irregular rounded outline, $END."
AR[boulder2]=4:3
PROMPT[boulder2]="$TOP, of one wide flat-topped weathered grey stone boulder with cracks, partly blanketed in velvety green moss and small ferns at one side, natural irregular outline, $END."
AR[boulder3]=4:3
PROMPT[boulder3]="$TOP, of a small cluster of two mossy rounded river boulders touching each other, grey stone with deep green moss cushions on top, $END."
AR[shore]=21:9
PROMPT[shore]="$TOP, of a long horizontal strip of natural garden pond edging: a single row of rounded grey rocks of mixed sizes with green moss, low ground cover and tiny ferns between them, forming a soft organic band from the left edge to the right edge of the frame, $END."
AR[pagoda]=1:1
PROMPT[pagoda]="$TOP, of the roof of a small square traditional Chinese garden pavilion seen straight down: a hipped roof of dark charcoal curved clay tiles in neat rows, elegant upturned flying eaves at all four corners, a small round finial at the peak, thin dark timber fascia, one red paper lantern hanging at a corner just visible, perfectly symmetric, $END."

gen() {
  local name=$1
  [ -s "$name.png" ] && { echo "$name: exists"; return; }
  higgsfield generate create gpt_image_2_6 --resolution 2k --quality high --background transparent \
    --output_format png --aspect_ratio "${AR[$name]}" --prompt "${PROMPT[$name]}" \
    --wait --wait-timeout 20m --json > "$name.json" 2> "$name.err"
  if [ $? -eq 0 ]; then
    curl -s -o "$name.png" "$(jq -r '.[0].result_url' "$name.json")" && echo "$name: ok"
  else
    echo "$name: failed ($(cat "$name.err"))"
  fi
}

for name in bridge boulder1 boulder2 boulder3 shore pagoda; do
  gen "$name" &
  while [ "$(jobs -rp | wc -l)" -ge 3 ]; do wait -n; done
done
wait
