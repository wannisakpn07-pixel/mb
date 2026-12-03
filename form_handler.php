<?php
/**
 * PHP Form Handler (Vanilla PHP - No Framework, No Database)
 * รับข้อมูลจากฟอร์มใน index.html, ตรวจสอบความถูกต้องฝั่ง Server,
 * และแสดงผลข้อมูลที่ผู้ใช้ส่งมาอย่างปลอดภัยด้วย htmlspecialchars()
 */

declare(strict_types=1);

/**
 * ป้องกัน XSS เมื่อแสดงข้อความของผู้ใช้ใน HTML
 */
function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/**
 * ตัดช่องว่างหัว-ท้าย และแปลงค่าที่เป็นข้อความตัวอย่าง (placeholder) ให้เป็นค่าว่าง
 *
 * @param mixed $value
 * @param string[] $placeholders
 */
function cleanInput(mixed $value, array $placeholders = []): string
{
    if (!is_string($value)) {
        return '';
    }
    $trimmed = trim($value);
    if ($trimmed === '' || in_array($trimmed, $placeholders, true)) {
        return '';
    }
    return $trimmed;
}

$isPost = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$formType = $isPost ? cleanInput($_POST['form_type'] ?? '') : '';

$screenTitle = 'ผลการส่งข้อมูลฟอร์ม';
$sectionTitle = 'สรุปข้อมูลที่ส่งมายัง Server';
$errors = [];
$submittedFields = [];

