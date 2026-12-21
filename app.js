// Hora — Samsung TV, Chromium M76. Only the selected engine owns a scene.
'use strict';

(function () {
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STORE_KEY = 'hora.v4';
  var SKIN_ORDER = [
    'roll', 'noir', 'cloister', 'carry', 'porter', 'rime', 'resonance',
    'loom', 'passage', 'ferrum', 'herbarium', 'canter', 'random'
  ];
  var SKINS = SKIN_ORDER.slice(0, -1);
  var NAMES = {
    roll: 'Roll', noir: 'Noir', cloister: 'Cloister', carry: 'Carry',
    porter: 'Porter', rime: 'Rime', resonance: 'Resonance', loom: 'Loom',
    passage: 'Passage', ferrum: 'Ferrum', herbarium: 'Herbarium', canter: 'Canter'
  };
  var AUTO_PERIOD_MS = 10 * 60 * 1000;

  /* ---------------- settings ---------------- */

  var DEFAULTS = { h24: true, secs: true, date: true, skin: 'roll', auto: false };

  function loadSettings() {
    var saved = {};
    try { saved = JSON.parse(window.localStorage.getItem(STORE_KEY)) || {}; } catch (e) { saved = {}; }
    var out = {};
    for (var key in DEFAULTS) {
      if (key === 'skin') out[key] = SKIN_ORDER.indexOf(saved[key]) >= 0 ? saved[key] : DEFAULTS[key];
      else out[key] = typeof saved[key] === 'boolean' ? saved[key] : DEFAULTS[key];
    }
    return out;
  }

  var settings = loadSettings();

  function saveSettings() {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(settings)); } catch (e) { /* private mode */ }
  }

  function effectiveSkin() {
    if (settings.skin !== 'random') return settings.skin;
    return SKINS[Math.floor(Math.random() * SKINS.length)];
  }

  /* ---------------- solar module ---------------- */
  // Saint-Ouen-sur-Seine. The API returns the location's own timezone; we only
  // need minute-of-day values. Fallback: a Paris seasonal table (minutes),
  // good to ~15 min, so an offline TV still tells day from night.

  var SOLAR_LAT = 48.9358, SOLAR_LNG = 2.3322;
  var FALLBACK = {
    0:  [435, 469, 502, 1017, 1055, 1092, 1127],
    1:  [395, 429, 461, 1053, 1090, 1127, 1164],
    2:  [352, 386, 418, 1078, 1114, 1150, 1186],
    3:  [300, 334, 366, 1114, 1150, 1186, 1222],
    4:  [282, 316, 348, 1168, 1204, 1240, 1276],
    5:  [268, 302, 334, 1255, 1291, 1327, 1363],
    6:  [272, 306, 338, 1317, 1353, 1389, 1423],
    7:  [300, 334, 366, 1305, 1341, 1377, 1411],
    8:  [330, 364, 396, 1253, 1289, 1325, 1359],
    9:  [360, 394, 426, 1181, 1217, 1253, 1287],
    10: [390, 424, 456, 1117, 1153, 1189, 1223],
    11: [420, 454, 486, 1069, 1105, 1141, 1177]
  };
  // Fallback row order: [astroBegin, civilBegin, sunrise, sunset, civilEnd, nauticalEnd, astroEnd]

  function fallbackSolar(date) {
    var row = FALLBACK[date.getMonth()];
    return {
      astroBegin: row[0], civilBegin: row[1], sunrise: row[2], sunset: row[3],
      civilEnd: row[4], nauticalEnd: row[5], astroEnd: row[6]
    };
  }

  // "7:58:00 AM" -> minutes since midnight.
  function apiToMinutes(text) {
    var m = /(\d+):(\d+):(\d+)\s*(AM|PM)/i.exec(text || '');
    if (!m) return null;
    var h = parseInt(m[1], 10) % 12;
    if (/PM/i.test(m[4])) h += 12;
    return h * 60 + parseInt(m[2], 10);
  }

  function solarFromApi(results) {
    var s = {
      astroBegin: apiToMinutes(results.astronomical_twilight_begin),
      civilBegin: apiToMinutes(results.civil_twilight_begin),
      sunrise: apiToMinutes(results.sunrise),
      sunset: apiToMinutes(results.sunset),
      civilEnd: apiToMinutes(results.civil_twilight_end),
      nauticalEnd: apiToMinutes(results.nautical_twilight_end),
      astroEnd: apiToMinutes(results.astronomical_twilight_end)
    };
    for (var k in s) { if (s[k] === null) return null; }
    s.noon = apiToMinutes(results.solar_noon);
    // Paris summer twilight may extend past midnight.
    if (s.astroEnd < s.sunset) s.astroEnd += 1440;
    return s;
  }

  function dayKey(date) {
    return date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate();
  }

  var solar = null;
  var solarDay = '';

  function ensureSolar(force) {
    var now = new Date();
    var key = 'hora.solar.' + dayKey(now);
    if (!force && solar && solarDay === dayKey(now)) return solar;
    try {
      var cached = JSON.parse(window.localStorage.getItem(key));
      if (cached) { solar = cached; solarDay = dayKey(now); return solar; }
    } catch (e) { /* fall through */ }
    solar = fallbackSolar(now);
    solarDay = dayKey(now);
    if (window.fetch) {
      window.fetch('https://api.sunrise-sunset.org/json?lat=' + SOLAR_LAT + '&lng=' + SOLAR_LNG +
        '&tzid=Europe%2FParis&date=' + now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate()))
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var s = solarFromApi(j.results);
          if (!s) return;
          if (solarDay !== dayKey(now)) return;
          solar = s;
          try { window.localStorage.setItem(key, JSON.stringify(s)); } catch (e) { /* full */ }
          if (!document.hidden && active.solar) renderClock(true);
        })
        .catch(function () { /* offline: the fallback table stands */ });
    }
    return solar;
  }

  function phaseOf(s, min) {
    if (min >= s.sunrise && min < s.sunset) return 'day';
    if (min >= s.sunset && min < s.civilEnd) return 'golden';
    if (min >= s.civilEnd && min < s.nauticalEnd) return 'civil';
    if (min >= s.nauticalEnd && min < s.astroEnd) return 'nautical';
    if (min >= s.astroEnd || min < s.astroBegin) return 'night';
    if (min < s.civilBegin) return 'predawn';
    return 'golden';
  }

  // Shared solar ramp, from .08 at sunrise to .46 at sunset.
  function tideLevel(s, min) {
    var LO = 0.08, HI = 0.46;
    if (min >= s.sunrise && min <= s.sunset) {
      var span = (s.sunset - s.sunrise) || 1;
      return LO + ((min - s.sunrise) / span) * (HI - LO);
    }
    var nightLen = (1440 - s.sunset) + s.sunrise || 1;
    var since = min > s.sunset ? min - s.sunset : (1440 - s.sunset) + min;
    return HI - (since / nightLen) * (HI - LO);
  }

  /* ---------------- DOM ---------------- */

  var stage = document.getElementById('stage');
  var row = document.getElementById('clock');
  var dateEl = document.getElementById('date');
  var overlay = document.getElementById('overlay');
  var rows = Array.prototype.slice.call(document.querySelectorAll('#rows .row'));

  var sceneBg = document.createElement('div');
  sceneBg.id = 'scene-bg';
  stage.insertBefore(sceneBg, row.parentNode);

  var currentSkin, active, apmEl, secondWrap;
  var cards = [];
  var tickTimer, lastTick;

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function makeColon() {
    var colon = document.createElement('div');
    colon.className = 'flip-colon';
    colon.innerHTML = '<i></i><i></i>';
    return colon;
  }

  function makeFlipCard(cls) {
    var card = document.createElement('div');
    card.className = 'flap-card' + (cls ? ' ' + cls : '');
    card.innerHTML =
      '<div class="half top"><span class="num">0</span></div>' +
      '<div class="half bottom"><span class="num">0</span></div>' +
      '<div class="seam"></div>';
    card.dataset.val = '0';
    return card;
  }

  function makeReelCard(cls) {
    var card = document.createElement('div');
    card.className = 'flap-card reel-card' + (cls ? ' ' + cls : '');
    var html = '<div class="half top"></div><div class="half bottom"></div>' +
      '<div class="reel"><div class="strip">';
    for (var i = 0; i < 20; i++) {
      html += '<div class="reel-cell"><span class="num">' + (i % 10) + '</span></div>';
    }
    html += '</div></div><div class="seam"></div>';
    card.innerHTML = html;
    card.dataset.pos = '0';
    return card;
  }

  /* ---------------- Roll and Noir ---------------- */

  function buildCards(engine, make, change) {
    var main = [];
    for (var i = 0; i < 4; i++) {
      var card = make('');
      row.appendChild(card);
      main.push({ el: card, engine: engine, index: i });
      if (i === 1) row.appendChild(makeColon());
    }

    secondWrap = document.createElement('div');
    secondWrap.className = 'flip-seconds-wrap';
    var secs = [];
    for (var j = 0; j < 2; j++) {
      var sc = make('flip-seconds');
      secondWrap.appendChild(sc);
      secs.push({ el: sc, engine: engine, index: 4 + j });
    }
    secondWrap.style.display = settings.secs ? 'flex' : 'none';
    row.appendChild(secondWrap);

    apmEl = document.createElement('div');
    apmEl.className = 'apm';
    row.appendChild(apmEl);

    cards = main.concat(secs);
    return {
      render: function (state) {
        var time = state.time + pad2(state.now.getSeconds());
        cards.forEach(function (entry) {
          var digit = +time[entry.index];
          if (!state.animate) setCardInstant(entry, digit);
          else change(entry, digit, entry.index >= 4);
        });
      }
    };
  }

  function flipTo(entry, digit) {
    var card = entry.el;
    var next = String(digit);
    if (card.dataset.val === next) return;
    var topNum = card.querySelector('.half.top .num');
    var botNum = card.querySelector('.half.bottom .num');
    var old = card.dataset.val;
    card.dataset.val = next;
    topNum.textContent = next;
    if (REDUCED) { botNum.textContent = next; return; }
    var flapA = document.createElement('div');
    flapA.className = 'half top flap-a';
    flapA.innerHTML = '<span class="num">' + old + '</span>';
    var flapB = document.createElement('div');
    flapB.className = 'half bottom flap-b';
    flapB.innerHTML = '<span class="num">' + next + '</span>';
    card.appendChild(flapA);
    card.appendChild(flapB);
    flapA.animate(
      [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-90deg)' }],
      { duration: 200, easing: 'cubic-bezier(.36,.07,.19,.97)', fill: 'forwards' }
    );
    var fall = flapB.animate(
      [{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0deg)' }],
      { duration: 200, delay: 200, easing: 'cubic-bezier(.36,.07,.19,.97)', fill: 'forwards' }
    );
    fall.onfinish = function () {
      botNum.textContent = next;
      if (flapA.parentNode) flapA.remove();
      if (flapB.parentNode) flapB.remove();
    };
  }

  function cellHeightPx(card) {
    var cell = card.querySelector('.reel-cell');
    return cell ? cell.getBoundingClientRect().height : 0;
  }

  function setStrip(card, pos) {
    card.querySelector('.strip').style.transform = 'translateY(' + (-(pos * cellHeightPx(card))) + 'px)';
  }

  function roll(entry, digit, quick) {
    var card = entry.el;
    var pos = parseInt(card.dataset.pos, 10) || 0;
    var next = digit % 10;
    var delta = (next - pos + 10) % 10;
    if (delta === 0) return;
    var strip = card.querySelector('.strip');
    var h = cellHeightPx(card);
    var from = -(pos * h);
    var to = -((pos + delta) * h);
    if (REDUCED) {
      card.dataset.pos = String(next);
      setStrip(card, next);
      return;
    }
    var dur = quick ? 320 : 550;
    var anim = strip.animate(
      [{ transform: 'translateY(' + from + 'px)' }, { transform: 'translateY(' + to + 'px)' }],
      { duration: dur, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' }
    );
    anim.onfinish = function () {
      var landed = (pos + delta) % 10;
      card.dataset.pos = String(landed);
      setStrip(card, landed);
      anim.cancel();
    };
  }

  function setCardInstant(entry, digit) {
    if (entry.engine === 'reel') {
      entry.el.dataset.pos = String(digit % 10);
      setStrip(entry.el, digit % 10);
    } else {
      var nums = entry.el.querySelectorAll('.num');
      for (var i = 0; i < nums.length; i++) nums[i].textContent = String(digit);
      entry.el.dataset.val = String(digit);
    }
  }

  /* ---------------- shared scene tools ---------------- */

  function dateSeed(date) {
    var key = date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
    var hash = 0;
    for (var i = 0; i < key.length; i++) hash = Math.imul(hash, 31) + key.charCodeAt(i);
    return hash >>> 0;
  }

  function randomFrom(seed) {
    return function () {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function unit(n) { return Math.max(0, Math.min(1, n)); }

  function part(cls, parent, tag) {
    var el = document.createElement(tag || 'div');
    el.className = cls;
    return (parent || sceneBg).appendChild(el);
  }

  function surface(width, height, cls) {
    var canvas = part(cls || 'surface', sceneBg, 'canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas.getContext('2d');
  }

  // Only canvas scenes need frame callbacks. Each painter owns one timer.
  function painter() {
    var timer;
    function stop() { clearInterval(timer); }
    function run(fps, duration, paint) {
      stop();
      var start = performance.now();
      timer = setInterval(function () {
        var elapsed = performance.now() - start;
        if (elapsed >= duration) stop();
        paint(Math.min(elapsed, duration));
      }, 1000 / fps);
    }
    return { run: run, stop: stop };
  }

  function play(el, frames, duration, delay, easing) {
    return el.animate(frames, {
      duration: duration, delay: delay || 0, easing: easing || 'ease-in-out', fill: 'backwards'
    });
  }

  function move(el, target, ms) {
    var from = el.style.transform;
    el.style.transform = target;
    if (ms && from && from !== target) play(el, [{ transform: from }, { transform: target }], ms);
  }

  // Shared 240×360 outlines for the hotel, snow ledges and magnetic contours.
  var outlines = [
    'M8 115C8 -38 232 -38 232 115V245C232 398 8 398 8 245ZM74 113V247C74 318 166 318 166 247V113C166 42 74 42 74 113Z',
    'M24 70L112 5H166V295H222V355H26V295H98V92L24 144Z',
    'M8 112C8 -39 230 -36 230 105C230 170 187 198 88 294H234V355H8V302L131 174C209 94 134 34 91 73Q74 86 74 112Z',
    'M9 101C12 -35 224 -34 224 99Q224 150 178 174C267 204 248 360 120 360Q10 360 4 249H70C76 327 168 310 168 253Q168 204 93 206V149Q157 149 157 105C157 49 81 43 75 101Z',
    'M133 5H202V226H239V285H202V355H136V285H2V226ZM136 105L66 226H136Z',
    'M24 5H220V66H82L78 132C160 89 234 147 234 238C234 394 19 400 7 253H73C83 328 167 313 167 237C167 177 107 159 77 203L14 197Z',
    'M225 93H160C145 36 68 45 74 148C136 95 234 135 234 239C234 403 6 400 6 234V136C6 -36 208 -36 225 93ZM74 239C74 324 167 324 167 239C167 159 74 159 74 239Z',
    'M5 5H235V61L111 355H39L161 68H5Z',
    'M56 172C-24 115 18 0 120 0C222 0 264 115 184 172C279 224 238 360 120 360C2 360 -39 224 56 172ZM78 105C78 163 162 163 162 105C162 42 78 42 78 105ZM69 249C69 320 171 320 171 249C171 181 69 181 69 249Z',
    'M15 267H80C95 324 172 315 166 212C104 265 6 225 6 121C6 -43 234 -40 234 126V224C234 396 32 396 15 267ZM166 121C166 36 73 36 73 121C73 201 166 201 166 121Z'
  ];

  function glyph(n) {
    return '<svg viewBox="0 0 240 360"><path fill="currentColor" fill-rule="evenodd" d="' + outlines[n] + '"/></svg>';
  }

  function scene(build, drawDigit) {
    var digits = [];
    for (var i = 0; i < 4; i++) {
      if (i === 2) part('points', row).innerHTML = '<i></i><i></i>';
      var slot = part('slot', row);
      digits.push(part('figure', slot));
    }
    apmEl = part('apm', row);
    var world = build(digits);
    var previous = '';
    function render(state) {
      state.changed = [];
      digits.forEach(function (el, i) {
        var n = state.time[i];
        if (n === previous[i]) return;
        var old = state.animate && el.cloneNode(true);
        el.innerHTML = drawDigit ? drawDigit(n, i) : n;
        if (!old) return;
        state.changed.push(i);
        old.classList.add('outgoing');
        el.parentNode.appendChild(old);
        var fade = play(old, [{ opacity: 1 }, { opacity: 0 }], 390);
        fade.onfinish = function () { old.remove(); };
        var enter = world.enter || [{ opacity: 0 }, { opacity: 1 }];
        play(el, enter, 490);
      });
      previous = state.time;
      world.render(state);
    }
    return { render: render, stop: world.stop, solar: world.solar };
  }

  /* ---------------- Cloister · Travertine ---------------- */

  function buildCloister() {
    part('stone');
    var glow = part('uplight');
    var lamp = part('floor-lamp', glow);
    var beam = part('sunshaft');
    var upper = part('slit upper');
    var lower = part('slit lower');
    return { solar: true, render: function (s) {
      var sun = s.solar;
      var t = s.minute + s.second / 60;
      var noon = sun.noon || Math.round((sun.sunrise + sun.sunset) / 2);
      var x = (t - noon) / (t < noon ? noon - sun.sunrise : sun.sunset - noon);
      x = Math.max(-1.3, Math.min(1.3, x));
      var light = unit(Math.min((t - sun.civilBegin) / (sun.sunrise - sun.civilBegin),
        (sun.civilEnd - t) / (sun.civilEnd - sun.sunset)));
      var ms = light && s.animate && (s.live ? 990 : 8000);
      if (s.live && s.animate && light < 1) {
        play(lamp, [{ opacity: .4 }, { opacity: .68 }, { opacity: .4 }], 980);
      }
      glow.style.opacity = 1 - light;
      beam.style.opacity = light;
      upper.style.opacity = lower.style.opacity = light * unit(1 - Math.abs(x) * 2);
      move(beam, 'translateX(' + x * 61 + '%)', ms);
      move(upper, 'translateX(' + x * 55 + 'vw)', ms);
      move(lower, 'translateX(' + x * 33 + 'vw)', ms);
      if (s.fresh) {
        row.style.setProperty('--cast-x', -x * light * 2.8 + 'vh');
        row.style.setProperty('--cast-y', (light * 2.2 - .95) + 'vh');
      }
    }};
  }

  /* ---------------- Carry · Bauhaus ---------------- */

  function buildCarry() {
    var rails = [part('balance'), part('balance large')];
    var gate = part('aperture');
    function load(rail, count, limit, tip, angle, animate, delay) {
      rail.innerHTML = '';
      rail.style.transform = 'rotate(' + angle + 'deg)';
      for (var i = 0; i < (tip ? limit : count); i++) {
        var ball = part('sphere', rail);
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
      var spill = delay + (delay ? 680 : 960);
      play(rail, [{ transform: 'rotate(4deg)' }, { transform: 'rotate(10deg)' },
        { transform: rail.style.transform }], 780, spill);
      Array.from(rail.children).forEach(function (ball, i) {
        // No backwards fill here: the arriving ball is still rolling.
        var fall = ball.animate([{ opacity: 1, transform: 'translateY(0)' },
          { opacity: 0, transform: 'translateY(5vh)' }],
          { duration: 360, delay: spill + 150 + 18 * i, easing: 'ease-in', fill: 'forwards' });
        fall.onfinish = function () { ball.remove(); };
      });
    }
    return { render: function (s) {
      var m = s.minute % 60;
      var exchange = s.animate && m % 10 === 0;
      var angle = s.minute === 0 ? 0 : 4;
      if (s.fresh) {
        load(rails[0], m % 10, 10, exchange, angle, s.animate, 0);
        load(rails[1], Math.floor(m / 10), 6, exchange && !m, angle, exchange, 1520);
      }
      if (s.live && s.animate) play(gate, [{ opacity: .48 }, { opacity: 1 }, { opacity: .48 }], 950);
    }};
  }

  /* ---------------- Porter · Hotel ---------------- */

  function hotel(n, i) {
    var id = 'windows' + i + '-' + n;
    return '<svg viewBox="0 0 240 360"><defs><pattern id="' + id + '" patternUnits="userSpaceOnUse" width="36" height="48">' +
      '<rect width="36" height="48" fill="#C6B89C"/><path stroke="#b09f82" d="M0 22H36M0 46H36"/>' +
      '<path fill="#756950" d="M6 6h5v9H6zM24 30h5v9h-5z"/>' +
      '<path fill="#FFD78A" d="M24 6h5v9h-5zM6 30h5v9H6z"/></pattern></defs>' +
      '<path fill="url(#' + id + ')" fill-rule="evenodd" d="' + outlines[n] + '"/></svg>';
  }

  function buildPorter() {
    var hall = part('hall');
    var guest = part('guest', hall);
    var lift = part('lift', row);
    var suite = part('suite', hall);
    var passenger = part('guest', lift);
    passenger.hidden = true;
    return {
      enter: [{ opacity: 0 }, { opacity: .09, offset: .32 }, { opacity: 1 }],
      render: function (s) {
        var wake = (s.now.getDay() === 0 ? 545 : 415) + s.dailySeed % 16;
        var since = s.minute - wake;
        var awake = since >= 0 && s.minute < 1370;
        var period = 7 + s.dailySeed % 7;
        var trip = Math.floor((since - 30) / period);
        var stairs = (trip + s.dailySeed) % 3 === 0;
        var east = trip % 2 === 0;
        var x = since < 30 ? 18 : (east ? 79 : 18);
        var walking = awake && since >= 30 && (since - 30) % period === 0;
        var atOne = s.time.indexOf('1');
        lift.hidden = atOne === -1;
        guest.hidden = !awake;
        suite.classList.toggle('breakfast', awake && since < 30);
        suite.style.opacity = awake ? 1 : .24;
        if (s.fresh) {
          guest.style.left = x + '%';
          guest.classList.toggle('seated', since < 30);
          if (atOne >= 0) lift.style.left = [11.25, 32.68, 68.4, 89.82][atOne] + '%';
          var floor = east ? 'translateY(25vh)' : 'translateY(0)';
          move(lift, floor, walking && !stairs && s.animate && 12000);
          passenger.hidden = true;
          if (walking && s.animate) {
            var start = east ? -42.7 : 42.7;
            var board = !stairs && atOne >= 0;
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
        if (s.live && s.animate) {
          var power = awake ? 1 : .24;
          play(suite, [{ opacity: power }, { opacity: power * .76 }, { opacity: power }], 980);
        }
      }
    };
  }

  /* ---------------- Rime · Hokkaido ---------------- */

  var snowTiles = [];
  function snowTile(depth) {
    if (snowTiles[depth]) return snowTiles[depth];
    var random = randomFrom(278 + depth);
    var ctx = surface(640, 180, 'flakes');
    ctx.fillStyle = '#fff';
    for (var i = 0; i < (depth ? 26 : 68); i++) {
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
    var planes = [21, 13].map(function (period, depth) {
      var layer = part('snowfall');
      layer.style.backgroundImage = snowTile(depth);
      return { layer: layer, period: period * 1000 };
    });
    var caps = digits.map(function (el) { return part('cap', el.parentNode); });
    var burst = painter();
    var ctx = surface(960, 540, 'drift');
    row.appendChild(ctx.canvas);
    var accumulation = [0, 0, 0, 0];
    function thickness(minutes) { return Math.log(1 + minutes) * .56; }
    function release(changed, seed) {
      var rand = randomFrom(seed);
      var snow = [];
      changed.forEach(function (i) {
        var rect = caps[i].getBoundingClientRect();
        // At minute resolution include the final minute on the outgoing ledge.
        var deposit = thickness(accumulation[i] + (settings.secs ? 0 : 1));
        var count = Math.ceil(8 + deposit * deposit * 15);
        for (var k = 0; k < count; k++) {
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
        var t = ms / 4300;
        ctx.globalAlpha = 1 - t;
        ctx.beginPath();
        snow.forEach(function (p) {
          var x = p.x + p.wind * t, y = p.y + p.speed * Math.pow(t, 1.65);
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
    return { stop: stopSnow, render: function (s) {
      if (s.live && !s.animate) {
        planes.forEach(function (p) {
          p.animation = p.layer.animate([{ transform: 'translateY(-33.333333%)' }, { transform: 'translateY(0)' }],
            { duration: p.period, delay: -(s.now.getTime() % p.period), iterations: Infinity });
        });
      }
      if (s.changed.length) release(s.changed, s.dailySeed + s.minute);
      var h = s.now.getHours();
      // In twelve-hour mode the leading 1 lasts from ten through twelve.
      var age = settings.h24 ? h % 10 : ((h % 12) + 2) % 12;
      if (!settings.h24 && age >= 3) age -= 3;
      var m = s.minute % 60;
      var ages = [age * 60 + m, m, m % 10, 0];
      caps.forEach(function (cap, i) {
        var n = s.time[i];
        accumulation[i] = ages[i] + s.second / 60;
        cap.style.height = thickness(accumulation[i]) + 'vh';
        cap.style.width = ('457'.indexOf(n) >= 0 ? (n === '4' ? 28 : 77) : n === '1' ? 24 : 47) + '%';
        cap.style.left = ('14'.indexOf(n) >= 0 ? (n === '4' ? 54 : 43) : (100 - parseFloat(cap.style.width)) / 2) + '%';
        cap.classList.toggle('shelf', '0689'.indexOf(n) >= 0);
        cap.style.setProperty('--shelf', n === '9' ? '17vh' : '29vh');
      });
    }};
  }

  /* ---------------- Resonance · Aurum ---------------- */

  function buildResonance() {
    var ctx = surface(1280, 720);
    var painterDust = painter();
    var glint = part('glint');
    var last;
    // Keep every grain in its own small cell. Project toward a nearby nodal
    // curve of a pair of standing waves and brighten the grains near nodes.
    function pattern(s) {
      var hour = s.now.getHours(), m = s.minute % 60;
      var repeated = /^(.)\1{3}$/.test(s.time);
      var a = .022 + (hour % 6) * .004 + m * .00012;
      var b = .041 + Math.floor(hour / 6) * .005 + m * .00016;
      var k = repeated ? 1 : .64 + .32 * Math.sin(m * .31);
      var grains = [];
      var rand = randomFrom(18);
      for (var y = 3; y < 360; y += 6) {
        for (var x = 3; x < 640; x += 6) {
          var u = x + rand() * 5, v = y + rand() * 5;
          if (repeated) { u = x; v = y; }
          var ax = Math.cos(a * u), ay = Math.cos(a * v);
          var bx = Math.cos(b * u), by = Math.cos(b * v);
          var f = ax * by - k * bx * ay;
          var dx = -a * Math.sin(a * u) * by + k * b * Math.sin(b * u) * ay;
          var dy = -b * ax * Math.sin(b * v) + k * a * bx * Math.sin(a * v);
          var push = f / (.001 + dx * dx + dy * dy);
          grains.push([u - dx * push, v - dy * push, .35 + 1.65 / (1 + f * f * 9)]);
        }
      }
      return grains;
    }
    function paint(next, t) {
      ctx.clearRect(0, 0, 1280, 720);
      var shake = Math.sin(t * Math.PI);
      ctx.fillStyle = shake > .5 ? '#dba961' : '#B78A42';
      next.forEach(function (p, i) {
        var from = last[i];
        var x = from[0] * (1 - t) + p[0] * t + shake * 6 * Math.sin(i);
        var y = from[1] * (1 - t) + p[1] * t + shake * 6 * Math.cos(i);
        var r = from[2] * (1 - t) + p[2] * t;
        ctx.fillRect(640 + x, 360 + y, r, r);
        ctx.fillRect(640 - x - r, 360 + y, r, r);
        ctx.fillRect(640 + x, 360 - y - r, r, r);
        ctx.fillRect(640 - x - r, 360 - y - r, r, r);
      });
    }
    return { stop: painterDust.stop, render: function (s) {
      if (s.live && s.animate) play(glint, [{ opacity: 0 }, { opacity: .6 }, { opacity: 0 }], 960);
      if (!s.fresh) return;
      var next = pattern(s);
      if (!s.animate) {
        last = next;
        paint(next, 1);
      } else {
        painterDust.run(12, 5200, function (ms) {
          paint(next, ms / 5200);
          if (ms === 5200) last = next;
        });
      }
    }};
  }

  /* ---------------- Loom · Kyoto ---------------- */

  function buildLoom() {
    var cloth = surface(960, 1440);
    var shuttle = part('shuttle');
    var selvedge = part('selvedge');
    function thread(s, y) {
      var phase = phaseOf(s.solar, y);
      var day = phase === 'day', twilight = phase === 'golden' || phase === 'civil' || phase === 'predawn';
      var repeat = day ? 8 : twilight ? 5 : 12;
      var band = Math.floor(y / 60);
      cloth.fillStyle = day ? '#DDD4BC' : twilight ? '#ba8063' : '#87929d';
      cloth.globalAlpha = day ? .11 : .07;
      cloth.fillRect(0, y, 960, 1);
      cloth.globalAlpha = twilight ? .53 : .27;
      for (var x = 0; x < 960; x += repeat) {
        var offset = (y + Math.floor(x / 60) + band) % repeat;
        if ((band + Math.floor(x / 60)) % 2) offset = repeat - offset;
        cloth.fillRect(x + offset, y, day ? 4 : 2, 1);
      }
    }
    return {
      solar: true,
      enter: [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }],
      render: function (s) {
        if (s.fresh) {
          if (!s.animate || !s.minute) {
            if (s.animate) {
              var old = surface(960, 1440);
              old.drawImage(cloth.canvas, 0, 0);
              play(old.canvas, [{ opacity: 1 }, { opacity: 0 }], 8000).onfinish = function () { old.canvas.remove(); };
            }
            cloth.clearRect(0, 0, 960, 1440);
            for (var y = 0; y < s.minute; y++) thread(s, y);
          }
          thread(s, s.minute);
          shuttle.style.top = (s.minute / 14.4) + '%';
          selvedge.style.top = s.now.getHours() * 100 / 24 + '%';
          if (s.animate) {
            play(shuttle, [{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }], 2240);
            play(cloth.canvas, [{ transform: 'translateY(-2px)' }, { transform: 'translateY(0)' }], 520, 2080);
          }
        }
        if (s.live && s.animate) play(selvedge, [{ opacity: .6 }, { opacity: 1 }, { opacity: .6 }], 980);
      }
    };
  }

  /* ---------------- Passage · Monolith ---------------- */

  function buildPassage() {
    part('perspective');
    var bays = [];
    for (var i = 0; i < 6; i++) bays.push(part('bay'));
    function frame(z) {
      return {
        transform: 'scale(' + (3.4 * Math.pow(.63, z)) + ')',
        opacity: .55 * unit(z) * unit(6 - z)
      };
    }
    return { render: function (s) {
      if (!s.fresh) return;
      var progress = s.live ? s.second / 60 : 0;
      bays.forEach(function (bay, i) {
        // A bay keeps its identity as it advances from the far end to the viewer.
        var opening = (s.minute + i - 1 + 1440) % 1440;
        var room = opening / 60;
        bay.className = 'bay';
        bay.innerHTML = '';
        if (opening % 60 === 0) {
          bay.classList.add('chamber', 'form' + room % 6);
          bay.dataset.room = room;
          for (var j = 0; j <= Math.floor(room / 6); j++) part('arch', bay).style.transform = 'scale(' + (.95 - j * .055) + ')';
        } else bay.removeAttribute('data-room');
        var start = i + 1;
        var end = frame(start - 1);
        Object.assign(bay.style, s.live ? end : frame(start));
        if (s.live) {
          var frames = [];
          for (var step = 0; step <= 8; step++) frames.push(frame(start - step / 8));
          play(bay, frames, 60000, -progress * 60000, 'linear');
        } else if (s.animate) {
          play(bay, [frame(start + 1), frame(start)], 9500, 0, 'linear');
        }
      });
    }};
  }

  /* ---------------- Ferrum · Magnetite ---------------- */

  function buildFerrum(digits) {
    var ctx = surface(960, 540);
    var field = painter();
    var filings = [];
    var rand = randomFrom(614);
    for (var y = 8; y < 540; y += 16) {
      for (var x = 8; x < 960; x += 16) {
        if (x > 132 && x < 828 && y > 140 && y < 390) continue;
        if (x > 290 && x < 670 && y >= 390 && y < 412) continue;
        filings.push({ x: x + rand() * 9 - 4, y: y + rand() * 9 - 4, bias: 0 });
      }
    }
    function contours() {
      var samples = [];
      digits.forEach(function (el) {
        var path = el.querySelector('path');
        var rect = el.getBoundingClientRect();
        var length = path.getTotalLength();
        for (var n = 0; n < length; n += 24) {
          var p = path.getPointAtLength(n);
          samples.push([(rect.left + rect.width * .5) * 960 / innerWidth + (p.x - 120) * .54,
            (rect.top + rect.height * .5) * 540 / innerHeight + (p.y - 180) * .54]);
        }
      });
      filings.forEach(function (f) {
        var best = 10000;
        f.bias = 0;
        if (Math.abs(f.y - 270) > 200) return;
        samples.forEach(function (p) {
          var dx = p[0] - f.x, dy = p[1] - f.y;
          var d = dx * dx + dy * dy;
          if (d >= best) return;
          best = d;
          f.bias = .85 * (1 - d / 10000);
          f.angle = Math.atan2(dy, dx);
        });
      });
    }
    function draw(time) {
      var phase = time * Math.PI / 180;
      var a = 480 + Math.sin(phase) * 365, b = 270 + Math.cos(phase * 2) * 178;
      var c = 480 - Math.sin(phase * 1.5) * 358, d = 270 - Math.cos(phase) * 180;
      var sec = time % 3600;
      var focus = unit((sec - 3590) / 8) + unit(1 - sec / 6);
      var radius = 4.8 + 1.4 * Math.cos(time * Math.PI / 30);
      ctx.clearRect(0, 0, 960, 540);
      ctx.beginPath();
      filings.forEach(function (f) {
        var u = a - f.x, v = b - f.y, w = c - f.x, z = d - f.y;
        var ratio = (u * u + v * v + 80) / (w * w + z * z + 80);
        var angle = Math.atan2(v - z * ratio, u - w * ratio);
        if (f.bias) {
          var delta = f.angle - angle;
          angle += f.bias * (delta - Math.round(delta / Math.PI) * Math.PI);
        }
        if (focus) {
          var target = Math.atan2(270 - f.y, 480 - f.x);
          angle += focus * Math.atan2(Math.sin(target - angle), Math.cos(target - angle));
        }
        var dx = radius * Math.cos(angle), dy = radius * Math.sin(angle);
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
    return { stop: field.stop, render: function (s) {
      if (!s.fresh) return;
      contours();
      var time = s.minute * 60 + (s.live ? s.second : 6);
      draw(time);
      if (s.live) field.run(5, (60 - s.second) * 1000, function (ms) { draw(time + ms / 1000); });
      else if (s.animate) play(ctx.canvas, [{ opacity: .32 }, { opacity: .7 }, { opacity: .54 }], 5000);
    }};
  }

  /* ---------------- Herbarium · Cyanotype ---------------- */

  function buildHerbarium(digits) {
    var garden = part('garden');
    var seed, stems;
    var pen = part('pen');
    // These stems sit behind the solid glyphs, showing only in their counters.
    var tendrils = digits.map(function (digit) {
      var sprig = part('tendril', digit.parentNode);
      digit.parentNode.insertBefore(sprig, digit);
      sprig.innerHTML = '<svg viewBox="0 0 240 360" fill="none">' +
        '<path d="M92 355Q162 256 112 173T148 10M131 280Q92 254 85 228Q123 237 131 280' +
        'M125 208Q158 186 166 157Q127 169 125 208M99 117Q129 94 132 64Q101 76 99 117"/></svg>';
      return sprig;
    });
    function plant(s) {
      seed = s.dailySeed;
      var rand = randomFrom(seed);
      var month = s.now.getMonth();
      var breadth = 6 + (month * 7) % 12;
      var pairs = 8 + month % 5;
      var bend = 23 + month * 2;
      var html = '<svg viewBox="0 0 1920 1080" fill="none">';
      // One local coordinate system per frond. The quadratic midrib and
      // paired leaf bases use the same parameter, including at the tip.
      for (var i = 0; i < 16; i++) {
        var side = i % 2 ? 1 : -1;
        var index = Math.floor(i / 2);
        var x = 960 + side * (125 + index * 92);
        var angle = [58, -43, 26, 47, -17, 15, -45, 0][index] * side;
        var length = [445, 330, 310, 460, 315, 390, 285, 850][index] * (.84 + rand() * .18);
        var curve = (rand() - .5) * 145;
        html += '<g transform="translate(' + x + ' 1085) rotate(' + angle + ')"><g class="frond">' +
          '<path class="rib" d="M0 0Q' + curve + ' ' + -length / 2 + ' 0 ' + -length + '"/>';
        for (var k = 1; k <= pairs; k++) {
          var t = .19 + .76 * k / pairs;
          var reach = (34 + rand() * 60) * Math.sin(t * Math.PI) + 10;
          for (var sign = -1; sign <= 1; sign += 2) {
            var a = reach * sign, b = breadth * sign;
            html += '<g transform="translate(' + 2 * t * (1 - t) * curve + ' ' + -length * t + ')">' +
              '<path class="leaf" d="M0 0Q' + a * .32 + ' ' + (-bend - breadth) + ' ' + a + ' ' + -bend +
              'Q' + (a * .53 + b) + ' ' + breadth + ' 0 0L' + a * .83 + ' ' + -bend * .83 + '"/></g>';
          }
        }
        html += '<g transform="translate(0 ' + -length + ')"><g class="flower">';
        for (var petal = 0; petal < 6; petal++) {
          html += '<ellipse cy="-10" rx="5" ry="11" transform="rotate(' + petal * 60 + ')"/>';
        }
        html += '</g></g></g></g>';
      }
      garden.innerHTML = html + '</svg>';
      stems = Array.from(garden.querySelectorAll('.frond')).map(function (el) {
        return { el: el, leaves: Array.from(el.querySelectorAll('.leaf')), flower: el.querySelector('.flower') };
      });
    }
    return { solar: true, render: function (s) {
      if (seed !== s.dailySeed) plant(s);
      var sun = s.solar;
      var t = s.minute + s.second / 60;
      var daylight = unit((t - sun.civilBegin) / (sun.sunrise - sun.civilBegin)) *
        unit((sun.nauticalEnd - t) / (sun.nauticalEnd - sun.sunset));
      var growth = t < sun.sunrise ? 0 : t >= sun.sunset ? 1 :
        unit((tideLevel(sun, t) - .08) / .38);
      var bloom = unit((growth - .46) * 35) * daylight;
      if (s.fresh) {
        garden.style.setProperty('--sap', .03 + daylight * .26);
        tendrils.forEach(function (sprig, i) {
          sprig.hidden = '0689'.indexOf(s.time[i]) < 0;
          sprig.style.opacity = .24 + daylight * .25;
        });
      }
      pen.hidden = !s.live;
      if (s.live) {
        move(pen, 'scaleX(' + (s.second / 60) + ')', s.animate && 950);
      }
      stems.forEach(function (stem, i) {
        var progress = unit(growth * 1.5 - (i % 5) * .12);
        var height = .72 + .28 * progress;
        var width = .56 + .44 * daylight;
        if (s.fresh) {
          move(stem.el, 'scale(' + width + ',' + height + ')', s.animate && 9000);
          move(stem.flower, 'scale(' + bloom + ')', s.animate && 10000);
        }
        var frontier = progress * stem.leaves.length;
        stem.leaves.forEach(function (leaf, j) {
          if (!s.fresh && Math.floor(frontier) !== j) return;
          // One leaf develops in about thirty seconds regardless of day length.
          var fraction = (frontier - j) * (sun.sunset - sun.sunrise) / (.75 * stem.leaves.length);
          var size = .32 + .68 * unit(fraction);
          leaf.style.transform = 'scale(' + size + ')';
        });
      });
    }};
  }

  /* ---------------- Canter · Muybridge ---------------- */

  // Original profile in a 300×180 registration frame. Pairs of articulated
  // legs share a gait, half a stride apart. Only the small strip is animated.
  function buildCanter() {
    var strip = part('film');
    var horse = part('horse', strip);
    var shutter = part('shutter', strip);
    var shutterEdge = part('registration', strip);
    horse.innerHTML = '<svg viewBox="0 0 300 180" fill="currentColor">' +
      '<defs><path id="hind" d="M94 69Q103 91 83 107L65 125L58 159L63 167L48 167L51 156L54 121L67 100Q54 74 75 60Z"/>' +
      '<path id="fore" d="M167 74L190 77L182 111L185 153L194 166H178L175 153L171 118L168 106Z"/></defs>' +
      '<g fill="#746859"><use href="#hind" class="rear"/><use href="#fore" class="front"/></g>' +
      '<path d="M83 56C45 36 42 79 9 97Q20 97 30 92L16 105Q38 101 49 85Q64 56 83 69Z"/>' +
      '<path d="M66 70Q73 43 112 53Q144 62 174 47L197 62Q205 100 170 100C139 110 131 92 101 98Q60 109 66 70Z"/>' +
      '<g class="neck"><path d="M152 60C188 53 187 8 226 19L240 7L237 24L260 46L256 56L245 57L225 45Q211 37 204 66Q198 86 178 94Z"/>' +
      '<path d="M221 20Q198 7 172 34L186 30L153 47L183 44L169 55L203 42Z"/>' +
      '<circle cx="231" cy="31" r="1.7" fill="#DED5BF"/><path stroke="#94503B" stroke-width="4" d="M213 40L238 24M240 51L253 40"/></g>' +
      '<use href="#hind" class="rear"/><use href="#fore" class="front"/></svg>';
    var legs = horse.querySelectorAll('use');
    var neck = horse.querySelector('.neck');
    return { solar: true, render: function (s) {
      var m = s.minute;
      if (s.fresh) {
        var sun = s.solar;
        var start = sun.civilBegin;
        var noon = sun.noon || Math.round((sun.sunrise + sun.sunset) / 2);
        var run = m >= noon && m < sun.sunset;
        var home = m >= sun.sunset || m < start;
        var graze = m >= sun.sunrise + 65 && m < noon;
        var pos = home ? 14 + 67 * unit((sun.civilEnd + 60 - m) / (sun.civilEnd + 60 - sun.sunset)) :
          run ? 44 + 37 * unit((m - noon) / (sun.sunset - noon)) :
          14 + 30 * unit((m - start) / (sun.sunrise + 65 - start));
        if (m < start) pos = 14;
        horse.style.left = pos + '%';
        horse.style.transform = 'translateX(-50%) scaleX(' + (home ? -1 : 1) + ')';
        neck.style.transform = 'rotate(' + (graze ? 82 : 0) + 'deg)';
        var span = graze ? 5 : run ? 38 : 17;
        var direction = s.dailySeed % 2 ? 1 : -1;
        var cross = s.animate && (!s.live || (m + s.dailySeed) % 3 === 0);
        legs.forEach(function (leg, i) {
          var angle = (i === 0 || i === 3 ? 1 : -1) * span;
          leg.style.transform = 'rotate(' + angle + 'deg)';
          if (cross) leg.animate([{ transform: leg.style.transform }, { transform: 'rotate(' + -angle + 'deg)' }],
            { delay: 2700, duration: 500, iterations: 12, direction: 'alternate', easing: 'steps(5)' });
        });
        if (cross) {
          var center = (pos - 50) * 2.5;
          play(shutter, [
            { transform: 'translateX(' + -180 * direction + '%)' },
            { transform: 'translateX(' + (center - 18 * direction) + '%)', offset: .24 },
            { transform: 'translateX(' + (center + 18 * direction) + '%)', offset: .76 },
            { transform: 'translateX(' + 180 * direction + '%)' }
          ], 11400, 0, 'linear');
          play(neck, [{ transform: neck.style.transform }, { transform: 'rotate(' + (graze ? 71 : 7) + 'deg)' },
            { transform: neck.style.transform }], 6000, 2700);
        }
      }
      if (s.live && s.animate) play(shutterEdge, [{ opacity: .32 }, { opacity: .64 }, { opacity: .32 }], 980);
    }};
  }

  /* ---------------- engine registry and wall clock ---------------- */

  var ENGINES = {
    roll: function () { return buildCards('reel', makeReelCard, roll); },
    noir: function () { return buildCards('flip', makeFlipCard, flipTo); },
    cloister: function () { return scene(buildCloister); },
    carry: function () { return scene(buildCarry); },
    porter: function () { return scene(buildPorter, hotel); },
    rime: function () { return scene(buildRime, glyph); },
    resonance: function () { return scene(buildResonance); },
    loom: function () { return scene(buildLoom); },
    passage: function () { return scene(buildPassage); },
    ferrum: function () { return scene(buildFerrum, glyph); },
    herbarium: function () { return scene(buildHerbarium); },
    canter: function () { return scene(buildCanter); }
  };

  function buildClock(skin) {
    if (active && active.stop) active.stop();
    currentSkin = skin;
    stage.dataset.skin = skin;
    cards = [];
    secondWrap = null;
    row.innerHTML = '';
    sceneBg.innerHTML = '';
    active = ENGINES[skin]();
    stage.classList.toggle('world', !secondWrap);
  }

  // The render input is a snapshot. All other fields below are derived
  // locally. Previous values only decide whether to start a transition.
  function render(snapshot) {
    var now = snapshot.now;
    var h = now.getHours(), m = now.getMinutes();
    var live = settings.secs && !REDUCED;
    var stamp = now.getTime();
    var instant = !snapshot.animate || snapshot.skin !== currentSkin;
    if (instant) buildClock(snapshot.skin);
    var fresh = instant || Math.floor(stamp / 60000) !== Math.floor(lastTick / 60000);
    lastTick = stamp;
    var time = pad2(settings.h24 ? h : h % 12 || 12) + pad2(m);
    if (fresh) {
      apmEl.textContent = settings.h24 ? '' : h < 12 ? 'AM' : 'PM';
      dateEl.hidden = !settings.date;
      if (settings.date) {
        dateEl.textContent = now.toLocaleDateString(undefined, {
          weekday: 'long', day: 'numeric', month: 'long'
        });
      }
      row.setAttribute('aria-label', time.slice(0, 2) + ':' + time.slice(2) + ' ' + apmEl.textContent);
    }
    active.render(Object.assign({}, snapshot, {
      animate: !instant && !REDUCED, live: live, fresh: fresh, time: time,
      minute: h * 60 + m, second: live ? now.getSeconds() + now.getMilliseconds() / 1000 : 0
    }));
  }

  function renderClock(first, skin) {
    clearTimeout(tickTimer);
    skin = skin || currentSkin;
    if (document.hidden) {
      currentSkin = skin;
      return;
    }
    var now = new Date();
    var interval = settings.secs && (!REDUCED || skin === 'roll' || skin === 'noir') ? 1000 : 60000;
    var stamp = now.getTime();
    // Discard suspended animations rather than replaying missed events.
    var elapsedTicks = Math.floor(stamp / interval) - Math.floor(lastTick / interval);
    render({ now: now, solar: ensureSolar(false), skin: skin, dailySeed: dateSeed(now),
      animate: !first && elapsedTicks === 1 && stamp % interval <= 900 });
    tickTimer = setTimeout(function () { renderClock(false); },
      Math.max(1, stamp - stamp % interval + interval - Date.now() + 10));
  }

  /* ---------------- skin switching ---------------- */

  function applySkin(skinName, persist) {
    if (persist !== false) settings.skin = skinName;
    renderClock(true, effectiveSkin());
    if (persist !== false) saveSettings();
    paintRows();
  }

  var autoTimer = null;
  function syncAutoTimer() {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    if (settings.auto) {
      autoTimer = setInterval(function () {
        if (document.hidden) return;
        var idx = SKINS.indexOf(currentSkin);
        var next = SKINS[(idx + 1) % SKINS.length];
        renderClock(true, next);
      }, AUTO_PERIOD_MS);
    }
  }

  /* ---------------- settings overlay ---------------- */

  var selIndex = 0;

  function skinDisplayName(key) {
    return key === 'random' ? 'Random' : (NAMES[key] || key);
  }

  function rowValueText(key) {
    if (key === 'skin') return skinDisplayName(settings.skin);
    if (key === 'h24') return settings.h24 ? '24H' : '12H';
    return settings[key] ? 'ON' : 'OFF';
  }

  function paintRows() {
    rows.forEach(function (li, i) {
      li.classList.toggle('sel', i === selIndex);
      li.querySelector('.row-val').textContent = rowValueText(li.dataset.set);
    });
  }

  function openOverlay() {
    overlay.hidden = false;
    overlay.setAttribute('aria-hidden', 'false');
    paintRows();
  }

  function closeOverlay() {
    overlay.hidden = true;
    overlay.setAttribute('aria-hidden', 'true');
  }

  function cycleSkin() {
    var idx = SKIN_ORDER.indexOf(settings.skin);
    var next = SKIN_ORDER[(idx + 1) % SKIN_ORDER.length];
    if (settings.auto) { settings.auto = false; syncAutoTimer(); }
    applySkin(next, true);
  }

  function toggleRow(key) {
    if (key === 'skin') { cycleSkin(); return; }
    settings[key] = !settings[key];
    saveSettings();
    if (key === 'auto') syncAutoTimer();
    else renderClock(true);
    paintRows();
  }

  /* ---------------- remote keys ---------------- */

  var BACK_KEYS = { 8: 1, 27: 1, 461: 1, 10009: 1, 361: 1 };
  var UP = 38, DOWN = 40, LEFT = 37, RIGHT = 39, OK = 13;

  document.addEventListener('keydown', function (ev) {
    var code = ev.keyCode;
    if (overlay.hidden) {
      openOverlay();
      ev.preventDefault();
      return;
    }
    if (BACK_KEYS[code]) {
      closeOverlay();
      ev.preventDefault();
      return;
    }
    if (code === UP || code === DOWN) {
      selIndex = (selIndex + (code === DOWN ? 1 : rows.length - 1)) % rows.length;
      paintRows();
      ev.preventDefault();
      return;
    }
    if (code === LEFT || code === RIGHT || code === OK) {
      toggleRow(rows[selIndex].dataset.set);
      ev.preventDefault();
      return;
    }
    closeOverlay();
  });

  /* ---------------- boot ---------------- */

  renderClock(true, effectiveSkin());
  syncAutoTimer();

  window.addEventListener('resize', function () {
    cards.forEach(function (entry) {
      if (entry.engine === 'reel') setStrip(entry.el, parseInt(entry.el.dataset.pos, 10) || 0);
    });
    if (!secondWrap) renderClock(true);
  });

  document.addEventListener('visibilitychange', function () {
    clearTimeout(tickTimer);
    if (document.hidden) {
      if (active && active.stop) active.stop();
      return;
    }
    ensureSolar(true);
    renderClock(true);
  });
})();
