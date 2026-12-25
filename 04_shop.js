// ============================================================
// 4. ร้านค้า
// ============================================================
let lastShopNotice = '';

// เปิดเมนูแบบเดียวกับกระเป๋า (I): ไม่ดึงโฟกัสไปลิสต์บนเดสก์ท็อป, Esc กลับเดินได้ทันที
function openMenuLikeBag(title) {
  if (typeof hideA11yList === 'function') hideA11yList();
  if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
  var touch = (typeof isTouchDevice === 'function') && isTouchDevice();
  if (touch && typeof syncA11yList === 'function') {
    syncA11yList(title || menuTitle || 'รายการ', true);
  }
  if (typeof focusGame === 'function') {
    focusGame();
    setTimeout(focusGame, 30);
  }
}

function openShopById(shopId) {
  const inv = playerData.inventory;
  menuCursor = 0;
  lastShopNotice = '';

  if (shopId === 'info_center') {
    openInfoCenter();
    return;
  }
  if (shopId === 'arena') {
    startArenaFromCity();
    return;
  }

  mode = 'shop';
  playSfx('shop_open');

  if (shopId === 'ball_shop') {
    menuOptions = [
      { id: 'pokeball', label: 'Pokeball ธรรมดา  ' + SHOP_ITEMS.pokeball.price + 'G  (มี ' + (inv.pokeball||0) + ')', speak: 'Pokeball ธรรมดา ราคา ' + SHOP_ITEMS.pokeball.price + ' จี มี ' + (inv.pokeball||0) + ' ลูก' },
      { id: 'greatball', label: 'Great Ball       ' + SHOP_ITEMS.greatball.price + 'G  (มี ' + (inv.greatball||0) + ')', speak: 'Great Ball ราคา ' + SHOP_ITEMS.greatball.price + ' จี มี ' + (inv.greatball||0) + ' ลูก' },
      { id: 'ultraball', label: 'Ultra Ball       ' + SHOP_ITEMS.ultraball.price + 'G  (มี ' + (inv.ultraball||0) + ')', speak: 'Ultra Ball ราคา ' + SHOP_ITEMS.ultraball.price + ' จี มี ' + (inv.ultraball||0) + ' ลูก' }
    ];
    menuTitle = 'ร้านลูกบอล';
  } else if (shopId === 'food_shop') {
    menuOptions = [
      { id: 'food_fire', label: 'อาหารธาตุไฟ      ' + PET_FOODS.food_fire.price + 'G  (มี ' + (inv.food_fire||0) + ')', speak: 'อาหารธาตุไฟ ราคา ' + PET_FOODS.food_fire.price + ' จี มี ' + (inv.food_fire||0) + ' ชิ้น' },
      { id: 'food_water', label: 'อาหารธาตุน้ำ     ' + PET_FOODS.food_water.price + 'G  (มี ' + (inv.food_water||0) + ')', speak: 'อาหารธาตุน้ำ ราคา ' + PET_FOODS.food_water.price + ' จี มี ' + (inv.food_water||0) + ' ชิ้น' },
      { id: 'food_grass', label: 'อาหารธาตุพืช     ' + PET_FOODS.food_grass.price + 'G  (มี ' + (inv.food_grass||0) + ')', speak: 'อาหารธาตุพืช ราคา ' + PET_FOODS.food_grass.price + ' จี มี ' + (inv.food_grass||0) + ' ชิ้น' },
      { id: 'food_electric', label: 'อาหารธาตุไฟฟ้า ' + PET_FOODS.food_electric.price + 'G  (มี ' + (inv.food_electric||0) + ')', speak: 'อาหารธาตุไฟฟ้า ราคา ' + PET_FOODS.food_electric.price + ' จี มี ' + (inv.food_electric||0) + ' ชิ้น' },
      { id: 'food_rock', label: 'อาหารธาตุหิน     ' + PET_FOODS.food_rock.price + 'G  (มี ' + (inv.food_rock||0) + ')', speak: 'อาหารธาตุหิน ราคา ' + PET_FOODS.food_rock.price + ' จี มี ' + (inv.food_rock||0) + ' ชิ้น' }
    ];
    menuTitle = 'ร้านอาหารสัตว์';
  } else if (shopId === 'evo_shop') {
    menuOptions = [
      { id: 'evo_stone', label: 'หินวิวัฒนาการ  ' + SPECIAL_SHOP.evo_stone.price + 'G  (มี ' + (inv.evo_stone||0) + ')', speak: 'หินวิวัฒนาการ ราคา ' + SPECIAL_SHOP.evo_stone.price + ' จี มี ' + (inv.evo_stone||0) + ' ก้อน' }
    ];
    menuTitle = 'ร้านหินวิวัฒนาการ';
  } else {
    return;
  }

  renderMenu(menuTitle, 'ลูกศรขึ้น/ลง เลือก | Enter ซื้อ | Esc ปิดร้าน (กลับไปเดิน)', true);
  openMenuLikeBag(menuTitle);
}

