var lastZoneName = "";
var lastWasInCity = true;
var encounterSafeUntil = 0;
var shopGuideTarget = null; // {row,col,name}
// ============================================================
// 3. การเดิน
// ============================================================
function move(dr, dc) {
  if (mode !== 'explore') return;
  const now = Date.now();
  if (now - lastMoveTime < MOVE_COOLDOWN) return;
  lastMoveTime = now;
  const newR = r + dr;
  const newC = c + dc;

  if (newR >= 0 && newR < size && newC >= 0 && newC < size) {
    const wallReason = isWall(newR, newC);
    if (wallReason) {
      playWallSound();
      announce("เดินไปไม่ได้! ชนเข้ากับ: " + wallReason);
      return;
    }
    r = newR; c = newC;
    if (typeof saveGame === 'function') {
      try { playerData.posR = r; playerData.posC = c; } catch (e) {}
    }
    // เควสรายวัน: เดิน + บัฟเหตุการณ์
    if (typeof ensureDailyQuests === 'function') ensureDailyQuests();
    if (playerData) {
      playerData.walkStepsToday = (playerData.walkStepsToday || 0) + 1;
      if (playerData.rareBoostSteps > 0) playerData.rareBoostSteps--;
      if (playerData.merchantDiscountSteps > 0) playerData.merchantDiscountSteps--;
      if (typeof progressDaily === 'function') progressDaily('walk', { amount: 1 });
      // เควสสั้นจากนักเดินทาง
      if (typeof tickWalkQuest === 'function') {
        var wqMsg = tickWalkQuest();
        if (wqMsg) {
          // แสดงหลังก้าวนี้ (announce ทับได้ใน flow ด้านล่าง — เก็บไว้พูด)
          window._pendingWalkQuestMsg = wqMsg;
        }
      }
    }
    const zone = getZoneName(r, c);
    var inCity = zone.indexOf('เมืองหลวง') >= 0;

    // ประกาศเมื่อเปลี่ยนโซน
    if (zone !== lastZoneName) {
      lastZoneName = zone;
      if (typeof speakOnly === 'function') {
        // ไม่อ่านทุกก้าว — อ่านเฉพาะตอนเปลี่ยนโซน
        setTimeout(function() {
          if (getZoneName(r, c) === zone) speakOnly('เข้าโซน ' + zone);
        }, 30);
      }
    }

    // เข้าเมือง → ฮีลมอนทั้งหมด + เคลียร์นำทางร้านถ้าต้องการ
    if (inCity && !lastWasInCity) {
      var healed = 0;
      if (typeof petInventory !== 'undefined') {
        petInventory.forEach(function(p) {
          var maxHp = p.maxHp || p.hp;
          if (p.hp < maxHp) { p.hp = maxHp; healed++; }
        });
        if (typeof saveGame === 'function') saveGame();
      }
      if (healed > 0) {
        announce('เข้าเมืองหลวง ฮีลสัตว์เลี้ยง ' + healed + ' ตัวแล้ว\nโซน: ' + zone);
        if (typeof speakOnly === 'function') speakOnly('เข้าเมือง ฮีลสัตว์เลี้ยง ' + healed + ' ตัว');
        lastWasInCity = inCity;
        playStepSound('stone');
        updateAmbientSound(zone);
        return;
      }
    }
    lastWasInCity = inCity;

    // เสียงก้าวตามโซน
    let soundType = 'dirt';
    if (zone.includes("เมืองหลวง")) soundType = 'stone';
    else if (zone.includes("ทุ่งหญ้า")) soundType = 'grass';
    else if (zone.includes("ป่าลึก") || zone.includes("ป่าชายแดน")) soundType = 'longgrass';
    else if (zone.includes("ภูเขาหิน")) soundType = 'mountain';
    else if (zone.includes("มหาสมุทร")) soundType = 'water';
    else if (zone.includes("ถ้ำน้ำแข็ง")) soundType = 'iceCave';
    else if (zone.includes("ยอดเขาหิมะ")) soundType = 'ice';
    else if (zone.includes("ทะเลทราย")) soundType = 'sand';
    else if (zone.includes("ซากอารยธรรม")) soundType = 'dirt';

    playStepSound(soundType);
    updateAmbientSound(zone);

    const shop = getShopAt(r, c);
    if (shop) {
      if (shopGuideTarget) shopGuideTarget = null;
      announce("คุณยืนอยู่หน้า" + shop.name + "\n" + shop.desc + "\n\nกด Enter เพื่อเข้าใช้บริการ");
      return;
    }

    // นำทางร้านทีละก้าว — คำนวณใหม่ทุกก้าว (รวมตอนเดินผิดทาง)
    if (shopGuideTarget) {
      if (r === shopGuideTarget.row && c === shopGuideTarget.col) {
        var nm = shopGuideTarget.name;
        shopGuideTarget = null;
        announce("ถึง" + nm + "แล้ว\nกด Enter เพื่อเปิด");
        if (typeof speakOnly === 'function') speakOnly("ถึง" + nm + "แล้ว กด Enter เพื่อเปิด");
        return;
      }
      var next = nextStepToward(r, c, shopGuideTarget.row, shopGuideTarget.col);
      var prevDist = (typeof shopGuideTarget._lastDist === 'number') ? shopGuideTarget._lastDist : null;
      shopGuideTarget._lastDist = next.dist;
      var distNote = '';
      if (prevDist !== null && next.dist > prevDist) distNote = ' (ห่างขึ้น — กลับทิศ)';
      else if (prevDist !== null && next.dist < prevDist) distNote = ' (ใกล้ขึ้น)';
      announce("ไป" + shopGuideTarget.name + "\nก้าวถัดไป: " + next.label + "\nเหลือ " + next.dist + " ก้าว" + distNote);
      if (typeof speakOnly === 'function') {
        var s = "ก้าวถัดไป " + next.label + " เหลือ " + next.dist + " ก้าว";
        if (distNote.indexOf('ห่าง') >= 0) s += ' ห่างขึ้นแล้ว';
        speakOnly(s);
      }
      return;
    }

    // เหตุการณ์สุ่มตอนเดิน (เบา ๆ) — นอกเมือง ไม่ทับร้าน
    const catchZone = getCatchZone(zone);
    var canEncounter = Date.now() >= (encounterSafeUntil || 0);
    if (catchZone && canEncounter && !shop && Math.random() < ((typeof BALANCE !== "undefined" && BALANCE.walkEventRate) || 0.04) && typeof triggerWalkEvent === 'function') {
      var ev = triggerWalkEvent();
      if (ev) {
        announce((ev.text || '') + '\nโซน: ' + zone, false);
        if (typeof speakOnly === 'function') speakOnly(ev.speak || ev.text);
        playStepSound(soundType);
        updateAmbientSound(zone);
        return;
      }
    }

    // มอนโผล่เองนอกเมือง + ช่วงปลอดภัยหลังต่อสู้
    if (catchZone && canEncounter && Math.random() < ((typeof BALANCE !== "undefined" && BALANCE.walkEncounterRate) || 0.11)) {
      startSearch(true);
      return;
    }

    if (window._pendingWalkQuestMsg) {
      var wqm = window._pendingWalkQuestMsg;
      window._pendingWalkQuestMsg = null;
      announce(wqm.text + '\nโซน: ' + zone, false);
      if (typeof speakOnly === 'function') speakOnly(wqm.speak || wqm.text);
      return;
    }
    if (isCityGate(r, c)) {
      announce("คุณกำลังผ่านประตูเมืองหลวง | โซน: " + zone);
    } else if (!inCity && Math.random() < 0.04) {
      var next = nextStepToward(r, c, 49, 49);
      announce("โซน: " + zone + "\nทิศกลับเมืองหลวง: " + next.label + " (เหลือประมาณ " + next.dist + " ก้าว)");
    } else {
      announce("");
    }
  } else {
    playEdgeSound();
    announce("ชนขอบแผนที่ ไปต่อไม่ได้");
  }
}

