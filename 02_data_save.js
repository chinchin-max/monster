// ============================================================
// 2. ข้อมูลเกม
// ============================================================
const STORAGE_KEY_PLAYER = 'tri_monster_player_v4';
const STORAGE_KEY_PETS   = 'tri_monster_pets_v4';

// ข้อมูลร้าน/มอน/โซน/วิวัฒนาการ ย้ายไป 00_monsters.js

// ===== เลเวลผู้เล่น + ปลดล็อก =====
// XP ที่ต้องการเพื่อขึ้นเลเวลถัดไป
function playerXpToNext(level) {
  var lv = Math.max(1, level || 1);
  // ช่วงต้นพอไหว ช่วงหลังช้าลงชัด
  // Lv1→2 ~108, Lv5→6 ~255, Lv10→11 ~610, Lv15→16 ~1185
  return 60 + lv * 45 + Math.floor(lv * lv * 3);
}

const PLAYER_UNLOCKS = [
  { level: 2, id: 'catch_bonus', title: 'มือจับมั่น', desc: 'อัตราจับมอน +8%' },
  { level: 3, id: 'heal_boost', title: 'ยาฟื้นแรง', desc: 'ใช้ยาในแบทเทิลฟื้น 50% HP (จาก 40%)' },
  { level: 4, id: 'starter_kit', title: 'ชุดเริ่มต้นเสริม', desc: 'ได้รับ Pokeball +2 เมื่อปลดล็อก' },
  { level: 5, id: 'pet_xp_bonus', title: 'โค้ชมอน', desc: 'มอนได้ XP เพิ่ม 25% หลังชนะ' },
  { level: 6, id: 'safe_flee', title: 'ทางหนีทีไล่', desc: 'หนีจากการต่อสู้สำเร็จเสมอ' },
  { level: 7, id: 'rare_bonus', title: 'สายตานักล่า', desc: 'โอกาสเจอมอนหายาก +5%' },
  { level: 8, id: 'shop_discount', title: 'ลูกค้าวีไอพี', desc: 'ส่วนลดร้านค้า 10%' },
  { level: 9, id: 'guard_master', title: 'ผู้พิทักษ์', desc: 'ป้องกันลดดาเมจเหลือ 30% (จาก 45%)' },
  { level: 10, id: 'money_bonus', title: 'นักสะสมเหรียญ', desc: 'เงินรางวัลหลังชนะ +15%' },
  { level: 11, id: 'arena_luck', title: 'โชคลานประลอง', desc: 'โอกาสได้ของรางวัลจากลานเพิ่ม' },
  { level: 12, id: 'stone_bonus', title: 'นักวิวัฒนาการ', desc: 'ซื้อหินวิวัฒนาการลดเพิ่ม 10%' },
  { level: 14, id: 'battle_heal', title: 'ฟื้นแรงหลังชนะ', desc: 'ชนะแล้วมอนที่สู้ฟื้น 20% HP' },
  { level: 15, id: 'master', title: 'ปรมาจารย์ Monster Quest', desc: 'อัตราจับ +7% และ XP ผู้เล่น +10%' },
  { level: 18, id: 'legend_hunter', title: 'นักล่าในตำนาน', desc: 'โอกาสเจอมอนหายากเพิ่มอีก +4%' },
  { level: 20, id: 'grandmaster', title: 'ราชันย์ Monster Quest', desc: 'เงินรางวัล +10% เพิ่ม และจับมั่นคงขึ้น' }
];

function hasUnlock(id) {
  if (!playerData) return false;
  var lv = playerData.playerLevel || 1;
  for (var i = 0; i < PLAYER_UNLOCKS.length; i++) {
    if (PLAYER_UNLOCKS[i].id === id && lv >= PLAYER_UNLOCKS[i].level) return true;
  }
  return false;
}

function getUnlocksForLevel(level) {
  return PLAYER_UNLOCKS.filter(function(u) { return u.level === level; });
}

function getAllUnlocked() {
  var lv = (playerData && playerData.playerLevel) || 1;
  return PLAYER_UNLOCKS.filter(function(u) { return lv >= u.level; });
}

function getNextUnlock() {
  var lv = (playerData && playerData.playerLevel) || 1;
  for (var i = 0; i < PLAYER_UNLOCKS.length; i++) {
    if (PLAYER_UNLOCKS[i].level > lv) return PLAYER_UNLOCKS[i];
  }
  return null;
}

/** ให้ XP ผู้เล่น — คืนข้อความถ้าเลเวลขึ้น */
function gainPlayerXp(amount, silent) {
  if (!playerData || !amount || amount <= 0) return '';
  if (hasUnlock('master')) amount = Math.floor(amount * 1.10);
  if (typeof playerData.playerLevel !== 'number') playerData.playerLevel = 1;
  if (typeof playerData.playerXp !== 'number') playerData.playerXp = 0;

  playerData.playerXp += amount;
  var leveled = [];
  var guard = 0;
  while (guard < 20) {
    guard++;
    var need = playerXpToNext(playerData.playerLevel);
    if (playerData.playerXp < need) break;
    if (playerData.playerLevel >= 30) {
      playerData.playerXp = need; // แคปลว.30
      break;
    }
    playerData.playerXp -= need;
    playerData.playerLevel += 1;
    leveled.push(playerData.playerLevel);
  }
  if (typeof saveGame === 'function') saveGame();
  if (typeof updateStatusBar === 'function') updateStatusBar();

  if (!leveled.length) {
    return silent ? '' : (' (XP ผู้เล่น +' + amount + ')');
  }

  var msgs = [];
  leveled.forEach(function(lv) {
    var parts = ['เลเวลผู้เล่นขึ้นเป็น ' + lv];
    var unlocks = getUnlocksForLevel(lv);
    unlocks.forEach(function(u) {
      parts.push('ปลดล็อก: ' + u.title + ' — ' + u.desc);
      if (u.id === 'starter_kit' && playerData.inventory) {
        playerData.inventory.pokeball = (playerData.inventory.pokeball || 0) + 2;
        parts.push('ได้รับ Pokeball 2 ลูก');
      }
      if (u.id === 'grandmaster' && playerData.inventory) {
        playerData.inventory.greatball = (playerData.inventory.greatball || 0) + 2;
        playerData.inventory.evo_stone = (playerData.inventory.evo_stone || 0) + 1;
        parts.push('ได้รับ Great Ball 2 และหิน 1');
      }
    });
    msgs.push(parts.join('. '));
  });
  var full = msgs.join(' ');
  // เสียงเลเวลอัพ — เล่นเสมอเมื่อขึ้นเลเวล (แม้ silent จะไม่อ่านข้อความ)
  if (typeof playSfx === 'function') playSfx('levelup');
  if (!silent) {
    if (typeof speakOnly === 'function') speakOnly(full);
  }
  return ' ' + full;
}

function getPlayerLevelText() {
  var lv = (playerData && playerData.playerLevel) || 1;
  var xp = (playerData && playerData.playerXp) || 0;
  var need = playerXpToNext(lv);
  var next = getNextUnlock();
  var t = 'เลเวลผู้เล่น ' + lv + ' (XP ' + xp + '/' + need + ')';
  if (next) t += ' · ปลดล็อกถัดไป Lv.' + next.level + ': ' + next.title;
  else t += ' · ปลดล็อกครบแล้ว';
  return t;
}

