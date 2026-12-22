/** Ductus — Write the digits with a drying brush and stamp the day of the week. */
(function () {
  'use strict';

  const { part, painter, play, randomFrom, unit } = Hora;

  function brushPaper() { return '<canvas width="288" height="420"></canvas>'; }

  function buildDuctus(digits) {
    // Separate pen-down paths in writing order, in local paper coordinates.
    const forms = [
      ['M150 40C22 23 10 380 139 378C257 377 274 45 144 40'],
      ['M55 121Q114 84 157 39L141 374', 'M56 378L221 371'],
      ['M47 125C63 -7 265 15 229 138Q214 191 42 377Q162 361 248 371'],
      ['M44 94Q89 15 194 46C270 74 188 176 108 196C296 154 268 399 114 375Q54 368 36 311'],
      ['M185 35L36 268L254 254', 'M201 62L181 385'],
      ['M79 45L57 196C163 116 274 198 220 315C187 392 81 399 41 330', 'M74 49L232 39'],
      ['M218 45C111 25 40 170 46 271C56 415 229 410 235 276C240 146 99 155 48 247'],
      ['M33 59L247 42Q140 211 93 382'],
      ['M149 38C67 38 13 119 144 201C282 281 239 376 139 378C36 379 -4 283 143 201C268 127 230 37 144 38'],
      ['M233 158C246 -5 62 3 49 136C40 262 179 252 232 155Q218 368 72 382']
    ];
    // Sun through Saturday, cut into the seal as 日 月 火 水 木 金 土.
    const marks = [
      'M6 4H18V20H6ZM6 12H18', 'M4 21Q7 17 7 12V4H18V20H15M7 9H18M7 14H18',
      'M12 3Q13 17 3 21M12 10Q14 18 21 21M4 8L6 13M20 7L16 12',
      'M12 3V21H9M3 9H8Q7 15 3 18M12 7Q15 16 21 18M20 6L15 11',
      'M3 8H21M12 3V21M12 8Q8 16 3 18M12 8Q16 16 21 18',
      'M2 10L12 3L22 10M6 10H18M4 14H20M12 10V20M4 20H20M6 16L8 19M18 16L16 19',
      'M5 10H19M12 3V20M3 20H21'
    ];
    const seal = part('seal');
    const hand = painter();
    const samples = {};

    function sample(d) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      const length = path.getTotalLength(), points = [];
      const count = Math.ceil(length / 2);
      for (let j = 0; j <= count; j++) {
        const p = path.getPointAtLength(j * length / count);
        points.push({ x: p.x, y: p.y });
      }
      return points;
    }

    function write(el, n, dry, seed, liveTip) {
      const ctx = el.firstChild.getContext('2d');
      ctx.clearRect(0, 0, 288, 420);
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 28 - dry * 10;
      ctx.strokeStyle = '#aaa295';
      forms[n].forEach(function (d) { ctx.stroke(new Path2D(d)); });
      ctx.lineCap = 'round';
      // Isolate a few loose hairs on the newest digit. Only their opacity
      // changes as the ink dries, leaving the body of the numeral solid.
      let tip = ctx;
      if (liveTip) {
        const loose = part('bristles', el, 'canvas');
        loose.width = 288;
        loose.height = 420;
        tip = loose.getContext('2d');
        tip.lineCap = 'round';
        tip.strokeStyle = '#1A1A18';
      }
      const strokes = samples[n] || (samples[n] = forms[n].map(sample));
      const random = randomFrom(seed);
      const load = 1 - .7 * dry;
      // A dense core and twelve split bristles. Fixed offsets persist along
      // the normal of the stroke, so bare paper shows through in long streaks.
      const brush = [{ offset: 0, width: .44 + load * .92 }];
      for (let k = 0; k < 12; k++) brush.push({
        offset: (k % 2 ? -1 : 1) * (.36 + Math.floor(k / 2) * .126),
        width: (.13 + random() * .15) * (.28 + load)
      });
      const offsets = [];
      let duration = 0;
      strokes.forEach(function (points) { duration += 320 + points.length * 2; });
      ctx.strokeStyle = '#1A1A18';
      function paint(ms) {
        let start = 0;
        strokes.forEach(function (points, i) {
          const span = 320 + points.length * 2;
          const t = unit((ms - start) / span);
          start += span;
          const end = Math.floor((points.length - 1) * (.5 - .5 * Math.cos(Math.PI * t)));
          const first = offsets[i] || 0;
          if (first >= end) return;
          for (let j = first; j < end; j++) {
            const a = points[j], b = points[j + 1], dx = b.x - a.x, dy = b.y - a.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            const pressure = .83 + .12 * Math.sin(j * .041 + i) + .09 * dy / len;
            const r = (17 + load * 12) * pressure * (.62 + .38 * unit((points.length - j) / 22));
            for (let l = 0; l < brush.length; l++) {
              const hair = brush[l], offset = hair.offset * r;
              const layer = l && l % 3 === 0 ? tip : ctx;
              layer.lineWidth = r * hair.width;
              layer.beginPath();
              layer.moveTo(a.x - dy / len * offset, a.y + dx / len * offset);
              layer.lineTo(b.x - dy / len * offset, b.y + dx / len * offset);
              layer.stroke();
            }
          }
          offsets[i] = end;
        });
      }
      return { duration, paint };
    }

    return {
      stop: hand.stop,
      render(state) {
        const m = state.minute % 60;
        if (state.fresh) {
          const queue = [];
          let duration = 0;
          digits.forEach(function (el, i) {
            const job = write(el, state.time[i], m / 60, state.dailySeed + i * 347 + m, i === 3 && state.live);
            if (state.changed.indexOf(i) < 0) job.paint(job.duration);
            else {
              job.start = duration;
              duration += job.duration;
              queue.push(job);
            }
          });
          if (duration) hand.run(24, duration, function (ms) {
            queue.forEach(function (job) { job.paint(ms - job.start); });
          });
          if (!m || !state.animate) {
            seal.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + marks[state.now.getDay()] + '"/></svg>';
            const angle = 'rotate(' + ((state.dailySeed + state.now.getHours() * 7) % 13 - 6) + 'deg)';
            seal.style.transform = angle;
            if (state.animate) play(seal, [
              { transform: angle + ' scale(1.7)', opacity: 0 },
              { transform: angle + ' scale(.91)', opacity: 1 },
              { transform: angle + ' scale(1)', opacity: 1 }
            ], 450, duration);
          }
        }
        if (state.live) {
          const gloss = .86 - state.second * .005;
          const hairs = digits[3].lastChild;
          hairs.style.opacity = gloss;
          if (state.animate) play(hairs, [{ opacity: gloss }, { opacity: gloss + .13 }, { opacity: gloss }], 1000);
        }
      }
    };
  }

  Hora.register('ductus', Hora.scene(buildDuctus, brushPaper));
})();
