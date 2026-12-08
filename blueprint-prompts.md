# NFSU2 blueprint grid — image generation prompts

97 cars, split into 5 self-contained prompts. Each prompt produces one large grid image.

| Prompt | Cars | Grid |
|---|---:|---|
| 1 | 1–20 | 5 × 4 |
| 2 | 21–40 | 5 × 4 |
| 3 | 41–60 | 5 × 4 |
| 4 | 61–80 | 5 × 4 |
| 5 | 81–97 | 5 × 4 |

## How to use

- Paste one prompt at a time into the image agent. Each prompt is complete on its own.
- Output is one **4096 × 3200** PNG per prompt, 5 columns × 4 rows.
- Keep the cells in the listed order; crop them left-to-right, top-to-bottom.
- Use the asset name as the filename base, e.g. `240SX-side.png`.
- If the model cannot resolve all cars in one pass, split the prompt into two 10-car passes and keep the same 5 × 4 grid with empty white cells; do not change the drawing style.
- The app card supplies the car name, so the image itself must contain no text.
- Use a real reference image per car when the model supports image references; the asset names and labels are the primary identity.

---

### Prompt 1 — cars 1–20

```text
TASK
Create ONE high-resolution landscape image containing a 5-column x 4-row grid of side-view technical blueprint illustrations of the cars listed below.

CANVAS
- 4096 x 3200 pixels, landscape.
- Pure solid white background: #FFFFFF.
- 5 columns, 4 rows, equal cells.
- 24 px pure white gutters between cells; no visible grid lines.
- Each car centered in its own cell, same visual scale, same ground line.

STYLE
- Perfect orthographic side elevation (straight profile), front of every car facing right.
- Monochrome blue-grey technical line art: primary line #5E7185, secondary construction line #8A9AA8.
- 2-3 px consistent stroke at final resolution; no fills.
- Flat automotive service-manual / blueprint silhouette. No shading, no gradients, no colour, no 3D, no perspective.
- Draw body outline, roofline, window outlines, door shut lines, handles, wheel arches, wheels with spokes, headlight/taillight shapes, mirrors, spoiler or ducktail where applicable, exhaust tip, panel gaps, and subtle dimension ticks.
- No text, no labels, no numbers, no logos, no brand badges, no license plates, no watermarks.
- No shadows, no reflections, no background scenery, no floor, no paper texture, no noise.
- Keep every car fully inside its cell; never crop wheels, roof or bumpers.

ORDER
Left to right, top to bottom, exactly in this order:
1. 200SXS14A — 200SX S14a (sports coupe)
2. 240SX — 240SX (sports coupe)
3. 3000GT — 3000GT (sports coupe)
4. 300ZX — 300ZX (sports coupe)
5. 350Z — 350Z (sports coupe)
6. 4DR_SEDAN — sedan (sedan)
7. 4DR_SEDAN02 — sedan 02 (sedan)
8. 959 — 959 (sports coupe)
9. 996 — 996 (sports coupe)
10. A3 — A3 (compact hatchback)
11. ACCORD — ACCORD (sedan)
12. AMBULANCE — AMBULANCE (ambulance van)
13. BB6 — Prelude BB6 (sports coupe)
14. BMW850 — BMW850 (sports coupe)
15. BOXSTER986 — Boxster 986 (roadster)
16. BUS — BUS (city bus)
17. CELICA — CELICA (sports coupe)
18. CELICAT205 — Celica GT-Four (sports coupe)
19. CHARGER — CHARGER (sports coupe)
20. CIVIC — CIVIC (compact hatchback)

NEGATIVE
3/4 view, perspective, isometric, front view, rear view, coloured paint, filled body panels, gradients, shadows, reflections, background scenery, floor, text, labels, numbers, logos, badges, license plates, people, extra wheels, missing wheels, inconsistent scale, cropped cars, overlapping cars, visible grid lines, paper texture, noise.

OUTPUT
One 4096 x 3200 PNG containing the full grid. Do not crop the cells. Keep the exact order above.
```

