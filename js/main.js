// Logic điều khiển Trang chủ (index.html)
import { initNavbar } from "./components/navbar.js";
import { initFooter } from "./components/footer.js";
import { getDatabaseService } from "./services/db-adapter.js";
import { SEED_HISTORY_DATA } from "./data/seed-history.js";
import { getHistoryThumbnail } from "./data/image-overrides.js";
import { navigateTo } from "./components/page-transition.js";

document.addEventListener("DOMContentLoaded", async () => {
  // Khởi tạo giao diện chung
  initNavbar("home");
  initFooter();

  const db = getDatabaseService();

  // Tự động kiểm tra và nạp dữ liệu mẫu ban đầu nếu cơ sở dữ liệu trống
  try {
    const seeded = await db.seedInitialDataIfEmpty(SEED_HISTORY_DATA);
    if (seeded) {
      const seedNotif = document.getElementById("seed-notification");
      if (seedNotif) {
        seedNotif.style.display = "flex";
        seedNotif.innerHTML = `<i class="fa-solid fa-circle-check" style="color: var(--color-success)"></i> <span>Hệ thống đã tự động nạp thành công ${SEED_HISTORY_DATA.length} mục dữ liệu lịch sử Việt Nam ban đầu!</span>`;
        setTimeout(() => { seedNotif.style.display = "none"; }, 5000);
      }
    }
  } catch (err) {
    console.warn("Lưu ý về dữ liệu ban đầu:", err);
  }

  // Khởi tạo các chức năng trang chủ
  initHeroSearch(db);
  loadFeaturedEntries(db);
});

// Xử lý ô tìm kiếm nhanh và gợi ý tức thì (Live Auto-suggest)
function initHeroSearch(db) {
  const searchForm = document.getElementById("hero-search-form");
  const searchInput = document.getElementById("hero-search-input");
  const suggestionsBox = document.getElementById("search-suggestions");

  if (!searchForm || !searchInput || !suggestionsBox) return;

  // Xử lý gửi form -> Chuyển hướng sang search.html
  searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const query = searchInput.value.trim();
    if (query) {
      navigateTo(`search.html?q=${encodeURIComponent(query)}`);
    }
  });

  // Xử lý Live Search gợi ý
  let debounceTimeout = null;
  searchInput.addEventListener("input", () => {
    clearTimeout(debounceTimeout);
    const keyword = searchInput.value.trim();

    if (keyword.length < 2) {
      suggestionsBox.style.display = "none";
      suggestionsBox.innerHTML = "";
      return;
    }

    debounceTimeout = setTimeout(async () => {
      try {
        const results = await db.getEntries({ query: keyword, limit: 5 });
        renderSuggestions(results.data, suggestionsBox);
      } catch (err) {
        console.error("Lỗi gợi ý tìm kiếm:", err);
      }
    }, 250);
  });

  // Đóng dropdown khi click ra ngoài
  document.addEventListener("click", (e) => {
    if (!searchForm.contains(e.target)) {
      suggestionsBox.style.display = "none";
    }
  });
}

function renderSuggestions(items, container) {
  if (!items || items.length === 0) {
    container.innerHTML = `
      <div style="padding: 16px; text-align: center; color: var(--color-text-muted); font-size: 0.9rem;">
        <i class="fa-regular fa-face-meh"></i> Không tìm thấy mục phù hợp. Bấm Enter để tìm kiếm mở rộng.
      </div>
    `;
    container.style.display = "block";
    return;
  }

  container.innerHTML = items.map(item => `
    <div class="suggestion-item" onclick="window.navigateTo('detail.html?id=${encodeURIComponent(item.id)}')">
      <div class="suggestion-info">
        <h5>${escapeHTML(item.title)}</h5>
        <span><i class="fa-regular fa-clock"></i> ${escapeHTML(item.yearRange || item.era)}</span>
      </div>
      <span class="badge">${translateType(item.type)}</span>
    </div>
  `).join("");

  container.style.display = "block";
}

