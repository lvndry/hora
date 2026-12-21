/** Rake — Draw expanding rings in the sand around the two minute stones. */
(function () {
  'use strict';

  const { row, part, painter, unit, glyph } = Hora;

  function buildRake() {
    // Each stone carries its own 24vh patch of sand, even off a 16:9 panel.
    const ripple = painter();
    const patches = [];
    row.querySelectorAll('.points i').forEach(function (stone) {
      const canvas = part('rings', stone, 'canvas');
      canvas.width = canvas.height = 192;
      patches.push(canvas.getContext('2d'));
    });

    function rings(ages, seconds, changed, sweep) {
      patches.forEach(function (sand, i) {
        sand.clearRect(0, 0, 192, 192);
        const phase = (seconds / 12 + i * .29) % 1;
        let count = 6 + ages[i] * 5;
        if (changed.indexOf(i + 2) >= 0) count = 3 + (count - 3) * sweep;
        for (let k = phase; k < count; k++) {
          const radius = 23 + k * 6;
          sand.globalAlpha = unit(count - k) * unit(k) * unit((85 - radius) / 40);
          sand.beginPath();
          sand.arc(96, 96, radius, 0, 2 * Math.PI);
          sand.lineWidth = 2.5;
          sand.strokeStyle = '#493820';
          sand.stroke();
          sand.beginPath();
          sand.arc(96, 96, radius + 2.2, 0, 2 * Math.PI);
          sand.lineWidth = 1.6;
          sand.strokeStyle = '#c9b48c';
          sand.stroke();
        }
      });
    }

    return {
      stop: ripple.stop,
      render(state) {
        if (!state.fresh) return;
        const m = state.minute % 60;
        // The upper and lower rings grow over the hour and ten minutes respectively.
        const ages = [m / 60, (m % 10) / 10];
        const t = state.second;
        rings(ages, t, state.changed, state.animate ? 0 : 1);
        if (state.live || state.animate) ripple.run(6, state.live ? (60 - state.second) * 1000 : 6000, function (ms) {
          rings(ages, t + (state.live ? ms / 1000 : 0), state.changed, unit(ms / 6000));
        });
      }
    };
  }

  Hora.register('rake', Hora.scene(buildRake, glyph));
})();
