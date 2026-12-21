# Hora — Wave 2 Design Exploration

Ambient numeric clock for Samsung TV (Tizen 6.0 CU7105, 1.5 GB RAM, plain HTML/CSS/JS webview).
v1 is locked: **Split-Flap Noir** — flip cards, #0b0b0d page, charcoal cards, ivory digits (#f2efe6),
film grain, one flip per minute (WAAPI, prefers-reduced-motion honored — see `style.css`/`index.html`).
Rejected: analog dial, aurora gradient.

Wave-2 brief: **minimal · clear numbers (no analog hands) · motion in every concept.**
Constraints for everything below: CSS/canvas only, no heavy libs, all motion GPU-composited
(transform/opacity/text-shadow), low repaint, calm cadence (minute-scale events, sub-second settles).

All links below were fetched and verified 2026-12-21.

---

## 1. Landscape (what's current, 2026)

- **The TV ambient-clock app category is real and crowded with flip clocks.** IndieTower (one dev,
  39 titles) ships [Flip Clock TV](https://indietower.com/apps/android/com.motivateapps.flipclocktv)
  and [Elite Clock Screensaver TV](https://indietower.com/apps/android/com.motivateapps.eliteclock)
  — flip-card animation and "minimal Swiss" are the two dominant looks on Android/Google TV.
  Flip is having a moment; so is minimal Swiss numerals.
- **Browser flip clocks as "second screen / TV" products.**
  [The Flip Clock](https://www.theflipclock.com/) bills itself a "minimalist flip clock screensaver";
  [Flip Clock Online](https://flipclock.info/) sells fullscreen-on-a-TV as the core use case
  (12/24h, show/hide seconds — exactly Hora's settings rows).
- **Heritage display revival.** The Solari board (invented by Remigio Solari, Udine 1948; first
  install Liège 1956 — [official history](https://www.solari.it/en/history/),
  [Wikipedia](https://en.wikipedia.org/wiki/Split-flap_display)) is back as a hospitality object
  (TWA Hotel's restored 1962 board). Alongside it: seven-segment LCDs
  ([Wikipedia](https://en.wikipedia.org/wiki/Seven-segment_display), and the
  [DSEG font family](https://github.com/keshikan/DSEG), OFL-licensed, 50+ variants, designed so
  colon and space share width — built for clocks), nixie-tube glow
  ([Wikipedia](https://en.wikipedia.org/wiki/Nixie_tube)) and dot-matrix signs
  ([Wikipedia](https://en.wikipedia.org/wiki/Dot-matrix_display)).
- **E-paper as the calm end of the spectrum.** [e-ink-clock.com](https://e-ink-clock.com/) —
  "The time, and your day. Nothing more." — a paper-white, no-glow, partial-refresh aesthetic that
  people now treat as its own visual genre ("screen like paper").
- **Motion recipes are systematized.** [kinetics.colorion.co](https://kinetics.colorion.co/)
  catalogs exactly the micro-motions an ambient clock needs — its "Number Counter" recipe is a
  digit that bumps/overshoots on increment; spring presets are copy-paste cubic-beziers.
- **Award-tier typography clocks.** [Clock Strikes Twelve](https://www.awwwards.com/sites/clock-strikes-twelve)
  (Awwwards SOTD, score 7.41, palette: literally one color, #000) and Chris Biron's
  [flip typography animation](https://www.awwwards.com/inspiration/flip-typography-animation)
  show the type-as-hero direction is judged, not just tolerated.

**Read:** the market splits into *flip* (dominant, and Hora owns it) and *display-heritage*
(segment, nixie, dot-matrix, e-ink) plus *pure minimal type*. Wave 2 should take the heritage +
minimal-type lanes — none of them compete with v1, and all are numeric.

---

## 2. Concepts

### 1. Solari
- **Numbers:** the exact Solari board character — condensed, slightly narrow grotesque, medium
  weight, ivory on matte black; digits set in cards wider than tall (board proportions), colon
  replaced by a fixed gap. Same size logic as v1 (card height = `--h` ≈ 16vh).
- **Animation:** true Solari boards don't flip everything at once — flaps cascade. On each minute,
  cards flip with a 60–90 ms stagger, left to right, like a departures board settling. One cascade
  per minute; nothing else moves.
- **Palette:** page `#0a0908` (warm black), cards `#2a241c → #17130e`, digits `#f4ead2` (aged
  ivory), seam `rgba(0,0,0,.6)`, optional amber accent `#e0a458` for the date line.
- **Rationale:** minimal · clear numbers · animated — it's the *animated* concept par excellence:
  the cascade IS the motion, and it's mechanically the family resemblance of v1, so the picker
  reads as "same clock, different board."
- **Refs:** [solari.it/en/history](https://www.solari.it/en/history/) ·
  [Split-flap display (Wikipedia)](https://en.wikipedia.org/wiki/Split-flap_display)

### 2. Ember
- **Numbers:** elegant nixie numerals (not 7-seg) — a high-contrast monospace or a refined
  condensed face; digits sit on faint glass "tubes": a barely-visible rounded-rect vignette behind
  each digit (`border-radius`, inner shadow, ~6% white).
- **Animation:** nixie glow, not glow-loop. Idle glow is deep and steady; on the minute change the
  new digit *strikes* — glow ramps 0→full over ~1.8 s with the faintest 2-step flicker at start,
  then settles. Opacity/text-shadow only, zero layout.
- **Palette:** page `#070605`, tube `#100d0a`, digit `#ffb45c` core with `rgba(255,140,40,.35)`
  bloom, dim cathode `#4a3320`.
- **Rationale:** the warm counterpart to Noir's cold charcoal; "clear numbers" at their most
  legible-in-the-dark, and the strike-on-change gives motion meaning (the minute happened).
- **Refs:** [Nixie tube (Wikipedia)](https://en.wikipedia.org/wiki/Nixie_tube) ·
  [Flip Clock TV — ambient TV context](https://indietower.com/apps/android/com.motivateapps.flipclocktv)

### 3. Roll
- **Numbers:** tabular monospace (extend the existing IBM Plex Mono stack — same widths, so 12/24h
  toggling never reflows), each digit in a fixed cell.
- **Animation:** odometer roll. The old digit translates up out of the cell while the new one
  enters from below, ~550 ms, critically damped cubic-bezier (≈ `cubic-bezier(0.2, 0.9, 0.25, 1)`,
  no overshoot — overshoot would read as busy). Only changed cells animate; minutes-only by
  default. Reference implementation is pure CSS (`@property` + translateY strips).
- **Palette:** page `#0c0c0e`, cell `#151519` with 1 px inset seam, digit `#e8e2d0`, cell edge
  shading `rgba(0,0,0,.5)`.
- **Rationale:** minimal, mechanical, and the most "animated" of the numerals — time literally
  rolls over; the cadence (once a minute, one settle) is the calmest motion-to-information ratio here.
- **Refs:** [The Odometer Effect in CSS (master.dev)](https://blog.master.dev/the-odometer-effect-in-css/) ·
  [Kinetics — Number Counter recipe](https://kinetics.colorion.co/)

### 4. Segment
- **Numbers:** true seven-segment via the [DSEG](https://github.com/keshikan/DSEG) woff2
  (~30–60 KB, OFL) — ghost segments visible at ~8% behind lit ones, exactly like a real LCD.
- **Animation:** LCD "handoff": old numeral fades to ghost while the new lights in, ~400 ms
  crossfade; if seconds are on, the colon breathes at 1 Hz (not 2 Hz — halved for calm).
- **Palette (LCD):** page `#1a1d18`, panel `#20241d`, lit `#b9c6ad`, ghost `rgba(185,198,173,.08)`.
  **(Amber alt):** page `#120e08`, lit `#ffb454`.
- **Rationale:** the most iconic "clear numbers" ever made; ghost segments add depth without a
  single extra element. Costs a font download — the only concept with an asset dependency.
- **Refs:** [keshikan/DSEG (GitHub)](https://github.com/keshikan/DSEG) ·
  [Segment display (Wikipedia)](https://en.wikipedia.org/wiki/Seven-segment_display)

### 5. Dot
- **Numbers:** 5×7 dot-matrix digits drawn as a canvas grid (one canvas for the whole clock,
  ~10 dot rows tall — trivial fill rate), warm-white dots on black with real dot spacing.
- **Animation:** on change, dots re-settle with a diagonal ripple — each dot's new state ramps in
  with a delay proportional to (x+y), ~300 ms total. Optional slow scanline shimmer at 3% opacity
  for idle life (can be killed for max calm).
- **Palette:** page `#050505`, dot `#f0ead8`, dim dot `rgba(240,234,216,.07)`, ripple highlight
  `#ffd9a0` for ~200 ms.
- **Rationale:** signage DNA (stations, scoreboards) shrunk to a clock; the ripple is motion with
  direction, which reads as "the board updated" without any card machinery.
- **Refs:** [Dot-matrix display (Wikipedia)](https://en.wikipedia.org/wiki/Dot-matrix_display) ·
  [The Flip Clock — minimalist screensaver precedent](https://www.theflipclock.com/)

### 6. Paper
- **Numbers:** ink-dark numerals on a matte paper field — a plain humanist/mono face, generous
  letterspacing, no card geometry at all. The whole page is the display.
- **Animation:** the e-ink refresh flash. On the minute change the screen does what e-paper does:
  old digits fade to ghost → brief inverted flicker (one frame-ish, ~120 ms) → new digits print in.
  Between minutes, absolutely still.
- **Palette (light):** page `#eceae3`, ink `#17150f`, ghost `#b9b5aa`.
  **(Dark alt, for TV nights):** page `#14140f`, ink `#d8d4c8`.
- **Rationale:** proof that "calm" and "animated" aren't opposites — the refresh ritual is motion
  borrowed from a screen that changes once a minute by nature. Only light-mode variant here worth
  shipping (a TV at night is a dark room).
- **Refs:** [e-ink-clock.com](https://e-ink-clock.com/)

### 7. Strike
- **Numbers:** thin-stroke *outline* digits — stroke-only text (`-webkit-text-stroke` at ~1.5% of
  cap height, or SVG stroke), no fill. Extremely minimal: the clock is a drawing until it moves.
- **Animation:** on the minute, the new numeral *fills in* with ink via a left-to-right clip-path
  wipe over ~700 ms, and the stroke brightens as the fill passes it. Then static.
- **Palette:** page `#0b0b0d`, stroke `#3a3a42`, fill `#f2efe6` (identical family to v1 — it is
  Noir's palette with the fill removed).
- **Rationale:** maximal minimalism; the wipe is one line of CSS (animated `clip-path: inset()`)
  and the reveal makes the minute legible as an event.
- **Refs:** [Clock Strikes Twelve (Awwwards)](https://www.awwwards.com/sites/clock-strikes-twelve) ·
  [Flip typography animation (Awwwards)](https://www.awwwards.com/inspiration/flip-typography-animation)

### 8. Vellum (bonus — palette-swap candidate, not a theme)
- Not a new engine: Noir's cards with a *warm ivory page* inversion — page `#e9e4d8`, cards
  `#d8d2c2 → #c9c2ae`, digits `#211d16`, grain kept. Included only because it's a one-variable
  skin proving the flip engine's palette system before any new engine exists.
- **Refs:** [The Flip Clock](https://www.theflipclock.com/) (light minimal flip precedent) ·
  [Flip Clock Online](https://flipclock.info/) (theme system precedent)

---

## 3. Recommendation (ranked)

1. **Solari — ship first, as a SKIN of the existing engine.** It's a palette swap + a stagger on
   the WAAPI flip calls (v1 flips cards; Solari adds `animation-delay = i * 75 ms` and warm hex
   values). Near-zero risk on 1.5 GB Tizen, and it's the *proof artifact* for the skin system the
   picker needs. Cost: hours, not days.
2. **Ember — best wave-2 THEME.** Distinct lane from Noir (warm vs cool), motion with meaning
   (the strike), implemented with text-shadow/opacity only — no new DOM, no canvas, cheap on the
   webview. Clear numbers from across a room; the bloom is the whole trick and CSS does it free.
3. **Roll — best motion story if the user wants "more animation".** Reuses v1's cell geometry
   (same `--h` sizing, same flex row), swaps the flip for translateY strips; the most literal
   "animations" answer and the odometer reference is pure CSS. Slightly more work than Ember
   (per-digit strip DOM) but still trivial memory-wise.

**Runner-up:** Segment — genuinely iconic, but the only concept with a font-download dependency
on a 1.5 GB webview; keep as a later skin if DSEG subsets small.

Rejected for now: **Dot** (canvas engine is new and the ripple needs a render loop — highest cost
of the eight for the least "Hora" feel), **Paper** (light page fights a dark-room TV), **Strike**
(elegant but closest to a static clock — one effect per theme is thin), **Vellum** (fold it into
the skin palette list whenever ready).

---

## 4. Engine reuse map

| Concept | Reuses flip engine? | New rendering needed |
|---|---|---|
| Solari | **Yes — pure skin** (hex vars + WAAPI stagger) | none |
| Vellum | **Yes — pure skin** | none |
| Roll | Geometry yes, motion no — cards become digit-strip cells | translateY strips, CSS |
| Strike | Geometry yes, motion no — cards become stroke text | clip-path wipe, CSS |
| Ember | No (no cards) — but plain text + text-shadow | trivial CSS |
| Segment | No | DSEG woff2 + crossfade CSS |
| Paper | No | crossfade/flicker CSS |
| Dot | No | one canvas, ripple on minute change |

Nothing here needs a library; everything is transform/opacity/clip-path/text-shadow on the
compositor — safe for the CU7105's webview alongside the rest of the system.


---

## Wave 3 — different clocks, each with skins

**Brief (wave 3):** *"look into other, very different design ideas — I like the idea of
different clocks and then different skins for each."* The model changes: not 8 recolors of one
display, but 8 **clock architectures** — each a genuinely different way of showing and moving
time — each carrying its own 2–3 **skins** (palette + mood + one signature detail). Spread along
typography / light / nature / data / material / mechanism, and deliberately different from
flip/nixie/odometer *and* from each other. All links fetched/verified 2026-12-21.

**Platform floor (verified):** Samsung's own web-engine spec table lists the Tizen 6.0 (2021)
webview as **Chromium M76** — that, not "modern Chrome", is the real feature floor
([developer.samsung.com web-engine specs](https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html)).
So: no `@property` (85+), no flex `gap` (84+), no `inset` shorthand (87+), no `aspect-ratio`
(88+). Two honest flags on the current app: `style.css` already uses flex `gap` (`.flip-row`)
and `inset: 0` (`.grain`) — both newer than M76, so on the real TV they are either patched by
Samsung or silently ignored; check on the CU7105 before trusting either. Everything below uses
grid gap / margins / explicit offsets instead.

**Shared rules (wave 2 still applies):** CSS/WAAPI only, no libs, no canvas needed by any concept
below, no font downloads, transform/opacity motion, minute-scale events, reduced-motion honored.
The four sun-arc clocks (Astral, Tide, Umbra, Meridian) share one data source — the free, key-less
[sunrise-sunset.org API](https://sunrise-sunset.org/api) (sunrise/sunset, civil→astronomical
twilight, solar position; one GET/day cached in `localStorage`, with a hardcoded Paris seasonal
fallback table so an offline TV still works).

**Picker model:** `SKINS` becomes `[clock, skin]` pairs (e.g. `astral.nocturne`); the app.js
if/else engine map becomes a small `ENGINES` registry. Auto-rotate just cycles the pairs — no new
UI. 8 clocks × 3 skins = 24 picker entries.

---

### 1. Astral — the sky of this hour
- **Idea:** the screen becomes the sky *right now* — palette driven by real solar phase, stars
  that appear at dusk. The only clock whose look depends on the hour, not just the minute.
- **Shows / moves:** numerals stay ivory and centered; the *world around them* changes. The sky
  is 5–6 stacked full-bleed gradient layers (day / golden / civil / nautical / astronomical /
  night); on minute ticks the active layers crossfade opacity over ~40 s (CSS transition,
  compositor). ~30 two-pixel star dots fade in between civil and astronomical twilight and out at
  dawn, twinkling on 5–9 s opacity loops with staggered delays. Calm because the only idle motion
  is a slow star twinkle — everything else drifts over hours.
- **Layout:** numerals at optical center (slightly above middle), stars in the upper two-thirds,
  a hairline horizon at ~68% height, date under the horizon like a caption.
- **Skins:**
  - **Nocturne** — field navy: zenith `#050a18`, horizon `#0d1b33`, stars `#e8ecf5`, digits
    `#f2efe6`. Signature: a milky-way band — one blurred diagonal gradient at 6% opacity.
  - **Afterglow** — warm dusk that lingers: zenith `#0c0908`, horizon `#2a1608`, stars `#f5e8d0`,
    digits `#ffe9c4`. Signature: an amber afterglow wedge on the horizon that outlives sunset by
    ~20 min (a real API phase, not a fake).
  - **Moonrise** — silver-blue: `#070b12 → #16222e`, digits `#e6ecf4`, moon `#f4f1e4` with a soft
    halo. Signature: a small moon disc whose altitude is bound to the clock — it climbs through
    the night, a few pixels an hour.
- **Build:** pure CSS. Gradients don't interpolate (and M76 has no `@property` to fake it), so the
  trick is stacked layers + opacity crossfade — no canvas, no per-frame JS. Stars are divs with a
  `box-shadow` glow and an opacity-only keyframe. ~40 absolutely-positioned elements, all
  compositor; RAM negligible. New code = the solar-phase fetch/cache module (~40 lines, shared
  with Tide/Umbra/Meridian).
- **Refs:** [sunrise-sunset.org API](https://sunrise-sunset.org/api) (free, key-less, returns
  twilight + solar position) · [Sundial (iOS, Tier9 Digital)](https://sundialapp.com) — proof the
  sun-cycle dial is a proven ambient format (it renders twilight phases "in shades of blue").

### 2. Tide — water-level clock
- **Idea:** the clock floats on a sea whose level *is* the day — water rises sunrise→sunset and
  recedes at night.
- **Shows / moves:** numerals sit above the waterline, centered. The water is one full-width layer
  whose top edge (a `translateY`) maps the sun arc: 0% at sunrise, 100% at sunset (API; Paris
  fallback table offline). The level moves ~1 px/minute — invisible per tick, visible across an
  hour (`transition: transform 3 s`). Two sine-wave SVG layers (200% wide, data-URI backgrounds)
  drift endlessly via `translateX` loops at 18 s / 29 s linear — the sea is always alive, never
  busy.
- **Layout:** waterline crossing the lower half; numerals float above it (optional reflection: a
  `scaleY(-1)` copy at 8% opacity under a gradient mask — cheap, skinnable); date printed small in
  the "sky" strip above the water.
- **Skins:**
  - **Abyss** — deep sea: sky `#04090f`, water `#0a2233 → #123a52`, digits foam `#eef4f2`,
    waterline glint `#9fd8d2`. Signature: a 1-px caustic shimmer line riding the waterline.
  - **Lagoon** — dusk tide: sky `#16222c`, water `#2f6f6a → #1d4a47`, digits sand `#f0e6d2`.
    Signature: crest highlights `#cfe8e2` on the faster wave layer only.
  - **Sumi Sea** — ukiyo-e: sky `#0b0d0e`, water `#121a1e`, digits ivory `#e8e4d8`. Signature:
    waves rendered as a single-stroke white contour line — drawn, not filled.
- **Build:** CSS + two data-URI SVGs. Waves = `translateX` on oversized layers (compositor) — never
  animate `background-position` (main-thread repaint on M76). Level = one `translateY` with a long
  transition. Three composited transforms, zero per-frame JS: the cheapest "alive" effect in this
  whole file.
- **Refs:** [Tide clock (Wikipedia)](https://en.wikipedia.org/wiki/Tide_clock) — a real heritage:
  the 1667 clock of Fécamp Abbey still shows the tide state, Lier's Zimmer tower carries a tide
  dial. The concept inherits from harbour architecture, not gadgetdom.

### 3. Teletype — printed-log clock
- **Idea:** time as a printed stream — the only clock that shows time *passing*, not just time.
- **Shows / moves:** the current HH:MM prints huge at top; beneath it, the minutes that just
  passed scroll up one line per minute like a teletype/BBS session log (~6 lines of history, older
  ones fading). A block cursor blinks at 1 Hz (`steps()`). Each minute a new line prints with a
  2-px clunk (80 ms `translateX` jitter) and the strip shifts up (WAAPI, 300 ms). One print per
  minute — the cadence *is* the animation.
- **Layout:** centered monospace column; a banner line on top built from the existing locale date
  ("LUNDI 21 DÉC — EN LIGNE"); the log left-aligned inside a fixed `ch`-wide column so nothing
  ever reflows across the 12/24 h toggle.
- **Skins:**
  - **Phosphor** — green CRT: page `#050805`, text `#4be36b`, dim `#1d5c33`. Signature: scanline
    overlay (`repeating-linear-gradient` at 4%) + corner vignette.
  - **Amber** — P3 amber terminal: page `#0a0703`, text `#ffb000`, dim `#7a5300`. Signature: solid
    block cursor and a faint print-head rattle on every new line.
  - **Paper Tape** — receipt inversion: page `#e8e4da`, ink `#1a1812`, tape strip `#f4f1e8` with
    punched sprocket holes down the side. Signature: the current line underlined like a receipt
    total. (Only light skin here — dark-room caveat applies.)
- **Build:** text nodes + one `translateY` strip + a `steps()` cursor. Cheapest engine in the file;
  monospace + `ch` units keep the column stable. Trivial RAM, no filters, no canvas.
- **Refs:** [Teletype Model 33 (Wikipedia)](https://en.wikipedia.org/wiki/Teletype_Model_33) — the
  1963 ASCII machine that gave terminals their look · [ASR-33 archive (VTA)](https://vintagetechnologyarchive.com/computing/teletype/asr-33/)
  — the mechanical clunk: solenoid printer, 100 chars/s.

### 4. Ink — bleed-and-set clock
- **Idea:** numerals appear as wet ink and *set* into the page — the only organic engine here.
- **Shows / moves:** on each minute the new digit blooms in: `blur(8px) scale(1.06) opacity 0` →
  mid-bleed `blur(2px)` → `blur(0) scale(1)`, ~900 ms ease-out; the old digit fades to a 12% wash
  then clears. Idle: perfectly still (the existing grain overlay carries the texture). One soft
  bloom per minute — the calmest event curve in the file.
- **Layout:** the same centered HH:MM row (reuse geometry); the colon becomes an ink dot; date
  below in letterspaced small caps.
- **Skins:**
  - **Sumi** — ink on dark paper: page `#0e0d0b`, ink `#e6e1d3`. Signature: a small vermillion
    seal (hanko) `#b03a2e` bottom-right, stamped with the weekday — the painter's seal on a clock.
  - **Indigo** — aizome dye: page `#0a0e16`, ink `#d8e2ec`. Signature: the bleed tints indigo
    `#33507a` mid-transition — the ink is *dyed* as it settles.
  - **Vellum** — light washi: page `#e9e4d6`, ink `#1c1913`. Signature: fiber flecks (reuse the
    existing grain data-URI) + a deckled vignette. (Light caveat.)
- **Build:** WAAPI keyframes (filter + transform) on the digit spans. Honest note: M76 may not
  composite `filter` animations, so they rasterize per frame — but six 16vh spans for <1 s per
  minute is nothing. Trivial RAM.
- **Refs:** [Paper marbling / suminagashi (Wikipedia)](https://en.wikipedia.org/wiki/Paper_marbling)
  — "floating ink", 12th-century Kyoto; the Hiroba family has marbled for 55 generations since
  1151 · [suminagashi.com](https://suminagashi.com/overview/) — the technique: ink floated on
  still water, lifted by paper.

### 5. Morph — kinetic-typography clock
- **Idea:** the numerals themselves are the machine — they squash, stretch and settle.
- **Shows / moves:** same row geometry as v1 but the cards are gone: bare glyphs. On change, the
  outgoing digit squashes (`scaleY .92 / scaleX 1.06`) while the incoming one overshoots and
  settles (`scaleY 1.16 → .96 → 1`, `scaleX .92 → 1.04 → 1`), ~500 ms damped — squash-and-stretch
  cartoon physics tuned to ambient calm. One glyph pair per minute; nothing else moves, ever.
- **Layout:** centered glyph row with generous tracking; date below; the rest is negative space.
- **Skins:**
  - **Latex** — toy gloss: page `#101014`, glyphs `#f5f2ea`. Signature: an elliptical contact
    shadow under each digit that squashes in sync with the landing — you feel the weight.
  - **Mercury** — liquid metal: page `#0d0e11`, glyph a silver gradient `#d7dade → #8f959e` via
    `background-clip: text`. Signature: a specular band sweeps the glyph once as it lands.
  - **Silk** — heavy fabric: page `#150a0d`, glyph champagne `#e9d3ae`, bloom
    `rgba(233,211,174,.22)`. Signature: the morph runs slower and softer (800 ms, lower
    overshoot) — the digit *drapes* into place.
- **Build:** WAAPI transform keyframes on glyph spans. Optional upgrade: a bundled variable-font
  subset morphing `wght`/`wdth` — note the gotcha from web.dev: animate `font-variation-settings`
  directly (animating a custom property that feeds it does not interpolate). Compositor transforms;
  the only engine here that could add a font asset — skippable. Most *fun*, but architecturally
  the closest to the existing three (same row, same per-digit cells) — which is why it ranks below
  Astral/Tide despite the flash.
- **Refs:** [Introduction to variable fonts (web.dev)](https://web.dev/articles/variable-fonts) —
  the `wght`/`wdth` axes and the font-variation-settings animation gotcha · [Kinetic typography
  gallery (Memorables)](https://memorabl.es/inspiration/kinetic-typography) — the current
  type-in-motion canon (gravity clocks, morphing numerals) for cadence cues.

### 6. Clockwork — gear-train clock
- **Idea:** a visible gear train — time shown by a mechanism whose ratios are true.
- **Shows / moves:** 2–3 inline-SVG gears turn behind/beside the digits at real ratios: a small
  seconds gear at 1 rev/min, an intermediate wheel at 1 rev/hour, a great wheel at 1 rev/12 h —
  infinite `linear` rotation. The only engine that never stops moving; nothing snaps, everything
  creeps. Digits stay crisp on top; the mechanism is atmosphere.
- **Layout:** a large ghost gear (stroke-only, ~25% opacity) centered behind the digits; a smaller
  meshing gear at the colon's foot; tooth counts drawn once as static paths, ratio-correct.
- **Skins:**
  - **Brass** — movement plates: page `#0d0b08`, gear strokes `#c9a25e`, bodies `#8a6d3b`, digits
    `#efe6d0`. Signature: ruby jewel bearings `#a4243b` at each axle — one red dot per pivot.
  - **Blueprint** — draughtsman's table: page `#0a1420`, lines `rgba(220,232,242,.55)`, digits
    `#dce8f2`. Signature: dimension callouts (hairline + tick ends) annotating the gear ratios —
    the clock labels its own truth.
  - **Steel** — the v1 match: page `#0b0b0d`, gears `#3a3d44`, digits `#f2efe6`. Signature:
    côtes de Genève striping on the back plate (barely-there `repeating-linear-gradient`).
- **Build:** three static SVG paths + WAAPI `rotate` infinite linear. Rotation is
  compositor-friendly, but this is the only engine that animates while idle — the GPU ticks
  forever (mitigation: TV standby suspends the webview; app.js already resyncs on wake). Heaviest
  of the eight to *draw* (tooth geometry), not to run.
- **Refs:** [Antikythera mechanism (Wikipedia)](https://en.wikipedia.org/wiki/Antikythera_mechanism)
  — the 2nd-century-BC geared analogue computer; the ancestry of "time you can see the math of."

### 7. Umbra — sundial shadow clock
- **Idea:** time as light — a sundial's shadow sweeps the dial; the numerals sit in the sun at its
  center.
- **Shows / moves:** a hairline dial ring with 24 tick marks; one wide, soft-edged shadow bar (a
  gradient-softened wedge — *not* a blur filter) rotates from sunrise to sunset: long and dark at
  dawn, shortest at solar noon (the real sundial fact — noon is the shortest-shadow moment), then
  fades to night. The angle updates per minute (0.25°/min — imperceptible; shadow *length* carries
  the legibility). At noon the shadow tip meets a faint pool of light.
- **Layout:** numerals centered inside the ring (they stay the hero); ring at ~70 vh diameter;
  date outside the ring at the bottom.
- **Honest flag:** nearest cousin to the rejected analog dial — but there is no hand: the indicator
  is a soft *shadow of light*, and the digits remain primary. Show the user before investing.
- **Skins:**
  - **Travertine** — carved stone: page `#171310`, dial `#241d15`, shadow `rgba(0,0,0,.55)`,
    digits `#e8dcc2`. Signature: a gnomon pin with a highlight at the ring's center.
  - **Gilt** — brass dial: page `#100c06`, ring + ticks `#b08d4f`, shadow `#140b16`, digits
    `#f0e2c0`. Signature: gilt ticks brighten as the shadow passes them (opacity set per tick —
    no animation, just state).
  - **Noon** — daylight stone: page `#e9e6df`, shadow `#b9b4a8`, digits `#17150f`. Signature: a
    warm pool of light at the gnomon. (Light caveat.)
- **Build:** one rotating gradient bar (transform) + a static ring/ticks. Softness comes from
  gradient alpha stops — zero filter cost. Angle/length math is shared with the Astral solar
  module.
- **Refs:** [Sundial (Wikipedia)](https://en.wikipedia.org/wiki/Sundial) — gnomon and hour-line
  mechanics · [Noon (Wikipedia)](https://en.wikipedia.org/wiki/Noon) — solar noon = meridian
  transit, the shortest shadow: the concept's anchor fact.

### 8. Meridian — day-line clock
- **Idea:** time as position — one luminous line is the whole day; a sun-dot creeps along it.
- **Shows / moves:** a full-width hairline at ~62% height = dawn→dusk (night gradient zones at both
  ends); a soft dot rides it, `translateX` by day-progress (1 px/minute, no snap). A faint pulse
  when the dot crosses the noon mark. Digits shrink to a subordinate readout above the line — or
  hide entirely: the only clock where numerals aren't the hero. Bold option, deliberately.
- **Layout:** digits small, centered, above the line; sunrise/sunset times labeled at the line's
  two ends (from the API); date left-aligned on the line. The line is the instrument.
- **Skins:**
  - **Dawnline** — page `#0a0c12`, line gradient `#1b2a4a → #e08a3c → #1b2a4a`, dot `#ffd9a0`.
    Signature: a soft glow trail behind the moving dot.
  - **Graphite** — page `#0c0c0e`, line `#2a2a30`, dot `#f2efe6`. Signature: hour ticks along the
    line with numerals every 6 h — a ruler, not decoration.
  - **Signal** — page `#050807`, line thin `#4be36b`, dot `#eafff0`. Signature: ticks as notches;
    terminal minimalism.
- **Build:** a gradient strip + one `translateX` dot + static ticks. Trivially cheap. The concept
  that challenges the app's spine (clear numbers) — which is exactly why it's a real candidate,
  not filler.
- **Refs:** [Year Progress (theyearprogress.app)](https://theyearprogress.app/) — the "time as a
  filling bar" genre, proven motivating · [Daytime (Wikipedia)](https://en.wikipedia.org/wiki/Daytime)
  — the sun-above-horizon window the line represents.

---

## Wave 3 — platform + cost summary

**M76-safe:** `transform`/`opacity`/WAAPI, grid `gap`, margins, `text-shadow`, `clip-path`,
`steps()` keyframes, data-URI SVG backgrounds, `background-clip: text`, conic-gradient (69+).
**Avoid:** flex `gap`, `inset` shorthand, `@property`, `aspect-ratio`, `background-position`
animation (main-thread paint), big `filter` blurs, `letter-spacing`/`width` animation (layout
thrash). **Check on the real TV:** the current app already ships flex `gap` (`.flip-row`) and
`inset` (`.grain`) — both post-M76 features, so either Samsung patched them or they're silently
ignored today.

**Cost profile:** every engine is DOM/SVG/CSS — zero canvas, zero downloads, zero libs. Each new
engine ≈ a few KB of CSS + a few dozen lines of JS; each skin is a `[data-skin]` palette block
like the existing four. Only Clockwork and Tide animate while idle (both slow composited
transforms; standby suspends them). The solar module (fetch → cache → phase) is written once with
Astral and feeds Tide, Umbra and Meridian.

## Wave 3 — ranking (wave-4 picks)

1. **Astral** — the biggest change in kind: the first Hora clock that looks different at 9 am
   than at 1 am, keyed to Saint-Ouen's real sun. Nothing in the current picker does this; it's the
   maximum "very different" for medium-low cost (stacked gradient crossfades + ~30 star dots +
   one cached API call, all compositor opacity). Also builds the shared solar module the other
   three nature clocks need.
2. **Tide** — the most beautiful new geometry and the cheapest "alive" feeling in the file (two
   `translateX` wave layers + one level transform). Pure nature lane, zero overlap with
   flip/nixie/odometer, and it inherits Astral's solar plumbing — build order Astral → Tide is
   free reuse.

**Runners-up:** **Teletype** — cheapest engine and the most different *information* architecture
(a history log), but the least "ambient TV" and most gadget-flavored; **Ink** — cheapest organic
motion and a lovely seal-signature skin, but the closest to the existing typographic lane.

**Honest holds:** **Clockwork** — charming, but heaviest to draw and the only never-still engine;
**Morph** — the most fun, yet architecturally the nearest cousin of the existing three (same row,
same per-digit cells); **Umbra** — needs user sign-off first (analog-dial déjà vu); **Meridian** —
the bold wildcard that dethrones the numerals; keep as a spike if the user wants provocation.

## Wave 3 — engine map

| Clock | Renders | Motion type | Idle motion | Shared solar module |
|---|---|---|---|---|
| Astral | stacked gradient layers + dot divs | opacity crossfade per phase | star twinkle | yes |
| Tide | water layer + 2 SVG wave layers | translateY level + translateX waves | wave drift | yes |
| Teletype | text rows in a strip | translateY per printed minute | cursor blink | no |
| Ink | digit spans (WAAPI filter+transform) | one bloom per minute | none | no |
| Morph | glyph spans (WAAPI transform) | squash/stretch per change | none | no |
| Clockwork | 3 static SVG gear paths | infinite linear rotation | constant creep | no |
| Umbra | rotating gradient bar + static ring | per-minute angle/length set | none | yes |
| Meridian | gradient strip + translateX dot | 1 px/min dot creep | none | yes |
