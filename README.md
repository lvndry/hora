# Hora

Seventeen ambient clock engines for a Samsung TV — an odometer, a split-flap clock,
a sunlit cloister, a zen garden, birds that land on the digits. Pick one with the
remote, or let Random choose.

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

24-hour time, seconds, date, skin, and auto-rotate (every ten minutes). Seconds
show as a small themed readout. Any key opens settings; ↑↓ move, ←→ or OK change,
BACK closes. Choices persist.

## Install

Open `index.html` directly to preview the clocks. Hora uses classic scripts
for Chromium M76 on Samsung TVs (Tizen 5.5+). Build the widget from the
repository root. The `-FS` option drops stale files from an existing widget.

```sh
zip -X -FS hora.wgt config.xml index.html icon.png css/*.css css/engines/*.css app/*.js app/engines/*.js
```

Then install with `sdb install hora.wgt`, or push it through Tizen Homebrew /
[tizen-tap](https://github.com/lvndry/tizen-tap).

## License

MIT
