// ============================================================
// 6. ระบบต่อสู้ + เลือกสกิล
// ============================================================
function showBattleUI(extraMsg) {
  if (!battleState) return;
  buildBattleOptions();
  menuCursor = 0;
  renderBattleMenu(extraMsg, extraMsg);
  if (typeof openMenuLikeBag === 'function') openMenuLikeBag('การต่อสู้');
  else if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
}

function countBattleFoods() {
  var inv = (playerData && playerData.inventory) || {};
  return (inv.food_fire||0)+(inv.food_water||0)+(inv.food_grass||0)+(inv.food_electric||0)+(inv.food_rock||0);
}

function consumeOneFood() {
  var inv = playerData.inventory;
  var keys = ['food_fire','food_water','food_grass','food_electric','food_rock'];
  for (var i = 0; i < keys.length; i++) {
    if ((inv[keys[i]] || 0) > 0) {
      inv[keys[i]]--;
      if (typeof updateStatusBar === 'function') updateStatusBar();
      if (typeof saveGame === 'function') saveGame();
      return keys[i];
    }
  }
  return null;
}

function buildBattleOptions() {
  menuOptions = [];
  if (battleState.myPet) {
    menuOptions.push({ id: 'normal', label: 'โจมตีปกติ', speak: 'โจมตีปกติ' });
    menuOptions.push({ id: 'heavy', label: 'โจมตีหนัก (แรงขึ้น แต่อาจพลาด)', speak: 'โจมตีหนัก แรงขึ้นแต่อาจพลาด' });
    menuOptions.push({ id: 'element', label: 'สกิลธาตุ ' + battleState.myPet.element + ' (ได้เปรียบธาตุ / โอกาสพิษ)', speak: 'สกิลธาตุ' + battleState.myPet.element + ' ได้เปรียบธาตุ โอกาสทำให้ติดพิษ' });
    menuOptions.push({ id: 'guard', label: 'ป้องกัน (ลดดาเมจรอบนี้ + บัฟโจมตีรอบถัดไป)', speak: 'ป้องกัน ลดดาเมจรอบนี้ และบัฟโจมตีรอบถัดไป' });
    var foods = countBattleFoods();
    menuOptions.push({ id: 'item_heal', label: 'ใช้ยา (อาหาร) ฟื้น HP มี ' + foods + ' ชิ้น', speak: 'ใช้ยาจากอาหาร ฟื้นเลือด มี ' + foods + ' ชิ้น' });
    // สลับมอนได้ถ้ามีมอนอื่นที่ยังมีแรง
    var canSwitch = false;
    if (typeof petInventory !== 'undefined') {
      for (var si = 0; si < petInventory.length; si++) {
        if (petInventory[si].hp > 0 && si !== (battleState.myPet._srcIndex)) { canSwitch = true; break; }
      }
    }
    if (canSwitch) {
      menuOptions.push({ id: 'switch', label: 'สลับมอน', speak: 'สลับมอน' });
    }
  }
  if (battleState.canCatch && battleState.isWild) {
    menuOptions.push({ id: 'pokeball', label: 'โยน Pokeball', speak: 'โยนโปเกบอล' });
    menuOptions.push({ id: 'greatball', label: 'โยน Great Ball', speak: 'โยนเกรทบอล' });
    menuOptions.push({ id: 'ultraball', label: 'โยน Ultra Ball', speak: 'โยนอัลตร้าบอล' });
  }
  menuOptions.push({ id: 'flee', label: 'หนี', speak: 'หนี' });
}

function renderBattleMenu(extraMsg, customSpeak) {
  if (!battleState) return;
  const myPet = battleState.myPet;
  const enemy = battleState.enemy;
  let t = '=== การต่อสู้ ===\n\n';
  if (extraMsg) t += extraMsg + '\n\n';
  if (myPet) {
    var myTags = '';
    if (battleState.myPoisonTurns > 0) myTags += ' [พิษ ' + battleState.myPoisonTurns + ']';
    if (battleState.myStunTurns > 0) myTags += ' [สตัน]';
    if (battleState.myGuard) myTags += ' [เกราะ]';
    if (battleState.myAtkBuff) myTags += ' [บัฟโจมตี]';
    t += 'คุณ: ' + myPet.name + ' Lv.' + myPet.level + ' (' + myPet.element + ')' + myTags + '\n';
    t += 'HP ' + myPet.hp + '/' + myPet.maxHp + ' | ATK ' + myPet.atk + '\n\n';
  } else {
    t += 'คุณ: (ยังไม่มีสัตว์เลี้ยง)\n\n';
  }
  var eTags = '';
  if (battleState.enemyPoisonTurns > 0) eTags += ' [พิษ ' + battleState.enemyPoisonTurns + ']';
  if (battleState.enemyStunTurns > 0) eTags += ' [สตัน]';
  if (battleState.enemyGuard) eTags += ' [เกราะ]';
  t += 'ศัตรู: ' + enemy.name + ' Lv.' + enemy.level + ' (' + enemy.element + ')' + eTags + '\n';
  t += 'HP ' + Math.max(0, enemy.hp) + '/' + enemy.maxHp + ' | ATK ' + enemy.atk + '\n\n';
  t += 'เลือกสกิล (ลูกศรขึ้น/ลง | Enter ใช้):\n\n';
  menuOptions.forEach(function(opt, i) {
    const mark = (i === menuCursor ? '▶ ' : '  ');
    t += mark + opt.label + '\n\n';
  });
  announce(t, false);
  if (menuOptions[menuCursor]) {
    var opt = menuOptions[menuCursor];
    var itemText = opt.speak || opt.label;
    var prefix = customSpeak ? cleanSpeakText(String(customSpeak).replace(/\n+/g, '. ')) : '';
    // เตือนถ้า HP ใกล้หมด
    if (myPet && myPet.maxHp > 0) {
      var ratio = myPet.hp / myPet.maxHp;
      if (myPet.hp <= 0) itemText = 'เตือน มอนหมดแรง. ' + itemText;
      else if (ratio <= 0.25) itemText = 'เตือน เลือดน้อยมาก เหลือ ' + myPet.hp + '. ' + itemText;
      else if (ratio <= 0.5) itemText = 'เลือดเหลือน้อย ' + myPet.hp + ' จาก ' + myPet.maxHp + '. ' + itemText;
    }
    if (typeof speakMenuItem === 'function') {
      speakMenuItem(menuCursor, menuOptions.length, itemText, prefix || (extraMsg ? 'การต่อสู้' : ''));
    } else {
      speakOnly((prefix ? prefix + '. ' : '') + (menuCursor + 1) + ' จาก ' + menuOptions.length + '. ' + itemText);
    }
  }
  if (typeof syncA11yList === 'function') syncA11yList('การต่อสู้', false);
}

