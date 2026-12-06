// Factory quản lý phiên bản cơ sở dữ liệu hiện hành (Adapter Pattern)
import { DB_CONFIG } from "../config/db-config.js";
import { isFirebaseConfigured } from "../config/firebase-config.js";
import { FirestoreService } from "./firestore-service.js";
import { MockStorageService } from "./mock-service.js";
import { SupabaseService } from "./supabase-service.js";

let instance = null;

export function getDatabaseService() {
  if (instance) return instance;

  const provider = DB_CONFIG.ACTIVE_PROVIDER.toLowerCase();

  try {
    if (provider === "firestore" && isFirebaseConfigured()) {
      console.log("[DB Adapter] Đang kết nối tới Cloud Firestore...");
      instance = new FirestoreService();
    } else if (provider === "supabase") {
      console.log("[DB Adapter] Đang sử dụng Supabase Adapter...");
      instance = new SupabaseService();
    } else {
      console.log("[DB Adapter] Đang sử dụng Mock LocalStorage Adapter (Offline / Demo)...");
      instance = new MockStorageService();
    }
  } catch (error) {
    console.warn("[DB Adapter] Không thể kết nối tới Cloud Provider đã chọn, chuyển sang Mock Adapter dự phòng:", error);
    instance = new MockStorageService();
  }

  return instance;
}
