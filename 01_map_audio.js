// ============================================================
// 1. แผนที่ + เสียง
// ============================================================
const size = 120; // ขยายแผนที่ 120x120
let r = 49;
let c = 49;
let lastMoveTime = 0;
const MOVE_COOLDOWN = 700; // มิลลิวินาที (ยิ่งมากยิ่งเดินช้า)

function createSafeAudio(src, options) {
  const opts = options || {};
  const audio = new Audio();
  audio.preload = opts.preload || 'metadata';
  audio.loop = !!opts.loop;
  // ระบุช่องเสียง: bgm | sfx | ambient — ใช้ตอนเล่นเพื่อบังคับ volume ใหม่ทุกครั้ง (สำคัญบนมือถือ)
  if (opts.channel) {
    try { audio.dataset.channel = opts.channel; } catch (e) {}
  }
  if (typeof opts.volume === 'number') {
    audio.volume = Math.max(0, Math.min(1, opts.volume));
  }
  audio.addEventListener('error', function() {
    audio.dataset.loadError = '1';
  }, { once: true });
  audio.src = src;
  return audio;
}

/** คืนค่า volume ตามช่องของ audio element (อ่านจาก audioSettings ปัจจุบัน) */
function resolveChannelVolume(audioEl) {
  var ch = (audioEl && audioEl.dataset && audioEl.dataset.channel) || 'sfx';
  if (typeof audioSettings === 'undefined') {
    if (ch === 'bgm') return 0.4;
    if (ch === 'ambient') return 0.35;
    return 0.55;
  }
  var base = clampVolume(audioSettings[ch] != null ? audioSettings[ch] : 0.5);
  // เสียงก้าวเบาลงนิด / เสียงสำคัญดังขึ้นนิด — ยังอยู่ในสเกลของช่อง sfx
  if (ch === 'sfx' && audioEl && audioEl.dataset) {
    if (audioEl.dataset.sfxBoost === '1') return clampVolume(base * 1.15);
    if (audioEl.dataset.sfxSoft === '1') return clampVolume(base * 0.85);
  }
  return base;
}

function safePlayAudio(audioEl, resetTime) {
  if (!audioEl || (audioEl.dataset && audioEl.dataset.loadError === '1')) return;
  try {
    // บังคับ volume ทุกครั้งก่อน play — แก้ปัญหาปรับบนมือถือแล้วไม่เปลี่ยน
    audioEl.volume = resolveChannelVolume(audioEl);
    if (resetTime) {
      try { audioEl.currentTime = 0; } catch (e) {}
    }
    const p = audioEl.play();
    if (p && typeof p.catch === 'function') p.catch(function() {});
  } catch (e) {}
}

const bgm = createSafeAudio('music-bg.wav', { loop: true, volume: 0.40, channel: 'bgm' });

function sfxAudio(src, softOrBoost) {
  var a = createSafeAudio(src, { channel: 'sfx' });
  if (softOrBoost === 'soft') {
    try { a.dataset.sfxSoft = '1'; } catch (e) {}
  } else if (softOrBoost === 'boost') {
    try { a.dataset.sfxBoost = '1'; } catch (e) {}
  }
  return a;
}