// ปิดหน้าเลือกสกิล/เมนูต่อสู้ กลับหน้าสำรวจ (มือถือจะซ่อนแผงรายการ)
function syncBattlePetHp() {
  try {
    if (!battleState || !battleState.myPet) return;
    var hp = battleState.myPet.hp;
    var idx = battleState.myPet._srcIndex;
    if (typeof idx === 'number' && petInventory[idx]) {
      petInventory[idx].hp = Math.max(0, hp);
    } else {
      var name = battleState.myPet.name;
      for (var i = 0; i < petInventory.length; i++) {
        var p = petInventory[i];
        if (p.name === name || (p.nick && p.nick === name)) {
          p.hp = Math.max(0, hp);
          break;
        }
      }
    }
    saveGame();
  } catch (e) {}
}

function endBattleToExplore() {
  syncBattlePetHp();
  mode = 'explore';
  battleState = null;
  menuOptions = [];
  menuCursor = 0;
  menuTitle = '';
  selectedPetIndex = -1;

  var panel = document.getElementById('a11yListPanel');
  if (panel) {
    panel.style.display = 'none';
    panel.classList.remove('visible');
    panel.setAttribute('aria-hidden', 'true');
  }
  var list = document.getElementById('a11yList');
  if (list) list.innerHTML = '';
  document.body.classList.remove('mode-menu');
  if (typeof hideA11yList === 'function') hideA11yList();
  if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
  if (typeof setActiveTab === 'function') setActiveTab('map');
  // กลับโหมดเดิน — โฟกัสเกมทันที
  if (typeof focusGame === 'function') {
    focusGame();
    setTimeout(focusGame, 50);
    setTimeout(focusGame, 200);
  }
}

function finishBattleWithMessage(msg, speakLine) {
  // ช่วงปลอดภัยหลังต่อสู้ ~8 วินาที ไม่เจอมอนทันที
  if (typeof encounterSafeUntil !== 'undefined') {
    encounterSafeUntil = Date.now() + 8000;
  }
  // แสดงผลลัพธ์ค้างไว้ ~3 วินาที (จับสำเร็จ / ชนะ / มอนหมดแรง / หนี)
  mode = 'battle_result';
  menuOptions = [];
  menuCursor = 0;
  if (typeof hideA11yList === 'function') hideA11yList();
  if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();

  var shown = String(msg || '') + '\n\n(รอ 3 วินาที...)';
  announce(shown, false);
  if (typeof speakOnly === 'function') {
    speakOnly(speakLine || msg);
  }

  if (window._battleResultTimer) {
    clearTimeout(window._battleResultTimer);
    window._battleResultTimer = null;
  }
  window._battleResultTimer = setTimeout(function() {
    window._battleResultTimer = null;
    if (typeof mode !== 'undefined' && mode !== 'battle_result') return;
    if (typeof endBattleToExplore === 'function') endBattleToExplore();
    else if (typeof returnToExplore === 'function') returnToExplore('พร้อมเดิน');
    if (typeof speakOnly === 'function') speakOnly('พร้อมเดิน');
  }, 3000);
}


