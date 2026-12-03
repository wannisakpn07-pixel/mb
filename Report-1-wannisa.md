# Report-1: การเพิ่มระบบค้นหารายการจากข้อมูลใน PHP Array (แบบไม่ใช้ฐานข้อมูล)

## 1. ผลการตรวจสอบโค้ดเดิมและข้อเสนอแนะ
จากการตรวจสอบไฟล์ทั้งหมดในโปรเจกต์ `wannisa-mb` พบว่า:
- `index.html` และ `js/app.js` / `js/store.js` / `js/mock-data.js` ใช้แสดงผลหน้าจอ Mobile-first UI ทั้ง 8 หน้าจอ และค้นหารถผ่านข้อมูลจำลองฝั่ง JavaScript (`INITIAL_MOCK_DATA.vehicles`)
- `form_handler.php` ทำหน้าที่รับค่า `POST` จากแบบฟอร์มและตรวจสอบความถูกต้องฝั่ง Server เท่านั้น **ยังไม่มีข้อมูล PHP Array และระบบค้นหาฝั่ง PHP**

**ข้อเสนอแนะและแนวทางที่ดำเนินการ:**
- สร้างไฟล์ `search_vehicles.php` เพื่อเก็บข้อมูลรายการรถใน **PHP Array (`$vehicles`)** โดยไม่ต้องใช้ฐานข้อมูล
- ใช้ฟังก์ชัน `mb_stripos(..., ..., 0, 'UTF-8')` เพื่อรองรับการค้นหา **แบบไม่ต้องพิมพ์ครบทั้งคำ (Partial Match)** และรองรับภาษาไทย/อังกฤษโดยไม่สนตัวพิมพ์เล็ก-ใหญ่ (Case-insensitive) ครอบคลุมทั้ง `plateNumber` (ทะเบียนรถ), `brand` (ยี่ห้อ), `model` (ชื่อรุ่น) และ `type` (ประเภทรถ)
- รองรับทั้ง **โหมดหน้าเว็บ HTML (Mobile-first UI เดิม)** และ **โหมด JSON (`?format=json&q=...`)** เพื่อให้ช่องค้นหาในหน้า 3 (`#screen-vehicles`) ของ `index.html` เรียกค้นหาจาก PHP Array ได้แบบ Real-time เมื่อรันบน XAMPP (และมี Fallback กลับไปใช้ `mockStore` หากเปิดไฟล์แบบ `file://`)

---

## 2. รายชื่อไฟล์ที่เปลี่ยนแปลงและสร้างใหม่
| ลำดับ | ชื่อไฟล์ | สถานะ | รายละเอียด |
| :--- | :--- | :--- | :--- |
| 1 | `search_vehicles.php` | **สร้างใหม่** | เก็บข้อมูลรถใน PHP Array, ฟังก์ชัน `searchVehiclesByKeyword()` ค้นหาแบบ Partial Match, แสดงผล Mobile-first UI และส่งออก JSON |
| 2 | `index.html` | **แก้ไขเล็กน้อย** | ปรับข้อความ placeholder ช่องค้นหาในหน้า 3 (`#screen-vehicles`) และเพิ่มลิงก์ไปยัง `search_vehicles.php` |
| 3 | `js/app.js` | **แก้ไขเล็กน้อย** | ปรับ `renderVehiclesList()` ให้เรียกค้นหาจาก `search_vehicles.php?format=json&q=...` บน HTTP/XAMPP พร้อม `renderVehicleCards()` และ fallback เมื่อไม่ได้รันบนเซิร์ฟเวอร์ |
| 4 | `Report-1.md` | **สร้างใหม่** | เอกสารสรุปการแก้ไข รายชื่อไฟล์ และขั้นตอนการทดสอบบน XAMPP |

*(หมายเหตุ: ไม่มีการแก้ไขไฟล์ CSS, `form_handler.php`, `js/mock-data.js`, `js/store.js`, `js/navigation.js`, `js/validation.js` หรือลบไฟล์ใดๆ)*

---

## 3. โค้ดที่แก้ไขและเพิ่มเติม

### 3.1 `search_vehicles.php` (ส่วนข้อมูล PHP Array และฟังก์ชันค้นหา)
```php
$vehicles = [
    [
        'id' => 'V01',
        'plateNumber' => 'กข 1234',
        'brand' => 'โตโยต้า',
        'model' => 'โตโยต้า ไฮลักซ์',
        'type' => 'รถกระบะ โตโยต้า',
        'currentMileage' => 85200,
        'statusLabel' => 'ใช้งานปกติ',
    ],
    // ... รายการรถทั้งหมด 8 คัน (V01 - V08)
];

function searchVehiclesByKeyword(array $items, string $keyword): array
{
    $keyword = trim($keyword);
    if ($keyword === '') {
        return $items;
    }

    $matched = array_filter($items, static function (array $item) use ($keyword): bool {
        $searchableFields = [
            (string)($item['plateNumber'] ?? ''),
            (string)($item['brand'] ?? ''),
            (string)($item['model'] ?? ''),
            (string)($item['type'] ?? ''),
        ];

        foreach ($searchableFields as $field) {
            if ($field !== '' && mb_stripos($field, $keyword, 0, 'UTF-8') !== false) {
                return true;
            }
        }
        return false;
    });

    return array_values($matched);
}
```

