/**
 * navigation.js
 * จัดการ Routing & การเปลี่ยนหน้าจอภายใน Mobile Phone Frame
 * หน้าจอหลักตาม Wireframe:
 * 1. login (หน้าเข้าสู่ระบบ)
 * 2. dashboard (แผงควบคุม)
 * 3. vehicles (รายการข้อมูลรถ)
 * 4. vehicle-detail (รายละเอียดรถและประวัติ)
 * หน้าจอย่อย: maintenance-add, schedules, issues, reports
 */

class AppNavigator {
  constructor() {
    this.currentScreen = "login";
    this.screenParams = {};
    this.initEventListeners();
  }

  initEventListeners() {
    // ดักจับการเปลี่ยน Hash
    window.addEventListener("hashchange", () => {
      this.handleHashChange();
    });

    // ดักจับคลิกลิงก์และปุ่มที่มี data-nav
    document.addEventListener("click", (e) => {
      const navBtn = e.target.closest("[data-nav]");
      if (navBtn) {
        e.preventDefault();
        const targetScreen = navBtn.getAttribute("data-nav");
        const paramId = navBtn.getAttribute("data-param-id");
        this.navigateTo(targetScreen, paramId ? { id: paramId } : {});
      }
    });
  }

  handleHashChange() {
    // ค่าเริ่มต้นถ้าไม่มี hash ให้เป็น login (หน้า 1 ใน Wireframe)
    const rawHash = window.location.hash.replace("#", "") || "login";
    const [screen, queryString] = rawHash.split("?");
    const params = {};

    if (queryString) {
      const urlParams = new URLSearchParams(queryString);
      for (const [key, value] of urlParams.entries()) {
        params[key] = value;
      }
    }

    this.renderScreen(screen, params);
  }

  navigateTo(screen, params = {}) {
    let hash = `#${screen}`;
    const keys = Object.keys(params);
    if (keys.length > 0) {
      const qs = new URLSearchParams(params).toString();
      hash += `?${qs}`;
    }
    window.location.hash = hash;
  }

  renderScreen(screenId, params = {}) {
    this.currentScreen = screenId;
    this.screenParams = params;

    // ซ่อนทุกหน้าจอ
    const allScreens = document.querySelectorAll(".app-screen");
    allScreens.forEach(s => s.classList.remove("active"));

    // แสดงหน้าจอเป้าหมาย
    const targetElement = document.getElementById(`screen-${screenId}`);
    if (targetElement) {
      targetElement.classList.add("active");
    } else {
      console.warn(`Screen with ID "screen-${screenId}" not found. Falling back to dashboard.`);
      const dash = document.getElementById("screen-dashboard");
      if (dash) dash.classList.add("active");
      this.currentScreen = "dashboard";
    }

    // อัปเดต Active Class บน Bottom Navigation
    const navLinks = document.querySelectorAll(".bottom-nav-link");
    navLinks.forEach(link => {
      const navTarget = link.getAttribute("data-nav");
      if (navTarget === this.currentScreen || (this.currentScreen === "vehicle-detail" && navTarget === "vehicles")) {
        link.classList.add("nav-active");
      } else {
        link.classList.remove("nav-active");
      }
    });

    // แจ้งเตือน App Controller ให้ Render ข้อมูลของหน้านั้นๆ
    if (window.app && typeof window.app.onScreenChanged === "function") {
      window.app.onScreenChanged(this.currentScreen, params);
    }
  }
}

window.navigatorInstance = new AppNavigator();
