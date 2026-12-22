/** Resonance — Rearrange grains along the nodes of a new standing wave each minute. */
(function () {
  'use strict';

  const { part, surface, painter, play, randomFrom } = Hora;

  function buildResonance() {
    const ctx = surface(1280, 720);
    const dust = painter();
    const glint = part('glint');
    let last;

    // Keep every grain in its own small cell. Project toward a nearby nodal
    // curve of a pair of standing waves and brighten the grains near nodes.
    function pattern(state) {
      const hour = state.now.getHours(), m = state.minute % 60;
      const repeated = /^(.)\1{3}$/.test(state.time);
      const a = .022 + (hour % 6) * .004 + m * .00012;
      const b = .041 + Math.floor(hour / 6) * .005 + m * .00016;
      const k = repeated ? 1 : .64 + .32 * Math.sin(m * .31);
      const grains = [];
      const rand = randomFrom(18);
      for (let y = 3; y < 360; y += 6) {
        for (let x = 3; x < 640; x += 6) {
          let u = x + rand() * 5, v = y + rand() * 5;
          if (repeated) { u = x; v = y; }
          const ax = Math.cos(a * u), ay = Math.cos(a * v);
          const bx = Math.cos(b * u), by = Math.cos(b * v);
          const f = ax * by - k * bx * ay;
          const dx = -a * Math.sin(a * u) * by + k * b * Math.sin(b * u) * ay;
          const dy = -b * ax * Math.sin(b * v) + k * a * bx * Math.sin(a * v);
          const push = f / (.001 + dx * dx + dy * dy);
          grains.push([u - dx * push, v - dy * push, .35 + 1.65 / (1 + f * f * 9)]);
        }
      }
      return grains;
    }

    function paint(next, t) {
      ctx.clearRect(0, 0, 1280, 720);
      const shake = Math.sin(t * Math.PI);
      ctx.fillStyle = shake > .5 ? '#dba961' : '#B78A42';
      next.forEach(function (p, i) {
        const from = last[i];
        const x = from[0] * (1 - t) + p[0] * t + shake * 6 * Math.sin(i);
        const y = from[1] * (1 - t) + p[1] * t + shake * 6 * Math.cos(i);
        const r = from[2] * (1 - t) + p[2] * t;
        ctx.fillRect(640 + x, 360 + y, r, r);
        ctx.fillRect(640 - x - r, 360 + y, r, r);
        ctx.fillRect(640 + x, 360 - y - r, r, r);
        ctx.fillRect(640 - x - r, 360 - y - r, r, r);
      });
    }

    return {
      stop: dust.stop,
      render(state) {
        if (state.live && state.animate) play(glint, [{ opacity: 0 }, { opacity: .6 }, { opacity: 0 }], 960);
        if (!state.fresh) return;
        const next = pattern(state);
        if (!state.animate) {
          last = next;
          paint(next, 1);
        } else {
          dust.run(12, 5200, function (ms) {
            paint(next, ms / 5200);
            if (ms === 5200) last = next;
          });
        }
      }
    };
  }

  Hora.register('resonance', Hora.scene(buildResonance));
})();
