var _helpPage = 0;
var HELP_PAGES = [
  '=== ควบคุม ===\nลูกศร/WASD เดิน · Enter ยืนยัน · Esc ปิดเมนูหรือยกเลิกนำทาง\nC นำทางร้าน (รวมศูนย์แลกเปลี่ยน) · I คลัง · J สมุดมอน · H สถานะ · B พิกัด · M หน้าถัดไป · O เสียง',
  '=== ร้านและเมือง ===\nC บอกก้าวถัดไปถึงร้าน · Esc ยกเลิกนำทาง\nเข้าเมืองฮีลมอนทั้งหมด · ศูนย์ข้อมูล: เควสรายวัน เควสหลัก สมุดมอน เป้าหมาย ลาน',
  '=== ต่อสู้ ===\nเจอมอนรอสั้น ๆ (Enter ข้ามได้) · จำมอนตัวล่าสุดอัตโนมัติ\nสกิล: ปกติ หนัก ธาตุ พิเศษ(Lv.8+) ป้องกัน · ใช้ยา · สลับมอน · โยนบอล · หนี · แผนที่ 120x120 โซนใหม่มุมแผนที่\nชนะ/จับ/วิวัฒนาการได้ XP ผู้เล่น · ปลดล็อกตามเลเวล · วิวัฒนาการมอน 2 ขั้น · พัก 8 วิหลังสู้'
];

/** สถานะผู้เล่น — shortMode=true = ไม่พูดพิกัด/โซน (ใช้ทั้ง H และปุ่มสถานะมือถือ) */
function showPlayerStatus(shortMode) {
  var pets = (typeof petInventory !== 'undefined') ? petInventory.length : 0;
  var faint = 0;
  if (typeof petInventory !== 'undefined') {
    petInventory.forEach(function(p) { if (p.hp <= 0) faint++; });
  }
  var balls = 0, foods = 0, stones = 0;
  if (playerData && playerData.inventory) {
    var inv = playerData.inventory;
    balls = (inv.pokeball||0)+(inv.greatball||0)+(inv.ultraball||0);
    foods = (inv.food_fire||0)+(inv.food_water||0)+(inv.food_grass||0)+(inv.food_electric||0)+(inv.food_rock||0);
    stones = inv.evo_stone||0;
  }
  var status =
    'สถานะ: ' + (typeof getPlayerLevelText === 'function' ? getPlayerLevelText() + '. ' : '') +
    'เงิน ' + ((playerData && playerData.money) || 0) + ' จี' +
    '. บอล ' + balls + ' อาหาร ' + foods + ' หิน ' + stones +
    '. มอน ' + pets + ' ตัว' + (faint ? ' หมดแรง ' + faint + ' ตัว' : '') +
    '. ชัยชนะลาน ' + ((playerData && playerData.arenaWins) || 0);
  if (!shortMode) {
    var zone = (typeof getZoneName === 'function') ? getZoneName(r, c) : '';
    var guide = (typeof shopGuideTarget !== 'undefined' && shopGuideTarget) ? ('นำทางไป ' + shopGuideTarget.name) : 'ไม่มีเป้าหมายร้าน';
    status += '. พิกัด ' + (r + 1) + ', ' + (c + 1) + '. โซน ' + zone + '. ' + guide;
  }
  if (typeof announce === 'function') announce(status, false);
  if (typeof speakOnly === 'function') speakOnly(status);
  return status;
}