function getUnlockedSummary() {
  var list = getAllUnlocked();
  if (!list.length) return 'ยังไม่มีปลดล็อก (เลเวล 2 ขึ้นไป)';
  return list.map(function(u) {
    return 'Lv.' + u.level + ' ' + u.title + ': ' + u.desc;
  }).join('\n');
}

// ===== เควสรายวัน =====
function todayKey() {
  var d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

var DAILY_POOL = [
  { id: 'catch_any', type: 'catch', target: 2, label: 'จับมอนป่า 2 ตัว', reward: { pokeball: 2, money: 30, xp: 18 } },
  { id: 'catch_grass', type: 'catch_zone', zone: 'ทุ่งหญ้า', target: 2, label: 'จับมอนโซนทุ่งหญ้า 2 ตัว', reward: { food_grass: 2, money: 25, xp: 20 } },
  { id: 'catch_forest', type: 'catch_zone', zone: 'ป่าลึก', target: 1, label: 'จับมอนโซนป่าลึก 1 ตัว', reward: { greatball: 1, money: 35, xp: 22 } },
  { id: 'catch_ocean', type: 'catch_zone', zone: 'มหาสมุทร', target: 1, label: 'จับมอนโซนมหาสมุทร 1 ตัว', reward: { food_water: 2, money: 35, xp: 22 } },
  { id: 'catch_mountain', type: 'catch_zone', zone: 'ภูเขาหิน', target: 1, label: 'จับมอนโซนภูเขาหิน 1 ตัว', reward: { food_rock: 2, money: 35, xp: 22 } },
  { id: 'arena_1', type: 'arena', target: 1, label: 'ชนะลานประลอง 1 ครั้ง', reward: { money: 60, pokeball: 1, xp: 20 } },
  { id: 'arena_2', type: 'arena', target: 2, label: 'ชนะลานประลอง 2 ครั้ง', reward: { money: 100, greatball: 1, xp: 28 } },
  { id: 'walk_40', type: 'walk', target: 40, label: 'เดินให้ครบ 40 ก้าว', reward: { pokeball: 2, money: 20, xp: 14 } },
  { id: 'walk_80', type: 'walk', target: 80, label: 'เดินให้ครบ 80 ก้าว', reward: { food_fire: 2, money: 40, xp: 20 } },
  { id: 'win_3', type: 'win', target: 3, label: 'ชนะการต่อสู้ 3 ครั้ง', reward: { money: 80, pokeball: 1, xp: 24 } },
  { id: 'rare_1', type: 'rare', target: 1, label: 'จับหรือพบมอนหายาก 1 ครั้ง', reward: { greatball: 2, money: 50, xp: 30 } }
];

function shufflePick(arr, n) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a.slice(0, n);
}

function ensureDailyQuests() {
  if (!playerData) return;
  var key = todayKey();
  if (playerData.daily && playerData.daily.date === key && Array.isArray(playerData.daily.quests) && playerData.daily.quests.length) {
    return;
  }
  // สตรีค: ถ้าวันก่อนเคลียร์ครบอย่างน้อย 1 เควส → ต่อเนื่อง
  var prev = playerData.daily;
  var streak = playerData.dailyStreak || 0;
  if (prev && prev.date && prev.date !== key) {
    var anyClaimed = false;
    if (Array.isArray(prev.quests)) {
      prev.quests.forEach(function(q) { if (q.claimed) anyClaimed = true; });
    }
    // เช็คว่า prev.date เป็นวันก่อนหน้าโดยประมาณ (ยอมรับต่อเนื่องถ้ามี claimed)
    if (anyClaimed) streak = streak + 1;
    else streak = 0;
  }
  playerData.dailyStreak = streak;
  var picks = shufflePick(DAILY_POOL, 3);
  // โบนัสสตรีค: รางวัลเงิน/XP เพิ่มตามสตรีค (สูงสุด +50%)
  var streakMult = 1 + Math.min(0.5, (streak || 0) * 0.05);
  playerData.daily = {
    date: key,
    quests: picks.map(function(q) {
      var reward = {};
      var src = q.reward || {};
      Object.keys(src).forEach(function(k) {
        if (k === 'xp' || k === 'money') reward[k] = Math.floor(src[k] * streakMult);
        else reward[k] = src[k];
      });
      return {
        id: q.id,
        type: q.type,
        zone: q.zone || '',
        target: q.target,
        label: q.label,
        progress: 0,
        done: false,
        claimed: false,
        reward: reward
      };
    })
  };
  playerData.walkStepsToday = 0;
  ensureWeeklyChallenge();
  if (typeof saveGame === 'function') saveGame();
}

function getDailyStatusText() {
  ensureDailyQuests();
  var d = playerData.daily;
  if (!d || !d.quests) return 'ยังไม่มีเควสรายวัน';
  var streak = playerData.dailyStreak || 0;
  var lines = ['เควสรายวัน (' + d.date + ')'];
  if (streak > 0) lines.push('สตรีคเล่นต่อเนื่อง: ' + streak + ' วัน (รางวัลเงิน/XP โบนัส)');
  d.quests.forEach(function(q, i) {
    var st = q.claimed ? 'รับรางวัลแล้ว' : (q.done ? 'สำเร็จ! กดรับรางวัล' : ('ความคืบหน้า ' + q.progress + '/' + q.target));
    var rw = q.reward || {};
    var rwParts = [];
    if (rw.money) rwParts.push(rw.money + 'G');
    if (rw.pokeball) rwParts.push('บอล×' + rw.pokeball);
    if (rw.greatball) rwParts.push('เกรท×' + rw.greatball);
    if (rw.xp) rwParts.push('XP+' + rw.xp);
    if (rw.food_fire) rwParts.push('อาหารไฟ×' + rw.food_fire);
    if (rw.food_water) rwParts.push('อาหารน้ำ×' + rw.food_water);
    if (rw.food_grass) rwParts.push('อาหารพืช×' + rw.food_grass);
    if (rw.food_rock) rwParts.push('อาหารหิน×' + rw.food_rock);
    var rwText = rwParts.length ? (' [' + rwParts.join(' ') + ']') : '';
    lines.push((i + 1) + '. ' + q.label + ' — ' + st + rwText);
  });
  if (typeof getWeeklyStatusText === 'function') {
    lines.push('');
    lines.push(getWeeklyStatusText());
  }
  return lines.join('\n');
}

function progressDaily(type, meta) {
  ensureDailyQuests();
  if (!playerData.daily || !playerData.daily.quests) return;
  meta = meta || {};
  var changed = false;
  var justDone = [];
  playerData.daily.quests.forEach(function(q) {
    if (q.done || q.claimed) return;
    var ok = false;
    if (type === 'catch' && q.type === 'catch') ok = true;
    if (type === 'catch' && q.type === 'catch_zone' && meta.zone && String(meta.zone).indexOf(q.zone) >= 0) ok = true;
    if (type === 'arena' && q.type === 'arena') ok = true;
    if (type === 'walk' && q.type === 'walk') ok = true;
    if (type === 'win' && q.type === 'win') ok = true;
    if (type === 'rare' && q.type === 'rare') ok = true;
    if (!ok) return;
    q.progress = Math.min(q.target, (q.progress || 0) + (meta.amount || 1));
    if (q.progress >= q.target) {
      q.done = true;
      justDone.push(q.label);
    }
    changed = true;
  });
  // ความท้าทายรายสัปดาห์
  if (typeof progressWeekly === 'function') progressWeekly(type, meta);
  if (changed && typeof saveGame === 'function') saveGame();
  if (justDone.length && typeof speakOnly === 'function' && !meta.silent) {
    speakOnly('เควสรายวันสำเร็จ: ' + justDone.join(', ') + '. ไปศูนย์ข้อมูลเพื่อรับรางวัล');
  }
}