if (!$isPost) {
    $errors[] = 'กรุณาส่งข้อมูลผ่านแบบฟอร์มจากหน้าหลัก (Method POST เท่านั้น)';
} else {
    switch ($formType) {
        // ---------------------------------------------------------
        // 1. ฟอร์มเข้าสู่ระบบ (form-login)
        // ---------------------------------------------------------
        case 'login':
            $screenTitle = 'เข้าสู่ระบบ (PHP)';
            $sectionTitle = 'ผลการตรวจสอบข้อมูลเข้าสู่ระบบ';

            $username = cleanInput($_POST['login-username'] ?? '');
            $password = cleanInput($_POST['login-password'] ?? '');

            if ($username === '' || mb_strlen($username) < 2) {
                $errors[] = 'กรุณากรอกชื่อผู้ใช้งานอย่างน้อย 2 ตัวอักษร';
            }
            if ($password === '' || mb_strlen($password) < 4) {
                $errors[] = 'กรุณากรอกรหัสผ่านอย่างน้อย 4 ตัวอักษร';
            }

            if (empty($errors)) {
                $submittedFields = [
                    'ประเภทฟอร์ม' => 'เข้าสู่ระบบ',
                    'ชื่อผู้ใช้งาน' => $username,
                    'รหัสผ่าน' => str_repeat('•', min(8, mb_strlen($password))) . ' (ซ่อนรหัสผ่านเพื่อความปลอดภัย)',
                ];
            }
            break;

        // ---------------------------------------------------------
        // 2. ฟอร์มบันทึกการบำรุงรักษา (form-maintenance)
        // ---------------------------------------------------------
        case 'maintenance':
            $screenTitle = 'บันทึกการบำรุงรักษา (PHP)';
            $sectionTitle = 'ข้อมูลการบำรุงรักษาที่ได้รับ';

            $vehicleId = cleanInput($_POST['mnt-select-vehicle'] ?? '');
            $serviceDate = cleanInput($_POST['mnt-input-date'] ?? '', ['วันที่เข้ารับบริการ : วัน/เดือน/ปี']);
            $mileage = cleanInput($_POST['mnt-input-mileage'] ?? '', ['เลขไมล์ : กรอกจำนวนกิโลเมตร']);
            $serviceType = cleanInput($_POST['mnt-select-type'] ?? '');
            $details = cleanInput($_POST['mnt-input-details'] ?? '', ['รายละเอียดงาน / อะไหล่ที่ใช้']);
            $provider = cleanInput($_POST['mnt-input-provider'] ?? '', ['ผู้ดำเนินการ : ระบุชื่อหรืออู่ซ่อม']);
            $cost = cleanInput($_POST['mnt-input-cost'] ?? '', ['ค่าแรง / ค่าอะไหล่ / ค่าใช้จ่ายอื่น']);

            if ($vehicleId === '') {
                $errors[] = 'กรุณาเลือกรถที่เข้ารับบริการ';
            }
            if ($serviceDate === '') {
                $errors[] = 'กรุณากรอกวันที่เข้ารับบริการ';
            }
            if ($mileage === '' || !is_numeric($mileage) || (float)$mileage < 0) {
                $errors[] = 'กรุณากรอกเลขไมล์เป็นตัวเลขที่มากกว่าหรือเท่ากับ 0';
            }
            if ($serviceType === '') {
                $errors[] = 'กรุณาเลือกประเภทงานบำรุงรักษา';
            }
            if ($details === '' || mb_strlen($details) < 3) {
                $errors[] = 'กรุณากรอกรายละเอียดงาน / อะไหล่ที่ใช้ อย่างน้อย 3 ตัวอักษร';
            }
            if ($provider === '' || mb_strlen($provider) < 2) {
                $errors[] = 'กรุณาระบุชื่อผู้ดำเนินการหรืออู่ซ่อม';
            }
            if ($cost === '') {
                $errors[] = 'กรุณาระบุค่าแรง / ค่าอะไหล่ / ค่าใช้จ่ายอื่น';
            } elseif (is_numeric($cost) && (float)$cost < 0) {
                $errors[] = 'ค่าใช้จ่ายต้องไม่น้อยกว่า 0';
            }

            if (empty($errors)) {
                $submittedFields = [
                    'รหัสรถ' => $vehicleId,
                    'วันที่เข้ารับบริการ' => $serviceDate,
                    'เลขไมล์ (กม.)' => number_format((float)$mileage),
                    'ประเภทงาน' => $serviceType,
                    'รายละเอียดงาน / อะไหล่' => $details,
                    'ผู้ดำเนินการ / อู่ซ่อม' => $provider,
                    'ค่าใช้จ่าย' => is_numeric($cost) ? number_format((float)$cost, 2) . ' บาท' : $cost,
                ];
            }
            break;

        // ---------------------------------------------------------
        // 3. ฟอร์มแจ้งปัญหารถ (form-report-issue)
        // ---------------------------------------------------------
        case 'report_issue':
            $screenTitle = 'แจ้งปัญหารถ (PHP)';
            $sectionTitle = 'ข้อมูลการแจ้งปัญหาที่ได้รับ';

            $vehicleId = cleanInput($_POST['issue-select-vehicle'] ?? '');
            $reportedDate = cleanInput($_POST['issue-input-date'] ?? '', ['วันที่พบปัญหา : วัน/เดือน/ปี']);
            $description = cleanInput($_POST['issue-input-desc'] ?? '', ['อาการที่พบ / รายละเอียดปัญหา']);
            $urgency = cleanInput($_POST['issue-urgency'] ?? 'normal');

            $urgencyLabels = [
                'normal' => 'ปกติ',
                'urgent' => 'เร่งด่วน',
                'emergency' => 'ฉุกเฉิน',
            ];

            if ($vehicleId === '') {
                $errors[] = 'กรุณาเลือกรถที่พบปัญหา';
            }
            if ($reportedDate === '') {
                $errors[] = 'กรุณากรอกวันที่พบปัญหา';
            }
            if ($description === '' || mb_strlen($description) < 5) {
                $errors[] = 'กรุณากรอกอาการที่พบ / รายละเอียดปัญหา อย่างน้อย 5 ตัวอักษร';
            }
            if (!array_key_exists($urgency, $urgencyLabels)) {
                $errors[] = 'ระดับความเร่งด่วนไม่ถูกต้อง';
            }

            if (empty($errors)) {
                $submittedFields = [
                    'รหัสรถ' => $vehicleId,
                    'วันที่พบปัญหา' => $reportedDate,
                    'อาการ / รายละเอียดปัญหา' => $description,
                    'ระดับความเร่งด่วน' => $urgencyLabels[$urgency],
                ];
            }
            break;

        // ---------------------------------------------------------
        // 4. ฟอร์มเพิ่มข้อมูลรถใหม่ (form-add-vehicle)
        // ---------------------------------------------------------
        case 'add_vehicle':
            $screenTitle = 'เพิ่มข้อมูลรถใหม่ (PHP)';
            $sectionTitle = 'ข้อมูลรถใหม่ที่ได้รับ';

            $plate = cleanInput($_POST['veh-plate'] ?? '');
            $brand = cleanInput($_POST['veh-brand'] ?? '');
            $model = cleanInput($_POST['veh-model'] ?? '');
            $type = cleanInput($_POST['veh-type'] ?? '');
            $mileage = cleanInput($_POST['veh-mileage'] ?? '');

            $allowedTypes = ['รถกระบะ', 'รถตู้', 'รถเก๋ง', 'รถบรรทุก'];

            if ($plate === '') {
                $errors[] = 'กรุณากรอกทะเบียนรถ';
            }
            if ($brand === '') {
                $errors[] = 'กรุณากรอกยี่ห้อรถ';
            }
            if ($model === '') {
                $errors[] = 'กรุณากรอกรุ่นรถ';
            }
            if (!in_array($type, $allowedTypes, true)) {
                $errors[] = 'ประเภทรถที่เลือกไม่ถูกต้อง';
            }
            if ($mileage === '' || !is_numeric($mileage) || (float)$mileage < 0) {
                $errors[] = 'กรุณากรอกเลขไมล์ปัจจุบันเป็นตัวเลขที่มากกว่าหรือเท่ากับ 0';
            }

            if (empty($errors)) {
                $submittedFields = [
                    'ทะเบียนรถ' => $plate,
                    'ยี่ห้อ' => $brand,
                    'รุ่น' => $model,
                    'ประเภทรถ' => $type,
                    'เลขไมล์ปัจจุบัน (กม.)' => number_format((float)$mileage),
                ];
            }
            break;

        // ---------------------------------------------------------
        // 5. ฟอร์มแก้ไขกำหนดการบำรุงรักษา (form-edit-schedule)
        // ---------------------------------------------------------
        case 'edit_schedule':
            $screenTitle = 'แก้ไขกำหนดการ (PHP)';
            $sectionTitle = 'ข้อมูลกำหนดการที่ได้รับ';

            $plate = cleanInput($_POST['sch-edit-plate'] ?? '');
            $serviceType = cleanInput($_POST['sch-edit-type'] ?? '');
            $targetDate = cleanInput($_POST['sch-edit-date'] ?? '');
            $targetMileage = cleanInput($_POST['sch-edit-mileage'] ?? '');
            $status = cleanInput($_POST['sch-edit-status'] ?? '');

            $statusLabels = [
                'upcoming' => 'ใกล้ถึงกำหนด',
                'overdue' => 'เกินกำหนด',
                'normal' => 'ปกติ',
            ];

            if ($plate === '') {
                $errors[] = 'ไม่พบข้อมูลทะเบียนรถ';
            }
            if ($serviceType === '' || mb_strlen($serviceType) < 2) {
                $errors[] = 'กรุณากรอกรายการตรวจเช็ก';
            }
            if ($targetDate === '' && $targetMileage === '') {
                $errors[] = 'กรุณาระบุวันที่เป้าหมาย หรือเลขไมล์เป้าหมายอย่างน้อย 1 อย่าง';
            }
            if ($targetMileage !== '' && (!is_numeric($targetMileage) || (float)$targetMileage < 0)) {
                $errors[] = 'เลขไมล์เป้าหมายต้องเป็นตัวเลขที่มากกว่าหรือเท่ากับ 0';
            }
            if (!array_key_exists($status, $statusLabels)) {
                $errors[] = 'สถานะกำหนดการไม่ถูกต้อง';
            }

            if (empty($errors)) {
                $submittedFields = [
                    'ทะเบียนรถ' => $plate,
                    'รายการตรวจเช็ก' => $serviceType,
                    'วันที่เป้าหมาย' => $targetDate !== '' ? $targetDate : '-',
                    'เลขไมล์เป้าหมาย (กม.)' => $targetMileage !== '' ? number_format((float)$targetMileage) : '-',
                    'สถานะ' => $statusLabels[$status],
                ];
            }
            break;

        default:
            $errors[] = 'ไม่พบประเภทฟอร์มที่รองรับ กรุณาส่งข้อมูลจากหน้าแบบฟอร์มหลัก';
            break;
    }
}
?>
<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title><?php echo e($screenTitle); ?> - ระบบบันทึกการบำรุงรักษารถ</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Prompt:wght@400;500;600;700&family=Sarabun:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/style.css">
  <link rel="stylesheet" href="css/components.css">
