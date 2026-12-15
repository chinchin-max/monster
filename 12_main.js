// ============================================================
// Main - จุดเริ่มต้นเกม (ออฟไลน์)
// ============================================================

function setupFocusOnTap() {
  const body = document.getElementById('gameBody');
  if (!body) return;
  body.addEventListener('click', function() {
    if (typeof focusGame === 'function') focusGame();
    if (typeof startBGM === 'function') startBGM();
  });
  body.addEventListener('blur', function() {
    setTimeout(function() {
      if (typeof mode !== 'undefined' && mode === 'settings') return;
      const ae = document.activeElement;
      if (ae && (ae.id === 'volCloseBtn' || ae.id === 'volTestBtn')) return;
      if (ae && ae.classList && (ae.classList.contains('mc-btn') || ae.classList.contains('a11y-option') || ae.classList.contains('vol-btn'))) return;
      if (ae && ae.closest && (ae.closest('#a11yListPanel') || ae.closest('#volumePanel') || ae.closest('#mobileControls'))) return;
      if (typeof focusGame === 'function') focusGame();
    }, 0);
  });
}

window.onload = function() {
  if (typeof loadGame === 'function') loadGame();

  try { if (typeof setupJoystick === 'function') setupJoystick(); } catch (e) {}
  try { if (typeof setupActionButtons === 'function') setupActionButtons(); } catch (e) {}
  if (typeof setupSheetBack === 'function') setupSheetBack();
  if (typeof setupVolumePanel === 'function') setupVolumePanel();
  setupFocusOnTap();

  const startBtn = document.getElementById('startBtn');
  if (startBtn) {
    startBtn.addEventListener('click', function(e) {
      e.preventDefault();
      if (typeof startGame === 'function') startGame();
    });
    startBtn.addEventListener('touchend', function(e) {
      e.preventDefault();
      if (typeof startGame === 'function') startGame();
    }, { passive: false });
  }

  document.addEventListener('pointerdown', function(e) {
    if (typeof lockFocusOnInteraction === 'function') lockFocusOnInteraction(e);
  }, true);

  // เริ่มเกมทันที (ออฟไลน์)
  if (typeof startGame === 'function') startGame();
  if (typeof focusGame === 'function') {
    focusGame();
    setTimeout(focusGame, 50);
    setTimeout(focusGame, 150);
    setTimeout(focusGame, 300);
  }

  document.addEventListener('visibilitychange', function() {
    if (!document.hidden && typeof gameStarted !== 'undefined' && gameStarted && typeof focusGame === 'function') {
      focusGame();
    }
  });

  window.addEventListener('focus', function() {
    if (typeof gameStarted !== 'undefined' && gameStarted && typeof focusGame === 'function') {
      focusGame();
    }
  });
};
