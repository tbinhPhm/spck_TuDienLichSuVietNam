// Component chân trang (Footer) đồng bộ cho mọi trang
export function initFooter() {
  const footerContainer = document.getElementById("site-footer");
  if (!footerContainer) return;

  footerContainer.innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand">
            <h3><i class="fa-solid fa-feather-pointed"></i> ĐẠI VIỆT KÝ SỬ</h3>
            <p>Từ điển Lịch sử Việt Nam trực tuyến – Nền tảng tra cứu, nghiên cứu và học tập lịch sử dân tộc với nguồn tư liệu chuẩn xác, giao diện hiện đại và trải nghiệm số hóa tối ưu.</p>
          </div>

          <div class="footer-col">
            <h4>Khám phá</h4>
            <ul>
              <li><a href="search.html?era=all">Tất cả thời kỳ</a></li>
              <li><a href="search.html?type=person">Nhân vật lịch sử</a></li>
              <li><a href="search.html?type=battle">Chiến dịch & Trận đánh</a></li>
              <li><a href="search.html?type=monument">Di tích & Cố đô</a></li>
            </ul>
          </div>

          <div class="footer-col">
            <h4>Hỗ trợ & Trợ giúp</h4>
            <ul>
              <li><a href="support.html#faq">Câu hỏi thường gặp</a></li>
              <li><a href="support.html#report-form">Báo cáo lỗi UI / UX</a></li>
              <li><a href="support.html#account-help">Trợ giúp tài khoản</a></li>
              <li><a href="auth.html">Đăng ký thành viên</a></li>
            </ul>
          </div>

          <div class="footer-col">
            <h4>Dự án SPCK (JSA)</h4>
            <p style="font-size: 0.9rem; margin-bottom: 12px; color: #C2B4AA;">Sản phẩm cuối khóa Lập trình JavaScript Nâng Cao (MindX JSA).</p>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <span class="badge" style="background: rgba(255,255,255,0.1); color: #E5D8C7;">HTML5 / CSS3</span>
              <span class="badge" style="background: rgba(255,255,255,0.1); color: #E5D8C7;">JavaScript ES6+</span>
              <span class="badge" style="background: rgba(255,255,255,0.1); color: #E5D8C7;">Cloud Firestore</span>
            </div>
          </div>
        </div>

        <div class="footer-bottom">
          <p>© 2026 Đại Việt Ký Sử - Từ điển Lịch sử Việt Nam. Tất cả quyền được bảo lưu.</p>
          <p>Thiết kế với niềm tự hào lịch sử dân tộc Việt Nam.</p>
        </div>
      </div>
    </footer>
  `;
}