function claimDailyQuest(index) {
  ensureDailyQuests();
  var q = playerData.daily.quests[index];
  if (!q) return 'ไม่พบเควส';
  if (!q.done) return 'ยังทำไม่ครบ: ' + q.progress + '/' + q.target;
  if (q.claimed) return 'รับรางวัลไปแล้ว';
  q.claimed = true;
  var r = q.reward || {};
  var parts = ['รับรางวัลเควสรายวัน: ' + q.label];
  if (r.money) { playerData.money = (playerData.money || 0) + r.money; parts.push('+' + r.money + ' G'); }
  if (r.pokeball) { playerData.inventory.pokeball = (playerData.inventory.pokeball || 0) + r.pokeball; parts.push('Pokeball +' + r.pokeball); }
  if (r.greatball) { playerData.inventory.greatball = (playerData.inventory.greatball || 0) + r.greatball; parts.push('Great Ball +' + r.greatball); }
  if (r.food_fire) { playerData.inventory.food_fire = (playerData.inventory.food_fire || 0) + r.food_fire; parts.push('อาหารไฟ +' + r.food_fire); }
  if (r.food_water) { playerData.inventory.food_water = (playerData.inventory.food_water || 0) + r.food_water; parts.push('อาหารน้ำ +' + r.food_water); }
  if (r.food_grass) { playerData.inventory.food_grass = (playerData.inventory.food_grass || 0) + r.food_grass; parts.push('อาหารพืช +' + r.food_grass); }
  if (r.food_rock) { playerData.inventory.food_rock = (playerData.inventory.food_rock || 0) + r.food_rock; parts.push('อาหารหิน +' + r.food_rock); }
  if (r.xp && typeof gainPlayerXp === 'function') {
    var xt = gainPlayerXp(r.xp, true);
    parts.push('XP +' + r.xp + (xt ? xt : ''));
  }
  if (typeof saveGame === 'function') saveGame();
  if (typeof updateStatusBar === 'function') updateStatusBar();
  if (typeof playSfx === 'function') playSfx('confirm');
  return parts.join('. ');
}

// ===== รางวัลสมุดมอน =====
var DEX_MILESTONES = [
  { n: 10, id: 'dex10', title: 'นักสะสมมือใหม่', reward: { pokeball: 3, xp: 20 } },
  { n: 25, id: 'dex25', title: 'นักสำรวจ', reward: { greatball: 2, money: 100, xp: 30 } },
  { n: 40, id: 'dex40', title: 'นักสะสมอาวุโส', reward: { evo_stone: 1, money: 200, xp: 45 } },
  { n: 9999, id: 'dex_all', title: 'จอมสะสมครบทุกชนิด', reward: { evo_stone: 2, ultraball: 2, money: 500, xp: 80 }, all: true }
];

function checkDexMilestones(silent) {
  if (!playerData) return null;
  if (!playerData.dexRewardsClaimed) playerData.dexRewardsClaimed = {};
  var caughtN = countDex('caught');
  var total = ALL_MONSTER_NAMES.length;
  var msgs = [];
  DEX_MILESTONES.forEach(function(m) {
    if (playerData.dexRewardsClaimed[m.id]) return;
    var ok = m.all ? (caughtN >= total) : (caughtN >= m.n);
    if (!ok) return;
    playerData.dexRewardsClaimed[m.id] = true;
    if (!playerData.titles) playerData.titles = [];
    if (playerData.titles.indexOf(m.title) < 0) playerData.titles.push(m.title);
    var r = m.reward || {};
    var parts = ['ปลดรางวัลสมุดมอน: ' + m.title];
    if (r.money) { playerData.money = (playerData.money || 0) + r.money; parts.push('+' + r.money + ' G'); }
    if (r.pokeball) { playerData.inventory.pokeball = (playerData.inventory.pokeball || 0) + r.pokeball; parts.push('Pokeball +' + r.pokeball); }
    if (r.greatball) { playerData.inventory.greatball = (playerData.inventory.greatball || 0) + r.greatball; parts.push('Great Ball +' + r.greatball); }
    if (r.ultraball) { playerData.inventory.ultraball = (playerData.inventory.ultraball || 0) + r.ultraball; parts.push('Ultra Ball +' + r.ultraball); }
    if (r.evo_stone) { playerData.inventory.evo_stone = (playerData.inventory.evo_stone || 0) + r.evo_stone; parts.push('หิน +' + r.evo_stone); }
    if (r.xp && typeof gainPlayerXp === 'function') {
      var xt = gainPlayerXp(r.xp, true);
      parts.push('XP +' + r.xp + (xt || ''));
    }
    msgs.push(parts.join('. '));
  });
  if (msgs.length) {
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateStatusBar === 'function') updateStatusBar();
    if (!silent) {
      if (typeof playSfx === 'function') playSfx('win');
      if (typeof speakOnly === 'function') speakOnly(msgs.join(' '));
    }
    return msgs.join('\n');
  }
  return null;
}

function getDexRewardStatusText() {
  var caughtN = countDex('caught');
  var total = ALL_MONSTER_NAMES.length;
  var lines = ['สมุดมอน: จับแล้ว ' + caughtN + '/' + total];
  DEX_MILESTONES.forEach(function(m) {
    var need = m.all ? total : m.n;
    var got = playerData.dexRewardsClaimed && playerData.dexRewardsClaimed[m.id];
    lines.push((m.all ? 'ครบทุกชนิด' : ('ครบ ' + m.n + ' ชนิด')) + ' — ' + (got ? 'ได้รับแล้ว (' + m.title + ')' : 'ยังไม่ถึง (' + Math.min(caughtN, need) + '/' + need + ')'));
  });
  if (playerData.titles && playerData.titles.length) {
    lines.push('ฉายา: ' + playerData.titles.join(', '));
  }
  return lines.join('\n');
}

