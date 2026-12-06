// Dịch vụ lưu trữ Mock sử dụng LocalStorage và Seed Data
// Cho phép chạy offline ngay lập tức, tự phục vụ kiểm thử và làm mẫu chuẩn hoán đổi cơ sở dữ liệu

import { IStorageService } from "./storage-interface.js";
import { SEED_HISTORY_DATA } from "../data/seed-history.js";
import { isAdminUser } from "../config/admin-config.js";

export class MockStorageService extends IStorageService {
  constructor() {
    super();
    this.storageKeyHistory = "vn_history_entries";
    this.storageKeyUsers = "vn_history_users";
    this.storageKeyCurrentUser = "vn_history_current_user";
    this.storageKeyTickets = "vn_history_tickets";
    this.storageKeyArticleRequests = "vn_history_article_change_requests";
    this.authListeners = [];

    this.initLocalStorage();
  }

  initLocalStorage() {
    const current = JSON.parse(localStorage.getItem(this.storageKeyHistory) || "[]");
    if (current.length < SEED_HISTORY_DATA.length) {
      localStorage.setItem(this.storageKeyHistory, JSON.stringify(SEED_HISTORY_DATA));
    }
    if (!localStorage.getItem(this.storageKeyUsers)) {
      localStorage.setItem(this.storageKeyUsers, JSON.stringify([]));
    }
    if (!localStorage.getItem(this.storageKeyTickets)) {
      localStorage.setItem(this.storageKeyTickets, JSON.stringify([]));
    }
    if (!localStorage.getItem(this.storageKeyArticleRequests)) localStorage.setItem(this.storageKeyArticleRequests, "[]");
  }

  // === 1. XÁC THỰC TÀI KHOẢN (AUTHENTICATION) ===

  async register(email, password, displayName) {
    const users = JSON.parse(localStorage.getItem(this.storageKeyUsers) || "[]");
    const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (existing) {
      throw new Error("Email này đã được đăng ký tài khoản!");
    }

    const newUser = {
      uid: "usr_" + Date.now(),
      email,
      password, // Trong mock demo lưu text
      displayName: displayName || email.split("@")[0],
      createdAt: new Date().toISOString(),
      bookmarks: [],
      searchHistory: []
    };

    users.push(newUser);
    localStorage.setItem(this.storageKeyUsers, JSON.stringify(users));
    this.setCurrentUser(newUser);

    return { success: true, user: newUser };
  }

  async login(email, password) {
    const users = JSON.parse(localStorage.getItem(this.storageKeyUsers) || "[]");
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);

    if (!user) {
      throw new Error("Email hoặc mật khẩu không chính xác!");
    }