// ============================================================
// Keyboard
// ============================================================
window.addEventListener('keydown', function(e) {
  const code = e.code;
  const key = e.key;

  if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyW","KeyA","KeyS","KeyD"].includes(code)) {
    e.preventDefault();
  }
  startBGM();

  if (mode === 'explore') {
    if (code === 'Escape') {
      e.preventDefault();
      // ถ้ากำลังนำทางร้าน → ยกเลิกนำทาง
      if (typeof shopGuideTarget !== 'undefined' && shopGuideTarget) {
        var nm = shopGuideTarget.name;
        shopGuideTarget = null;
        announce('ยกเลิกนำทางไป' + nm, false);
        if (typeof speakOnly === 'function') speakOnly('ยกเลิกนำทาง');
      }
      return;
    }
    if (code === 'ArrowUp' || code === 'KeyW') move(-1, 0);
    else if (code === 'ArrowDown' || code === 'KeyS') move(1, 0);
    else if (code === 'ArrowLeft' || code === 'KeyA') move(0, -1);
    else if (code === 'ArrowRight' || code === 'KeyD') move(0, 1);
    else if (code === 'Enter') tryInteract();
    else if (code === 'KeyB') checkCurrentPosition();
    else if (code === 'KeyC') trackShops();
    else if (code === 'KeyI') {
      // เหมือนปุ่ม O: เปิดกระเป๋า (ถ้าเปิดอยู่แล้วกด I ซ้ำ = ปิด กลับเดิน)
      if (mode === 'inventory' || mode === 'inventory_action' || mode === 'inventory_feed_select' || mode === 'inventory_evo_select' || mode === 'inventory_nick') {
        if (typeof returnToExplore === 'function') returnToExplore('ปิดกระเป๋า พร้อมเดิน');
        else { mode = 'explore'; announce('ปิดกระเป๋า'); }
      } else if (typeof showInventory === 'function') {
        showInventory();
      }
    }
    else if (code === 'KeyM') {
      _helpPage = (_helpPage || 0) % HELP_PAGES.length;
      announce(HELP_PAGES[_helpPage] + '\n\n(หน้า ' + (_helpPage + 1) + '/' + HELP_PAGES.length + ' กด M หน้าถัดไป)\nกด O ตั้งค่าเสียง');
      if (typeof speakOnly === 'function') speakOnly(HELP_PAGES[_helpPage]);
      _helpPage = (_helpPage + 1) % HELP_PAGES.length;
    }
    else if (code === 'KeyO') {
      if (typeof openSoundSettings === 'function') openSoundSettings();
    }
    else if (code === 'KeyJ') {
      if (typeof showPokedex === 'function') showPokedex();
    }
    else if (code === 'KeyH') {
      if (typeof showPlayerStatus === 'function') showPlayerStatus(true); // สั้น: ไม่รวมพิกัด (พิกัดใช้ B / ปุ่มพิกัด)
    }
  }
  else if (mode === 'shop' || mode === 'catch_select' || mode === 'arena_select' || mode === 'battle' || mode === 'inventory' || mode === 'inventory_action' || mode === 'inventory_feed_select' || mode === 'inventory_evo_select' || mode === 'inventory_nick' || mode === 'settings' || mode === 'encounter_wait' || mode === 'battle_result' || mode === 'info_center' || mode === 'pokedex' || mode === 'battle_switch' || mode === 'trade' || mode === 'trade_pet_select') {
    if (mode === 'settings' && (key === '+' || key === '=' || code === 'NumpadAdd')) {
      e.preventDefault();
      if (typeof adjustSelectedSound === 'function') adjustSelectedSound(1);
      return;
    }
    if (mode === 'settings' && (key === '-' || key === '_' || code === 'NumpadSubtract')) {
      e.preventDefault();
      if (typeof adjustSelectedSound === 'function') adjustSelectedSound(-1);
      return;
    }

    if (mode === 'battle_result') {
      e.preventDefault();
      return;
    }
    // encounter_wait: อนุญาต Enter (ข้ามรอ) และ Esc (หนี) เท่านั้น
    if (mode === 'encounter_wait') {
      if (code === 'Enter') {
        e.preventDefault();
        handleConfirm();
      } else if (code === 'Escape') {
        handleEsc();
      } else {
        e.preventDefault();
      }
      return;
    }
    if (code === 'ArrowUp' || code === 'KeyW') {
      menuMove(-1);
      e.preventDefault();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      menuMove(1);
      e.preventDefault();
    } else if (code === 'ArrowLeft' || code === 'KeyA') {
      menuMove(-1);
      e.preventDefault();
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      menuMove(1);
      e.preventDefault();
    } else if (code === 'Enter') {
      e.preventDefault();
      handleConfirm();
    } else if (code === 'Escape') {
      handleEsc();
    } else if (code === 'KeyI') {
      e.preventDefault();
      if (mode === 'inventory' || mode === 'inventory_action' || mode === 'inventory_feed_select' || mode === 'inventory_evo_select') {
        if (typeof returnToExplore === 'function') returnToExplore('ปิดกระเป๋า พร้อมเดิน');
        else handleEsc();
      } else if (typeof showInventory === 'function') {
        showInventory();
      }
    } else if (code === 'KeyC') {
      e.preventDefault();
      if (typeof trackShops === 'function') trackShops();
    } else if (code === 'KeyB') {
      e.preventDefault();
      if (typeof rereadCurrentMenuItem === 'function') rereadCurrentMenuItem();
    }
  }
});

