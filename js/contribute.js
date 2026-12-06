import { initNavbar } from "./components/navbar.js";
import { initFooter } from "./components/footer.js";
import { getDatabaseService } from "./services/db-adapter.js";

document.addEventListener("DOMContentLoaded", async () => {
  initNavbar("profile"); initFooter();
  const db = getDatabaseService();
  const form = document.getElementById("article-form");
  const message = document.getElementById("form-message");
  const params = new URLSearchParams(location.search);
  const entryId = params.get("id");
  // Firebase restores its persisted session asynchronously. Wait for the first
  // auth-state event instead of reading currentUser while it is still null.
  const user = await new Promise(resolve => {
    let unsubscribe = null;
    let receivedInitialState = false;
    const stopListening = () => unsubscribe?.();
    unsubscribe = db.onAuthStateChanged(authUser => {
      if (receivedInitialState) return;
      receivedInitialState = true;
      resolve(authUser);
      stopListening();
    });
    // The mock provider calls the callback synchronously during registration.
    if (receivedInitialState) stopListening();
  });
  if (!user || user.isAnonymous) {
    message.innerHTML = '<div class="alert alert-info">Vui lòng <a href="auth.html">đăng nhập bằng tài khoản email</a> để đóng góp bài viết.</div>';
    form.hidden = true; return;
  }

  let existing = null;
  if (entryId) {
    existing = await db.getEntryById(entryId);
    if (!existing) {
      message.innerHTML = '<div class="alert alert-danger">Không tìm thấy bài viết cần đề xuất chỉnh sửa.</div>';
      form.hidden = true; return;
    }
    document.getElementById("form-title").textContent = "Đề xuất chỉnh sửa nội dung bài viết";
    for (const key of ["title", "type", "yearRange", "era", "summary", "content", "historicalSignificance", "thumbnail"]) document.getElementById(key).value = existing[key] || "";
    document.getElementById("tags").value = (existing.tags || []).join(", ");
    document.getElementById("sources").value = (existing.sources || []).join("\n");
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = document.getElementById("submit-button"); button.disabled = true;
    const data = Object.fromEntries(["title", "type", "yearRange", "era", "summary", "content", "historicalSignificance", "thumbnail"].map(key => [key, document.getElementById(key).value.trim()]));
    data.tags = document.getElementById("tags").value.split(",").map(value => value.trim()).filter(Boolean);
    data.sources = document.getElementById("sources").value.split("\n").map(value => value.trim()).filter(Boolean);
    try {
      await db.submitArticleChangeRequest({ action: existing ? "update" : "create", userId: user.uid, userEmail: user.email, userName: user.displayName || "", entryId: existing?.id || null, proposedData: { ...data, ...(existing ? {} : { createdBy: user.uid, createdByName: user.displayName || user.email, featured: false }) } });
      message.innerHTML = '<div class="alert alert-success">Đã gửi yêu cầu riêng tới admin. Bài viết sẽ được cập nhật sau khi duyệt.</div>';
      form.reset();
    } catch (error) {
      message.innerHTML = `<div class="alert alert-danger">Không gửi được yêu cầu: ${escapeHTML(error.message)}</div>`;
    } finally { button.disabled = false; }
  });
});

function escapeHTML(value) { const node = document.createElement("span"); node.textContent = value || ""; return node.innerHTML; }
