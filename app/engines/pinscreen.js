/** Pinscreen — Raise and lower rows of pins in waves with a few delayed pin heads. */
(function () {
  'use strict';

  const { settings, surface, painter, unit, glyph } = Hora;

  function buildPinscreen() {
    // One board, one cached atlas of pin heights. Repaint only moving cells.
    const board = surface(1600, 900);
    const wave = painter();
    const pins = [];
    const lazy = { 130: 20, 214: 26, 587: 33, 672: 39 };
    const atlas = document.createElement('canvas');
    atlas.width = 40 * 33;
    atlas.height = 44;
    const heads = atlas.getContext('2d');
    for (let k = 0; k <= 32; k++) {
      const x = 20 + k * 40, y = 26 - k * .27, r = 9 + k * .09;
      heads.fillStyle = 'rgba(0,0,0,.68)';
      heads.beginPath();
      heads.ellipse(x + 2, 29, r + 1, r, 0, 0, Math.PI * 2);
      heads.fill();
      const metal = heads.createRadialGradient(x - 4, y - 5, 0, x, y, r);
      metal.addColorStop(0, '#ffffff');
      metal.addColorStop(.33, '#b9c0c9');
      metal.addColorStop(.84, '#636f7d');
      metal.addColorStop(1, '#89919a');
      heads.fillStyle = metal;
      heads.globalAlpha = .29 + k * .019;
      heads.beginPath();
      heads.arc(x, y, r, 0, Math.PI * 2);
      heads.fill();
      heads.globalAlpha = 1;
    }
    for (let rowIndex = 0; rowIndex < 20; rowIndex++) {
      for (let col = 0; col < 40; col++) {
        if (rowIndex >= 6 && rowIndex <= 13 && col >= 5 && col <= 34) continue;
        if (!settings.h24 && rowIndex === 14 && col >= 32 && col <= 34) continue;
        if (settings.date && rowIndex >= 16 && rowIndex <= 17 && col >= 10 && col <= 29) continue;
        const id = rowIndex * 40 + col;
        const d = Math.min(Math.hypot(col - 12, rowIndex - 4), Math.hypot(col - 29, rowIndex - 15));
        pins.push({ x: col * 40, y: rowIndex * 45, lag: lazy[id] || 0,
          delay: d * .077, phase: d * .85 + Math.sin(id * 317) * .2, level: -1 });
      }
    }

    function paint(state, t, animate) {
      pins.forEach(function (pin) {
        const delay = state.minute % 60 ? pin.delay : pin.x / 1100;
        const lag = state.live ? pin.lag : 0;
        const u = animate || lag ? unit((t - delay - lag) / .56) : 1;
        const press = .5 - .5 * Math.cos(Math.PI * u);
        const next = (state.minute % 2 ? -1 : 1) * (pin.lag ? 1 : Math.cos(pin.phase));
        let lift = 15 + next * 13 * (2 * press - 1) + 10 * Math.sin(Math.PI * press);
        if (state.live) lift += 1.5 * Math.sin(pin.phase + t * Math.PI / 3);
        const level = Math.min(32, Math.round(lift));
        if (level === pin.level) return;
        pin.level = level;
        board.clearRect(pin.x, pin.y, 40, 44);
        board.drawImage(atlas, level * 40, 0, 40, 44, pin.x, pin.y, 40, 44);
      });
    }

    return {
      stop: wave.stop,
      render(state) {
        if (!state.fresh) return;
        paint(state, state.second, state.animate);
        if (state.live || state.animate) wave.run(20, state.live ? (60 - state.second) * 1000 : 2200, function (ms) {
          paint(state, state.second + ms / 1000, state.animate);
        });
      }
    };
  }

  Hora.register('pinscreen', Hora.scene(buildPinscreen, glyph));
})();