function gainBattleXp(isWild, enemyLevel) {
  if (!battleState || !battleState.myPet) return '';
  var idx = battleState.myPet._srcIndex;
  if (typeof idx !== 'number' || !petInventory[idx]) return '';
  var pet = petInventory[idx];
  // XP: ชนะมอนป่าได้มากกว่าลานเล็กน้อยตามเลเวลศัตรู
  var base = isWild ? 12 : 8;
  var xp = base + Math.max(0, (enemyLevel || 1) * 2) + Math.floor(Math.random() * 4);
  if (typeof hasUnlock === 'function' && hasUnlock('pet_xp_bonus')) {
    xp = Math.floor(xp * 1.25);
  }
  // ลด XP ถ้าเลเวลเราสูงกว่าศัตรูมาก
  var lvDiff = (pet.level || 1) - (enemyLevel || 1);
  if (lvDiff > 5) xp = Math.max(4, Math.floor(xp * 0.4));
  else if (lvDiff > 2) xp = Math.max(6, Math.floor(xp * 0.7));

  if (typeof pet.xp !== 'number') pet.xp = 0;
  pet.xp += xp;
  var leveled = 0;
  // ต้องการ XP = เลเวล * 25
  while (pet.xp >= (pet.level * 25) && pet.level < 50) {
    pet.xp -= pet.level * 25;
    pet.level += 1;
    pet.atk += 3 + Math.floor(Math.random() * 3);
    var addHp = 5 + Math.floor(Math.random() * 4);
    pet.maxHp = (pet.maxHp || pet.hp) + addHp;
    pet.hp = pet.maxHp; // เลเวลอัพฮีลเต็ม
    pet.sellPrice = Math.floor(pet.level * 28 + 50);
    leveled++;
  }
  // sync กลับ battleState
  battleState.myPet.level = pet.level;
  battleState.myPet.atk = pet.atk;
  battleState.myPet.hp = pet.hp;
  battleState.myPet.maxHp = pet.maxHp;
  if (typeof saveGame === 'function') saveGame();
  if (leveled > 0) {
    return ' ได้ XP ' + xp + ' และเลเวลขึ้นเป็น ' + pet.level + '!';
  }
  return ' ได้ XP ' + xp + ' (เลเวล ' + pet.level + ')';
}

function applyPoisonTicks() {
  var log = '';
  if (!battleState) return log;
  // พิษศัตรู
  if (battleState.enemyPoisonTurns > 0 && battleState.enemy && battleState.enemy.hp > 0) {
    var pd = Math.max(2, Math.floor((battleState.enemy.maxHp || 20) * 0.08));
    battleState.enemy.hp = Math.max(0, battleState.enemy.hp - pd);
    battleState.enemyPoisonTurns--;
    log += 'พิษสร้างความเสียหายแก่ศัตรู ' + pd + ' แต้ม (เหลือ ' + battleState.enemyPoisonTurns + ' เทิร์น)\n';
  }
  // พิษเรา
  if (battleState.myPoisonTurns > 0 && battleState.myPet && battleState.myPet.hp > 0) {
    var pd2 = Math.max(2, Math.floor((battleState.myPet.maxHp || 20) * 0.08));
    battleState.myPet.hp = Math.max(0, battleState.myPet.hp - pd2);
    battleState.myPoisonTurns--;
    log += 'พิษสร้างความเสียหายแก่มอนเรา ' + pd2 + ' แต้ม (เหลือ ' + battleState.myPoisonTurns + ' เทิร์น)\n';
  }
  return log;
}

function syncPetHpFromBattle() {
  if (!battleState || !battleState.myPet) return;
  var idx = battleState.myPet._srcIndex;
  if (typeof idx === 'number' && petInventory[idx]) {
    petInventory[idx].hp = battleState.myPet.hp;
  }
}