// ===== เป้าหมายฝึกมอน =====
function checkTrainingGoals(silent) {
  if (!playerData.goals) playerData.goals = { stage3: false, fiveElements: false, rareCatch: false };
  var msgs = [];
  // ขั้น 3
  if (!playerData.goals.stage3) {
    for (var i = 0; i < petInventory.length; i++) {
      if (getEvoStage(petInventory[i]) >= 2) {
        playerData.goals.stage3 = true;
        playerData.money = (playerData.money || 0) + 150;
        if (typeof gainPlayerXp === 'function') gainPlayerXp(25, true);
        if (!playerData.titles) playerData.titles = [];
        if (playerData.titles.indexOf('นักวิวัฒนาการขั้นสูง') < 0) playerData.titles.push('นักวิวัฒนาการขั้นสูง');
        msgs.push('เป้าหมาย: วิวัฒนาการขั้น 3 สำเร็จ! +150G');
        break;
      }
    }
  }
  // 5 ธาตุ
  if (!playerData.goals.fiveElements) {
    var els = {};
    petInventory.forEach(function(p) { if (p && p.element) els[p.element] = true; });
    if (Object.keys(els).length >= 5) {
      playerData.goals.fiveElements = true;
      playerData.inventory.evo_stone = (playerData.inventory.evo_stone || 0) + 1;
      if (typeof gainPlayerXp === 'function') gainPlayerXp(25, true);
      if (!playerData.titles) playerData.titles = [];
      if (playerData.titles.indexOf('จอมทีม 5 ธาตุ') < 0) playerData.titles.push('จอมทีม 5 ธาตุ');
      msgs.push('เป้าหมาย: ทีมครบ 5 ธาตุ! ได้หินวิวัฒนาการ 1');
    }
  }
  // หายาก
  if (!playerData.goals.rareCatch) {
    for (var j = 0; j < petInventory.length; j++) {
      if (petInventory[j] && petInventory[j].isRare) {
        playerData.goals.rareCatch = true;
        playerData.inventory.greatball = (playerData.inventory.greatball || 0) + 2;
        if (typeof gainPlayerXp === 'function') gainPlayerXp(20, true);
        if (!playerData.titles) playerData.titles = [];
        if (playerData.titles.indexOf('นักล่าหายาก') < 0) playerData.titles.push('นักล่าหายาก');
        msgs.push('เป้าหมาย: จับมอนหายากสำเร็จ! Great Ball +2');
        break;
      }
    }
  }
  if (msgs.length) {
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateStatusBar === 'function') updateStatusBar();
    if (!silent && typeof speakOnly === 'function') speakOnly(msgs.join(' '));
    return msgs.join('\n');
  }
  return null;
}

function getTrainingGoalsText() {
  if (!playerData.goals) playerData.goals = { stage3: false, fiveElements: false, rareCatch: false };
  var g = playerData.goals;
  return 'เป้าหมายฝึกมอน:\n' +
    '1. วิวัฒนาการมอนถึงขั้น 3 — ' + (g.stage3 ? 'สำเร็จ' : 'ยัง') + '\n' +
    '2. มีมอนครบ 5 ธาตุในทีม — ' + (g.fiveElements ? 'สำเร็จ' : 'ยัง') + '\n' +
    '3. จับมอนหายากอย่างน้อย 1 ตัว — ' + (g.rareCatch ? 'สำเร็จ' : 'ยัง');
}

// ===== เหตุการณ์สุ่มตอนเดิน (ขยาย) =====
function triggerWalkEvent() {
  var roll = Math.random();
  var inv = playerData.inventory || (playerData.inventory = {});

  // 0–0.22: หีบของฟรี
  if (roll < 0.22) {
    var money = 20 + Math.floor(Math.random() * 55);
    playerData.money = (playerData.money || 0) + money;
    var extras = [];
    var r2 = Math.random();
    if (r2 < 0.30) { inv.pokeball = (inv.pokeball || 0) + 1; extras.push('Pokeball ×1'); }
    else if (r2 < 0.45) { inv.greatball = (inv.greatball || 0) + 1; extras.push('Great Ball ×1'); }
    else if (r2 < 0.60) {
      var foods = ['food_fire','food_water','food_grass','food_rock','food_electric'];
      var fk = foods[Math.floor(Math.random() * foods.length)];
      inv[fk] = (inv[fk] || 0) + 1;
      extras.push('อาหารธาตุ ×1');
    } else if (r2 < 0.68) {
      inv.evo_stone = (inv.evo_stone || 0) + 1;
      extras.push('หินวิวัฒนาการ ×1');
    }
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateStatusBar === 'function') updateStatusBar();
    if (typeof playSfx === 'function') playSfx('buy');
    var extra = extras.length ? (' และ ' + extras.join(', ')) : '';
    return { text: 'พบหีบของเก่า! ได้ ' + money + ' G' + extra, speak: 'พบหีบของ ได้ ' + money + ' เหรียญ' + (extras.length ? ' และของรางวัล' : '') };
  }

  // 0.22–0.42: นักเดินทาง / เควสสั้น
  if (roll < 0.42) {
    var gift = Math.random();
    if (gift < 0.35) {
      var foods2 = ['food_fire','food_water','food_grass','food_rock','food_electric'];
      var fk2 = foods2[Math.floor(Math.random() * foods2.length)];
      inv[fk2] = (inv[fk2] || 0) + 1;
      if (typeof saveGame === 'function') saveGame();
      if (typeof updateStatusBar === 'function') updateStatusBar();
      if (typeof playSfx === 'function') playSfx('feed');
      return { text: 'พบนักเดินทาง! เขาแบ่งอาหารธาตุให้ 1 ชิ้น', speak: 'พบนักเดินทาง ได้อาหารธาตุ' };
    }
    if (gift < 0.55) {
      playerData.money = (playerData.money || 0) + 30;
      if (typeof saveGame === 'function') saveGame();
      if (typeof updateStatusBar === 'function') updateStatusBar();
      return { text: 'นักเดินทางขอบใจที่ทักทาย มอบ 30 G', speak: 'นักเดินทางมอบ 30 เหรียญ' };
    }
    if (gift < 0.75) {
      var zones = ['ทุ่งหญ้า','ป่าลึก','มหาสมุทร','ภูเขาหิน','ป่าชายแดน','ทะเลทรายทอง','ซากอารยธรรม'];
      var tip = 'นักเดินทางกระซิบ: ลองไปโซน' + zones[Math.floor(Math.random()*zones.length)] + ' — มีมอนน่าสนใจ';
      return { text: tip, speak: tip };
    }
    // เควสสั้นจากนักเดินทาง: เดินอีก N ก้าวแล้วได้รางวัล (เก็บใน playerData.walkQuest)
    var need = 12 + Math.floor(Math.random() * 16); // 12–27
    var rewardMoney = 40 + Math.floor(Math.random() * 40);
    playerData.walkQuest = { remain: need, rewardMoney: rewardMoney, label: 'ส่งข่าวให้นักเดินทาง' };
    if (typeof saveGame === 'function') saveGame();
    if (typeof playSfx === 'function') playSfx('chat');
    return {
      text: 'นักเดินทางขอความช่วยเหลือ: เดินสำรวจอีก ' + need + ' ก้าว แล้วจะได้รางวัล ' + rewardMoney + ' G',
      speak: 'เควสสั้น เดินอีก ' + need + ' ก้าว ได้รางวัล ' + rewardMoney + ' เหรียญ'
    };
  }

  // 0.42–0.62: ร่องรอยมอนหายาก
  if (roll < 0.62) {
    playerData.rareBoostSteps = 30;
    if (typeof saveGame === 'function') saveGame();
    if (typeof playSfx === 'function') playSfx('encounter');
    return { text: '★ สัมผัสร่องรอยมอนหายาก! 30 ก้าวถัดไป โอกาสเจอหายากสูงขึ้นชัดเจน', speak: 'ช่วงมอนหายาก 30 ก้าว โอกาสสูงขึ้น' };
  }

  // 0.62–0.80: พ่อค้าลดราคา
  if (roll < 0.80) {
    playerData.merchantDiscountSteps = 50;
    if (typeof saveGame === 'function') saveGame();
    if (typeof playSfx === 'function') playSfx('shop_open');
    return { text: 'พบพ่อค้าระหว่างทาง! 50 ก้าวถัดไป ร้านค้าลดเพิ่ม 15%', speak: 'พ่อค้าลดราคา 50 ก้าว' };
  }

  // 0.80–1.0: พักฟื้น / หินเล็ก / บัฟเกราะชั่วคราว
  var endRoll = Math.random();
  if (endRoll < 0.4) {
    var healed = 0;
    if (typeof petInventory !== 'undefined') {
      petInventory.forEach(function(pet) {
        if (!pet) return;
        var maxHp = pet.maxHp || pet.hp;
        if (pet.hp < maxHp) {
          pet.hp = Math.min(maxHp, pet.hp + Math.floor(maxHp * 0.25) + 5);
          healed++;
        }
      });
    }
    if (typeof saveGame === 'function') saveGame();
    if (typeof playSfx === 'function') playSfx('feed');
    return { text: healed ? ('พบน้ำพุธรรมชาติ! มอนฟื้นแรง ' + healed + ' ตัว') : 'พบน้ำพุธรรมชาติ แต่มอนแข็งแรงดีอยู่แล้ว', speak: healed ? 'น้ำพุ ฟื้นมอน ' + healed + ' ตัว' : 'น้ำพุ แต่มอนเต็มแรงแล้ว' };
  }
  if (endRoll < 0.7) {
    inv.pokeball = (inv.pokeball || 0) + 1;
    playerData.money = (playerData.money || 0) + 15;
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateStatusBar === 'function') updateStatusBar();
    return { text: 'เก็บของหล่นได้ Pokeball 1 ลูก และ 15 G', speak: 'เก็บของได้ โปเกบอลและเงิน' };
  }
  if (typeof gainPlayerXp === 'function') gainPlayerXp(8, true);
  if (typeof saveGame === 'function') saveGame();
  return { text: 'ได้แรงบันดาลใจจากการเดินทาง! XP ผู้เล่น +8', speak: 'ได้ประสบการณ์จากเดินทาง' };
}

