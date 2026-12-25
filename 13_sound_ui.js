// ============================================================
// 13. แผงตั้งค่าเสียงแบบปุ่มตรง (ผูกกับ #volumePanel เดิม)
// ============================================================
(function() {
  const PANEL_ID = 'volumePanel';

  function pctText(v) {
    return Math.round(clampVolume(v) * 100) + '%';
  }

  function refreshVolumePanelUI() {
    if (typeof audioSettings === 'undefined') return;
    var bgmEl = document.getElementById('volBgmVal');
    var sfxEl = document.getElementById('volSfxVal');
    var ambEl = document.getElementById('volAmbVal');

    if (bgmEl) {
      bgmEl.textContent = pctText(audioSettings.bgm);
      bgmEl.setAttribute('aria-label', 'เพลงพื้นหลัง ' + volumeLabel(audioSettings.bgm) + ' แตะเพื่อเพิ่ม');
    }
    if (sfxEl) {
      sfxEl.textContent = pctText(audioSettings.sfx);
      sfxEl.setAttribute('aria-label', 'เอฟเฟกต์ ' + volumeLabel(audioSettings.sfx) + ' แตะเพื่อเพิ่ม');
    }
    if (ambEl) {
      ambEl.textContent = pctText(audioSettings.ambient);
      ambEl.setAttribute('aria-label', 'บรรยากาศ ' + volumeLabel(audioSettings.ambient) + ' แตะเพื่อเพิ่ม');
    }
  }

  function adjustChannel(kind, dir) {
    if (typeof audioSettings === 'undefined' || typeof stepChannelVolume !== 'function') return;
    stepChannelVolume(kind, dir);
    // บังคับ apply อีกรอบหลัง step (กันมือถือไม่ยอมอัปเดต)
    if (typeof applyAudioSettings === 'function') applyAudioSettings();
    refreshVolumePanelUI();

    var label = kind === 'bgm' ? 'เพลงพื้นหลัง' : kind === 'sfx' ? 'เอฟเฟกต์' : 'บรรยากาศ';
    var val = audioSettings[kind];

    // ทดสอบเสียงตามช่องที่เพิ่งปรับ — ให้ผู้ใช้ได้ยินผลทันที
    if (kind === 'bgm') {
      // iPhone: ต้อง set volume ซ้ำหลายรอบตอนกำลังเล่น
      if (typeof bgm !== 'undefined' && bgm) {
        if (typeof forceElementVolume === 'function') forceElementVolume(bgm, val);
        else try { bgm.volume = val; } catch (e) {}
      }
      if (val <= 0.001) {
        try { if (typeof bgm !== 'undefined' && bgm) bgm.pause(); } catch (e) {}
      } else if (typeof startBGM === 'function') {
        startBGM();
      }
      setTimeout(function() {
        if (typeof bgm !== 'undefined' && bgm && typeof audioSettings !== 'undefined') {
          var v = audioSettings.bgm;
          if (typeof forceElementVolume === 'function') forceElementVolume(bgm, v);
          else try { bgm.volume = v; } catch (e) {}
        }
      }, 80);
      setTimeout(function() {
        if (typeof bgm !== 'undefined' && bgm && typeof audioSettings !== 'undefined') {
          try { bgm.volume = audioSettings.bgm; } catch (e) {}
        }
      }, 200);
      if (val > 0.001 && typeof playSfx === 'function') playSfx('menu');
    } else if (kind === 'ambient') {
      try {
        if (typeof sounds !== 'undefined' && sounds.ocean) {
          if (val <= 0.001) {
            try { sounds.ocean.pause(); } catch (e) {}
            try { if (sounds.forest) sounds.forest.pause(); } catch (e) {}
          } else {
            sounds.ocean.dataset.channel = 'ambient';
            if (typeof forceElementVolume === 'function') forceElementVolume(sounds.ocean, val);
            else sounds.ocean.volume = (typeof clampVolume === 'function') ? clampVolume(val) : val;
            var op = sounds.ocean.play();
            if (op && op.catch) op.catch(function() {});
            setTimeout(function() {
              try {
                if (typeof forceElementVolume === 'function') forceElementVolume(sounds.ocean, val);
                if (typeof getZoneName === 'function' && typeof r === 'number' && typeof c === 'number') {
                  var z = getZoneName(r, c) || '';
                  if (z.indexOf('มหาสมุทร') < 0 && z.indexOf('น้ำแข็ง') < 0 && z.indexOf('หิมะ') < 0) {
                    sounds.ocean.pause();
                  }
                }
              } catch (e) {}
            }, 900);
          }
        }
      } catch (e) {}
      if (typeof playSfx === 'function') playSfx('menu');
    } else {
      if (typeof playSfx === 'function') playSfx('confirm');
    }

    if (typeof speakOnly === 'function') {
      speakOnly(label + '. ' + volumeLabel(val));
    }
    var disp = document.getElementById('display');
    if (disp) {
      disp.innerText =
        '=== ตั้งค่าเสียง ===\n\n' +
        'เพลงพื้นหลัง: ' + volumeLabel(audioSettings.bgm) + '\n' +
        'เสียงเอฟเฟกต์: ' + volumeLabel(audioSettings.sfx) + '\n' +
        'เสียงบรรยากาศ: ' + volumeLabel(audioSettings.ambient) + '\n\n' +
        'กด + / − เพื่อปรับ · ปิด เพื่อออก';
    }
  }

  function bindVolumePanelEvents() {
    var panel = document.getElementById(PANEL_ID);
    if (!panel || panel._vpBound) return;
    panel._vpBound = true;

    function bind(el, fn) {
      if (!el) return;
      var last = 0;
      function fire(e) {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        var now = Date.now();
        // debounce กัน touchend + click ยิงซ้ำบนมือถือ
        if (now - last < 320) return;
        last = now;
        fn(e);
      }
      el.addEventListener('click', fire);
      el.addEventListener('touchend', fire, { passive: false });
    }

    panel.querySelectorAll('.vol-btn[data-vol]').forEach(function(btn) {
      bind(btn, function() {
        var kind = btn.getAttribute('data-vol');
        var dir = parseInt(btn.getAttribute('data-dir'), 10) || 1;
        adjustChannel(kind, dir);
      });
    });

    bind(document.getElementById('volTestBtn'), function() {
      if (typeof applyAudioSettings === 'function') applyAudioSettings();
      if (typeof playSfx === 'function') {
        playSfx('hit');
        setTimeout(function() { playSfx('win'); }, 180);
      }
      if (typeof speakOnly === 'function') speakOnly('ทดลองเสียง');
    });

    bind(document.getElementById('volCloseBtn'), function() {
      window.closeVolumePanel();
      if (typeof announce === 'function') announce('ปิดตั้งค่าเสียง');
    });
  }

  window.setupVolumePanel = function() {
    bindVolumePanelEvents();
    refreshVolumePanelUI();
  };

  window.openSoundSettings = function() {
    bindVolumePanelEvents();
    mode = 'settings';
    menuOptions = [];
    if (typeof hideA11yList === 'function') hideA11yList();
    if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();

    var panel = document.getElementById(PANEL_ID);
    if (panel) {
      panel.style.display = 'block';
      panel.classList.add('visible');
      panel.removeAttribute('aria-hidden');
    }
    refreshVolumePanelUI();
    if (typeof speakOnly === 'function') {
      speakOnly('ตั้งค่าเสียง. ใช้ปุ่มลดหรือเพิ่มเพื่อปรับระดับ');
    }
    var first = document.querySelector('#volumePanel .vol-btn');
    if (first) {
      try { first.focus(); } catch (e) {}
    }
  };

  window.closeVolumePanel = function() {
    var panel = document.getElementById(PANEL_ID);
    if (panel) {
      panel.style.display = 'none';
      panel.classList.remove('visible');
      panel.setAttribute('aria-hidden', 'true');
    }
    if (typeof mode !== 'undefined' && mode === 'settings') {
      mode = 'explore';
      menuOptions = [];
    }
    if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
    if (typeof setActiveTab === 'function') setActiveTab('map');
    if (typeof focusGame === 'function') focusGame();
  };

  window.renderSoundSettings = function() {
    refreshVolumePanelUI();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.setupVolumePanel);
  } else {
    window.setupVolumePanel();
  }
})();
