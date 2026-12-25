// ============================================================
// 5. ค้นหาสัตว์ป่า
// ============================================================
function startSearch(fromRandom) {
  if (mode !== 'explore') return;
  const zoneName = getZoneName(r, c);
  const catchZone = getCatchZone(zoneName);

  if (!catchZone) {
    if (!fromRandom) {
      announce("เมืองหลวงเป็นเขตปลอดภัย\nไม่สามารถจับหรือต่อสู้ได้ที่นี่\nออกไปนอกเมืองก่อน");
    }
    return;
  }

  let level   = Math.floor(Math.random() * (catchZone.levelMax - catchZone.levelMin + 1)) + catchZone.levelMin;
  const name    = catchZone.names[Math.floor(Math.random() * catchZone.names.length)];
  const element = catchZone.elements[Math.floor(Math.random() * catchZone.elements.length)];
  // ปรับให้สู้ประมาณ 2 รอบ: HP สูงขึ้น / ATK ปานกลาง
  let atk     = level * 6 + Math.floor(Math.random() * 8) + 14;
  let hp      = level * 14 + Math.floor(Math.random() * 16) + 40;

  // มอนหายาก (~8%): สเตตัสสูงขึ้น + จับยากขึ้นเล็กน้อย + ขายแพงขึ้น
  var rareChance = (typeof BALANCE !== "undefined" && BALANCE.rareBaseChance != null) ? BALANCE.rareBaseChance : 0.07;
  if (typeof hasUnlock === 'function') {
    if (hasUnlock('rare_bonus')) rareChance += 0.05;
    if (hasUnlock('legend_hunter')) rareChance += 0.04;
  }
  if (playerData && playerData.rareBoostSteps > 0) rareChance += 0.15;
  // โซนยากเจอหายากง่ายขึ้นเล็กน้อย
  var zn = catchZone.name || '';
  if (zn.indexOf('ภูเขา') >= 0 || zn.indexOf('ซาก') >= 0 || zn.indexOf('ทะเลทราย') >= 0) rareChance += 0.03;
  if (zn.indexOf('น้ำแข็ง') >= 0 || zn.indexOf('หิมะ') >= 0) rareChance += 0.04;
  var isRare = Math.random() < rareChance;
  if (isRare) {
    atk = Math.floor(atk * 1.35) + 6;
    hp = Math.floor(hp * 1.4) + 12;
    level = Math.min(level + 3, catchZone.levelMax + 4);
  }

  const enemy = {
    name: name, level: level, element: element, atk: atk, hp: hp, maxHp: hp,
    weakness: ELEMENT_WEAKNESS[element] || 'น้ำ',
    sellPrice: level * 40 + 80 + (isRare ? 120 : 0),
    zoneName: catchZone.name,
    evolved: false,
    isRare: isRare
  };

  playSfx('encounter');
  if (typeof markMonSeen === 'function') markMonSeen(enemy.name);

  battleState = { myPet: null, enemy: enemy, isWild: true, canCatch: true };

  // โหมดรอสั้น ๆ ก่อนเปิดหน้าเลือกมอน (กันกดพลาด) — กด Enter เพื่อข้ามได้ทันที
  mode = 'encounter_wait';
  menuOptions = [];
  menuCursor = 0;
  if (typeof hideA11yList === 'function') hideA11yList();
  if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();

  var rareTag = isRare ? ' ★หายาก★' : '';
  var intro =
    (isRare ? '★★ มอนหายากปรากฏ! ★★\n' : '') +
    (fromRandom ? '!! สัตว์ป่าโผล่มา !!' : 'พบสัตว์ป่า') +
    '\n' + name + ' Lv.' + level + ' (' + element + ')' + rareTag + '!' +
    '\nATK ' + atk + ' | HP ' + hp +
    (isRare ? '\n(จับได้จะได้โบนัสพิเศษ + ฉายา)' : '') +
    '\n\nรอสักครู่ หรือกด Enter เพื่อเลือกมอนทันที · Esc หนี';
  announce(intro, false);
  if (typeof speakOnly === 'function') {
    speakOnly((isRare ? 'พบมอนหายากพิเศษ! ' : '') + 'พบศัตรู ' + name + ' เลเวล ' + level + ' ธาตุ' + element + '. กด Enter เพื่อเลือกมอนทันที หรือรอสักครู่');
  }
  if (isRare && typeof progressDaily === 'function') {
    progressDaily('rare', { amount: 1, silent: true });
  }

  if (window._encounterWaitTimer) {
    clearTimeout(window._encounterWaitTimer);
    window._encounterWaitTimer = null;
  }

  // เปิดหน้าเลือกมอน — ใช้ทั้งตอนหมดเวลาและตอนผู้เล่นกดข้าม
  window._openEncounterSelect = function() {
    window._encounterWaitTimer = null;
    window._openEncounterSelect = null;
    if (mode !== 'encounter_wait' || !battleState || !battleState.enemy) return;

    if (petInventory.length === 0) {
      mode = 'battle';
      showBattleUI('คุณยังไม่มีสัตว์เลี้ยง\nใช้การโยนบอลเพื่อจับตัวแรก!');
      return;
    }

    var en = battleState.enemy;
    mode = 'catch_select';
    menuTitle =
      (fromRandom ? '!! สัตว์ป่าโผล่มา !!' : 'พบสัตว์ป่า') +
      '\n' + en.name + ' Lv.' + en.level + ' (' + en.element + ')!\nATK ' + en.atk + ' | HP ' + en.hp;
    menuOptions = petInventory.map(function(p, i) {
      var disp = p.nick ? (p.nick + '/' + p.name) : p.name;
      return {
        id: i,
        label: disp + ' Lv.' + p.level + ' (' + p.element + ') ATK' + p.atk + ' HP' + p.hp + '/' + (p.maxHp || p.hp),
        speak: (p.nick || p.name) + '. เลเวล ' + p.level + '. ธาตุ' + p.element + '. โจมตี ' + p.atk + '. เลือด ' + p.hp
      };
    });
    var last = (playerData && typeof playerData.lastBattlePetIndex === 'number') ? playerData.lastBattlePetIndex : 0;
    if (last < 0 || last >= menuOptions.length) last = 0;
    if (petInventory[last] && petInventory[last].hp <= 0) {
      for (var li = 0; li < petInventory.length; li++) {
        if (petInventory[li].hp > 0) { last = li; break; }
      }
    }
    menuCursor = last;
    renderPetSelectMenu(menuTitle);
    if (typeof openMenuLikeBag === 'function') {
      openMenuLikeBag('เลือกมอนของเรา');
    } else if (typeof focusGame === 'function') {
      focusGame();
    }
    if (typeof speakOnly === 'function') {
      speakOnly('เลือกมอนของเรา. ' + (menuOptions[menuCursor] ? menuOptions[menuCursor].speak : (menuOptions[0] ? menuOptions[0].speak : '')));
    }
  };

  window._encounterWaitTimer = setTimeout(function() {
    if (typeof window._openEncounterSelect === 'function') window._openEncounterSelect();
  }, 2500);
}