function doSkill(skill) {
  if (mode !== 'battle' || !battleState) return;
  const myPet = battleState.myPet;
  const enemy = battleState.enemy;
  const isWild = battleState.isWild;
  const canCatch = battleState.canCatch;
  let log = "";

  // ไอเทมฟื้นแรง / สลับมอน — ไม่โดนพิษก่อนใช้
  if (skill === 'item_heal') {
    if (!myPet) { renderBattleMenu('ไม่มีมอน', 'ไม่มีมอน'); return; }
    if (countBattleFoods() <= 0) {
      playSfx('error');
      renderBattleMenu('ไม่มีอาหารสำหรับใช้เป็นยา', 'ไม่มีอาหารสำหรับใช้เป็นยา');
      return;
    }
    consumeOneFood();
    var healRate = (typeof hasUnlock === 'function' && hasUnlock('heal_boost')) ? 0.5 : 0.4;
    var heal = Math.max(12, Math.floor(myPet.maxHp * healRate));
    myPet.hp = Math.min(myPet.maxHp, myPet.hp + heal);
    // ยาลดพิษของเรา
    if (battleState.myPoisonTurns > 0) {
      battleState.myPoisonTurns = 0;
      log += 'ยาขับพิษออกแล้ว. ';
    }
    syncPetHpFromBattle();
    playSfx('feed');
    log += 'ใช้ยา ฟื้น ' + heal + ' HP (เหลือ ' + myPet.hp + ')\n';
    // ศัตรูสวนกลับ
    var counterRes = enemyCounterAttack();
    log += counterRes.text;
    syncPetHpFromBattle();
    if (myPet.hp <= 0) {
      playSfx('lose');
      finishBattleWithMessage(log + '\nสัตว์เลี้ยงหมดแรง! คุณแพ้', 'สัตว์เลี้ยงหมดแรง คุณแพ้');
      return;
    }
    buildBattleOptions();
    menuCursor = 0;
    renderBattleMenu(log.trim(), log.replace(/\n+/g, '. '));
    return;
  }

  if (skill === 'switch') {
    openBattleSwitchMenu();
    return;
  }

  if (skill === 'normal' || skill === 'heavy' || skill === 'element') {
    if (!myPet) {
      renderBattleMenu("คุณยังไม่มีสัตว์เลี้ยง ให้ใช้การโยนบอลแทน", "คุณยังไม่มีสัตว์เลี้ยง ให้ใช้การโยนบอลแทน");
      return;
    }

    // สตันเรา: ข้ามการโจมตี แล้วยังโดนสวนกลับ
    if (battleState.myStunTurns > 0) {
      battleState.myStunTurns--;
      var stunLog = 'มอนเราถูกสตัน! โจมตีไม่ได้รอบนี้\n';
      stunLog = (typeof applyPoisonTicks === 'function' ? applyPoisonTicks() : '') + stunLog;
      var cRes = enemyCounterAttack();
      stunLog += cRes.text;
      if (battleState.myPet && battleState.myPet.hp <= 0) {
        playSfx('lose');
        finishBattleWithMessage(stunLog + '\nสัตว์เลี้ยงหมดแรง! คุณแพ้', 'ถูกสตันแล้วมอนหมดแรง');
        return;
      }
      buildBattleOptions();
      menuCursor = 0;
      renderBattleMenu(stunLog.trim(), stunLog.replace(/\n+/g, '. '));
      return;
    }

    let dmg = myPet.atk;
    let miss = 0;
    if (battleState.myAtkBuff) {
      dmg = Math.floor(dmg * 1.35);
      log += "บัฟโจมตีทำงาน! ";
      battleState.myAtkBuff = false;
    }

    if (skill === 'heavy') {
      dmg = Math.floor(dmg * 1.4);
      miss = (typeof BALANCE !== 'undefined' && BALANCE.heavyMissChance != null) ? BALANCE.heavyMissChance : 0.18;
    }
    if (skill === 'element') {
      dmg = Math.floor(dmg * 1.15);
      if (ELEMENT_WEAKNESS[enemy.element] === myPet.element) {
        var adv = (typeof BALANCE !== 'undefined' && BALANCE.elementAdvMult) || 1.40;
        dmg = Math.floor(dmg * adv);
        log += "สกิลธาตุได้เปรียบ! ";
      }
    }

    playSfx('attack');
    if (Math.random() < miss) {
      playSfx('miss');
      log += "โจมตีพลาด!\n";
    } else {
      playSfx('hit');
      if (battleState.enemyGuard) {
        dmg = Math.max(1, Math.floor(dmg * 0.45));
        battleState.enemyGuard = false;
        log += 'ศัตรูตั้งเกราะไว้! ';
      }
      enemy.hp = Math.max(0, enemy.hp - dmg);
      log += "สร้างความเสียหาย " + dmg + " แต้ม! HP ศัตรูเหลือ " + enemy.hp + "\n";
      if (skill === 'element' && enemy.hp > 0 && Math.random() < ((typeof BALANCE !== 'undefined' && BALANCE.poisonChance) || 0.30)) {
        battleState.enemyPoisonTurns = 3;
        log += "ติดพิษ! ศัตรูจะเสีย HP ทุกเทิร์น (3 เทิร์น)\n";
      }
      // โจมตีหนักมีโอกาสสตันศัตรู
      if (skill === 'heavy' && enemy.hp > 0 && Math.random() < 0.18) {
        battleState.enemyStunTurns = 1;
        log += "สตันศัตรู 1 เทิร์น!\n";
      }
    }
    // ปลายเทิร์น: พิษทำงาน
    log = applyPoisonTicks() + log;

    if (enemy.hp <= 0) {
      // เงินรางวัลไม่เวอร์: มอนป่าต่ำ / ลานปานกลาง
      var reward = isWild ? (8 + enemy.level * 3) : (16 + enemy.level * 5);
      if (typeof hasUnlock === 'function') {
        if (hasUnlock('money_bonus')) reward = Math.floor(reward * 1.15);
        if (hasUnlock('grandmaster')) reward = Math.floor(reward * 1.10);
      }
      playerData.money += reward;
      var bonusText = '';
      var bonusSpeak = '';
      if (!isWild) {
        playerData.arenaWins = (playerData.arenaWins || 0) + 1;
        if (typeof progressDaily === 'function') progressDaily('arena', { amount: 1 });
        var tierMsg = (typeof updateArenaTier === 'function') ? updateArenaTier() : null;
        if (tierMsg) bonusText += '\n' + tierMsg;
        // รางวัลเพิ่มจากลานประลอง
        var inv = playerData.inventory;
        var roll = Math.random();
        var luck = (typeof hasUnlock === 'function' && hasUnlock('arena_luck')) ? 0.12 : 0;
        if (roll < 0.28 + luck) {
          inv.pokeball = (inv.pokeball || 0) + 1;
          bonusText = '\nของรางวัล: Pokeball x1';
          bonusSpeak = ' ได้โปเกบอลหนึ่งลูก';
        } else if (roll < 0.42 + luck) {
          inv.greatball = (inv.greatball || 0) + 1;
          bonusText = '\nของรางวัล: Great Ball x1';
          bonusSpeak = ' ได้เกรทบอลหนึ่งลูก';
        } else if (roll < 0.58 + luck) {
          var foods = ['food_fire','food_water','food_grass','food_rock','food_electric'];
          var fk = foods[Math.floor(Math.random() * foods.length)];
          inv[fk] = (inv[fk] || 0) + 1;
          bonusText = '\nของรางวัล: อาหารธาตุ x1';
          bonusSpeak = ' ได้อาหารธาตุหนึ่งชิ้น';
        } else if (roll < 0.66 + luck) {
          inv.evo_stone = (inv.evo_stone || 0) + 1;
          bonusText = '\nของรางวัล: หินวิวัฒนาการ x1';
          bonusSpeak = ' ได้หินวิวัฒนาการหนึ่งก้อน';
        }
      }
      var xpText = '';
      if (typeof gainBattleXp === 'function') {
        xpText = gainBattleXp(isWild, enemy.level || 1);
      }
      if (typeof hasUnlock === 'function' && hasUnlock('battle_heal') && battleState.myPet) {
        var mh = battleState.myPet.maxHp || battleState.myPet.hp;
        var healW = Math.max(1, Math.floor(mh * 0.2));
        battleState.myPet.hp = Math.min(mh, (battleState.myPet.hp || 0) + healW);
        if (typeof syncPetHpFromBattle === 'function') syncPetHpFromBattle();
        xpText += (xpText ? ' ' : '') + 'ฟื้นแรงหลังชนะ +' + healW + ' HP';
      }
      var pXpGain = isWild ? (8 + Math.floor((enemy.level || 1) * 1.0)) : (12 + Math.floor((enemy.level || 1) * 1.2));
      var pXpText = (typeof gainPlayerXp === 'function') ? gainPlayerXp(pXpGain, true) : '';
      if (typeof progressDaily === 'function') progressDaily('win', { amount: 1 });
      saveGame();
      updateStatusBar();
      playSfx('win');
      const winMsg =
        log + "\nชนะแล้ว! ได้รับ " + reward + " G" + bonusText + (xpText ? ("\n" + xpText.trim()) : "") + (pXpText ? ("\n" + pXpText.trim()) : "") + "\n" +
        (isWild ? "(มอนป่าถูกเอาชนะ)\n" : "ชัยชนะลานประลอง: " + playerData.arenaWins + "\n") +
        "\nช่วงพัก 8 วินาทีก่อนเจอมอนใหม่";
      finishBattleWithMessage(winMsg, (isWild ? "ชนะมอนป่า " : "ชนะลานประลอง ") + "ได้รับ " + reward + " เหรียญ" + bonusSpeak + (xpText ? (' ' + xpText.trim()) : '') + (pXpText ? (' ' + pXpText.trim()) : ''));
      if (typeof tryAdvanceQuest === 'function') setTimeout(function() { tryAdvanceQuest(false); }, 3200);
      return;
    }

    const counterRes = enemyCounterAttack();
    log += counterRes.text;
    if (battleState && battleState.myPet && battleState.myPet.hp <= 0) {
      playSfx('lose');
      finishBattleWithMessage(
        log + "\nสัตว์เลี้ยงของคุณหมดแรง! คุณแพ้การต่อสู้ครั้งนี้",
        "สัตว์เลี้ยงของคุณหมดแรง คุณแพ้การต่อสู้"
      );
      return;
    }

    buildBattleOptions();
    menuCursor = 0;
    renderBattleMenu(log.trim(), log.replace(/\n+/g, '. '));
    return;
  }

  if (skill === 'guard') {
    if (!myPet) {
      renderBattleMenu("ไม่มีมอนให้ป้องกัน", "ไม่มีมอนให้ป้องกัน");
      return;
    }
    battleState.myGuard = true;
    battleState.myAtkBuff = true;
    playSfx('confirm');
    log = "ตั้งท่าป้องกัน! รอบนี้รับดาเมจลดลง และรอบถัดไปโจมตีแรงขึ้น\n";
    log = applyPoisonTicks() + log;
    if (enemy.hp <= 0) {
      var rewardG = isWild ? (8 + enemy.level * 3) : (16 + enemy.level * 5);
      if (typeof hasUnlock === 'function') {
        if (hasUnlock('money_bonus')) rewardG = Math.floor(rewardG * 1.15);
        if (hasUnlock('grandmaster')) rewardG = Math.floor(rewardG * 1.10);
      }
      playerData.money += rewardG;
      if (!isWild) {
        playerData.arenaWins = (playerData.arenaWins || 0) + 1;
        if (typeof progressDaily === 'function') progressDaily('arena', { amount: 1 });
        if (typeof updateArenaTier === 'function') updateArenaTier();
      }
      var xpTg = (typeof gainBattleXp === 'function') ? gainBattleXp(isWild, enemy.level || 1) : '';
      var pxg = (typeof gainPlayerXp === 'function') ? gainPlayerXp(isWild ? 8 : 12, true) : '';
      saveGame(); updateStatusBar(); playSfx('win');
      finishBattleWithMessage(log + '\nชนะแล้ว! ได้รับ ' + rewardG + ' G' + xpTg + pxg, 'ชนะด้วยพิษ ได้รับ ' + rewardG + ' เหรียญ');
      if (typeof tryAdvanceQuest === 'function') setTimeout(function() { tryAdvanceQuest(false); }, 3200);
      return;
    }
    if (battleState.myPet && battleState.myPet.hp <= 0) {
      playSfx('lose');
      finishBattleWithMessage(log + '\nสัตว์เลี้ยงหมดแรงจากพิษ', 'มอนหมดแรงจากพิษ');
      return;
    }
    const counterRes = enemyCounterAttack();
    log += counterRes.text;
    if (battleState && battleState.myPet && battleState.myPet.hp <= 0) {
      playSfx('lose');
      finishBattleWithMessage(
        log + "\nสัตว์เลี้ยงของคุณหมดแรง! คุณแพ้การต่อสู้ครั้งนี้",
        "สัตว์เลี้ยงของคุณหมดแรง คุณแพ้การต่อสู้"
      );
      return;
    }
    buildBattleOptions();
    menuCursor = 0;
    renderBattleMenu(log.trim(), log.replace(/\n+/g, '. '));
    return;
  }

  if (skill === 'pokeball' || skill === 'greatball' || skill === 'ultraball') {
    if (!canCatch || !isWild) {
      playSfx('error');
      renderBattleMenu("ตอนนี้โยนบอลไม่ได้", "ตอนนี้โยนบอลไม่ได้");
      return;
    }
    throwBallInBattle(skill);
    return;
  }

  if (skill === 'flee') {
    // ถ้ายังไม่ปลดล็อก safe_flee มีโอกาสหนีไม่สำเร็จ ~28%
    var alwaysFlee = (typeof hasUnlock === 'function' && hasUnlock('safe_flee'));
    var failChance = (typeof BALANCE !== 'undefined' && BALANCE.fleeFailChance != null) ? BALANCE.fleeFailChance : 0.28;
    if (!alwaysFlee && Math.random() < failChance) {
      playSfx('miss');
      var failLog = 'หนีไม่สำเร็จ! ศัตรูขวางทางไว้\n';
      if (battleState.myPet) {
        var counterRes = enemyCounterAttack();
        failLog += counterRes.text;
        if (battleState.myPet.hp <= 0) {
          playSfx('lose');
          finishBattleWithMessage(failLog + '\nสัตว์เลี้ยงหมดแรง! คุณแพ้', 'หนีไม่สำเร็จ มอนหมดแรง');
          return;
        }
      }
      buildBattleOptions();
      menuCursor = 0;
      renderBattleMenu(failLog.trim(), 'หนีไม่สำเร็จ ' + (counterRes ? counterRes.speakHint : ''));
      return;
    }
    playSfx('flee');
    finishBattleWithMessage("คุณหนีออกมาอย่างปลอดภัย", "หนีออกมาอย่างปลอดภัย");
  }
}

