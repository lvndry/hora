/** Roll and Noir — animate the same six cards as reels or split flaps. */
(function () {
  'use strict';

  function makeFlipCard(cls) {
    const card = document.createElement('div');
    card.className = 'flap-card' + (cls ? ' ' + cls : '');
    card.innerHTML =
      '<div class="half top"><span class="num">0</span></div>' +
      '<div class="half bottom"><span class="num">0</span></div>' +
      '<div class="seam"></div>';
    card.dataset.val = '0';
    return card;
  }

  function setFlip(card, digit) {
    card.querySelectorAll('.num').forEach(function (num) {
      num.textContent = String(digit);
    });
    card.dataset.val = String(digit);
  }

  function flipTo(card, digit) {
    const next = String(digit);
    if (card.dataset.val === next) return;
    const topNum = card.querySelector('.half.top .num');
    const bottomNum = card.querySelector('.half.bottom .num');
    const old = card.dataset.val;
    card.dataset.val = next;
    topNum.textContent = next;
    const flapA = document.createElement('div');
    flapA.className = 'half top flap-a';
    flapA.innerHTML = '<span class="num">' + old + '</span>';
    const flapB = document.createElement('div');
    flapB.className = 'half bottom flap-b';
    flapB.innerHTML = '<span class="num">' + next + '</span>';
    card.appendChild(flapA);
    card.appendChild(flapB);
    flapA.animate(
      [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-90deg)' }],
      { duration: 200, easing: 'cubic-bezier(.36,.07,.19,.97)', fill: 'forwards' }
    );
    const fall = flapB.animate(
      [{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0deg)' }],
      { duration: 200, delay: 200, easing: 'cubic-bezier(.36,.07,.19,.97)', fill: 'forwards' }
    );
    fall.onfinish = function () {
      bottomNum.textContent = next;
      flapA.remove();
      flapB.remove();
    };
  }

  function makeReelCard(cls) {
    const card = document.createElement('div');
    card.className = 'flap-card reel-card' + (cls ? ' ' + cls : '');
    let html = '<div class="half top"></div><div class="half bottom"></div>' +
      '<div class="reel"><div class="strip">';
    for (let i = 0; i < 20; i++) {
      html += '<div class="reel-cell"><span class="num">' + (i % 10) + '</span></div>';
    }
    html += '</div></div><div class="seam"></div>';
    card.innerHTML = html;
    card.dataset.pos = '0';
    return card;
  }

  function cellHeightPx(card) {
    const cell = card.querySelector('.reel-cell');
    return cell ? cell.getBoundingClientRect().height : 0;
  }

  function setStrip(card, pos) {
    card.querySelector('.strip').style.transform = 'translateY(' + (-(pos * cellHeightPx(card))) + 'px)';
  }

  function setReel(card, digit) {
    card.dataset.pos = String(digit);
    setStrip(card, digit);
  }

  function resizeReel(card) {
    setStrip(card, Number(card.dataset.pos));
  }

  function roll(card, digit, quick) {
    const pos = Number(card.dataset.pos);
    const delta = (digit - pos + 10) % 10;
    if (delta === 0) return;
    const strip = card.querySelector('.strip');
    const h = cellHeightPx(card);
    const from = -(pos * h);
    const to = -((pos + delta) * h);
    const duration = quick ? 320 : 550;
    const anim = strip.animate(
      [{ transform: 'translateY(' + from + 'px)' }, { transform: 'translateY(' + to + 'px)' }],
      { duration, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' }
    );
    anim.onfinish = function () {
      setReel(card, digit);
      anim.cancel();
    };
  }

  Hora.register('roll', function () {
    return Hora.buildCards(makeReelCard, setReel, roll, resizeReel);
  });

  Hora.register('noir', function () {
    return Hora.buildCards(makeFlipCard, setFlip, flipTo);
  });
})();
