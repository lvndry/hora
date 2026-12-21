/** Harmonograph — Trace a damped pendulum curve and start a new drawing every hour. */
(function () {
  'use strict';

  const { part, surface, painter, play, glyph } = Hora;

  function buildHarmonograph() {
    let ink = surface(1920, 1080);
    const nib = part('nib');
    const pen = painter();
    let step = 0, ratio, phase;

    // Twenty samples per second. Advance on this same lattice after wake,
    // skipping exactly the last twenty segments of each minute.
    function point(k) {
      const t = k * Math.PI / 613;
      const r = Math.exp(-.32 * k / 72000);
      return [960 + r * (451 * Math.cos(t + phase) + 406 * Math.cos(t * ratio)),
        516 + r * (251 * Math.sin(t + phase) - 224 * Math.sin(t * ratio))];
    }

    function trace(end) {
      let p = point(step);
      while (step < end) {
        const stop = Math.min(end, step + 1180 - step % 1200);
        if (step < stop) {
          ink.beginPath();
          ink.moveTo(p[0], p[1]);
          while (step < stop) {
            p = point(++step);
            ink.lineTo(p[0], p[1]);
          }
          // Reuse the pen-down path for a faint halo, including on replay.
          ink.globalAlpha = .075;
          ink.lineWidth = 5;
          ink.stroke();
          ink.globalAlpha = .54;
          ink.lineWidth = 1.7;
          ink.stroke();
        }
        if (step < end) {
          step = Math.min(end, stop + 20);
          p = point(step);
        }
      }
      nib.style.transform = 'translate(' + p[0] / 19.2 + 'vw,' + p[1] / 10.8 + 'vh)';
      nib.hidden = step % 1200 >= 1180;
    }

    return {
      stop: pen.stop,
      render(state) {
        if (!state.fresh) return;
        const m = state.minute % 60;
        if (!m || ratio === undefined) {
          if (state.animate) {
            trace(72000);
            const old = ink.canvas;
            play(old, [{ opacity: 1 }, { opacity: 0 }], 30000).onfinish = function () { old.remove(); };
            ink = surface(1920, 1080);
          } else ink.clearRect(0, 0, 1920, 1080);
          const h = state.now.getHours();
          phase = h * 2.39996;
          ratio = (2 + h % 5) * (1.003 + ((state.dailySeed % 101) - 50) * .000006);
          ink.strokeStyle = '#E4E1D8';
          step = 0;
        }
        const start = m * 1200;
        trace(start + Math.floor(state.second * 20));
        if (state.live) pen.run(20, (60 - state.second) * 1000, function (ms) {
          trace(start + Math.floor((state.second + ms / 1000) * 20));
        });
      }
    };
  }

  Hora.register('harmonograph', Hora.scene(buildHarmonograph, glyph));
})();