const sounds = {
  // เดิน (sfx soft)
  grass:     [sfxAudio('step_grass1.wav', 'soft'), sfxAudio('step_grass2.wav', 'soft'), sfxAudio('step_grass3.wav', 'soft')],
  longgrass: [sfxAudio('step_longgrass1.wav', 'soft'), sfxAudio('step_longgrass2.wav', 'soft'), sfxAudio('step_longgrass3.wav', 'soft'),
              sfxAudio('step_longgrass4.wav', 'soft'), sfxAudio('step_longgrass5.wav', 'soft'), sfxAudio('step_longgrass6.wav', 'soft')],
  mountain:  [sfxAudio('step_mountain.wav', 'soft')],
  stone:     [sfxAudio('step_stone1.wav', 'soft'), sfxAudio('step_stone2.wav', 'soft')],
  dirt:      [sfxAudio('step_dirt1.wav', 'soft'), sfxAudio('step_dirt2.wav', 'soft')],
  water:     [sfxAudio('step_water1.wav', 'soft'), sfxAudio('step_water2.wav', 'soft')],
  ice:       [sfxAudio('step_Ice.wav', 'soft')],
  iceCave:   [sfxAudio('step_ice-cave.wav', 'soft')],
  sand:      [sfxAudio('step_sand.wav', 'soft')],
  wall:      sfxAudio('wall_hit.wav'),
  edge:      sfxAudio('edge_hit.wav'),
  // ambient (แยก key จาก step เพื่อไม่ทับกัน)
  ocean:            createSafeAudio('ocean_ambient.wav', { loop: true, preload: 'none', volume: 0.35, channel: 'ambient' }),
  forest:           createSafeAudio('forest_ambient.wav', { loop: true, preload: 'none', volume: 0.42, channel: 'ambient' }),
  mountainAmb:      createSafeAudio('mountain_ambient.wav', { loop: true, preload: 'none', volume: 0.42, channel: 'ambient' }),
  mountainwindAmb:  createSafeAudio('mountainwind_ambient.wav', { loop: true, preload: 'none', volume: 0.42, channel: 'ambient' }),
  city:             createSafeAudio('city_ambient.wav', { loop: true, preload: 'none', volume: 0.38, channel: 'ambient' }),
  iceCaveAmb:       createSafeAudio('Ice cave_ambient.wav', { loop: true, preload: 'none', volume: 0.40, channel: 'ambient' }),

  // ต่อสู้ / มอน
  encounter: sfxAudio('sfx_encounter.wav', 'boost'),
  attack:    sfxAudio('sfx_attack.wav'),
  hit:       sfxAudio('sfx_hit.wav'),
  miss:      sfxAudio('sfx_miss.wav'),
  win:       sfxAudio('sfx_win.wav', 'boost'),
  lose:      sfxAudio('sfx_lose.wav'),
  flee:      sfxAudio('sfx_flee.wav'),
  // บอล
  throw_ball: sfxAudio('sfx_throw_ball.wav'),
  catch_ok:   sfxAudio('sfx_catch_ok.wav', 'boost'),
  catch_fail: sfxAudio('sfx_catch_fail.wav'),
  // ร้าน / คลัง
  shop_open:  sfxAudio('sfx_shop_open.wav'),
  buy:        sfxAudio('sfx_buy.wav'),
  no_money:   sfxAudio('sfx_no_money.wav'),
  sell:       sfxAudio('sfx_sell.wav'),
  feed:       sfxAudio('sfx_feed.wav'),
  evolve:     sfxAudio('sfx_evolve.wav', 'boost'),
  menu:       sfxAudio('sfx_menu.wav'),
  // อื่นๆ
  chat:       sfxAudio('sfx_chat.wav'),
  error:      sfxAudio('sfx_error.wav'),
  confirm:    sfxAudio('sfx_confirm.wav'),
  levelup:    sfxAudio('sfx_level-complete.wav', 'boost')
};

try {
  if (sounds.ocean) { sounds.ocean.loop = true; }
  if (sounds.forest) { sounds.forest.loop = true; }
  if (sounds.mountainAmb) { sounds.mountainAmb.loop = true; }
  if (sounds.mountainwindAmb) { sounds.mountainwindAmb.loop = true; }
  if (sounds.city) { sounds.city.loop = true; }
  if (sounds.iceCaveAmb) { sounds.iceCaveAmb.loop = true; }
} catch (e) {}

// ===== ระดับเสียง (บันทึก localStorage) — ใช้ได้ทั้งแบบขั้น (steps) และแบบค่าตรง (0.0 - 1.0) =====
const STORAGE_KEY_VOLUME = 'tri_monster_volume_v1';
const VOLUME_STEPS = [0, 0.25, 0.5, 0.75, 1];
const VOLUME_LABELS = ['ปิด', 'เบา', 'ปานกลาง', 'ค่อนข้างดัง', 'ดังสุด'];
const AUDIO_CHANNELS = ['bgm', 'sfx', 'ambient'];
const AUDIO_CHANNEL_NAMES = {
  bgm: 'เพลงพื้นหลัง (BGM)',
  sfx: 'เอฟเฟกต์เสียง (SFX)',
  ambient: 'เสียงบรรยากาศ (Ambient)'
};

var audioSettings = {
  bgm: 0.4,
  sfx: 0.55,
  ambient: 0.35
};

