# NgawiGarageTuningHouse — browser save bench

Skeuomorphic single page for NFSU2 career saves: aluminium panels, LCD
readouts, physical switches and faders. Load a file, change money, driver,
stage, tuning, unique categories or part unlocks, then export it. No framework,
no build step, no dependencies, no upload: a handful of static files plus a
test harness.

```
index.html   bench shell + panel markup
styles.css   light aluminium / dark garage hardware theme
core.js      format code — career profile, N2GA garage, zip read/rebuild (DOM-free)
widebody.js  widebody kit hashes for the 28 cars that support them
car-art.js   car asset -> sliced blueprint art manifest
car-art/     97 side-view line-art cutouts, one per car with a blueprint
app.js       UI wiring - Garage and Car Workbench views
fonts/       self-hosted Saira + Orbitron + JetBrains Mono (variable woff2)
test/        node harness for core.js
tools/       build-car-art.py — re-slices the blueprint grids
```

## Use

Open `index.html` (double-click is enough) and drop either:

- the **career profile** — the file with no extension, 54,966 bytes,
  `NFS Underground 2/<name>/<name>` inside the game's save folder;
- the **whole backup `.zip`** from Saves → Download backup on nfsu2mod.xyz /
  nfsu2.xyz.

It prints the container, checksums, driver, stage, money, garage slots and —
for a backup — whether `GARAGE.DAT` still pairs with the profile. The Garage
view holds the profile controls and a grid of car cards; selecting a card opens
that car's Tuning bench, and **Back to Garage** returns. Then:

| field | offset | notes |
| --- | --- | --- |
| money | `0x0A16A` | int32, 0..2,147,483,647 |
| driver | `0x0D225` | Latin-1, up to 31 bytes |
| stage | `0x0A175` | 0 intro, 1-5 career, 6 post-career |

Every edit recomputes the container's three CRCs with the game's own algorithm
(MSB-first CRC-32, poly `0x04C11DB7`, first four bytes of the range as the seed —
see `core.js`). `GARAGE.DAT` is never touched: its FNV-1a fingerprint covers
career bytes `[36, 39266)` and the money sits past that, so the pairing survives.

## Cars

The save holds 5 career slots at `0x5868`, `0x7F2` bytes each. `GARAGE.DAT` holds
one 2,034-byte record per further slot: **5 records on plain nfsu2-web (slots
6-10), 20 on the nfsu2mod fork (slots 6-25)** — so this version gives a career
25 cars in total. Each garage record keeps its slot handle at `+4` even when
empty and its payload starts 8 bytes in, so the same offsets apply as in a
career slot (`+0x14` car type, `+0x2BC` model key, `+0x27C` used flag).

The Garage view shows one card per used car with its own side-view blueprint
line drawing and a Top Speed / Acceleration / Handling summary. Empty bays
collapse into a Show Empty Bays latch. Each card names the car's own asset: a
car type is `bStringHash` of the name (`h = 0xFFFFFFFF`, then `h = h*33 + byte`
per upper-case character), and the table holds the 98 `CARS\<name>` entries the
recompiled nfsu2mod.xyz build loads — its 94 base cars plus `STAGEA`,
`JUMBUCK`, `NEON` and `XK8`, minus the `959`, `IF`, `LEONCP` and `LFA` folders
that build drops. A hash outside that set shows as `Unknown Vehicle` rather
than a guess.

A few models sit in another car's asset slot, so the label follows the model on
screen rather than the folder name: `MERC560SE` shows the Mercedes-Benz 190E
2.5-16 Evo II, `ELISE` the Lotus Elise S1 (1999), `M3GTR` the BMW M3 E46, and
`STAGEA`/`JUMBUCK` the Nissan Stagea (1997) and Proton Jumbuck.

The card art is one transparent `car-art/<ASSET>.webp` per car, sliced from the
generated blueprint grids in `blueprint-car-asset/` by `tools/build-car-art.py`
and listed in `car-art.js`. Ink is baked for the light bench and the dark theme
lifts it with a filter, so the same file reads on both. Every asset has a cut
except the `LOCK` placeholder, which falls back to the generic SVG sketch. To
regenerate:

```sh
python tools/build-car-art.py   # needs pillow + numpy
```

