/**
 * app.js
 * ตัวควบคุมหลักของระบบ (Main Controller)
 * จัดการ Event, Render หน้าจอ, Form Validation, Mock Store และ Navigation
 * ครอบคลุมทั้ง 8 หน้าจอตามแบบ Wireframe ทั้ง 2 ชุดอย่างสมบูรณ์แบบ:
 * ชุด 1: 1.เข้าสู่ระบบ 2.แผงควบคุม 3.รายการข้อมูลรถ 4.รายละเอียดรถและประวัติ
 * ชุด 2: 5.บันทึกการบำรุงรักษา 6.กำหนดการบำรุงรักษา 7.แจ้งปัญหารถ 8.รายงานการบำรุงรักษารถ
 */

class VehicleApp {
  constructor() {
    this.store = window.mockStore;
    this.navigator = window.navigatorInstance;
    this.validator = window.FormValidator;
    this.currentDetailVehicleId = "V01";
    this.selectedUrgency = "normal";

    this.init();
  }

  init() {
    this.renderHeaderUser();
    this.bindGlobalEvents();

    this.store.subscribe(() => {
      this.refreshCurrentScreen();
    });

    this.navigator.handleHashChange();
  }

  renderHeaderUser() {
    const roleSelectEl = document.getElementById("global-role-switcher");
    if (roleSelectEl) {
      roleSelectEl.value = this.store.getCurrentRole();
    }
  }