function handleConfirm() {
  if (mode === 'shop') {
    if (menuOptions[menuCursor]) buy(menuOptions[menuCursor].id);
    const inv = playerData.inventory;
    menuOptions.forEach(function(opt) {
      if (opt.id === 'pokeball') { opt.label = 'Pokeball ธรรมดา  ' + SHOP_ITEMS.pokeball.price + 'G  (มี ' + (inv.pokeball||0) + ')'; opt.speak = 'Pokeball ธรรมดา ราคา ' + SHOP_ITEMS.pokeball.price + ' จี มี ' + (inv.pokeball||0) + ' ลูก'; }
      if (opt.id === 'greatball') { opt.label = 'Great Ball       ' + SHOP_ITEMS.greatball.price + 'G  (มี ' + (inv.greatball||0) + ')'; opt.speak = 'Great Ball ราคา ' + SHOP_ITEMS.greatball.price + ' จี มี ' + (inv.greatball||0) + ' ลูก'; }
      if (opt.id === 'ultraball') { opt.label = 'Ultra Ball       ' + SHOP_ITEMS.ultraball.price + 'G  (มี ' + (inv.ultraball||0) + ')'; opt.speak = 'Ultra Ball ราคา ' + SHOP_ITEMS.ultraball.price + ' จี มี ' + (inv.ultraball||0) + ' ลูก'; }
      if (opt.id === 'food_fire') { opt.label = 'อาหารธาตุไฟ      ' + PET_FOODS.food_fire.price + 'G  (มี ' + (inv.food_fire||0) + ')'; opt.speak = 'อาหารธาตุไฟ ราคา ' + PET_FOODS.food_fire.price + ' จี มี ' + (inv.food_fire||0) + ' ชิ้น'; }
      if (opt.id === 'food_water') { opt.label = 'อาหารธาตุน้ำ     ' + PET_FOODS.food_water.price + 'G  (มี ' + (inv.food_water||0) + ')'; opt.speak = 'อาหารธาตุน้ำ ราคา ' + PET_FOODS.food_water.price + ' จี มี ' + (inv.food_water||0) + ' ชิ้น'; }
      if (opt.id === 'food_grass') { opt.label = 'อาหารธาตุพืช     ' + PET_FOODS.food_grass.price + 'G  (มี ' + (inv.food_grass||0) + ')'; opt.speak = 'อาหารธาตุพืช ราคา ' + PET_FOODS.food_grass.price + ' จี มี ' + (inv.food_grass||0) + ' ชิ้น'; }
      if (opt.id === 'food_electric') { opt.label = 'อาหารธาตุไฟฟ้า ' + PET_FOODS.food_electric.price + 'G  (มี ' + (inv.food_electric||0) + ')'; opt.speak = 'อาหารธาตุไฟฟ้า ราคา ' + PET_FOODS.food_electric.price + ' จี มี ' + (inv.food_electric||0) + ' ชิ้น'; }
      if (opt.id === 'food_rock') { opt.label = 'อาหารธาตุหิน     ' + PET_FOODS.food_rock.price + 'G  (มี ' + (inv.food_rock||0) + ')'; opt.speak = 'อาหารธาตุหิน ราคา ' + PET_FOODS.food_rock.price + ' จี มี ' + (inv.food_rock||0) + ' ชิ้น'; }
      if (opt.id === 'evo_stone') { opt.label = 'หินวิวัฒนาการ  ' + SPECIAL_SHOP.evo_stone.price + 'G  (มี ' + (inv.evo_stone||0) + ')'; opt.speak = 'หินวิวัฒนาการ ราคา ' + SPECIAL_SHOP.evo_stone.price + ' จี มี ' + (inv.evo_stone||0) + ' ก้อน'; }
    });
    renderMenu(menuTitle || 'ร้านค้า', 'ลูกศรขึ้น/ลง เลือก | Enter ซื้อ | Esc กลับ');
  } else if (mode === 'encounter_wait') {
    // Enter = ข้ามเวลารอ ไปเลือกมอนทันที (Esc ยังหนีได้)
    if (window._encounterWaitTimer) {
      clearTimeout(window._encounterWaitTimer);
      window._encounterWaitTimer = null;
    }
    if (typeof window._openEncounterSelect === 'function') {
      window._openEncounterSelect();
    } else {
      returnToExplore('คุณหนีจากสัตว์ป่า');
    }
  } else if (mode === 'catch_select') {
    if (menuOptions[menuCursor]) selectBattlePet(menuOptions[menuCursor].id);
  } else if (mode === 'arena_select') {
    if (menuOptions[menuCursor]) selectArenaPet(menuOptions[menuCursor].id);
  } else if (mode === 'battle') {
    if (menuOptions[menuCursor]) doSkill(menuOptions[menuCursor].id);
    // ไม่เรียก endBattleToExplore ทันที — finishBattleWithMessage จัดการรอ 3 วิเอง
  } else if (mode === 'inventory') {
    openInvActionMenu();
  } else if (mode === 'inventory_action') {
    const act = menuOptions[menuCursor] && menuOptions[menuCursor].id;
    if (act === 'feed') { feedPet(selectedPetIndex); if (typeof returnToExplore === 'function') returnToExplore('ให้อาหารแล้ว พร้อมเดิน'); else showInventory(); }
    else if (act === 'evolve') { evolvePet(selectedPetIndex); if (typeof returnToExplore === 'function') returnToExplore('วิวัฒนาการแล้ว พร้อมเดิน'); else showInventory(); }
    else if (act === 'nick') { setPetNick(selectedPetIndex); }
    else if (act === 'sell') { sellPet(selectedPetIndex); if (typeof returnToExplore === 'function') returnToExplore('ขายแล้ว พร้อมเดิน'); else showInventory(); }
    else { if (typeof returnToExplore === 'function') returnToExplore('ปิดกระเป๋า พร้อมเดิน'); else showInventory(); }
  } else if (mode === 'inventory_feed_select') {
    if (menuOptions[menuCursor]) {
      feedPet(menuOptions[menuCursor].id);
      if (typeof returnToExplore === 'function') returnToExplore('ให้อาหารแล้ว พร้อมเดิน');
      else showInventory();
    }
  } else if (mode === 'inventory_evo_select') {
    if (menuOptions[menuCursor]) {
      evolvePet(menuOptions[menuCursor].id);
      if (typeof returnToExplore === 'function') returnToExplore('วิวัฒนาการแล้ว พร้อมเดิน');
      else showInventory();
    }
  } else if (mode === 'inventory_nick') {
    if (typeof handleNickConfirm === 'function') handleNickConfirm();
  } else if (mode === 'battle_switch') {
    if (menuOptions[menuCursor] && typeof selectBattleSwitchPet === 'function') {
      selectBattleSwitchPet(menuOptions[menuCursor].id);
    }
  } else if (mode === 'info_center') {
    if (typeof handleInfoCenterConfirm === 'function') handleInfoCenterConfirm();
  } else if (mode === 'pokedex') {
    // แค่ดู ไม่ต้องยืนยัน
    if (typeof speakOnly === 'function' && menuOptions[menuCursor]) speakOnly(menuOptions[menuCursor].speak || menuOptions[menuCursor].label);
  } else if (mode === 'trade') {
    if (typeof handleTradeConfirm === 'function') handleTradeConfirm();
  } else if (mode === 'trade_pet_select') {
    if (typeof confirmTradePet === 'function') confirmTradePet();
  } else if (mode === 'settings') {
    if (typeof adjustSelectedSound === 'function') adjustSelectedSound(1);
  } else if (mode === 'explore') {
    tryInteract();
  }
}