### Prompt 2 — cars 21–40

```text
TASK
Create ONE high-resolution landscape image containing a 5-column x 4-row grid of side-view technical blueprint illustrations of the cars listed below.

CANVAS
- 4096 x 3200 pixels, landscape.
- Pure solid white background: #FFFFFF.
- 5 columns, 4 rows, equal cells.
- 24 px pure white gutters between cells; no visible grid lines.
- Each car centered in its own cell, same visual scale, same ground line.

STYLE
- Perfect orthographic side elevation (straight profile), front of every car facing right.
- Monochrome blue-grey technical line art: primary line #5E7185, secondary construction line #8A9AA8.
- 2-3 px consistent stroke at final resolution; no fills.
- Flat automotive service-manual / blueprint silhouette. No shading, no gradients, no colour, no 3D, no perspective.
- Draw body outline, roofline, window outlines, door shut lines, handles, wheel arches, wheels with spokes, headlight/taillight shapes, mirrors, spoiler or ducktail where applicable, exhaust tip, panel gaps, and subtle dimension ticks.
- No text, no labels, no numbers, no logos, no brand badges, no license plates, no watermarks.
- No shadows, no reflections, no background scenery, no floor, no paper texture, no noise.
- Keep every car fully inside its cell; never crop wheels, roof or bumpers.

ORDER
Left to right, top to bottom, exactly in this order:
1. CIVICEG — Civic EG6 (compact hatchback)
2. CIVICEK9 — Civic EK9 (compact hatchback)
3. COBRA — COBRA (sports coupe)
4. COROLLA — COROLLA (compact hatchback)
5. CORSA — CORSA (compact hatchback)
6. CORVETTEC5 — Corvette C5 (sports coupe)
7. COUPE — COUPE (sports coupe)
8. CRXDS — CRX del Sol (roadster)
9. CRXSIR — CRXSIR (compact hatchback)
10. E36 — M3 E36 (sedan)
11. ECLIPSE — ECLIPSE (sports coupe)
12. ECLIPSE03 — Eclipse 03 (sports coupe)
13. ELISE — ELISE (roadster)
14. ESCALADE — ESCALADE (full-size SUV)
15. ESCORT — ESCORT (compact hatchback)
16. EVO9IX — Lancer Evo IX (sedan)
17. FAIRZ — FAIRZ (sports coupe)
18. FIRETRUCK — FIRETRUCK (fire truck)
19. FOCUS — FOCUS (compact hatchback)
20. FTOGPR — FTO GP (sports coupe)

NEGATIVE
3/4 view, perspective, isometric, front view, rear view, coloured paint, filled body panels, gradients, shadows, reflections, background scenery, floor, text, labels, numbers, logos, badges, license plates, people, extra wheels, missing wheels, inconsistent scale, cropped cars, overlapping cars, visible grid lines, paper texture, noise.

OUTPUT
One 4096 x 3200 PNG containing the full grid. Do not crop the cells. Keep the exact order above.
```

### Prompt 3 — cars 41–60