function renderMenu(title, hint, isOpen) {
  let t = title + "\n";
  if (lastShopNotice) {
    t += "[" + lastShopNotice + "]\n";
  }
  t += "\n";
  menuOptions.forEach(function(opt, i) {
    const mark = (i === menuCursor ? "▶ " : "  ");
    t += mark + opt.label + "\n\n";
  });
  t += (hint || "ลูกศรขึ้น/ลง เลือก | Enter ยืนยัน | Esc กลับ");
  // แสดงทั้งเมนูบนจอ ไม่อ่านทั้งก้อน
  announce(t, false);
  if (!menuOptions[menuCursor]) return;
  var opt = menuOptions[menuCursor];
  var itemText = opt.speak || opt.label;
  var prefix = '';
  if (lastShopNotice && !isOpen) prefix = lastShopNotice;
  else if (isOpen) prefix = title;
  if (typeof speakMenuItem === 'function') {
    speakMenuItem(menuCursor, menuOptions.length, itemText, prefix);
  } else {
    speakOnly((prefix ? prefix + '. ' : '') + (menuCursor + 1) + ' จาก ' + menuOptions.length + '. ' + itemText);
  }
  if (typeof syncA11yList === 'function') {
    var touch = (typeof isTouchDevice === 'function') && isTouchDevice();
    // เดสก์ท็อป: ไม่บังคับโฟกัสลิสต์ (เหมือนกระเป๋า) — มือถือโชว์แผงแตะได้
    syncA11yList(title || menuTitle || 'ร้านค้า', touch && !!isOpen);
  }
}

function menuMove(delta) {
  if (!menuOptions.length) return;

  // ในโหมดกระเป๋า ให้ข้าม separator อัตโนมัติ
  if (mode === 'inventory') {
    let tries = 0;
    do {
      menuCursor = (menuCursor + delta + menuOptions.length) % menuOptions.length;
      tries++;
    } while (menuOptions[menuCursor] && menuOptions[menuCursor].kind === 'separator' && tries < menuOptions.length);
  } else {
    menuCursor = (menuCursor + delta + menuOptions.length) % menuOptions.length;
  }

  playSfx('menu');
  if (mode === 'shop') {
    lastShopNotice = '';
    renderMenu(menuTitle || 'ร้านค้า', 'ลูกศรขึ้น/ลง เลือก | Enter ซื้อ | Esc กลับ');
  } else if (mode === 'inventory') {
    renderInventoryMenu();
  } else if (mode === 'catch_select' || mode === 'arena_select') {
    renderPetSelectMenu(mode === 'arena_select' ? 'ลานประลอง — เลือกสัตว์' : 'เลือกสัตว์เลี้ยงเข้าต่อสู้');
  } else if (mode === 'battle') {
    renderBattleMenu();
  } else if (mode === 'inventory_action') {
    renderInvActionMenu();
  } else if (mode === 'inventory_feed_select') {
    renderFeedSelectMenu();
  } else if (mode === 'inventory_evo_select') {
    renderEvoSelectMenu();
  } else if (mode === 'info_center') {
    renderInfoCenterMenu(false);
  } else if (mode === 'pokedex') {
    renderPokedexMenu(false);
  } else if (mode === 'inventory_nick') {
    if (typeof renderNickMenu === 'function') renderNickMenu();
  } else if (mode === 'settings') {
    renderSoundSettings();
  } else if (mode === 'trade' && typeof renderTradeMenu === 'function') {
    renderTradeMenu(false);
  } else if (mode === 'trade_pet_select' && typeof renderTradePetSelect === 'function') {
    renderTradePetSelect(false);
  }
  if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
  if (typeof syncA11yList === 'function') {
    var ttl = menuTitle || (mode === 'inventory' ? 'กระเป๋า' : 'รายการ');
    syncA11yList(ttl, false);
  }
}

