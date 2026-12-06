// Logic điều khiển Trang Chi tiết (detail.html)
import { initNavbar } from "./components/navbar.js";
import { initFooter } from "./components/footer.js";
import { getDatabaseService } from "./services/db-adapter.js";
import { renderHistoryCardHTML, attachBookmarkHandlers } from "./main.js";
import { getHistoryThumbnail } from "./data/image-overrides.js";

document.addEventListener("DOMContentLoaded", async () => {
  initNavbar("search");
  initFooter();

  const db = getDatabaseService();
  const urlParams = new URLSearchParams(window.location.search);
  const entryId = urlParams.get("id");

  if (!entryId) {
    showError("Không tìm thấy mã tư liệu hợp lệ trong đường dẫn.");
    return;
  }

  await loadEntryDetail(db, entryId);
});

async function loadEntryDetail(db, entryId) {
  const container = document.getElementById("detail-article-container");
  if (!container) return;

  try {
    const item = await db.getEntryById(entryId);

    if (!item) {
      showError("Tư liệu lịch sử này không tồn tại hoặc đã bị gỡ bỏ.");
      return;
    }

    // Đổi tiêu đề tab trình duyệt
    document.title = `${item.title} - Đại Việt Ký Sử`;

    // Kiểm tra xem người dùng hiện tại đã bookmark chưa
    const currentUser = db.getCurrentUser();
    let isBookmarked = false;
    const canSuggestEdit = Boolean(currentUser && !currentUser.isAnonymous);
    if (currentUser) {
      const profile = await db.getUserProfile(currentUser.uid);
      isBookmarked = Boolean(profile && profile.bookmarks && profile.bookmarks.includes(item.id));
    }

    // Render bài viết
    container.innerHTML = `
      <div class="detail-header">
        <div class="detail-meta-bar">
          <span class="badge" style="background: var(--color-primary); color: #FFF;">
            <i class="fa-solid fa-timeline"></i> ${escapeHTML(item.era)}
          </span>
          <span class="badge">
            <i class="fa-solid fa-tag"></i> ${translateType(item.type)}
          </span>
          <span style="font-size: 0.95rem; font-weight: 600; color: var(--color-accent); margin-left: auto;">
            <i class="fa-regular fa-calendar-check"></i> ${escapeHTML(item.yearRange)}
          </span>
        </div>

        <h1 class="detail-title">${escapeHTML(item.title)}</h1>

        <div class="detail-actions-bar">
          <button id="detail-bookmark-btn" class="btn ${isBookmarked ? 'btn-primary' : 'btn-outline'} btn-sm">
            <i class="${isBookmarked ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>
            <span>${isBookmarked ? 'Đã lưu vào cẩm nang' : 'Lưu vào cẩm nang'}</span>
          </button>

          <button id="detail-share-btn" class="btn btn-secondary btn-sm">
            <i class="fa-solid fa-share-nodes"></i> Chia sẻ sử liệu
          </button>
          ${canSuggestEdit ? `<div style="display:flex;gap:8px"><a class="btn btn-outline btn-sm" href="contribute.html?id=${encodeURIComponent(item.id)}"><i class="fa-solid fa-pen"></i> Đề xuất chỉnh sửa</a><button id="detail-delete-btn" class="btn btn-outline btn-sm"><i class="fa-solid fa-trash"></i> Đề xuất xóa</button></div>` : ""}
        </div>
      </div>

      <div class="detail-hero-img">
        <img src="${escapeHTML(getHistoryThumbnail(item))}" alt="${escapeHTML(item.title)}" onerror="this.onerror=null;this.src='img/history-placeholder.svg'">
      </div>

      <div class="detail-summary-card">
        <i class="fa-solid fa-quote-left" style="color: var(--color-primary); margin-right: 8px;"></i>
        ${escapeHTML(item.summary)}
      </div>

      <div class="detail-body-text">
        ${formatContentToParagraphs(item.content)}
      </div>

      ${item.historicalSignificance ? `
        <div class="significance-box">
          <h4><i class="fa-solid fa-monument"></i> Ý Nghĩa Lịch Sử To Lớn</h4>
          <p style="color: var(--color-text-main); line-height: 1.7;">${escapeHTML(item.historicalSignificance)}</p>
        </div>
      ` : ''}

      ${item.sources && item.sources.length > 0 ? `
        <div class="sources-box">
          <h5><i class="fa-solid fa-book"></i> Nguồn tham khảo & Sử liệu chính thức:</h5>
          <ul>
            ${item.sources.map(s => `<li>${escapeHTML(s)}</li>`).join("")}
          </ul>
        </div>
      ` : ''}

      <div class="tags-list">
        <span style="font-size: 0.9rem; font-weight: 600; color: var(--color-text-muted);">Từ khóa liên quan:</span>
        ${(item.tags || []).map(t => `
          <a href="search.html?q=${encodeURIComponent(t)}" class="search-tag-link">${escapeHTML(t)}</a>
        `).join("")}
      </div>
    `;

    // Gắn sự kiện Bookmark
    const bookmarkBtn = document.getElementById("detail-bookmark-btn");
    if (bookmarkBtn) {
      bookmarkBtn.addEventListener("click", async () => {
        const user = db.getCurrentUser();
        if (!user) {
          if (confirm("Bạn cần đăng nhập tài khoản để lưu mục này vào cẩm nang cá nhân. Chuyển đến trang Đăng nhập ngay?")) {
            window.location.href = "auth.html";
          }
          return;
        }

        try {
          const res = await db.toggleBookmark(user.uid, item.id);
          const icon = bookmarkBtn.querySelector("i");
          const label = bookmarkBtn.querySelector("span");

          if (res.isBookmarked) {
            bookmarkBtn.className = "btn btn-primary btn-sm";
            label.textContent = "Đã lưu vào cẩm nang";
            icon.className = "fa-solid fa-bookmark";
          } else {
            bookmarkBtn.className = "btn btn-outline btn-sm";
            label.textContent = "Lưu vào cẩm nang";
            icon.className = "fa-regular fa-bookmark";
          }
        } catch (err) {
          alert("Lỗi khi cập nhật mục lưu: " + err.message);
        }
      });
    }

    // Gắn sự kiện Share
    const shareBtn = document.getElementById("detail-share-btn");
    if (shareBtn) {
      shareBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          alert("Đã sao chép liên kết bài viết vào bộ nhớ tạm! Bạn có thể chia sẻ cho bạn bè.");
        } catch (err) {
          prompt("Sao chép liên kết này để chia sẻ:", window.location.href);
        }
      });
    }

    const deleteBtn = document.getElementById("detail-delete-btn");
    if (deleteBtn) deleteBtn.addEventListener("click", async () => {
      if (!confirm("Gửi đề xuất xóa bài viết này tới admin? Bài viết vẫn hiển thị cho đến khi admin duyệt.")) return;
      deleteBtn.disabled = true;
      try {
        await db.submitArticleChangeRequest({ action: "delete", entryId: item.id, userId: currentUser.uid, userEmail: currentUser.email, userName: currentUser.displayName || "", proposedData: null });
        alert("Đã gửi đề xuất xóa tới admin. Bài viết vẫn được giữ đến khi yêu cầu được duyệt.");
      } catch (error) { alert("Không gửi được đề xuất: " + error.message); deleteBtn.disabled = false; }
    });

    // Tải các tư liệu liên quan cùng thời kỳ
    loadRelatedEntries(db, item.era, item.id);

  } catch (err) {
    console.error("Lỗi khi tải chi tiết:", err);
    showError("Không thể tải thông tin tư liệu: " + err.message);
  }
}

