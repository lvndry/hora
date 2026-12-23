/** Herbarium — Grow a daily arrangement of fronds with the rise and fall of daylight. */
(function () {
  'use strict';

  const { part, move, randomFrom, unit, tideLevel } = Hora;

  function buildHerbarium(digits) {
    const garden = part('garden');
    let seed, stems;
    const pen = part('pen');
    // These stems sit behind the solid glyphs, showing only in their counters.
    const tendrils = digits.map(function (digit) {
      const sprig = part('tendril', digit.parentNode);
      digit.parentNode.insertBefore(sprig, digit);
      sprig.innerHTML = '<svg viewBox="0 0 240 360" fill="none">' +
        '<path d="M92 355Q162 256 112 173T148 10M131 280Q92 254 85 228Q123 237 131 280' +
        'M125 208Q158 186 166 157Q127 169 125 208M99 117Q129 94 132 64Q101 76 99 117"/></svg>';
      return sprig;
    });

    function plant(state) {
      seed = state.dailySeed;
      const rand = randomFrom(seed);
      const month = state.now.getMonth();
      const breadth = 6 + (month * 7) % 12;
      const pairs = 8 + month % 5;
      const bend = 23 + month * 2;
      let html = '<svg viewBox="0 0 1920 1080" fill="none">';
      // One local coordinate system per frond. The quadratic midrib and
      // paired leaf bases use the same parameter, including at the tip.
      for (let i = 0; i < 16; i++) {
        const side = i % 2 ? 1 : -1;
        const index = Math.floor(i / 2);
        const x = 960 + side * (125 + index * 92);
        const angle = [58, -43, 26, 47, -17, 15, -45, 0][index] * side;
        const length = [445, 330, 310, 460, 315, 390, 285, 850][index] * (.84 + rand() * .18);
        const curve = (rand() - .5) * 145;
        html += '<g transform="translate(' + x + ' 1085) rotate(' + angle + ')"><g class="frond">' +
          '<path class="rib" d="M0 0Q' + curve + ' ' + -length / 2 + ' 0 ' + -length + '"/>';
        for (let k = 1; k <= pairs; k++) {
          const t = .19 + .76 * k / pairs;
          const reach = (34 + rand() * 60) * Math.sin(t * Math.PI) + 10;
          for (let sign = -1; sign <= 1; sign += 2) {
            const a = reach * sign, b = breadth * sign;
            html += '<g transform="translate(' + 2 * t * (1 - t) * curve + ' ' + -length * t + ')">' +
              '<path class="leaf" d="M0 0Q' + a * .32 + ' ' + (-bend - breadth) + ' ' + a + ' ' + -bend +
              'Q' + (a * .53 + b) + ' ' + breadth + ' 0 0L' + a * .83 + ' ' + -bend * .83 + '"/></g>';
          }
        }
        html += '<g transform="translate(0 ' + -length + ')"><g class="flower">';
        for (let petal = 0; petal < 6; petal++) {
          html += '<ellipse cy="-10" rx="5" ry="11" transform="rotate(' + petal * 60 + ')"/>';
        }
        html += '</g></g></g></g>';
      }
      garden.innerHTML = html + '</svg>';
      stems = Array.from(garden.querySelectorAll('.frond')).map(function (el) {
        return { el, leaves: Array.from(el.querySelectorAll('.leaf')), flower: el.querySelector('.flower') };
      });
    }

    return {
      solar: true,
      render(state) {
        if (seed !== state.dailySeed) plant(state);
        const sun = state.solar;
        const t = state.minute + state.second / 60;
        const daylight = unit((t - sun.civilBegin) / (sun.sunrise - sun.civilBegin)) *
          unit((sun.nauticalEnd - t) / (sun.nauticalEnd - sun.sunset));
        const growth = t < sun.sunrise ? 0 : t >= sun.sunset ? 1 :
          unit((tideLevel(sun, t) - .08) / .38);
        const bloom = unit((growth - .46) * 35) * daylight;
        if (state.fresh) {
          garden.style.setProperty('--sap', .03 + daylight * .26);
          tendrils.forEach(function (sprig, i) {
            sprig.hidden = '0689'.indexOf(state.time[i]) < 0;
            sprig.style.opacity = .24 + daylight * .25;
          });
        }
        pen.hidden = !state.live;
        if (state.live) {
          move(pen, 'scaleX(' + (state.second / 60) + ')', state.animate && 950);
        }
        stems.forEach(function (stem, i) {
          const progress = unit(growth * 1.5 - (i % 5) * .12);
          const height = .72 + .28 * progress;
          const width = .56 + .44 * daylight;
          if (state.fresh) {
            move(stem.el, 'scale(' + width + ',' + height + ')', state.animate && 9000);
            move(stem.flower, 'scale(' + bloom + ')', state.animate && 10000);
          }
          const frontier = progress * stem.leaves.length;
          stem.leaves.forEach(function (leaf, j) {
            if (!state.fresh && Math.floor(frontier) !== j) return;
            // One leaf develops in about thirty seconds regardless of day length.
            const fraction = (frontier - j) * (sun.sunset - sun.sunrise) / (.75 * stem.leaves.length);
            const size = .32 + .68 * unit(fraction);
            leaf.style.transform = 'scale(' + size + ')';
          });
        });
      }
    };
  }

  Hora.register('herbarium', Hora.scene(buildHerbarium));
})();
