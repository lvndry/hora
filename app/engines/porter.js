/** Porter — Guide a hotel guest through the windows and lifts of the numerals. */
(function () {
  'use strict';

  const { row, part, play, move, outlines } = Hora;

  function hotel(n, i) {
    const id = 'windows' + i + '-' + n;
    return '<svg viewBox="0 0 240 360"><defs><pattern id="' + id + '" patternUnits="userSpaceOnUse" width="36" height="48">' +
      '<rect width="36" height="48" fill="#C6B89C"/><path stroke="#b09f82" d="M0 22H36M0 46H36"/>' +
      '<path fill="#756950" d="M6 6h5v9H6zM24 30h5v9h-5z"/>' +
      '<path fill="#FFD78A" d="M24 6h5v9h-5zM6 30h5v9H6z"/></pattern></defs>' +
      '<path fill="url(#' + id + ')" fill-rule="evenodd" d="' + outlines[n] + '"/></svg>';
  }

  function buildPorter() {
    const hall = part('hall');
    const guest = part('guest', hall);
    const lift = part('lift', row);
    const suite = part('suite', hall);
    const passenger = part('guest', lift);
    passenger.hidden = true;
    return {
      enter: [{ opacity: 0 }, { opacity: .09, offset: .32 }, { opacity: 1 }],
      render(state) {
        const wake = (state.now.getDay() === 0 ? 545 : 415) + state.dailySeed % 16;
        const since = state.minute - wake;
        const awake = since >= 0 && state.minute < 1370;
        const period = 7 + state.dailySeed % 7;
        const trip = Math.floor((since - 30) / period);
        const stairs = (trip + state.dailySeed) % 3 === 0;
        const east = trip % 2 === 0;
        const x = since < 30 ? 18 : (east ? 79 : 18);
        const walking = awake && since >= 30 && (since - 30) % period === 0;
        const atOne = state.time.indexOf('1');
        lift.hidden = atOne === -1;
        guest.hidden = !awake;
        suite.classList.toggle('breakfast', awake && since < 30);
        suite.style.opacity = awake ? 1 : .24;
        if (state.fresh) {
          guest.style.left = x + '%';
          guest.classList.toggle('seated', since < 30);
          if (atOne >= 0) lift.style.left = [11.25, 32.68, 68.4, 89.82][atOne] + '%';
          const floor = east ? 'translateY(25vh)' : 'translateY(0)';
          move(lift, floor, walking && !stairs && state.animate && 12000);
          passenger.hidden = true;
          if (walking && state.animate) {
            const start = east ? -42.7 : 42.7;
            const board = !stairs && atOne >= 0;
            if (board) {
              passenger.hidden = false;
              play(passenger, [{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .9 },
                { opacity: 0 }], 12000).onfinish = function () { passenger.hidden = true; };
            }
            play(guest, [
              { transform: 'translateX(' + start + 'vw)', opacity: board ? 0 : 1 },
              { transform: 'translateX(' + start / 2 + 'vw)', offset: .4, opacity: board ? 0 : 1 },
              { transform: 'translateX(' + start / 2 + 'vw)', offset: .6, opacity: 1 },
              { transform: 'translate(0,' + (stairs ? -1.5 : 0) + 'vh)', offset: .92 },
              { transform: 'translate(0,0)' }
            ], 21800, 0, 'steps(72)');
          }
        }
        if (state.live && state.animate) {
          const power = awake ? 1 : .24;
          play(suite, [{ opacity: power }, { opacity: power * .76 }, { opacity: power }], 980);
        }
      }
    };
  }

  Hora.register('porter', Hora.scene(buildPorter, hotel));
})();