function clampVolume(v) {
  var num = Number(v);
  if (isNaN(num)) return 0;
  return Math.max(0, Math.min(1, num));
}

function loadAudioSettings() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY_VOLUME);
    if (!raw) return;
    var o = JSON.parse(raw);
    if (typeof o.bgm === 'number') audioSettings.bgm = clampVolume(o.bgm);
    if (typeof o.sfx === 'number') audioSettings.sfx = clampVolume(o.sfx);
    if (typeof o.ambient === 'number') audioSettings.ambient = clampVolume(o.ambient);
  } catch (e) {}
}

function saveAudioSettings() {
  try {
    localStorage.setItem(STORAGE_KEY_VOLUME, JSON.stringify(audioSettings));
  } catch (e) {}
}

function volumeLabel(v) {
  var val = clampVolume(v);
  var best = 0, bestDiff = 99;
  for (var i = 0; i < VOLUME_STEPS.length; i++) {
    var d = Math.abs(VOLUME_STEPS[i] - val);
    if (d < bestDiff) { bestDiff = d; best = i; }
  }
  return VOLUME_LABELS[best] + ' ' + Math.round(val * 100) + '%';
}

function nearestStepIndex(v) {
  var val = clampVolume(v);
  var idx = 0, bestDiff = 99;
  for (var i = 0; i < VOLUME_STEPS.length; i++) {
    var d = Math.abs(VOLUME_STEPS[i] - val);
    if (d < bestDiff) { bestDiff = d; idx = i; }
  }
  return idx;
}

function nextVolume(v) {
  var idx = nearestStepIndex(v);
  return VOLUME_STEPS[(idx + 1) % VOLUME_STEPS.length];
}

function stepChannelVolume(channel, deltaStep) {
  if (AUDIO_CHANNELS.indexOf(channel) === -1) return audioSettings;
  var dir = (deltaStep == null || deltaStep === 0) ? 1 : (deltaStep > 0 ? 1 : -1);
  var cur = clampVolume(audioSettings[channel]);
  var pct = Math.round(cur * 100);
  pct = Math.max(0, Math.min(100, pct + dir));
  return setAudioChannelVolume(channel, pct / 100);
}

function setAudioChannelVolume(channel, value) {
  if (AUDIO_CHANNELS.indexOf(channel) === -1) return audioSettings;
  audioSettings[channel] = clampVolume(value);
  applyAudioSettings();
  saveAudioSettings();
  return audioSettings;
}

function setAllAudioVolume(value) {
  var v = clampVolume(value);
  audioSettings.bgm = v;
  audioSettings.sfx = v;
  audioSettings.ambient = v;
  applyAudioSettings();
  saveAudioSettings();
  return audioSettings;
}

function forceElementVolume(el, vol) {
  if (!el) return;
  var v = clampVolume(vol);
  try { el.volume = v; } catch (e) {}
  try {
    setTimeout(function() { try { el.volume = v; } catch (e2) {} }, 0);
    setTimeout(function() { try { el.volume = v; } catch (e3) {} }, 40);
    setTimeout(function() { try { el.volume = v; } catch (e4) {} }, 120);
  } catch (e) {}
}

function applyAudioSettings() {
  try {
    if (bgm) {
      bgm.dataset.channel = 'bgm';
      var bv = clampVolume(audioSettings.bgm);
      forceElementVolume(bgm, bv);
      if (bv <= 0.001) {
        try { bgm.pause(); } catch (e) {}
      } else {
        try {
          if (typeof bgmStarted !== 'undefined' && bgmStarted && bgm.paused) {
            var p = bgm.play();
            if (p && p.catch) p.catch(function() {});
          }
        } catch (e) {}
      }
    }
  } catch (e) {}

  Object.keys(sounds).forEach(function(k) {
    var item = sounds[k];
    if (!item) return;
    if (Array.isArray(item)) {
      item.forEach(function(s) {
        try {
          if (!s.dataset.channel) s.dataset.channel = 'sfx';
          forceElementVolume(s, resolveChannelVolume(s));
        } catch (e) {}
      });
      return;
    }
    try {
      if (k === 'ocean' || k === 'forest' || k === 'mountainAmb' || k === 'mountainwindAmb' || k === 'city' || k === 'iceCaveAmb') {
        item.dataset.channel = 'ambient';
      } else if (!item.dataset.channel) {
        item.dataset.channel = 'sfx';
      }
      var vol = resolveChannelVolume(item);
      forceElementVolume(item, vol);
      if ((k === 'ocean' || k === 'forest' || k === 'mountainAmb' || k === 'mountainwindAmb' || k === 'city' || k === 'iceCaveAmb') && vol <= 0.001) {
        try { item.pause(); } catch (e) {}
      }
    } catch (e) {}
  });
}

