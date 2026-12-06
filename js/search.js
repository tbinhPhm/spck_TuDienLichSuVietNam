// Logic điều khiển Trang Tra cứu (search.html)
import { initNavbar } from "./components/navbar.js";
import { initFooter } from "./components/footer.js";
import { getDatabaseService } from "./services/db-adapter.js";
import { renderHistoryCardHTML, attachBookmarkHandlers } from "./main.js";

document.addEventListener("DOMContentLoaded", async () => {
  initNavbar("search");
  initFooter();

  const db = getDatabaseService();

  // Đọc các tham số tìm kiếm từ URL
  const urlParams = new URLSearchParams(window.location.search);
  const initialQuery = urlParams.get("q") || "";
  const initialEra = urlParams.get("era") || "all";
  const initialType = urlParams.get("type") || "all";
  const initialPage = parseInt(urlParams.get("page") || "1", 10);

  // Điền vào form điều khiển
  const searchInput = document.getElementById("search-input");
  const eraSelect = document.getElementById("era-select");
  const typeSelect = document.getElementById("type-select");
  const filterForm = document.getElementById("search-filter-form");
  const resetBtn = document.getElementById("reset-filter-btn");

  if (searchInput) searchInput.value = initialQuery;
  if (eraSelect) eraSelect.value = initialEra;
  if (typeSelect) typeSelect.value = initialType;

  // Thực hiện tìm kiếm lần đầu
  await executeSearch(db, {
    query: initialQuery,
    era: initialEra,
    type: initialType,
    page: initialPage
  });

  // Xử lý gửi form tìm kiếm
  if (filterForm) {
    filterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = searchInput.value.trim();
      const era = eraSelect.value;
      const type = typeSelect.value;

      updateURLParams({ q, era, type, page: 1 });
      executeSearch(db, { query: q, era, type, page: 1 });
    });
  }

  // Xử lý nút đặt lại
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      if (searchInput) searchInput.value = "";
      if (eraSelect) eraSelect.value = "all";
      if (typeSelect) typeSelect.value = "all";

      updateURLParams({ q: "", era: "all", type: "all", page: 1 });
      executeSearch(db, { query: "", era: "all", type: "all", page: 1 });
    });
  }
});

