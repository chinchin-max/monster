// ============================================================
// 9. ฟีเจอร์รอบถัดไป: ทักษะพิเศษ + ศูนย์แลกเปลี่ยน (เทรดมอน)
// ============================================================

// ทักษะพิเศษตามธาตุ (ปลดเมื่อเลเวลมอน >= 8 หรือวิวัฒนาการแล้ว)
const ELEMENT_SPECIALS = {
  'ไฟ': {
    id: 'special_fire',
    name: 'เพลิงลุก',
    speak: 'ทักษะพิเศษ เพลิงลุก ดาเมจแรงและเผาไหม้',
    desc: 'โจมตีแรง + เผาไหม้ 2 เทิร์น'
  },
  'น้ำ': {
    id: 'special_water',
    name: 'คลื่นซัด',
    speak: 'ทักษะพิเศษ คลื่นซัด ลดพลังโจมตีศัตรู',
    desc: 'โจมตี + ลด ATK ศัตรู'
  },
  'พืช': {
    id: 'special_grass',
    name: 'รากดูด',
    speak: 'ทักษะพิเศษ รากดูด ดูดเลือดคืน',
    desc: 'โจมตีและฟื้น HP ตามดาเมจ'
  },
  'ไฟฟ้า': {
    id: 'special_electric',
    name: 'สายฟ้าช็อต',
    speak: 'ทักษะพิเศษ สายฟ้าช็อต โอกาสอัมพาต',
    desc: 'โจมตี + โอกาสศัตรูข้ามเทิร์น'
  },
  'หิน': {
    id: 'special_rock',
    name: 'แผ่นดินไหว',
    speak: 'ทักษะพิเศษ แผ่นดินไหว ดาเมจและตั้งท่าป้องกัน',
    desc: 'โจมตีแรง + ได้เกราะรอบนี้'
  }
};

function canUseSpecial(pet) {
  if (!pet) return false;
  var lv = pet.level || 1;
  var stage = (typeof getEvoStage === 'function') ? getEvoStage(pet) : (pet.evolved ? 1 : 0);
  return lv >= 8 || stage >= 1;
}

function getSpecialForPet(pet) {
  if (!pet) return null;
  return ELEMENT_SPECIALS[pet.element] || null;
}

// ผูกทักษะพิเศษเข้า buildBattleOptions
(function patchBattleSpecial() {
  if (typeof buildBattleOptions !== 'function') return;
  var _orig = buildBattleOptions;
  buildBattleOptions = function() {
    _orig();
    if (!battleState || !battleState.myPet) return;
    if (!canUseSpecial(battleState.myPet)) return;
    var sp = getSpecialForPet(battleState.myPet);
    if (!sp) return;
    // แทรกหลังสกิลธาตุ
    var idx = -1;
    for (var i = 0; i < menuOptions.length; i++) {
      if (menuOptions[i].id === 'element') { idx = i; break; }
    }
    var opt = {
      id: 'special',
      label: 'ทักษะพิเศษ: ' + sp.name + ' (' + sp.desc + ')',
      speak: sp.speak
    };
    if (idx >= 0) menuOptions.splice(idx + 1, 0, opt);
    else menuOptions.unshift(opt);
  };
})();

// ผูก doSkill สำหรับ special
(function patchDoSkillSpecial() {
  if (typeof doSkill !== 'function') return;
  var _do = doSkill;
  doSkill = function(skill) {
    if (skill === 'special') {
      return doSpecialSkill();
    }
    return _do(skill);
  };
})();