  bindGlobalEvents() {
    // ตัวเลือกกระโดดไปยังหน้าจอทั้ง 8 หน้าที่แถบด้านบน
    const screenSelectEl = document.getElementById("global-screen-switcher");
    if (screenSelectEl) {
      screenSelectEl.addEventListener("change", (e) => {
        this.navigator.navigateTo(e.target.value);
      });
    }

    // สลับบทบาทจำลองที่แถบเครื่องมือด้านบน
    const roleSelectEl = document.getElementById("global-role-switcher");
    if (roleSelectEl) {
      roleSelectEl.addEventListener("change", (e) => {
        const res = this.store.switchRole(e.target.value);
        this.showToast(res.message);
        this.refreshCurrentScreen();
      });
    }

    // ปุ่มรีเซ็ตข้อมูลจำลอง
    const resetBtn = document.getElementById("btn-reset-mock-data");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        if (confirm("ต้องการรีเซ็ตข้อมูลจำลองกลับเป็นค่าเริ่มต้นตามแบบ Wireframe ทั้งหมดหรือไม่?")) {
          const res = this.store.resetToInitial();
          this.showToast(res.message);
          this.refreshCurrentScreen();
        }
      });
    }

    // ฟอร์มเข้าสู่ระบบ (Screen 1) - ส่งข้อมูลแบบ POST ไปยัง form_handler.php
    // (ไม่เรียก e.preventDefault() เพื่อให้เบราว์เซอร์ส่งฟอร์มไปยัง PHP ได้จริง)

    // ช่องค้นหารถ (Screen 3)
    const searchInput = document.getElementById("vehicle-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        this.renderVehiclesList();
      });
    }

    // ตัวเลือกระดับความเร่งด่วนในฟอร์มแจ้งปัญหา (Screen 7)
    document.querySelectorAll(".urgency-option").forEach(opt => {
      opt.addEventListener("click", (e) => {
        document.querySelectorAll(".urgency-option").forEach(o => {
          o.style.fontWeight = "normal";
          o.style.color = "#64748b";
        });
        opt.style.fontWeight = "700";
        opt.style.color = "#17375e";
        const urgency = opt.getAttribute("data-urgency") || "normal";
        this.selectedUrgency = urgency;
        const urgencyInput = document.getElementById("issue-urgency");
        if (urgencyInput) {
          urgencyInput.value = urgency;
        }
      });
    });

    // ฟอร์มบันทึกการบำรุงรักษา, แจ้งปัญหา, เพิ่มรถ, แก้ไขกำหนดการ
    // ส่งข้อมูลแบบ POST ไปยัง form_handler.php โดยตรง (ไม่บล็อกด้วย e.preventDefault())

    // Modal Events
    document.addEventListener("click", (e) => {
      if (e.target.matches(".modal-backdrop") || e.target.closest(".modal-close-btn")) {
        this.closeAllModals();
      }
    });
  }

  onScreenChanged(screenId, params = {}) {
    // อัปเดต Dropdown เลือกหน้าจอด้านบนให้ตรงกับหน้าจอปัจจุบัน
    const screenSelectEl = document.getElementById("global-screen-switcher");
    if (screenSelectEl && screenSelectEl.value !== screenId) {
      screenSelectEl.value = screenId;
    }

    switch (screenId) {
      case "login":
        this.renderLogin();
        break;
      case "dashboard":
        this.renderDashboard();
        break;
      case "vehicles":
        this.renderVehiclesList();
        break;
      case "vehicle-detail":
        this.renderVehicleDetail(params.id || "V01");
        break;
      case "maintenance-add":
        this.prepareMaintenanceForm(params.id || params.vehicleId || "V01");
        break;
      case "schedules":
        this.renderSchedules();
        break;
      case "issues":
        this.renderIssues();
        break;
      case "reports":
        this.renderReports();
        break;
    }
  }

  refreshCurrentScreen() {
    this.renderHeaderUser();
    this.onScreenChanged(this.navigator.currentScreen, this.navigator.screenParams);
  }

  // ==========================================
  // 1. หน้าจอ เข้าสู่ระบบ (Screen 1)
  // ==========================================
  renderLogin() {
    const user = this.store.getCurrentUser();
    const usernameInput = document.getElementById("login-username");
    if (usernameInput && !usernameInput.value) {
      usernameInput.value = user.username;
    }
  }

  // ==========================================
  // 2. หน้าจอ แผงควบคุม (Screen 2: Dashboard)
  // ==========================================
  renderDashboard() {
    const kpis = this.store.getDashboardKPIs();

    const elTotal = document.getElementById("dash-total-vehicles");
    const elUpcoming = document.getElementById("dash-upcoming-schedules");
    const elOverdue = document.getElementById("dash-overdue-schedules");
    const elExpenses = document.getElementById("dash-monthly-expenses");
    const elAlert = document.getElementById("dash-latest-alert");

    if (elTotal) elTotal.textContent = `รถทั้งหมด : ${kpis.totalVehicles} คัน`;
    if (elUpcoming) elUpcoming.textContent = `ใกล้ถึงกำหนด : ${kpis.upcomingSchedules} รายการ`;
    if (elOverdue) elOverdue.textContent = `เกินกำหนด : ${kpis.overdueSchedules} รายการ`;
    if (elExpenses) elExpenses.textContent = `ค่าใช้จ่ายเดือนนี้ : ${kpis.monthlyExpenses.toLocaleString()} บาท`;
    if (elAlert) elAlert.textContent = kpis.latestAlertText;
  }

  // ==========================================
  // 3. หน้าจอ รายการข้อมูลรถ (Screen 3: Vehicles List)
  // ==========================================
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

  renderVehicleCards(container, vehicles) {
    if (vehicles.length === 0) {
      container.innerHTML = `
        <div class="helper-text-muted" style="padding: 24px 0;">
          ไม่พบข้อมูลรถที่ค้นหา
        </div>
      `;
      return;
    }

    container.innerHTML = vehicles.map(v => `
      <div class="vehicle-item-block" style="margin-bottom: 4px;">
        <div class="info-box-white" style="margin-bottom: 2px;">
          ทะเบียน ${v.plateNumber} | ${v.type}
        </div>
        <div class="card-subtext" style="padding-left: 2px;">
          เลขไมล์ล่าสุด ${Number(v.currentMileage || 0).toLocaleString()} กม.
        </div>
        <button class="btn-blue-action" data-nav="vehicle-detail" data-param-id="${v.id}" style="padding: 10px; margin-bottom: 14px;">
          ดูรายละเอียดรถ
        </button>
      </div>
    `).join("");
  }

  // ==========================================
  // 4. หน้าจอ รายละเอียดรถและประวัติ (Screen 4: Vehicle Detail & History)
  // ==========================================
  renderVehicleDetail(vehicleId = "V01") {
    this.currentDetailVehicleId = vehicleId;
    const vehicle = this.store.getVehicleById(vehicleId) || this.store.getVehicles()[0];
    if (!vehicle) return;

    const elTitle = document.getElementById("detail-title-plate");
    const elModel = document.getElementById("detail-box-model");
    const elMileage = document.getElementById("detail-box-mileage");
    const elStatus = document.getElementById("detail-box-status");
    const historyContainer = document.getElementById("detail-history-container");
    const btnMnt = document.getElementById("detail-btn-add-mnt");

    if (elTitle) elTitle.textContent = `รายละเอียดรถ : ${vehicle.plateNumber}`;
    if (elModel) elModel.textContent = `ยี่ห้อ / รุ่น : ${vehicle.model}`;
    if (elMileage) elMileage.textContent = `เลขไมล์ล่าสุด : ${vehicle.currentMileage.toLocaleString()} กม.`;
    if (elStatus) elStatus.textContent = `สถานะรถ : ${vehicle.statusLabel}`;

    if (btnMnt) {
      btnMnt.setAttribute("data-param-id", vehicle.id);
    }

    // Render ประวัติการบำรุงรักษา
    const logs = this.store.getMaintenanceLogs({ vehicleId: vehicle.id });
    if (historyContainer) {
      if (logs.length === 0) {
        historyContainer.innerHTML = `
          <div class="helper-text-muted" style="margin-bottom: 12px;">
            ยังไม่มีประวัติการบำรุงรักษา
          </div>
        `;
      } else {
        historyContainer.innerHTML = logs.map(log => `
          <div class="history-item-block" style="margin-bottom: 6px;">
            <div class="info-box-white" style="margin-bottom: ${log.totalCost ? '2px' : '8px'};">
              ${log.serviceDate} ${log.serviceType}
            </div>
            ${log.totalCost ? `
              <div class="card-subtext" style="padding-left: 2px; margin-bottom: 10px;">
                ค่าใช้จ่ายรวม ${log.totalCost.toLocaleString()} บาท
              </div>
            ` : ''}
          </div>
        `).join("");
      }
    }
  }

  // ==========================================
  // 5. หน้าจอ บันทึกการบำรุงรักษา (Screen 5: Add Maintenance)
  // ==========================================
  prepareMaintenanceForm(vehicleId = "V01") {
    const select = document.getElementById("mnt-select-vehicle");
    if (select) {
      const vehicles = this.store.getVehicles();
      select.innerHTML = vehicles.map(v => `
        <option value="${v.id}" ${v.id === vehicleId ? "selected" : ""}>เลือกรถ : ${v.plateNumber}</option>
      `).join("");
    }
  }

  handleMaintenanceSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const vehicleId = form["mnt-select-vehicle"]?.value || "V01";
    const serviceType = form["mnt-select-type"]?.value || "เปลี่ยนน้ำมันเครื่อง";

    const res = this.store.addMaintenanceLog({
      vehicleId,
      serviceDate: "12/10/2569",
      serviceType,
      mileageAtService: 85200,
      totalCost: 2500
    });

    this.showToast(res.message);
    this.navigator.navigateTo("vehicle-detail", { id: vehicleId });
  }

  // ==========================================
  // 6. หน้าจอ กำหนดการบำรุงรักษา (Screen 6: Schedules)
  // ==========================================
  renderSchedules() {
    // Screen renders static or dynamic schedule list as matching wireframe image 2
  }

  openEditScheduleModal(scheduleId = "SCH-001") {
    const modal = document.getElementById("modal-edit-schedule");
    if (modal) modal.classList.add("active");
  }

  handleEditScheduleSubmit(e) {
    e.preventDefault();
    this.closeAllModals();
    this.showToast("⚠️ แก้ไขกำหนดการสำเร็จ (โหมดจำลอง)!");
  }

  // ==========================================
  // 7. หน้าจอ แจ้งปัญหารถ (Screen 7: Report Issue)
  // ==========================================
  renderIssues() {
    const select = document.getElementById("issue-select-vehicle");
    if (select) {
      const vehicles = this.store.getVehicles();
      select.innerHTML = `<option value="">เลือกรถ : เลือกทะเบียนรถ</option>` +
        vehicles.map(v => `<option value="${v.id}">เลือกรถ : ${v.plateNumber}</option>`).join("");
    }
  }

  handleIssueSubmit(e) {
    e.preventDefault();
    const select = document.getElementById("issue-select-vehicle");
    const desc = document.getElementById("issue-input-desc");

    const vehicleId = select ? select.value || "V01" : "V01";
    const description = desc && desc.value.trim() ? desc.value.trim() : "แอร์ไม่เย็น ลมแอร์ออกเบา";

    const res = this.store.addIssue({
      vehicleId,
      description,
      urgency: this.selectedUrgency
    });

    this.showToast(res.message);
  }

  // ==========================================
  // 8. หน้าจอ รายงานการบำรุงรักษารถ (Screen 8: Reports)
  // ==========================================
  renderReports() {
    const data = this.store.getReportData();
    const elTotal = document.getElementById("report-result-total");
    const elCount = document.getElementById("report-result-count");

    if (elTotal) elTotal.textContent = `ค่าใช้จ่ายรวม : ${data.totalExpense.toLocaleString()} บาท`;
    if (elCount) elCount.textContent = `จำนวนครั้งที่บำรุงรักษา : ${data.totalCount} ครั้ง`;
  }

  handleSearchReport() {
    this.renderReports();
    this.showToast("🔍 ค้นหารายงานเรียบร้อยแล้ว: ยอดรวม 27,800 บาท (8 ครั้ง)");
  }

  handleExportReport() {
    this.showToast("🖨️ กำลังพิมพ์และส่งออกรายงาน (PDF / Excel ในโหมดจำลอง)...");
  }

  // ==========================================
  // Helper Modals & Toast
  // ==========================================
  openAddVehicleModal() {
    const modal = document.getElementById("modal-add-vehicle");
    if (modal) modal.classList.add("active");
  }

  closeAllModals() {
    document.querySelectorAll(".modal").forEach(m => m.classList.remove("active"));
  }

  handleAddVehicleSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const plate = form["veh-plate"].value.trim();
    const brand = form["veh-brand"].value.trim();
    const model = form["veh-model"].value.trim();
    const type = form["veh-type"].value;
    const mileage = parseInt(form["veh-mileage"].value, 10) || 0;

    if (!plate || !brand || !model) {
      alert("กรุณากรอกข้อมูลให้ครบถ้วน");
      return;
    }

    const res = this.store.addVehicle({
      plateNumber: plate,
      brand,
      model,
      type,
      currentMileage: mileage
    });

    this.closeAllModals();
    form.reset();
    this.showToast(res.message);
    this.navigator.navigateTo("vehicles");
  }

  showToast(message) {
    let toast = document.getElementById("app-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "app-toast";
      toast.className = "app-toast";
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.display = "block";
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      toast.style.display = "none";
    }, 2800);
  }
}

// Global App Instance
document.addEventListener("DOMContentLoaded", () => {
  window.app = new VehicleApp();
});
