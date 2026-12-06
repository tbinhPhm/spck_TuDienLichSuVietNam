// Logic điều khiển Trang Xác thực (auth.html)
import { initNavbar } from "./components/navbar.js";
import { initFooter } from "./components/footer.js";
import { getDatabaseService } from "./services/db-adapter.js";
import { navigateTo } from "./components/page-transition.js";

document.addEventListener("DOMContentLoaded", () => {
  initNavbar("auth");
  initFooter();

  const db = getDatabaseService();

  // Kiểm tra nếu người dùng đã đăng nhập thì tự động gợi ý chuyển hướng
  db.onAuthStateChanged(user => {
    if (user) {
      showAlert(`Bạn đã đăng nhập dưới tài khoản: <strong>${escapeHTML(user.email)}</strong>. <a href="profile.html" style="font-weight: 700; text-decoration: underline;">Đi tới Trang cá nhân</a>`, "info");
    }
  });

  // Chuyển đổi tab
  initAuthTabs();

  // Xử lý các biểu mẫu
  handleLoginForm(db);
  handleAnonymousLogin(db);
  handleRegisterForm(db);
  handleForgotForm(db);
});

// Chuyển đổi giữa các tab: Đăng nhập / Đăng ký / Quên MK
function initAuthTabs() {
  const tabLoginBtn = document.getElementById("tab-login-btn");
  const tabRegBtn = document.getElementById("tab-register-btn");
  const forgotLink = document.getElementById("forgot-password-link");
  const backToLoginLink = document.getElementById("back-to-login-link");

  const loginContent = document.getElementById("login-tab-content");
  const regContent = document.getElementById("register-tab-content");
  const forgotContent = document.getElementById("forgot-tab-content");

  function showTab(type) {
    hideAlert();
    [tabLoginBtn, tabRegBtn].forEach(b => b.classList.remove("active"));
    [loginContent, regContent, forgotContent].forEach(c => c.classList.remove("active"));

    if (type === "login") {
      tabLoginBtn.classList.add("active");
      loginContent.classList.add("active");
    } else if (type === "register") {
      tabRegBtn.classList.add("active");
      regContent.classList.add("active");
    } else if (type === "forgot") {
      forgotContent.classList.add("active");
    }
  }

  if (tabLoginBtn) tabLoginBtn.addEventListener("click", () => showTab("login"));
  if (tabRegBtn) tabRegBtn.addEventListener("click", () => showTab("register"));
  if (forgotLink) forgotLink.addEventListener("click", (e) => { e.preventDefault(); showTab("forgot"); });
  if (backToLoginLink) backToLoginLink.addEventListener("click", (e) => { e.preventDefault(); showTab("login"); });

  // Kiểm tra nếu có hash URL (#register)
  if (window.location.hash === "#register") {
    showTab("register");
  }
}

// Xử lý Đăng nhập
function handleLoginForm(db) {
  const form = document.getElementById("login-form");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAlert();

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;
    const submitBtn = form.querySelector("button[type='submit']");

    if (!email || !password) {
      showAlert("Vui lòng điền đầy đủ email và mật khẩu!", "danger");
      return;
    }

    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Đang đăng nhập...`;

      await db.login(email, password);
      showAlert("Đăng nhập thành công! Đang chuyển hướng...", "success");

      setTimeout(() => {
        navigateTo("profile.html");
      }, 700);
    } catch (err) {
      console.error("Login failed:", err);
      let message = "Đăng nhập thất bại: " + err.message;
      if (err.code === "auth/invalid-credential" || err.code === "auth/user-not-found" || err.code === "auth/wrong-password") {
        message = "Email hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại!";
      } else if (err.code === "auth/invalid-email") {
        message = "Địa chỉ email không đúng định dạng!";
      }
      showAlert(message, "danger");
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<i class="fa-solid fa-right-to-bracket"></i> Đăng nhập ngay`;
    }
  });
}