function enemyCounterAttack() {
  if (!battleState || !battleState.myPet) return { text: "", speakHint: "" };
  const myPet = battleState.myPet;
  const enemy = battleState.enemy;

  // สตัน: ศัตรูข้ามเทิร์น
  if (battleState.enemyStunTurns > 0) {
    battleState.enemyStunTurns--;
    return {
      text: enemy.name + ' ถูกสตัน! ข้ามเทิร์น (เหลือ ' + battleState.enemyStunTurns + ')\n',
      speakHint: enemy.name + ' ถูกสตัน ข้ามเทิร์น'
    };
  }

  // AI เล็กน้อย: ถ้า HP ต่ำมีโอกาสตั้งท่าป้องกัน, ถ้าได้เปรียบธาตุโจมตีหนัก
  var action = 'attack';
  var hpRatio = enemy.maxHp > 0 ? (enemy.hp / enemy.maxHp) : 1;
  if (hpRatio < 0.35 && Math.random() < 0.40) action = 'guard';
  else if (ELEMENT_WEAKNESS[myPet.element] === enemy.element && Math.random() < 0.35) action = 'heavy';
  else if (Math.random() < 0.12) action = 'heavy';

  if (action === 'guard') {
    battleState.enemyGuard = true;
    return {
      text: enemy.name + ' ตั้งท่าป้องกัน! รอบถัดไปรับดาเมจลด\n',
      speakHint: enemy.name + ' ตั้งท่าป้องกัน'
    };
  }

  let dmg = enemy.atk;
  var logPrefix = enemy.name + ' โจมตีกลับ! ';
  if (action === 'heavy') {
    dmg = Math.floor(dmg * 1.35);
    logPrefix = enemy.name + ' โจมตีหนัก! ';
    if (Math.random() < 0.15) {
      // พลาด
      playSfx('miss');
      return { text: logPrefix + 'แต่พลาด!\n', speakHint: enemy.name + ' โจมตีหนักพลาด' };
    }
  }
  if (ELEMENT_WEAKNESS[myPet.element] === enemy.element) {
    dmg = Math.floor(dmg * 1.4);
  }
  dmg = Math.max(1, Math.floor(dmg * (0.8 + Math.random() * 0.4)));
  if (battleState.myGuard) {
    var guardMul = (typeof hasUnlock === 'function' && hasUnlock('guard_master')) ? 0.30 : 0.45;
    dmg = Math.max(1, Math.floor(dmg * guardMul));
    battleState.myGuard = false;
  }
  myPet.hp = Math.max(0, myPet.hp - dmg);
  playSfx('hit');
  var extra = '';
  if (myPet.hp > 0 && ELEMENT_WEAKNESS[myPet.element] === enemy.element && Math.random() < 0.18) {
    battleState.myPoisonTurns = 3;
    extra = ' มอนเราติดพิษ!';
  }
  // โอกาสสตันเราเมื่อศัตรูโจมตีหนัก
  if (myPet.hp > 0 && action === 'heavy' && Math.random() < 0.12) {
    battleState.myStunTurns = 1;
    extra += ' มอนเราถูกสตัน!';
  }
  if (typeof syncPetHpFromBattle === 'function') syncPetHpFromBattle();
  return {
    text: logPrefix + 'เสียหาย ' + dmg + ' (HP คุณเหลือ ' + myPet.hp + '/' + myPet.maxHp + ')' + extra + '\n',
    speakHint: enemy.name + ' โจมตี เสียหาย ' + dmg + ' เลือดเหลือ ' + myPet.hp
  };
}