function buildSoundMenuOptions() {
  var opts = AUDIO_CHANNELS.map(function(ch) {
    var labelName = AUDIO_CHANNEL_NAMES[ch] || ch;
    var lbl = volumeLabel(audioSettings[ch]);
    return {
      id: ch,
      label: labelName + ': ' + lbl,
      speak: labelName + ' ' + lbl
    };
  });
  var shortOn = (typeof playerData !== 'undefined' && playerData && playerData.shortMenuSpeak);
  opts.push({
    id: 'short_speak',
    label: 'อ่านเมนูแบบสั้น: ' + (shortOn ? 'เปิด' : 'ปิด'),
    speak: 'อ่านเมนูแบบสั้น ' + (shortOn ? 'เปิดอยู่' : 'ปิดอยู่') + '. กด Enter เพื่อสลับ'
  });
  return opts;
}

function renderSoundSettings(isOpen, noticeText) {
  menuOptions = buildSoundMenuOptions();
  if (menuCursor < 0 || menuCursor >= menuOptions.length) menuCursor = 0;

  var t = '=== ตั้งค่าเสียง ===\n';
  if (noticeText) t += '[' + noticeText + ']\n';
  t += '\n';

  menuOptions.forEach(function(opt, i) {
    var mark = (i === menuCursor) ? '▶ ' : '  ';
    t += mark + opt.label + '\n\n';
  });
  t += '↑↓ เลือกช่องเสียง · +/− หรือ Enter ปรับระดับ · Esc ปิด';

  announce(t, false);
  var cur = menuOptions[menuCursor];
  if (cur) {
    var prefix = noticeText ? noticeText : (isOpen ? 'ตั้งค่าเสียง' : '');
    if (typeof speakMenuItem === 'function') {
      speakMenuItem(menuCursor, menuOptions.length, cur.speak || cur.label, prefix);
    } else {
      var line = (menuCursor + 1) + ' จาก ' + menuOptions.length + '. ' + cur.speak;
      speakOnly((prefix ? prefix + '. ' : '') + line);
    }
  }
  if (typeof syncA11yList === 'function') syncA11yList('ตั้งค่าเสียง', !!isOpen);
}

function openSoundSettings() {
  mode = 'settings';
  menuTitle = 'ตั้งค่าเสียง';
  menuCursor = 0;
  playSfx('menu');
  renderSoundSettings(true);
  if (typeof enterListNavigation === 'function') enterListNavigation('ตั้งค่าเสียง');
}

function adjustSelectedSound(deltaStep) {
  if (mode !== 'settings') return;
  var opts = buildSoundMenuOptions();
  var cur = opts[menuCursor];
  if (!cur) return;
  if (cur.id === 'short_speak') {
    if (typeof playerData === 'undefined' || !playerData) return;
    playerData.shortMenuSpeak = !playerData.shortMenuSpeak;
    if (typeof saveGame === 'function') saveGame();
    playSfx('confirm');
    renderSoundSettings(false, 'อ่านเมนูแบบสั้น ' + (playerData.shortMenuSpeak ? 'เปิด' : 'ปิด'));
    return;
  }
  stepChannelVolume(cur.id, deltaStep);
  playSfx('confirm');
  var updatedLabel = volumeLabel(audioSettings[cur.id]);
  var msg = (AUDIO_CHANNEL_NAMES[cur.id] || cur.id) + ' เป็น ' + updatedLabel;
  renderSoundSettings(false, msg);
}

loadAudioSettings();
applyAudioSettings();

function playSfx(key) {
  const s = sounds[key];
  if (!s || Array.isArray(s)) return;
  safePlayAudio(s, true);
}