/** เรียกทุกก้าว — เคลียร์เควสสั้นนักเดินทาง */
function tickWalkQuest() {
  if (!playerData || !playerData.walkQuest) return null;
  var wq = playerData.walkQuest;
  wq.remain = (wq.remain || 0) - 1;
  if (wq.remain > 0) {
    if (typeof saveGame === 'function') saveGame();
    return null;
  }
  var money = wq.rewardMoney || 50;
  playerData.money = (playerData.money || 0) + money;
  var label = wq.label || 'เควสสั้น';
  playerData.walkQuest = null;
  if (typeof saveGame === 'function') saveGame();
  if (typeof updateStatusBar === 'function') updateStatusBar();
  if (typeof playSfx === 'function') playSfx('win');
  return { text: 'สำเร็จเควสสั้น: ' + label + '! ได้ ' + money + ' G', speak: 'สำเร็จเควสสั้น ได้ ' + money + ' เหรียญ' };
}

// ===== ความท้าทายรายสัปดาห์ =====
function weekKey() {
  var d = new Date();
  // ISO week-ish: year + week number
  var onejan = new Date(d.getFullYear(), 0, 1);
  var week = Math.ceil((((d - onejan) / 86400000) + onejan.getDay() + 1) / 7);
  return d.getFullYear() + '-W' + week;
}

var WEEKLY_POOL = [
  { id: 'w_catch', type: 'catch', target: 8, label: 'จับมอน 8 ตัวในสัปดาห์นี้', reward: { money: 200, greatball: 2, xp: 40 } },
  { id: 'w_arena', type: 'arena', target: 5, label: 'ชนะลาน 5 ครั้งในสัปดาห์นี้', reward: { money: 250, evo_stone: 1, xp: 45 } },
  { id: 'w_rare', type: 'rare', target: 2, label: 'พบ/จับมอนหายาก 2 ครั้ง', reward: { money: 300, ultraball: 1, xp: 50 } },
  { id: 'w_win', type: 'win', target: 12, label: 'ชนะการต่อสู้ 12 ครั้ง', reward: { money: 220, pokeball: 3, xp: 40 } },
  { id: 'w_walk', type: 'walk', target: 200, label: 'เดิน 200 ก้าวในสัปดาห์นี้', reward: { money: 180, food_fire: 2, xp: 35 } }
];

function ensureWeeklyChallenge() {
  if (!playerData) return;
  var key = weekKey();
  if (playerData.weekly && playerData.weekly.key === key && playerData.weekly.quest) return;
  var pick = WEEKLY_POOL[Math.floor(Math.random() * WEEKLY_POOL.length)];
  playerData.weekly = {
    key: key,
    quest: {
      id: pick.id,
      type: pick.type,
      target: pick.target,
      label: pick.label,
      progress: 0,
      done: false,
      claimed: false,
      reward: pick.reward
    }
  };
  if (typeof saveGame === 'function') saveGame();
}

function progressWeekly(type, meta) {
  ensureWeeklyChallenge();
  if (!playerData.weekly || !playerData.weekly.quest) return;
  var q = playerData.weekly.quest;
  if (q.done || q.claimed) return;
  if (q.type !== type) return;
  q.progress = Math.min(q.target, (q.progress || 0) + ((meta && meta.amount) || 1));
  if (q.progress >= q.target) {
    q.done = true;
    if (typeof speakOnly === 'function' && !(meta && meta.silent)) {
      speakOnly('ความท้าทายรายสัปดาห์สำเร็จ! ไปศูนย์ข้อมูลเพื่อรับรางวัล');
    }
  }
  if (typeof saveGame === 'function') saveGame();
}

function claimWeeklyReward() {
  ensureWeeklyChallenge();
  var q = playerData.weekly && playerData.weekly.quest;
  if (!q) return 'ยังไม่มีความท้าทายรายสัปดาห์';
  if (!q.done) return 'ยังไม่สำเร็จ: ' + q.progress + '/' + q.target;
  if (q.claimed) return 'รับรางวัลรายสัปดาห์ไปแล้ว';
  q.claimed = true;
  var r = q.reward || {};
  var parts = ['รับรางวัลรายสัปดาห์: ' + q.label];
  if (r.money) { playerData.money = (playerData.money || 0) + r.money; parts.push('+' + r.money + ' G'); }
  if (r.pokeball) { playerData.inventory.pokeball = (playerData.inventory.pokeball || 0) + r.pokeball; parts.push('Pokeball +' + r.pokeball); }
  if (r.greatball) { playerData.inventory.greatball = (playerData.inventory.greatball || 0) + r.greatball; parts.push('Great Ball +' + r.greatball); }
  if (r.ultraball) { playerData.inventory.ultraball = (playerData.inventory.ultraball || 0) + r.ultraball; parts.push('Ultra Ball +' + r.ultraball); }
  if (r.evo_stone) { playerData.inventory.evo_stone = (playerData.inventory.evo_stone || 0) + r.evo_stone; parts.push('หิน +' + r.evo_stone); }
  if (r.food_fire) { playerData.inventory.food_fire = (playerData.inventory.food_fire || 0) + r.food_fire; parts.push('อาหารไฟ +' + r.food_fire); }
  if (r.xp && typeof gainPlayerXp === 'function') {
    var xt = gainPlayerXp(r.xp, true);
    parts.push('XP +' + r.xp + (xt || ''));
  }
  if (!playerData.titles) playerData.titles = [];
  var wt = 'นักท้าทายรายสัปดาห์';
  if (playerData.titles.indexOf(wt) < 0) playerData.titles.push(wt);
  if (typeof saveGame === 'function') saveGame();
  if (typeof updateStatusBar === 'function') updateStatusBar();
  if (typeof playSfx === 'function') playSfx('win');
  return parts.join('. ');
}

