// Lớp Interface cơ sở định nghĩa chuẩn kết nối cho mọi nhà cung cấp cơ sở dữ liệu
// Giúp tách biệt hoàn toàn giữa tầng giao diện (UI) và tầng lưu trữ (Storage/Database)

export class IStorageService {
  // === 1. XÁC THỰC TÀI KHOẢN (AUTHENTICATION) ===
  async register(email, password, displayName) {
    throw new Error("Method not implemented.");
  }

  async login(email, password) {
    throw new Error("Method not implemented.");
  }

  async loginAnonymously() {
    throw new Error("Method not implemented.");
  }

  async logout() {
    throw new Error("Method not implemented.");
  }

  async resetPassword(email) {
    throw new Error("Method not implemented.");
  }

  onAuthStateChanged(callback) {
    throw new Error("Method not implemented.");
  }

  getCurrentUser() {
    throw new Error("Method not implemented.");
  }

  // === 2. DỮ LIỆU LỊCH SỬ (HISTORY ENTRIES) ===
  async getEntries({ query, era, type, page, limit }) {
    throw new Error("Method not implemented.");
  }

  async getEntryById(id) {
    throw new Error("Method not implemented.");
  }

  async getFeaturedEntries() {
    throw new Error("Method not implemented.");
  }

  async seedInitialDataIfEmpty(seedData) {
    throw new Error("Method not implemented.");
  }

  async submitArticleChangeRequest(request) { throw new Error("Method not implemented."); }
  async getUserArticleChangeRequests(userId) { throw new Error("Method not implemented."); }
  async getAllArticleChangeRequests() { throw new Error("Method not implemented."); }
  async reviewArticleChangeRequest(requestId, decision) { throw new Error("Method not implemented."); }

  // === 3. DỮ LIỆU NGƯỜI DÙNG (USER STORE: BOOKMARKS & SEARCH HISTORY) ===
  async getUserProfile(userId) {
    throw new Error("Method not implemented.");
  }

  async toggleBookmark(userId, entryId) {
    throw new Error("Method not implemented.");
  }

  async getUserBookmarks(userId) {
    throw new Error("Method not implemented.");
  }

  async saveSearchKeyword(userId, keyword) {
    throw new Error("Method not implemented.");
  }

  async getUserSearchHistory(userId) {
    throw new Error("Method not implemented.");
  }

  async clearSearchHistory(userId) {
    throw new Error("Method not implemented.");
  }

  // === 4. TRUNG TÂM HỖ TRỢ (SUPPORT TICKETS) ===
  async submitSupportTicket(ticketData) {
    throw new Error("Method not implemented.");
  }

  async getUserTickets(userId) {
    throw new Error("Method not implemented.");
  }
}