function doSpecialSkill() {
  if (mode !== 'battle' || !battleState || !battleState.myPet) return;
  var myPet = battleState.myPet;
  var enemy = battleState.enemy;
  var isWild = battleState.isWild;
  var sp = getSpecialForPet(myPet);
  if (!sp || !canUseSpecial(myPet)) {
    if (typeof renderBattleMenu === 'function') {
      renderBattleMenu('ยังใช้ทักษะพิเศษไม่ได้ (ต้องการ Lv.8 หรือวิวัฒนาการ)', 'ยังใช้ทักษะพิเศษไม่ได้');
    }
    return;
  }

  var log = 'ใช้ทักษะพิเศษ ' + sp.name + '!\n';
  var dmg = Math.floor(myPet.atk * 1.25);
  if (battleState.myAtkBuff) {
    dmg = Math.floor(dmg * 1.35);
    log += 'บัฟโจมตีทำงาน! ';
    battleState.myAtkBuff = false;
  }
  // ได้เปรียบธาตุเล็กน้อย
  if (typeof ELEMENT_WEAKNESS !== 'undefined' && ELEMENT_WEAKNESS[enemy.element] === myPet.element) {
    dmg = Math.floor(dmg * 1.2);
    log += 'ธาตุได้เปรียบ! ';
  }

  if (typeof playSfx === 'function') playSfx('attack');
  if (typeof playSfx === 'function') playSfx('hit');
  enemy.hp = Math.max(0, enemy.hp - dmg);
  log += 'สร้างความเสียหาย ' + dmg + ' แต้ม! HP ศัตรูเหลือ ' + enemy.hp + '\n';

  var skipEnemy = false;
  if (sp.id === 'special_fire') {
    battleState.enemyPoisonTurns = Math.max(battleState.enemyPoisonTurns || 0, 2);
    log += 'ศัตรูถูกเผาไหม้ (เสีย HP ต่อเทิร์น 2 เทิร์น)\n';
  } else if (sp.id === 'special_water') {
    enemy.atk = Math.max(8, Math.floor(enemy.atk * 0.85));
    log += 'คลื่นซัดลดพลังโจมตีศัตรู เหลือ ATK ' + enemy.atk + '\n';
  } else if (sp.id === 'special_grass') {
    var heal = Math.max(1, Math.floor(dmg * 0.35));
    myPet.hp = Math.min(myPet.maxHp, myPet.hp + heal);
    log += 'รากดูดฟื้น ' + heal + ' HP (เหลือ ' + myPet.hp + ')\n';
    if (typeof syncPetHpFromBattle === 'function') syncPetHpFromBattle();
  } else if (sp.id === 'special_electric') {
    if (Math.random() < 0.35) {
      skipEnemy = true;
      log += 'สายฟ้าช็อต! ศัตรูอัมพาต ข้ามเทิร์นนี้\n';
    }
  } else if (sp.id === 'special_rock') {
    battleState.myGuard = true;
    log += 'แผ่นดินไหว! ตั้งท่าเกราะรับรอบนี้\n';
  }

  if (typeof applyPoisonTicks === 'function') {
    log = applyPoisonTicks() + log;
  }

  // ชนะ?
  if (enemy.hp <= 0) {
    // ใช้เส้นทางจบแบบเดียวกับสกิลปกติผ่าน doSkill heavy path ยาก — จำลองรางวัลสั้น
    var reward = isWild ? (10 + (enemy.level || 1) * 3) : (18 + (enemy.level || 1) * 5);
    if (typeof hasUnlock === 'function') {
      if (hasUnlock('money_bonus')) reward = Math.floor(reward * 1.15);
      if (hasUnlock('grandmaster')) reward = Math.floor(reward * 1.10);
    }
    playerData.money += reward;
    if (!isWild) {
      playerData.arenaWins = (playerData.arenaWins || 0) + 1;
      if (typeof progressDaily === 'function') progressDaily('arena', { amount: 1 });
    }
    var xpText = (typeof gainBattleXp === 'function') ? gainBattleXp(isWild, enemy.level || 1) : '';
    var pXp = (typeof gainPlayerXp === 'function') ? gainPlayerXp(isWild ? 8 : 12, true) : '';
    if (typeof progressDaily === 'function') progressDaily('win', { amount: 1 });
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateStatusBar === 'function') updateStatusBar();
    if (typeof playSfx === 'function') playSfx('win');
    if (typeof finishBattleWithMessage === 'function') {
      finishBattleWithMessage(
        log + '\nชนะแล้ว! ได้รับ ' + reward + ' G' + xpText + pXp,
        'ทักษะพิเศษชนะ ได้รับ ' + reward + ' เหรียญ'
      );
    }
    if (typeof tryAdvanceQuest === 'function') setTimeout(function() { tryAdvanceQuest(false); }, 3200);
    return;
  }

  if (!skipEnemy) {
    if (typeof enemyCounterAttack === 'function') {
      var counterRes = enemyCounterAttack();
      log += counterRes.text;
    }
    if (battleState.myPet && battleState.myPet.hp <= 0) {
      if (typeof playSfx === 'function') playSfx('lose');
      if (typeof finishBattleWithMessage === 'function') {
        finishBattleWithMessage(log + '\nสัตว์เลี้ยงหมดแรง! คุณแพ้', 'มอนหมดแรง คุณแพ้');
      }
      return;
    }
  } else {
    log += 'ศัตรูข้ามเทิร์น\n';
  }

  if (typeof buildBattleOptions === 'function') buildBattleOptions();
  menuCursor = 0;
  if (typeof renderBattleMenu === 'function') {
    renderBattleMenu(log.trim(), log.replace(/\n+/g, '. '));
  }
}