function returnToExplore(msg) {
  if (typeof lastShopNotice !== 'undefined') lastShopNotice = '';
  if (typeof shopGuideTarget !== 'undefined') shopGuideTarget = null;
  mode = 'explore';
  battleState = null;
  menuOptions = [];
  menuCursor = 0;
  menuTitle = '';
  selectedPetIndex = -1;

  // ปิดแผงรายการ / แผงเสียง ทันที
  if (typeof hideA11yList === 'function') hideA11yList();
  if (typeof closeVolumePanel === 'function') {
    try { closeVolumePanel(); } catch (e) {}
  }
  if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
  if (typeof saveGame === 'function') saveGame();

  var spoken = msg ? (String(msg).indexOf('พร้อมเดิน') >= 0 ? msg : (msg + ' พร้อมเดิน')) : 'พร้อมเดิน';
  announce(msg || 'กลับสู่โหมดสำรวจ', false);
  if (typeof speakOnly === 'function') speakOnly(spoken);

  // โฟกัสกลับเกมทันที + ซ้ำอีกครั้ง กันโฟกัสค้างที่ปุ่มเมนู
  if (typeof focusGame === 'function') {
    focusGame();
    setTimeout(focusGame, 30);
    setTimeout(focusGame, 100);
    setTimeout(focusGame, 250);
  }
}

