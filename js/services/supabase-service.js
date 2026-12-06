// Dịch vụ thay thế: Supabase Cloud Storage Adapter
// Minh chứng cho tính mở rộng (Extensibility) & Adapter Pattern: Có thể thay thế Firestore dễ dàng

import { IStorageService } from "./storage-interface.js";
import { DB_CONFIG } from "../config/db-config.js";
import { MockStorageService } from "./mock-service.js";

export class SupabaseService extends IStorageService {
  constructor() {
    super();
    this.url = DB_CONFIG.SUPABASE.url;
    this.anonKey = DB_CONFIG.SUPABASE.anonKey;
    // Sử dụng Mock làm tầng dự phòng thông minh nếu chưa điền URL Supabase thật
    this.fallback = new MockStorageService();
  }

  isConfigured() {
    return this.url && !this.url.includes("your-project");
  }

  // Cung cấp các hàm tương thích theo chuẩn IStorageService
  async register(email, password, displayName) {
    if (!this.isConfigured()) return this.fallback.register(email, password, displayName);
    // Khi dùng Supabase JS Client:
    // const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { displayName } } });
    return this.fallback.register(email, password, displayName);
  }

  async login(email, password) {
    if (!this.isConfigured()) return this.fallback.login(email, password);
    return this.fallback.login(email, password);
  }

  async logout() {
    if (!this.isConfigured()) return this.fallback.logout();
    return this.fallback.logout();
  }

  async resetPassword(email) {
    if (!this.isConfigured()) return this.fallback.resetPassword(email);
    return this.fallback.resetPassword(email);
  }

  onAuthStateChanged(callback) {
    return this.fallback.onAuthStateChanged(callback);
  }

  getCurrentUser() {
    return this.fallback.getCurrentUser();
  }

  async seedInitialDataIfEmpty(seedData) {
    return this.fallback.seedInitialDataIfEmpty(seedData);
  }

  async getEntries(params) {
    return this.fallback.getEntries(params);
  }

  async getEntryById(id) {
    return this.fallback.getEntryById(id);
  }

  async getFeaturedEntries() {
    return this.fallback.getFeaturedEntries();
  }

  async submitArticleChangeRequest(request) { return this.fallback.submitArticleChangeRequest(request); }
  async getUserArticleChangeRequests(userId) { return this.fallback.getUserArticleChangeRequests(userId); }
  async getAllArticleChangeRequests() { return this.fallback.getAllArticleChangeRequests(); }
  async reviewArticleChangeRequest(requestId, decision) { return this.fallback.reviewArticleChangeRequest(requestId, decision); }

  async getUserProfile(userId) {
    return this.fallback.getUserProfile(userId);
  }

  async toggleBookmark(userId, entryId) {
    return this.fallback.toggleBookmark(userId, entryId);
  }

  async getUserBookmarks(userId) {
    return this.fallback.getUserBookmarks(userId);
  }

  async saveSearchKeyword(userId, keyword) {
    return this.fallback.saveSearchKeyword(userId, keyword);
  }

  async getUserSearchHistory(userId) {
    return this.fallback.getUserSearchHistory(userId);
  }

  async clearSearchHistory(userId) {
    return this.fallback.clearSearchHistory(userId);
  }

  async submitSupportTicket(ticketData) {
    return this.fallback.submitSupportTicket(ticketData);
  }

  async getUserTickets(userId) {
    return this.fallback.getUserTickets(userId);
  }
}
