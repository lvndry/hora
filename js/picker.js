/** Manage the settings overlay, TV remote input and ten-minute skin rotation. */
Hora.initPicker = function initPicker(applySkin, refresh) {
  'use strict';

  const { SKIN_ORDER, SKINS, NAMES, AUTO_PERIOD_MS, settings } = Hora;
  const overlay = document.getElementById('overlay');
  const rows = document.querySelectorAll('#rows .row');
  const BACK_KEYS = [8, 27, 461, 10009, 361];
  const UP = 38, DOWN = 40, LEFT = 37, RIGHT = 39, OK = 13;
  let selected = 0;
  let autoTimer;

  function nextSkin(order, current) {
    return order[(order.indexOf(current) + 1) % order.length];
  }

  function rotate() {
    if (document.hidden) return;
    applySkin(nextSkin(SKINS, Hora.stage.dataset.skin), false);
  }

  function syncAutoTimer() {
    clearInterval(autoTimer);
    if (settings.auto) autoTimer = setInterval(rotate, AUTO_PERIOD_MS);
  }

  function rowValueText(key) {
    if (key === 'skin') return settings.skin === 'random' ? 'Random' : NAMES[settings.skin];
    if (key === 'h24') return settings.h24 ? '24H' : '12H';
    return settings[key] ? 'ON' : 'OFF';
  }

  function paintRows() {
    rows.forEach(function (row, index) {
      row.classList.toggle('sel', index === selected);
      row.querySelector('.row-val').textContent = rowValueText(row.dataset.set);
    });
  }

  function showOverlay(visible) {
    overlay.hidden = !visible;
    overlay.setAttribute('aria-hidden', String(!visible));
    if (visible) paintRows();
  }

  function cycleSkin() {
    if (settings.auto) {
      settings.auto = false;
      syncAutoTimer();
    }
    applySkin(nextSkin(SKIN_ORDER, settings.skin), true);
  }

  function toggleRow(key) {
    if (key === 'skin') {
      cycleSkin();
    } else {
      settings[key] = !settings[key];
      Hora.saveSettings();
      if (key === 'auto') syncAutoTimer();
      else refresh();
    }
    paintRows();
  }

  function handleKey(event) {
    const code = event.keyCode;
    if (overlay.hidden) {
      showOverlay(true);
    } else if (BACK_KEYS.includes(code)) {
      showOverlay(false);
    } else if (code === UP || code === DOWN) {
      selected = (selected + (code === DOWN ? 1 : -1) + rows.length) % rows.length;
      paintRows();
    } else if (code === LEFT || code === RIGHT || code === OK) {
      toggleRow(rows[selected].dataset.set);
    } else {
      showOverlay(false);
      return;
    }
    event.preventDefault();
  }

  document.addEventListener('keydown', handleKey);
  syncAutoTimer();
};
