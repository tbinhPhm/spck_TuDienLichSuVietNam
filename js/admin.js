import { initNavbar } from "./components/navbar.js";
import { initFooter } from "./components/footer.js";
import { getDatabaseService } from "./services/db-adapter.js";
import { isAdminUser } from "./config/admin-config.js";

document.addEventListener("DOMContentLoaded", () => {
  initNavbar("profile"); initFooter();
  const db = getDatabaseService();
  const list = document.getElementById("requests-list");
  const message = document.getElementById("admin-message");
  let activeUser = null;
  let unsubscribe = null;
  const stop = () => unsubscribe?.();
  unsubscribe = db.onAuthStateChanged(user => {
    activeUser = user;
    stop();
    if (!isAdminUser(user)) {
      message.innerHTML = '<div class="alert alert-danger">Tài khoản hiện tại không có quyền truy cập Admin Panel.</div>';
      list.innerHTML = '<a class="btn btn-secondary" href="profile.html">Quay về hồ sơ</a>';
      return;
    }
    loadRequests();
  });
  if (activeUser) stop();
  document.getElementById("refresh-btn").addEventListener("click", loadRequests);

  async function loadRequests() {
    if (!isAdminUser(activeUser)) return;
    message.textContent = "";
    list.innerHTML = '<div class="request-card">Đang tải yêu cầu...</div>';
    try {
      const requests = await db.getAllArticleChangeRequests();
      if (!requests.length) { list.innerHTML = '<div class="request-card">Chưa có yêu cầu bài viết nào.</div>'; return; }
      const actions = { create: "Thêm bài viết", update: "Sửa bài viết", delete: "Xóa bài viết" };
      const statuses = { pending: "Chờ xử lý", approved: "Đã duyệt", rejected: "Đã từ chối" };
      list.innerHTML = requests.map(request => {
        const data = request.proposedData || {};
        const status = statuses[request.status] || request.status || "Không rõ";
        return `<article class="request-card" data-request-id="${escapeHTML(request.id)}">
          <div class="request-meta"><strong>${escapeHTML(actions[request.action] || "Yêu cầu")}</strong><span class="request-status status-${escapeHTML(request.status)}">${escapeHTML(status)}</span><span>Gửi bởi ${escapeHTML(request.userName || request.userEmail || request.userId)}</span><time>${escapeHTML(request.createdAt ? new Date(request.createdAt).toLocaleString("vi-VN") : "")}</time></div>
          <h2>${escapeHTML(data.title || request.entryId || "Yêu cầu xóa bài viết")}</h2>
          ${data.type || data.era || data.yearRange ? `<div class="request-meta"><span>Thể loại: ${escapeHTML(data.type || "—")}</span><span>Thời kỳ: ${escapeHTML(data.era || "—")}</span><span>Niên đại: ${escapeHTML(data.yearRange || "—")}</span></div>` : ""}
          ${data.summary ? `<section class="request-section"><h3>Tóm tắt</h3><div class="request-content">${escapeHTML(data.summary)}</div></section>` : ""}
          ${data.content ? `<section class="request-section"><h3>Nội dung</h3><div class="request-content">${escapeHTML(data.content)}</div></section>` : ""}
          ${data.historicalSignificance ? `<section class="request-section"><h3>Ý nghĩa lịch sử</h3><div class="request-content">${escapeHTML(data.historicalSignificance)}</div></section>` : ""}
          ${data.tags?.length ? `<section class="request-section"><h3>Từ khóa</h3><div class="request-content">${escapeHTML(data.tags.join(", "))}</div></section>` : ""}
          ${data.sources?.length ? `<section class="request-section"><h3>Nguồn tham khảo</h3><div class="request-content">${escapeHTML(data.sources.join("\n"))}</div></section>` : ""}
          ${data.thumbnail ? `<section class="request-section"><h3>Đường dẫn ảnh</h3><div class="request-content">${escapeHTML(data.thumbnail)}</div></section>` : ""}
          ${request.status === "pending" ? `<div class="request-actions"><button class="btn btn-primary" data-decision="approved"><i class="fa-solid fa-check"></i> Duyệt và áp dụng</button><button class="btn btn-outline" data-decision="rejected"><i class="fa-solid fa-xmark"></i> Từ chối</button></div>` : `<p class="request-meta" style="margin-top:14px">Xử lý lúc ${escapeHTML(request.reviewedAt ? new Date(request.reviewedAt).toLocaleString("vi-VN") : "—")}</p>`}
        </article>`;
      }).join("");
      list.querySelectorAll("[data-decision]").forEach(button => button.addEventListener("click", async () => {
        const card = button.closest("[data-request-id]");
        const decision = button.dataset.decision;
        if (decision === "approved" && !confirm("Duyệt yêu cầu này và áp dụng thay đổi vào kho bài viết?")) return;
        card.querySelectorAll("button").forEach(item => item.disabled = true);
        try { await db.reviewArticleChangeRequest(card.dataset.requestId, decision); await loadRequests(); }
        catch (error) { message.innerHTML = `<div class="alert alert-danger">Không xử lý được yêu cầu: ${escapeHTML(error.message)}</div>`; card.querySelectorAll("button").forEach(item => item.disabled = false); }
      }));
    } catch (error) {
      list.innerHTML = "";
      message.innerHTML = `<div class="alert alert-danger">Không tải được danh sách: ${escapeHTML(error.message)}</div>`;
    }
  }
});

function escapeHTML(value) { const node = document.createElement("span"); node.textContent = value ?? ""; return node.innerHTML; }