function shopPrice(basePrice, itemKey) {
  var price = basePrice;
  if (typeof hasUnlock === 'function') {
    if (hasUnlock('shop_discount')) price = Math.floor(price * 0.9);
    if (itemKey === 'evo_stone' && hasUnlock('stone_bonus')) price = Math.floor(price * 0.9);
  }
  // พ่อค้าลดราคาจากเหตุการณ์เดิน
  if (playerData && playerData.merchantDiscountSteps > 0) {
    price = Math.floor(price * 0.85);
  }
  return price;
}

function refreshShopOptionLabels() {
  if (mode !== 'shop' || !menuOptions) return;
  const inv = playerData.inventory || {};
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
}

function buy(itemKey) {
  if (mode !== 'shop') return;
  const item = SHOP_ITEMS[itemKey] || PET_FOODS[itemKey] || SPECIAL_SHOP[itemKey];
  if (!item) return;
  var price = shopPrice(item.price, itemKey);
  if (playerData.money < price) {
    playSfx('no_money');
    lastShopNotice = "เงินไม่พอ! ต้องการ " + price + " G (มี " + playerData.money + " G)";
    refreshShopOptionLabels();
    renderMenu(menuTitle || 'ร้านค้า', 'ลูกศรขึ้น/ลง เลือก | Enter ซื้อ | Esc ปิดร้าน (กลับไปเดิน)');
    return;
  }
  playerData.money -= price;
  playerData.inventory[itemKey] = (playerData.inventory[itemKey] || 0) + 1;
  saveGame();
  updateStatusBar();
  playSfx('buy');
  var disc = (price < item.price) ? (' (ลดจาก ' + item.price + ')') : '';
  lastShopNotice = "ซื้อ " + item.name + " สำเร็จ! (-" + price + " G)" + disc + " เงินเหลือ " + playerData.money + " G";
  refreshShopOptionLabels();
  renderMenu(menuTitle || 'ร้านค้า', 'ลูกศรขึ้น/ลง เลือก | Enter ซื้อ | Esc กลับ');
}


// ===== ศูนย์ข้อมูล: เควส / สมุดมอน / เซฟ / ฉากจบ =====
function openInfoCenter() {
  mode = 'info_center';
  menuCursor = 0;
  menuTitle = 'ศูนย์ข้อมูล';
  buildInfoCenterOptions();
  if (typeof playSfx === 'function') playSfx('shop_open');
  renderInfoCenterMenu(true);
  openMenuLikeBag('ศูนย์ข้อมูล');
}

function buildInfoCenterOptions() {
  var qs = playerData.questStep || 0;
  var questLabel = 'ดู/รับเควสหลัก';
  if (qs < 1) questLabel = 'รับเควสหลัก';
  else if (playerData.gameCleared) questLabel = 'เควสหลัก (เคลียร์แล้ว)';
  else questLabel = 'ดูความคืบหน้าเควส';

  var dailyDone = 0, dailyTotal = 0;
  if (typeof ensureDailyQuests === 'function') ensureDailyQuests();
  if (playerData.daily && playerData.daily.quests) {
    dailyTotal = playerData.daily.quests.length;
    playerData.daily.quests.forEach(function(q) { if (q.done || q.claimed) dailyDone++; });
  }
  var weeklyLabel = 'ความท้าทายรายสัปดาห์';
  if (typeof ensureWeeklyChallenge === 'function') ensureWeeklyChallenge();
  if (playerData.weekly && playerData.weekly.quest) {
    var wq = playerData.weekly.quest;
    if (wq.claimed) weeklyLabel = 'รายสัปดาห์ (รับแล้ว)';
    else if (wq.done) weeklyLabel = 'รายสัปดาห์ (สำเร็จ! กดรับ)';
    else weeklyLabel = 'รายสัปดาห์ (' + (wq.progress||0) + '/' + wq.target + ')';
  }
  menuOptions = [
    { id: 'daily', label: 'เควสรายวัน (' + dailyDone + '/' + dailyTotal + ')' + ((playerData.dailyStreak||0) ? ' สตรีค'+playerData.dailyStreak : ''), speak: 'เควสรายวัน' },
    { id: 'weekly', label: weeklyLabel, speak: 'ความท้าทายรายสัปดาห์' },
    { id: 'quest', label: questLabel, speak: questLabel },
    { id: 'dex', label: 'สมุดมอน (พบ ' + (typeof countDex==='function'?countDex('seen'):0) + ' จับ ' + (typeof countDex==='function'?countDex('caught'):0) + ')', speak: 'สมุดมอน' },
    { id: 'dex_reward', label: 'รางวัลสมุดมอน / ฉายา', speak: 'รางวัลสมุดมอนและฉายา' },
    { id: 'goals', label: 'เป้าหมายฝึกมอน', speak: 'เป้าหมายฝึกมอน' },
    { id: 'arena_tier', label: 'สายลานประลอง', speak: 'สายลานประลอง' },
    { id: 'level', label: (typeof getPlayerLevelText === 'function' ? getPlayerLevelText() : 'เลเวลผู้เล่น'), speak: 'เลเวลผู้เล่นและปลดล็อก' },
    { id: 'status', label: 'สถานะรวม', speak: 'สถานะรวม' },
    { id: 'export', label: 'ส่งออกเซฟ (JSON)', speak: 'ส่งออกเซฟ' },
    { id: 'import', label: 'นำเข้าเซฟ (JSON)', speak: 'นำเข้าเซฟ' },
    { id: 'ending', label: playerData.endingUnlocked ? 'ฟังฉากจบ' : 'ฉากจบ (ยังไม่ปลดล็อก)', speak: playerData.endingUnlocked ? 'ฟังฉากจบ' : 'ฉากจบยังไม่ปลดล็อก' },
    { id: 'back', label: 'ปิดศูนย์ข้อมูล', speak: 'ปิดศูนย์ข้อมูล' }
  ];
}

