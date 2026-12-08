# NgawiGarage — Tuning House UI/UX Revamp Specification

This specification defines the complete UI/UX architecture, layout hierarchy, skeuomorphic component styling, and state-management flow for the **NgawiGarage — Tuning House** (Need for Speed: Underground 2 Save Editor) web application.

---

## 1. Core Design Philosophy & Constraints

1. **Preserve Existing Typography:** Do **not** import, override, or modify the application's existing font stack. Use the app's native sans-serif and monospace font families as-is.
2. **No Colored Rounded Text Pill Badges:** Do **not** wrap status labels, counters, or metadata tags in tinted rounded pill containers (e.g., avoid `bg-amber-500/20 rounded-full px-2` around static text). Display status indicators as clean, unboxed uppercase monospace text paired with small hardware LED dots (`6px`–`8px` circles).
3. **Skeuomorphic Hardware Tactility:**
   - Maintain the matte anodized dark chassis (`#111215` background, `#191c21` surface cards, `#0e1013` recessed wells) and warm amber (`#ff9e3b`) accent palette alongside the functional Dark/Light rocker toggle.
   - **Embossed & Textured Buttons:** Every interactive button (`.hw-btn-ivory`, `.hw-btn-amber`, `.hw-btn-dark`) must feature micro-grain surface texture (`radial-gradient` stipple), multi-stop vertical bevel gradients, directional borders (bright top/left highlight edge, dark `2px` bottom shadow edge), subtle drop shadow, and a `1px` downward press translation on `:active`.
   - **Recessed LCD Wells (`.hw-lcd-well`):** Numeric inputs, stage counters, and dyno chart canvases sit inside dark recessed wells (`#08090b` to `#111317`) with deep inner shadows (`inset 0 3px 9px rgba(0,0,0,0.92)`).
   - **Ribbed Metallic Slider Knobs & Grooved Rocker Switches:** Range inputs use machined metallic thumbs with vertical grip grooves; boolean switches use recessed pill tracks with convex metallic knobs.

---

## 2. Global Persistent Header & Session State

Replace per-field submit buttons (`Apply`, `Rename`, `Set`) with **live in-memory editing** and a sticky global top bar:

- **Left:** Brand mark (`NG` inside a recessed LCD well) + `NgawiGarage / TUNING HOUSE`.
- **Center:** Decorative perforated speaker grille vent + plain monospace telemetry (`[● Green LED] NFS Underground 2 / {Driver} · 54,966 B`) + live unsaved change counter (`• N unsaved changes` in amber text when dirty).
- **Right:**
  - `Revert` button (embossed dark button, disabled when clean, restores baseline snapshot when clicked).
  - `Export Save` button (embossed amber button, downloads `{Driver}.profile`, clears dirty state, updates baseline snapshot; bound to `Ctrl/Cmd + S`).
  - `DARK / LIGHT` hardware rocker switch.
- **Undo Support:** Maintain a 30-step JSON snapshot stack bound to `Ctrl/Cmd + Z`.

---

## 3. Home View: Single-Column Vertical Flow

The Home View (`#view-garage`) uses a **single-column vertical stack** (`max-w-[1280px]`, `space-y-5`) in this exact top-to-bottom order:

### Section A: Architectural Garage Poster Banner (Top)
- Full-width industrial garage bay header (`.garage-arch-banner`) featuring:
  1. **Top Steel I-Beam Fascia:** Riveted steel header bar with elevation & bay coordinates (`BAY 01-05 // ELEV +4.20M`, `STEEL TRUSS 04 • BAYVIEW DISTRICT`) and an amber status LED.
  2. **Overhead Downlights:** Three warm amber light strips casting radial illumination downward onto the bay floor.
  3. **Architectural Facade:** Left and right metallic roller-shutter louver wings (`.garage-louver-wing`) flanking the centered **Bayview Garage Amba (`BGA`)** crest emblem mounted in a riveted dark steel frame.
  4. **Foundation Sill:** Bottom status strip (`BAYVIEW GARAGE AMBA // BGA` · `NFS UNDERGROUND 2 CAREER & GARAGE WORKSPACE`).

### Section B: Saves Profile & World Card (Middle — Between Banner and Cars)
- Placed directly below the poster banner and above the vehicle roster as a full-width horizontal card (`grid-cols-1 md:grid-cols-2 xl:grid-cols-4`).
- **Header Row:** `SESSION / Profile & World` title on the left; embossed `Load Profile / Backup` button on the right (opens drag-and-drop `.profile` / `.zip` modal).
- **Four Equal Control Modules:**
  1. **Credits:** Recessed `$` LCD input + four embossed ivory quick-set buttons (`1M`, `10M`, `99M`, `Max`). Live updates without an `Apply` button.
  2. **Driver:** Recessed `ID` ASCII input (`maxlength="15"`). Live updates without a `Rename` button.
  3. **Stage:** Recessed 7-segment amber stage readout (`00`–`06`) paired with embossed ivory `▲` / `▼` stepper buttons and stage description text (`06 · Post-career (all barriers open)`).
  4. **Clear Roam Overrides:** Grooved hardware rocker toggle (`settings.ini · block · cars · collide · friends`) with `ENABLED / DISABLED` monospace indicator.