The grids are drawn from two prompt documents: `blueprint-prompts.md` (pages
1–5, the original 97 cars) and `blueprint-prompts-missing.md` (page 6, the four
cars the recompiled build added). The slicer reads the car order out of both and
matches page *n* to prompt block *n*.

The card foot shows fitted parts, owned uniques and the fitted widebody kit;
selecting the card opens the Tuning bench for that bay. The summary bars are
derived from the installed part flags, the nine unique dwords and the ECU/turbo
curves, so they move as the build changes.

The Progress card counts stage completion: each stage record at `0x9962` holds
`1` at `+0xFC` once that stage is done. Verified against a fresh stage-0 save
(all zero) and a stage-6 save (all one), so it reports 0/6 through 6/6.

**Roam overrides.** `settings.ini` keys `roam_block`, `roam_max_cars`,
`roam_collide` and `roam_friends` (read by the site as `NFSU2_ROAM_*`) can carry
another session's block, car count or friend name into your profile. The
`clear roam overrides` checkbox — on by default, remembered in this browser —
drops those four lines on export and leaves every other key byte-identical.

## Buying parts

The tuning bench's `Parts` row shows `owned · unlocked · body` and four buttons:
`Unlock All Parts`, `Equip Extreme`, `Body Kits` and `All Cars`. The unlock
buttons work from the game's own unlock table, the same 420 sparse bytes
NFSU2-ProfileCreator writes as `0xFF` (`+0x462`–`+0x7E1`, split into body 220,
specialities 80, graphics 112 and performance 8). A `0xFF` byte means the part is
owned.

- `Unlock All Parts` writes all 420 bytes, enables every active performance
  flag in the 68 bytes at `+0x310` (54 flags; IDs 33/34 are absent), sets the 56
  purchase bits and sets all nine unique dwords. The car is owned **and**
  equipped.
- `Equip Extreme` does the same install/uniques without rewriting ownership.
- `Body Kits` writes only the 220 body-part unlock bytes.
- `All Cars` owns and equips every car in use, including the top widebody kit
  for every car that supports one.

The 68 bytes at `+0x310` are the fitted bytes; `Unlock All Parts` and
`Equip Extreme` rewrite them, `Body Kits` leaves them alone. Writes are car-record
writes, so a career edit re-links the garage fingerprint on export and a garage
edit just carries the modified file.

The nine outrun-unique performance categories (weight reduction, transmission,
nitrous, engine, turbo, suspension, brakes, ECU, tyres) are independent dwords at
`+0x2E8`, and each is a sliding 0/1 skeuomorphic toggle in the combined
**Outrun Uniques & Parts** card. `Unlock All Parts`, `Equip Extreme` and
`All Cars` set all nine.

## Widebody kits

`widebody.js` carries the four kits (Vapor, Mantis, Armageddon, Apocalypse) for
the 28 cars that support them, generated from the mod's `GLOBALB.BUN`. The
`Widebody` row appears on those cars and equips the selected kit by writing:

- visual slot 6 (`+0x18 + 6*4`), the widebody descriptor;
- slots 17–22, the six widebody door/panel/sill parts;
- slots 59–62, the four widebody decals;
- aero flags 58, 61, 64 and 67, with 56–67 cleared first, matching the game's
  widebody branch.

The select shows the currently fitted kit, so the garage card's visual hashes and
the tuning bench stay in sync. Cars without a widebody in the catalogue do not
show the row.

## Tuning

The Tuning bench reads the same car records the garage cards show. It is one
page, not a tabbed cockpit: the car's side-view art and the event / preset rack
sit side by side at the top, the mechanical racks and the dyno curves fill the
middle, and the combined uniques & parts card and the widebody panel follow
underneath. The car
selector switches to any used car (career slot 1-5 or `GARAGE.DAT` slot 6-25),
then pick one of the five event
setups — Circuit, Drag, Drift, Street X, URL. Each setup is 41 raw bytes at
`+0x354 + event*41`:

| bytes | control |
| --- | --- |
| 0-8 | front/rear springs, shocks, sway bars, ride heights, steering ratio |
| 9-15 | final drive and 1st-6th gear |
| 16-17 | nitrous duration and flow |
| 18-20 | brake bias, front/rear tire grip |
| 21-22 | front/rear downforce |
| 23-31 | 9-point ECU curve |
| 32-40 | 9-point turbo curve |