```text
TASK
Create ONE high-resolution landscape image containing a 5-column x 4-row grid of side-view technical blueprint illustrations of the cars listed below.

CANVAS
- 4096 x 3200 pixels, landscape.
- Pure solid white background: #FFFFFF.
- 5 columns, 4 rows, equal cells.
- 24 px pure white gutters between cells; no visible grid lines.
- Each car centered in its own cell, same visual scale, same ground line.

STYLE
- Perfect orthographic side elevation (straight profile), front of every car facing right.
- Monochrome blue-grey technical line art: primary line #5E7185, secondary construction line #8A9AA8.
- 2-3 px consistent stroke at final resolution; no fills.
- Flat automotive service-manual / blueprint silhouette. No shading, no gradients, no colour, no 3D, no perspective.
- Draw body outline, roofline, window outlines, door shut lines, handles, wheel arches, wheels with spokes, headlight/taillight shapes, mirrors, spoiler or ducktail where applicable, exhaust tip, panel gaps, and subtle dimension ticks.
- No text, no labels, no numbers, no logos, no brand badges, no license plates, no watermarks.
- No shadows, no reflections, no background scenery, no floor, no paper texture, no noise.
- Keep every car fully inside its cell; never crop wheels, roof or bumpers.

ORDER
Left to right, top to bottom, exactly in this order:
1. G35 — G35 (sports coupe)
2. G55 — G55 (full-size SUV)
3. GOLF — GOLF (compact hatchback)
4. GS300 — GS300 (sedan)
5. GT86ZN — GT86ZN (sports coupe)
6. GTI3 — Golf GTI Mk3 (compact hatchback)
7. GTO — GTO (sports coupe)
8. HATCHBACK — HATCHBACK (compact hatchback)
9. HATCHBACK02 — HATCHBACK02 (compact hatchback)
10. HUMMER — HUMMER (full-size SUV)
11. IF — IF (sports coupe)
12. IMPALA — IMPALA (sedan)
13. IMPREZA — IMPREZA (sports coupe)
14. IMPREZAWRX — Impreza WRX (sports coupe)
15. INFIFX45 — FX45 (sports coupe)
16. INTEGRA — INTEGRA (sports coupe)
17. IS300 — IS300 (sedan)
18. LANCER — LANCER (sedan)
19. LANCEREVO4 — Lancer Evo IV (sedan)
20. LANCEREVO8 — Lancer Evo VIII (sedan)

NEGATIVE
3/4 view, perspective, isometric, front view, rear view, coloured paint, filled body panels, gradients, shadows, reflections, background scenery, floor, text, labels, numbers, logos, badges, license plates, people, extra wheels, missing wheels, inconsistent scale, cropped cars, overlapping cars, visible grid lines, paper texture, noise.

OUTPUT
One 4096 x 3200 PNG containing the full grid. Do not crop the cells. Keep the exact order above.
```

### Prompt 4 — cars 61–80

```text
TASK
Create ONE high-resolution landscape image containing a 5-column x 4-row grid of side-view technical blueprint illustrations of the cars listed below.

CANVAS
- 4096 x 3200 pixels, landscape.
- Pure solid white background: #FFFFFF.
- 5 columns, 4 rows, equal cells.
- 24 px pure white gutters between cells; no visible grid lines.
- Each car centered in its own cell, same visual scale, same ground line.

STYLE
- Perfect orthographic side elevation (straight profile), front of every car facing right.
- Monochrome blue-grey technical line art: primary line #5E7185, secondary construction line #8A9AA8.
- 2-3 px consistent stroke at final resolution; no fills.
- Flat automotive service-manual / blueprint silhouette. No shading, no gradients, no colour, no 3D, no perspective.
- Draw body outline, roofline, window outlines, door shut lines, handles, wheel arches, wheels with spokes, headlight/taillight shapes, mirrors, spoiler or ducktail where applicable, exhaust tip, panel gaps, and subtle dimension ticks.
- No text, no labels, no numbers, no logos, no brand badges, no license plates, no watermarks.
- No shadows, no reflections, no background scenery, no floor, no paper texture, no noise.
- Keep every car fully inside its cell; never crop wheels, roof or bumpers.

ORDER
Left to right, top to bottom, exactly in this order:
1. LEONCP — LEONCP (compact hatchback)
2. LFA — LFA (sports coupe)
3. M3GTR — M3GTR (sports coupe)
4. MERC560SE — 560 SEC (sports coupe)
5. MIATA — MIATA (roadster)
6. MINIVAN — MINIVAN (minivan)
7. MR2AW1 — MR2 AW11 (roadster)
8. MRS — MRS (roadster)
9. MUSTANGGT — Mustang GT (sports coupe)
10. NAVIGATOR — NAVIGATOR (full-size SUV)
11. NEONC — NEONC (compact hatchback)
12. NSX — NSX (sports coupe)
13. NSX91 — NSX NA1 (sports coupe)
14. PANELVAN — PANELVAN (panel van)
15. PARCELVAN — PARCELVAN (parcel van)
16. PEUGOT — PEUGOT (compact hatchback)
17. PEUGOT106 — PEUGOT106 (compact hatchback)
18. PICKUP — pickup (pickup truck)
19. R33 — R33 (sports coupe)
20. R5TURBO — Renault 5 Turbo (sports coupe)

NEGATIVE
3/4 view, perspective, isometric, front view, rear view, coloured paint, filled body panels, gradients, shadows, reflections, background scenery, floor, text, labels, numbers, logos, badges, license plates, people, extra wheels, missing wheels, inconsistent scale, cropped cars, overlapping cars, visible grid lines, paper texture, noise.

OUTPUT
One 4096 x 3200 PNG containing the full grid. Do not crop the cells. Keep the exact order above.
```