// ===== ศูนย์แลกเปลี่ยน (เทรดมอน) =====
function openTradeCenter() {
  mode = 'trade';
  menuCursor = 0;
  menuTitle = 'ศูนย์แลกเปลี่ยน';
  lastShopNotice = '';
  if (typeof playSfx === 'function') playSfx('shop_open');
  buildTradeMenu();
  renderTradeMenu(true);
  if (typeof openMenuLikeBag === 'function') openMenuLikeBag('ศูนย์แลกเปลี่ยน');
}

function buildTradeMenu() {
  menuOptions = [
    { id: 'sell_market', label: 'ขายมอนให้ตลาด (ราคาดีกว่าขายปกติ)', speak: 'ขายมอนให้ตลาด ราคาดีกว่าขายปกติ' },
    { id: 'trade_random', label: 'แลกมอนสุ่มระดับใกล้เคียง (เสียมอน 1 ตัว)', speak: 'แลกมอนสุ่มระดับใกล้เคียง' },
    { id: 'daily_trade', label: 'รับมอนแลกเปลี่ยนประจำวัน', speak: 'รับมอนแลกเปลี่ยนประจำวัน' },
    { id: 'back', label: 'ปิดศูนย์แลกเปลี่ยน', speak: 'ปิดศูนย์แลกเปลี่ยน' }
  ];
}

function renderTradeMenu(isOpen) {
  var t = '=== ศูนย์แลกเปลี่ยน ===\n';
  if (typeof lastShopNotice !== 'undefined' && lastShopNotice) t += '[' + lastShopNotice + ']\n';
  t += '\n';
  menuOptions.forEach(function(opt, i) {
    t += (i === menuCursor ? '▶ ' : '  ') + opt.label + '\n\n';
  });
  t += '↑↓ เลือก · Enter ยืนยัน · Esc ปิด';
  if (typeof announce === 'function') announce(t, false);
  if (menuOptions[menuCursor] && typeof speakMenuItem === 'function') {
    speakMenuItem(menuCursor, menuOptions.length, menuOptions[menuCursor].speak || menuOptions[menuCursor].label, isOpen ? 'ศูนย์แลกเปลี่ยน' : '');
  } else if (menuOptions[menuCursor] && typeof speakOnly === 'function') {
    speakOnly(menuOptions[menuCursor].speak || menuOptions[menuCursor].label);
  }
  if (typeof syncA11yList === 'function') {
    var touch = (typeof isTouchDevice === 'function') && isTouchDevice();
    syncA11yList('ศูนย์แลกเปลี่ยน', touch && !!isOpen);
  }
}

function handleTradeConfirm() {
  var opt = menuOptions[menuCursor];
  if (!opt) return;
  if (opt.id === 'back') {
    if (typeof returnToExplore === 'function') returnToExplore('ปิดศูนย์แลกเปลี่ยน พร้อมเดิน');
    return;
  }
  if (opt.id === 'sell_market') {
    openTradePetSelect('sell');
    return;
  }
  if (opt.id === 'trade_random') {
    openTradePetSelect('swap');
    return;
  }
  if (opt.id === 'daily_trade') {
    claimDailyTradePet();
    return;
  }
}