function playStepSound(type = 'dirt') {
  const list = sounds[type];
  if (!list || !list.length) return;
  const sound = list[Math.floor(Math.random() * list.length)];
  safePlayAudio(sound, true);
}
function playWallSound() { playSfx('wall'); }
function playEdgeSound() { playSfx('edge'); }

function updateAmbientSound(zone) {
  // เลือก ambient ตามโซน (เล่นทีละตัว — หยุดตัวอื่น)
  var target = null;
  if (zone.includes("เมืองหลวง")) {
    target = 'city';
  } else if (zone.includes("มหาสมุทร")) {
    target = 'ocean';
  } else if (zone.includes("ถ้ำน้ำแข็ง")) {
    target = 'iceCaveAmb';
  } else if (zone.includes("ทุ่งหญ้า") || zone.includes("ป่าลึก") || zone.includes("ป่าชายแดน")) {
    target = 'forest';
  } else if (
    zone.includes("ภูเขาหิน") ||
    zone.includes("ยอดเขาหิมะ") ||
    zone.includes("ทะเลทราย") ||
    zone.includes("ซากอารยธรรม")
  ) {
    // โซนภูเขา / ลมภูเขา → mountainwind ambient
    target = 'mountainwindAmb';
  }

  var ambOn = true;
  try {
    if (typeof audioSettings !== 'undefined' && clampVolume(audioSettings.ambient) <= 0.001) ambOn = false;
  } catch (e) {}

  var ambientKeys = ['ocean', 'forest', 'mountainAmb', 'mountainwindAmb', 'city', 'iceCaveAmb'];
  ambientKeys.forEach(function(key) {
    var el = sounds[key];
    if (!el) return;
    if (ambOn && key === target) {
      if (el.paused) safePlayAudio(el, true);
    } else {
      if (!el.paused) {
        try { el.pause(); } catch (e) {}
      }
    }
  });
}

function getZoneName(row, col) {
  if (row >= 40 && row <= 60 && col >= 40 && col <= 60)
    return "เมืองหลวง (เขตปลอดภัยและชุมชน)";
  // โซนใหม่ขอบแผนที่ 120x120
  if (row <= 12 && col >= 85)
    return "ถ้ำน้ำแข็ง (ดินแดนเย็นยะเยือก)";
  if (row >= 100 && col >= 85)
    return "ทะเลทรายทอง (ผืนทรายและซากโบราณ)";
  if (row >= 100 && col <= 20)
    return "ซากอารยธรรม (โบราณสถานลึกลับ)";
  if (row <= 15 && col <= 20)
    return "ยอดเขาหิมะ (ยอดสูงสุดทางเหนือ)";
  if (row < 40 && col >= 30 && col <= 70)
    return "ภูเขาหิน (ดินแดนหินและลาวา)";
  if (row >= 60 && row < 100 && col >= 30 && col <= 70)
    return "ป่าลึก (ดินแดนลึกลับและสัตว์ป่า)";
  if (col < 30)
    return "มหาสมุทร (คลื่นลมแรงและเกาะแก่ง)";
  if (col > 70 && col < 100)
    return "ป่าชายแดน (แนวเขตธรรมชาติอันไกลโพ้น)";
  if (col >= 100)
    return "ป่าชายแดน (แนวเขตธรรมชาติอันไกลโพ้น)";
  if (row >= 100)
    return "ทุ่งหญ้า (พื้นที่รกร้างและทางผ่าน)";
  return "ทุ่งหญ้า (พื้นที่รกร้างและทางผ่าน)";
}

function isCityGate(row, col) {
  const onWallLine = (row === 39 || row === 61 || col === 39 || col === 61);
  const inGateRange = (col >= 48 && col <= 52) || (row >= 48 && row <= 52);
  return onWallLine && inGateRange;
}

function isWall(row, col) {
  const isCityWallRow = (row === 39 || row === 61) && (col >= 40 && col <= 60);
  const isCityWallCol = (col === 39 || col === 61) && (row >= 40 && row <= 60);
  if ((isCityWallRow || isCityWallCol) && !isCityGate(row, col))
    return "กำแพงเมืองหลวงโบราณหนาแน่น";
  if (row === 38 && (col < 35 || col > 65))
    return "แนวเทือกเขาหินสูงชัน";
  if (row === 62 && (col < 40 || col > 60))
    return "แนวต้นไม้หนาทึบและหนาม";
  return null;
}

