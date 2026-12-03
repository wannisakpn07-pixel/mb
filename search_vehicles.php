<?php
/**
 * search_vehicles.php
 * ระบบค้นหารายการรถจากข้อมูลใน PHP Array (Vanilla PHP - No Framework, No Database)
 * รองรับการค้นหาจากชื่อรุ่น ยี่ห้อ ประเภท หรือทะเบียนรถ แบบไม่ต้องพิมพ์ครบทั้งคำ (Partial Match)
 * - โหมด HTML (ค่าเริ่มต้น): แสดงผลใน Mobile-first UI (Phone Mockup Frame)
 * - โหมด JSON (?format=json&q=...): ส่งผลลัพธ์กลับเป็น JSON สำหรับเรียกใช้งานจาก Vanilla JS
 */

declare(strict_types=1);

/**
 * ป้องกัน XSS เมื่อแสดงข้อความใน HTML
 */
function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/**
 * ข้อมูลรายการรถในรูปแบบ PHP Array (จำลองข้อมูลโดยไม่ใช้ฐานข้อมูล)
 */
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
    [
        'id' => 'V02',
        'plateNumber' => 'ขค 5678',
        'brand' => 'โตโยต้า',
        'model' => 'รถตู้ โตโยต้า',
        'type' => 'รถตู้ โตโยต้า',
        'currentMileage' => 42100,
        'statusLabel' => 'ใช้งานปกติ',
    ],
    [
        'id' => 'V03',
        'plateNumber' => '3ฒภ-8910 กรุงเทพมหานคร',
        'brand' => 'อีซูซุ',
        'model' => 'ดีแมคซ์ ไฮแลนเดอร์',
        'type' => 'รถกระบะ อีซูซุ',
        'currentMileage' => 79450,
        'statusLabel' => 'ใกล้ถึงกำหนด',
    ],
    [
        'id' => 'V04',
        'plateNumber' => '1นค-2345 เชียงใหม่',
        'brand' => 'โตโยต้า',
        'model' => 'คอมมิวเตอร์ 2.8',
        'type' => 'รถตู้โดยสาร',
        'currentMileage' => 120500,
        'statusLabel' => 'เกินกำหนด',
    ],
    [
        'id' => 'V05',
        'plateNumber' => '7กศ-6789 กรุงเทพมหานคร',
        'brand' => 'ฮอนด้า',
        'model' => 'ซิตี้ e:HEV RS',
        'type' => 'รถเก๋ง ฮอนด้า',
        'currentMileage' => 28150,
        'statusLabel' => 'ใช้งานปกติ',
    ],
    [
        'id' => 'V06',
        'plateNumber' => '82-4512 ปทุมธานี',
        'brand' => 'ฮีโน่',
        'model' => '500 โดมิเนเตอร์ 6 ล้อ',
        'type' => 'รถบรรทุก 6 ล้อ',
        'currentMileage' => 165800,
        'statusLabel' => 'ใกล้ถึงกำหนด',
    ],
    [
        'id' => 'V07',
        'plateNumber' => '4ขต-1122 กรุงเทพมหานคร',
        'brand' => 'โตโยต้า',
        'model' => 'ยาริส ครอส',
        'type' => 'รถเก๋ง โตโยต้า',
        'currentMileage' => 12400,
        'statusLabel' => 'ใช้งานปกติ',
    ],
    [
        'id' => 'V08',
        'plateNumber' => '2ฒผ-3344 นนทบุรี',
        'brand' => 'ฟอร์ด',
        'model' => 'เรนเจอร์ ไวล์ดแทรค',
        'type' => 'รถกระบะ ฟอร์ด',
        'currentMileage' => 64200,
        'statusLabel' => 'ใกล้ถึงกำหนด',
    ],
];

/**
 * ค้นหารายการรถจาก PHP Array แบบไม่ต้องพิมพ์ครบทั้งคำ (Case-insensitive, รองรับภาษาไทย UTF-8)
 *
 * @param array<int, array<string, mixed>> $items
 * @return array<int, array<string, mixed>>
 */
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

$rawQuery = $_GET['q'] ?? '';
$query = is_string($rawQuery) ? trim($rawQuery) : '';
$format = is_string($_GET['format'] ?? null) ? strtolower(trim($_GET['format'])) : 'html';

$results = searchVehiclesByKeyword($vehicles, $query);