function getWeeklyStatusText() {
  ensureWeeklyChallenge();
  var q = playerData.weekly && playerData.weekly.quest;
  if (!q) return 'ความท้าทายรายสัปดาห์: ยังไม่มี';
  var st = q.claimed ? 'รับรางวัลแล้ว' : (q.done ? 'สำเร็จ! กดรับรางวัล' : (q.progress + '/' + q.target));
  return 'ความท้าทายรายสัปดาห์: ' + q.label + ' — ' + st;
}

/** รางวัลพิเศษตอนจับมอนหายาก */
function grantRareCatchBonus(enemy) {
  if (!enemy || !enemy.isRare || !playerData) return '';
  var inv = playerData.inventory || (playerData.inventory = {});
  var parts = [];
  var bonusMoney = 40 + Math.floor((enemy.level || 1) * 3);
  playerData.money = (playerData.money || 0) + bonusMoney;
  parts.push('โบนัสหายาก +' + bonusMoney + ' G');
  if (Math.random() < 0.45) {
    inv.greatball = (inv.greatball || 0) + 1;
    parts.push('Great Ball ×1');
  } else if (Math.random() < 0.25) {
    inv.evo_stone = (inv.evo_stone || 0) + 1;
    parts.push('หิน ×1');
  }
  if (!playerData.titles) playerData.titles = [];
  var rareTitles = ['นักล่าเงา', 'จอมล่าหายาก', 'ผู้พบตำนาน'];
  var t = rareTitles[Math.min(2, Math.floor((playerData.catchCount || 0) / 15))];
  if (playerData.titles.indexOf(t) < 0) {
    playerData.titles.push(t);
    parts.push('ฉายาใหม่: ' + t);
  }
  if (typeof saveGame === 'function') saveGame();
  if (typeof updateStatusBar === 'function') updateStatusBar();
  return parts.join('. ');
}

// ===== ลานประลองสาย =====
function updateArenaTier() {
  var w = playerData.arenaWins || 0;
  var tier = 0;
  if (w >= 3) tier = 1;
  if (w >= 8) tier = 2;
  if (w >= 15) tier = 3;
  if (w >= 25) tier = 4;
  var names = ['มือใหม่', 'นักรบ', 'นักล่า', 'ตำนาน', 'ราชันย์ลาน'];
  if (tier > (playerData.arenaTier || 0)) {
    playerData.arenaTier = tier;
    if (!playerData.titles) playerData.titles = [];
    var title = 'ลาน' + names[tier];
    if (playerData.titles.indexOf(title) < 0) playerData.titles.push(title);
    var rewardMoney = 30 * tier;
    playerData.money = (playerData.money || 0) + rewardMoney;
    if (tier >= 2) playerData.inventory.greatball = (playerData.inventory.greatball || 0) + 1;
    if (tier >= 3) playerData.inventory.evo_stone = (playerData.inventory.evo_stone || 0) + 1;
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateStatusBar === 'function') updateStatusBar();
    return 'เลื่อนขั้นลานประลอง: ' + names[tier] + ' (+' + rewardMoney + ' G)';
  }
  return null;
}

function getArenaTierText() {
  var names = ['มือใหม่', 'นักรบ', 'นักล่า', 'ตำนาน', 'ราชันย์ลาน'];
  var t = playerData.arenaTier || 0;
  var w = playerData.arenaWins || 0;
  var nextNeed = [3, 8, 15, 25, null][t];
  var s = 'สายลานประลอง: ' + names[t] + ' (ชนะสะสม ' + w + ')';
  if (nextNeed) s += '\nขั้นถัดไปเมื่อชนะครบ ' + nextNeed + ' ครั้ง';
  else s += '\nถึงขั้นสูงสุดแล้ว';
  return s;
}




let playerData = {};
let petInventory = [];
let mode = 'explore';
let selectedPetIndex = -1;
let battleState = null;
let menuCursor = 0;
let menuOptions = []; // {id,label} for current menu
let menuTitle = '';

function saveGame() {
  try {
    if (typeof r === 'number') playerData.posR = r;
    if (typeof c === 'number') playerData.posC = c;
    localStorage.setItem(STORAGE_KEY_PLAYER, JSON.stringify(playerData));
    localStorage.setItem(STORAGE_KEY_PETS, JSON.stringify(petInventory));
  } catch (e) {}
}

function loadGame() {
  try {
    const p = localStorage.getItem(STORAGE_KEY_PLAYER);
    const pets = localStorage.getItem(STORAGE_KEY_PETS);
    playerData = p ? JSON.parse(p) : JSON.parse(JSON.stringify(defaultPlayerData));
    petInventory = pets ? JSON.parse(pets) : JSON.parse(JSON.stringify(defaultPetInventory));
    if (!playerData.inventory) playerData.inventory = Object.assign({}, defaultPlayerData.inventory);
    if (typeof playerData.inventory.evo_stone !== 'number') playerData.inventory.evo_stone = 0;
    if (typeof playerData.arenaWins !== 'number') playerData.arenaWins = 0;
    if (typeof playerData.posR !== 'number') playerData.posR = 49;
    if (typeof playerData.posC !== 'number') playerData.posC = 49;
    if (typeof playerData.shortMenuSpeak !== 'boolean') playerData.shortMenuSpeak = false;
    if (typeof playerData.lastBattlePetIndex !== 'number') playerData.lastBattlePetIndex = 0;
    if (typeof playerData.questStep !== 'number') playerData.questStep = 0;
    if (typeof playerData.catchCount !== 'number') playerData.catchCount = 0;
    if (typeof playerData.evolveCount !== 'number') playerData.evolveCount = 0;
    if (!playerData.seenMons || typeof playerData.seenMons !== 'object') playerData.seenMons = {};
    if (!playerData.caughtMons || typeof playerData.caughtMons !== 'object') playerData.caughtMons = {};
    if (typeof playerData.endingUnlocked !== 'boolean') playerData.endingUnlocked = false;
    if (typeof playerData.gameCleared !== 'boolean') playerData.gameCleared = false;
    if (typeof playerData.playerLevel !== 'number' || playerData.playerLevel < 1) playerData.playerLevel = 1;
    if (typeof playerData.playerXp !== 'number' || playerData.playerXp < 0) playerData.playerXp = 0;
    if (!playerData.dexRewardsClaimed || typeof playerData.dexRewardsClaimed !== 'object') playerData.dexRewardsClaimed = {};
    if (typeof playerData.walkStepsToday !== 'number') playerData.walkStepsToday = 0;
    if (!Array.isArray(playerData.titles)) playerData.titles = [];
    if (typeof playerData.rareBoostSteps !== 'number') playerData.rareBoostSteps = 0;
    if (typeof playerData.merchantDiscountSteps !== 'number') playerData.merchantDiscountSteps = 0;
    if (typeof playerData.arenaTier !== 'number') playerData.arenaTier = 0;
    if (!playerData.goals || typeof playerData.goals !== 'object') {
      playerData.goals = { stage3: false, fiveElements: false, rareCatch: false };
    }
    if (typeof playerData.dailyStreak !== 'number') playerData.dailyStreak = 0;
    if (!playerData.weekly) playerData.weekly = null;
    if (playerData.walkQuest && typeof playerData.walkQuest.remain !== 'number') playerData.walkQuest = null;
    ensureDailyQuests();
    if (typeof ensureWeeklyChallenge === 'function') ensureWeeklyChallenge();
    // บันทึก starter เป็น seen/caught
    petInventory.forEach(function(p) {
      if (p && p.name) {
        playerData.seenMons[p.name] = true;
        playerData.caughtMons[p.name] = true;
      }
    });
    petInventory.forEach(function(p, idx) {
      if (!p.maxHp) p.maxHp = p.hp;
      if (!p.nick) p.nick = '';
      if (!p.uid) p.uid = 'pet_' + (p.id || idx) + '_' + (idx + 1);
      if (typeof p.xp !== 'number') p.xp = 0;
      if (typeof p.evoStage !== 'number') {
        p.evoStage = p.evolved ? 1 : 0;
      }
    });
    // โหลดตำแหน่งแผนที่
    if (typeof r !== 'undefined') r = Math.max(0, Math.min((typeof size==="number"?size-1:119), playerData.posR|0));
    if (typeof c !== 'undefined') c = Math.max(0, Math.min((typeof size==="number"?size-1:119), playerData.posC|0));
  } catch (e) {
    playerData = JSON.parse(JSON.stringify(defaultPlayerData));
    petInventory = JSON.parse(JSON.stringify(defaultPetInventory));
  }
  updateStatusBar();
}