</head>
<body>

  <aside class="demo-utility-strip" aria-label="แถบสถานะ PHP Handler">
    <div class="demo-title-group">
      <span class="demo-pill-badge">PHP Handler</span>
      <span>ประมวลผลข้อมูลด้วย Vanilla PHP (ยังไม่เชื่อมต่อฐานข้อมูล)</span>
    </div>
    <div class="demo-controls-group">
      <a href="index.html" class="demo-reset-btn" style="text-decoration: none;">⬅️ กลับหน้าหลัก</a>
    </div>
  </aside>

  <main class="app-canvas">
    <div class="phone-mockup-frame">
      <section class="app-screen active">
        <div class="screen-navy-header"><?php echo e($screenTitle); ?></div>

        <div class="section-title-navy"><?php echo e($sectionTitle); ?></div>

        <?php if (!empty($errors)): ?>
          <div class="info-box-pale-blue text-status-red" style="font-weight: 600;">
            พบข้อผิดพลาดในการตรวจสอบข้อมูล (Server-side Validation)
          </div>

          <div class="info-box-white" style="line-height: 1.7;">
            <ul style="margin: 0; padding-left: 18px; color: #b91c1c;">
              <?php foreach ($errors as $error): ?>
                <li><?php echo e($error); ?></li>
              <?php endforeach; ?>
            </ul>
          </div>

          <button type="button" class="btn-blue-action" onclick="history.back()">กลับไปแก้ไขข้อมูล</button>
        <?php else: ?>
          <div class="info-box-pale-blue text-status-green" style="font-weight: 600;">
            ตรวจสอบข้อมูลผ่านเรียบร้อยแล้ว
          </div>

          <div class="info-box-white" style="line-height: 1.8;">
            <?php foreach ($submittedFields as $label => $value): ?>
              <div style="border-bottom: 1px solid #e2e8f0; padding: 6px 0;">
                <strong style="color: #17375e;"><?php echo e($label); ?> :</strong>
                <span><?php echo e($value); ?></span>
              </div>
            <?php endforeach; ?>
          </div>

          <div class="helper-text-muted" style="margin: 10px 0;">
            หมายเหตุ: ข้อมูลนี้แสดงผลจากการรับค่าด้วย PHP ชั่วคราว ยังไม่ได้ถูกบันทึกลงในฐานข้อมูลจริง
          </div>

          <a href="index.html" class="btn-blue-action" style="display: block; text-align: center; text-decoration: none;">กลับหน้าหลัก</a>
        <?php endif; ?>

        <div class="screen-bottom-spacer"></div>

        <nav class="phone-bottom-nav" aria-label="แถบเมนูหลัก">
          <a class="bottom-nav-link" href="index.html">หน้าหลัก</a>
        </nav>
      </section>
    </div>
  </main>

</body>
</html>
