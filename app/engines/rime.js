/** Rime — Accumulate snow on each digit and release it when the digit changes. */
(function () {
  'use strict';

  const { settings, row, part, surface, painter, randomFrom, glyph } = Hora;

  const snowTiles = [];

  function snowTile(depth) {
    if (snowTiles[depth]) return snowTiles[depth];
    const random = randomFrom(278 + depth);
    const ctx = surface(640, 180, 'flakes');
    ctx.fillStyle = '#fff';
    for (let i = 0; i < (depth ? 26 : 68); i++) {
      ctx.globalAlpha = .17 + random() * .52;
      ctx.beginPath();
      ctx.arc(random() * 640, random() * 180, .4 + depth * .6 + random() * .6, 0, Math.PI * 2);
      ctx.fill();
    }
    snowTiles[depth] = 'url(' + ctx.canvas.toDataURL() + ')';
    ctx.canvas.remove();
    return snowTiles[depth];
  }

  function buildRime(digits) {
    // Two tiled depth planes, painted once. Only the collapsing caps need a painter.
    const planes = [21, 13].map(function (period, depth) {
      const layer = part('snowfall');
      layer.style.backgroundImage = snowTile(depth);
      return { layer, period: period * 1000 };
    });
    const caps = digits.map(function (el) { return part('cap', el.parentNode); });
    const burst = painter();
    const ctx = surface(960, 540, 'drift');
    row.appendChild(ctx.canvas);
    const accumulation = [0, 0, 0, 0];

    function thickness(minutes) { return Math.log(1 + minutes) * .56; }

    function release(changed, seed) {
      const rand = randomFrom(seed);
      const snow = [];
      changed.forEach(function (i) {
        const rect = caps[i].getBoundingClientRect();
        // At minute resolution include the final minute on the outgoing ledge.
        const deposit = thickness(accumulation[i] + (settings.secs ? 0 : 1));
        const count = Math.ceil(8 + deposit * deposit * 15);
        for (let k = 0; k < count; k++) {
          snow.push({
            x: (rect.left + rect.width * rand()) * 960 / innerWidth,
            y: (rect.top + rect.height * rand()) * 540 / innerHeight,
            wind: rand() * 140 - 70, speed: 160 + rand() * 350, r: 1 + rand() * 3
          });
        }
      });
      ctx.fillStyle = '#fff';
      burst.run(20, 4300, function (ms) {
        ctx.clearRect(0, 0, 960, 540);
        if (ms === 4300) return;
        const t = ms / 4300;
        ctx.globalAlpha = 1 - t;
        ctx.beginPath();
        snow.forEach(function (p) {
          const x = p.x + p.wind * t, y = p.y + p.speed * Math.pow(t, 1.65);
          ctx.moveTo(x + p.r, y);
          ctx.arc(x, y, p.r, 0, Math.PI * 2);
        });
        ctx.fill();
      });
    }

    function stopSnow() {
      burst.stop();
      planes.forEach(function (p) { if (p.animation) p.animation.cancel(); });
    }

    return {
      stop: stopSnow,
      render(state) {
        if (state.live && !state.animate) {
          planes.forEach(function (p) {
            p.animation = p.layer.animate([{ transform: 'translateY(-33.333333%)' }, { transform: 'translateY(0)' }],
              { duration: p.period, delay: -(state.now.getTime() % p.period), iterations: Infinity });
          });
        }
        if (state.changed.length) release(state.changed, state.dailySeed + state.minute);
        const h = state.now.getHours();
        // In twelve-hour mode the leading 1 lasts from ten through twelve.
        let age = settings.h24 ? h % 10 : ((h % 12) + 2) % 12;
        if (!settings.h24 && age >= 3) age -= 3;
        const m = state.minute % 60;
        const ages = [age * 60 + m, m, m % 10, 0];
        caps.forEach(function (cap, i) {
          const n = state.time[i];
          accumulation[i] = ages[i] + state.second / 60;
          cap.style.height = thickness(accumulation[i]) + 'vh';
          cap.style.width = ('457'.indexOf(n) >= 0 ? (n === '4' ? 28 : 77) : n === '1' ? 24 : 47) + '%';
          cap.style.left = ('14'.indexOf(n) >= 0 ? (n === '4' ? 54 : 43) : (100 - parseFloat(cap.style.width)) / 2) + '%';
          cap.classList.toggle('shelf', '0689'.indexOf(n) >= 0);
          cap.style.setProperty('--shelf', n === '9' ? '17vh' : '29vh');
        });
      }
    };
  }

  Hora.register('rime', Hora.scene(buildRime, glyph));
})();