function getSkillPrompt() {
  let t = "เลือกสกิล: 1 ปกติ | 2 หนัก | 3 ธาตุ";
  if (battleState && battleState.canCatch) t += " | 4/5/6 โยนบอล";
  t += " | F หนี";
  return t;
}

function throwBallInBattle(type) {
  const inv = playerData.inventory;
  if ((inv[type] || 0) <= 0) {
    playSfx('error');
    const noBallMsg = "ไม่มี " + (SHOP_ITEMS[type] ? SHOP_ITEMS[type].name : type) + " เหลือแล้ว";
    renderBattleMenu(noBallMsg, noBallMsg);
    return;
  }
  inv[type]--;
  updateStatusBar();
  saveGame();
  playSfx('throw_ball');

  const enemy = battleState.enemy;
  var bMin = (typeof BALANCE !== 'undefined' && BALANCE.catchBaseMin) || 14;
  var bMax = (typeof BALANCE !== 'undefined' && BALANCE.catchBaseMax) || 90;
  const base = Math.max(bMin, Math.round(bMax - ((enemy.level - 1) / 49) * (bMax - bMin - 4)));
  let bonus = type === 'greatball' ? 22 : type === 'ultraball' ? 44 : 0;
  // โบนัสจับตามโซน (ทุ่งหญ้าง่าย / ภูเขาหินยาก)
  var zoneBonus = 0;
  var zn = enemy.zoneName || '';
  if (zn.indexOf('ทุ่งหญ้า') >= 0 || zn.indexOf('รกร้าง') >= 0) zoneBonus = 8;
  else if (zn.indexOf('ป่าลึก') >= 0 || zn.indexOf('มหาสมุทร') >= 0) zoneBonus = 0;
  else if (zn.indexOf('ภูเขา') >= 0 || zn.indexOf('ชายแดน') >= 0) zoneBonus = -6;
  if (enemy.isRare) zoneBonus -= 12; // หายากจับยากกว่า
  if (typeof hasUnlock === 'function') {
    if (hasUnlock('catch_bonus')) zoneBonus += 8;
    if (hasUnlock('master')) zoneBonus += 7;
    if (hasUnlock('grandmaster')) zoneBonus += 3;
  }
  const hpRatio = Math.max(0.15, enemy.hp / enemy.maxHp);
  var hpFactor = (typeof BALANCE !== 'undefined' && BALANCE.catchHpFactor) || 0.55;
  const rate = Math.min(94, Math.max(8, Math.floor((base + bonus + zoneBonus) * (1.30 - hpRatio * hpFactor))));
  const roll = Math.random() * 100;

  if (roll < rate) {
    petInventory.push({
      id: Date.now(),
      name: enemy.name,
      level: enemy.level,
      element: enemy.element,
      atk: enemy.atk,
      hp: enemy.maxHp,
      maxHp: enemy.maxHp,
      weakness: enemy.weakness,
      sellPrice: enemy.sellPrice,
      evolved: false,
      isRare: !!enemy.isRare,
      xp: 0
    });
    saveGame();
    playSfx('catch_ok');
      if (playerData) {
        playerData.catchCount = (playerData.catchCount || 0) + 1;
      }
      if (typeof markMonCaught === 'function') markMonCaught(enemy.name);
    if (typeof progressDaily === 'function') {
      progressDaily('catch', { zone: enemy.zoneName || '', amount: 1 });
      if (enemy.isRare) progressDaily('rare', { amount: 1 });
    }
    if (typeof checkTrainingGoals === 'function') checkTrainingGoals(true);
    var rareNote = enemy.isRare ? ' ★หายาก★' : '';
    var catchXp = 10 + Math.floor((enemy.level || 1) * 1.0) + (enemy.isRare ? 12 : 0);
    var pCatchText = (typeof gainPlayerXp === 'function') ? gainPlayerXp(catchXp, true) : '';
    var rareBonus = '';
    if (enemy.isRare && typeof grantRareCatchBonus === 'function') {
      rareBonus = grantRareCatchBonus(enemy);
    }
    finishBattleWithMessage(
      "จับสำเร็จ! " + enemy.name + " Lv." + enemy.level + rareNote + " เข้าคลังแล้ว\n(จากโซน: " + enemy.zoneName + ")" +
      (rareBonus ? ("\n" + rareBonus) : "") +
      (pCatchText ? ("\n" + pCatchText.trim()) : ""),
      (enemy.isRare ? 'จับมอนหายากสำเร็จ ' : 'จับสำเร็จ ') + enemy.name + " เลเวล " + enemy.level + " เข้าคลังแล้ว" +
      (rareBonus ? (' ' + rareBonus) : '') +
      (pCatchText ? (' ' + pCatchText.trim()) : '')
    );
      if (typeof tryAdvanceQuest === 'function') setTimeout(function() { tryAdvanceQuest(false); }, 3200);
    return;
  }

  playSfx('catch_fail');
  let log = "โยนบอลพลาด! " + enemy.name + " ดิ้นหลุด\n";

  if (Math.random() < 0.28) {
    playSfx('flee');
    finishBattleWithMessage(
      log + enemy.name + " วิ่งหนีไปแล้ว",
      "โยนบอลพลาด " + enemy.name + " วิ่งหนีไปแล้ว"
    );
    return;
  }

  if (battleState && battleState.myPet) {
    const counterRes = enemyCounterAttack();
    log += counterRes.text;
    if (battleState.myPet.hp <= 0) {
      playSfx('lose');
      finishBattleWithMessage(
        log + "\nสัตว์เลี้ยงหมดแรง! คุณแพ้",
        "สัตว์เลี้ยงหมดแรง คุณแพ้"
      );
      return;
    }
    buildBattleOptions();
    menuCursor = 0;
    renderBattleMenu(log.trim(), "โยนบอลพลาด " + enemy.name + " ดิ้นหลุด. " + counterRes.speakHint);
    return;
  }

  buildBattleOptions();
  menuCursor = 0;
  renderBattleMenu(log.trim(), "โยนบอลพลาด " + enemy.name + " ดิ้นหลุด");
}


