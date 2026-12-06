// Logic điều khiển Trang Hồ sơ cá nhân & Mục đã lưu (profile.html)
import { initNavbar } from "./components/navbar.js";
import { initFooter } from "./components/footer.js";
import { getDatabaseService } from "./services/db-adapter.js";
import { renderHistoryCardHTML, attachBookmarkHandlers } from "./main.js";
import { navigateTo } from "./components/page-transition.js";
import { isAdminUser } from "./config/admin-config.js";

document.addEventListener("DOMContentLoaded", () => {
  initNavbar("profile");
  initFooter();

  const db = getDatabaseService();

  // Kiểm tra trạng thái đăng nhập
  db.onAuthStateChanged(user => {
    if (!user) {
      showGuestScreen();
    } else {
      renderUserProfile(db, user);
      loadBookmarks(db, user.uid);
      loadSearchHistory(db, user.uid);
      loadArticleRequests(db, user);
    }
  });

  initProfileTabs();
  initClearHistory(db);
});

function showGuestScreen() {
  const main = document.querySelector(".main-content");
  const hero = document.querySelector(".profile-hero");
  if (hero) hero.style.display = "none";

  if (main) {
    main.innerHTML = `
      <div class="container" style="text-align: center; padding: 80px 20px;">
        <i class="fa-solid fa-lock" style="font-size: 3.5rem; color: var(--color-primary); margin-bottom: 20px;"></i>
        <h2 style="margin-bottom: 12px;">Bạn Cần Đăng Nhập</h2>
        <p style="color: var(--color-text-muted); max-width: 500px; margin: 0 auto 24px;">
          Đăng nhập để xem danh sách các bài viết lịch sử đã lưu vào cẩm nang cá nhân và lịch sử tra cứu của bạn.
        </p>
        <div style="display: flex; justify-content: center; gap: 12px;">
          <a href="auth.html" class="btn btn-primary"><i class="fa-solid fa-right-to-bracket"></i> Đăng nhập ngay</a>
          <a href="index.html" class="btn btn-secondary"><i class="fa-solid fa-house"></i> Về trang chủ</a>
        </div>
      </div>
    `;
  }
}

async function loadArticleRequests(db, user) {
  const container = document.getElementById("article-requests-container");
  if (!container) return;
  if (user.isAnonymous) { container.innerHTML = '<div class="history-item">Đăng nhập bằng email để gửi và theo dõi yêu cầu bài viết.</div>'; return; }
  try {
    const requests = await db.getUserArticleChangeRequests(user.uid);
    if (!requests.length) { container.innerHTML = '<div class="history-item">Bạn chưa gửi yêu cầu nào.</div>'; return; }
    const actions = { create: "Thêm bài viết", update: "Sửa bài viết", delete: "Xóa bài viết" };
    const statuses = { pending: "Đang chờ admin duyệt", approved: "Đã duyệt", rejected: "Chưa được duyệt" };
    container.innerHTML = requests.map(request => `<div class="history-item"><span><strong>${actions[request.action] || "Yêu cầu bài viết"}</strong> · ${escapeHTML(request.proposedData?.title || request.entryId || "Bài viết")}<br><small>${statuses[request.status] || "Đang xử lý"}</small></span><time>${request.createdAt ? new Date(request.createdAt).toLocaleDateString("vi-VN") : ""}</time></div>`).join("");
  } catch (error) { container.innerHTML = `<div class="history-item">Không tải được yêu cầu: ${escapeHTML(error.message)}</div>`; }
}

async function renderUserProfile(db, user) {
  const nameEl = document.getElementById("profile-name");
  const emailEl = document.getElementById("profile-email");
  const logoutBtn = document.getElementById("profile-logout-btn");
  const adminBtn = document.getElementById("profile-admin-btn");
  if (adminBtn && isAdminUser(user)) adminBtn.style.display = "inline-flex";

  const isAnon = Boolean(user.isAnonymous);
  const displayName = user.displayName || (isAnon ? "Độc giả Ẩn danh" : (user.email ? user.email.split("@")[0] : "Thành viên"));
  
  if (nameEl) {
    nameEl.innerHTML = `${escapeHTML(displayName)} ${isAnon ? '<span class="badge" style="font-size: 0.75rem; vertical-align: middle; background: var(--color-accent-light); color: var(--color-primary);"><i class="fa-solid fa-user-secret"></i> Khách Ẩn Danh</span>' : ''}`;
  }

  if (emailEl) {
    if (isAnon) {
      emailEl.innerHTML = `<i class="fa-solid fa-shield-halved"></i> Phiên trải nghiệm nhanh • <a href="auth.html#register" style="color: var(--color-primary); font-weight: 600; text-decoration: underline;">Đăng ký tài khoản Email để lưu trữ vĩnh viễn</a>`;
    } else {
      emailEl.innerHTML = `<i class="fa-regular fa-envelope"></i> ${escapeHTML(user.email)}`;
    }
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      await db.logout();
      navigateTo("index.html");
    });
  }
}

