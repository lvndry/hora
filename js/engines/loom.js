/** Loom — Weave one thread per minute, colored by the phase of daylight. */
(function () {
  'use strict';

  const { part, surface, play, phaseOf } = Hora;

  function buildLoom() {
    const cloth = surface(960, 1440);
    const shuttle = part('shuttle');
    const selvedge = part('selvedge');

    function thread(state, y) {
      const phase = phaseOf(state.solar, y);
      const day = phase === 'day', twilight = phase === 'golden' || phase === 'civil' || phase === 'predawn';
      const repeat = day ? 8 : twilight ? 5 : 12;
      const band = Math.floor(y / 60);
      cloth.fillStyle = day ? '#DDD4BC' : twilight ? '#ba8063' : '#87929d';
      cloth.globalAlpha = day ? .11 : .07;
      cloth.fillRect(0, y, 960, 1);
      cloth.globalAlpha = twilight ? .53 : .27;
      for (let x = 0; x < 960; x += repeat) {
        let offset = (y + Math.floor(x / 60) + band) % repeat;
        if ((band + Math.floor(x / 60)) % 2) offset = repeat - offset;
        cloth.fillRect(x + offset, y, day ? 4 : 2, 1);
      }
    }

    return {
      solar: true,
      enter: [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }],
      render(state) {
        if (state.fresh) {
          if (!state.animate || !state.minute) {
            if (state.animate) {
              const old = surface(960, 1440);
              old.drawImage(cloth.canvas, 0, 0);
              play(old.canvas, [{ opacity: 1 }, { opacity: 0 }], 8000).onfinish = function () { old.canvas.remove(); };
            }
            cloth.clearRect(0, 0, 960, 1440);
            for (let y = 0; y < state.minute; y++) thread(state, y);
          }
          thread(state, state.minute);
          shuttle.style.top = (state.minute / 14.4) + '%';
          selvedge.style.top = state.now.getHours() * 100 / 24 + '%';
          if (state.animate) {
            play(shuttle, [{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }], 2240);
            play(cloth.canvas, [{ transform: 'translateY(-2px)' }, { transform: 'translateY(0)' }], 520, 2080);
          }
        }
        if (state.live && state.animate) play(selvedge, [{ opacity: .6 }, { opacity: 1 }, { opacity: .6 }], 980);
      }
    };
  }

  Hora.register('loom', Hora.scene(buildLoom));
})();
