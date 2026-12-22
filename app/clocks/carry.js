/** Carry — Roll each minute onto a balance and spill the rails at each carry. */
(function () {
  'use strict';

  const { part, play } = Hora;

  function buildCarry() {
    const rails = [part('balance'), part('balance large')];
    const gate = part('aperture');

    function load(rail, count, limit, tip, angle, animate, delay) {
      rail.innerHTML = '';
      rail.style.transform = 'rotate(' + angle + 'deg)';
      for (let i = 0; i < (tip ? limit : count); i++) {
        const ball = part('sphere', rail);
        ball.style.right = (i * 3.2) + 'vw';
        if (i !== (tip ? limit : count) - 1) continue;
        ball.classList.add('newest');
        if (animate) play(ball, [
          { transform: 'translateX(' + (i * 3.2 - 54) + 'vw)', opacity: 0 },
          { opacity: 1, offset: .1 },
          { transform: 'translateX(0)', offset: .79 },
          { transform: 'translateX(-.55vw)', offset: .9 },
          { transform: 'translateX(0)' }
        ], delay ? 680 : tip ? 960 : 1820, delay, 'cubic-bezier(.42,0,.76,1)');
      }
      if (!tip) return;
      const spill = delay + (delay ? 680 : 960);
      play(rail, [{ transform: 'rotate(4deg)' }, { transform: 'rotate(10deg)' },
        { transform: rail.style.transform }], 780, spill);
      Array.from(rail.children).forEach(function (ball, i) {
        // Avoid backwards fill while the arriving ball is still rolling.
        const fall = ball.animate([{ opacity: 1, transform: 'translateY(0)' },
          { opacity: 0, transform: 'translateY(5vh)' }],
          { duration: 360, delay: spill + 150 + 18 * i, easing: 'ease-in', fill: 'forwards' });
        fall.onfinish = function () { ball.remove(); };
      });
    }

    return {
      render(state) {
        const m = state.minute % 60;
        const exchange = state.animate && m % 10 === 0;
        const angle = state.minute === 0 ? 0 : 4;
        if (state.fresh) {
          load(rails[0], m % 10, 10, exchange, angle, state.animate, 0);
          load(rails[1], Math.floor(m / 10), 6, exchange && !m, angle, exchange, 1520);
        }
        if (state.live && state.animate) play(gate, [{ opacity: .48 }, { opacity: 1 }, { opacity: .48 }], 950);
      }
    };
  }

  Hora.register('carry', Hora.scene(buildCarry));
})();