    this.setCurrentUser(user);
    return { success: true, user };
  }

  async loginAnonymously() {
    const users = JSON.parse(localStorage.getItem(this.storageKeyUsers) || "[]");
    const anonUser = {
      uid: "anon_" + Date.now(),
      email: "guest@vietnamhistory.local",
      displayName: "Độc giả Ẩn danh",
      isAnonymous: true,
      createdAt: new Date().toISOString(),
      bookmarks: [],
      searchHistory: []
    };

    users.push(anonUser);
    localStorage.setItem(this.storageKeyUsers, JSON.stringify(users));
    this.setCurrentUser(anonUser);

    return { success: true, user: anonUser };
  }

  async logout() {
    localStorage.removeItem(this.storageKeyCurrentUser);
    this.notifyAuthListeners(null);
    return { success: true };
  }

  async resetPassword(email) {
    const users = JSON.parse(localStorage.getItem(this.storageKeyUsers) || "[]");
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (!user) {
      throw new Error("Không tìm thấy tài khoản với email này trong hệ thống!");
    }

    return { success: true, message: `Liên kết đặt lại mật khẩu đã được gửi giả lập tới ${email}` };
  }

  setCurrentUser(user) {
    localStorage.setItem(this.storageKeyCurrentUser, JSON.stringify(user));
    this.notifyAuthListeners(user);
  }

  getCurrentUser() {
    const raw = localStorage.getItem(this.storageKeyCurrentUser);
    return raw ? JSON.parse(raw) : null;
  }

  onAuthStateChanged(callback) {
    this.authListeners.push(callback);
    callback(this.getCurrentUser());
    return () => {
      this.authListeners = this.authListeners.filter(cb => cb !== callback);
    };
  }

  notifyAuthListeners(user) {
    this.authListeners.forEach(cb => cb(user));
  }

  // === 2. DỮ LIỆU LỊCH SỬ (HISTORY ENTRIES) ===

  async seedInitialDataIfEmpty(seedData) {
    const current = JSON.parse(localStorage.getItem(this.storageKeyHistory) || "[]");
    if (current.length === 0) {
      localStorage.setItem(this.storageKeyHistory, JSON.stringify(seedData));
      return true;
    }
    return false;
  }

  async getEntries({ query: searchKeyword = "", era = "all", type = "all", page = 1, limit = 12 } = {}) {
    let items = JSON.parse(localStorage.getItem(this.storageKeyHistory) || "[]");

    if (searchKeyword && searchKeyword.trim() !== "") {
      const normKey = this.normalizeText(searchKeyword);
      items = items.filter(item => {
        const normTitle = this.normalizeText(item.title || "");
        const normSummary = this.normalizeText(item.summary || "");
        const normTags = (item.tags || []).map(t => this.normalizeText(t)).join(" ");
        return normTitle.includes(normKey) || normSummary.includes(normKey) || normTags.includes(normKey);
      });
    }

    if (era && era !== "all") {
      items = items.filter(item => item.era === era);
    }

    if (type && type !== "all") {
      items = items.filter(item => item.type === type);
    }

    const total = items.length;
    const startIndex = (page - 1) * limit;
    const paginatedItems = items.slice(startIndex, startIndex + limit);

    return {
      data: paginatedItems,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1
    };
  }

  async getEntryById(id) {
    const items = JSON.parse(localStorage.getItem(this.storageKeyHistory) || "[]");
    return items.find(item => item.id === id) || null;
  }

  async getFeaturedEntries() {
    const items = JSON.parse(localStorage.getItem(this.storageKeyHistory) || "[]");
    return items.filter(item => item.featured).slice(0, 6);
  }

  async submitArticleChangeRequest(request) {
    const currentUser = this.getCurrentUser();
    if (!request.userId || !request.userEmail || currentUser?.uid !== request.userId || currentUser?.isAnonymous) throw new Error("Vui lòng đăng nhập bằng tài khoản email để gửi bài viết.");
    if (!["create", "update", "delete"].includes(request.action)) throw new Error("Thao tác không hợp lệ.");
    if (request.action === "update" && !(await this.getEntryById(request.entryId))) throw new Error("Không tìm thấy bài viết cần đề xuất chỉnh sửa.");
    if (request.action === "delete" && !(await this.getEntryById(request.entryId))) throw new Error("Không tìm thấy bài viết cần đề xuất xóa.");
    const requests = JSON.parse(localStorage.getItem(this.storageKeyArticleRequests) || "[]");
    const record = { id: "acr_" + (globalThis.crypto?.randomUUID?.() || Date.now()), ...request, status: "pending", createdAt: new Date().toISOString() };
    requests.unshift(record);
    localStorage.setItem(this.storageKeyArticleRequests, JSON.stringify(requests));
    return { success: true, id: record.id };
  }

  async getUserArticleChangeRequests(userId) {
    return JSON.parse(localStorage.getItem(this.storageKeyArticleRequests) || "[]").filter(request => request.userId === userId);
  }

  async getAllArticleChangeRequests() {
    if (!this.isAdminUser(this.getCurrentUser())) throw new Error("Bạn không có quyền truy cập Admin Panel.");
    return JSON.parse(localStorage.getItem(this.storageKeyArticleRequests) || "[]");
  }

  async reviewArticleChangeRequest(requestId, decision) {
    if (!this.isAdminUser(this.getCurrentUser())) throw new Error("Bạn không có quyền xử lý yêu cầu.");
    if (!["approved", "rejected"].includes(decision)) throw new Error("Trạng thái xử lý không hợp lệ.");
    const requests = JSON.parse(localStorage.getItem(this.storageKeyArticleRequests) || "[]");
    const index = requests.findIndex(request => request.id === requestId);
    if (index < 0) throw new Error("Không tìm thấy yêu cầu.");
    const request = requests[index];
    if (request.status !== "pending") throw new Error("Yêu cầu này đã được xử lý.");
    if (decision === "approved") {
      const entries = JSON.parse(localStorage.getItem(this.storageKeyHistory) || "[]");
      if (request.action === "create") {
        const id = "user-" + (globalThis.crypto?.randomUUID?.() || Date.now());
        entries.unshift({ ...request.proposedData, id });
      } else if (request.action === "update") {
        const entryIndex = entries.findIndex(entry => entry.id === request.entryId);
        if (entryIndex < 0) throw new Error("Bài viết không còn tồn tại.");
        entries[entryIndex] = { ...entries[entryIndex], ...request.proposedData, id: request.entryId };
      } else if (request.action === "delete") {
        const entryIndex = entries.findIndex(entry => entry.id === request.entryId);
        if (entryIndex < 0) throw new Error("Bài viết không còn tồn tại.");
        entries.splice(entryIndex, 1);
      }
      localStorage.setItem(this.storageKeyHistory, JSON.stringify(entries));
    }
    request.status = decision;
    request.reviewedAt = new Date().toISOString();
    request.reviewedBy = this.getCurrentUser().uid;
    requests[index] = request;
    localStorage.setItem(this.storageKeyArticleRequests, JSON.stringify(requests));
    return { success: true };
  }

  isAdminUser(user) { return isAdminUser(user); }

  // === 3. DỮ LIỆU NGƯỜI DÙNG (USER STORE) ===

  async getUserProfile(userId) {
    const users = JSON.parse(localStorage.getItem(this.storageKeyUsers) || "[]");
    return users.find(u => u.uid === userId) || null;
  }

  async toggleBookmark(userId, entryId) {
    const users = JSON.parse(localStorage.getItem(this.storageKeyUsers) || "[]");
    const userIndex = users.findIndex(u => u.uid === userId);
    if (userIndex === -1) throw new Error("Không tìm thấy người dùng!");

    const user = users[userIndex];
    if (!user.bookmarks) user.bookmarks = [];

    const isBookmarked = user.bookmarks.includes(entryId);
    if (isBookmarked) {
      user.bookmarks = user.bookmarks.filter(id => id !== entryId);
    } else {
      user.bookmarks.push(entryId);
    }

    users[userIndex] = user;
    localStorage.setItem(this.storageKeyUsers, JSON.stringify(users));
    this.setCurrentUser(user);

    return { isBookmarked: !isBookmarked };
  }

  async getUserBookmarks(userId) {
    const user = await this.getUserProfile(userId);
    if (!user || !user.bookmarks || user.bookmarks.length === 0) return [];

    const items = JSON.parse(localStorage.getItem(this.storageKeyHistory) || "[]");
    return items.filter(item => user.bookmarks.includes(item.id));
  }

  async saveSearchKeyword(userId, keyword) {
    if (!userId || !keyword) return;
    const users = JSON.parse(localStorage.getItem(this.storageKeyUsers) || "[]");
    const userIndex = users.findIndex(u => u.uid === userId);
    if (userIndex === -1) return;

    const user = users[userIndex];
    if (!user.searchHistory) user.searchHistory = [];

    user.searchHistory = [
      { keyword: keyword.trim(), timestamp: new Date().toISOString() },
      ...user.searchHistory.filter(item => item.keyword.toLowerCase() !== keyword.trim().toLowerCase())
    ].slice(0, 10);

    users[userIndex] = user;
    localStorage.setItem(this.storageKeyUsers, JSON.stringify(users));
    this.setCurrentUser(user);
  }

  async getUserSearchHistory(userId) {
    const user = await this.getUserProfile(userId);
    return user ? user.searchHistory || [] : [];
  }

  async clearSearchHistory(userId) {
    const users = JSON.parse(localStorage.getItem(this.storageKeyUsers) || "[]");
    const userIndex = users.findIndex(u => u.uid === userId);
    if (userIndex !== -1) {
      users[userIndex].searchHistory = [];
      localStorage.setItem(this.storageKeyUsers, JSON.stringify(users));
      this.setCurrentUser(users[userIndex]);
    }
    return { success: true };
  }

  // === 4. TRUNG TÂM HỖ TRỢ (SUPPORT TICKETS) ===

  async submitSupportTicket(ticketData) {
    const tickets = JSON.parse(localStorage.getItem(this.storageKeyTickets) || "[]");
    const ticketCode = "TK-" + Math.floor(100000 + Math.random() * 900000);

    const newTicket = {
      id: "tck_" + Date.now(),
      ticketCode,
      userId: ticketData.userId || "guest",
      userEmail: ticketData.userEmail,
      category: ticketData.category,
      subject: ticketData.subject,
      description: ticketData.description,
      deviceInfo: {
        userAgent: navigator.userAgent,
        screenResolution: `${window.innerWidth}x${window.innerHeight}`,
        timestamp: new Date().toISOString()
      },
      status: "pending",
      createdAt: new Date().toISOString()
    };

    tickets.unshift(newTicket);
    localStorage.setItem(this.storageKeyTickets, JSON.stringify(tickets));

    return { success: true, ticketCode, id: newTicket.id };
  }

  async getUserTickets(userId) {
    const tickets = JSON.parse(localStorage.getItem(this.storageKeyTickets) || "[]");
    return tickets.filter(t => t.userId === userId);
  }

  normalizeText(str) {
    return str
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .trim();
  }
}
