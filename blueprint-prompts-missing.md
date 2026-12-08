# NFSU2 blueprint gap fill — image generation prompts

The recompiled nfsu2mod.xyz build added four cars after `blueprint-car-asset/prompt1..5.jpeg`
were drawn: `STAGEA`, `JUMBUCK`, `NEON`, `XK8`. They are the only assets left without
a side-view cut. This file covers them, in the same drawing style as the first five grids.

| Prompt | Cars | Grid |
|---|---:|---|
| 6 | 4 | 2 × 2 |

## How to use

- Paste the prompt below into the image agent. It is complete on its own.
- Output is one **4096 × 3200** PNG, 2 columns × 2 rows. Four cars, four cells —
  nothing empty this time, so the cell order is unambiguous.
- Save it as `blueprint-car-asset/prompt6.jpeg` (the slicer reads `prompt*.jpeg`;
  re-save a PNG as JPEG if that is what the model returns).
- Then run `python tools/build-car-art.py`. It slices the page, white to alpha,
  and adds one `car-art/<ASSET>.webp` per car to `car-art.js`; no manual
  cropping or renaming.
- Keep the cells in the listed order, left to right, top to bottom.
- The app card supplies the car name, so the image itself must contain no text.
- Line weight target: **5–7 px at 4096 px canvas width**. These cells are 2.5×
  larger than the 5 × 4 grids, so the same visual weight as the existing set
  needs a thicker stroke. A 2–3 px stroke here will look faint once the card
  scales the car down.

---

### Prompt 6 — the four new cars

```text
TASK
Create ONE high-resolution landscape image containing a 2-column x 2-row grid of side-view technical blueprint illustrations of the cars listed below.

CANVAS
- 4096 x 3200 pixels, landscape.
- Pure solid white background: #FFFFFF.
- 2 columns, 2 rows, equal cells.
- Generous pure white gutters (48 px) between cells; no visible grid lines.
- Each car centered in its own cell, same visual scale, same ground line.
- All four cells are filled; there are no empty cells.

STYLE
- Perfect orthographic side elevation (straight profile), front of every car facing right.
- Monochrome blue-grey technical line art: primary line #5E7185, secondary construction line #8A9AA8.
- 5-7 px consistent stroke at this canvas size; no fills.
- Flat automotive service-manual / blueprint silhouette. No shading, no gradients, no colour, no 3D, no perspective.
- Draw body outline, roofline, window outlines, door shut lines, handles, wheel arches, wheels with spokes, headlight/taillight shapes, mirrors, spoiler or ducktail where applicable, exhaust tip, panel gaps, and subtle dimension ticks.
- No text, no labels, no numbers, no logos, no brand badges, no license plates, no watermarks.
- No shadows, no reflections, no background scenery, no floor, no paper texture, no noise.
- Keep every car fully inside its cell; never crop wheels, roof or bumpers.

ORDER
Left to right, top to bottom, exactly in this order:
1. STAGEA — Nissan Stagea (1997), estate/wagon body: long five-door roof, flat rear hatch, R34-era face
2. JUMBUCK — Proton Jumbuck, small coupe utility: four-door cab, open load bed behind the cabin, low pickup bed sides
3. NEON — Dodge Neon, compact sedan: four-door saloon, short trunk, rounded nineties nose
4. XK8 — Jaguar XK8, grand tourer coupe: long bonnet, low fastback roofline, oval grille, quad round headlights

NEGATIVE
3/4 view, perspective, isometric, front view, rear view, coloured paint, filled body panels, gradients, shadows, reflections, background scenery, floor, text, labels, numbers, logos, badges, license plates, people, extra wheels, missing wheels, inconsistent scale, cropped cars, overlapping cars, visible grid lines, paper texture, noise.

OUTPUT
One 4096 x 3200 PNG containing the full 2 x 2 grid. Do not crop the cells. Keep the exact order above.
```

---

## After the page lands

`tools/build-car-art.py` reads the car order from this file and
`blueprint-prompts.md`, slices each page, and skips anything that is not in
`core.js` `CAR_NAMES`. With `prompt6.jpeg` in place the build reports:

- 101 cells read across 6 pages, 97 art files, no `no art for:` line.
- `car-art.js` gains `STAGEA`, `JUMBUCK`, `NEON`, `XK8`; only `LOCK` still falls
  back to the generic SVG sketch.