function handleEsc() {
  if (mode === 'settings') {
    if (typeof closeVolumePanel === 'function') closeVolumePanel();
    if (typeof returnToExplore === 'function') {
      returnToExplore('ปิดตั้งค่าเสียง');
      return;
    }
    mode = 'explore';
    if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
    if (typeof focusGame === 'function') {
      focusGame();
      setTimeout(focusGame, 50);
    }
    announce('ปิดตั้งค่าเสียง', false);
    if (typeof speakOnly === 'function') speakOnly('ปิดตั้งค่าเสียง');
  } else if (mode === 'battle_switch') {
    mode = 'battle';
    if (typeof buildBattleOptions === 'function') buildBattleOptions();
    menuCursor = 0;
    if (typeof renderBattleMenu === 'function') renderBattleMenu('ยกเลิกสลับมอน', 'ยกเลิกสลับมอน');
  } else if (mode === 'info_center' || mode === 'pokedex') {
    if (typeof returnToExplore === 'function') returnToExplore('ปิดเมนู พร้อมเดิน');
  } else if (mode === 'inventory' || mode === 'inventory_action' || mode === 'inventory_feed_select' || mode === 'inventory_evo_select' || mode === 'inventory_nick') {
    // เหมือนปิดตั้งค่าเสียง (O): ปิดกระเป๋า กลับหน้าเกมเดินได้ทันที
    if (typeof hideA11yList === 'function') hideA11yList();
    returnToExplore('ปิดกระเป๋า พร้อมเดิน');
  } else if (mode === 'encounter_wait') {
    // Esc = หนีจากสัตว์ป่า
    if (window._encounterWaitTimer) {
      clearTimeout(window._encounterWaitTimer);
      window._encounterWaitTimer = null;
    }
    window._openEncounterSelect = null;
    returnToExplore('คุณหนีจากสัตว์ป่า');
  } else if (mode === 'catch_select') {
    if (typeof endBattleToExplore === 'function') endBattleToExplore();
    else { returnToExplore('คุณหนีจากสัตว์ป่า'); return; }
    if (typeof focusGame === 'function') {
      focusGame();
      setTimeout(focusGame, 50);
    }
    announce('คุณหนีจากสัตว์ป่า', false);
    if (typeof speakOnly === 'function') speakOnly('คุณหนีจากสัตว์ป่า');
  } else if (mode === 'battle') {
    doSkill('flee');
  } else if (mode === 'trade' || mode === 'trade_pet_select') {
    if (mode === 'trade_pet_select') {
      mode = 'trade';
      if (typeof buildTradeMenu === 'function') buildTradeMenu();
      if (typeof renderTradeMenu === 'function') renderTradeMenu(false);
    } else {
      if (typeof hideA11yList === 'function') hideA11yList();
      returnToExplore('ปิดศูนย์แลกเปลี่ยน พร้อมเดิน');
    }
  } else if (mode === 'shop') {
    if (typeof hideA11yList === 'function') hideA11yList();
    returnToExplore('ปิดร้าน พร้อมเดิน');
  } else if (mode === 'arena_select') {
    if (typeof hideA11yList === 'function') hideA11yList();
    returnToExplore('ปิดลานประลอง พร้อมเดิน');
  } else if (mode !== 'explore') {
    returnToExplore('กลับสู่โหมดสำรวจ พร้อมเดิน');
  }
}
