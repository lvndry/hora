/** Cloister — Move a shaft of sunlight across the stone face throughout the day. */
(function () {
  'use strict';

  const { row, part, play, move, unit } = Hora;

  function buildCloister() {
    part('stone');
    const glow = part('uplight');
    const lamp = part('floor-lamp', glow);
    const beam = part('sunshaft');
    const upper = part('slit upper');
    const lower = part('slit lower');
    return {
      solar: true,
      render(state) {
        const sun = state.solar;
        const t = state.minute + state.second / 60;
        const noon = sun.noon || Math.round((sun.sunrise + sun.sunset) / 2);
        let x = (t - noon) / (t < noon ? noon - sun.sunrise : sun.sunset - noon);
        x = Math.max(-1.3, Math.min(1.3, x));
        const light = unit(Math.min((t - sun.civilBegin) / (sun.sunrise - sun.civilBegin),
          (sun.civilEnd - t) / (sun.civilEnd - sun.sunset)));
        const ms = light && state.animate && (state.live ? 990 : 8000);
        if (state.live && state.animate && light < 1) {
          play(lamp, [{ opacity: .4 }, { opacity: .68 }, { opacity: .4 }], 980);
        }
        glow.style.opacity = 1 - light;
        beam.style.opacity = light;
        upper.style.opacity = lower.style.opacity = light * unit(1 - Math.abs(x) * 2);
        move(beam, 'translateX(' + x * 61 + '%)', ms);
        move(upper, 'translateX(' + x * 55 + 'vw)', ms);
        move(lower, 'translateX(' + x * 33 + 'vw)', ms);
        if (state.fresh) {
          row.style.setProperty('--cast-x', -x * light * 2.8 + 'vh');
          row.style.setProperty('--cast-y', (light * 2.2 - .95) + 'vh');
        }
      }
    };
  }

  Hora.register('cloister', Hora.scene(buildCloister));
})();
