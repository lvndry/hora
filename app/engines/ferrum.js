/** Ferrum — Align iron filings with moving poles and the contours of the digits. */
(function () {
  'use strict';

  const { surface, painter, play, randomFrom, unit, glyph } = Hora;

  function buildFerrum(digits) {
    const ctx = surface(960, 540);
    const field = painter();
    const filings = [];
    const rand = randomFrom(614);
    for (let y = 8; y < 540; y += 16) {
      for (let x = 8; x < 960; x += 16) {
        if (x > 132 && x < 828 && y > 140 && y < 390) continue;
        if (x > 290 && x < 670 && y >= 390 && y < 412) continue;
        filings.push({ x: x + rand() * 9 - 4, y: y + rand() * 9 - 4, bias: 0 });
      }
    }

    function contours() {
      const samples = [];
      digits.forEach(function (el) {
        const path = el.querySelector('path');
        const rect = el.getBoundingClientRect();
        const length = path.getTotalLength();
        for (let n = 0; n < length; n += 24) {
          const p = path.getPointAtLength(n);
          samples.push([(rect.left + rect.width * .5) * 960 / innerWidth + (p.x - 120) * .54,
            (rect.top + rect.height * .5) * 540 / innerHeight + (p.y - 180) * .54]);
        }
      });
      filings.forEach(function (f) {
        let best = 10000;
        f.bias = 0;
        if (Math.abs(f.y - 270) > 200) return;
        samples.forEach(function (p) {
          const dx = p[0] - f.x, dy = p[1] - f.y;
          const d = dx * dx + dy * dy;
          if (d >= best) return;
          best = d;
          f.bias = .85 * (1 - d / 10000);
          f.angle = Math.atan2(dy, dx);
        });
      });
    }

    function draw(time) {
      const phase = time * Math.PI / 180;
      const a = 480 + Math.sin(phase) * 365, b = 270 + Math.cos(phase * 2) * 178;
      const c = 480 - Math.sin(phase * 1.5) * 358, d = 270 - Math.cos(phase) * 180;
      const sec = time % 3600;
      const focus = unit((sec - 3590) / 8) + unit(1 - sec / 6);
      const radius = 4.8 + 1.4 * Math.cos(time * Math.PI / 30);
      ctx.clearRect(0, 0, 960, 540);
      ctx.beginPath();
      filings.forEach(function (f) {
        const u = a - f.x, v = b - f.y, w = c - f.x, z = d - f.y;
        const ratio = (u * u + v * v + 80) / (w * w + z * z + 80);
        let angle = Math.atan2(v - z * ratio, u - w * ratio);
        if (f.bias) {
          const delta = f.angle - angle;
          angle += f.bias * (delta - Math.round(delta / Math.PI) * Math.PI);
        }
        if (focus) {
          const target = Math.atan2(270 - f.y, 480 - f.x);
          angle += focus * Math.atan2(Math.sin(target - angle), Math.cos(target - angle));
        }
        const dx = radius * Math.cos(angle), dy = radius * Math.sin(angle);
        ctx.moveTo(f.x - dx, f.y - dy);
        ctx.lineTo(f.x + dx, f.y + dy);
        f.tx = f.x + dx;
        f.ty = f.y + dy;
      });
      ctx.strokeStyle = '#8fa3ad';
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.fillStyle = '#E0E2DD';
      filings.forEach(function (f) { ctx.fillRect(f.tx - .75, f.ty - .75, 1.5, 1.5); });
    }

    return {
      stop: field.stop,
      render(state) {
        if (!state.fresh) return;
        contours();
        const time = state.minute * 60 + (state.live ? state.second : 6);
        draw(time);
        if (state.live) field.run(5, (60 - state.second) * 1000, function (ms) { draw(time + ms / 1000); });
        else if (state.animate) play(ctx.canvas, [{ opacity: .32 }, { opacity: .7 }, { opacity: .54 }], 5000);
      }
    };
  }

  Hora.register('ferrum', Hora.scene(buildFerrum, glyph));
})();