function nextStepToward(fromR, fromC, toR, toC) {
  var dr = toR - fromR;
  var dc = toC - fromC;
  var dist = Math.abs(dr) + Math.abs(dc);
  var label = 'ถึงแล้ว';
  if (Math.abs(dr) >= Math.abs(dc) && dr !== 0) {
    label = dr < 0 ? 'ขึ้น' : 'ลง';
  } else if (dc !== 0) {
    label = dc < 0 ? 'ซ้าย' : 'ขวา';
  } else if (dr !== 0) {
    label = dr < 0 ? 'ขึ้น' : 'ลง';
  }
  return { label: label, dist: dist };
}

function checkCurrentPosition() {
  const zone = getZoneName(r, c);
  const shop = getShopAt(r, c);
  // สั้น: พิกัด + โซน (+ นำทาง/ร้านถ้ามี) — ชัยชนะลานไปอยู่ปุ่มสถานะ
  let text = "พิกัด: " + (r+1) + ", " + (c+1) + "\nโซน: " + zone;
  if (shopGuideTarget) text += "\nนำทางไป: " + shopGuideTarget.name;
  if (shop) text += "\nคุณยืนอยู่หน้า: " + shop.name + " · กด Enter เพื่อเปิด";
  announce(text);
  if (typeof speakOnly === 'function') {
    var s = 'พิกัด ' + (r+1) + ', ' + (c+1) + '. โซน ' + zone;
    if (shopGuideTarget) s += '. นำทางไป ' + shopGuideTarget.name;
    if (shop) s += '. อยู่หน้า' + shop.name;
    speakOnly(s);
  }
}

