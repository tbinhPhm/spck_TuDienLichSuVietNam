import { getDatabaseService } from "../services/db-adapter.js";

const icon = '<i class="fa-solid fa-robot" aria-hidden="true"></i>';

export function initHistoryChatbox() {
  let root = document.getElementById("history-chat-widget");
  if (root?.dataset.initialized === "true") return;
  if (!root) {
    root = document.createElement("div");
    root.id = "history-chat-widget";
    document.body.append(root);
  }
  root.innerHTML = `
    <button class="history-chat-launcher" type="button" aria-label="Mở trợ lý lịch sử" aria-expanded="false">${icon}</button>
    <section class="history-chat-panel" role="dialog" aria-label="Trợ lý lịch sử" aria-modal="false" hidden>
      <header class="history-chat-header"><div><strong>Trợ lý Sử ký</strong><small>Hỏi về tư liệu lịch sử trong kho</small></div><button class="history-chat-close" type="button" aria-label="Đóng chat">×</button></header>
      <div class="history-chat-messages" aria-live="polite"><div class="history-chat-message assistant">Xin chào! Bạn muốn tìm hiểu tư liệu lịch sử nào?</div></div>
      <form class="history-chat-form"><label class="sr-only" for="history-chat-input">Câu hỏi</label><textarea id="history-chat-input" rows="1" maxlength="1200" placeholder="Nhập câu hỏi của bạn..." required></textarea><button type="submit" aria-label="Gửi câu hỏi"><i class="fa-solid fa-paper-plane"></i></button></form>
      <div class="history-chat-note">Câu trả lời dựa trên tư liệu của website.</div>
    </section>`;
  root.dataset.initialized = "true";

  const launcher = root.querySelector(".history-chat-launcher");
  const panel = root.querySelector(".history-chat-panel");
  const form = root.querySelector(".history-chat-form");
  const input = root.querySelector("textarea");
  const messages = root.querySelector(".history-chat-messages");
  const conversation = [];
  const contextEntries = new Map();
  const close = () => { panel.hidden = true; launcher.setAttribute("aria-expanded", "false"); };
  launcher.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    launcher.setAttribute("aria-expanded", String(!panel.hidden));
    if (!panel.hidden) input.focus();
  });
  root.querySelector(".history-chat-close").addEventListener("click", close);

  const appendMessage = (text, role) => {
    const node = document.createElement("div");
    node.className = `history-chat-message ${role}`;
    node.textContent = text;
    messages.append(node);
    messages.scrollTop = messages.scrollHeight;
    return node;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) return;
    appendMessage(question, "user");
    input.value = "";
    input.disabled = true;
    const pending = appendMessage("Đang tra cứu tư liệu...", "assistant");
    try {
      const results = await getDatabaseService().getEntries({ page: 1, limit: 500 });
      const allEntries = results?.data || results?.items || (Array.isArray(results) ? results : []);
      const retrievalQuery = [question, ...conversation.filter((turn) => turn.role === "user").slice(-2).map((turn) => turn.content)].join(" ");
      const stopWords = new Set(["cua", "la", "nhung", "cac", "cho", "voi", "mot", "nay", "kia", "theo", "gi", "nao", "sao", "hay", "ve", "trong", "ngoai", "tai", "tu", "den", "duoc", "co", "khong", "the", "them", "nhu", "khi", "ban"]);
      const terms = [...new Set(retrievalQuery.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || [])].filter((term) => !stopWords.has(term));
      const rankedEntries = allEntries.map((entry) => {
        const normalize = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        const fields = [
          [normalize(entry.title), 4], [normalize(entry.era), 1], [normalize(entry.summary), 2],
          [normalize(entry.content), 1], [normalize((entry.tags || []).join(" ")), 2]
        ];
        const score = terms.reduce((sum, term) => sum + fields.reduce((weight, [text, boost]) => weight + (text.includes(term) ? boost : 0), 0), 0);
        return { entry, score };
      }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score).slice(0, 6).map(({ entry }) => entry);
      for (const entry of rankedEntries) contextEntries.set(entry.id || entry.title, entry);
      const entries = [...contextEntries.values()].slice(-8).map(({ title, era, yearRange, summary, content, historicalSignificance, sources }) => ({
        title, era, yearRange, summary, content: (content || "").slice(0, 1300), historicalSignificance, sources
      }));
      const apiUrl = location.port === "5500" ? "http://localhost:3000/api/history-chat" : "/api/history-chat";
      const response = await fetch(apiUrl, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, entries, history: conversation.slice(-8) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Không thể kết nối trợ lý lúc này.");
      pending.textContent = data.answer;
      conversation.push({ role: "user", content: question }, { role: "assistant", content: data.answer });
    } catch (error) {
      pending.textContent = error.message || "Không thể kết nối trợ lý. Hãy thử lại sau.";
    } finally {
      input.disabled = false;
      input.focus();
    }
  });
}

// Cho phép trang tự khởi tạo widget độc lập với navbar dùng chung.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initHistoryChatbox, { once: true });
} else {
  initHistoryChatbox();
}