- *Note:* Remove the redundant 8-card read-only summary grid (`Driver`, `Stage`, `Money`, `Progress`) that previously duplicated this data.

### Section C: Garage Cars Roster (Bottom of Main Content)
- Full-width hardware chassis card displaying `Cars · X Of 25 In Use` (`4 Career · 0 Garage` in plain amber monospace text).
- **Filter Controls:** Two embossed buttons on the top right: `Career Slots (1–5)` and `All Slots (1–25)`.
- **Sequential Slot Grid (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`):**
  - Render slots sequentially (`Slot 01` through `Slot 05` in Career mode), including explicit dashed empty slot placeholders (e.g., `SLOT 04 · Empty Career Slot`) so there are no numbering gaps.
  - Each occupied car card displays: `Slot XX`, plain `OWNED` status text, blueprint wireframe silhouette, vehicle title & sublabel, `Top Speed` / `Acceleration` / `Handling` horizontal progress bars, parts/uniques/widebody summary line, and a full-width embossed `Open Tune →` button.

---

## 4. Car Workbench View: Two-Tab Cockpit

Clicking any car opens the **Car Workbench** (`#view-workbench`):

### Sticky Workbench Header
- Left: Embossed `← Back to Garage` button + `[◀] [Car Dropdown] [▶]` quick-cycle controls.
- Center: Two embossed sub-tab buttons: `⚡ Dyno & Tuning` and `⚙ Parts & Uniques (9/9)`.
- Right: Bay & handle metadata (`Bay 1 · career save · handle 0x319ABCA1`).

### Sub-Tab A: Dyno & Tuning (Side-by-Side Cockpit)
1. **Top Toolbar:**
   - Event mode buttons (`Circuit`, `Drag`, `Drift`, `Street X`, `URL`) with an amber LED dot on any event modified from stock (`100`).
   - Embossed preset & bulk action buttons: `Stock Setup`, `Max Curve`, `Ramp Curve`, `Copy To All Events`, plus `Load Preset...` dropdown and `Save Preset` button.
   - Collapsible `Raw Hex ▾` button revealing the live 41-byte hex string inside a recessed LCD drawer (hidden by default to reduce clutter).
2. **Left Column (6 cols): Mechanical Setup Sliders:**
   - Collapsible hardware sections (`Suspension`, `Drivetrain`, `Nitrous`, `Tires & Brakes`, `Aerodynamics`).
   - Each parameter row includes label (double-click resets to `100`), ribbed metallic slider (`0`–`200`), and recessed numeric input box.
3. **Right Column (6 cols, Sticky): Interactive 9-Point Dyno Curves:**
   - **ECU Curve** and **Turbo Curve** stacked in the right column so users can adjust mechanical sliders while watching both curves simultaneously.
   - SVG charts support pointer-dragging individual nodes (`1`–`9`), double-clicking a node to reset to `100`, quick pattern buttons (`Stock 100`, `Ramp`, `Flat 200`), and 9 synced numeric input boxes beneath each graph.

### Sub-Tab B: Parts & Uniques
1. **Outrun Unique Upgrades (3×3 Switchboard):**
   - 9 interactive hardware toggle cards (`Weight Reduction`, `Transmission`, `Nitrous`, `Engine`, `Turbo`, `Suspension`, `Brakes`, `ECU`, `Tires`) + `Toggle All Uniques` button.
2. **Inventory & 420-Byte Unlock Table:**
   - Recessed counters for `Shop Stock (56/56)`, `Unlock Table (420/420)`, and `Body Bitmask (220/220)` + embossed action buttons (`Unlock All Parts`, `Equip Extreme`, `Body Kits`, `All Cars`).
3. **Widebody Kit Selector:**
   - Dropdown (`Apocalypse`, `Vortex`, `Vapor`, `None / Stock`) that immediately updates the car's widebody label on the Garage Roster.

---

## 5. Bottom-Most Save Diagnostics & Checksum Bar

Move low-level binary verification details to the very bottom of the page (above the footer) inside a compact 6-column horizontal strip:

1. **Checksums:** `[● A ok] [● B ok] [● header ok]`
2. **File:** `career save · 54,966 B · compat 0x100`
3. **Blocks:** `A 8 · B 54930`
4. **Garage:** `v2 · 20 × 2034 B · paired`
5. **Events:** `299 active entries`
6. **Backup Ring:** Embossed toggle button (`Backup · 15 Entries ▾`) that expands an archive drawer listing recent local ring backups.