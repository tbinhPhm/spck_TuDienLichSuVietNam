// Dịch vụ lưu trữ chính sử dụng Firebase Auth và Cloud Firestore (SDK v10 Modular CDN)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit as firestoreLimit,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
  runTransaction
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

import { IStorageService } from "./storage-interface.js";
import { firebaseConfig } from "../config/firebase-config.js";
import { isAdminUser } from "../config/admin-config.js";

export class FirestoreService extends IStorageService {
  constructor() {
    super();
    this.app = initializeApp(firebaseConfig);
    this.auth = getAuth(this.app);
    this.db = getFirestore(this.app);
  }

  // === 1. XÁC THỰC TÀI KHOẢN (AUTHENTICATION) ===

  async register(email, password, displayName) {
    try {
      const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
      const user = userCredential.user;

      if (displayName) {
        await updateProfile(user, { displayName });
      }

      // Tạo hồ sơ người dùng trong Firestore
      const userRef = doc(this.db, "users", user.uid);
      await setDoc(userRef, {
        uid: user.uid,
        email: user.email,
        displayName: displayName || user.email.split("@")[0],
        createdAt: new Date().toISOString(),
        bookmarks: [],
        searchHistory: []
      });

      return { success: true, user };
    } catch (error) {
      console.error("FirestoreService.register error:", error);
      throw error;
    }
  }

  async login(email, password) {
    try {
      const userCredential = await signInWithEmailAndPassword(this.auth, email, password);
      return { success: true, user: userCredential.user };
    } catch (error) {
      console.error("FirestoreService.login error:", error);
      throw error;
    }
  }

  async loginAnonymously() {
    try {
      const userCredential = await signInAnonymously(this.auth);
      const user = userCredential.user;

      // Đặt tên hiển thị mặc định nếu chưa có
      if (!user.displayName) {
        await updateProfile(user, { displayName: "Độc giả Ẩn danh" });
      }

      // Tạo hồ sơ trong Firestore nếu chưa có
      const userRef = doc(this.db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        await setDoc(userRef, {
          uid: user.uid,
          email: "guest@vietnamhistory.local",
          displayName: "Độc giả Ẩn danh",
          isAnonymous: true,
          createdAt: new Date().toISOString(),
          bookmarks: [],
          searchHistory: []
        });
      }

      return { success: true, user };
    } catch (error) {
      console.error("FirestoreService.loginAnonymously error:", error);
      throw error;
    }
  }

  async logout() {
    try {
      await signOut(this.auth);
      return { success: true };
    } catch (error) {
      console.error("FirestoreService.logout error:", error);
      throw error;
    }
  }

  async resetPassword(email) {
    try {
      await sendPasswordResetEmail(this.auth, email);
      return { success: true, message: "Email đặt lại mật khẩu đã được gửi thành công!" };
    } catch (error) {
      console.error("FirestoreService.resetPassword error:", error);
      throw error;
    }
  }

  onAuthStateChanged(callback) {
    return onAuthStateChanged(this.auth, callback);
  }

  getCurrentUser() {
    return this.auth.currentUser;
  }

  // === 2. DỮ LIỆU LỊCH SỬ (HISTORY ENTRIES) ===

  async seedInitialDataIfEmpty(seedData) {
    try {
      const historyCol = collection(this.db, "history_entries");
      const snapshot = await getDocs(query(historyCol, firestoreLimit(25)));

      // Nếu database chưa có hoặc đang có ít hơn dữ liệu cập nhật mới (ví dụ trước có 12 mục, nay có 155 mục)
      if ((snapshot.empty || snapshot.size < 25) && Array.isArray(seedData) && seedData.length > 0) {
        console.log(`[Firestore] Đang khởi tạo/đồng bộ ${seedData.length} mục dữ liệu lịch sử toàn diện...`);
        for (const item of seedData) {
          const docRef = doc(this.db, "history_entries", item.id);
          await setDoc(docRef, item);
        }
        console.log("[Firestore] Khởi tạo dữ liệu lịch sử thành công!");
        return true;
      }
      return false;
    } catch (error) {
      console.warn("[Firestore] Không thể tự động nạp dữ liệu (có thể do quyền ghi hoặc offline):", error.message);
      return false;
    }
  }