### Prompt 5 — cars 81–97

```text
TASK
Create ONE high-resolution landscape image containing a 5-column x 4-row grid of side-view technical blueprint illustrations of the cars listed below.

CANVAS
- 4096 x 3200 pixels, landscape.
- Pure solid white background: #FFFFFF.
- 5 columns, 4 rows, equal cells.
- 24 px pure white gutters between cells; no visible grid lines.
- Each car centered in its own cell, same visual scale, same ground line.

STYLE
- Perfect orthographic side elevation (straight profile), front of every car facing right.
- Monochrome blue-grey technical line art: primary line #5E7185, secondary construction line #8A9AA8.
- 2-3 px consistent stroke at final resolution; no fills.
- Flat automotive service-manual / blueprint silhouette. No shading, no gradients, no colour, no 3D, no perspective.
- Draw body outline, roofline, window outlines, door shut lines, handles, wheel arches, wheels with spokes, headlight/taillight shapes, mirrors, spoiler or ducktail where applicable, exhaust tip, panel gaps, and subtle dimension ticks.
- No text, no labels, no numbers, no logos, no brand badges, no license plates, no watermarks.
- No shadows, no reflections, no background scenery, no floor, no paper texture, no noise.
- Keep every car fully inside its cell; never crop wheels, roof or bumpers.

ORDER
Left to right, top to bottom, exactly in this order:
1. RSX — RSX (sports coupe)
2. RX7 — RX7 (sports coupe)
3. RX8 — RX8 (sports coupe)
4. S2000 — S2000 (roadster)
5. SAVANNA — SAVANNA (sports coupe)
6. SC300Z30 — SC300Z30 (sports coupe)
7. SENTRA — SENTRA (compact hatchback)
8. SILVIA — SILVIA (sports coupe)
9. SKYLINE — SKYLINE (sports coupe)
10. SUPRA — SUPRA (sports coupe)
11. SUPRAGA70 — Supra GA70 (sports coupe)
12. SUV — SUV (full-size SUV)
13. TAXI — TAXI (sedan taxi)
14. TAXI02 — TAXI02 (sedan taxi)
15. TIBURON — TIBURON (sports coupe)
16. TT — TT (sports coupe)
17. VIPER — VIPER (sports coupe)

The final 3 cells must remain completely empty pure white.

NEGATIVE
3/4 view, perspective, isometric, front view, rear view, coloured paint, filled body panels, gradients, shadows, reflections, background scenery, floor, text, labels, numbers, logos, badges, license plates, people, extra wheels, missing wheels, inconsistent scale, cropped cars, overlapping cars, visible grid lines, paper texture, noise.

OUTPUT
One 4096 x 3200 PNG containing the full grid. Do not crop the cells. Keep the exact order above.
```
