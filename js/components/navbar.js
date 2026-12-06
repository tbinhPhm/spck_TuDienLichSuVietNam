// Component thanh điều hướng (Navbar) đồng bộ cho mọi trang
import { getDatabaseService } from "../services/db-adapter.js";
import { initPageTransitions } from "./page-transition.js";
import { initHistoryChatbox } from "./history-chatbox.js";

export function initNavbar(activePage = "home") {
  initHistoryChatbox();
  // Kích hoạt hiệu ứng chuyển trang mượt mà
  initPageTransitions();

  const db = getDatabaseService();
  const headerContainer = document.getElementById("site-header");
  if (!headerContainer) return;

  headerContainer.innerHTML = `
    <nav class="site-navbar">
      <div class="container navbar-container">
        <a href="index.html" class="brand-logo">
          <i class="fa-solid fa-landmark-dome"></i>
          <span>
            ĐẠI VIỆT KÝ SỬ
            <span class="sub-title">Từ điển Lịch sử Việt Nam</span>
          </span>
        </a>

        <ul class="nav-links" id="nav-menu">
          <li><a href="index.html" class="${activePage === 'home' ? 'active' : ''}"><i class="fa-solid fa-house"></i> Trang chủ</a></li>
          <li><a href="search.html" class="${activePage === 'search' ? 'active' : ''}"><i class="fa-solid fa-compass"></i> Tra cứu</a></li>
          <li><a href="support.html" class="${activePage === 'support' ? 'active' : ''}"><i class="fa-solid fa-headset"></i> Trung tâm hỗ trợ</a></li>
          <li id="profile-nav-item" style="display: none;">
            <a href="profile.html" class="${activePage === 'profile' ? 'active' : ''}"><i class="fa-solid fa-bookmark"></i> Mục đã lưu</a>
          </li>
        </ul>

        <div class="nav-auth" id="nav-auth-container">
          <a href="auth.html" class="btn btn-primary btn-sm"><i class="fa-regular fa-user"></i> Đăng nhập</a>
        </div>

        <button class="menu-toggle" id="menu-toggle" aria-label="Toggle Menu">
          <i class="fa-solid fa-bars"></i>
        </button>
      </div>
    </nav>
  `;

  // Xử lý nút mở menu trên mobile
  const menuToggle = document.getElementById("menu-toggle");
  const navMenu = document.getElementById("nav-menu");
  if (menuToggle && navMenu) {
    menuToggle.addEventListener("click", () => {
      navMenu.classList.toggle("active");
    });
  }

  // Lắng nghe trạng thái đăng nhập
  db.onAuthStateChanged(user => {
    updateAuthUI(user);
  });
}

function updateAuthUI(user) {
  const authContainer = document.getElementById("nav-auth-container");
  const profileNavItem = document.getElementById("profile-nav-item");
  if (!authContainer) return;

  if (user) {
    if (profileNavItem) profileNavItem.style.display = "block";

    const isAnon = user.isAnonymous;
    const displayName = user.displayName || (isAnon ? "Khách ẩn danh" : (user.email ? user.email.split("@")[0] : "Thành viên"));
    authContainer.innerHTML = `
      <div class="user-menu">
        <a href="profile.html" class="user-badge" title="${isAnon ? 'Tài khoản Khách' : 'Tài khoản của bạn'}">
          <i class="${isAnon ? 'fa-solid fa-user-secret' : 'fa-solid fa-circle-user'}"></i>
          <span>${escapeHTML(displayName)}</span>
        </a>
        <button id="logout-btn" class="btn btn-outline btn-sm" title="Đăng xuất">
          <i class="fa-solid fa-right-from-bracket"></i>
        </button>
      </div>
    `;

    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        try {
          const db = getDatabaseService();
          await db.logout();
          window.location.reload();
        } catch (err) {
          console.error("Lỗi khi đăng xuất:", err);
        }
      });
    }
  } else {
    if (profileNavItem) profileNavItem.style.display = "none";
    authContainer.innerHTML = `
      <a href="auth.html" class="btn btn-primary btn-sm"><i class="fa-regular fa-user"></i> Đăng nhập</a>
    `;
  }
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