// ===== สลับมอนระหว่างต่อสู้ =====
function openBattleSwitchMenu() {
  if (!battleState || !battleState.myPet) return;
  mode = 'battle_switch';
  menuTitle = 'สลับมอน';
  menuCursor = 0;
  menuOptions = [];
  var curIdx = battleState.myPet._srcIndex;
  petInventory.forEach(function(p, i) {
    if (p.hp <= 0) return;
    if (i === curIdx) return;
    var disp = p.nick ? (p.nick + '/' + p.name) : p.name;
    menuOptions.push({
      id: i,
      label: disp + ' Lv.' + p.level + ' (' + p.element + ') HP' + p.hp + '/' + (p.maxHp || p.hp),
      speak: (p.nick || p.name) + '. เลเวล ' + p.level + '. ธาตุ' + p.element + '. เลือด ' + p.hp
    });
  });
  if (!menuOptions.length) {
    mode = 'battle';
    renderBattleMenu('ไม่มีมอนอื่นที่สลับได้', 'ไม่มีมอนอื่นที่สลับได้');
    return;
  }
  if (typeof hideA11yList === 'function') hideA11yList();
  var t = '=== สลับมอน ===\n\n';
  menuOptions.forEach(function(opt, i) {
    t += (i === menuCursor ? '▶ ' : '  ') + opt.label + '\n';
  });
  t += '\n↑↓ เลือก · Enter สลับ · Esc ยกเลิก';
  announce(t, false);
  if (typeof speakOnly === 'function') {
    speakOnly('สลับมอน. ' + (menuOptions[0].speak || ''));
  }
  if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
  if (typeof focusGame === 'function') focusGame();
}