function tryInteract() {
  if (mode !== 'explore') return;
  const shop = getShopAt(r, c);
  if (!shop) {
    announce("ไม่มีอะไรให้โต้ตอบที่นี่\nเดินไปยืนหน้าร้านในเมืองแล้วกด Enter");
    return;
  }
  openShopById(shop.id);
}

// ===== ติดตามร้านในเมือง (ปุ่ม C) =====
var shopTrackIndex = 0;
var SHOP_TRACK_LIST = [
  { row: 48, col: 50, id: 'ball_shop', name: 'ร้านลูกบอล' },
  { row: 50, col: 48, id: 'food_shop', name: 'ร้านอาหารสัตว์' },
  { row: 52, col: 50, id: 'evo_shop', name: 'ร้านหินวิวัฒนาการ' },
  { row: 50, col: 50, id: 'arena', name: 'ลานประลอง' },
  { row: 50, col: 52, id: 'info_center', name: 'ศูนย์ข้อมูล' },
  { row: 48, col: 48, id: 'trade_center', name: 'ศูนย์แลกเปลี่ยน' }
];

function directionHint(fromR, fromC, toR, toC) {
  var dr = toR - fromR;
  var dc = toC - fromC;
  if (dr === 0 && dc === 0) return 'คุณยืนอยู่ตรงนี้แล้ว';
  var parts = [];
  if (dr < 0) parts.push('ขึ้น ' + (-dr) + ' ก้าว');
  if (dr > 0) parts.push('ลง ' + dr + ' ก้าว');
  if (dc < 0) parts.push('ซ้าย ' + (-dc) + ' ก้าว');
  if (dc > 0) parts.push('ขวา ' + dc + ' ก้าว');
  return parts.join(' แล้ว');
}

function trackShops() {
  if (mode !== 'explore') {
    if (typeof returnToExplore === 'function') returnToExplore('');
    else {
      mode = 'explore';
      menuOptions = [];
      if (typeof hideA11yList === 'function') hideA11yList();
    }
  }
  if (!SHOP_TRACK_LIST.length) {
    announce('ยังไม่มีรายการร้าน');
    return;
  }
  var shop = SHOP_TRACK_LIST[shopTrackIndex % SHOP_TRACK_LIST.length];
  shopTrackIndex = (shopTrackIndex + 1) % SHOP_TRACK_LIST.length;

  // เริ่มโหมดนำทางทีละก้าวไปร้านนี้
  shopGuideTarget = { row: shop.row, col: shop.col, name: shop.name };

  var dist = Math.abs(shop.row - r) + Math.abs(shop.col - c);
  var dir = directionHint(r, c, shop.row, shop.col);
  var next = nextStepToward(r, c, shop.row, shop.col);
  var dispR = shop.row + 1;
  var dispC = shop.col + 1;

  var text;
  if (dist === 0) {
    shopGuideTarget = null;
    text = shop.name + '\nคุณยืนอยู่หน้าร้านนี้แล้ว\nพิกัด ' + dispR + ', ' + dispC + '\nกด Enter เพื่อเปิด\n\nกด C อีกครั้งเพื่อร้านถัดไป';
  } else {
    text = 'นำทางไป: ' + shop.name +
      '\nพิกัด: ' + dispR + ', ' + dispC +
      '\nระยะ: ' + dist + ' ก้าว' +
      '\nทิศรวม: ' + dir +
      '\nก้าวถัดไป: ' + next.label +
      '\n\nเดินตามที่บอก แล้วระบบจะบอกก้าวถัดไป\nกด C เพื่อเปลี่ยนร้านเป้าหมาย';
  }
  announce(text, false);
  var speak = (dist === 0)
    ? (shop.name + '. คุณยืนอยู่หน้าร้านนี้แล้ว กด Enter เพื่อเปิด')
    : ('นำทางไป ' + shop.name + '. ระยะ ' + dist + ' ก้าว. ก้าวถัดไป ' + next.label);
  if (typeof speakOnly === 'function') speakOnly(speak);
  if (typeof focusGame === 'function') focusGame();
}
