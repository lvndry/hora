// Hora — ambient clock for Samsung TV.
//
// Two axes: CLOCKS (how time is shown) and SKINS (palette + mood per clock).
//
//   Clock engines:
//     flip  (noir, solari)  — split-flap cards, WAAPI rotateX. Solari staggers
//                             the flips left-to-right like a departures board.
//     tube  (ember)         — nixie tubes; the new digit STRIKES (glow ramp
//                             with a two-step flicker).
//     reel  (roll)          — odometer; an 11-cell strip rolls forward and
//                             snaps back through the wrap.
//     sky   (astral ·*)     — the screen becomes the sky of this hour: six
//                             stacked gradient layers crossfade through the
//                             real solar phases, stars fade in between civil
//                             and astronomical twilight, numerals float above
//                             a hairline horizon.
//     sea   (tide ·*)       — numerals float on a sea whose water level IS the
//                             day (rises sunrise→sunset, recedes at night);
//                             two sine-wave layers drift endlessly.
//
//   The sky and sea clocks share one solar module: sunrise-sunset.org (free,
//   key-less) fetched once a day and cached in localStorage, with a hardcoded
//   Paris seasonal table as the offline fallback.
//
//   Settings (localStorage 'hora.v4'): 12/24h, seconds, date, skin, auto-rotate
//   (cycles every 10 minutes). The picker cycles Roll → Noir → Solari → Ember
//   → the six nature skins → Random (a random skin each launch).
//
//   Remote keys: any key opens the overlay; inside it ↑↓ move, ←→ changes the
//   skin row or toggles the others, OK acts on the selected row, BACK closes.
//   prefers-reduced-motion swaps animations for instant sets.
//
//   Platform floor: the TV webview is Chromium M76 — no flex gap, no inset
//   shorthand, no place-items, no @property. Transform/opacity/WAAPI/grid-gap/
//   margins/steps() only.

'use strict';

