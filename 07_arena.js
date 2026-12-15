// ============================================================
// 7. ลานประลอง
// ============================================================
function startArenaFromCity() {
  if (petInventory.length === 0) {
    playSfx('error');
    announce("คุณยังไม่มีสัตว์เลี้ยงสำหรับต่อสู้\nไปจับมอนนอกเมืองก่อนนะ");
    mode = 'explore';
    return;
  }
  playSfx('encounter');
  mode = 'arena_select';
  menuTitle = 'ลานประลอง\nชัยชนะสะสม: ' + (playerData.arenaWins || 0);
  menuCursor = 0;
  menuOptions = petInventory.map(function(p, i) {
    return {
      id: i,
      label: (p.nick ? p.nick + '/' + p.name : p.name) + ' Lv.' + p.level + ' (' + p.element + ') ATK' + p.atk + ' HP' + p.hp,
      speak: (p.nick || p.name) + '. เลเวล ' + p.level + '. ธาตุ' + p.element
    };
  });
  renderPetSelectMenu(menuTitle);
  if (typeof openMenuLikeBag === 'function') {
    openMenuLikeBag('เลือกมอนเข้าประลอง');
  } else {
    if (typeof hideA11yList === 'function') hideA11yList();
    if (typeof updateMobileControlsForMode === 'function') updateMobileControlsForMode();
    if (typeof focusGame === 'function') focusGame();
  }
  speakOnly('ลานประลอง. เลือกมอนของเรา.');
}

function showArena() {
  const shop = getShopAt(r, c);
  if (shop && shop.id === 'arena') {
    startArenaFromCity();
  } else {
    announce("ลานประลองอยู่กลางเมืองหลวง\nเดินไปที่พิกัด 51, 51 แล้วกด Enter");
  }
}

function selectArenaPet(index) {
  if (index < 0 || index >= petInventory.length) return;
  const pet = petInventory[index];
  if (pet.hp <= 0) {
    announce(pet.name + ' หมดแรง เข้าเมืองเพื่อฮีลหรือให้อาหารก่อน');
    return;
  }
  if (playerData) {
    playerData.lastBattlePetIndex = index;
    if (typeof saveGame === 'function') saveGame();
  }

  // จับคู่เลเวลใกล้เคียงมอนผู้เล่น (±1 ถึง 5)
  var myLv = pet.level || 1;
  var delta = 1 + Math.floor(Math.random() * 5); // 1..5
  var higher = Math.random() < 0.55; // ค่อนข้างเจอสูงกว่าเล็กน้อย
  var enemyLv = higher ? (myLv + delta) : Math.max(1, myLv - delta);
  // กันห่างเกิน 5
  if (enemyLv > myLv + 5) enemyLv = myLv + 5;
  if (enemyLv < myLv - 5) enemyLv = Math.max(1, myLv - 5);

  // เลือกแม่แบบศัตรูใกล้เลเวลที่สุดจากรายการ
  var pool = ARENA_OPPONENTS.slice();
  pool.sort(function(a, b) {
    return Math.abs(a.level - enemyLv) - Math.abs(b.level - enemyLv);
  });
  // สุ่มจาก 3 ตัวที่ใกล้ที่สุด
  var near = pool.slice(0, Math.min(3, pool.length));
  const opp = near[Math.floor(Math.random() * near.length)];

  // สเกลสเตตัสตามเลเวลที่จับคู่ (ไม่ใช้เลเวลดิบของแม่แบบอย่างเดียว)
  var atk = Math.max(12, Math.floor(16 + enemyLv * 3.2 + Math.random() * 6));
  var hp = Math.max(28, Math.floor(30 + enemyLv * 7 + Math.random() * 10));
  // ยากขึ้นเล็กน้อยถ้าเลเวลสูงกว่าผู้เล่น
  if (enemyLv > myLv) {
    atk = Math.floor(atk * 1.08);
    hp = Math.floor(hp * 1.12);
  }

  const enemy = {
    name: opp.petName,
    level: enemyLv,
    element: opp.element,
    atk: atk,
    hp: hp,
    maxHp: hp,
    weakness: ELEMENT_WEAKNESS[opp.element] || 'น้ำ',
    trainer: opp.name
  };

  battleState = {
    myPet: { name: pet.nick || pet.name, level: pet.level, element: pet.element, atk: pet.atk, hp: pet.hp, maxHp: pet.maxHp || pet.hp, weakness: pet.weakness, _srcIndex: index },
    enemy: enemy,
    isWild: false,
    canCatch: false
  };
  mode = 'battle';
  showBattleUI("พบคู่ต่อสู้: " + opp.name + " (Lv." + enemyLv + " / มอนคุณ Lv." + myLv + ")");
}
