/** Boot Hora, dispatch wall-clock ticks and manage the active engine's lifetime. */
(function () {
  'use strict';

  const { REDUCED, SKINS, settings, stage, row, sceneBg, pad2, ensureSolar } = Hora;
  const dateEl = document.getElementById('date');
  let active, currentSkin, tickTimer, lastTick;

  function buildClock(skin) {
    if (active && active.stop) active.stop();
    currentSkin = skin;
    stage.dataset.skin = skin;
    row.innerHTML = '';
    sceneBg.innerHTML = '';
    active = Hora.engines[skin]();
    stage.classList.toggle('world', !!active.scene);
  }

  function updateLabels(now, time) {
    active.apm.textContent = settings.h24 ? '' : now.getHours() < 12 ? 'AM' : 'PM';
    dateEl.hidden = !settings.date;
    if (settings.date) {
      dateEl.textContent = now.toLocaleDateString(undefined, {
        weekday: 'long', day: 'numeric', month: 'long'
      });
    }
    row.setAttribute('aria-label', time.slice(0, 2) + ':' + time.slice(2) + ' ' + active.apm.textContent);
  }

  function onSolarUpdate() {
    if (!document.hidden && active.solar) renderClock(true);
  }

  function renderClock(first, skin = currentSkin) {
    clearTimeout(tickTimer);
    if (document.hidden) {
      currentSkin = skin;
      return;
    }

    const now = new Date();
    const stamp = now.getTime();
    const interval = settings.secs ? 1000 : 60000;
    const solar = ensureSolar(false, onSolarUpdate);
    // Rebuild after a suspended or late tick to skip missed transitions.
    const elapsedTicks = Math.floor(stamp / interval) - Math.floor(lastTick / interval);
    const instant = first || skin !== currentSkin || elapsedTicks !== 1 || stamp % interval > 900;
    if (instant) buildClock(skin);

    const fresh = instant || Math.floor(stamp / 60000) !== Math.floor(lastTick / 60000);
    lastTick = stamp;
    const hour = now.getHours();
    const time = pad2(settings.h24 ? hour : hour % 12 || 12) + pad2(now.getMinutes());
    if (fresh) updateLabels(now, time);

    const live = settings.secs && !REDUCED;
    active.render({
      now, solar, time, fresh, live,
      dailySeed: Hora.dailySeed(now),
      animate: !instant && !REDUCED,
      minute: hour * 60 + now.getMinutes(),
      second: live ? now.getSeconds() + now.getMilliseconds() / 1000 : 0
    });

    const nextTick = stamp - stamp % interval + interval + 10;
    tickTimer = setTimeout(renderClock, Math.max(1, nextTick - Date.now()));
  }

  function applySkin(name, persist) {
    if (persist) settings.skin = name;
    const skin = name === 'random' ? SKINS[Math.floor(Math.random() * SKINS.length)] : name;
    renderClock(true, skin);
    if (persist) Hora.saveSettings();
  }

  function resize() {
    if (active && active.resize) active.resize();
    else renderClock(true);
  }

  function onVisibilityChange() {
    clearTimeout(tickTimer);
    if (document.hidden) {
      if (active && active.stop) active.stop();
      return;
    }
    ensureSolar(true, onSolarUpdate);
    renderClock(true);
  }

  applySkin(settings.skin, false);
  Hora.initPicker(applySkin, function () { renderClock(true); });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVisibilityChange);
})();
