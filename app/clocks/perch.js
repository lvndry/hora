/** Perch — Land a bird each minute and lift the flock on the hour. */
(function () {
  'use strict';

  const { surface, painter, unit, glyph } = Hora;

  function buildPerch() {
    // A single strip above the type keeps the lift to one layer, even at :59.
    const sky = surface(1920, 390, 'sky');
    const flight = painter();
    const flock = [];
    const body = new Path2D('M-10 -2L-5 -6Q-1 -7 1 -10Q5 -13 7 -9L10 -8L7 -7Q5 1 -2 -3L-5 -5Z');
    const wingsUp = new Path2D('M4 -5Q-2 -18 -14 -16L-4 -5Z');
    const wingsDown = new Path2D('M4 -7Q-8 -6 -11 6L-1 -2Z');
    let wind;
    // A permutation of fifteen places per wire. Leave the last space
    // beside the half-hour bird so it can spread its wings.
    for (let id = 1; id <= 59; id++) {
      let index = (id * 17 + 26) % 60;
      if (index === 56) index = 30;
      else if (index === 30) index = 56;
      const wire = index % 4;
      const slot = Math.floor(index / 4);
      flock.push({
        x: [288, 576, 1056, 1344][wire] + 13 + slot * 18.7 - (id === 30 ? 9 : 0),
        size: id === 30 ? 1.72 : .9 + .09 * (id % 3),
        phase: id * 2.4, marked: id === 17, wire
      });
    }

    function bird(b, x, y, wing) {
      sky.save();
      sky.translate(x, y);
      sky.scale(wind * b.size, b.size * (wing ? 1 : 1.36));
      sky.fillStyle = '#8A9199';
      sky.fill(body);
      if (wing) {
        sky.fill(wing > 0 ? wingsUp : wingsDown);
      } else {
        sky.fillRect(0, -4, 1, 5);
        sky.fillRect(3, -4, 1, 5);
      }
      sky.fillStyle = '#171A1C';
      sky.fillRect(4, -9, 1.4, 1.4);
      if (b.marked) {
        sky.fillStyle = '#FFF';
        sky.fillRect(-4, -6.5, 7, 2.5);
      }
      sky.restore();
    }

    function draw(count, event, t, state, focus) {
      sky.clearRect(0, 0, 1920, 390);
      for (let i = 0; i < count; i++) {
        const b = flock[i];
        let x = b.x, y = 367, flying = false;
        if (event === 'lift') {
          const u = unit(t / 1.9);
          const a = t * 1.2 + b.phase;
          const cx = 960 + wind * (370 * Math.sin(t * .75) + 1710 * Math.pow(t / 12, 5));
          x += u * (cx - x + 308 * Math.cos(a) + 126 * Math.sin(a * .54));
          y += u * (154 - y + 58 * Math.sin(a) + 47 * Math.cos(t * 1.7 + x / 215));
          flying = true;
        } else if (event === 'land' && i === count - 1) {
          const left = 1 - t / 2.4;
          x += wind * -490 * left * left;
          y -= 420 * left + 55 * Math.sin(left * 8);
          flying = left > 0;
        } else if (event === 'land' && t < .55 && state.changed.indexOf(b.wire) >= 0) {
          y -= 13 * Math.sin(Math.PI * t / .55);
        } else if (event === 'idle' && (i === focus || (count === 59 && state.second >= 55 && i % 4 === focus % 4))) {
          y -= Math.sin(t * Math.PI) * (count === 59 ? 5 : 2);
        }
        bird(b, x, y, flying ? (Math.sin(t * 50 + b.phase) > 0 ? 1 : -1) : 0);
      }
    }

    return {
      solar: true, stop: flight.stop,
      delay(state) { return state.minute % 60 ? 0 : 950; },
      render(state) {
        const m = state.minute % 60;
        if (state.fresh) {
          wind = state.minute < (state.solar.noon || (state.solar.sunrise + state.solar.sunset) / 2) ? 1 : -1;
          if (!state.animate) return draw(m);
          const duration = m ? 2400 : 12000;
          flight.run(24, duration, function (ms) {
            if (ms === duration) draw(m);
            else draw(m || 59, m ? 'land' : 'lift', ms / 1000, state);
          });
        } else if (state.live && m && state.second >= 3) {
          const focus = (state.dailySeed + state.minute + Math.floor(state.second) * 7) % m;
          flight.run(8, 940, function (ms) { draw(m, 'idle', ms / 940, state, focus); });
        }
      }
    };
  }

  Hora.register('perch', Hora.scene(buildPerch, glyph));
})();