// Xử lý Đăng nhập Ẩn danh (Khách trải nghiệm)
function handleAnonymousLogin(db) {
  const anonBtn = document.getElementById("anon-login-btn");
  if (!anonBtn) return;

  anonBtn.addEventListener("click", async () => {
    hideAlert();

    try {
      anonBtn.disabled = true;
      anonBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Đang khởi tạo phiên ẩn danh...`;

      await db.loginAnonymously();
      showAlert("Đăng nhập ẩn danh thành công! Đang chuyển hướng...", "success");

      setTimeout(() => {
        navigateTo("profile.html");
      }, 700);
    } catch (err) {
      console.error("Anonymous login failed:", err);
      showAlert("Không thể đăng nhập ẩn danh: " + err.message, "danger");
    } finally {
      anonBtn.disabled = false;
      anonBtn.innerHTML = `<i class="fa-solid fa-user-secret"></i> Đăng nhập Khách Ẩn danh`;
    }
  });
}

// Xử lý Đăng ký
function handleRegisterForm(db) {
  const form = document.getElementById("register-form");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAlert();

    const name = document.getElementById("reg-name").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const password = document.getElementById("reg-password").value;
    const confirmPassword = document.getElementById("reg-confirm-password").value;
    const submitBtn = form.querySelector("button[type='submit']");

    // Kiểm tra tính hợp lệ
    let hasError = false;

    if (!name) {
      setError("reg-name-error", "Vui lòng nhập họ tên hoặc biệt danh.");
      hasError = true;
    } else {
      clearError("reg-name-error");
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("reg-email-error", "Vui lòng nhập định dạng email hợp lệ.");
      hasError = true;
    } else {
      clearError("reg-email-error");
    }

    if (!password || password.length < 6) {
      setError("reg-password-error", "Mật khẩu phải có độ dài tối thiểu 6 ký tự.");
      hasError = true;
    } else {
      clearError("reg-password-error");
    }

    if (password !== confirmPassword) {
      setError("reg-confirm-error", "Mật khẩu xác nhận không khớp.");
      hasError = true;
    } else {
      clearError("reg-confirm-error");
    }

    if (hasError) return;

    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Đang tạo tài khoản...`;

      await db.register(email, password, name);
      showAlert("Đăng ký tài khoản thành công! Đang chuyển hướng...", "success");

      setTimeout(() => {
        navigateTo("profile.html");
      }, 800);
    } catch (err) {
      console.error("Register failed:", err);
      let message = "Đăng ký thất bại: " + err.message;
      if (err.code === "auth/email-already-in-use") {
        message = "Email này đã được sử dụng bởi một tài khoản khác!";
      } else if (err.code === "auth/weak-password") {
        message = "Mật khẩu quá yếu. Vui lòng kết hợp chữ và số!";
      }
      showAlert(message, "danger");
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<i class="fa-solid fa-user-plus"></i> Hoàn tất đăng ký`;
    }
  });
}

// Xử lý Quên mật khẩu
function handleForgotForm(db) {
  const form = document.getElementById("forgot-form");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAlert();

    const email = document.getElementById("forgot-email").value.trim();
    const submitBtn = form.querySelector("button[type='submit']");

    if (!email) {
      showAlert("Vui lòng nhập địa chỉ email tài khoản của bạn!", "danger");
      return;
    }

    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Đang gửi yêu cầu...`;

      const res = await db.resetPassword(email);
      showAlert(res.message || "Liên kết đặt lại mật khẩu đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư!", "success");
      form.reset();
    } catch (err) {
      console.error("Reset password failed:", err);
      let message = "Không thể gửi email: " + err.message;
      if (err.code === "auth/user-not-found") {
        message = "Không tìm thấy tài khoản nào khớp với địa chỉ email này!";
      }
      showAlert(message, "danger");
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<i class="fa-solid fa-paper-plane"></i> Gửi liên kết khôi phục`;
    }
  });
}

// Helper thông báo
function showAlert(message, type = "info") {
  const alertEl = document.getElementById("auth-alert");
  if (!alertEl) return;
  alertEl.className = `alert alert-${type}`;
  alertEl.innerHTML = message;
  alertEl.style.display = "flex";
}

function hideAlert() {
  const alertEl = document.getElementById("auth-alert");
  if (alertEl) alertEl.style.display = "none";
}

function setError(id, msg) {
  const el = document.getElementById(id);
  if (el) {
    el.textContent = msg;
    el.classList.add("visible");
  }
}

function clearError(id) {
  const el = document.getElementById(id);
  if (el) {
    el.textContent = "";
    el.classList.remove("visible");
  }
}

function escapeHTML(str) {
  if (!str) return "";
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
