/** Canter — Animate a horse in a film strip with a gait that changes at solar noon. */
(function () {
  'use strict';

  const { part, play } = Hora;

  // Original profile in a 300×180 registration frame. Pairs of articulated
  // legs share a gait, half a stride apart. Only the small strip is animated.
  function buildCanter() {
    const strip = part('film');
    const horse = part('horse', strip);
    const shutter = part('shutter', strip);
    horse.innerHTML = '<svg viewBox="0 0 300 180" fill="currentColor">' +
      '<defs><path id="hind" d="M66 60C83 51 106 62 103 83Q100 96 81 101' +
        'L56 108Q50 109 46 114L36 123Q34 128 29 128L26 134L15 138L18 125L25 121' +
        'Q26 117 31 117L42 106L43 100Q61 92 62 79Z"/>' +
      '<path id="lead" d="M170 76Q184 67 193 80L205 91L233 105Q241 110 233 116' +
        'L216 135Q215 141 209 140L205 145L194 144L200 133L207 131Q209 127 213 127' +
        'L222 111L193 105Q169 99 170 76Z"/>' +
      '<path id="fore" d="M165 77Q179 63 189 80L190 96L204 119Q208 126 199 129' +
        'L169 140Q167 145 161 143L156 148L145 146L152 135L159 134Q162 130 168 132' +
        'L190 121L176 107Q163 100 165 77Z"/></defs>' +
      '<use href="#hind" class="rear"/><use href="#lead" class="front"/>' +
      '<path d="M83 51C57 28 39 61 5 38Q13 51 32 54Q19 56 3 51C23 72 49 51 63 59' +
        'Q44 59 29 70C49 63 58 71 77 63Z"/>' +
      '<path d="M61 75C59 50 78 35 102 44C135 57 155 45 178 53C207 62 206 99 180 106' +
        'C150 115 131 92 106 94C86 96 64 101 61 75Z"/>' +
      '<g class="neck"><path d="M151 52C186 52 197 18 239 27L243 15Q248 19 247 26L258 16' +
        'Q258 24 253 30Q262 34 264 41L283 56Q287 60 281 67Q278 71 271 68L251 56' +
        'Q241 59 233 50C214 55 209 83 192 97Q182 104 169 99Z"/>' +
      '<path d="M241 29C216 13 194 29 166 16Q174 25 187 26Q161 24 146 32' +
        'Q165 30 180 36L149 43Q171 48 193 40L180 49Q205 45 222 33Z"/>' +
      '<path fill="#ded5bf" d="M252 39Q255 36 258 39Q256 43 252 39ZM275 61Q276 57 280 60Q278 63 275 61Z"/></g>' +
      '<use href="#hind" class="rear"/><use href="#fore" class="front"/></svg>';
    const legs = horse.querySelectorAll('use');
    const neck = horse.querySelector('.neck');

    // At 28% of the strip, 125% of the horse's width puts its center 35% off center.
    function pose(side, facing) {
      return 'translateX(' + side * 125 + '%) scaleX(' + facing + ')';
    }

    return {
      solar: true,
      render(state) {
        const m = state.minute;
        if (state.fresh) {
          const sun = state.solar;
          const noon = sun.noon || Math.round((sun.sunrise + sun.sunset) / 2);
          const run = m >= noon && m < sun.sunset;
          const graze = !state.live && m >= sun.sunrise + 65 && m < noon;
          const direction = state.dailySeed % 2 ? 1 : -1;
          const travel = !state.live && m % 2 ? -direction : direction;
          horse.style.transform = pose(state.live ? -travel : travel, travel);
          neck.style.transform = 'rotate(' + (graze ? 82 : 0) + 'deg)';
          const span = run ? 17 : 12;
          const cross = state.animate && (!state.live || (m + state.dailySeed) % 3 === 0);
          // Twelve half-strides per pass. Reverse in place between exposures.
          const delay = state.live ? -state.second * 1000 : 2700;
          if (state.live || cross) {
            const pass = [{ transform: pose(-travel, travel) }, { transform: pose(travel, travel) }];
            if (state.live) {
              pass[1].offset = .5;
              pass.push({ transform: pose(travel, -travel), offset: .5 }, { transform: pose(-travel, -travel) });
            }
            horse.animate(pass, { delay, duration: state.live ? 12000 : 6000, iterations: state.live ? 5 : 1,
              easing: state.live ? 'steps(120)' : 'steps(60)', fill: 'backwards' });
          }
          legs.forEach(function (leg, i) {
            const angle = (i === 0 || i === 3 ? 1 : -1) * span * (i % 2 ? .5 : 1);
            leg.style.transform = 'rotate(' + angle + 'deg)';
            if (state.live || cross) leg.animate([{ transform: leg.style.transform }, { transform: 'rotate(' + -angle + 'deg)' }],
              { delay, duration: 500, iterations: state.live ? 120 : 12, direction: 'alternate', easing: 'steps(5)' });
          });
          if (cross) {
            play(shutter, [
              { transform: 'translateX(' + -180 * direction + '%)' },
              { transform: 'translateX(' + -18 * direction + '%)', offset: .24 },
              { transform: 'translateX(' + 18 * direction + '%)', offset: .76 },
              { transform: 'translateX(' + 180 * direction + '%)' }
            ], 11400, 0, 'linear');
            play(neck, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(7deg)' },
              { transform: 'rotate(0deg)' }], 6000, 2700);
          }
        }
      }
    };
  }

  Hora.register('canter', Hora.scene(buildCanter));
})();