// Nạp danh sách các mục nổi bật
async function loadFeaturedEntries(db) {
  const container = document.getElementById("featured-entries-container");
  if (!container) return;

  try {
    const featuredItems = await db.getFeaturedEntries();
    const currentUser = db.getCurrentUser();
    let userBookmarks = [];

    if (currentUser) {
      const profile = await db.getUserProfile(currentUser.uid);
      userBookmarks = (profile && profile.bookmarks) || [];
    }

    if (!featuredItems || featuredItems.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--color-text-muted);">
          Chưa có mục nổi bật nào. Hãy thử tìm kiếm ở trang Tra cứu.
        </div>
      `;
      return;
    }

    container.innerHTML = featuredItems.map(item => {
      const isBookmarked = userBookmarks.includes(item.id);
      return renderHistoryCardHTML(item, isBookmarked);
    }).join("");

    // Gắn sự kiện cho các nút bookmark
    attachBookmarkHandlers(db);

  } catch (err) {
    console.error("Lỗi khi tải mục nổi bật:", err);
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px;" class="alert alert-danger">
        <i class="fa-solid fa-triangle-exclamation"></i> Không thể nạp dữ liệu. Vui lòng thử lại sau.
      </div>
    `;
  }
}

// Render HTML cho thẻ bài viết lịch sử
export function renderHistoryCardHTML(item, isBookmarked = false) {
  return `
    <article class="history-card" data-id="${escapeHTML(item.id)}">
      <div class="card-thumb">
        <img src="${escapeHTML(getHistoryThumbnail(item))}" alt="${escapeHTML(item.title)}" loading="lazy" onerror="this.onerror=null;this.src='img/history-placeholder.svg'">
        <span class="card-era-badge">${escapeHTML(item.era)}</span>
        <button class="card-bookmark-btn ${isBookmarked ? 'active' : ''}" data-entry-id="${escapeHTML(item.id)}" title="${isBookmarked ? 'Bỏ lưu' : 'Lưu vào cẩm nang'}">
          <i class="${isBookmarked ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>
        </button>
      </div>
      <div class="card-body">
        <span class="card-type-tag">${translateType(item.type)}</span>
        <h3 class="card-title">
          <a href="detail.html?id=${encodeURIComponent(item.id)}">${escapeHTML(item.title)}</a>
        </h3>
        <div class="card-year">
          <i class="fa-regular fa-calendar-days"></i> ${escapeHTML(item.yearRange)}
        </div>
        <p class="card-summary">${escapeHTML(item.summary)}</p>
        <div class="card-footer">
          <a href="detail.html?id=${encodeURIComponent(item.id)}" class="btn btn-outline btn-sm">
            Đọc toàn văn <i class="fa-solid fa-arrow-right"></i>
          </a>
          <span style="font-size: 0.8rem; color: var(--color-text-light);">
            <i class="fa-solid fa-book-bookmark"></i> ${item.sources ? item.sources.length : 1} nguồn sử
          </span>
        </div>
      </div>
    </article>
  `;
}

// Xử lý nút bấm lưu bookmark
export function attachBookmarkHandlers(db) {
  const buttons = document.querySelectorAll(".card-bookmark-btn");
  buttons.forEach(btn => {
    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();

      const user = db.getCurrentUser();
      if (!user) {
        if (confirm("Bạn cần đăng nhập tài khoản để lưu mục này vào cẩm nang cá nhân. Chuyển đến trang Đăng nhập ngay?")) {
          window.location.href = "auth.html";
        }
        return;
      }

      const entryId = btn.getAttribute("data-entry-id");
      try {
        const res = await db.toggleBookmark(user.uid, entryId);
        const icon = btn.querySelector("i");
        if (res.isBookmarked) {
          btn.classList.add("active");
          btn.title = "Bỏ lưu";
          icon.classList.remove("fa-regular");
          icon.classList.add("fa-solid");
        } else {
          btn.classList.remove("active");
          btn.title = "Lưu vào cẩm nang";
          icon.classList.remove("fa-solid");
          icon.classList.add("fa-regular");
        }
      } catch (err) {
        alert("Có lỗi khi lưu bài viết: " + err.message);
      }
    });
  });
}

function translateType(type) {
  const dict = {
    person: "Nhân vật",
    battle: "Chiến dịch / Trận đánh",
    event: "Sự kiện lịch sử",
    dynasty: "Triều đại",
    monument: "Di tích lịch sử"
  };
  return dict[type] || "Tư liệu";
}

function escapeHTML(str) {
  if (!str) return "";
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
