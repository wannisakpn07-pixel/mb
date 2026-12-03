/**
 * validation.js
 * ระบบตรวจสอบความถูกต้องของฟอร์ม (Form Validation)
 * อ้างอิงตามหัวข้อ 7 ใน DESIGN.md:
 * - ทะเบียนรถ: จำเป็น, ตรวจสอบรูปแบบ, ตรวจสอบทะเบียนซ้ำ
 * - วันที่: จำเป็น, รูปแบบวันที่ถูกต้อง
 * - เลขไมล์: จำเป็น, ตัวเลขไม่ติดลบ, ตรวจสอบว่าไม่น้อยกว่าเลขไมล์ล่าสุด
 * - ค่าแรง/ค่าอะไหล่/อื่นๆ: ตัวเลขไม่ติดลบ
 * - รายการซ่อม: จำเป็น, ระบุชัดเจน
 * - แจ้งปัญหา: จำเป็น, อธิบายอาการชัดเจน
 */

const FormValidator = {
  // ลบข้อความแจ้งเตือนข้อผิดพลาดเดิมออกจากฟอร์ม
  clearErrors(formElement) {
    if (!formElement) return;
    const errorMessages = formElement.querySelectorAll(".form-error-msg");
    errorMessages.forEach(el => el.remove());

    const errorInputs = formElement.querySelectorAll(".input-error");
    errorInputs.forEach(el => el.classList.remove("input-error"));

    const alertBox = formElement.querySelector(".form-alert-box");
    if (alertBox) alertBox.remove();
  },

  // แสดงข้อผิดพลาดที่ช่องกรอกข้อมูล (Inline Error)
  showFieldError(inputElement, message) {
    if (!inputElement) return;
    inputElement.classList.add("input-error");

    const parent = inputElement.closest(".form-group") || inputElement.parentElement;
    let errorSpan = parent.querySelector(".form-error-msg");
    if (!errorSpan) {
      errorSpan = document.createElement("span");
      errorSpan.className = "form-error-msg";
      parent.appendChild(errorSpan);
    }
    errorSpan.innerHTML = `<span class="error-icon">⚠️</span> ${message}`;
  },

  // แสดงกล่องแจ้งเตือนรวมด้านบนฟอร์ม
  showFormAlert(formElement, message, type = "danger") {
    if (!formElement) return;
    let alertBox = formElement.querySelector(".form-alert-box");
    if (!alertBox) {
      alertBox = document.createElement("div");
      alertBox.className = `form-alert-box alert-${type}`;
      formElement.insertBefore(alertBox, formElement.firstChild);
    }
    alertBox.innerHTML = `
      <div class="alert-content">
        <span class="alert-icon">${type === "danger" ? "🛑" : "⚠️"}</span>
        <span>${message}</span>
      </div>
    `;
    alertBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  },

  // 1. ตรวจสอบฟอร์มเพิ่มข้อมูลรถ
  validateVehicleForm(formData, store) {
    const errors = {};

    // ทะเบียนรถ
    if (!formData.plateNumber || formData.plateNumber.trim() === "") {
      errors.plateNumber = "กรุณากรอกทะเบียนรถ (เช่น 1กข-4567 กรุงเทพมหานคร)";
    } else if (store && store.checkDuplicatePlate(formData.plateNumber)) {
      errors.plateNumber = "ทะเบียนรถนี้มีอยู่ในระบบแล้ว กรุณาตรวจสอบ";
    }

    // ยี่ห้อ
    if (!formData.brand || formData.brand.trim() === "") {
      errors.brand = "กรุณากรอกยี่ห้อรถ (เช่น Toyota, Isuzu)";
    }

    // รุ่น
    if (!formData.model || formData.model.trim() === "") {
      errors.model = "กรุณากรอกรุ่นรถ (เช่น Hilux Revo)";
    }

    // ปี ค.ศ.
    const year = parseInt(formData.year, 10);
    const currentYear = new Date().getFullYear();
    if (!formData.year || isNaN(year) || year < 1990 || year > currentYear + 1) {
      errors.year = `กรุณากรอกปี ค.ศ. ที่ถูกต้อง (ระหว่าง 1990 - ${currentYear + 1})`;
    }

    // เลขไมล์ปัจจุบัน
    const mileage = parseInt(formData.currentMileage, 10);
    if (formData.currentMileage === "" || isNaN(mileage) || mileage < 0) {
      errors.currentMileage = "กรุณาระบุเลขไมล์เริ่มต้นที่เป็นตัวเลข 0 หรือมากกว่า";
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  },

  // 2. ตรวจสอบฟอร์มบันทึกการบำรุงรักษา
  validateMaintenanceForm(formData, selectedVehicle) {
    const errors = {};

    // เลือกรถ
    if (!formData.vehicleId || formData.vehicleId === "") {
      errors.vehicleId = "กรุณาเลือกรถที่เข้ารับบริการ";
    }

    // วันที่ซ่อม
    if (!formData.serviceDate) {
      errors.serviceDate = "กรุณาระบุวันที่เข้ารับบริการ";
    } else {
      const selectedDate = new Date(formData.serviceDate);
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (selectedDate > today) {
        errors.serviceDate = "วันที่เข้ารับบริการต้องไม่ใช่วันในอนาคต";
      }
    }

    // เลขไมล์ขณะเข้ารับบริการ
    const mileage = parseInt(formData.mileageAtService, 10);
    if (!formData.mileageAtService || isNaN(mileage) || mileage < 0) {
      errors.mileageAtService = "กรุณากรอกเลขไมล์ที่เป็นตัวเลขจำนวนเต็มบวก";
    } else if (selectedVehicle && mileage < selectedVehicle.currentMileage) {
      // ตรวจสอบเลขไมล์น้อยกว่าเลขไมล์ล่าสุด (ตามที่ระบุใน DESIGN.md)
      errors.mileageAtService = `เลขไมล์น้อยกว่าประวัติล่าสุด (${selectedVehicle.currentMileage.toLocaleString()} กม.) กรุณาตรวจสอบ`;
    }

    // รายการซ่อม
    if (!formData.serviceType || formData.serviceType.trim().length < 3) {
      errors.serviceType = "กรุณากรอกรายการซ่อมหรือประเภทงานให้ชัดเจน (อย่างน้อย 3 ตัวอักษร)";
    }

    // ศูนย์บริการ/อู่ซ่อม
    if (!formData.serviceProvider || formData.serviceProvider.trim().length < 2) {
      errors.serviceProvider = "กรุณาระบุชื่ออู่ซ่อมหรือศูนย์บริการ";
    }

    // รายละเอียดงาน
    if (!formData.details || formData.details.trim().length < 5) {
      errors.details = "กรุณากรอกรายละเอียดงานซ่อมแซมให้ชัดเจน";
    }

    // ค่าใช้จ่าย: ค่าแรง, ค่าอะไหล่, ค่าใช้จ่ายอื่น
    const labor = parseFloat(formData.laborCost);
    if (isNaN(labor) || labor < 0) {
      errors.laborCost = "ค่าแรงต้องเป็นตัวเลข 0 ขึ้นไป";
    }

    const parts = parseFloat(formData.partsCost);
    if (isNaN(parts) || parts < 0) {
      errors.partsCost = "ค่าอะไหล่ต้องเป็นตัวเลข 0 ขึ้นไป";
    }

    const other = parseFloat(formData.otherCost);
    if (isNaN(other) || other < 0) {
      errors.otherCost = "ค่าใช้จ่ายอื่นต้องเป็นตัวเลข 0 ขึ้นไป";
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  },

  // 3. ตรวจสอบฟอร์มแจ้งปัญหารถ (FR-09)
  validateIssueForm(formData) {
    const errors = {};

    if (!formData.vehicleId || formData.vehicleId === "") {
      errors.vehicleId = "กรุณาเลือกรถที่พบปัญหา";
    }

    if (!formData.reportedDate) {
      errors.reportedDate = "กรุณาระบุวันที่พบปัญหา";
    }

    if (!formData.description || formData.description.trim().length < 10) {
      errors.description = "กรุณาระบุอาการผิดปกติให้ชัดเจน (อย่างน้อย 10 ตัวอักษร)";
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  },

  // 4. ตรวจสอบฟอร์มกำหนดการบำรุงรักษา (FR-05)
  validateScheduleForm(formData) {
    const errors = {};

    if (!formData.vehicleId || formData.vehicleId === "") {
      errors.vehicleId = "กรุณาเลือกรถ";
    }

    if (!formData.serviceType || formData.serviceType.trim().length < 3) {
      errors.serviceType = "กรุณาระบุรายการที่ต้องตรวจเช็ก";
    }

    if (!formData.targetDate && !formData.targetMileage) {
      errors.targetDate = "กรุณาระบุวันนัดหมายหรือเลขไมล์เป้าหมายอย่างน้อยหนึ่งอย่าง";
    }

    if (formData.targetMileage && (isNaN(parseInt(formData.targetMileage, 10)) || parseInt(formData.targetMileage, 10) <= 0)) {
      errors.targetMileage = "เลขไมล์เป้าหมายต้องเป็นตัวเลขบวก";
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  }
};

window.FormValidator = FormValidator;
