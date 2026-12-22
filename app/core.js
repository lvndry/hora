/** Shared clock factories, settings and solar data for Hora on Chromium M76. */
window.Hora = (function () {
  'use strict';

  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STORE_KEY = 'hora.v4';
  const SKIN_ORDER = [
    'roll', 'noir', 'cloister', 'carry', 'porter', 'rime', 'resonance',
    'loom', 'ferrum', 'herbarium', 'canter', 'perch', 'harmonograph',
    'ductus', 'rake', 'moire', 'pinscreen', 'random'
  ];
  const SKINS = SKIN_ORDER.slice(0, -1);
  const NAMES = {
    roll: 'Roll', noir: 'Noir', cloister: 'Cloister', carry: 'Carry',
    porter: 'Porter', rime: 'Rime', resonance: 'Resonance', loom: 'Loom',
    ferrum: 'Ferrum', herbarium: 'Herbarium', canter: 'Canter', perch: 'Perch',
    harmonograph: 'Harmonograph', ductus: 'Ductus', rake: 'Rake',
    moire: 'Moiré', pinscreen: 'Pinscreen'
  };
  const AUTO_PERIOD_MS = 10 * 60 * 1000;
  /** The clock registry: every file in app/clocks/ calls register(name, factory) once. */
  const clocks = Object.create(null);

  /** register(name, factory) — app.js instantiates the factory of the picked clock. */
  function register(name, create) {
    clocks[name] = create;
  }

  const DEFAULTS = { h24: true, secs: true, date: true, skin: 'roll', auto: false };

  function readStored(key) {
    try {
      return JSON.parse(window.localStorage.getItem(key));
    } catch {
      return null;
    }
  }

  function writeStored(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Keep using in-memory values when storage is full or disabled.
    }
  }

  function loadSettings() {
    const saved = readStored(STORE_KEY) || {};
    const result = {};
    for (const key of Object.keys(DEFAULTS)) {
      const valid = key === 'skin' ? SKIN_ORDER.includes(saved[key]) : typeof saved[key] === 'boolean';
      result[key] = valid ? saved[key] : DEFAULTS[key];
    }
    return result;
  }

  const settings = loadSettings();

  function saveSettings() {
    writeStored(STORE_KEY, settings);
  }

  // Saint-Ouen-sur-Seine, with monthly Paris twilight times for offline use.
  const SOLAR_LAT = 48.9358, SOLAR_LNG = 2.3322;
  const FALLBACK = {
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

  function fallbackSolar(date) {
    const row = FALLBACK[date.getMonth()];
    return {
      astroBegin: row[0], civilBegin: row[1], sunrise: row[2], sunset: row[3],
      civilEnd: row[4], nauticalEnd: row[5], astroEnd: row[6]
    };
  }

  // "7:58:00 AM" -> minutes since midnight.
  function apiToMinutes(text) {
    const m = /(\d+):(\d+):(\d+)\s*(AM|PM)/i.exec(text || '');
    if (!m) return null;
    let h = parseInt(m[1], 10) % 12;
    if (/PM/i.test(m[4])) h += 12;
    return h * 60 + parseInt(m[2], 10);
  }

  function solarFromApi(results) {
    const times = {
      astroBegin: apiToMinutes(results.astronomical_twilight_begin),
      civilBegin: apiToMinutes(results.civil_twilight_begin),
      sunrise: apiToMinutes(results.sunrise),
      sunset: apiToMinutes(results.sunset),
      civilEnd: apiToMinutes(results.civil_twilight_end),
      nauticalEnd: apiToMinutes(results.nautical_twilight_end),
      astroEnd: apiToMinutes(results.astronomical_twilight_end)
    };
    if (Object.values(times).includes(null)) return null;
    times.noon = apiToMinutes(results.solar_noon);
    // Paris summer twilight may extend past midnight.
    if (times.astroEnd < times.sunset) times.astroEnd += 1440;
    return times;
  }

  function localDate(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  let solar = null;
  let solarDay = '';

  function ensureSolar(force, onUpdate) {
    const now = new Date();
    // Existing cache keys use unpadded dates, unlike the API and daily seed.
    const day = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
    if (!force && solar && solarDay === day) return solar;

    const key = 'hora.solar.' + day;
    const cached = readStored(key);
    solarDay = day;
    solar = cached || fallbackSolar(now);
    if (cached || !window.fetch) return solar;

    const url = 'https://api.sunrise-sunset.org/json?lat=' + SOLAR_LAT + '&lng=' + SOLAR_LNG +
      '&tzid=Europe%2FParis&date=' + localDate(now);
    window.fetch(url)
      .then(function (response) { return response.json(); })
      .then(function (data) {
        const times = solarFromApi(data.results);
        if (!times || solarDay !== day) return;
        solar = times;
        writeStored(key, times);
        onUpdate();
      })
      .catch(function () { /* Keep the offline table. */ });
    return solar;
  }

  function phaseOf(sun, min) {
    if (min >= sun.sunrise && min < sun.sunset) return 'day';
    if (min >= sun.sunset && min < sun.civilEnd) return 'golden';
    if (min >= sun.civilEnd && min < sun.nauticalEnd) return 'civil';
    if (min >= sun.nauticalEnd && min < sun.astroEnd) return 'nautical';
    if (min >= sun.astroEnd || min < sun.astroBegin) return 'night';
    if (min < sun.civilBegin) return 'predawn';
    return 'golden';
  }

  // Shared solar ramp, from .08 at sunrise to .46 at sunset.
  function tideLevel(sun, min) {
    const LO = 0.08, HI = 0.46;
    if (min >= sun.sunrise && min <= sun.sunset) {
      const span = (sun.sunset - sun.sunrise) || 1;
      return LO + ((min - sun.sunrise) / span) * (HI - LO);
    }
    const nightLen = (1440 - sun.sunset) + sun.sunrise || 1;
    const since = min > sun.sunset ? min - sun.sunset : (1440 - sun.sunset) + min;
    return HI - (since / nightLen) * (HI - LO);
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function dailySeed(date) {
    const key = localDate(date);
    let hash = 0;
    for (let i = 0; i < key.length; i++) hash = Math.imul(hash, 31) + key.charCodeAt(i);
    return hash >>> 0;
  }

  function randomFrom(seed) {
    return function () {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function unit(n) { return Math.max(0, Math.min(1, n)); }

  const stage = document.getElementById('stage');
  const row = document.getElementById('clock');
  const sceneBg = document.createElement('div');
  sceneBg.id = 'scene-bg';
  stage.insertBefore(sceneBg, row.parentNode);

  function part(cls, parent, tag) {
    const el = document.createElement(tag || 'div');
    el.className = cls;
    return (parent || sceneBg).appendChild(el);
  }

  function surface(width, height, cls) {
    const canvas = part(cls || 'surface', sceneBg, 'canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas.getContext('2d');
  }

  // Only canvas scenes need frame callbacks. Each painter owns one timer.
  function painter() {
    let timer;
    function stop() { clearInterval(timer); }
    function run(fps, duration, paint) {
      stop();
      const start = performance.now();
      timer = setInterval(function () {
        const elapsed = performance.now() - start;
        if (elapsed >= duration) stop();
        paint(Math.min(elapsed, duration));
      }, 1000 / fps);
    }
    return { run, stop };
  }

  function play(el, frames, duration, delay, easing) {
    return el.animate(frames, {
      duration, delay: delay || 0, easing: easing || 'ease-in-out', fill: 'backwards'
    });
  }

  function move(el, target, ms) {
    const from = el.style.transform;
    el.style.transform = target;
    if (ms && from && from !== target) play(el, [{ transform: from }, { transform: target }], ms);
  }

  // Shared 240×360 outlines for the hotel, snow ledges and magnetic contours.
  const outlines = [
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

  function buildDigits(colonClass, makeDigit) {
    const digits = [];
    for (let i = 0; i < 4; i++) {
      if (i === 2) part(colonClass, row).innerHTML = '<i></i><i></i>';
      digits.push(makeDigit());
    }
    return digits;
  }

  function buildCards(makeCard, setDigit, animateDigit, resizeCard) {
    const cards = buildDigits('flip-colon', function () {
      return row.appendChild(makeCard(''));
    });
    const seconds = part('flip-seconds-wrap', row);
    seconds.style.display = settings.secs ? 'flex' : 'none';
    for (let i = 0; i < 2; i++) {
      cards.push(seconds.appendChild(makeCard('flip-seconds')));
    }

    function render(state) {
      const time = state.time + pad2(state.now.getSeconds());
      const update = state.animate ? animateDigit : setDigit;
      cards.forEach(function (card, index) {
        update(card, Number(time[index]), index >= 4);
      });
    }

    function resize() {
      if (resizeCard) cards.forEach(resizeCard);
    }

    return { render, resize, apm: part('apm', row) };
  }

  function buildSeconds() {
    return settings.secs ? part('scene-seconds', row) : null;
  }

  // Registration is lazy. Only the selected scene allocates DOM and timers.
  function scene(build, drawDigit) {
    return function () {
      return buildScene(build, drawDigit);
    };
  }

  function buildScene(build, drawDigit) {
    const digits = buildDigits('points', function () {
      return part('figure', part('slot', row));
    });
    const seconds = buildSeconds();
    const apm = part('apm', row);
    const world = build(digits);
    let previous = '';

    function render(state) {
      // The wall clock keeps ticking even when the scene is still.
      if (seconds) seconds.textContent = pad2(state.now.getSeconds());
      if (!state.fresh && !state.live) return;
      state.changed = [];
      digits.forEach(function (el, i) {
        const n = state.time[i];
        if (n === previous[i]) return;
        const old = state.animate && el.cloneNode(true);
        el.innerHTML = drawDigit ? drawDigit(n, i) : n;
        if (!old) return;
        state.changed.push(i);
        old.classList.add('outgoing');
        el.parentNode.appendChild(old);
        const delay = world.delay ? world.delay(state) : 0;
        const fade = play(old, [{ opacity: 1 }, { opacity: 0 }], 390, delay);
        fade.onfinish = function () { old.remove(); };
        const enter = world.enter || [{ opacity: 0 }, { opacity: 1 }];
        play(el, enter, 490, delay);
      });
      previous = state.time;
      world.render(state);
    }

    return { render, apm, scene: true, stop: world.stop, solar: world.solar };
  }

  return {
    REDUCED, SKIN_ORDER, SKINS, NAMES, AUTO_PERIOD_MS,
    settings, saveSettings, ensureSolar, phaseOf, tideLevel,
    pad2, dailySeed, randomFrom, unit, stage, row, sceneBg,
    part, surface, painter, play, move, outlines, glyph,
    clocks, register, buildCards, scene
  };
})();
