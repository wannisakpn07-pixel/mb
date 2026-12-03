/**
 * store.js
 * จัดการ State จำลอง (In-Memory / Client-side Mock State)
 * รองรับทั้ง 8 หน้าจอตาม Wireframe:
 * ชุดที่ 1: เข้าสู่ระบบ, แผงควบคุม, รายการข้อมูลรถ, รายละเอียดรถและประวัติ
 * ชุดที่ 2: บันทึกการบำรุงรักษา, กำหนดการบำรุงรักษา, แจ้งปัญหารถ, รายงานการบำรุงรักษารถ
 */

class MockStore {
  constructor() {
    this.STORAGE_KEY = "VEHICLE_MNT_DEMO_DATA_V5";
    this.CURRENT_ROLE_KEY = "VEHICLE_MNT_CURRENT_ROLE_V5";
    this.AUTH_KEY = "VEHICLE_MNT_IS_AUTH_V5";
    this.data = this.loadData();
    this.currentRole = localStorage.getItem(this.CURRENT_ROLE_KEY) || "officer";
    this.currentUser = this.getUserByRole(this.currentRole);
    this.isLoggedIn = localStorage.getItem(this.AUTH_KEY) === "true";
    this.listeners = [];
  }

  loadData() {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.vehicles && parsed.vehicles.length >= 24 && parsed.maintenanceLogs && parsed.maintenanceLogs.length === 8) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn("ไม่สามารถอ่านจาก LocalStorage ได้ ใช้ข้อมูลเริ่มต้นแทน", e);
    }
    return JSON.parse(JSON.stringify(window.INITIAL_MOCK_DATA || {}));
  }

  saveToLocalStorage() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
      this.notifyListeners();
    } catch (e) {
      console.error("LocalStorage save error", e);
    }
  }

  resetToInitial() {
    this.data = JSON.parse(JSON.stringify(window.INITIAL_MOCK_DATA || {}));
    this.saveToLocalStorage();
    return {
      success: true,
      isMock: true,
      message: "รีเซ็ตข้อมูลจำลองกลับสู่ค่าเริ่มต้นตาม Wireframe เรียบร้อยแล้ว (24 คัน, 8 งานซ่อม 27,800 บาท)"
    };
  }

  subscribe(listener) {
    this.listeners.push(listener);
  }

  notifyListeners() {
    this.listeners.forEach(fn => fn(this.data));
  }

  // --- Auth & Role ---
  login(username, password) {
    const user = (this.data.users || []).find(u => u.username.toLowerCase() === (username || "").trim().toLowerCase());
    if (user) {
      this.currentUser = user;
      this.currentRole = user.role;
    } else {
      this.currentRole = "officer";
      this.currentUser = this.getUserByRole("officer");
    }
    this.isLoggedIn = true;
    localStorage.setItem(this.AUTH_KEY, "true");
    localStorage.setItem(this.CURRENT_ROLE_KEY, this.currentRole);
    this.notifyListeners();
    return {
      success: true,
      user: this.currentUser,
      role: this.currentRole
    };
  }

  logout() {
    this.isLoggedIn = false;
    localStorage.removeItem(this.AUTH_KEY);
    this.notifyListeners();
  }

  getCurrentRole() {
    return this.currentRole;
  }

  getCurrentUser() {
    return this.currentUser;
  }

  getUserByRole(role) {
    return (this.data.users || []).find(u => u.role === role) || this.data.users[0];
  }

  switchRole(role) {
    this.currentRole = role;
    this.currentUser = this.getUserByRole(role);
    localStorage.setItem(this.CURRENT_ROLE_KEY, role);
    this.notifyListeners();
    return {
      success: true,
      role: this.currentRole,
      user: this.currentUser,
      message: `สลับบทบาทเป็น "${this.currentUser.roleLabel}" เรียบร้อยแล้ว`
    };
  }

  // --- ข้อมูลรถ (Vehicles) ---
  getVehicles(filter = {}) {
    let list = [...(this.data.vehicles || [])];

    if (filter.query) {
      const q = filter.query.trim().toLowerCase();
      list = list.filter(v =>
        (v.plateNumber && v.plateNumber.toLowerCase().includes(q)) ||
        (v.brand && v.brand.toLowerCase().includes(q)) ||
        (v.model && v.model.toLowerCase().includes(q)) ||
        (v.type && v.type.toLowerCase().includes(q))
      );
    }

    if (filter.status && filter.status !== "all") {
      list = list.filter(v => v.status === filter.status);
    }

    return list;
  }

  getVehicleById(id) {
    return (this.data.vehicles || []).find(v => v.id === id) || null;
  }

  getVehicleByPlate(plate) {
    return (this.data.vehicles || []).find(v => v.plateNumber.replace(/\s+/g, "").includes(plate.replace(/\s+/g, ""))) || null;
  }

  checkDuplicatePlate(plate, excludeId = null) {
    const cleanPlate = plate.replace(/\s+/g, "").toLowerCase();
    return (this.data.vehicles || []).some(v =>
      v.id !== excludeId && v.plateNumber.replace(/\s+/g, "").toLowerCase() === cleanPlate
    );
  }

  addVehicle(vehicleData) {
    const newId = `V${String((this.data.vehicles.length || 0) + 1).padStart(2, "0")}`;
    const newVehicle = {
      id: newId,
      plateNumber: vehicleData.plateNumber.trim(),
      brand: vehicleData.brand.trim(),
      model: vehicleData.model.trim(),
      year: parseInt(vehicleData.year, 10) || 2566,
      type: `${vehicleData.type || "รถกระบะ"} ${vehicleData.brand.trim()}`,
      vehicleCategory: vehicleData.type || "รถกระบะ",
      currentMileage: parseInt(vehicleData.currentMileage, 10) || 0,
      assignedDriver: vehicleData.assignedDriver?.trim() || "ยังไม่ได้ระบุ",
      department: vehicleData.department?.trim() || "ส่วนกลาง",
      status: "normal",
      statusLabel: "ใช้งานปกติ",
      lastServiceDate: "-",
      fuelType: "ดีเซล",
      vinNumber: "-"
    };

    this.data.vehicles.unshift(newVehicle);
    this.saveToLocalStorage();

    return {
      success: true,
      isMock: true,
      item: newVehicle,
      message: "⚠️ บันทึกข้อมูลรถในโหมดจำลองสำเร็จ!"
    };
  }

  updateVehicleMileage(vehicleId, newMileage, serviceDate = null) {
    const v = this.getVehicleById(vehicleId);
    if (v) {
      if (newMileage > v.currentMileage) {
        v.currentMileage = newMileage;
      }
      if (serviceDate) {
        v.lastServiceDate = serviceDate;
      }
      this.saveToLocalStorage();
    }
  }

  // --- ประวัติการบำรุงรักษา (Maintenance Logs) ---
  getMaintenanceLogs(filter = {}) {
    let list = [...(this.data.maintenanceLogs || [])];

    if (filter.vehicleId && filter.vehicleId !== "all") {
      list = list.filter(l => l.vehicleId === filter.vehicleId);
    }

    return list;
  }

  addMaintenanceLog(logData) {
    const newId = `MNT-2026-${String((this.data.maintenanceLogs.length || 0) + 1).padStart(3, "0")}`;
    const total = parseFloat(logData.totalCost) || (parseFloat(logData.laborCost || 0) + parseFloat(logData.partsCost || 0) + parseFloat(logData.otherCost || 0)) || 2500;

    const newLog = {
      id: newId,
      vehicleId: logData.vehicleId,
      serviceDate: logData.serviceDate || "12/10/2569",
      serviceType: logData.serviceType.trim(),
      mileageAtService: parseInt(logData.mileageAtService, 10) || 85200,
      serviceProvider: logData.serviceProvider?.trim() || "ศูนย์บริการโตโยต้า",
      details: logData.details?.trim() || logData.serviceType.trim(),
      partsChanged: logData.partsChanged?.trim() || "น้ำมันเครื่องสังเคราะห์แท้ 7L",
      laborCost: parseFloat(logData.laborCost) || 500,
      partsCost: parseFloat(logData.partsCost) || 2000,
      otherCost: 0,
      totalCost: total,
      hasAttachment: true,
      recordedBy: `${this.currentUser.name} (${this.currentUser.roleLabel})`,
      recordedAt: new Date().toLocaleDateString("th-TH")
    };

    this.data.maintenanceLogs.unshift(newLog);
    this.updateVehicleMileage(logData.vehicleId, newLog.mileageAtService, logData.serviceDate);
    this.saveToLocalStorage();

    return {
      success: true,
      isMock: true,
      item: newLog,
      message: "⚠️ บันทึกข้อมูลการบำรุงรักษาในโหมดจำลองสำเร็จ!"
    };
  }

  // --- กำหนดการ (Schedules) ---
  getSchedules(filter = {}) {
    let list = [...(this.data.schedules || [])];

    if (filter.status && filter.status !== "all") {
      if (filter.status === "upcoming") {
        list = list.filter(s => s.status === "upcoming");
      } else if (filter.status === "overdue") {
        list = list.filter(s => s.status === "overdue");
      }
    }

    return list;
  }

  addSchedule(scheduleData) {
    const newId = `SCH-${String((this.data.schedules.length || 0) + 1).padStart(3, "0")}`;
    const newSchedule = {
      id: newId,
      vehicleId: scheduleData.vehicleId,
      plateNumber: scheduleData.plateNumber || "กข 1234",
      serviceType: scheduleData.serviceType.trim(),
      targetDate: scheduleData.targetDate || "20/11/2569",
      targetMileage: parseInt(scheduleData.targetMileage, 10) || 90000,
      status: scheduleData.status || "upcoming",
      statusLabel: scheduleData.statusLabel || "ใกล้ถึงกำหนด",
      notes: scheduleData.notes?.trim() || ""
    };

    this.data.schedules.unshift(newSchedule);
    this.saveToLocalStorage();

    return {
      success: true,
      isMock: true,
      item: newSchedule,
      message: "⚠️ บันทึกกำหนดการสำเร็จ!"
    };
  }

  // --- Dashboard KPIs ---
  getDashboardKPIs() {
    const vehicles = this.data.vehicles || [];
    const schedules = this.data.schedules || [];

    const totalVehicles = vehicles.length || 24;
    const upcomingSchedules = schedules.filter(s => s.status === "upcoming").length || 5;
    const overdueSchedules = schedules.filter(s => s.status === "overdue" || s.status === "due").length || 2;
    const monthlyExpenses = 18500;
    const latestAlertText = "รายการแจ้งเตือนล่าสุด : รถทะเบียน กข 1234";

    return {
      totalVehicles,
      upcomingSchedules,
      overdueSchedules,
      monthlyExpenses,
      latestAlertText
    };
  }

  // --- แจ้งปัญหา (Issues) ---
  getIssues(filter = {}) {
    return [...(this.data.issues || [])];
  }

  addIssue(issueData) {
    const newId = `ISS-2569-${String((this.data.issues.length || 0) + 1).padStart(3, "0")}`;
    const vehicle = this.getVehicleById(issueData.vehicleId);
    const newIssue = {
      id: newId,
      vehicleId: issueData.vehicleId,
      plateNumber: vehicle ? vehicle.plateNumber : (issueData.plateNumber || "กข 1234"),
      reportedDate: issueData.reportedDate || "19/11/2569",
      description: issueData.description.trim(),
      urgency: issueData.urgency || "urgent",
      urgencyLabel: issueData.urgency === "urgent" ? "เร่งด่วน" : (issueData.urgency === "emergency" ? "ฉุกเฉิน" : "ปกติ"),
      status: "pending",
      statusLabel: "รอตรวจสอบ",
      reportedBy: `${this.currentUser.name} (${this.currentUser.roleLabel})`
    };

    this.data.issues.unshift(newIssue);
    this.saveToLocalStorage();
    return {
      success: true,
      isMock: true,
      item: newIssue,
      message: "⚠️ ส่งแจ้งปัญหาในโหมดจำลองสำเร็จ! (ระบบแสดงข้อความยืนยันหลังส่ง)"
    };
  }

  // --- รายงานการบำรุงรักษา (Reports) ---
  getReportData(filters = {}) {
    const logs = [...(this.data.maintenanceLogs || [])];
    const totalCount = logs.length;
    const totalExpense = logs.reduce((sum, item) => sum + (item.totalCost || 0), 0); // 27,800 บาท

    return {
      logs,
      totalCount,
      totalExpense
    };
  }
}

// Global Store Instance
window.mockStore = new MockStore();
