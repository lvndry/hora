/** Moiré — Tilt overlapping gratings to shift the interference pattern each minute. */
(function () {
  'use strict';

  const { part, unit, glyph } = Hora;

  function buildMoire() {
    // Eight-pixel spacing and soft edges limit shimmer on TV panels.
    part('grating');
    const moving = part('grating');
    let drift;

    function stop() { if (drift) drift.cancel(); }
    return {
      stop,
      render(state) {
        if (!state.fresh) return;
        const m = state.minute % 60;
        const angle = m * .18;
        const range = 3 * unit(m / 18);
        function tilt(sign) { return 'rotate(' + (angle + sign * range) + 'deg)'; }
        stop();
        moving.style.transform = tilt(0);
        if (state.live && m) {
          drift = moving.animate([{ transform: tilt(-1) }, { transform: tilt(1) }], {
            duration: 8000, direction: 'alternate', easing: 'ease-in-out',
            iterations: Infinity, delay: -(state.now.getTime() % 16000)
          });
        }
      }
    };
  }

  Hora.register('moire', Hora.scene(buildMoire, glyph));
})();