function initProfileTabs() {
  const bookmarksBtn = document.getElementById("tab-bookmarks-btn");
  const historyBtn = document.getElementById("tab-history-btn");
  const bookmarksContent = document.getElementById("bookmarks-tab-content");
  const historyContent = document.getElementById("history-tab-content");

  if (bookmarksBtn && historyBtn) {
    bookmarksBtn.addEventListener("click", () => {
      bookmarksBtn.classList.add("active");
      historyBtn.classList.remove("active");
      bookmarksContent.style.display = "block";
      historyContent.style.display = "none";
    });

    historyBtn.addEventListener("click", () => {
      historyBtn.classList.add("active");
      bookmarksBtn.classList.remove("active");
      historyContent.style.display = "block";
      bookmarksContent.style.display = "none";
    });
  }
}

async function loadBookmarks(db, userId) {
  const container = document.getElementById("bookmarks-container");
  const countBadge = document.getElementById("bookmarks-count");
  if (!container) return;

  try {
    const bookmarkedEntries = await db.getUserBookmarks(userId);

    if (countBadge) {
      countBadge.textContent = bookmarkedEntries.length;
    }

    if (bookmarkedEntries.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; background: #FFF; border: 1px dashed var(--color-border); border-radius: var(--radius-lg);">
          <i class="fa-regular fa-bookmark" style="font-size: 3rem; color: var(--color-accent); margin-bottom: 16px;"></i>
          <h3 style="margin-bottom: 8px;">Chưa có mục nào được lưu</h3>
          <p style="color: var(--color-text-muted); max-width: 450px; margin: 0 auto 20px;">
            Khi đọc các tư liệu lịch sử, bấm vào biểu tượng cẩm nang để lưu lại và xem lại bất cứ lúc nào tại đây.
          </p>
          <a href="search.html" class="btn btn-secondary btn-sm">Khám phá tư liệu ngay</a>
        </div>
      `;
      return;
    }

    container.innerHTML = bookmarkedEntries.map(item => renderHistoryCardHTML(item, true)).join("");
    attachBookmarkHandlers(db);

  } catch (err) {
    console.error("Lỗi nạp bookmarks:", err);
    container.innerHTML = `
      <div style="grid-column: 1 / -1;" class="alert alert-danger">
        Không thể tải danh sách bài viết đã lưu: ${err.message}
      </div>
    `;
  }
}

async function loadSearchHistory(db, userId) {
  const container = document.getElementById("search-history-container");
  if (!container) return;

  try {
    const historyList = await db.getUserSearchHistory(userId);

    if (!historyList || historyList.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 40px; color: var(--color-text-muted);">
          <i class="fa-solid fa-clock-rotate-left" style="font-size: 2rem; margin-bottom: 10px; color: var(--color-border);"></i>
          <p>Chưa có lịch sử tìm kiếm nào gần đây.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = historyList.map(item => `
      <div class="history-item">
        <a href="search.html?q=${encodeURIComponent(item.keyword)}" style="font-weight: 500; display: flex; align-items: center; gap: 10px;">
          <i class="fa-solid fa-magnifying-glass" style="color: var(--color-accent);"></i>
          <span>${escapeHTML(item.keyword)}</span>
        </a>
        <div style="display: flex; align-items: center; gap: 16px;">
          <span style="font-size: 0.8rem; color: var(--color-text-light);">
            ${item.timestamp ? new Date(item.timestamp).toLocaleDateString('vi-VN') : ''}
          </span>
          <a href="search.html?q=${encodeURIComponent(item.keyword)}" class="btn btn-outline btn-sm" style="padding: 4px 10px; font-size: 0.8rem;">
            Tra lại
          </a>
        </div>
      </div>
    `).join("");

  } catch (err) {
    console.warn("Lỗi nạp lịch sử tìm kiếm:", err);
  }
}

function initClearHistory(db) {
  const clearBtn = document.getElementById("clear-history-btn");
  if (!clearBtn) return;

  clearBtn.addEventListener("click", async () => {
    const user = db.getCurrentUser();
    if (!user) return;

    if (confirm("Bạn có chắc chắn muốn xóa toàn bộ lịch sử tìm kiếm?")) {
      try {
        await db.clearSearchHistory(user.uid);
        loadSearchHistory(db, user.uid);
      } catch (err) {
        alert("Lỗi khi xóa lịch sử: " + err.message);
      }
    }
  });
}

function escapeHTML(str) {
  if (!str) return "";
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