### 3.2 `index.html` (Screen 3: `#screen-vehicles`)
```html
        <!-- ช่องค้นหาทะเบียนรถ / ยี่ห้อ / รุ่น (เชื่อมต่อ PHP Array) -->
        <div class="form-group-custom" style="margin-bottom: 10px;">
          <input type="text" id="vehicle-search-input" class="input-custom" placeholder="ค้นหาทะเบียนรถ / ยี่ห้อ / รุ่น" autocomplete="off">
        </div>
        <div class="helper-text-muted" style="text-align: right; margin: -4px 0 8px;">
          <a href="search_vehicles.php" style="color: #357bb5; text-decoration: none;">เปิดหน้าค้นหาแบบ PHP Array →</a>
        </div>
```

### 3.3 `js/app.js` (`renderVehiclesList` และ `renderVehicleCards`)
```javascript
  async renderVehiclesList() {
    const searchInput = document.getElementById("vehicle-search-input");
    const query = searchInput ? searchInput.value.trim() : "";
    const container = document.getElementById("vehicles-list-container");

    if (!container) return;

    const seq = (this._vehicleSearchSeq || 0) + 1;
    this._vehicleSearchSeq = seq;

    let vehicles = null;
    if (window.location.protocol.startsWith("http")) {
      try {
        const res = await fetch(`search_vehicles.php?format=json&q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          if (seq !== this._vehicleSearchSeq) return;
          if (Array.isArray(data.results)) {
            vehicles = data.results;
          }
        }
      } catch (err) {
        // Fallback ไปใช้ข้อมูลจำลองในเครื่องหากไม่สามารถเรียก PHP endpoint ได้
      }
    }

    if (seq !== this._vehicleSearchSeq) return;
    if (vehicles === null) {
      vehicles = this.store.getVehicles({ query });
    }

    this.renderVehicleCards(container, vehicles);
  }
```

---

## 4. ขั้นตอนทดสอบบน XAMPP (4 กรณีทดสอบ)

### การเตรียมความพร้อมก่อนทดสอบ
1. เปิดโปรแกรม **XAMPP Control Panel** แล้วกด **Start** ที่โมดูล **Apache**
2. ตรวจสอบว่าโฟลเดอร์โปรเจกต์อยู่ที่ `C:\xampp\htdocs\wannisa-mb\`

---

### กรณีที่ 1: ค้นหาจากชื่อรุ่น/ยี่ห้อแบบไม่ต้องพิมพ์ครบทั้งคำ (หน้า PHP โดยตรง)
1. เปิดเบราว์เซอร์ไปที่ `http://localhost/wannisa-mb/search_vehicles.php`
2. ในช่องค้นหา พิมพ์คำว่า **`ไฮลัก`** (ไม่ครบคำว่า "โตโยต้า ไฮลักซ์") แล้วกดปุ่ม **ค้นหา**
3. **ผลลัพธ์ที่คาดหวัง:**
   - แสดงแถบสรุป `คำค้น: "ไฮลัก" — พบ 1 รายการ`
   - แสดงการ์ดรถ `ทะเบียน กข 1234 | โตโยต้า ไฮลักซ์` ในกรอบ Mobile-first UI เดิม
   - หากพิมพ์คำว่า **`โตโย`** จะพบรถยี่ห้อโตโยต้าทั้งหมด **4 รายการ** (`V01`, `V02`, `V04`, `V07`)

---

### กรณีที่ 2: ค้นหาจากบางส่วนของเลขทะเบียนรถ และทดสอบการล้างคำค้น
1. จากหน้า `http://localhost/wannisa-mb/search_vehicles.php`
2. พิมพ์คำว่า **`5678`** แล้วกดปุ่ม **ค้นหา**
3. **ผลลัพธ์ที่คาดหวัง:**
   - พบ **1 รายการ** คือ `ทะเบียน ขค 5678 | รถตู้ โตโยต้า`
   - ปุ่ม **ล้างคำค้น** ปรากฏขึ้น เมื่อคลิกแล้วจะกลับมาแสดงรายการรถทั้งหมด **8 รายการ**

---

### กรณีที่ 3: ค้นหาคำที่ไม่มีอยู่ใน PHP Array (Edge Case)
1. จากหน้า `http://localhost/wannisa-mb/search_vehicles.php`
2. พิมพ์คำว่า **`ไม่พบรถ`** หรือ **`ZZZ999`** แล้วกดปุ่ม **ค้นหา**
3. **ผลลัพธ์ที่คาดหวัง:**
   - แสดงแถบสรุป `พบ 0 รายการ`
   - แสดงข้อความ `ไม่พบข้อมูลรถที่ตรงกับคำค้นหา "..."` โดยไม่เกิด Error ของ PHP

---

### กรณีที่ 4: ทดสอบค้นหาแบบ Real-time จากหน้า `index.html` (เชื่อมต่อ PHP Array JSON)
1. เปิดเบราว์เซอร์ไปที่ `http://localhost/wannisa-mb/index.html#vehicles` (หรือเลือกหน้าจอ `3. รายการข้อมูลรถ`)
2. พิมพ์คำว่า **`เรนเจอร์`** หรือ **`คอมมิว`** ในช่อง `ค้นหาทะเบียนรถ / ยี่ห้อ / รุ่น`
3. **ผลลัพธ์ที่คาดหวัง:**
   - รายการรถอัปเดตทันทีโดยดึงข้อมูลจาก `search_vehicles.php?format=json&q=...`
   - แสดงเฉพาะรถที่ตรงกับคำค้น (เช่น `2ฒผ-3344 นนทบุรี` สำหรับ `เรนเจอร์`) และเมื่อกดปุ่ม **ดูรายละเอียดรถ** สามารถเปิดหน้ารายละเอียดรถ (`#vehicle-detail`) ได้ตามปกติ