function selectBattleSwitchPet(index) {
  if (!battleState || mode !== 'battle_switch') return;
  if (index < 0 || index >= petInventory.length) return;
  var pet = petInventory[index];
  if (!pet || pet.hp <= 0) {
    if (typeof speakOnly === 'function') speakOnly('มอนตัวนี้หมดแรง');
    return;
  }
  if (typeof syncPetHpFromBattle === 'function') syncPetHpFromBattle();
  battleState.myPet = {
    name: pet.nick || pet.name,
    level: pet.level,
    element: pet.element,
    atk: pet.atk,
    hp: pet.hp,
    maxHp: pet.maxHp || pet.hp,
    weakness: pet.weakness,
    _srcIndex: index
  };
  battleState.myPoisonTurns = 0;
  battleState.myGuard = false;
  battleState.myAtkBuff = false;
  if (playerData) {
    playerData.lastBattlePetIndex = index;
    if (typeof saveGame === 'function') saveGame();
  }
  playSfx('menu');
  mode = 'battle';
  var log = 'ส่ง ' + battleState.myPet.name + ' เข้าสู่การต่อสู้!\n';
  var counterRes = enemyCounterAttack();
  log += counterRes.text;
  if (typeof syncPetHpFromBattle === 'function') syncPetHpFromBattle();
  if (battleState.myPet.hp <= 0) {
    playSfx('lose');
    finishBattleWithMessage(log + '\nมอนที่สลับเข้ามาหมดแรงทันที!', 'มอนที่สลับเข้ามาหมดแรง');
    return;
  }
  buildBattleOptions();
  menuCursor = 0;
  renderBattleMenu(log.trim(), log.replace(/\n+/g, '. '));
}

(function() {
  if (typeof menuMove !== 'function') return;
  var _mm = menuMove;
  menuMove = function(delta) {
    _mm(delta);
    if (mode === 'battle_switch') {
      var t = '=== สลับมอน ===\n\n';
      menuOptions.forEach(function(opt, i) {
        t += (i === menuCursor ? '▶ ' : '  ') + opt.label + '\n';
      });
      t += '\n↑↓ เลือก · Enter สลับ · Esc ยกเลิก';
      if (typeof announce === 'function') announce(t, false);
      if (menuOptions[menuCursor] && typeof speakOnly === 'function') {
        if (typeof speakMenuItem === 'function') {
          speakMenuItem(menuCursor, menuOptions.length, menuOptions[menuCursor].speak || menuOptions[menuCursor].label, '');
        } else {
          speakOnly(menuOptions[menuCursor].speak || menuOptions[menuCursor].label);
        }
      }
    }
  };
})();