// โหมด JSON สำหรับเชื่อมต่อกับ Vanilla JavaScript ใน index.html
if ($format === 'json') {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'query' => $query,
        'count' => count($results),
        'source' => 'php_array',
        'results' => $results,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
?>
<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>ค้นหาข้อมูลรถ (PHP Array) - ระบบบันทึกการบำรุงรักษารถ</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Prompt:wght@400;500;600;700&family=Sarabun:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/style.css">
  <link rel="stylesheet" href="css/components.css">
</head>
<body>

  <aside class="demo-utility-strip" aria-label="แถบสถานะ PHP Search">
    <div class="demo-title-group">
      <span class="demo-pill-badge">PHP Array Search</span>
      <span>ค้นหารายการจาก PHP Array (ไม่ใช้ฐานข้อมูล)</span>
    </div>
    <div class="demo-controls-group">
      <a href="index.html#vehicles" class="demo-reset-btn" style="text-decoration: none;">⬅️ กลับหน้ารายการรถ</a>
    </div>
  </aside>

  <main class="app-canvas">
    <div class="phone-mockup-frame">
      <section class="app-screen active">
        <div class="screen-navy-header">รายการข้อมูลรถ (PHP)</div>

        <div class="section-title-navy">ค้นหาข้อมูลรถจาก PHP Array</div>

        <form action="search_vehicles.php" method="GET" style="margin-bottom: 10px;">
          <div class="form-group-custom" style="margin-bottom: 8px;">
            <input
              type="text"
              id="php-vehicle-search-input"
              name="q"
              class="input-custom"
              placeholder="พิมพ์บางส่วนของชื่อรุ่น / ยี่ห้อ / ทะเบียน"
              value="<?php echo e($query); ?>"
              autocomplete="off"
            >
          </div>
          <div style="display: flex; gap: 8px;">
            <button type="submit" class="btn-blue-action" style="margin-bottom: 0; flex: 1;">ค้นหา</button>
            <?php if ($query !== ''): ?>
              <a href="search_vehicles.php" class="btn-secondary-action" style="display: inline-flex; align-items: center;">ล้างคำค้น</a>
            <?php endif; ?>
          </div>
        </form>

        <div class="info-box-pale-blue" style="margin-bottom: 10px; font-size: 0.85rem;">
          <?php if ($query !== ''): ?>
            คำค้น: "<strong><?php echo e($query); ?></strong>" — พบ <strong><?php echo count($results); ?></strong> รายการ
          <?php else: ?>
            แสดงข้อมูลทั้งหมดจาก PHP Array (<strong><?php echo count($results); ?></strong> รายการ)
          <?php endif; ?>
        </div>

        <div style="overflow-y: auto; max-height: 440px; padding-right: 2px;">
          <?php if (empty($results)): ?>
            <div class="helper-text-muted" style="padding: 24px 0;">
              ไม่พบข้อมูลรถที่ตรงกับคำค้นหา "<?php echo e($query); ?>"
            </div>
          <?php else: ?>
            <?php foreach ($results as $vehicle): ?>
              <div class="vehicle-item-block" style="margin-bottom: 4px;">
                <div class="info-box-white" style="margin-bottom: 2px;">
                  ทะเบียน <?php echo e((string)$vehicle['plateNumber']); ?> | <?php echo e((string)$vehicle['model']); ?>
                </div>
                <div class="card-subtext" style="padding-left: 2px;">
                  ยี่ห้อ <?php echo e((string)$vehicle['brand']); ?> · เลขไมล์ <?php echo number_format((int)$vehicle['currentMileage']); ?> กม. · <?php echo e((string)$vehicle['statusLabel']); ?>
                </div>
                <a
                  href="index.html#vehicle-detail?id=<?php echo e((string)$vehicle['id']); ?>"
                  class="btn-blue-action"
                  style="display: block; text-align: center; text-decoration: none; padding: 10px; margin-bottom: 14px;"
                >
                  ดูรายละเอียดรถ
                </a>
              </div>
            <?php endforeach; ?>
          <?php endif; ?>
        </div>

        <div class="screen-bottom-spacer"></div>

        <nav class="phone-bottom-nav" aria-label="แถบเมนูหลัก">
          <a class="bottom-nav-link" href="index.html#dashboard">หน้าหลัก</a>
          <span class="nav-divider">|</span>
          <a class="bottom-nav-link nav-active" href="index.html#vehicles">ข้อมูลรถ</a>
          <span class="nav-divider">|</span>
          <a class="bottom-nav-link" href="index.html#schedules">กำหนดการ</a>
          <span class="nav-divider">|</span>
          <a class="bottom-nav-link" href="index.html#login">บัญชี</a>
        </nav>
      </section>
    </div>
  </main>

</body>
</html>
