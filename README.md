# Hora

Ambient clocks for a Samsung TV. Seventeen worlds, one time.

The TV becomes a clock — a flip clock, a nixie tube, an odometer, a cloister lit
by the real sun, a zen garden, a sunflower that follows it. Each clock is its
own engine. Pick one with the remote and it fills the screen; Random picks for
you, and auto-rotate cycles through all seventeen every ten minutes.

![All seventeen clocks](screenshot.png)

## The clocks

| Clock | What it is |
|---|---|
| Roll | Odometer — digits roll forward into place |
| Noir | Split-flap cards, once a minute |
| Cloister | A shaft of light crosses a stone niche with the sun |
| Carry | A kinetic sculpture collects time, one sphere a minute |
| Porter | A very small person lives inside the numerals |
| Rime | Snow accumulates on the digits and avalanches when they change |
| Resonance | Chladni dust reorganizes into a new pattern every minute |
| Loom | A shuttle weaves the minutes into cloth |
| Ferrum | Iron filings follow moving magnetic poles |
| Herbarium | A plant grows through the day and folds at night |
| Canter | A shutter-band cinema strip beneath the time |
| Perch | Birds land on the numerals; a murmuration at the hour |
| Harmonograph | A pendulum draws one silk figure per hour |
| Ductus | A brush writes each digit; the ink runs dry through the hour |
| Rake | A zen garden; rake rings record each stone's age |
| Moire | Two gratings interfere — the fringes are the minutes |
| Pinscreen | A pin board where lazy pins lag behind as ghosts |

## Settings

24-hour time, seconds, date, skin, and auto-rotate. Seconds are expressed
through each world's motion, never as extra numbers. Any key on the remote
opens settings; ↑↓ move, ←→ or OK change, BACK closes. Choices persist.

## Install

One Tizen widget for Samsung TVs (Tizen 5.5+). Build it by zipping the five
app files:

```sh
zip -X hora.wgt config.xml index.html app.js style.css icon.png
```

Then install with `sdb install hora.wgt`, or push it through Tizen Homebrew /
[tizen-tap](https://github.com/lvndry/tizen-tap).

## Tech

Plain HTML/CSS/JavaScript — no frameworks, no build step, no network
dependency (solar data caches daily, with an offline table as fallback). It
runs on the TV's Chromium M76 webview: no flex `gap`, no `inset`, no
`place-items`, and every animation is a bounded transform/opacity/WAAPI layer.
Each clock reconstructs its state from time alone, so waking the TV never
replays a missed minute.

## License

MIT