function renderPetSelectMenu(title) {
  let t = (title || menuTitle || 'เลือกสัตว์เลี้ยง') + '\n\n';
  menuOptions.forEach(function(opt, i) {
    const mark = (i === menuCursor ? '▶ ' : '  ');
    t += mark + opt.label + '\n\n';
  });
  t += 'ลูกศรขึ้น/ลง เลือก | Enter ยืนยัน | Esc ยกเลิก';
  announce(t, false);
  if (menuOptions[menuCursor]) {
    var line = menuOptions[menuCursor].speak || menuOptions[menuCursor].label;
    if (typeof speakMenuItem === 'function') {
      speakMenuItem(menuCursor, menuOptions.length, line, title ? 'เลือกมอน' : '');
    } else {
      speakOnly((menuCursor + 1) + ' จาก ' + menuOptions.length + '. ' + line);
    }
  }
  if (typeof syncA11yList === 'function') syncA11yList('เลือกมอนของเรา', false);
}




function selectBattlePet(index) {
  if (index < 0 || index >= petInventory.length) return;
  const pet = petInventory[index];
  if (pet.hp <= 0) {
    announce(pet.name + ' หมดแรง ให้อาหารหรือเข้าเมืองเพื่อฮีลก่อน');
    return;
  }
  if (playerData) {
    playerData.lastBattlePetIndex = index;
    if (typeof saveGame === 'function') saveGame();
  }
  battleState.myPet = {
    name: pet.nick || pet.name, level: pet.level, element: pet.element,
    atk: pet.atk, hp: pet.hp, maxHp: pet.maxHp || pet.hp,
    weakness: pet.weakness,
    _srcIndex: index
  };
  mode = 'battle';
  showBattleUI();
}