function openTradePetSelect(kind) {
  if (!petInventory || !petInventory.length) {
    if (typeof playSfx === 'function') playSfx('error');
    lastShopNotice = 'ไม่มีมอนในคลัง';
    buildTradeMenu();
    renderTradeMenu(false);
    return;
  }
  mode = 'trade_pet_select';
  menuTitle = kind === 'sell' ? 'เลือกมอนขายให้ตลาด' : 'เลือกมอนไปแลกสุ่ม';
  menuCursor = 0;
  menuOptions = petInventory.map(function(p, i) {
    var price = marketPrice(p);
    var disp = p.nick ? (p.nick + '/' + p.name) : p.name;
    return {
      id: i,
      kind: kind,
      label: disp + ' Lv.' + p.level + ' → ' + (kind === 'sell' ? (price + ' G') : 'แลกสุ่ม'),
      speak: (p.nick || p.name) + ' เลเวล ' + p.level + (kind === 'sell' ? (' ราคาตลาด ' + price + ' จี') : ' นำไปแลกสุ่ม')
    };
  });
  renderTradePetSelect(true);
}

function renderTradePetSelect(isOpen) {
  var t = menuTitle + '\n\n';
  menuOptions.forEach(function(opt, i) {
    t += (i === menuCursor ? '▶ ' : '  ') + opt.label + '\n';
  });
  t += '\n↑↓ เลือก · Enter ยืนยัน · Esc กลับ';
  if (typeof announce === 'function') announce(t, false);
  if (menuOptions[menuCursor] && typeof speakMenuItem === 'function') {
    speakMenuItem(menuCursor, menuOptions.length, menuOptions[menuCursor].speak, isOpen ? menuTitle : '');
  }
  if (typeof syncA11yList === 'function') {
    var touch = (typeof isTouchDevice === 'function') && isTouchDevice();
    syncA11yList(menuTitle, touch && !!isOpen);
  }
}

function marketPrice(pet) {
  var base = pet.sellPrice || Math.floor((pet.level || 1) * 28 + 50);
  var mult = 1.35; // ดีกว่าขายในกระเป๋า
  if (pet.isRare) mult += 0.25;
  var stage = (typeof getEvoStage === 'function') ? getEvoStage(pet) : (pet.evolved ? 1 : 0);
  mult += stage * 0.1;
  return Math.floor(base * mult);
}

function confirmTradePet() {
  var opt = menuOptions[menuCursor];
  if (!opt) return;
  var idx = opt.id;
  if (idx < 0 || idx >= petInventory.length) return;
  var pet = petInventory[idx];
  if (opt.kind === 'sell') {
    var price = marketPrice(pet);
    playerData.money = (playerData.money || 0) + price;
    var name = pet.nick || pet.name;
    petInventory.splice(idx, 1);
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateStatusBar === 'function') updateStatusBar();
    if (typeof playSfx === 'function') playSfx('sell');
    lastShopNotice = 'ขาย ' + name + ' ได้ ' + price + ' G';
    mode = 'trade';
    buildTradeMenu();
    renderTradeMenu(false);
    return;
  }
  if (opt.kind === 'swap') {
    var lv = pet.level || 1;
    var given = pet.nick || pet.name;
    petInventory.splice(idx, 1);
    var neu = generateTradePet(lv);
    petInventory.push(neu);
    if (typeof markMonCaught === 'function') markMonCaught(neu.name);
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateStatusBar === 'function') updateStatusBar();
    if (typeof playSfx === 'function') playSfx('confirm');
    lastShopNotice = 'แลก ' + given + ' ได้ ' + neu.name + ' Lv.' + neu.level + (neu.isRare ? ' ★หายาก' : '');
    if (typeof speakOnly === 'function') speakOnly(lastShopNotice);
    mode = 'trade';
    buildTradeMenu();
    renderTradeMenu(false);
    return;
  }
}

