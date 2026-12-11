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

- **Koi**: GPT Image 2.6, high quality, 2k, transparent background, one image per variety (`scripts/gen_koi_v2.sh`). `scripts/process_koi_v2.py` trims each one, fades fins and tails to about 40% at the tips, saves compressed `.webp` files and writes the body and fin measurements into `public/pond/manifest.json` for the shader.
- **Garden** (mossy boulders, pagoda on a wide stone platform seen almost from above): GPT Image 2.6, transparent, high, 2k (`scripts/gen_garden.sh`), trimmed and compressed by `scripts/process_garden.py`.
- **Pads, lotus, petals and floor**: Nano Banana 2 at 2k, generated as sprite sheets and cut up by `scripts/process_art.py`. The plants were keyed from a black background.

## Code

- `src/main.js`: loading, simulation (koi steering, floating things, taps) and render passes.
- `src/shaders.js`: floor and caustics, the bending koi mesh, sprites and the water surface.
- `src/style.css`: the welcome text and pills for night, day and rose.

## Page content

- **Sections, in order**: markets, industrials, projects (vibecoding), competitions (grouped into M&A, investment, LBO and case competitions, each with slide downloads from `public/slides/`), beyond finance. All are in `index.html`.
- **Markets and industrials**:
  - Prices for stocks, FX, oil, energy and defence come from `public/data/markets.json`. `npm run markets` refreshes the file locally (behind a proxy, prefix it with `NODE_USE_ENV_PROXY=1`). `.github/workflows/markets.yml` refreshes it every 30 minutes on weekdays once the workflow is on the default branch.
  - Policy rates and the industrials notes are written by hand in `src/market-notes.js`. Each country has an optional `take` field for your own view.