function updateStatusBar() {
  const inv = playerData.inventory || {};
  const balls = (inv.pokeball||0) + (inv.greatball||0) + (inv.ultraball||0);
  const foods = (inv.food_fire||0)+(inv.food_water||0)+(inv.food_grass||0)+(inv.food_electric||0)+(inv.food_rock||0);
  var ballEl = document.getElementById('ball-count');
  var foodEl = document.getElementById('food-count');
  var evoEl = document.getElementById('evo-count');
  var moneyEl = document.getElementById('money');
  if (ballEl) ballEl.textContent = balls;
  if (foodEl) foodEl.textContent = foods;
  if (evoEl) evoEl.textContent = inv.evo_stone || 0;
  if (moneyEl) moneyEl.textContent = playerData.money.toLocaleString();
  var lvEl = document.getElementById('player-level');
  if (lvEl) lvEl.textContent = String(playerData.playerLevel || 1);
}


// ===== เควสหลัก =====
const MAIN_QUESTS = [
  { id: 0, title: 'เริ่มต้นการผจญภัย', desc: 'ไปที่ศูนย์ข้อมูลในเมืองเพื่อรับเควส', check: function() { return true; } },
  { id: 1, title: 'นักจับมือใหม่', desc: 'จับมอนป่าให้ได้ 3 ตัว', target: 3, type: 'catch', rewardMoney: 300, rewardBalls: 2 },
  { id: 2, title: 'นักรบลานประลอง', desc: 'ชนะลานประลอง 3 ครั้ง', target: 3, type: 'arena', rewardMoney: 500, rewardBalls: 0 },
  { id: 3, title: 'วิวัฒนาการครั้งแรก', desc: 'วิวัฒนาการมอน 1 ตัว (เลเวล 12+ และหิน)', target: 1, type: 'evolve', rewardMoney: 400, rewardStone: 1 },
  { id: 4, title: 'นักสะสม', desc: 'จับมอนให้ได้รวม 10 ตัว', target: 10, type: 'catch', rewardMoney: 800, rewardBalls: 3 },
  { id: 5, title: 'จ้าวแห่งลาน', desc: 'ชนะลานประลอง 8 ครั้ง', target: 8, type: 'arena', rewardMoney: 1200, rewardBalls: 0 },
  { id: 6, title: 'ตำนาน Monster Quest', desc: 'จับครบ 20 ชนิด หรือชนะลาน 12 ครั้ง', target: 20, type: 'ending', rewardMoney: 2000, rewardBalls: 0 }
];

function getQuestProgressValue(q) {
  if (!q) return 0;
  if (q.type === 'catch') return playerData.catchCount || 0;
  if (q.type === 'arena') return playerData.arenaWins || 0;
  if (q.type === 'evolve') return playerData.evolveCount || 0;
  if (q.type === 'ending') {
    var kinds = Object.keys(playerData.caughtMons || {}).length;
    var wins = playerData.arenaWins || 0;
    return Math.max(kinds, wins >= 12 ? 20 : Math.floor(wins * 1.5));
  }
  return 0;
}

function getCurrentQuest() {
  var step = playerData.questStep || 0;
  if (step < 1) return MAIN_QUESTS[0];
  if (step >= MAIN_QUESTS.length) return null;
  return MAIN_QUESTS[step] || null;
}

function markMonSeen(name) {
  if (!name || !playerData) return;
  if (!playerData.seenMons) playerData.seenMons = {};
  playerData.seenMons[name] = true;
}

function markMonCaught(name) {
  if (!name || !playerData) return;
  if (!playerData.seenMons) playerData.seenMons = {};
  if (!playerData.caughtMons) playerData.caughtMons = {};
  playerData.seenMons[name] = true;
  playerData.caughtMons[name] = true;
  if (typeof checkDexMilestones === 'function') checkDexMilestones(true);
  if (typeof checkTrainingGoals === 'function') checkTrainingGoals(true);
}

function countDex(kind) {
  var src = kind === 'caught' ? (playerData.caughtMons || {}) : (playerData.seenMons || {});
  return Object.keys(src).filter(function(k) { return src[k]; }).length;
}

function tryAdvanceQuest(silent) {
  if (!playerData) return null;
  var step = playerData.questStep || 0;
  if (step < 1) return null;
  if (step >= MAIN_QUESTS.length) return null;
  var q = MAIN_QUESTS[step];
  if (!q || !q.type) return null;
  var val = getQuestProgressValue(q);
  var need = q.target || 1;
  if (q.type === 'ending') {
    var kinds = countDex('caught');
    var wins = playerData.arenaWins || 0;
    if (kinds < 20 && wins < 12) return null;
  } else if (val < need) {
    return null;
  }
  // ให้รางวัล
  var rewardMsg = 'สำเร็จเควส: ' + q.title;
  if (q.rewardMoney) {
    playerData.money = (playerData.money || 0) + q.rewardMoney;
    rewardMsg += ' ได้รับ ' + q.rewardMoney + ' G';
  }
  if (q.rewardBalls) {
    playerData.inventory.pokeball = (playerData.inventory.pokeball || 0) + q.rewardBalls;
    rewardMsg += ' และ Pokeball x' + q.rewardBalls;
  }
  if (q.rewardStone) {
    playerData.inventory.evo_stone = (playerData.inventory.evo_stone || 0) + q.rewardStone;
    rewardMsg += ' และหินวิวัฒนาการ x' + q.rewardStone;
  }
  playerData.questStep = step + 1;
  if (playerData.questStep >= MAIN_QUESTS.length) {
    playerData.endingUnlocked = true;
    playerData.gameCleared = true;
    rewardMsg += '. ปลดล็อกฉากจบแล้ว! ไปศูนย์ข้อมูลเพื่อดู';
  }
  var pxp = gainPlayerXp(15 + (step * 5), true);
  if (pxp) rewardMsg += pxp;
  if (typeof saveGame === 'function') saveGame();
  if (typeof updateStatusBar === 'function') updateStatusBar();
  if (!silent) {
    if (typeof playSfx === 'function') playSfx('win');
    if (typeof announce === 'function') announce(rewardMsg, false);
    if (typeof speakOnly === 'function') speakOnly(rewardMsg);
  }
  return rewardMsg;
}

