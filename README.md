# Portfolio-Pond

Callista's homepage: a calm, full-screen koi pond rendered in WebGL2.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

## What's in the pond

- **Water**: the pebble floor seen through gently swelling water, with light caustics, refraction, ripples where you tap and a soft vignette.
- **Koi**: ten varieties (kohaku, sanke, showa, tancho, gold, platinum, pink, sky blue, shusui, kujaku). Each photo is wrapped on a bending mesh, so the body curves as it swims and the fins sway. Fins and tails fade to about 40% opacity at their tips.
- **Life**: koi wander and pass under the welcome text, gather around the cursor (or your finger) and scatter when you tap. Lily pads drift, lotus blooms ride the pads and petals float across the pond.
- **LinkedIn**: three koi carry small pill links. A pill hides while it passes under the words, and its koi slows down when you hover the pill.
- **Secrets**: tap the moon's reflection to switch between night (deep teal) and day (milky jade). Tap a lotus five times to turn the pond rose quartz, and five more times to switch it back.
- **Phones and accessibility**: rendering resolution drops automatically if frames run slow, and the animation pauses in background tabs. With *prefers-reduced-motion* on, everything slows down. Without WebGL2 the page shows a static floor and a LinkedIn link.

## Art

The pieces in `public/pond/` were generated with Higgsfield, seen from directly above. Raw images are kept out of git in `art-src/`.

- **Stamps, cross-stitch motifs (two sheets), plain cake, waving ScoutKin (from your character, art-src/scout)**: GPT Image 2.6 (art-src/pastel).
- **Koi**: GPT Image 2.6, high quality, 2k, transparent background, one image per variety (`scripts/gen_koi_v2.sh`). `scripts/process_koi_v2.py` trims each one, fades fins and tails to about 40% at the tips, saves compressed `.webp` files and writes the body and fin measurements into `public/pond/manifest.json` for the shader.
- **Pads, lotus, petals and floor**: Nano Banana 2 at 2k, generated as sprite sheets and cut up by `scripts/process_art.py`. The plants were keyed from a black background.

## Code

- `src/main.js`: loading, simulation (koi steering, floating things, taps) and render passes.
- `src/shaders.js`: floor and caustics, the bending koi mesh, sprites and the water surface.
- `src/style.css`: the welcome text and pills for night, day and rose.

## Page content

- **Layout**: the koi pond is the landing screen. Below it, a sticky header (market dashboard · projects · competitions · beyond finance, with a scalloped edge) highlights the section you are reading. Headings use the Yuji Mai font, and each section has its own look:
  - **01 Market dashboard**: a wide torn notebook page (punched holes, grid paper) on a cherry band that holds the whole market wheel (`src/wheel.js`).
  - **02 Projects**: candy stripes behind the sliding panels (`src/slider.js`).
  - **03 Competitions**: pink, with cross-stitch motifs (deer, bunny, cherry, key, roses, swans, strawberry, tulips, bows, scissors, sparkles, heart) behind the wheel. Each card is a half-and-half zine spread: a patterned half (stripes, polka dots, pink pinstripe, green with dots) holding the lace-framed slide (`src/lace.js`) with a soft shape (flower, bunny, cake, cat) behind it, and a cream half with the text. Slides are in `public/slides/`.
  - **04 Beyond finance**: a lavender band with a scalloped club card, hobby stamps (cats, bouldering, baking, cooking) and a cake decorating station (`src/cake.js`).
  - **Wheels**: a card's contents wiggle as it spins to the front.
- **Market data**:
  - Prices for stocks, FX, oil, energy and defence come from `public/data/markets.json`. `npm run markets` refreshes the file locally (behind a proxy, prefix it with `NODE_USE_ENV_PROXY=1`). `.github/workflows/markets.yml` refreshes it every 30 minutes on weekdays once the workflow is on the default branch.
  - Policy rates and the industrials notes are written by hand in `src/market-notes.js`. Each country has an optional `take` field for your own view.
