// Cấu hình lựa chọn nhà cung cấp cơ sở dữ liệu đám mây
// Giúp dễ dàng chuyển đổi từ Firestore sang các đám mây miễn phí khác (như Supabase) hoặc Mock LocalStorage

export const DB_CONFIG = {
  // Các lựa chọn: 'firestore' | 'supabase' | 'mock'
  ACTIVE_PROVIDER: 'firestore',

  // Cấu hình Supabase dự phòng (khi muốn chuyển sang Supabase)
  SUPABASE: {
    url: "https://your-project.supabase.co",
    anonKey: "YOUR_SUPABASE_ANON_KEY"
  }
};