function getQuestStatusText() {
  var step = playerData.questStep || 0;
  if (playerData.gameCleared) {
    return 'เควสหลัก: เคลียร์ครบแล้ว! ไปศูนย์ข้อมูลเพื่อฟังฉากจบ';
  }
  if (step < 1) {
    return 'เควสหลัก: ยังไม่รับ ไปศูนย์ข้อมูลกลางเมืองเพื่อเริ่ม';
  }
  var q = MAIN_QUESTS[step];
  if (!q) return 'เควสหลัก: เสร็จสิ้น';
  var val = getQuestProgressValue(q);
  var need = q.target || 1;
  if (q.type === 'ending') {
    var kinds = countDex('caught');
    var wins = playerData.arenaWins || 0;
    return 'เควสหลัก: ' + q.title + '\n' + q.desc + '\nความคืบหน้า: จับแล้ว ' + kinds + ' ชนิด / ชนะลาน ' + wins + ' ครั้ง';
  }
  return 'เควสหลัก: ' + q.title + '\n' + q.desc + '\nความคืบหน้า: ' + val + ' / ' + need;
}

// ===== สมุดมอน (Pokedex) =====
function showPokedex() {
  mode = 'pokedex';
  menuCursor = 0;
  menuTitle = 'สมุดมอน';
  var seen = playerData.seenMons || {};
  var caught = playerData.caughtMons || {};
  menuOptions = [];
  ALL_MONSTER_NAMES.forEach(function(name, i) {
    var st;
    if (caught[name]) st = 'จับแล้ว';
    else if (seen[name]) st = 'พบแล้ว';
    else st = '???';
    var info = (typeof getMonsterInfo === 'function') ? getMonsterInfo(name) : { element: '?', zone: '?' };
    var known = !!(caught[name] || seen[name]);
    var detail = known ? (' ธาตุ' + info.element + ' · ' + info.zone) : '';
    var label = (i + 1) + '. ' + (known ? name : '???') + ' [' + st + ']' + (known ? (' (' + info.element + '/' + info.zone + ')') : '');
    menuOptions.push({
      id: name,
      label: label,
      speak: known
        ? (name + '. ' + st + '. ธาตุ' + info.element + '. พบที่ ' + info.zone)
        : ('หมายเลข ' + (i + 1) + '. ยังไม่พบ')
    });
  });
  if (typeof playSfx === 'function') playSfx('menu');
  renderPokedexMenu(true);
  if (typeof openMenuLikeBag === 'function') openMenuLikeBag('สมุดมอน');
  else {
    if (typeof hideA11yList === 'function') hideA11yList();
    if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
    if (typeof focusGame === 'function') focusGame();
  }
}

function renderPokedexMenu(isOpen) {
  var seenN = countDex('seen');
  var caughtN = countDex('caught');
  var total = ALL_MONSTER_NAMES.length;
  var t = '=== สมุดมอน ===\nพบ ' + seenN + ' / จับ ' + caughtN + ' จาก ' + total + '\n\n';
  var start = Math.max(0, menuCursor - 3);
  var end = Math.min(menuOptions.length, start + 8);
  for (var i = start; i < end; i++) {
    var mark = (i === menuCursor) ? '▶ ' : '  ';
    t += mark + menuOptions[i].label + '\n';
  }
  t += '\n↑↓ เลื่อน · Esc ปิด';
  if (typeof announce === 'function') announce(t, false);
  if (menuOptions[menuCursor] && typeof speakOnly === 'function') {
    var prefix = isOpen ? ('สมุดมอน. พบ ' + seenN + ' จับ ' + caughtN + ' จาก ' + total) : '';
    if (typeof speakMenuItem === 'function') {
      speakMenuItem(menuCursor, menuOptions.length, menuOptions[menuCursor].speak, prefix);
    } else {
      speakOnly((prefix ? prefix + '. ' : '') + menuOptions[menuCursor].speak);
    }
  }
}

// ===== ส่งออก / นำเข้าเซฟ =====
function exportSaveToFile() {
  try {
    if (typeof r === 'number') playerData.posR = r;
    if (typeof c === 'number') playerData.posC = c;
    var payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      player: playerData,
      pets: petInventory
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'monster-quest-save.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function() {
      try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) {}
    }, 500);
    if (typeof announce === 'function') announce('ส่งออกเซฟแล้ว ไฟล์ monster-quest-save.json', false);
    if (typeof speakOnly === 'function') speakOnly('ส่งออกเซฟแล้ว');
    if (typeof playSfx === 'function') playSfx('confirm');
    return true;
  } catch (e) {
    if (typeof announce === 'function') announce('ส่งออกเซฟไม่สำเร็จ', false);
    return false;
  }
}

function importSaveFromObject(payload) {
  if (!payload || !payload.player) throw new Error('ไฟล์เซฟไม่ถูกต้อง');
  playerData = payload.player;
  petInventory = Array.isArray(payload.pets) ? payload.pets : [];
  // migrate
  if (!playerData.inventory) playerData.inventory = JSON.parse(JSON.stringify(defaultPlayerData.inventory));
  if (!playerData.seenMons) playerData.seenMons = {};
  if (!playerData.caughtMons) playerData.caughtMons = {};
  if (typeof r !== 'undefined') r = Math.max(0, Math.min((typeof size==="number"?size-1:119), playerData.posR|0));
  if (typeof c !== 'undefined') c = Math.max(0, Math.min((typeof size==="number"?size-1:119), playerData.posC|0));
  if (typeof saveGame === 'function') saveGame();
  if (typeof updateStatusBar === 'function') updateStatusBar();
}

function importSaveFromFilePicker() {
  var input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json,.json';
  input.onchange = function() {
    var file = input.files && input.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function() {
      try {
        var data = JSON.parse(String(reader.result || ''));
        importSaveFromObject(data);
        if (typeof playSfx === 'function') playSfx('confirm');
        if (typeof announce === 'function') announce('นำเข้าเซฟสำเร็จ', false);
        if (typeof speakOnly === 'function') speakOnly('นำเข้าเซฟสำเร็จ พร้อมเล่นต่อ');
        if (typeof returnToExplore === 'function') returnToExplore('นำเข้าเซฟสำเร็จ พร้อมเดิน');
      } catch (e) {
        if (typeof playSfx === 'function') playSfx('error');
        if (typeof announce === 'function') announce('นำเข้าเซฟไม่สำเร็จ: ไฟล์ไม่ถูกต้อง', false);
        if (typeof speakOnly === 'function') speakOnly('นำเข้าเซฟไม่สำเร็จ');
      }
    };
    reader.readAsText(file);
  };
  input.click();
}
