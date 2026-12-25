# Monster Quest — ตารางเสียงตามโซน

อัปเดตล่าสุด: 2026-12-25

## ตาราง mapping

| โซน | Step (key) | ไฟล์ step | Ambient (key) | ไฟล์ ambient |
|-----|------------|-----------|---------------|--------------|
| เมืองหลวง | stone | step_stone1.wav, step_stone2.wav | city | city_ambient.wav |
| ทุ่งหญ้า | grass | step_grass1.wav, step_grass2.wav, step_grass3.wav | forest | forest_ambient.wav |
| ป่าลึก | longgrass | step_longgrass1.wav … step_longgrass6.wav | forest | forest_ambient.wav |
| ป่าชายแดน | longgrass | step_longgrass1.wav … step_longgrass6.wav | forest | forest_ambient.wav |
| ภูเขาหิน | mountain | step_mountain.wav | mountainwindAmb | mountainwind_ambient.wav |
| มหาสมุทร | water | step_water1.wav, step_water2.wav | ocean | ocean_ambient.wav |
| ถ้ำน้ำแข็ง | iceCave | step_ice-cave.wav | iceCaveAmb | Ice cave_ambient.wav |
| ยอดเขาหิมะ | ice | step_Ice.wav | mountainwindAmb | mountainwind_ambient.wav |
| ทะเลทรายทอง | sand | step_sand.wav | mountainwindAmb | mountainwind_ambient.wav |
| ซากอารยธรรม | dirt | step_dirt1.wav, step_dirt2.wav | mountainwindAmb | mountainwind_ambient.wav |

## รายการไฟล์เสียงที่ต้องมี

### เสียงก้าว (step / SFX)
- step_stone1.wav
- step_stone2.wav
- step_grass1.wav
- step_grass2.wav
- step_grass3.wav
- step_longgrass1.wav
- step_longgrass2.wav
- step_longgrass3.wav
- step_longgrass4.wav
- step_longgrass5.wav
- step_longgrass6.wav
- step_mountain.wav
- step_water1.wav
- step_water2.wav
- step_ice-cave.wav
- step_Ice.wav
- step_sand.wav
- step_dirt1.wav
- step_dirt2.wav

### เสียงบรรยากาศ (ambient)
- city_ambient.wav
- forest_ambient.wav
- mountainwind_ambient.wav
- ocean_ambient.wav
- Ice cave_ambient.wav
- mountain_ambient.wav (มีในโค้ด แต่ยังไม่ได้ผูกโซน)

### หมายเหตุ
- ชื่อไฟล์ต้องตรงกับในตาราง (รวมขีดกลาง / ตัวพิมพ์ใหญ่-เล็ก / ช่องว่าง)
- ไฟล์โค้ดที่เกี่ยวข้อง: `01_map_audio.js`, `03_explore.js`