async function loadRelatedEntries(db, era, currentId) {
  const section = document.getElementById("related-section");
  const container = document.getElementById("related-cards-container");
  if (!section || !container) return;

  try {
    const res = await db.getEntries({ era, limit: 4 });
    const related = res.data.filter(i => i.id !== currentId).slice(0, 3);

    if (related.length > 0) {
      section.style.display = "block";
      container.innerHTML = related.map(i => renderHistoryCardHTML(i)).join("");
      attachBookmarkHandlers(db);
    }
  } catch (err) {
    console.warn("Không thể tải mục liên quan:", err);
  }
}

function formatContentToParagraphs(content) {
  if (!content) return "<p>Nội dung đang được cập nhật...</p>";
  return content
    .split("\n\n")
    .map(p => p.trim())
    .filter(p => p.length > 0)
    .map(p => `<p>${escapeHTML(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

function showError(msg) {
  const container = document.getElementById("detail-article-container");
  if (!container) return;

  container.innerHTML = `
    <div class="alert alert-danger" style="text-align: center; padding: 40px 20px;">
      <i class="fa-solid fa-triangle-exclamation" style="font-size: 2rem; margin-bottom: 12px;"></i>
      <h3 style="margin-bottom: 8px;">Thông báo</h3>
      <p>${escapeHTML(msg)}</p>
      <div style="margin-top: 20px;">
        <a href="search.html" class="btn btn-secondary btn-sm">Quay về kho tra cứu</a>
      </div>
    </div>
  `;
}

function translateType(type) {
  const dict = {
    person: "Nhân vật lịch sử",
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