  async getEntries({ query: searchKeyword = "", era = "all", type = "all", page = 1, limit = 12 } = {}) {
    try {
      const historyCol = collection(this.db, "history_entries");
      const snapshot = await getDocs(historyCol);
      
      let items = [];
      snapshot.forEach(docSnap => {
        items.push({ id: docSnap.id, ...docSnap.data() });
      });

      // Lọc theo từ khóa tìm kiếm (hỗ trợ tiếng Việt không dấu)
      if (searchKeyword && searchKeyword.trim() !== "") {
        const normKey = this.normalizeText(searchKeyword);
        items = items.filter(item => {
          const normTitle = this.normalizeText(item.title || "");
          const normSummary = this.normalizeText(item.summary || "");
          const normTags = (item.tags || []).map(t => this.normalizeText(t)).join(" ");
          return normTitle.includes(normKey) || normSummary.includes(normKey) || normTags.includes(normKey);
        });
      }

      // Lọc theo thời kỳ
      if (era && era !== "all") {
        items = items.filter(item => item.era === era);
      }

      // Lọc theo phân loại
      if (type && type !== "all") {
        items = items.filter(item => item.type === type);
      }

      // Phân trang
      const total = items.length;
      const startIndex = (page - 1) * limit;
      const paginatedItems = items.slice(startIndex, startIndex + limit);

      return {
        data: paginatedItems,
        total,
        page,
        totalPages: Math.ceil(total / limit) || 1
      };
    } catch (error) {
      console.error("FirestoreService.getEntries error:", error);
      throw error;
    }
  }

  async getEntryById(id) {
    try {
      const docRef = doc(this.db, "history_entries", id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
      }
      return null;
    } catch (error) {
      console.error("FirestoreService.getEntryById error:", error);
      throw error;
    }
  }

  async getFeaturedEntries() {
    try {
      const historyCol = collection(this.db, "history_entries");
      const q = query(historyCol, where("featured", "==", true), firestoreLimit(6));
      const snapshot = await getDocs(q);

      const items = [];
      snapshot.forEach(docSnap => {
        items.push({ id: docSnap.id, ...docSnap.data() });
      });

      return items;
    } catch (error) {
      console.error("FirestoreService.getFeaturedEntries error:", error);
      // Fallback lấy danh sách chung nếu query chỉ mục chưa sẵn
      const all = await this.getEntries({ limit: 6 });
      return all.data;
    }
  }

  async submitArticleChangeRequest(request) {
    if (!request.userId || !request.userEmail || this.auth.currentUser?.uid !== request.userId || this.auth.currentUser?.isAnonymous) throw new Error("Vui lòng đăng nhập bằng tài khoản email để gửi bài viết.");
    if (!["create", "update", "delete"].includes(request.action)) throw new Error("Thao tác không hợp lệ.");
    if (request.action === "update") {
      const entry = await this.getEntryById(request.entryId);
      if (!entry) throw new Error("Không tìm thấy bài viết cần đề xuất chỉnh sửa.");
    }
    if (request.action === "delete" && !(await this.getEntryById(request.entryId))) throw new Error("Không tìm thấy bài viết cần đề xuất xóa.");
    const docRef = await addDoc(collection(this.db, "article_change_requests"), {
      ...request, status: "pending", createdAt: new Date().toISOString()
    });
    return { success: true, id: docRef.id };
  }