(function () {
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STORE_KEY = 'hora.v4';
  var SKINS = ['roll', 'noir', 'solari', 'ember',
    'astral-nocturne', 'astral-afterglow', 'astral-moonrise',
    'tide-abyss', 'tide-lagoon', 'tide-sumisea'];
  var SKIN_ORDER = SKINS.concat(['random']);
  var NAMES = {
    'roll': 'Roll', 'noir': 'Noir', 'solari': 'Solari', 'ember': 'Ember',
    'astral-nocturne': 'Astral · Nocturne', 'astral-afterglow': 'Astral · Afterglow',
    'astral-moonrise': 'Astral · Moonrise',
    'tide-abyss': 'Tide · Abyss', 'tide-lagoon': 'Tide · Lagoon', 'tide-sumisea': 'Tide · Sumi Sea'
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
      window.fetch('https://sunrise-sunset.org/api?lat=' + SOLAR_LAT + '&lng=' + SOLAR_LNG)
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var s = solarFromApi(j.results);
          if (!s) return;
          solar = s;
          try { window.localStorage.setItem(key, JSON.stringify(s)); } catch (e) { /* full */ }
          applyNatureState(true);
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
    if (min < s.civilBegin) return 'astral';
    return 'golden';
  }

  function starsOn(s, min) {
    return min >= s.civilEnd || min < s.civilBegin;
  }

  // Water level as a fraction of the stage: low at night, high at sunset.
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

  var cards = [];          // flip/tube/reel entries
  var bareNums = [];       // sky/sea digit spans
  var apmEl = null;
  var secondWrap = null;
  var currentSkin = 'roll';
  var currentEngine = 'flip';
  var lastPhase = '';
  var skyLayers = null;
  var starsEl = null;
  var moonEl = null;
  var waterEl = null;

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function engineOf(skin) {
    if (skin.indexOf('astral') === 0) return 'sky';
    if (skin.indexOf('tide') === 0) return 'sea';
    if (skin === 'roll') return 'reel';
    if (skin === 'ember') return 'tube';
    return 'flip';
  }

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

  function makeBareNum(cls) {
    var span = document.createElement('span');
    span.className = 'bare-num' + (cls ? ' ' + cls : '');
    span.textContent = '0';
    span.dataset.val = '0';
    return span;
  }

  function waveDataUri(color, stroke) {
    var path = stroke
      ? "<path d='M0 22 Q 75 4 150 22 T 300 22 T 450 22 T 600 22' fill='none' stroke='" + color + "' stroke-width='3'/>"
      : "<path d='M0 22 Q 75 4 150 22 T 300 22 T 450 22 T 600 22 V 44 H 0 Z' fill='" + color + "'/>";
    return "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='44' viewBox='0 0 600 44'%3E" +
      path.replace(/#/g, '%23') + "%3C/svg%3E\")";
  }

  function buildSky(skin) {
    var layers = document.createElement('div');
    layers.className = 'sky-layers';
    var phases = ['day', 'golden', 'civil', 'nautical', 'astral', 'night'];
    skyLayers = {};
    for (var i = 0; i < phases.length; i++) {
      var layer = document.createElement('div');
      layer.className = 'sky-layer';
      layer.dataset.phase = phases[i];
      layers.appendChild(layer);
      skyLayers[phases[i]] = layer;
    }
    sceneBg.appendChild(layers);

    starsEl = document.createElement('div');
    starsEl.className = 'stars';
    for (var j = 0; j < 30; j++) {
      var star = document.createElement('i');
      star.style.left = (2 + Math.random() * 96) + '%';
      star.style.top = (2 + Math.random() * 62) + '%';
      var size = (1 + Math.random() * 1.6).toFixed(1);
      star.style.width = size + 'px';
      star.style.height = size + 'px';
      star.style.animationDuration = (5 + Math.random() * 4).toFixed(1) + 's';
      star.style.animationDelay = (-Math.random() * 8).toFixed(1) + 's';
      starsEl.appendChild(star);
    }
    sceneBg.appendChild(starsEl);

    var horizon = document.createElement('div');
    horizon.className = 'horizon';
    sceneBg.appendChild(horizon);

    if (skin === 'astral-moonrise') {
      moonEl = document.createElement('div');
      moonEl.className = 'moon';
      sceneBg.appendChild(moonEl);
    }
  }

  function buildSea(skin) {
    var css = window.getComputedStyle(stage);
    var wave1 = css.getPropertyValue('--wave-1').trim() || '#0a2233';
    var wave2 = css.getPropertyValue('--wave-2').trim() || wave1;
    var stroke = skin === 'tide-sumisea';

    waterEl = document.createElement('div');
    waterEl.className = 'water';

    var w1 = document.createElement('div');
    w1.className = 'wave slow';
    w1.style.backgroundImage = waveDataUri(wave1, stroke);
    waterEl.appendChild(w1);

    var w2 = document.createElement('div');
    w2.className = 'wave fast';
    w2.style.backgroundImage = waveDataUri(wave2, stroke);
    waterEl.appendChild(w2);

    sceneBg.appendChild(waterEl);
  }

  function buildClock(skin) {
    currentSkin = skin;
    currentEngine = engineOf(skin);
    stage.dataset.skin = skin;
    cards = [];
    bareNums = [];
    skyLayers = null; starsEl = null; moonEl = null; waterEl = null;
    lastPhase = '';
    row.innerHTML = '';
    sceneBg.innerHTML = '';

    if (currentEngine === 'sky' || currentEngine === 'sea') {
      if (currentEngine === 'sky') buildSky(skin); else buildSea(skin);
      stage.classList.add('bare-mode');
      dateEl.classList.add('date-floating');
      stage.appendChild(dateEl);
    } else {
      stage.classList.remove('bare-mode');
      dateEl.classList.remove('date-floating');
      // Restore the date to its home in the stack, right after the clock row.
      row.parentNode.insertBefore(dateEl, row.nextSibling);
    }

    if (currentEngine === 'sky' || currentEngine === 'sea') {
      // Bare numerals float over the scene; seconds are smaller spans.
      var h1 = makeBareNum(), h2 = makeBareNum();
      row.appendChild(h1); row.appendChild(h2);
      row.appendChild(makeColon());
      var m1 = makeBareNum(), m2 = makeBareNum();
      row.appendChild(m1); row.appendChild(m2);
      bareNums = [
        { el: h1, index: 0 }, { el: h2, index: 1 },
        { el: m1, index: 2 }, { el: m2, index: 3 }
      ];
      secondWrap = document.createElement('div');
      secondWrap.className = 'flip-seconds-wrap bare-seconds';
      var s1 = makeBareNum('bare-seconds-num'), s2 = makeBareNum('bare-seconds-num');
      secondWrap.appendChild(s1); secondWrap.appendChild(s2);
      secondWrap.style.display = settings.secs ? 'flex' : 'none';
      row.appendChild(secondWrap);
      bareNums.push({ el: s1, index: 4 }, { el: s2, index: 5 });
      apmEl = document.createElement('div');
      apmEl.className = 'apm';
      row.appendChild(apmEl);
      return;
    }

    var engine = currentEngine;
    var make = engine === 'reel' ? makeReelCard : makeFlipCard;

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
  }

  /* ---------------- engines ---------------- */

  function flipTo(entry, digit, delay) {
    var card = entry.el;
    var next = String(digit);
    if (card.dataset.val === next) return;
    var topNum = card.querySelector('.half.top .num');
    var botNum = card.querySelector('.half.bottom .num');
    var old = card.dataset.val;
    card.dataset.val = next;
    topNum.textContent = next;
    if (REDUCED) { botNum.textContent = next; return; }
    var d = delay || 0;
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
      { duration: 200, delay: d, easing: 'cubic-bezier(.36,.07,.19,.97)', fill: 'forwards' }
    );
    var fall = flapB.animate(
      [{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0deg)' }],
      { duration: 200, delay: d + 200, easing: 'cubic-bezier(.36,.07,.19,.97)', fill: 'forwards' }
    );
    fall.onfinish = function () {
      botNum.textContent = next;
      if (flapA.parentNode) flapA.remove();
      if (flapB.parentNode) flapB.remove();
    };
  }

  function strike(entry, digit, quick) {
    var card = entry.el;
    var next = String(digit);
    if (card.dataset.val === next) return;
    var nums = card.querySelectorAll('.num');
    for (var i = 0; i < nums.length; i++) nums[i].textContent = next;
    card.dataset.val = next;
    if (REDUCED) return;
    var target = card.querySelector('.half.top .num');
    var dur = quick ? 450 : 1800;
    var frames = quick
      ? [{ opacity: .35 }, { opacity: .8, offset: .5 }, { opacity: 1 }]
      : [
          { opacity: .08, textShadow: 'none' },
          { opacity: .45, textShadow: '0 0 12px rgba(255,164,92,.5)', offset: .3 },
          { opacity: .9, textShadow: '0 0 22px rgba(255,164,92,.75)', offset: .5 },
          { opacity: .5, textShadow: '0 0 8px rgba(255,164,92,.35)', offset: .68 },
          { opacity: 1, textShadow: '0 0 26px rgba(255,170,100,.85), 0 0 60px rgba(255,120,40,.3)', offset: 1 }
        ];
    target.animate(frames, { duration: dur, easing: 'ease-out' });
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

  function setCard(entry, digit, opts) {
    opts = opts || {};
    if (entry.engine === 'reel') roll(entry, digit, opts.quick);
    else if (entry.engine === 'tube') strike(entry, digit, opts.quick);
    else flipTo(entry, digit, opts.delay);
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

  function setBare(entry, digit) {
    var next = String(digit);
    if (entry.el.dataset.val === next) return;
    entry.el.dataset.val = next;
    entry.el.textContent = next;
  }

  /* ---------------- nature state (sky phases, stars, moon, tide) ---------------- */

  function applyNatureState(instant) {
    var s = ensureSolar(false);
    if (!s) return;
    var now = new Date();
    var min = now.getHours() * 60 + now.getMinutes();

    if (currentEngine === 'sky' && skyLayers) {
      var phase = phaseOf(s, min);
      for (var p in skyLayers) {
        skyLayers[p].style.opacity = p === phase ? '1' : '0';
      }
      if (starsEl) starsEl.classList.toggle('on', starsOn(s, min));
      if (moonEl) {
        var nightLen = (1440 - s.sunset) + s.sunrise || 1;
        var since = min > s.sunset ? min - s.sunset : (1440 - s.sunset) + min;
        var prog = since / nightLen;
        var showMoon = phase === 'night' || phase === 'astral' || phase === 'nautical' || phase === 'civil';
        moonEl.classList.toggle('on', showMoon);
        if (showMoon) {
          moonEl.style.top = (62 - 46 * Math.sin(prog * Math.PI)).toFixed(1) + '%';
          moonEl.style.left = (12 + 70 * prog).toFixed(1) + '%';
        }
      }
      lastPhase = phase;
    }

    if (currentEngine === 'sea' && waterEl) {
      var level = tideLevel(s, min);
      waterEl.style.transform = 'translateY(' + ((1 - level) * 100).toFixed(2) + '%)';
    }
  }

  /* ---------------- render ---------------- */

  function renderClock(first) {
    var now = new Date();
    var h = now.getHours();
    var m = now.getMinutes();
    var s = now.getSeconds();
    var displayHour = h;
    if (!settings.h24) {
      apmEl.textContent = h < 12 ? 'AM' : 'PM';
      displayHour = h % 12 || 12;
    } else {
      apmEl.textContent = '';
    }
    var digits = [pad2(displayHour)[0], pad2(displayHour)[1], pad2(m)[0], pad2(m)[1]];

    if (bareNums.length) {
      for (var b = 0; b < bareNums.length; b++) {
        var entry = bareNums[b];
        var digit = entry.index >= 4 ? +pad2(s)[entry.index - 4] : +digits[entry.index];
        setBare(entry, digit);
      }
    } else {
      var solariCascade = currentSkin === 'solari';
      for (var i = 0; i < cards.length; i++) {
        var cardEntry = cards[i];
        var isSecond = cardEntry.index >= 4;
        var cardDigit = isSecond ? +pad2(s)[cardEntry.index - 4] : +digits[cardEntry.index];
        if (first) { setCardInstant(cardEntry, cardDigit); continue; }
        if (isSecond) setCard(cardEntry, cardDigit, { quick: true });
        else setCard(cardEntry, cardDigit, { delay: solariCascade ? cardEntry.index * 70 : 0 });
      }
    }

    if (secondWrap) secondWrap.style.display = settings.secs ? 'flex' : 'none';
    dateEl.hidden = !settings.date;
    if (settings.date) {
      dateEl.textContent = now.toLocaleDateString(undefined, {
        weekday: 'long', day: 'numeric', month: 'long'
      });
    }
    applyNatureState(first);
  }

  /* ---------------- skin switching ---------------- */

  function applySkin(skinName, persist) {
    if (persist !== false) settings.skin = skinName;
    buildClock(effectiveSkin());
    renderClock(true);
    if (persist !== false) saveSettings();
    paintRows();
  }

  var autoTimer = null;
  function syncAutoTimer() {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    if (settings.auto) {
      autoTimer = setInterval(function () {
        var idx = SKINS.indexOf(currentSkin);
        var next = SKINS[(idx + 1) % SKINS.length];
        buildClock(next);
        currentSkin = next;
        renderClock(true);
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
    if (key === 'secs' && secondWrap) {
      secondWrap.style.display = settings.secs ? 'flex' : 'none';
      renderClock(false);
    }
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

  buildClock(effectiveSkin());
  renderClock(true);
  syncAutoTimer();
  ensureSolar(true);
  setInterval(function () { renderClock(false); }, 1000);
  // Re-check the solar cache at least when the day rolls over.
  setInterval(function () { ensureSolar(false); }, 10 * 60 * 1000);

  window.addEventListener('resize', function () {
    cards.forEach(function (entry) {
      if (entry.engine === 'reel') setStrip(entry.el, parseInt(entry.el.dataset.pos, 10) || 0);
    });
  });

  // The TV suspends the webview on standby; resync on wake so the clock is
  // never a minute behind after resume.
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      ensureSolar(true);
      renderClock(false);
    }
  });
})();