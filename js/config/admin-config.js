// Email được phép truy cập Admin Panel. Không lưu mật khẩu trong mã nguồn.
export const ADMIN_EMAIL = "kennyphamthanhbinh@gmail.com";

export function isAdminUser(user) {
  return Boolean(user && !user.isAnonymous && user.email && user.email.trim().toLowerCase() === ADMIN_EMAIL);
}
