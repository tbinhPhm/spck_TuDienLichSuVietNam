// Logic điều khiển Trang Hỗ trợ người dùng (support.html)
import { initNavbar } from "./components/navbar.js";
import { initFooter } from "./components/footer.js";
import { getDatabaseService } from "./services/db-adapter.js";

document.addEventListener("DOMContentLoaded", () => {
  initNavbar("support");
  initFooter();

  const db = getDatabaseService();

  initFAQAccordion();
  initDeviceInfo();
  initTicketForm(db);
  initUserTicketsWatcher(db);
});

// Xử lý đóng/mở Accordion câu hỏi thường gặp
function initFAQAccordion() {
  const faqItems = document.querySelectorAll(".faq-item");
  faqItems.forEach(item => {
    const header = item.querySelector(".faq-header");
    if (header) {
      header.addEventListener("click", () => {
        const isOpen = item.classList.contains("open");
        // Đóng các item khác
        faqItems.forEach(other => other.classList.remove("open"));
        if (!isOpen) {
          item.classList.add("open");
        }
      });
    }
  });
}

// Tự động thu thập thông tin thiết bị/độ phân giải để hỗ trợ fix lỗi UI/UX
function initDeviceInfo() {
  const badge = document.getElementById("device-info-badge");
  if (!badge) return;

  const width = window.innerWidth;
  const height = window.innerHeight;
  const ua = navigator.userAgent;
  let browser = "Trình duyệt hiện đại";

  if (ua.includes("Chrome") && !ua.includes("Edg")) browser = "Google Chrome";
  else if (ua.includes("Edg")) browser = "Microsoft Edge";
  else if (ua.includes("Safari") && !ua.includes("Chrome")) browser = "Apple Safari";
  else if (ua.includes("Firefox")) browser = "Mozilla Firefox";

  badge.innerHTML = `
    <i class="fa-solid fa-desktop" style="color: var(--color-primary)"></i>
    <span>Thông số kiểm thử: <strong>${browser}</strong> | Màn hình: <strong>${width}x${height}px</strong></span>
  `;
}

// Xử lý gửi phiếu báo lỗi & yêu cầu hỗ trợ
function initTicketForm(db) {
  const form = document.getElementById("support-ticket-form");
  const emailInput = document.getElementById("ticket-email");
  const categorySelect = document.getElementById("ticket-category");
  const subjectInput = document.getElementById("ticket-subject");
  const descInput = document.getElementById("ticket-description");
  const alertEl = document.getElementById("ticket-alert");

  if (!form) return;

  // Tự động điền email nếu người dùng đã đăng nhập
  db.onAuthStateChanged(user => {
    if (user && emailInput && !emailInput.value) {
      emailInput.value = user.email;
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (alertEl) alertEl.style.display = "none";

    const user = db.getCurrentUser();
    const payload = {
      userId: user ? user.uid : "guest",
      userEmail: emailInput.value.trim(),
      category: categorySelect.value,
      subject: subjectInput.value.trim(),
      description: descInput.value.trim()
    };

    const submitBtn = form.querySelector("button[type='submit']");

    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Đang gửi phiếu lên máy chủ...`;

      const result = await db.submitSupportTicket(payload);

      showAlert(`
        <div style="width: 100%;">
          <h4 style="margin-bottom: 6px; color: var(--color-success);"><i class="fa-solid fa-circle-check"></i> Đã gửi phiếu hỗ trợ thành công!</h4>
          <p style="font-size: 0.9rem; margin-bottom: 8px;">Mã phiếu của bạn: <strong style="font-size: 1.1rem; color: var(--color-primary);">${result.ticketCode}</strong></p>
          <p style="font-size: 0.85rem; color: var(--color-text-muted);">Đội ngũ phát triển sẽ kiểm tra sự cố theo thông số thiết bị và phản hồi qua email <strong>${escapeHTML(payload.userEmail)}</strong>.</p>
        </div>
      `, "success");

      // Reset form sau khi gửi
      form.reset();
      if (user && emailInput) emailInput.value = user.email;

      // Cập nhật lại danh sách phiếu đã gửi nếu có
      if (user) {
        loadUserTickets(db, user.uid);
      }

    } catch (err) {
      console.error("Lỗi khi gửi phiếu:", err);
      showAlert(`Có lỗi khi gửi phiếu hỗ trợ: ${err.message}`, "danger");
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<i class="fa-solid fa-paper-plane"></i> Gửi phiếu hỗ trợ tới hệ thống`;
    }
  });
}

// Lắng nghe và nạp các phiếu hỗ trợ của người dùng
function initUserTicketsWatcher(db) {
  db.onAuthStateChanged(user => {
    const section = document.getElementById("user-tickets-box");
    if (!section) return;

    if (user) {
      section.style.display = "block";
      loadUserTickets(db, user.uid);
    } else {
      section.style.display = "none";
    }
  });
}

async function loadUserTickets(db, userId) {
  const container = document.getElementById("user-tickets-list");
  if (!container) return;

  try {
    const tickets = await db.getUserTickets(userId);

    if (tickets.length === 0) {
      container.innerHTML = `
        <p style="text-align: center; color: var(--color-text-muted); font-size: 0.9rem; padding: 20px 0;">
          Bạn chưa gửi phiếu hỗ trợ nào. Mọi phiếu bạn gửi sẽ được lưu và theo dõi tại đây.
        </p>
      `;
      return;
    }

    container.innerHTML = tickets.map(t => `
      <div class="ticket-row">
        <div>
          <span style="font-weight: 700; color: var(--color-primary); margin-right: 8px;">${escapeHTML(t.ticketCode || 'TK-XXX')}</span>
          <span class="badge" style="font-size: 0.75rem;">${translateCategory(t.category)}</span>
          <h5 style="margin-top: 4px; font-size: 0.95rem; color: var(--color-text-main);">${escapeHTML(t.subject)}</h5>
        </div>
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="font-size: 0.8rem; color: var(--color-text-light);">
            ${new Date(t.createdAt).toLocaleDateString('vi-VN')}
          </span>
          <span class="badge" style="background: ${t.status === 'resolved' ? '#EBF7EE' : '#FFF3CD'}; color: ${t.status === 'resolved' ? 'var(--color-success)' : '#856404'};">
            ${t.status === 'resolved' ? 'Đã giải quyết' : 'Đang xử lý'}
          </span>
        </div>
      </div>
    `).join("");

  } catch (err) {
    console.warn("Không thể tải danh sách phiếu:", err);
  }
}

function translateCategory(cat) {
  const dict = {
    ui_bug: "Lỗi giao diện (UI)",
    ux_issue: "Trải nghiệm (UX)",
    forgot_password: "Quên mật khẩu",
    account_issue: "Vấn đề tài khoản",
    data_suggestion: "Góp ý tư liệu",
    other: "Khác"
  };
  return dict[cat] || "Hỗ trợ";
}

function showAlert(html, type = "info") {
  const alertEl = document.getElementById("ticket-alert");
  if (!alertEl) return;
  alertEl.className = `alert alert-${type}`;
  alertEl.innerHTML = html;
  alertEl.style.display = "flex";
}

function escapeHTML(str) {
  if (!str) return "";
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