function generateTradePet(aroundLevel) {
  var names = (typeof ALL_MONSTER_NAMES !== 'undefined') ? ALL_MONSTER_NAMES.slice() : ['หนูพงไพร', 'นกทุ่ง', 'กบใบไม้'];
  // กรองชื่อวิวัฒนาการขั้นสูงออกบ้าง — ใช้ชื่อฐานจาก catch zones ถ้ามี
  var pool = [];
  if (typeof getCatchZone === 'function') {
    ['ทุ่งหญ้า', 'ป่าลึก', 'ภูเขาหิน', 'มหาสมุทร', 'ป่าชายแดน'].forEach(function(z) {
      var cz = getCatchZone(z);
      if (cz && cz.names) pool = pool.concat(cz.names);
    });
  }
  if (!pool.length) pool = names.slice(0, 20);
  var name = pool[Math.floor(Math.random() * pool.length)];
  var info = (typeof getMonsterInfo === 'function') ? getMonsterInfo(name) : { element: 'พืช' };
  var element = info.element || 'พืช';
  if (element === '?') element = 'พืช';
  var level = Math.max(1, aroundLevel + Math.floor(Math.random() * 5) - 2);
  var isRare = Math.random() < 0.12;
  var atk = level * 5 + 12 + Math.floor(Math.random() * 8) + (isRare ? 6 : 0);
  var hp = level * 12 + 30 + Math.floor(Math.random() * 12) + (isRare ? 10 : 0);
  return {
    id: Date.now() + Math.floor(Math.random() * 999),
    name: name,
    level: level,
    element: element,
    atk: atk,
    hp: hp,
    maxHp: hp,
    weakness: (typeof ELEMENT_WEAKNESS !== 'undefined' && ELEMENT_WEAKNESS[element]) || 'น้ำ',
    sellPrice: Math.floor(level * 28 + 50) + (isRare ? 80 : 0),
    evolved: false,
    evoStage: 0,
    isRare: isRare,
    xp: 0,
    nick: ''
  };
}

function claimDailyTradePet() {
  if (!playerData) return;
  var key = (typeof todayKey === 'function') ? todayKey() : String(new Date().toDateString());
  if (!playerData.dailyTrade) playerData.dailyTrade = {};
  if (playerData.dailyTrade.date === key && playerData.dailyTrade.claimed) {
    if (typeof playSfx === 'function') playSfx('error');
    lastShopNotice = 'วันนี้รับมอนแลกไปแล้ว กลับมาใหม่พรุ่งนี้นะ';
    buildTradeMenu();
    renderTradeMenu(false);
    return;
  }
  var lv = Math.max(3, (playerData.playerLevel || 1) + 2);
  var neu = generateTradePet(lv);
  petInventory.push(neu);
  playerData.dailyTrade = { date: key, claimed: true };
  if (typeof markMonCaught === 'function') markMonCaught(neu.name);
  if (typeof saveGame === 'function') saveGame();
  if (typeof updateStatusBar === 'function') updateStatusBar();
  if (typeof playSfx === 'function') playSfx('win');
  lastShopNotice = 'ได้รับมอนประจำวัน: ' + neu.name + ' Lv.' + neu.level + (neu.isRare ? ' ★หายาก' : '');
  if (typeof speakOnly === 'function') speakOnly(lastShopNotice);
  buildTradeMenu();
  renderTradeMenu(false);
}

// เปิดจาก openShopById
(function patchOpenShopTrade() {
  if (typeof openShopById !== 'function') return;
  var _open = openShopById;
  openShopById = function(shopId) {
    if (shopId === 'trade_center') {
      openTradeCenter();
      return;
    }
    return _open(shopId);
  };
})();

// เมนูเลื่อน / ยืนยัน / ยกเลิก
(function patchMenuTrade() {
  if (typeof menuMove === 'function') {
    var _mm = menuMove;
    menuMove = function(delta) {
      _mm(delta);
      if (mode === 'trade') renderTradeMenu(false);
      else if (mode === 'trade_pet_select') renderTradePetSelect(false);
    };
  }
})();