  async getUserArticleChangeRequests(userId) {
    const requestsCol = collection(this.db, "article_change_requests");
    const snapshot = await getDocs(query(requestsCol, where("userId", "==", userId)));
    return snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  async getAllArticleChangeRequests() {
    if (!this.isAdminUser(this.auth.currentUser)) throw new Error("Bạn không có quyền truy cập Admin Panel.");
    const snapshot = await getDocs(collection(this.db, "article_change_requests"));
    return snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  async reviewArticleChangeRequest(requestId, decision) {
    if (!this.isAdminUser(this.auth.currentUser)) throw new Error("Bạn không có quyền xử lý yêu cầu.");
    if (!["approved", "rejected"].includes(decision)) throw new Error("Trạng thái xử lý không hợp lệ.");
    const requestRef = doc(this.db, "article_change_requests", requestId);
    const newEntryRef = decision === "approved" ? doc(collection(this.db, "history_entries")) : null;
    await runTransaction(this.db, async transaction => {
      const requestSnap = await transaction.get(requestRef);
      if (!requestSnap.exists()) throw new Error("Không tìm thấy yêu cầu.");
      const request = requestSnap.data();
      if (request.status !== "pending") throw new Error("Yêu cầu này đã được xử lý.");
      if (decision === "approved" && request.action === "create") {
        const newEntry = { ...request.proposedData };
        delete newEntry.id;
        transaction.set(newEntryRef, newEntry);
        transaction.update(requestRef, { status: decision, appliedEntryId: newEntryRef.id, reviewedAt: new Date().toISOString(), reviewedBy: this.auth.currentUser.uid });
        return;
      }
      if (decision === "approved") {
        if (!["update", "delete"].includes(request.action)) throw new Error("Loại yêu cầu không hợp lệ.");
        const entryRef = doc(this.db, "history_entries", request.entryId);
        const entrySnap = await transaction.get(entryRef);
        if (!entrySnap.exists()) throw new Error("Bài viết không còn tồn tại.");
        if (request.action === "update") transaction.update(entryRef, { ...request.proposedData, id: request.entryId });
        else transaction.delete(entryRef);
      }
      transaction.update(requestRef, { status: decision, reviewedAt: new Date().toISOString(), reviewedBy: this.auth.currentUser.uid });
    });
    return { success: true };
  }

  isAdminUser(user) { return isAdminUser(user); }

  // === 3. DỮ LIỆU NGƯỜI DÙNG (USER STORE) ===

  async getUserProfile(userId) {
    try {
      const docRef = doc(this.db, "users", userId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return docSnap.data();
      }
      return null;
    } catch (error) {
      console.error("FirestoreService.getUserProfile error:", error);
      return null;
    }
  }

  async toggleBookmark(userId, entryId) {
    try {
      const userRef = doc(this.db, "users", userId);
      const userSnap = await getDoc(userRef);

      let bookmarks = [];
      if (userSnap.exists()) {
        bookmarks = userSnap.data().bookmarks || [];
      }

      const isBookmarked = bookmarks.includes(entryId);
      if (isBookmarked) {
        await updateDoc(userRef, {
          bookmarks: arrayRemove(entryId)
        });
        return { isBookmarked: false };
      } else {
        await updateDoc(userRef, {
          bookmarks: arrayUnion(entryId)
        });
        return { isBookmarked: true };
      }
    } catch (error) {
      console.error("FirestoreService.toggleBookmark error:", error);
      throw error;
    }
  }

  async getUserBookmarks(userId) {
    try {
      const userRef = doc(this.db, "users", userId);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) return [];

      const bookmarkIds = userSnap.data().bookmarks || [];
      if (bookmarkIds.length === 0) return [];

      const entries = [];
      for (const id of bookmarkIds) {
        const entry = await this.getEntryById(id);
        if (entry) entries.push(entry);
      }
      return entries;
    } catch (error) {
      console.error("FirestoreService.getUserBookmarks error:", error);
      return [];
    }
  }

  async saveSearchKeyword(userId, keyword) {
    if (!userId || !keyword || !keyword.trim()) return;
    try {
      const userRef = doc(this.db, "users", userId);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) return;

      const current = userSnap.data().searchHistory || [];
      // Lọc trùng và đưa lên đầu
      const updated = [
        { keyword: keyword.trim(), timestamp: new Date().toISOString() },
        ...current.filter(item => item.keyword.toLowerCase() !== keyword.trim().toLowerCase())
      ].slice(0, 10); // Giữ tối đa 10 từ khóa gần nhất

      await updateDoc(userRef, { searchHistory: updated });
    } catch (error) {
      console.warn("FirestoreService.saveSearchKeyword error:", error);
    }
  }

  async getUserSearchHistory(userId) {
    try {
      const userRef = doc(this.db, "users", userId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        return userSnap.data().searchHistory || [];
      }
      return [];
    } catch (error) {
      console.error("FirestoreService.getUserSearchHistory error:", error);
      return [];
    }
  }

  async clearSearchHistory(userId) {
    try {
      const userRef = doc(this.db, "users", userId);
      await updateDoc(userRef, { searchHistory: [] });
      return { success: true };
    } catch (error) {
      console.error("FirestoreService.clearSearchHistory error:", error);
      throw error;
    }
  }

  // === 4. TRUNG TÂM HỖ TRỢ (SUPPORT TICKETS) ===

  async submitSupportTicket(ticketData) {
    try {
      const ticketsCol = collection(this.db, "support_tickets");
      const ticketCode = "TK-" + Math.floor(100000 + Math.random() * 900000);
      
      const payload = {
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

      const docRef = await addDoc(ticketsCol, payload);
      return { success: true, ticketCode, id: docRef.id };
    } catch (error) {
      console.error("FirestoreService.submitSupportTicket error:", error);
      throw error;
    }
  }

  async getUserTickets(userId) {
    try {
      const ticketsCol = collection(this.db, "support_tickets");
      const q = query(ticketsCol, where("userId", "==", userId));
      const snapshot = await getDocs(q);

      const tickets = [];
      snapshot.forEach(docSnap => {
        tickets.push({ id: docSnap.id, ...docSnap.data() });
      });

      return tickets.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } catch (error) {
      console.error("FirestoreService.getUserTickets error:", error);
      return [];
    }
  }

  // Hàm tiện ích: Loại bỏ dấu tiếng Việt để tìm kiếm thông minh
  normalizeText(str) {
    return str
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .trim();
  }
}