// ร้านค้าที่วางบนพื้นเมือง (พิกัด row,col)
const CITY_SHOPS = {
  "48,50": { id: "ball_shop",   name: "ร้านลูกบอล",       desc: "ขาย Pokeball / Great Ball / Ultra Ball" },
  "50,48": { id: "food_shop",   name: "ร้านอาหารสัตว์",   desc: "ขายอาหารธาตุต่างๆ" },
  "52,50": { id: "evo_shop",    name: "ร้านหินวิวัฒนาการ", desc: "ขายหินวิวัฒนาการ" },
  "50,52": { id: "info_center", name: "ศูนย์ข้อมูล",      desc: "ดูคำแนะนำและสถานะรวม" },
  "50,50": { id: "arena",       name: "ลานประลอง", desc: "ต่อสู้กับนักรบอื่นเพื่อรับรางวัล" },
  "48,48": { id: "trade_center", name: "ศูนย์แลกเปลี่ยน", desc: "เทรดมอน ขายราคาพิเศษ หรือแลกมอนสุ่ม" }
};

function getShopAt(row, col) {
  return CITY_SHOPS[row + "," + col] || null;
}

function announce(text, speakAll) {
  const disp = document.getElementById('display');
  if (disp) disp.innerText = text;
  if (speakAll === false) return;
  speakOnly(text);
}

var _speakTimer = null;
var _lastSpeak = '';
var _speakSeq = 0;

/** ทำความสะอาดข้อความก่อนอ่านจอ */
function cleanSpeakText(line) {
  return String(line || '')
    .replace(/^\s*▶\s*/g, '')
    .replace(/\n+/g, '. ')
    .replace(/[|｜]/g, '. ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\.{2,}/g, '.')
    .replace(/\s+([.])/g, '$1')
    .trim();
}

/**
 * อ่านรายการเมนูแบบมาตรฐาน
 * รูปแบบ: "[คำนำ]. รายการ X จาก Y. ข้อความ"
 */
function speakMenuItem(index, total, itemText, prefix) {
  var pos = (typeof index === 'number' ? index : 0) + 1;
  var n = total || 1;
  var body = cleanSpeakText(itemText);
  var short = (typeof playerData !== 'undefined' && playerData && playerData.shortMenuSpeak);
  var parts = [];
  // ตอนเปิดเมนู (มี prefix) อ่านสั้น: ชื่อเมนู + รายการแรก
  if (prefix) parts.push(cleanSpeakText(prefix));
  if (!short) parts.push('รายการ ' + pos + ' จาก ' + n);
  if (body) parts.push(body);
  speakOnly(parts.join('. '));
}


/** ประกาศสถานะสั้นสำหรับ accessibility (ไม่รบกวนจอหลักมาก) */
function announceStatus(line) {
  if (typeof speakOnly === 'function') speakOnly(line);
}

/** บอกจำนวนรายการเมนูแบบสั้น */
function speakListSummary(title, count) {
  if (typeof speakOnly === 'function') {
    speakOnly((title || 'เมนู') + '. มี ' + count + ' รายการ');
  }
}

function speakOnly(line) {
  if (window._a11yQuiet) return;
  const sr = document.getElementById('srAnnouncer');
  if (!sr) return;
  var t = cleanSpeakText(line);
  if (!t) return;
  // ถ้าข้อความเดิมกำลังรออยู่ ให้ข้าม — แต่ข้อความใหม่ต้องอ่านได้ทันที
  if (t === _lastSpeak && _speakTimer) return;
  _lastSpeak = t;
  if (_speakTimer) clearTimeout(_speakTimer);
  // เคลียร์ก่อน แล้วใส่ใหม่ — บังคับ NVDA/TalkBack อ่านซ้ำเมื่อเลื่อนรายการ
  sr.textContent = '';
  var seq = ++_speakSeq;
  _speakTimer = setTimeout(function() {
    if (seq !== _speakSeq) return;
    // เทคนิค: ใส่ zero-width space สลับเพื่อให้ live region ยิงทุกครั้ง
    sr.textContent = (seq % 2 ? t : (t + '\u200b'));
    _speakTimer = null;
  }, 40);
}