function renderInfoCenterMenu(isOpen) {
  var t = '=== ศูนย์ข้อมูลเมืองหลวง ===\n\n';
  if (typeof getQuestStatusText === 'function') {
    t += getQuestStatusText() + '\n\n';
  }
  menuOptions.forEach(function(opt, i) {
    t += (i === menuCursor ? '▶ ' : '  ') + opt.label + '\n';
  });
  t += '\n↑↓ เลือก · Enter ยืนยัน · Esc ปิด';
  if (typeof announce === 'function') announce(t, false);
  if (menuOptions[menuCursor] && typeof speakOnly === 'function') {
    var prefix = isOpen ? 'ศูนย์ข้อมูล' : '';
    if (typeof speakMenuItem === 'function') {
      speakMenuItem(menuCursor, menuOptions.length, menuOptions[menuCursor].speak || menuOptions[menuCursor].label, prefix);
    } else {
      speakOnly((prefix ? prefix + '. ' : '') + (menuOptions[menuCursor].speak || menuOptions[menuCursor].label));
    }
  }
}

function handleInfoCenterConfirm() {
  var opt = menuOptions[menuCursor];
  if (!opt) return;
  if (opt.id === 'back') {
    if (typeof returnToExplore === 'function') returnToExplore('ปิดศูนย์ข้อมูล พร้อมเดิน');
    return;
  }
  if (opt.id === 'daily') {
    ensureDailyQuests();
    var claimedMsg = null;
    if (playerData.daily && playerData.daily.quests) {
      for (var di = 0; di < playerData.daily.quests.length; di++) {
        var dq = playerData.daily.quests[di];
        if (dq.done && !dq.claimed) {
          claimedMsg = claimDailyQuest(di);
          break;
        }
      }
    }
    var dailyText = (claimedMsg ? claimedMsg + '\n\n' : '') + getDailyStatusText();
    if (typeof announce === 'function') announce(dailyText, false);
    if (typeof speakOnly === 'function') speakOnly(dailyText.replace(/\n+/g, '. '));
    buildInfoCenterOptions();
    renderInfoCenterMenu(false);
    return;
  }
  if (opt.id === 'weekly') {
    var wmsg = null;
    if (playerData.weekly && playerData.weekly.quest && playerData.weekly.quest.done && !playerData.weekly.quest.claimed) {
      wmsg = typeof claimWeeklyReward === 'function' ? claimWeeklyReward() : null;
    }
    var wtext = (wmsg ? wmsg + '\n\n' : '') + (typeof getWeeklyStatusText === 'function' ? getWeeklyStatusText() : '');
    if (typeof announce === 'function') announce(wtext, false);
    if (typeof speakOnly === 'function') speakOnly(wtext.replace(/\n+/g, '. '));
    buildInfoCenterOptions();
    renderInfoCenterMenu(false);
    return;
  }
  if (opt.id === 'dex_reward') {
    var dmsg = (typeof checkDexMilestones === 'function' ? checkDexMilestones(false) : null);
    var dtext = (dmsg ? dmsg + '\n\n' : '') + getDexRewardStatusText();
    if (typeof announce === 'function') announce(dtext, false);
    if (typeof speakOnly === 'function') speakOnly(dtext.replace(/\n+/g, '. '));
    return;
  }
  if (opt.id === 'goals') {
    var gmsg = (typeof checkTrainingGoals === 'function' ? checkTrainingGoals(false) : null);
    var gtext = (gmsg ? gmsg + '\n\n' : '') + getTrainingGoalsText();
    if (typeof announce === 'function') announce(gtext, false);
    if (typeof speakOnly === 'function') speakOnly(gtext.replace(/\n+/g, '. '));
    return;
  }
  if (opt.id === 'arena_tier') {
    var atext = getArenaTierText();
    if (typeof announce === 'function') announce(atext, false);
    if (typeof speakOnly === 'function') speakOnly(atext.replace(/\n+/g, '. '));
    return;
  }
  if (opt.id === 'quest') {
    if ((playerData.questStep || 0) < 1) {
      playerData.questStep = 1;
      if (typeof saveGame === 'function') saveGame();
      if (typeof playSfx === 'function') playSfx('confirm');
      var msg = 'รับเควสหลักแล้ว! ' + (MAIN_QUESTS[1] ? MAIN_QUESTS[1].title + ': ' + MAIN_QUESTS[1].desc : '');
      if (typeof announce === 'function') announce(msg, false);
      if (typeof speakOnly === 'function') speakOnly(msg);
    } else {
      // ตรวจความคืบหน้า / ให้รางวัลถ้าครบ
      var advanced = typeof tryAdvanceQuest === 'function' ? tryAdvanceQuest(false) : null;
      if (!advanced) {
        var st = typeof getQuestStatusText === 'function' ? getQuestStatusText() : 'ดูเควสที่ศูนย์ข้อมูล';
        if (typeof announce === 'function') announce(st, false);
        if (typeof speakOnly === 'function') speakOnly(st.replace(/\n/g, '. '));
      }
    }
    buildInfoCenterOptions();
    renderInfoCenterMenu(false);
    return;
  }
  if (opt.id === 'dex') {
    if (typeof showPokedex === 'function') showPokedex();
    return;
  }
  if (opt.id === 'level') {
    var lvText = (typeof getPlayerLevelText === 'function' ? getPlayerLevelText() : '') + '\n\n' +
      (typeof getUnlockedSummary === 'function' ? getUnlockedSummary() : '');
    if (typeof announce === 'function') announce(lvText, false);
    if (typeof speakOnly === 'function') speakOnly(lvText.replace(/\n+/g, '. '));
    return;
  }
  if (opt.id === 'status') {
    var seenN = typeof countDex === 'function' ? countDex('seen') : 0;
    var caughtN = typeof countDex === 'function' ? countDex('caught') : 0;
    var st2 =
      (typeof getPlayerLevelText === 'function' ? getPlayerLevelText() + '. ' : '') +
      'เงิน ' + (playerData.money || 0) + ' G. มอนในคลัง ' + petInventory.length +
      ' ตัว. จับสะสม ' + (playerData.catchCount || 0) +
      '. ชนะลาน ' + (playerData.arenaWins || 0) +
      '. วิวัฒนาการ ' + (playerData.evolveCount || 0) +
      '. สมุดมอนพบ ' + seenN + ' จับ ' + caughtN +
      (playerData.gameCleared ? '. เคลียร์เกมแล้ว' : '');
    if (typeof announce === 'function') announce(st2, false);
    if (typeof speakOnly === 'function') speakOnly(st2);
    return;
  }
  if (opt.id === 'export') {
    if (typeof exportSaveToFile === 'function') exportSaveToFile();
    return;
  }
  if (opt.id === 'import') {
    if (typeof importSaveFromFilePicker === 'function') importSaveFromFilePicker();
    return;
  }
  if (opt.id === 'ending') {
    if (!playerData.endingUnlocked) {
      if (typeof playSfx === 'function') playSfx('error');
      if (typeof speakOnly === 'function') speakOnly('ยังไม่ปลดล็อกฉากจบ ทำเควสหลักให้ครบก่อน');
      return;
    }
    var ending =
      'ฉากจบ Monster Quest. ' +
      'คุณได้สำรวจดินแดน ฝึกมอน และพิสูจน์ฝีมือในลานประลอง. ' +
      'ตำนานนักผจญภัยชื่อของคุณจะถูกจารึกไว้ที่เมืองหลวง. ' +
      'ขอบคุณที่เล่น. คุณสามารถเล่นต่อเพื่อสะสมสมุดมอนให้ครบได้เรื่อย ๆ';
    if (typeof playSfx === 'function') playSfx('win');
    if (typeof announce === 'function') announce(ending, false);
    if (typeof speakOnly === 'function') speakOnly(ending);
    return;
  }
}