That layout and the `0..200` range come from the way
[nfsu2perflab.com](https://nfsu2perflab.com/) reads the same career record: its
dyno loader maps each byte through the game's tuning-load function, with `100`
(0x64) as stock/neutral and `200` (0xC8) as the highest value the game's own
writer emits. This editor keeps the bytes raw: the 23 scalar bytes are direct
faders with exact number boxes, and the ECU and turbo maps are 9-point curve
editors with one LCD cell per point.

The raw 41-byte line above the controls is the exact data read from the save.
`Reset All` (bottom right of the event card) writes 100 to all 41 bytes of the
selected event. Each curve editor has its own `Stock` / `Ramp` / `Max` buttons
that only move that map's 18 curve bytes, and `Copy To All` copies the selected
setup into all five events. The nine outrun-unique dwords at `+0x2E8` are the
unique upgrades, shown as one 0/1 sliding toggle per performance category in the
combined card below the car. The `Unlock All Parts`,
`Equip Extreme`, `Body Kits` and `All Cars` buttons own and/or equip the parts,
and the `Widebody` row equips a kit where one exists.

`Save` stores a car's whole 205-byte tuning block plus its nine uniques in this
browser (`localStorage`), and the `Apply Preset` list restores it onto any other
car — that is how you move a tuned/glitched setup from one car (or from another
save) onto yours. Presets never leave the machine.

**Car writes and the garage fingerprint.** GARAGE.DAT fingerprints career bytes
`[36, 39266)`, which covers all five career car records — so any tuning write
invalidates the pairing. The app notices and rewrites the fingerprint inside
`GARAGE.DAT` on export, reporting `re-links on export` until it does. The
`cars untouched` line only appears for money/driver/stage edits; a car edit says
`car record written` instead.

**Renaming.** The name is stored in five places, and a rename now moves all of
them:

| where | what |
| --- | --- |
| `0xD225` | 32-byte driver field |
| `0xD250`, `0xD264` | two 20-byte copies in the auxiliary object |
| `settings.ini` | `roam_name = …` (the free-roam name) |
| `autosave-profiles.txt` | the list of profiles the page has set to autosave |
| `gamefile.bin` | three zero-padded fields, rewritten in place so no offset moves |

nfsu2-web also lists profiles by folder, so the zip entries move with it:
`NFS Underground 2/<old>/<old>` and its `GARAGE.DAT`, plus the mod's own
`BayviewForever/endless-career/<name>/` and `carlot/<name>.txt`. Text entries are
patched as whole words, `gamefile.bin` only where the field is NUL-terminated, and
the export refuses a name another profile in the archive already owns. Names may
not contain `\ / : * ? " < > |` or control characters.

**Garage slots 6–25** tune the same way — click a garage car and the same
`tune`, `unique` and `parts` panels appear. Those records live in `GARAGE.DAT` itself, at
`32 + n*2034` with the payload 8 bytes in, so the writes need no fingerprint
work: the career save is left byte-identical and the rebuilt archive simply
carries the edited `GARAGE.DAT` (reported as `GARAGE.DAT written`, then
`N B differ in GARAGE.DAT`).


Editing money touches neither the car records (`0x5868-0x8022`) nor the
fingerprinted range, and the status says so on every edit: `cars untouched ·
garage still paired`. If a future field ever did reach the cars, that line turns
red.

Exporting a backup returns the same archive with only those bytes changed -
the other 136 entries are sliced straight out of the original file, so a 448 MB
backup rebuilds in about a second without ever landing in memory. Then
Saves → **Restore** in the browser, pick the exported zip, and choose *Keep this
browser's*.

## Tests

```sh
node test/core.test.js path/to/backup.zip path/to/profile
```

Checks the CRCs against a real save, that a money edit changes exactly
`0x14..0x1C` and `0x0A16A..0x0A16E`, that every other zip entry survives byte
for byte, and that the garage fingerprint still matches afterwards.

## Zip notes

Reads central-directory offsets and inflates only what it needs with
`DecompressionStream('deflate-raw')`; writes plain stored entries with the
original timestamps. zip64 archives are rejected on purpose (the site never
makes them). No zip libraries.