// Hàm thực hiện truy vấn và cập nhật giao diện
async function executeSearch(db, { query, era, type, page = 1, limit = 9 }) {
  const container = document.getElementById("search-results-container");
  const countText = document.getElementById("results-count-text");
  const paginationContainer = document.getElementById("pagination-container");

  if (!container) return;

  container.innerHTML = `
    <div style="grid-column: 1 / -1; text-align: center; padding: 50px;">
      <i class="fa-solid fa-spinner fa-spin" style="font-size: 2rem; color: var(--color-primary);"></i>
      <p style="margin-top: 12px; color: var(--color-text-muted);">Đang tìm kiếm trong kho sử liệu...</p>
    </div>
  `;

  try {
    const result = await db.getEntries({ query, era, type, page, limit });

    // Lưu từ khóa tìm kiếm vào Firestore nếu người dùng đã đăng nhập
    const currentUser = db.getCurrentUser();
    let userBookmarks = [];

    if (currentUser) {
      if (query && query.trim()) {
        db.saveSearchKeyword(currentUser.uid, query.trim());
      }
      const profile = await db.getUserProfile(currentUser.uid);
      userBookmarks = (profile && profile.bookmarks) || [];
    }

    // Hiển thị số lượng kết quả
    if (countText) {
      countText.innerHTML = `Tìm thấy <strong>${result.total}</strong> mục tư liệu phù hợp`;
    }

    if (result.data.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; background: #FFF; border: 1px dashed var(--color-border); border-radius: var(--radius-lg);">
          <i class="fa-regular fa-folder-open" style="font-size: 3rem; color: var(--color-accent); margin-bottom: 16px;"></i>
          <h3 style="margin-bottom: 8px;">Không tìm thấy kết quả phù hợp</h3>
          <p style="color: var(--color-text-muted); max-width: 500px; margin: 0 auto 20px;">
            Thử tìm kiếm với từ khóa ngắn hơn, kiểm tra lỗi chính tả hoặc chuyển bộ lọc sang "Tất cả thời kỳ".
          </p>
          <a href="search.html" class="btn btn-secondary btn-sm">Xem toàn bộ sử liệu</a>
        </div>
      `;
      if (paginationContainer) paginationContainer.style.display = "none";
      return;
    }

    // Render danh sách thẻ
    container.innerHTML = result.data.map(item => {
      const isBookmarked = userBookmarks.includes(item.id);
      return renderHistoryCardHTML(item, isBookmarked);
    }).join("");

    // Gắn sự kiện bookmark
    attachBookmarkHandlers(db);

    // Render phân trang
    renderPagination(db, result.page, result.totalPages, { query, era, type });

  } catch (err) {
    console.error("Lỗi khi tìm kiếm:", err);
    container.innerHTML = `
      <div style="grid-column: 1 / -1;" class="alert alert-danger">
        <i class="fa-solid fa-triangle-exclamation"></i> Có lỗi xảy ra khi truy vấn dữ liệu: ${err.message}
      </div>
    `;
  }
}

// Xử lý tạo nút phân trang
function renderPagination(db, currentPage, totalPages, searchParams) {
  const container = document.getElementById("pagination-container");
  if (!container) return;

  if (totalPages <= 1) {
    container.style.display = "none";
    return;
  }

  container.style.display = "flex";
  let html = `
    <button class="page-btn" id="prev-page-btn" ${currentPage === 1 ? 'disabled' : ''} title="Trang trước">
      <i class="fa-solid fa-chevron-left"></i>
    </button>
  `;

  for (let i = 1; i <= totalPages; i++) {
    html += `
      <button class="page-btn ${i === currentPage ? 'active' : ''}" data-page="${i}">
        ${i}
      </button>
    `;
  }

  html += `
    <button class="page-btn" id="next-page-btn" ${currentPage === totalPages ? 'disabled' : ''} title="Trang tiếp theo">
      <i class="fa-solid fa-chevron-right"></i>
    </button>
  `;

  container.innerHTML = html;

  // Gắn sự kiện chuyển trang
  container.querySelectorAll(".page-btn[data-page]").forEach(btn => {
    btn.addEventListener("click", () => {
      const p = parseInt(btn.getAttribute("data-page"), 10);
      updateURLParams({ ...searchParams, page: p });
      executeSearch(db, { ...searchParams, page: p });
      window.scrollTo({ top: 300, behavior: "smooth" });
    });
  });

  const prevBtn = document.getElementById("prev-page-btn");
  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      if (currentPage > 1) {
        const p = currentPage - 1;
        updateURLParams({ ...searchParams, page: p });
        executeSearch(db, { ...searchParams, page: p });
        window.scrollTo({ top: 300, behavior: "smooth" });
      }
    });
  }

  const nextBtn = document.getElementById("next-page-btn");
  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      if (currentPage < totalPages) {
        const p = currentPage + 1;
        updateURLParams({ ...searchParams, page: p });
        executeSearch(db, { ...searchParams, page: p });
        window.scrollTo({ top: 300, behavior: "smooth" });
      }
    });
  }
}

function updateURLParams(params) {
  const url = new URL(window.location);
  if (params.q) url.searchParams.set("q", params.q); else url.searchParams.delete("q");
  if (params.era && params.era !== "all") url.searchParams.set("era", params.era); else url.searchParams.delete("era");
  if (params.type && params.type !== "all") url.searchParams.set("type", params.type); else url.searchParams.delete("type");
  if (params.page && params.page > 1) url.searchParams.set("page", params.page); else url.searchParams.delete("page");

  window.history.pushState({}, "", url);
}
